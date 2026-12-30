# Deploy an app built with Cursor

Register the local MCP server in Cursor and paste one prompt to deploy your app from managed source or GitHub to Dev and Prod on ohmyhost, complete with Postgres and a live URL. Free includes {{ number plan.freeCredits }} monthly credits, Paid costs {{ usd plan.paidUsd }} for {{ number plan.paidCredits }} credits shared across projects, and three static sites run about {{ credits workload.threeStaticSites }} per month.

{{ figure flow.cursor }}

## Insert this prompt

Open your project in Cursor's agent chat and paste this prompt:

```text
{{ prompt }}
```

Cursor reads the linked instructions, checks local installation and login status, and runs the [get-started skill](/skills/ohmyhost-get-started/SKILL.md) first. It provisions only what the repository needs: a static Vite portfolio receives hosting only, while a Next.js app with a database receives Postgres plus the secret names and callback URLs already expected by the codebase. Existing architecture choices stay intact unless you ask to change them.

## How to deploy with Cursor

1. **Add the MCP server.** Cursor reads `.cursor/mcp.json` in your workspace or `~/.cursor/mcp.json` globally. Merge the `ohmyho` entry below (also served token-free at [ohmyho.st/mcp.json](/mcp.json)) without removing your other servers. Install `ohmyhost-mcp` via the [CLI and MCP guide](https://docs.ohmyho.st/agents/mcp) or let the skill install it:
   ```json
   {
     "mcpServers": {
       "ohmyho": {
         "command": "ohmyhost-mcp",
         "env": {
           "OHMYHOST_ENVIRONMENT": "production"
         }
       }
     }
   }
   ```
2. **Reload MCP tools.** A running server caches its initial tool list, so reload the `ohmyho` entry in Cursor's MCP settings after installing or upgrading and confirm all {{ tools }} tools appear.
3. **Inspect locally first.** After you paste the prompt, Cursor runs a local status and dry-run check before scheduling anything:
   ```sh
   ohmyhost whoami
   ohmyhost init --dry-run
   ```
4. **Confirm browser sign-in.** If you are signed out, Cursor prints a browser link and a short verification code. Open the link, check that the code matches, and sign in. Cursor confirms login via `whoami` without ever seeing a password or token.
5. **Approve the deployment plan.** Cursor generates a plan showing the exact commit or snapshot, build reservation (up to 14 minutes, roughly {{ credits unit.buildReservation }}, billed per actual second), and required secret names. Enter secrets via the terminal stdin command Cursor gives you, then confirm to start the build.
6. **Verify Dev and promote.** Cursor polls the build, opens Dev with the reusable owner share link (or clean URL if public Dev was chosen), verifies real reads and writes, and prompts you to promote the verified artifact to Prod.

These steps follow the [Deploy skill](/skills/ohmyhost-deploy/SKILL.md). Remote chat clients without a local shell connect via managed OAuth with Project, Preview, and Release scopes and collect secrets over a private portal link rather than stdin; this describes the documented transport contract rather than acceptance testing inside every third-party hosted chat UI.

## What Cursor coordinates behind the scenes

Across the {{ tools }} tools documented at [docs.ohmyho.st/mcp-tools](https://docs.ohmyho.st/mcp-tools) and [the MCP tool catalog](/mcp-tools.json), Cursor handles workspace selection, project context lookup, GitHub repository authorization or managed source snapshots, idempotent build execution, build log inspection on failure, and reusable Dev share links. Future Cursor sessions resume from saved project context and operator notes rather than re-reading your whole repo. There is no deployment dashboard; `app.ohmyho.st` manages projects, credits, budgets, and API tokens.

During setup, Cursor prompts only for choices the workspace lacks: browser sign-in, project region (US default or EU—permanent at creation, with transactional mail always processed in the US), shared vs. isolated Dev/Prod data mode, terminal-only secret entry, and plan confirmation before any build, promotion, rollback, or deletion runs. Passing a project ID in chat supplies context, not permission—Cursor enforces workspace authorization on every call.

## Dev, Prod, and custom domains

Projects expose Dev and Prod under `<three-words>.check.omh.st`. Dev returns HTTP `404` to anonymous visitors unless configured as public Dev at creation; owners share Dev via a non-expiring share link that can be rotated or revoked anytime. Promoting Dev copies the exact artifact to Prod without rebuilding and—when using isolated data—runs schema migrations without copying Dev rows into Prod ([Environments](https://docs.ohmyho.st/environments)).

Each deployed script consumes about {{ credits unit.deployedScriptMonth }} per month while active or stored for rollback; you can [delete old versions](https://docs.ohmyho.st/stored-versions). Custom domains on Prod require a Paid plan—or, on Free, enabling the "Powered by ohmyho.st" badge, which waives custom-hostname credits on both plans (otherwise about {{ credits unit.customHostnameMonth }} per month). Cursor outputs exact DNS records or configures Cloudflare DNS directly if authorized ([Domains](https://docs.ohmyho.st/domains)).

## Safety controls

- **Two-step execution gates.** Deploying, promoting, rolling back, changing data isolation, and deleting projects all require generating and confirming a plan first; Cursor cannot skip that gate.
- **Terminal-only secrets.** Secret values enter through stdin or a private portal prompt and stay out of chat and MCP payloads ([Secrets](https://docs.ohmyho.st/secrets)).
- **Existing app auth preserved.** Better Auth and customer-managed WorkOS AuthKit are verified integrations; platform sign-in remains separate from end-user auth ([Application Auth](https://docs.ohmyho.st/application-auth)).
- **Budgets and exports.** Set a monthly [project budget](https://docs.ohmyho.st/budgets) in `continue` or `stop` mode. Workspace owners can request a free password-protected SQL ZIP export anytime—up to once per project per rolling 24-hour window, valid for 24 hours—even at zero credits ([Backups](https://docs.ohmyho.st/backups)).

## How much it costs

Free includes {{ number plan.freeCredits }} credits per UTC month; Paid costs {{ usd plan.paidUsd }} per month for {{ number plan.paidCredits }} credits and unlocks verified sender mail (and unbranded custom domains). Monthly credits expire at period end. Free and Paid workspaces can buy top-ups that never expire. A top-up of {{ usd plan.topUpVolumeMinimumUsd }} or more before tax gives you {{ number plan.topUpVolumePerUsd }} credits per dollar on the full purchase. Smaller top-ups give you {{ number plan.topUpPerUsd }} per dollar. Auto-recharge is optional and requires Paid. All projects share one balance with zero per-project base fees:

{{ table workload.threeStaticSites }}

Adding Postgres bills {{ credits unit.activeDatabaseHour512 }} per active hour at {{ number 512 }} MiB RAM, or {{ credits unit.activeDatabaseHour256 }} on the {{ number 256 }} MiB Free tier. Databases sleep after five minutes of inactivity with zero RAM charges while asleep, and allocated disk plus seven-day backups are included. Requests cost {{ shortRate wfp.requests }} with unbilled worker bandwidth, a quiet database project costs about {{ credits workload.quietProject }} per month, and a small app with email ({{ shortRate mail.sent }}, no monthly domain fee) uses about {{ credits workload.smallApp }}. A zero workspace balance starts a seven-day grace period before unfunded services suspend.

Where Vercel wins: Vercel Hobby costs {{ usd vendor.vercel.hobby }} per month for one developer seat and is cheaper for a single non-commercial static site with no database or mail. Vercel Pro starts at {{ usd vendor.vercel.pro }} per month before adding database or email providers. ohmyhost pulls ahead once you run Postgres, email, custom domains, or multiple small projects off one shared balance.

{{ checked vercel }}

## Verification scope

On October 27, 2026, we ran `ohmyhost-mcp` (`0.1.36`) over stdio, issued `initialize` and `tools/list`, and verified the manifest covering identity, source inspection, deployment planning and logs, promotion, and stdin secret commands ([captured stdio transcript](https://github.com/amerged-org/ohmyhost-web/blob/main/evidence/mcp-stdio-session-20261027.json)). This verifies the shared MCP server protocol rather than a recorded Cursor IDE chat session.

## FAQ

### Is there a recorded Cursor deployment I can watch?

Not yet. Once we publish a full Cursor IDE deployment log with exact commands and live URLs, it will be linked above with its test date.

### Does Cursor require an API token?

No. Cursor signs in interactively once via `ohmyhost login` and reuses that local session. For headless CI, you can generate an optional non-expiring API token into a private env file and pass `OHMYHOST_TOKEN` in the MCP server's `env` block.

### Can a portfolio stay on the Free plan?

Yes, for static or low-traffic projects. {{ number plan.freeCredits }} monthly credits cover workloads like three static sites ({{ credits workload.threeStaticSites }}) or a quiet project with a {{ number 256 }} MiB / {{ number 500 }} MiB Free database ({{ credits workload.quietProject }}). Verified sender email requires Paid, while a custom domain works on Free when displaying the "Powered by ohmyho.st" badge.

### Where does Cursor deploy code from?

From your project's managed source snapshots or an authorized GitHub repository. Supported frameworks are Astro, Next.js, Vite with React, and TanStack Start; containers are unsupported, and `ohmyhost init --dry-run` flags blockers before reserving build credits.

### Can I export my database and leave?

Yes. Owners can request an asynchronous, password-protected SQL dump ZIP once per project per rolling 24-hour window (retained seven days, download link valid 24 hours, free even at zero credits). Source code stays in your GitHub repo or managed snapshots.

### Does ohmyhost alter my app's user authentication?

No. Your app keeps its own user pool and auth provider (including Better Auth and customer-managed WorkOS AuthKit). Cursor's ohmyhost sign-in only authenticates deployment actions.

{{ sources vercel }}

[Deploy with Claude Code](/for/claude-code) · [Deploy with Codex](/for/codex) · [Cost Breakdown](/pricing/breakdown) · [Six Things That Go Wrong When a Vibe-Coded App Goes Live](/blog/six-things-that-break-when-a-vibe-coded-app-meets-production)
