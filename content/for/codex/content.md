# Deploy with Codex

Connect the local MCP server to Codex and paste one prompt to deploy your app from managed source or GitHub, complete with Postgres, a custom domain, and transactional email on a single shared balance. Free gives {{ number plan.freeCredits }} monthly credits, Paid costs {{ usd plan.paidUsd }} for {{ number plan.paidCredits }} credits, and an optional API token plus stop budget keeps unattended loops bounded.

{{ figure flow.codex }}

## Insert this prompt

Open Codex in the repository you want to ship and paste this prompt:

```text
{{ prompt }}
```

Codex reads `llms.txt` and the [get-started skill](/skills/ohmyhost-get-started/SKILL.md), then walks through the [deployment skill](/skills/ohmyhost-deploy/SKILL.md). It only pauses for steps that require your direct approval: browser sign-in, GitHub repository authorization if chosen, and—for a new project—picking a region and data isolation mode.

## How to deploy with Codex

1. **Register the MCP server.** Add `ohmyhost-mcp` to Codex from your shell (shared between the Codex CLI and IDE extension via `~/.codex/config.toml`, per Codex docs accessed 2026-09-20). Install the CLI and MCP package first if `ohmyhost --version` is missing ([CLI and MCP guide](https://docs.ohmyho.st/agents/mcp)):
   ```sh
   codex mcp add ohmyho --env OHMYHOST_ENVIRONMENT=production -- ohmyhost-mcp
   ```
   ```toml
   [mcp_servers.ohmyho]
   command = "ohmyhost-mcp"
   env = { OHMYHOST_ENVIRONMENT = "production" }
   ```
2. **Paste the prompt and verify tools.** Codex checks your local session and confirms the `ohmyho` MCP tools are registered—writing the config file alone does not prove a live connection:
   ```sh
   ohmyhost whoami --json
   ohmyhost init --dry-run --json
   ```
3. **Sign in once.** If signed out, Codex prints a browser link and a short verification code such as `ABCD-EFGH`. Open the link, check that the code matches, and sign in. Credentials never enter the chat transcript.
4. **Review the deployment plan.** Codex reuses your existing project or creates a new one, links an authorized GitHub repo or snapshots local managed files, and computes a deployment plan against that exact revision. Planning reserves up to 14 build minutes—about {{ credits unit.buildReservation }}—then bills only actual elapsed seconds and surfaces required secret names. Enter private values via the terminal stdin command Codex gives you.
5. **Verify Dev and promote.** After starting the build and polling until completion, Codex opens Dev using your private reusable share link (or clean URL for public Dev), tests login and live database read/write paths, and only then offers to promote to Prod.

Remote chat clients without a local shell connect via managed OAuth with explicit Project, Preview, and Release scopes and collect secrets through a private portal link instead of stdin; this describes the documented transport contract rather than a claim of acceptance testing on every third-party hosted chat UI.

## What Codex manages across the lifecycle

The {{ tools }} tools in [the MCP tool catalog](/mcp-tools.json) cover the full application lifecycle ([MCP tools reference](https://docs.ohmyho.st/mcp-tools)). Expensive or destructive operations—deploying, promoting, rolling back, and deleting—always pair a readable plan call with an idempotent execution call so retrying after a network hiccup never triggers duplicate builds.

Across sessions, Codex resumes cleanly from saved project context and operator notes without re-scanning the entire repo. It preserves your application auth (Better Auth or WorkOS AuthKit; platform auth stays separate), inspects cleaned build logs or 10-second live operation snapshots when builds fail, queries up to 100 database rows safely, provisions time-limited `psql` credentials for imports, and configures verified email subdomains on Paid plans. Owners can export a password-protected SQL ZIP anytime—even on Free with zero credits—up to once per project per rolling 24-hour window, with links valid for 24 hours.

## Running Codex unattended

For CI pipelines or autonomous coding loops, combine four controls in order:

1. **Create a scoped API token.** Run an interactive login once and generate a non-expiring token written directly into a `0600` private env file (never overwritten automatically):
   ```env
   OHMYHOST_TOKEN=omh_...
   ```
   When set, `OHMYHOST_TOKEN` overrides your local login. Tokens cannot create or switch workspaces or mint new tokens ([Login and API tokens](https://docs.ohmyho.st/login-tokens)).
2. **Set a hard stop budget.** Configure a monthly microcredit ceiling per project ({{ number 1000000 }} microcredits per credit). `continue` mode emits warnings while keeping traffic flowing; `stop` mode rejects new paid work and pauses project traffic with HTTP `402` once reached. Setting a `stop` cap at {{ number plan.freeCredits }} credits prevents a retry loop from burning through workspace funds ([Budgets](https://docs.ohmyho.st/budgets)).
3. **Check balance before deploying.** Codex can inspect remaining credits, active grace periods, and 14-day per-project usage before reserving a build, catching zero-balance blocks early.
4. **File redacted bug reports.** If a platform step fails unexpectedly, Codex can submit a redacted reproduction report to receive a ticket ID even at zero credits, without leaking credentials or raw logs.

Autonomous agents cannot trigger credit checkouts on their own; billing checkouts and auto-recharge remain strictly owner-controlled.

## What an agent reads

Four unauthenticated endpoints give Codex everything it needs to discover capabilities:

- [llms.txt](https://ohmyho.st/llms.txt) — root entrypoint linking skills, docs, and the tool catalog without account state.
- [/.well-known/agent-skills/index.json](https://ohmyho.st/.well-known/agent-skills/index.json) — machine-readable skill index resolving to `/skills/<name>/SKILL.md`, including [ohmyhost-usage-and-budgets](/skills/ohmyhost-usage-and-budgets/SKILL.md).
- [/mcp-tools.json](https://ohmyho.st/mcp-tools.json) — static mirror of the {{ tools }} local MCP tool schemas.
- [OpenAPI 3.1 contract](https://ohmyho.st/api/openapi.json) — the REST `/v1` specification behind the CLI, MCP server, and SDK for direct HTTP automation.

## Dev and Prod environments

Each project runs Dev and Prod under `<three-words>.check.omh.st`. Dev rejects anonymous traffic with `404` by default (unless you explicitly choose public Dev at creation) and opens via an owner-managed reusable share link. Promoting Dev moves the exact tested artifact to Prod without rebuilding; in isolated data mode, you can also deploy a commit directly to Prod while running schema migrations without copying Dev rows.

Projects default to shared data (one database and file bucket across Dev and Prod). Switching to isolated mode separates storage and meters each database independently. Owners can switch modes or reset isolated Dev via a reviewed plan—note that reverting to shared mode retains Prod and permanently deletes separated Dev data and files. Region selection (US default or EU, same pricing) is permanent at project creation. Custom Prod domains work on Paid plans—or on Free plans displaying the "Powered by ohmyho.st" badge, which waives domain credits on both plans.

## How much it costs

Free grants {{ number plan.freeCredits }} credits per UTC month, and Paid costs {{ usd plan.paidUsd }} per month for {{ number plan.paidCredits }} credits shared across every project with no per-project base fee. Monthly credits expire at period end. Free and Paid workspaces can buy top-ups that never expire. A top-up of {{ usd plan.topUpVolumeMinimumUsd }} or more before tax gives you {{ number plan.topUpVolumePerUsd }} credits per dollar on the full purchase. Smaller top-ups give you {{ number plan.topUpPerUsd }} per dollar.

Active Postgres costs {{ credits unit.activeDatabaseHour512 }} per hour at {{ number 512 }} MiB RAM ({{ credits unit.activeDatabaseHour256 }} on the {{ number 256 }} MiB Free tier) and sleeps after five minutes of inactivity with zero RAM charges while asleep; disk and seven-day backups are included. Each deployed script costs about {{ credits unit.deployedScriptMonth }} per month, and worker bandwidth is unbilled.

{{ table workload.agentLoop }}

Compare that monthly total against {{ number plan.freeCredits }} Free or {{ number plan.paidCredits }} Paid credits when sizing your project budget ([Cost breakdown](/pricing/breakdown), [Pricing docs](https://docs.ohmyho.st/pricing)). If your workspace balance hits zero, a seven-day grace period keeps funded services online before unfunded services suspend.

## Verification scope

On October 27, 2026, we ran `ohmyhost-mcp` (`0.1.36`) over stdio, issued `initialize` and `tools/list`, and verified the manifest covering identity, source inspection, deployment planning and logs, promotion, and stdin secret commands ([captured stdio transcript](https://github.com/amerged-org/ohmyhost-web/blob/main/evidence/mcp-stdio-session-20261027.json)). This tests the shared MCP server protocol rather than a live Codex CLI or IDE session or an unattended loop.

## FAQ

### Is there a recorded Codex deployment I can inspect?

Not yet. When we publish an end-to-end Codex transcript with exact commands and live deployment URLs, it will be added above alongside its test date.

### Does Codex need human approval for every deployment?

Only for initial interactive setup: browser sign-in, workspace selection, and generating a scoped API token. Once `OHMYHOST_TOKEN` is loaded from a `0600` env file, automated runs can plan, deploy, promote, roll back, and read usage within whatever stop budget you set.

### Where is the API token stored?

It is written directly to a private `0600` env file you choose, and never printed back into chat or overwritten automatically. Revoke tokens anytime interactively or in `app.ohmyho.st`.

### What stops an unattended agent from spending all my credits?

A project budget in `stop` mode rejects new paid actions with HTTP `402` and pauses project traffic as soon as the monthly threshold is reached. Auto-recharge also stays off unless the workspace owner explicitly enables it.

### Can Codex deploy projects without GitHub?

Yes. Local checkouts without GitHub can publish managed source snapshots directly on ohmyhost, or you can authorize a GitHub repo once. Supported runtimes are Astro, Next.js, Vite with React, and TanStack Start; containers are unsupported. Run `ohmyhost init --dry-run --json` first to catch blockers, and use the [Portable App Skill](/skills/ohmyhost-build-portable-app/SKILL.md) to adapt incompatible code.

### Does this work in the Codex IDE extension as well as the CLI?

Yes. Both the Codex CLI and IDE extension share `~/.codex/config.toml` on the same machine (learn.chatgpt.com, accessed 2026-09-20). Because `ohmyhost-mcp` runs locally on Node.js, secondary machines need their own CLI/MCP install and login or token.

[Deploying with Claude Code](/for/claude-code) · [What Is Open Source?](/open-source) · [Cost Breakdown](/pricing/breakdown) · [Six Things That Go Wrong When a Vibe Coding App Goes Live](/blog/six-things-that-break-when-a-vibe-coded-app-meets-production)
