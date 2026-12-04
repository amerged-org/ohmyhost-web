# Post-quantum transport security is live on ohmyho.st

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · December 4, 2026

Every public ohmyho.st edge (`ohmyho.st`, `app.ohmyho.st`, `docs.ohmyho.st`, `db.ohmyho.st`, and hosted application domains) now negotiates **TLS 1.3** with hybrid **`X25519MLKEM768`** key exchange and `TLS_AES_256_GCM_SHA384`. Passive traffic captured today stays protected against harvest-now, decrypt-later attacks without changing a line of your application code.

<figure class="fig"><img src="/images/post-quantum-transport-map.png" alt="End-to-end post-quantum transport map showing browsers, coding agents, and Node 24+ CLI connecting via TLS 1.3 X25519MLKEM768 to Cloudflare edge, over internal Service Bindings, to managed Postgres." width="1200" height="675" fetchpriority="high" decoding="async"><figcaption>Public traffic negotiates hybrid X25519MLKEM768 at Cloudflare's edge, while Worker-to-Postgres calls travel exclusively over internal Service Bindings.</figcaption></figure>

## Why harvest-now, decrypt-later matters today

Symmetric ciphers such as `AES-256-GCM` and hashes such as `SHA-256` hold up well against quantum algorithms. Classical asymmetric key exchange (`X25519` or `P-256`) does not: Shor's algorithm breaks elliptic-curve discrete logarithms once a sufficiently large fault-tolerant quantum computer exists.

An attacker who records encrypted TLS traffic in 2026 and decrypts the session key years later does not need to crack certificates in real time. That is why hybrid key exchange matters first. `X25519MLKEM768` pairs classical `X25519` with NIST `ML-KEM-768` in the same TLS 1.3 handshake, so recorded session keys remain protected even if either primitive is later broken.

<figure class="fig"><img src="/images/post-quantum-hndl-shield.png" alt="Comparison between classical X25519 key exchange alone and hybrid X25519MLKEM768 against harvest-now, decrypt-later attacks." width="1200" height="675" loading="lazy" decoding="async"><figcaption>Classical X25519 alone leaves recorded sessions exposed once a cryptanalytically relevant quantum computer exists; hybrid X25519MLKEM768 closes that gap in transit.</figcaption></figure>

## How ohmyho.st protects each hop

- **Public web, API, and Postgres edges.** Every TLS handshake reaching `ohmyho.st`, `app.ohmyho.st`, `docs.ohmyho.st`, `db.ohmyho.st`, or your custom project domain negotiates `X25519MLKEM768` whenever the client supports it.
- **Worker to managed Postgres.** Applications deployed on ohmyho.st do not cross the public internet to query [PGCF](https://github.com/amerged-org/cloudflare-postgres). Both application SQL calls and Native Auth calls traverse same-account Cloudflare Service Bindings (`PGCF_EDGE` and `PGCF_API`), and the Rust gateway authenticates upstream to PostgreSQL strictly with `SCRAM-SHA-256`.
- **Interactive `psql` and encrypted exports.** The CLI `psql` bridge (`ohmyhost database psql`) and recovery export workers inherit runtime OpenSSL key exchange with system root CA verification (`rejectUnauthorized: true`). On **Node.js 24 or newer** (OpenSSL 3.5+), CLI WebSocket connections to `db.ohmyho.st` negotiate `X25519MLKEM768` automatically.
- **Data at rest.** Stored secrets, tokens, and encrypted SQL exports use `AES-256-GCM`, `HKDF-SHA-256`, and `HMAC-SHA-256`.

## What stays classical today and what shifts in 2027

We prefer naming exact cryptographic boundaries rather than making blanket claims. Three parts of the chain move in staged steps:

1. **PGCF node tunnels (`cloudflared --post-quantum`).** We audited both EU and US PGCF regions (`cloudflared 2026.11.1` over QUIC) and enabled `--post-quantum` in the [PGCF node image configuration](https://github.com/amerged-org/cloudflare-postgres) so it rolls out cleanly with the next signed node image without interrupting live database connections.
2. **X.509 certificate signatures.** Edge certificates remain classical `ECDSA P-256` today. Signature forgery requires an active quantum attack at handshake time rather than retrospective decryption, and Cloudflare's Merkle Tree Certificates transition starts in Q1 2027.
3. **Zero Trust Access tokens and third-party APIs.** Access PQ-JWT verification follows Cloudflare's Q2 2027 schedule, and outbound webhooks or third-party `fetch()` calls use hybrid PQ key exchange whenever the destination server supports it.

<figure class="fig"><img src="/images/post-quantum-roadmap-2026-2027.png" alt="Summary of active December 2026 post-quantum protections on ohmyho.st compared against staged node-image tunnel PQ and 2027 Cloudflare transitions." width="1200" height="675" loading="lazy" decoding="async"><figcaption>What runs in production today versus the staged PGCF tunnel update and 2027 certificate transitions.</figcaption></figure>

## Verify the handshake yourself

With OpenSSL 3.5 or newer on your workstation, test `db.ohmyho.st` or any hosted domain directly:

```sh
echo | openssl s_client \
  -connect db.ohmyho.st:443 \
  -servername db.ohmyho.st \
  -groups X25519MLKEM768:X25519
```

You should see `Negotiated TLS1.3 group: X25519MLKEM768` and `Cipher: TLS_AES_256_GCM_SHA384`. For the full transport table, Node.js runtime recommendations, and webhook SSRF rules, read the [Post-quantum security guide](https://docs.ohmyho.st/post-quantum-security) and [Postgres documentation](https://docs.ohmyho.st/database).

[Read the security docs](https://docs.ohmyho.st/post-quantum-security) · [Postgres guide](https://docs.ohmyho.st/database) · [Home](/)
