//! Checks that a lightwalletd server gives the scanner what a Zakura node does: for the
//! last N settled testnet blocks, the same height, hash, predecessor and shielded
//! transactions; the same tree state; the same answer for a transaction's height.
//! `cargo run --release --example lwd_check -- grpcs://testnet.zec.rocks:443 http://127.0.0.1:18232/ [N]`

use zol_zcash::{display_hex, node::NodeClient, params::ChainParams};

#[tokio::main]
async fn main() {
    let a: Vec<String> = std::env::args().collect();
    let lwd = NodeClient::new(a[1].clone());
    let rpc = NodeClient::new(a[2].clone());
    let n: u32 = a.get(3).and_then(|s| s.parse().ok()).unwrap_or(120);
    assert!(lwd.is_lightwalletd() && !rpc.is_lightwalletd());
    let params = ChainParams::TESTNET;

    let (li, ri) = (lwd.get_blockchain_info().await.unwrap(), rpc.get_blockchain_info().await.unwrap());
    println!("lightwalletd: chain {} at {}, branch {:?}", li.chain, li.blocks, li.chaintip_branch());
    println!("node:         chain {} at {}, branch {:?}", ri.chain, ri.blocks, ri.chaintip_branch());
    assert_eq!(li.chain, ri.chain);
    assert_eq!(li.chaintip_branch(), ri.chaintip_branch());

    let top = li.blocks.min(ri.blocks) - 12;
    let (mut shielded, mut last_tx) = (0, None);
    for h in top - n + 1..=top {
        let (l, r) = (lwd.get_block_parsed(h, &params).await.unwrap(), rpc.get_block_parsed(h, &params).await.unwrap());
        assert_eq!((l.height, l.hash, l.prev_hash), (r.height, r.hash, r.prev_hash), "block {h}");
        assert_eq!(display_hex(&l.hash), lwd.get_block_hash(h).await.unwrap());
        // The scanner reads Orchard and Ironwood bundles only.
        let want: Vec<[u8; 32]> = r.txs.iter().filter(|t| t.orchard_bundle().is_some() || t.ironwood_bundle().is_some()).map(|t| *t.txid().as_ref()).collect();
        let got: Vec<[u8; 32]> = l.txs.iter().map(|t| *t.txid().as_ref()).collect();
        assert_eq!(got, want, "shielded transactions of block {h}");
        shielded += got.len();
        if let Some(t) = got.last() {
            last_tx = Some((display_hex(t), h));
        }
    }
    println!("blocks {}..={top}: same height, hash, predecessor and {shielded} shielded transactions", top - n + 1);

    let state = |v: serde_json::Value| v.pointer("/ironwood/commitments/finalState").and_then(|s| s.as_str()).map(str::to_owned);
    let (lt, rt) = (lwd.z_get_treestate(&top.to_string()).await.unwrap(), rpc.z_get_treestate(&top.to_string()).await.unwrap());
    assert_eq!(state(lt), state(rt));
    println!("same Ironwood tree state at {top}");

    if let Some((txid, h)) = last_tx {
        assert_eq!(lwd.transaction_height(&txid).await.unwrap(), Some(Some(h)));
        assert_eq!(rpc.transaction_height(&txid).await.unwrap(), Some(Some(h)));
        assert_eq!(lwd.get_raw_transaction(&txid).await.unwrap(), rpc.get_raw_transaction(&txid).await.unwrap());
        println!("same height and bytes for transaction {txid}");
    }
    let none = "00".repeat(32);
    assert_eq!(lwd.transaction_height(&none).await.unwrap(), None);
    assert_eq!(rpc.transaction_height(&none).await.unwrap(), None);
    println!("ok");
}
