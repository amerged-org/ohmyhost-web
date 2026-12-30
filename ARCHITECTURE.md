# Architecture

## What this repository is

The website of ohmyho.st: a Cloudflare Worker that renders a tree of markdown pages, plus the agent
surface those pages index. It is deployed independently of the platform and holds no customer data,
no credential and no backend logic.

## Boundaries

| Owner           | Surface                                                                                                                                                                                                                                                   |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| This repository | every page of `https://ohmyho.st` — `/brand`, `llms.txt`, `AGENTS.md`, `mcp.json`, `mcp-tools.json`, `/skills/*`, `/.well-known/*`, the sitemap, robots, the social cards and the site's own `/want`, `/stats.json`, `/status.json` and contact endpoints |
| The platform    | `https://ohmyho.st/releases/*`, `/client-release.json` and `/0.sh` (the released clients), `omh.st`, `check.omh.st` and `*.check.omh.st` (project addresses), the REST API at `app.ohmyho.st`                                                             |

Cloudflare does not allow a route on a hostname that already has a custom domain, so the split is a
service binding rather than a DNS move: `ohmyho.st` stays attached to the platform's entry Worker,
which answers the paths above itself and hands every other request to this Worker. This repository
releases without touching DNS, and removing the binding puts the platform Worker back in charge.

## Content

`content/<path>/` is a page, and the folder path is its URL. Each page carries `page.json` (title,
description, kind, status, social card and, for an article, author and dates) and `content.md`
(prose only). The build compiles the tree into the Worker bundle: a Worker has no filesystem.

Published numbers are resolved at build time from `platform-inputs.json` and `content/data/*.json`
through a closed token vocabulary (`{{ usd … }}`, `{{ credits … }}`, `{{ rate … }}`, `{{ table … }}`,
`{{ figure … }}`). An unknown token, or one naming a vendor, workload or unit that does not exist,
fails the build. That is what keeps a published price traceable to a source.

## Platform inputs

`platform-inputs.json` is written by the platform's `prepare-web-inputs.mjs` and reviewed here as an
ordinary pull request. It carries the credit rate card, the Skill catalog, the MCP tool catalog and
the current client release, together with the platform commit it was generated from. The build reads
only that committed file, so a build is deterministic and offline.

## Decisions

| ID   | State       | Decision                                                                                                                                           |
| ---- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| W001 | Implemented | The website is its own public MIT repository. The platform publishes a source-available export under Elastic License 2.0.                          |
| W002 | Implemented | The folder path under `content/` is the URL, and every page carries `page.json` and `content.md`.                                                  |
| W003 | Implemented | Published numbers reach a page only through build-time tokens resolved from the rate card and dated competitor data.                               |
| W004 | Implemented | The agent surface (`llms.txt`, `AGENTS.md`, the Skill pages and the MCP catalog) is served by this repository, generated from the platform inputs. |
| W005 | Implemented | Client downloads, the project-address hostnames and the REST API stay with the platform.                                                           |

| W006 | Implemented | Website and docs share GA4 stream G-C1PWJM238R for consented public page views and fixed-label acquisition actions. The website offers a separate signup and first-payment preference in cookie settings. Prior page analytics consent retains its original purpose. |
| W007 | Implemented | An article illustration is an SVG beside its post (`content/<path>/figures/<name>.svg`), rendered by `node scripts/site-capture.mjs figures` into `public/images/<name>.png` with a source-hash manifest and served at `/images/<name>.png`. |
| W008 | Implemented | Support means the customer's agent reports a bug, issue or feature request with MCP `feedback_submit` or CLI `feedback submit` and follows it with `feedback_status`; the footer links the docs Support page, and `/contact` stays for what an agent cannot report. |

| W009 | Implemented | The website affiliate tab uses a native collapsed `details` disclosure in its Shadow DOM. Click or keyboard activation pins it open; the Ω becomes `>` to close, and outside pointers or Escape also close it. Its separate link opens `docs.ohmyho.st/affiliate`. The amount comes from `plans.flagReferralCredits`; the guide explains the existing flag bonus and referral reward without new enrollment or reward rules. The inline controller is included in each page's existing CSP hash calculation and uses no storage or network. Customer-site powered-by flags and their attribution are unchanged. |
| W010 | Implemented | Release notification: each public host serves its public IndexNow key as a text file at its root, `content/data/indexnow.json` records which key belongs to which host, and `scripts/indexnow-submit.mjs` posts that host's sitemap URLs to IndexNow only after its release is live and only with `--submit`. The website Worker serves `/<key>.txt` for `ohmyho.st`; the documentation repository commits the `docs.ohmyho.st` key file at its root. The keys are public; the platform repository documents which key belongs to which host. |

Owner-supplied screenshots are copied unchanged to `public/shots/<name>.png` and served at
`/shots/<name>.png`, using lowercase letters, digits and hyphens in the name. Articles declare each
screenshot's original dimensions and descriptive alt text. This leaves the W007 SVG illustration
sources, rendering and manifest unchanged.

The reviewed OpenAI submission videos are immutable static MP4s at
`/review/2026-10-08/ohmyhost-review.mp4`, `/review/2026-10-08/ohmyhost-review-v2.mp4` and
`/review/2026-10-08/ohmyhost-review-v3.mp4`. Each previous video remains unchanged when another
revision is added. Only these exact files and their parent directories are admitted
by the asset upload rules; raw captures and internal review records are excluded. The Worker strips
request credentials and query parameters, forwards only range and cache-validator headers, and
preserves the asset response's status and headers. Static assets currently answer Range requests
with the complete file and status 200; the small MP4 uses faststart, and publication requires an
exact file-hash readback and observed browser playback. This is a website asset, independent of the
platform's immutable client downloads.

## Editorial SEO and response caching

The homepage and editorial JSON-LD graphs share the `WebSite` identity from
`src/site-identity.ts`. Editorial metadata accepts ISO dates or explicit timestamps with timezones.
The primary website and organization name is `OhMyHost` (owner revision, 2026-11-30).
The hosting address `ohmyho.st` is their shared `alternateName`. The site uses the primary name
in search metadata, social cards, navigation and downloadable artwork. Page preparation applies
the wordmark to the approved templates and preserves URLs, CLI commands and platform flag labels.
Existing dates retain their original day and are serialized at the UTC day boundary for schema and
Open Graph; midnight represents the stored day's precision, not a recovered publication clock time.
Explicit timestamps retain their clock time. Build time never substitutes for publication time.

The canonical host permanently upgrades HTTP while retaining path and query. Known editorial
trailing-slash routes redirect to their slashless page; unknown paths still return 404. Markdown
mirrors and negotiated Markdown advertise the HTML canonical through the HTTP Link header, and
Accept quality weights select the representation with HTML winning ties.

The XML sitemap includes the homepage, the blog index, every published article and comparison, the
approved agent, migration and framework pages, and `/pricing`, `/about`, `/contact` and
`/open-source` (owner revision, 2026-12-22). The Worker applies the same policy through
`X-Robots-Tag`. Other editorial pages and separate Markdown URLs stay crawlable and serve
`noindex, follow`. The full route registry continues to drive redirects, caching and content
negotiation.

`src/editorial-response.ts` generates weak body validators for anonymous editorial responses and
returns 304 only for a matching representation. Browser HTML navigation is private and revalidated
because the agent prompt can contain a region hint; other anonymous representations allow a
five-minute shared freshness period. Vary covers Accept, Cookie, Authorization and fetch metadata.
Any cookie, authorization header, referral or UTM query or Set-Cookie response keeps no-store and omits
validators. Dynamic API, contact and login responses retain their existing policies.

Valid, bounded `utm_*` entry parameters follow known internal navigation links without a website
cookie. The local `/login` redirect carries the validated referral source, literal
`intent=signup` hint and recognized paid campaign labels to the portal. The website uses the same
public campaign field allowlist for this handoff and its consented GA4 page views. The platform owns signup attribution.

Creator links use a single public `r` value. The Worker maps only registered placements in
`src/paid-campaign.ts` to source, medium, campaign and content labels. Duplicate sources,
unregistered codes in the reserved `sp-j27-` namespace and conflicting campaign fields do not
establish a creator attribution. Existing `ref-` and `flag-` cookies take precedence over creator
links. The last valid creator link otherwise wins under the existing referral cookie policy.
The same choice drives the portal redirect, direct portal links and the optional first-account
signup link in the copied agent prompt. Existing sign-ins and guest flows stay available.

The consented page tag uses that same closed registry to rebuild the measurement URL. It labels
creator entries only when the query matches the Worker-selected source. A later login click or
prompt copy can retain that placement without recording a second landing. No raw referral code
or private query goes to GA4. The website does not infer a signup or deployment from a click.
Conversion receipts keep their separate consent and campaign validation.

The production portal delivers confirmed events to an isolated `/analytics/conversion-receipt` iframe
on ohmyho.st. The frame checks the parent origin, current conversion grant and grant timestamp before
loading GA4. It sends a signup or the first paid subscription, without a portal page view. A random
receipt ID suppresses duplicate submissions in that browser. The portal owns event verification,
the subscription amount before tax, its currency, and eligibility from the consent timestamp.

The homepage, content pages and brand guide share the Free plan banner, sticky primary
navigation and start dialog. The banner links to the Free plan card. Pricing and FAQ lead to
the corresponding homepage sections. Docs opens the documentation.
“Start in 1 click” opens the setup prompt, and the 44 px door icon at the right links to `/login`.
The shared navigation follows the device's color scheme on mobile and supports manual theme
selection on desktop.

The homepage opens the 72-second V23 film on request. Its Markdown representation is served at
`/index.md`. The brand guide and content pages link to their own `.md` path from their illustrated
heroes. Twelve approved WebP backgrounds are served directly under `/images/`. The blog index, pricing, About
and Lovable migration pages have editorially selected motifs. Other pages select one from the
same set using their canonical path, so publishing an article preserves the art on existing pages.
The heading and the Markdown action remain HTML so they work independently of the image.

The small-app workload includes its deployed script and mail sender zone. The five-project example
adds four quiet workloads to that complete workload; its prose states when the monthly credits
need a top-up. The homepage links to the generated breakdown and derives its rounded small-app
total from the same workload, pricing functions and rate card.

## Approved alternative-positioning copy — 2026-09-21

The homepage H1 reads “Cloud for Small Software”. The visible lead, search description, Open Graph
and X descriptions, and SoftwareApplication description share the English copy in
`src/home-positioning.ts`. It lists Vercel, Supabase, Resend, AWS, and Azure in that order. The
deployment section covers the first live preview, and the use cases span personal tools, team
workflows and production apps. The three-provider price comparison has its own workload and rates.

The homepage preview uses `/og/cloud-for-small-software.png`. The previous image address remains
available to existing links. Editorial previews use each page's own subject and the shared OhMyHost
identity. The original design templates stay immutable.

The homepage omits the extra credit-balance paragraph beneath its lead to keep the primary start action higher in the initial viewport (owner correction, 2026-09-21).

The homepage retains the approved headline and lead. The Ship it cover opens a native video
player with landscape and portrait sources and optional English captions. The Worker serves
only the media listed during preparation. It preserves native byte ranges and supports seeking
when static assets return the entire film. Only the homepage adds same-origin media to its HTML
policy. The six agent marks each copy the shared setup prompt. When clipboard access is
unavailable, the prompt dialog offers a selectable copy.

Page preparation moves the original animated diagram below the film. The six groups of
feature links, Markdown mirror and SoftwareApplication feature list use
`content/data/home-features.json`. The homepage has its own sitemap modification date.

The homepage's `#how` section presents projects, credits, budgets and deployment diagnostics
through MCP, the CLI and the REST API. Native radio buttons select a task. Each example uses the shared code-copy
handler, and the Markdown mirror includes every example. “Copy prompt to start” copies the
shared setup prompt. The command examples and section copy live in `content/data/home-commands.json`.

The “Start in 1 click” and “Copy prompt to start” actions open a
viewport-bounded dialog in the current tab and start the clipboard write on the same click. The
dialog reports the clipboard result and uses the homepage terminal styles for the selectable prompt
and copy control. The copy button briefly replaces its icon with a green checkmark after a successful
write. Dismissing the dialog restores focus to the action that opened it. Page preparation adds the
dialog to the supplied homepage template.

The homepage preserves the original comparison heading/lead/cards hierarchy: attribution is a
single short line below the cards, pricing has one concise metering/reset note linking to usage
rates, and the closing CTA says “No card required.” (owner layout correction, 2026-09-21).
SEO and social metadata are unchanged by this correction.

The homepage EU answer states that transactional mail is processed in the US by the platform's mail provider, replacing the earlier "platform's mail region" wording (approved copy, 2026-09-24); the template and brand artifacts are unchanged.

The footer bottom row is a sibling of the link grid, spanning its full width with “© 2026 ohmyho.st — Made in Europe” at the left and the existing cookie-settings button at the right, without wrapping (2026-09-21).

The shared footer shows a GitHub icon below Status in the brand block and links directly to the
public ohmyho.st platform repository.

Every editorial fenced prompt or command has a keyboard-accessible copy icon which copies that block’s full text, with success/error feedback and the existing clipboard fallback. Text prompts wrap for narrow screens; Markdown content and metadata remain unchanged.

The About page explains the product, intended builders, agent deployment, credits and portability, with a short founder paragraph linking Sebastian Mertens to LinkedIn (owner revision, 2026-09-30); founder photos, registration detail, the obsolete “Not yet” inventory and About-page Person markup remain absent. Operator disclosures remain on legal pages, and the client/site/documentation licences are described accurately.

The September 2026 copy audit corrects portal/CLI descriptions, default database idle timing, retained-resource costs, shared/isolated data and funded-service grace wording; deployment examples describe only actual plan/execute pairs. The owner supplied the homepage’s approximately 30-second deployment wording. Brand templates retain their original geometry but receive current copy, valid CLI examples and dated, data-derived plan prices. The changelog and open-source inventory cover verified releases and the MIT website repository. Billing availability and handle-rollout claims are outside this editorial release.

## Approved credit expiry copy — 2026-10-30

Monthly subscription credits (Free and Paid) have no rollover and expire at the end of their period, and they are spent before one-time credits. One-time credits (top-ups, automatic recharge, signup bonus and referral) never expire and stay usable after a downgrade to Free; only an effective Paid workspace buys top-ups or turns on automatic recharge. The Paid pricing card keeps its “Top-ups never expire” chip. The usage report (MCP `organization_usage_get`, CLI `ohmyhost credits usage`) takes no month and no cursor: it lists the billed charges of the last 14 UTC days by day, project and meter, plus what each project used so far this month, and older days are not kept. Pricing, comparisons, agent discovery and the imported platform guidance use the same rules. This replaces the 2026-09-27 rule under which top-ups expired on the effective downgrade to Free.

## Editorial links and founder attribution — 2026-09-30

The existing homepage n8n logo tile links directly to the published
`@amerged/n8n-nodes-ohmyhost` package on npm (owner-approved, 2026-11-05). Page preparation
adds the link while preserving the immutable homepage template and the tile's existing layout.
The link makes no claim of n8n Cloud verification.

The Zapier tile in the same section links directly to the ohmyhost app in the Zapier directory.
The Make and Composio tiles display their logos as labels.

Existing article bylines and the homepage founder signature link directly to Sebastian Mertens's LinkedIn; author metadata and structured data retain their current structure. The approved homepage source remains immutable and page preparation adds the founder link.

Every published article needs an incoming link from another published editorial body; a read-only audit checks this separately from the blog index and shared navigation. An independent editorial linking pass revisits older relevant pages before publishing and checks the links afterwards. New articles have an editorial limit of one per day, with no daily quota or scheduler; updates retain the original publication date.

## Astro hosting launch

The Astro landing page and criteria-based 2027 comparison use the existing content tree, metadata, Markdown mirror and sitemap pipeline. The shared developers footer links Astro hosting without changing the approved homepage/brand geometry. Framework discovery and documentation aliases include Astro. Support and case-study publication are held until the platform and Seb Builds Production acceptance succeed; article dates are actual 2026 publication dates, and the title targets the coming year. The comparison states the operator affiliation and contains no unverified benchmark winner or hardcoded competitor prices.

The owner explicitly approved adding Astro to the homepage stack paragraph, FAQ and logo grid on 2026-10-17. Page preparation applies this addition to the immutable source; the sixth logo uses six desktop columns and the existing three mobile columns and the official Astro gradient logomark from https://astro.build/press/.

## Homepage PageSpeed corrections — 2026-10-18

The [mobile report](https://pagespeed.web.dev/analysis/https-ohmyho-st/bmwgzzaomx?form_factor=mobile) identified low-contrast secondary labels, ambiguous Details links, a synchronous initial scroll measurement and competing SVG animations. Preparation keeps the approved source immutable, applies contrast to existing text selectors, gives the comparison and cookie links distinct accessible names, preloads the existing hero fonts and updates scroll progress through a transform after first paint. The moving SVG dots retain their motion without an additional entrance animation; the halo uses equivalent ellipse opacity instead of animating gradient stop-opacity. Reduced-motion behavior remains. Cookie consent and analytics loading rules are unchanged.

The same audit pass gives the existing brand-page demo switch and range their accessible names through preparation, with a proper switch role and button type. The immutable brand template and visible component styling remain unchanged.

## Approved Free-plan copy and comparisons — 2026-10-22

The homepage opens with a slim band above the navigation, “Always Free · no credit card ›”, that links to the Free plan card (`#free-plan`). The Free card, the band under the stack, the FAQ answer, the closing call to action, the Free offer in the structured data and the pricing page all say that the 200 credits renew every month; the FAQ and the card state that a customer-owned domain works on Free with the Powered by flag. The search title and meta description name the free plan; the owner-approved Open Graph and X copy is unchanged. The approved homepage source stays immutable and the changes are applied in `scripts/prepare-pages.mjs` (owner-approved, 2026-10-22).

The Free card links to the free-plan comparison and the all-in-one comparison, `/pricing`, `/vs/supabase` and `/vs/vercel` link to both, and `llms.txt` summarizes the product as app hosting and managed Postgres on one balance with a free allowance and lists both comparisons.

The all-in-one comparison no longer scores or ranks platforms (owner decision 2026-09-28 for comparisons without rankings, applied here 2026-10-22). It compares ohmyho.st, Appwrite, Netlify, InsForge, Firebase and Nhost by capability with the labels Included, Integration, Paid only and Not provided. Appwrite, Netlify and InsForge figures are recorded in `content/data/vendors.json` with dated full-page screenshots and extracted page text in `evidence/all-in-one-20261022*`; the free-plan comparison lists the same three. A column a provider's page does not show is marked “Not checked” instead of guessed.

## PGCF public pricing and locations — 2026-10-26

The platform input now includes canonical `databaseSizes` alongside the active rate card. Page preparation emits those recipes into generated pricing; the size table, workload calculations and chart use `pgcf.memory.active` in MiB-hours. Retired Neon meters remain in historical platform accounting but do not appear as current website prices. Database disk and seven-day backups are included, with no separate database CPU, network or connection charge. Customer files and Worker resources retain their own rates. Workload examples declare their RAM and active-time assumptions; the five-project example remains the exact sum of four quiet projects and one small app.

New projects provision PGCF databases, new files and builds in their selected US or EU region. The authorized existing application migration uses US Contabo infrastructure; retained Cloudflare R2 object locations remain independent. Public instructions preserve the new-project location choice and distinguish recorded storage custody after an authorized move. The subprocessor register keeps Neon for active platform control databases in their existing EU placement and retained application data, and names Contabo GmbH using its official legal notice; it makes no new claim that an account-specific DPA has been concluded. The MSA revision and accepted text remain unchanged; current tariffs are disclosed on pricing pages, while the privacy notice identifies a dated infrastructure disclosure update.

The immutable homepage design source is unchanged. Its existing reviewed-copy preparation replaces database prices, included backups and the location answer. Publishing these claims requires the matching platform cutover and client release; preparing the local candidate is not live release evidence.

Every page description is 150 to 160 characters, the range Bing's SEO check asks for; page preparation fails below 150, and the social card of each changed page is rendered again. The 14 descriptions that were shorter keep their facts and add one claim the page itself makes. The `/brand` description is lengthened in the reviewed-copy preparation (owner-approved, 2026-11-01); the brand template stays immutable. Every document page opens with one bar: "Updated <date> by Sebastian Mertens" linking to LinkedIn, a "Copy page as .md" button that copies the Markdown mirror, and a one-line hint with the page's `.md` address for LLMs. The bar replaces the article byline in the HTML only; the Markdown keeps it.

On November 16, 2026, the settled GA4 website/docs stream showed enhanced measurement on with page views, scrolls, outbound clicks and file downloads active. Scrolls, outbound clicks and file downloads were then individually disabled; enhanced measurement and page views remained on, with history-change page views off. The saved stream listed only page views and no connected tags. User- and event-level retention was two months, with reset on new activity off; aggregate report retention is separate. After this configuration change, browser network checks observed the consented page view and no Google requests when analytics was denied.

Normal same-window login clicks give the consented tag a short bounded transport window before navigation. A tag callback confirms command processing rather than delivery, so it cannot release that window early. Without consent, and for modified or new-tab links, normal browser navigation is preserved. Blocked or cold tags cannot hold sign-in beyond the local timeout; third-party delivery remains best effort. The destination URL and campaign values are not sent as event parameters.

On November 16, 2026, the existing code-produced `cta_click` was marked as a GA4 key event, counted once per event without a default monetary value. This records a preactivation website action, not a signup, payment or Ads conversion; no derived event was created. Google documents [immediate key-event transmission](https://support.google.com/analytics/answer/9322688?hl=en), and a native foreground click subsequently produced an HTTP 204 Google request for `cta_click`; third-party delivery remains best effort.
