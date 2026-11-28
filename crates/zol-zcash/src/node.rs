//! Minimal async JSON-RPC client for the Zcash node: Zakura 1.6.0 (docs/ops/zcash-node.md).
//!
//! Hashes and txids are passed and returned in the node's display form (big-endian hex).
//! `generate` only works on Regtest (PoW disabled). It pays the node's `[mining]
//! miner_address`; with a Unified Address holding an Orchard receiver the coinbase lands in
//! the Ironwood pool from NU6.3 on. infra/zakura sets it to the dev wallet of dev seed
//! "zol-dev", which is how the dev mode and the integration tests are funded. Zakura has no
//! `generatetoaddress`.
//!
//! A `[node] url` of `grpcs://host[:port]` or `grpc://host:port` names a lightwalletd server
//! instead (for example `grpcs://testnet.zec.rocks:443`). The scanner's calls are then
//! answered from compact blocks and raw transactions. The server is shared, so the tip is
//! asked for at most once per block time (25 s; `ZOL_BLOCK_SECS`), and a block is fetched
//! once: for good when it is `REORG_DEPTH` deep, otherwise until the tip moves. Mining and
//! raw blocks are not available there; regtest and the dev mode keep using a node.

use std::collections::HashMap;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};

use serde::{de::DeserializeOwned, Deserialize};
use serde_json::{json, Value};

use crate::{block::ParsedBlock, lwd, params::ChainParams, Error};

/// Testnet's recent block time, and so how often the tip is worth asking for.
pub const BLOCK_SECS: u64 = 25;
/// Blocks this deep are treated as final.
const REORG_DEPTH: u32 = 10;
/// Blocks kept before the cache is emptied.
const CACHE_MAX: usize = 2048;

#[derive(Clone)]
pub struct NodeClient {
    url: String,
    http: reqwest::Client,
    auth: Option<(String, String)>,
    /// Set when `url` names a lightwalletd server.
    lwd: Option<Arc<Lwd>>,
}

/// A lightwalletd server, with the tip and the blocks already read from it.
struct Lwd {
    c: lwd::Client,
    block_time: Duration,
    tip: Mutex<Option<(Instant, u32)>>,
    refreshing: tokio::sync::Mutex<()>,
    /// Blocks by height: kept for good (`None`) or while the tip is at the given height.
    blocks: Mutex<HashMap<u32, (Arc<lwd::CompactBlock>, Option<u32>)>>,
}

impl Lwd {
    fn fresh_tip(&self) -> Option<u32> {
        let t = self.tip.lock().unwrap();
        t.filter(|(at, _)| at.elapsed() < self.block_time).map(|(_, h)| h)
    }

    /// The tip, asked for at most once per block time.
    async fn tip(&self) -> Result<u32, Error> {
        if let Some(h) = self.fresh_tip() {
            return Ok(h);
        }
        let _one = self.refreshing.lock().await;
        if let Some(h) = self.fresh_tip() {
            return Ok(h);
        }
        let h = self.c.latest_height().await?;
        *self.tip.lock().unwrap() = Some((Instant::now(), h));
        Ok(h)
    }

    async fn block(&self, h: u32) -> Result<Arc<lwd::CompactBlock>, Error> {
        let tip = self.tip().await?;
        if let Some((b, at)) = self.blocks.lock().unwrap().get(&h) {
            if at.is_none_or(|t| t == tip) {
                return Ok(b.clone());
            }
        }
        let b = Arc::new(self.c.block(h).await?);
        if b.height != h as u64 || b.hash.len() != 32 || b.prev_hash.len() != 32 {
            return Err(Error::Rpc(format!("lightwalletd GetBlock {h}: incomplete block")));
        }
        let keep = (h + REORG_DEPTH > tip).then_some(tip);
        let mut m = self.blocks.lock().unwrap();
        if m.len() >= CACHE_MAX {
            m.clear();
        }
        m.insert(h, (b.clone(), keep));
        Ok(b)
    }
}

fn display(internal: &[u8]) -> String {
    hex::encode(internal.iter().rev().copied().collect::<Vec<u8>>())
}

fn not_over_lwd<T>(what: &str) -> Result<T, Error> {
    Err(Error::Rpc(format!("{what}: not available from a lightwalletd server; point [node] at a Zakura node")))
}

#[derive(Clone, Debug, Deserialize)]
pub struct BlockchainInfo {
    pub chain: String,
    pub blocks: u32,
    pub bestblockhash: String,
    #[serde(default)]
    pub estimatedheight: Option<u64>,
    #[serde(default)]
    pub consensus: Option<Value>,
    #[serde(default, rename = "valuePools")]
    pub value_pools: Option<Value>,
    #[serde(flatten)]
    pub rest: serde_json::Map<String, Value>,
}

impl BlockchainInfo {
    /// `consensus.chaintip`, the current consensus branch ID (hex).
    pub fn chaintip_branch(&self) -> Option<String> {
        self.consensus
            .as_ref()?
            .get("chaintip")?
            .as_str()
            .map(str::to_owned)
    }

    /// Lowest height whose full block the node still serves, when it prunes (Zakura
    /// `storage_mode = "pruned"` reports `pruned: true` and `pruneheight`). `getblock` and
    /// `z_gettreestate` fail below it. `None` for an archive node
    /// (`pruned: false`).
    pub fn prune_height(&self) -> Option<u32> {
        if self.rest.get("pruned")?.as_bool()? {
            Some(self.rest.get("pruneheight")?.as_u64()? as u32)
        } else {
            None
        }
    }

    /// Value of a named pool in zatoshis (`transparent`, `orchard`, `ironwood`, ...).
    pub fn pool_zat(&self, id: &str) -> Option<i64> {
        self.value_pools
            .as_ref()?
            .as_array()?
            .iter()
            .find(|p| p.get("id").and_then(Value::as_str) == Some(id))?
            .get("chainValueZat")?
            .as_i64()
    }
}

impl NodeClient {
    /// `url` like `http://127.0.0.1:18232/`.
    pub fn new(url: impl Into<String>) -> Self {
        let url = url.into();
        let lwd = lwd::Client::is_url(&url).then(|| lwd::Client::new(&url).ok()).flatten().map(|c| {
            let secs = std::env::var("ZOL_BLOCK_SECS").ok().and_then(|s| s.parse().ok()).unwrap_or(BLOCK_SECS);
            Arc::new(Lwd {
                c,
                block_time: Duration::from_secs(secs),
                tip: Mutex::new(None),
                refreshing: tokio::sync::Mutex::new(()),
                blocks: Mutex::new(HashMap::new()),
            })
        });
        Self {
            url,
            http: reqwest::Client::new(),
            auth: None,
            lwd,
        }
    }

    /// Where a transaction is: `None` when the node does not know it, `Some(None)` in the
    /// mempool, `Some(Some(height))` once mined.
    pub async fn transaction_height(&self, txid: &str) -> Result<Option<Option<u32>>, Error> {
        if let Some(l) = &self.lwd {
            let id = crate::from_display_hex(txid)?;
            return Ok(l.c.transaction(&id).await?.map(|t| (t.height > 0 && t.height < u32::MAX as u64).then_some(t.height as u32)));
        }
        match self.get_raw_transaction_verbose(txid).await {
            Ok(v) => Ok(Some(v.get("height").and_then(Value::as_u64).filter(|h| *h > 0).map(|h| h as u32))),
            Err(Error::Rpc(e)) if e.contains("-5") || e.contains("not found") || e.contains("No such") => Ok(None),
            Err(e) => Err(e),
        }
    }

    /// Whether `[node] url` names a lightwalletd server.
    pub fn is_lightwalletd(&self) -> bool {
        self.lwd.is_some()
    }

    /// The block at `height` as the scanner reads it. From a node it is the raw block,
    /// parsed. From lightwalletd it is the compact block's height, hash and predecessor,
    /// with the full transaction of every entry that has Orchard or Ironwood actions (the
    /// scanner reads nothing else), in block order.
    pub async fn get_block_parsed(&self, height: u32, params: &ChainParams) -> Result<ParsedBlock, Error> {
        let Some(l) = &self.lwd else {
            return crate::block::parse_block(&self.get_block_raw_by_height(height).await?, params);
        };
        use zcash_primitives::transaction::Transaction;
        use zcash_protocol::consensus::{BlockHeight, BranchId};
        let b = l.block(height).await?;
        let branch = BranchId::for_height(params, BlockHeight::from_u32(height));
        let mut txs = vec![];
        for t in b.vtx.iter().filter(|t| !t.actions.is_empty() || !t.ironwood_actions.is_empty()) {
            let id: [u8; 32] = t.txid[..].try_into().map_err(|_| Error::Rpc(format!("lightwalletd GetBlock {height}: bad txid")))?;
            let raw = l.c.transaction(&id).await?.ok_or_else(|| Error::Rpc(format!("lightwalletd: transaction {} of block {height} not found", display(&id))))?;
            let tx = Transaction::read(&raw.data[..], branch).map_err(|e| Error::Parse(format!("transaction {}: {e}", display(&id))))?;
            if *tx.txid().as_ref() != id {
                return Err(Error::Rpc(format!("lightwalletd: asked for {} and got another transaction", display(&id))));
            }
            txs.push(tx);
        }
        Ok(ParsedBlock {
            height,
            hash: b.hash[..].try_into().expect("checked length"),
            prev_hash: b.prev_hash[..].try_into().expect("checked length"),
            txs,
        })
    }

    /// Basic auth (cookie auth uses user `__cookie__` and the cookie file's contents as password).
    pub fn with_basic_auth(mut self, user: impl Into<String>, password: impl Into<String>) -> Self {
        self.auth = Some((user.into(), password.into()));
        self
    }

    pub async fn call<T: DeserializeOwned>(&self, method: &str, params: Value) -> Result<T, Error> {
        if self.lwd.is_some() {
            return not_over_lwd(method);
        }
        let body = json!({"jsonrpc": "2.0", "id": 1, "method": method, "params": params});
        let mut req = self.http.post(&self.url).json(&body);
        if let Some((u, p)) = &self.auth {
            req = req.basic_auth(u, Some(p));
        }
        let resp = req
            .send()
            .await
            .map_err(|e| Error::Rpc(format!("{method}: {e}")))?;
        let v: Value = resp
            .json()
            .await
            .map_err(|e| Error::Rpc(format!("{method}: bad body: {e}")))?;
        if let Some(err) = v.get("error").filter(|e| !e.is_null()) {
            return Err(Error::Rpc(format!("{method}: {err}")));
        }
        serde_json::from_value(v.get("result").cloned().unwrap_or(Value::Null))
            .map_err(|e| Error::Rpc(format!("{method}: result: {e}")))
    }

    pub async fn get_blockchain_info(&self) -> Result<BlockchainInfo, Error> {
        if let Some(l) = &self.lwd {
            // lightwalletd names the chain and its current branch; it reports no pools,
            // no upgrade heights and nothing pruned.
            let info = l.c.info().await?;
            let tip = l.tip().await?;
            return Ok(BlockchainInfo {
                chain: info.chain_name,
                blocks: tip,
                bestblockhash: display(&l.block(tip).await?.hash),
                estimatedheight: None,
                consensus: Some(json!({"chaintip": info.consensus_branch_id})),
                value_pools: None,
                rest: serde_json::Map::new(),
            });
        }
        self.call("getblockchaininfo", json!([])).await
    }

    pub async fn get_best_block_hash(&self) -> Result<String, Error> {
        if let Some(l) = &self.lwd {
            let tip = l.tip().await?;
            return Ok(display(&l.block(tip).await?.hash));
        }
        self.call("getbestblockhash", json!([])).await
    }

    pub async fn get_block_count(&self) -> Result<u32, Error> {
        if let Some(l) = &self.lwd {
            return l.tip().await;
        }
        self.call("getblockcount", json!([])).await
    }

    pub async fn get_block_hash(&self, height: u32) -> Result<String, Error> {
        if let Some(l) = &self.lwd {
            return Ok(display(&l.block(height).await?.hash));
        }
        self.call("getblockhash", json!([height])).await
    }

    /// Raw serialized block (verbosity 0) by height.
    pub async fn get_block_raw_by_height(&self, height: u32) -> Result<Vec<u8>, Error> {
        if let Some(l) = &self.lwd {
            let _ = (l, height);
            return not_over_lwd("a raw block");
        }
        let h: String = self
            .call("getblock", json!([height.to_string(), 0]))
            .await?;
        hex::decode(h).map_err(|e| Error::Rpc(format!("getblock hex: {e}")))
    }

    /// Raw serialized block (verbosity 0) by display hash.
    pub async fn get_block_raw_by_hash(&self, hash: &str) -> Result<Vec<u8>, Error> {
        if let Some(l) = &self.lwd {
            let _ = (l, hash);
            return not_over_lwd("a raw block");
        }
        let h: String = self.call("getblock", json!([hash, 0])).await?;
        hex::decode(h).map_err(|e| Error::Rpc(format!("getblock hex: {e}")))
    }

    /// Raw transaction bytes (verbose = 0).
    pub async fn get_raw_transaction(&self, txid: &str) -> Result<Vec<u8>, Error> {
        if let Some(l) = &self.lwd {
            let id = crate::from_display_hex(txid)?;
            return match l.c.transaction(&id).await? {
                Some(t) => Ok(t.data),
                None => Err(Error::Rpc(format!("getrawtransaction: {txid} not found in mempool or best chain"))),
            };
        }
        let h: String = self.call("getrawtransaction", json!([txid, 0])).await?;
        hex::decode(h).map_err(|e| Error::Rpc(format!("getrawtransaction hex: {e}")))
    }

    /// Verbose transaction JSON (includes `height` and `confirmations` when mined).
    pub async fn get_raw_transaction_verbose(&self, txid: &str) -> Result<Value, Error> {
        if let Some(l) = &self.lwd {
            let _ = (l, txid);
            return not_over_lwd("a verbose transaction");
        }
        self.call("getrawtransaction", json!([txid, 1])).await
    }

    /// Broadcasts a raw transaction; returns its txid (display hex).
    pub async fn send_raw_transaction(&self, raw: &[u8]) -> Result<String, Error> {
        if let Some(l) = &self.lwd {
            // The txid is computed here: lightwalletd's reply does not carry it reliably.
            use zcash_primitives::transaction::Transaction;
            use zcash_protocol::consensus::BranchId;
            let branch = raw
                .get(8..12)
                .and_then(|b| BranchId::try_from(u32::from_le_bytes(b.try_into().ok()?)).ok())
                .ok_or_else(|| Error::Parse("sendrawtransaction: not a v5/v6 transaction".into()))?;
            let tx = Transaction::read(raw, branch).map_err(|e| Error::Parse(format!("sendrawtransaction: {e}")))?;
            l.c.send(raw).await?;
            return Ok(crate::display_hex(tx.txid().as_ref()));
        }
        self.call("sendrawtransaction", json!([hex::encode(raw)]))
            .await
    }

    /// Regtest only: mine `n` blocks to the configured miner address.
    pub async fn generate(&self, n: u32) -> Result<Vec<String>, Error> {
        if let Some(l) = &self.lwd {
            let _ = (l, n);
            return not_over_lwd("generate");
        }
        self.call("generate", json!([n])).await
    }

    /// `z_gettreestate`: raw JSON (contains `ironwood.commitments.finalState` from NU6.3).
    pub async fn z_get_treestate(&self, hash_or_height: &str) -> Result<Value, Error> {
        if let Some(l) = &self.lwd {
            let h: u32 = hash_or_height.parse().map_err(|_| Error::Rpc("z_gettreestate: a height is needed over lightwalletd".into()))?;
            let ts = l.c.tree_state(h).await?;
            // An empty pool comes back as an empty string; a node says "000000".
            let state = if ts.ironwood_tree.is_empty() { "000000".to_string() } else { ts.ironwood_tree };
            return Ok(json!({"height": h, "hash": ts.hash, "ironwood": {"commitments": {"finalState": state}}}));
        }
        self.call("z_gettreestate", json!([hash_or_height])).await
    }

    /// Mempool txids.
    pub async fn get_raw_mempool(&self) -> Result<Vec<String>, Error> {
        if let Some(l) = &self.lwd {
            let _ = l;
            return not_over_lwd("the mempool");
        }
        self.call("getrawmempool", json!([])).await
    }
}
