# Changelog

## December 7, 2026

Release `0.1.101` upgrades the **MCP-Loop UI** (`ui://ohmyho.st/*.html`) and project/preview naming for clarity: `app-card`, `my-apps`, `publish-status`, `data-table`, and `action-handoff` render the friendly app or website title as the bold H1 hero, keep `.preview.omh.st` URLs behind the **Open Preview** button instead of inline card copy, strip internal ULID/UUID/hash identifiers, suppress raw English `say_to_user` / `next_action` dumps, fix German singular expiry labels, limit cards to three KISS chips, and add localized **"What else you can do or view"** discovery pills. On the backend, `name` is now optional in `POST /v1/projects`, `project_create`, and `ohmyhost project create` (auto-assigning a deterministic two-word name and matching handle when omitted), `preview_draft` derives a friendly title from `<title>` or `package.json` with a two-word fallback instead of `"Preview app"`, and `Preview` responses expose native `project_name` across synchronized `0.1.101` CLI, MCP, SDK, Runtime, Auth, Docs, and plugin packages.

## December 6, 2026

Release `0.1.100` brings independent Dev and Prod full PostgreSQL SQL (`ohmyhost database sql` / MCP `database_sql` with `read`, `write`, and `admin` modes, transactional multi-statement execution, `--no-transaction`, positional parameters, structured SQL diagnostics, and automatic runtime grant sync), boundary-only PostgreSQL migrations with full DDL/DML/DROP/TRUNCATE support and `mode: "admin"` direct `psql` access (`ohmyhost database access create --mode admin`), and independent in-place Dev and Prod database reset (`ohmyhost database reset` / MCP `database_reset` with configurable `--delete-webhooks`, `--delete-schedules`, `--preserve-schema`, and shared-data protection) across synchronized `0.1.100` CLI, MCP, SDK, Runtime, Auth, Docs, and plugin packages.

Release `0.1.99` introduces the DAU-first **MCP-Loop UI** redesign across remote OAuth (`https://app.ohmyho.st/mcp`, ChatGPT, and Claude) and local `@amerged/ohmyhost-mcp`: five focused zero-ID views (`app-card`, `my-apps`, `publish-status`, `data-table`, and `action-handoff`) under Zero-Network CSP with automatic German/English localization, interactive `ui/message` chat-loop actions, 3-step publishing progress, cross-view navigation, and text-only background reads across synchronized `0.1.99` CLI, MCP, SDK, Runtime, Auth, Docs, and plugin packages.

## December 5, 2026

Release `0.1.98` fixes the `workspace-overview` MCP App UI across remote OAuth (`https://app.ohmyho.st/mcp`, ChatGPT, and Claude) and local `@amerged/ohmyhost-mcp`: `{ items }` and nested `{ projects.items }` / `{ organizations.items }` payloads render structured cards and tables instead of raw fallback JSON, initial renders read `hostContext.toolInfo.tool.name`, `CreditMicros` strings format cleanly as credits, `OrganizationCreditUsage` daily meters sum accurately, and fallback detail serialization redacts nested secret keys across synchronized `0.1.98` CLI, MCP, SDK, Runtime, Auth, and plugin packages.

Release `0.1.97` synchronizes the CLI, local MCP (`@amerged/ohmyhost-mcp`), SDK, Runtime, Auth, Skills, and ChatGPT/Claude plugin packages at `0.1.97`, fixes `/opt/ohmyhost-platform` traversal permissions for non-root container builds, keeps runtime secret delivery aligned after project organization transfers, and updates secret-form retry guidance and mail infrastructure alert handling.

Release `0.1.95` adds seven shared **MCP Apps** views (`ui://ohmyho.st/*.html`, zero-network CSP with `connectDomains: []` and `resourceDomains: []`) across remote OAuth (`https://app.ohmyho.st/mcp`, ChatGPT, and Claude) and local `ohmyhost-mcp`, while keeping JSON text responses unchanged and excluding secret, billing/checkout, token, source, and `api_reference` tools. Read [Interactive MCP Apps in ChatGPT, Claude, and Local Agents](/blog/interactive-mcp-apps-on-ohmyho-st) and the [MCP setup guide](https://docs.ohmyho.st/agents/mcp).

Updated the [quantum-safe hosting guide](/blog/post-quantum-security-on-ohmyho-st) and [post-quantum security documentation](https://docs.ohmyho.st/post-quantum-security) to map ohmyho.st's active hybrid **TLS 1.3 (`X25519MLKEM768`)** controls, Service Binding Postgres isolation, and 2027 certificate roadmap against the December 1, 2026 NSA, CISA, and ONCD advisory ([PP-26-4956](https://media.defense.gov/2026/Dec/01/2004039413/-1/-1/0/CSA_Immediate_Actions_Push_Toward_PQC.PDF)).

## December 4, 2026

Every public edge (`ohmyho.st`, `app.ohmyho.st`, `docs.ohmyho.st`, `db.ohmyho.st`, and hosted application domains) now negotiates **TLS 1.3** with hybrid post-quantum **`X25519MLKEM768`** key exchange, while Worker-to-Postgres connections remain on same-account Service Bindings with `SCRAM-SHA-256` upstream authentication and 256-bit symmetric custody at rest. Database webhooks enforce `https://` on port 443 with no URL fragments and reject `.workers.dev`, `.ohmyho.st`, `.omh.st`, private, and reserved hostnames. Read [Quantum-Safe Hosting: Post-Quantum TLS 1.3 on ohmyho.st](/blog/post-quantum-security-on-ohmyho-st), the [Post-quantum security guide](https://docs.ohmyho.st/post-quantum-security), and the [Postgres documentation](https://docs.ohmyho.st/database).

## November 16, 2026

Release 0.1.59 records that the AI gateway's realtime voice route passed a hosted session on Development and Production: a hosted application opened a session, received the model's audio and transcript events and closed cleanly, and the recorded cost was charged at the AI rate. A session ends after five minutes at most; the provider's keepalive events keep an idle session open until then, so close it from your server. The Skills for building a portable app say so, and CLI and MCP 0.1.59 carry the corrected text. No command, tool or API changed. See [realtime voice](https://docs.ohmyho.st/ai#realtime-voice).

## November 15, 2026

Release 0.1.57 adds Prod-only project creation, adding Dev later, direct Prod deployment with shared data, custom domains in project status and generation-based database webhook subscriptions with private signing-secret output. After a confirmed PostgreSQL statement failure and rollback, migration diagnostics can include both the SQLSTATE and one-based statement index without SQL text. Managed Browser PDF and opt-in request-time Next.js path revalidation have explicit capability and limit contracts; read their guides before enabling them.

## November 14, 2026

Release 0.1.56 adds `ohmyhost github disconnect`, `ohmyhost organization mcp-connections list` and `revoke` and `ohmyhost mail webhook rotate`, with the matching MCP tools, so an agent can manage the GitHub connection, the connected MCP clients and the mail webhook secret without leaving the terminal. An owner can also rotate an installed AI, mail, storage or auth key in place, and a Paid custom hostname is now proven with its own `_omh-project` TXT record.

Release 0.1.55 adds `ohmyhost export download-link` and the MCP tool `project_export_download_link_create`: reading an export reports its progress and never a download address, so you request a signed 24-hour link for a finished export separately. Custom hostnames on Paid projects now need the verified `_omh-project` TXT proof before they are served, and a workspace owner can list and revoke connected MCP clients and disconnect GitHub through the API. Several operations accept an `Idempotency-Key` so that a retried request returns the original result.

## November 13, 2026

Release 0.1.54 updates the Skills that the CLI and MCP packages bundle for private application secrets in a connected chat. A `secret_input_request` link needs no sign-in, names the secret, can generate a random value and expires after one hour; its first save uses it up, even when the write fails. The Skills now tell an agent to confirm the name with `secrets_list` before it relies on `secret_submitted`, to ask for a fresh link when one expired, and to send a value of several lines, such as a PEM key, through the local stdin command instead. The command and tool lists and the API are unchanged.

## November 3, 2026

Release 0.1.48 adds a conditional fallback for answered chat and Responses calls without usable reported cost. Usable reported cost always takes priority, including zero or a cost below the fallback. Other AI modalities keep their existing cost rules. Read the [AI billing guide](https://docs.ohmyho.st/ai#credits-and-budgets) for the fallback and the active rate card calculation.

Release 0.1.47 adds an AI gateway for Paid workspaces. Choose a jurisdiction and use the models orq.ai offers for chat, Responses, image generation and editing, speech-to-text, text-to-speech, classifiers and OCR through injected server credentials. Calls consume prepaid credit under the active AI rate card and contribute to project Stop budgets. Promotion and rollback follow the active revision's AI configuration. See [build AI features](https://docs.ohmyho.st/ai) and the current [pricing](/pricing).

The server-side realtime voice route is available; release 0.1.59 records its hosted acceptance. See [realtime voice](https://docs.ohmyho.st/ai#realtime-voice).

## November 1, 2026

Release 0.1.46 adds table create: `ohmyhost database table create`, the local MCP tool `database_table_create` and `POST /v1/projects/{project_id}/database/tables` create a table in a Dev or Prod database from a list of columns, without a source migration. The table gets the same access as a migration table, a repeated identical request answers that it already exists, and a table watch can attach to it. See [create a table](https://docs.ohmyho.st/database#create-a-table).

Release 0.1.45 adds database table watches: `ohmyhost database watch create` publishes the inserts, updates and deletes of the columns you list as signed `data.<topic>` webhook events, and the matching MCP tools are available. See [table watches](https://docs.ohmyho.st/database#table-watches).

Operation lookups work again for deployments, source changes and projects: `ohmyhost operation get`, every `--wait` and the MCP tool `operation_get` answered "not found" for them since the platform update of October 30. A project rename now ends as succeeded, and a rename to any valid handle publishes. Customer database dumps leave out the platform event schema, and a user token can be created again under the same idempotency key after a rejection.

## October 31, 2026

Release 0.1.42 adds database webhooks, schedules and execution counters, managed with `ohmyhost database webhook`, `database schedule` and `database executions` and the matching MCP tools. Release 0.1.43 makes `ohmyhost credits balance` return the organization balance only, and consumption moves to `ohmyhost credits usage`. Release 0.1.44 counts executions without a separate price, because the cost of a run is the time the database is awake, and turns a project's schedules off when it reaches its Stop budget.

## October 30, 2026

Release 0.1.41 is a breaking client release: the credit account was rebuilt, and every customer database now runs on [PGCF](https://github.com/amerged-org/cloudflare-postgres), the open-source PostgreSQL platform. Neon is retired. Update the CLI and MCP server together to 0.1.41 or newer; clients older than 0.1.41 no longer match the credits and usage responses and must update.

Credits you buy never expire. Top-up, automatic recharge, signup-bonus and referral credits stay until they are spent, also after a downgrade to Free. Monthly credits ({{ number plan.freeCredits }} on Free per UTC month, {{ number plan.paidCredits }} on Paid per billing period) still expire at the end of their period and are spent before one-time credits. Only an effective Paid workspace buys top-ups or turns on automatic recharge. This replaces the rule of the September 27 entry below under which top-ups expired on a downgrade to Free.

The credits response (`organization_credits_get`, `GET /v1/organizations/{id}/credits`) no longer returns `spent`, `expired` or `platform_overrun`. `available_micros` is the monthly credit plus the one-time credit minus open reservations, `reserved_micros` shows the reservations, and the response keeps the grace dates, the active meters and the published rate cards.

The usage report changed shape. `organization_usage_get` and `ohmyhost credits usage` take no month and no cursor any more, and `--month` and `--cursor` are gone from the CLI. The report lists the billed charges of the last 14 UTC days grouped by day, project and meter, plus what each project has used so far this month. Older days are not kept.

Databases run on real PostgreSQL on Contabo servers that are reachable only through Cloudflare, with backups in R2 and point-in-time recovery. The [open-source page](/open-source) links the PGCF repository, and [pricing](/pricing) lists the database sizes and what they include.

## September 28, 2026

Release 0.1.24 adds Owner-confirmed Dev/Prod data changes. Data mode stays optional and shared by default. Keep existing data with Prod or Dev, return to shared, or reset isolated Dev; the platform copies no records or files and applies ordinary usage rates. Returning to shared preserves Prod and permanently removes the separate Dev data, files and deployment. A reset removes the isolated Dev area and deployment. Review the concrete plan before confirming; changing back does not restore deleted data.

An unpaid subscription renewal keeps Paid features and usable top-ups for at most {{ number plan.renewalGraceDays }} days after the paid period ends, without new Paid monthly credits or a Free allowance. Cancellation still ends Paid at the stated period end. Earlier expired credits stay expired, and payment history is retained. The [Terms](/terms) are MSA revision 4.

The runtime adds streamed bulk file reads and idempotent bulk deletion. Hosting uses one admission contract for init, plan and build, supports HTTP-only Vite edge companions, and packages Workers-compatible JavaScript, MJS and WASM modules across its adapters. Applications can declare exact external browser origins and resource capabilities while retaining restrictive defaults. Check the current framework and capability guides and verify the application on Dev before promotion.

Update the CLI and MCP server together before using the new operations. The [current client release](https://ohmyho.st/client-release.json) names the published version and manifest; older client download URLs return 404.

## September 27, 2026

Monthly Free and Paid credits expire at their period end without rollover. Only Paid workspaces can buy top-ups; those credits carry over while Paid access continues and expire when it effectively ends. Paused automatic recharge is visible in Billing. These credit rules were introduced with clients 0.1.23; the renewal window is extended by the release above.

## September 26, 2026

A project Owner can show a small “Powered by ohmyho.st” flag on its production site. While it shows, the project's customer-owned domain uses no domain credits and also works on Free, and each paid Stripe billing period adds {{ number plan.flagPaidBonusCredits }} credits. A new user's first workspace created through a referral link starts with {{ number plan.flagReferralCredits }} credits and {{ number plan.flagReferralPaidDays }} days of Paid. Its first payment gives the referring workspace {{ number plan.flagReferralCredits }} credits and, unless a Paid subscription or an indefinite grant already covers it, {{ number plan.flagReferralPaidDays }} days of Paid; its existing Stripe billing period stays unchanged. Direct signup starts Free.

Failed deployments name their deployment ID, and deployment logs include the route and status of a failed health check. Support runs through your agent: report bugs or feature requests with `feedback_submit` and read replies with `feedback_status`. The MCP server's source is public at [amerged-org/ohmyhost-mcp](https://github.com/amerged-org/ohmyhost-mcp).

## September 25, 2026

One computer can keep the logins of several ohmyhost accounts. Each `ohmyhost login` saves one user in one workspace, and every command or MCP call runs as one of them (`--profile-name`, MCP `profile_name` or `OHMYHOST_PROFILE`). A saved login no longer switches workspaces: add a login for each workspace.

## September 21, 2026

The public website now has its own repository and release pipeline. Prompt and command blocks have copy controls, the footer keeps cookie settings accessible, and the About page focuses on the product. Social previews and comparison copy have been refreshed.

## September 20, 2026

The five client packages are published on npm under Apache-2.0. Organization-wide GitHub connections and the project usage and budget controls in the portal were verified. See [open source](/open-source) for package links and the [current client release](https://ohmyho.st/client-release.json).

## September 16, 2026

Signup is open to everyone: there is no invitation, waitlist or access code. Every visitor gets the agent prompt and the login link, and a link's r value is kept only as signup attribution that may carry its configured promotional credit.

## September 13, 2026

The website then distinguished invited signup from registering interest. Task Skills cover initial connection, GitHub deployment, database sizing, DNS and email, usage and budgets, troubleshooting and encrypted SQL export.

Public CLI/MCP releases provide project context, operation diagnostics, usage reports and user-owned deployment tokens. See the current [release manifest](https://docs.ohmyho.st/cli) for the exact published version.

[Documentation](https://docs.ohmyho.st/) · [Skills](https://docs.ohmyho.st/skills) · [Introduction](/blog/introducing-ohmyho-st)
