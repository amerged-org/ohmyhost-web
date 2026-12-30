# Deploy a Claude Code app using a prompt

Paste one prompt into Claude Code locally or in a cloud session to inspect your workspace, save or link the source, deploy to a private Dev preview, and open it in Live Preview. Free includes {{ number plan.freeCredits }} monthly credits, Paid costs {{ usd plan.paidUsd }} for {{ number plan.paidCredits }} credits shared across projects, and a small app uses about {{ credits workload.smallApp }} per month.

{{ figure flow.claude-code }}

## Insert this prompt

Open your project directory in Claude Code and paste this prompt:

```text
{{ prompt }}
```

## How to deploy with Claude Code

1. **Bootstrap the session.** Following the [get-started skill](/skills/ohmyhost-get-started/SKILL.md), Claude Code checks local auth and installs or upgrades the CLI and optional local MCP server ([CLI and MCP guide](https://docs.ohmyho.st/agents/mcp)):
   ```sh
   ohmyhost whoami --json
   ohmyhost init --dry-run --json
   ```
2. **Authenticate once.** If you are signed out, Claude Code prints a verification URL and short code. Open the URL, confirm the code matches, and sign in. This works on desktop and inside Linux cloud sessions, where credentials stay in owner-only files under your home directory.
3. **Bind workspace and source.** Claude Code verifies your workspace and preserves any existing project and source binding. Unbound local checkouts publish as managed source snapshots unless you ask to connect GitHub.
4. **Deploy Dev and open Live Preview.** New projects ask you to pick US or EU once (identical pricing) and default to protected Dev with shared data. Once the Dev build finishes, Claude Code opens [Live Preview](https://docs.ohmyho.st/quickstart#5-verify-the-app) and can generate a reusable Dev share link for testers.

If you run Claude from a hosted chat without a local shell, the client connects over managed OAuth and prompts for application secrets through a private web portal link instead of local stdin. Unattended CI jobs can authenticate with an `OHMYHOST_TOKEN` environment variable ([Login and API tokens](https://docs.ohmyho.st/login-tokens)):

```env
OHMYHOST_TOKEN=omh_...
```

## How the workflow runs

Whether Claude Code uses the CLI or the {{ tools }} local MCP tools documented in [the MCP tool catalog](/mcp-tools.json) and [MCP tools reference](https://docs.ohmyho.st/mcp-tools), every deployment follows the same sequence:

- **Workspace and source resolution.** The agent confirms your active workspace, reads the existing project context, and either snapshots local files as a managed version or links an authorized GitHub repository. Linking or saving source never starts a build by itself.
- **Planned builds with idempotent execution.** Before building, the agent creates a deployment plan against the exact managed revision or GitHub commit, surfacing estimated costs, missing requirements, and runtime blockers. Only after you confirm does it start the build with an idempotency key and poll status until ready.
- **Terminal-only secrets and domain validation.** For private environment variables, the agent prints a CLI command that reads from stdin so secret values never pass through MCP or chat logs. Custom domains require either a Paid plan or the "Powered by ohmyho.st" badge on Free, plus an active Prod deployment; the agent generates DNS records or configures Cloudflare DNS directly if authorized.

During setup, Claude Code asks only for choices the workspace does not already have: one-time browser login, GitHub repository access if linking GitHub, project region (US or EU—permanent at creation, with transactional email always processed in the US), secret values in your terminal, and custom domain DNS records.

## Dev, Prod, and data isolation

Each project receives separate Dev and Prod URLs at `<three-words>.check.omh.st`. Dev rejects anonymous traffic with HTTP `404` unless you choose public Dev at creation; share Dev via a reusable owner-managed link that starts a 12-hour browser session and can be rotated or revoked at any time. Prod serves public traffic, and promoting Dev reuses the exact verified build artifact without rebuilding ([Deploy skill](/skills/ohmyhost-deploy/SKILL.md)).

By default, Dev and Prod share one database and file space so schema changes verified on Dev apply immediately. Switching a project to isolated mode separates Dev and Prod databases (each metered independently) so promotions run migrations without copying Dev rows into Prod. Owners can switch between shared and isolated data or reset isolated Dev through a reviewed plan—note that returning to shared mode keeps Prod and permanently deletes separated Dev data and files ([Environments](https://docs.ohmyho.st/environments)).

## Safety gates and spending limits

Every tool in [the MCP tool catalog](/mcp-tools.json) carries read-only, write, or destructive annotations, and every expensive or irreversible action—deploying, promoting, rolling back, changing data mode, or deleting a project—requires a two-step plan-then-execute confirmation. Claude Code cannot bypass the plan gate.

You can attach a monthly microcredit [budget](https://docs.ohmyho.st/budgets) to any project in `continue` mode (warn and keep drawing from workspace credits) or `stop` mode (block new paid work when reached). Automated runs can use a non-expiring API token created once interactively; tokens inherit deploy and read permissions, cannot manage workspaces or mint new tokens, and can be revoked anytime in `app.ohmyho.st` or via the CLI ([Usage skill](/skills/ohmyhost-usage-and-budgets/SKILL.md)).

## How much it costs

A small production app uses about {{ credits workload.smallApp }} per month (about {{ usdValue workload.smallApp }} in credit value):

{{ table workload.smallApp }}

Free accounts receive {{ number plan.freeCredits }} credits per UTC month, and Paid accounts cost {{ usd plan.paidUsd }} per month for {{ number plan.paidCredits }} credits. Monthly credits expire at period end. Free and Paid workspaces can buy top-ups that never expire. Each top-up below {{ usd plan.topUpVolumeMinimumUsd }} before tax gives you {{ number plan.topUpPerUsd }} credits per dollar. At {{ usd plan.topUpVolumeMinimumUsd }} or more, every dollar in that checkout buys {{ number plan.topUpVolumePerUsd }} credits. Auto-recharge is optional and requires Paid. All projects share one workspace balance with zero per-project base fees.

Quiet months stay inexpensive because Postgres sleeps after five minutes of inactivity with zero RAM charges while asleep, and allocated disk plus seven-day backups are included. An active hour costs {{ credits unit.activeDatabaseHour512 }} at {{ number 512 }} MiB RAM or {{ credits unit.activeDatabaseHour256 }} on the {{ number 256 }} MiB Free size. Each deployed script runs about {{ credits unit.deployedScriptMonth }} per month, and an unbranded custom domain adds about {{ credits unit.customHostnameMonth }} (waived when displaying the "Powered by ohmyho.st" badge); an inactive project costs about {{ credits workload.quietProject }}. If a workspace hits zero credits, a {{ number plan.graceDays }}-day grace period keeps funded services online before unfunded services suspend.

## Verification scope

On October 27, 2026, we started `ohmyhost-mcp` (`0.1.36`) over stdio from a test harness, sent `initialize` and `tools/list`, and verified the tool manifest covering identity, source inspection, deployment planning and logs, promotion, and stdin secret commands ([captured stdio transcript](https://github.com/amerged-org/ohmyhost-web/blob/main/evidence/mcp-stdio-session-20261027.json)). This verifies the shared MCP server contract rather than a recorded Claude Code IDE transcript; the same server serves Cursor and Codex.

## FAQ

### Is there a recorded Claude Code deployment session?

Not yet. The captured transcript above verifies the shared MCP server over stdio. Once we publish a full end-to-end Claude Code walkthrough with commands and live URLs, it will be linked here with its test date.

### Do I need anything besides Claude Code?

With shell access, Claude Code uses the ohmyhost CLI and optionally registers the local MCP server. In a shell-less remote chat, it connects via managed OAuth using the [get-started skill](/skills/ohmyhost-get-started/SKILL.md).

### Can Claude Code read my secrets?

No. Secret commands read values directly from your terminal stdin (or a private portal input for remote chat), and listing secrets returns names only. Values never pass through MCP payloads or conversation transcripts.

### Can I run deployments in CI without browser login?

Yes. Create a non-expiring API token interactively once, write it to a private environment file, and export `OHMYHOST_TOKEN` in your runner. That token can plan, deploy, promote, and read usage, and can be revoked anytime without touching workspace ownership.

### Can I export my database?

Yes. Owners can request a password-protected ZIP containing a portable SQL dump—up to one request per project per rolling 24-hour window, with a signed download link valid for 24 hours. Exports are free, work at zero credits, and restore on any standard Postgres server ([Export skill](/skills/ohmyhost-export-database/SKILL.md), [Backups](https://docs.ohmyho.st/backups)).

### Which apps can Claude Code deploy to ohmyhost?

ohmyhost runs Next.js, Vite with React, TanStack Start, Astro, and plain Worker modules from managed source or authorized GitHub repos. Apps needing native Linux add-ons, raw TCP socket Postgres drivers, local persistent disks, or long-lived container servers will fail dry-run checks. Vite apps can add HTTP endpoints via `runtime.mode: edge`, and external browser or server dependencies must be allowlisted in `ohmyhost.yaml`:

```yaml
version: 1
runtime:
  mode: edge
  browser:
    connect:
      - https://api.example.com
```

[Deploy with Cursor](/for/cursor) · [Migrate your app from Lovable](/from/lovable) · [Where your credits go](/pricing/breakdown) · [Quantum-safe hosting](/blog/post-quantum-security-on-ohmyho-st) · [Six things that break when a Vibe-coded app goes live](/blog/six-things-that-break-when-a-vibe-coded-app-meets-production)
