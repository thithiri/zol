# The ZOL testnet beta for Fly.io: three operators (zol-zcashd + zol-gateway each), the
# house and Caddy in one machine. Built from the bundle infra/fly/deploy.sh stages.
# Ubuntu 24.04 matches the binaries' glibc (2.39).
FROM caddy:2.8.4-alpine AS caddy

FROM ubuntu:24.04
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl sqlite3 age util-linux \
 && rm -rf /var/lib/apt/lists/* \
 && useradd --system --create-home --home-dir /home/zol --shell /usr/sbin/nologin zol
COPY --from=caddy /usr/bin/caddy /usr/bin/caddy
COPY bin/ /usr/local/bin/
COPY site/ /var/www/zol/
COPY Caddyfile /etc/caddy/Caddyfile
COPY start.sh /usr/local/bin/start.sh
RUN chmod 0755 /usr/local/bin/* && chmod -R a+rX /var/www/zol
ENV XDG_DATA_HOME=/tmp/caddy \
    XDG_CONFIG_HOME=/tmp/caddy
EXPOSE 8080
CMD ["/usr/local/bin/start.sh"]
