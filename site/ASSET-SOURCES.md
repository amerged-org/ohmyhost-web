# Public-site assets

The supplied v97 home HTML, including explicitly requested section-order changes, is verified by SHA-256 during preparation; the supplied brand HTML retains its own checksum. Generation only wires links, current instructions and the site-requests.js script that copies the agent prompt and drives roadmap voting.

Original logos use Simple Icons 16.30.0 (CC0) and Composio's first-party SVG. Additional Better Auth, Google Drive and Cloudflare/R2 glyphs use the same Simple Icons release; the former Auth0 glyph was removed with the 2026-09-15 auth-support decision. WorkOS and S3 use locally drawn letter/storage substitutes, not claims of official artwork. Respective trademarks remain owned by their brands.

The brand kit renderer in `scripts/brand-assets.mjs` uses the website fonts for its social PNGs. The dark Open Graph format also supplies the fallback `og.png` and its `site/og.svg` source. The local logo.svg is rendered to PNG with resvg. API reference derives from the current public OpenAPI contract. The shared content-page frame derives from the supplied v97 stylesheet.

The Lovable export guide uses three original screenshots supplied by the owner on 2026-10-06, served under `/shots/lovable-export-*.png`. They show Project settings, the Git settings page, and the connected repository with sync status and clone URLs. The files are copied without edits; dimensions and SHA-256 digests are recorded in `evidence/lovable-export-screenshots-20261006.json`. These screenshots are separate from the SVG-derived article illustrations.
