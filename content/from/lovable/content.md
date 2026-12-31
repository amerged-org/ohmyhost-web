# Deploy your exported Lovable app on ohmyhost

Once your Lovable project is synced to GitHub, paste the prompt below into your coding agent to inspect the repository, deploy a private Dev preview on ohmyhost, and promote the verified build to Prod. Keep Supabase connected or migrate Postgres separately, with {{ number plan.freeCredits }} free monthly credits or {{ number plan.paidCredits }} credits for {{ usd plan.paidUsd }} per month.

If you are still evaluating whether to move or want Lovable's full pre-export checklist, start with [Hosting a Lovable App After Export](/blog/host-a-lovable-app-after-export). To connect GitHub first, follow [How to Export Lovable Code to GitHub](/blog/how-to-export-lovable-code-to-github).

## Deploy: insert this prompt

Open Claude Code, Cursor, or Codex in your exported repository (or pass the repository URL and let the agent clone it), then paste this prompt:

```text
{{ prompt }}
```

The agent reads the onboarding guide, installs the CLI and local MCP server if missing, and displays a browser login URL with a short verification code. Confirm the code in your browser to sign in. From there, every build, promotion, rollback, or destructive change pauses for your confirmation on a plan before executing, using the tools in [the MCP tool catalog](/mcp-tools.json).

{{ figure flow.lovable-export }}

## Export to GitHub

Lovable's external hosting docs (accessed 2026-10-27) cover two exported stacks: React + Vite apps that emit static bundles in `dist/`, and TanStack Start apps created on or after May 13, 2026 that also run server-side handlers. ohmyhost runs both ([Vite guide](https://docs.ohmyho.st/frameworks/vite), [TanStack Start guide](https://docs.ohmyho.st/frameworks/tanstack)). Before scheduling anything, your agent runs a dry-run inspection to detect the framework, build command, and dependencies:

```sh
ohmyhost init --dry-run --json
```

Lovable's GitHub sync works in both directions ([Lovable external deployment docs](https://docs.lovable.dev/tips-tricks/external-deployment-hosting), accessed 2026-09-20): prompts in Lovable push commits to your repo, and commits pushed by your local agent appear inside Lovable. If you want to iterate locally first, follow [How to Run a Lovable Project Locally](/blog/run-lovable-project-locally) or read [Lovable Alternatives: Bring Your Own LLM](/blog/lovable-alternative-bring-your-own-llm) for workflows with Claude Code, Cursor, and Codex.

Before running the deployment prompt, make sure three things are ready in Lovable:

1. Connect GitHub in Lovable's project settings so Lovable creates the repository under your account.
2. Confirm the initial push landed on GitHub with `package.json`, `vite.config.ts` (or TanStack Start config), and `.env` present.
3. Decide whether to stay synced with Lovable or freeze edits inside Lovable while your agent deploys.

Your agent links the authorized GitHub repository through the ohmyhost GitHub App—or saves a local checkout as a managed source snapshot via the [Deploy skill](/skills/ohmyhost-deploy/SKILL.md). No manual ZIP upload in a dashboard is required ([GitHub docs](https://docs.ohmyho.st/github)).

## What breaks right after export

Lovable's docs highlight four integration boundaries that need adjustment when code leaves Lovable's built-in preview host.

### Client-side VITE_ environment variables

`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_SUPABASE_PROJECT_ID` live in `.env` and are baked into the client bundle at build time rather than read at runtime (docs.lovable.dev, accessed 2026-09-20). If you deploy from the synced GitHub repo, verify those public values are present in build config; if you deploy via managed source snapshots (which exclude `.env`), place non-secret build values in your checked-in public config. Keeping the same Supabase project means those three values stay unchanged.

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
VITE_SUPABASE_PROJECT_ID=your-project-ref
```

### Private secrets

Any server-only key—such as a Supabase service role key, Stripe secret key, or webhook secret—must never carry the `VITE_` prefix, which exposes variables to every browser visitor. Pass private values per environment through the local stdin command your agent prints, or through the private portal link when using a remote chat client ([Secrets](https://docs.ohmyho.st/secrets)).

### OAuth redirect URLs and Site URL

Under Supabase Authentication → URL Configuration, the **Site URL** controls where Magic Links and password resets land, and **Redirect URLs** lists allowed OAuth callbacks. Both still reference your old Lovable preview host. Add your ohmyhost Dev hostname, Prod hostname, and eventual custom domain to Redirect URLs, and update Site URL when switching production traffic.

### Client-side routing fallbacks

React SPAs need a fallback rewrite so deep links serve `/index.html` instead of returning a 404 on reload. Static Vite deployments on ohmyhost serve `index.html` automatically for unmatched paths, while apps that add server endpoints declare an Edge Companion in `ohmyhost.yaml` ([Vite guide](https://docs.ohmyho.st/frameworks/vite)). Always test a hard reload on a nested route such as `/settings` in Dev.

## Keep Supabase or import a dump

Keeping Supabase is the fastest path for an initial move because it avoids rewriting auth, storage, or edge functions on day one.

### Keep Supabase

Your agent inspects the codebase for browser API calls, external scripts, and server endpoints, then writes explicit allowlists into `ohmyhost.yaml` (undeclared browser and server origins stay blocked by default):

```yaml
version: 1
runtime:
  browser:
    connect:
      - https://your-project-ref.supabase.co
  egress:
    allow:
      - https://your-project-ref.supabase.co
```

Keeping Supabase leaves your database, user pool, and Supabase bill separate—Supabase Pro starts at {{ usd vendor.supabase.pro }} per month—while ohmyhost meters frontend hosting and build runs.

### Migrate to managed Postgres

If you want to consolidate off Supabase, the [Supabase Migration Skill](/skills/ohmyhost-migrate-supabase-postgres/SKILL.md) audits actual database queries, RPCs, RLS policies, auth sessions, storage calls, Edge Functions, and Realtime subscriptions. It converts only your application `public` (and optional `private`) schemas into additive SQL migrations; Supabase's `auth` and `storage` schemas never export directly, and password hashes cannot migrate blindly.

Choose either the managed Better Auth bridge (which requires managed Postgres and, for verification/reset mail, a Paid plan with a verified sender domain) or self-hosted WorkOS AuthKit or Better Auth ([Application Auth](https://docs.ohmyho.st/application-auth)). Whenever you want to leave ohmyhost later, workspace owners can request a password-protected ZIP containing a portable SQL dump at no cost—one request per project per rolling 24-hour window, downloadable for 24 hours even at zero credits.

{{ checked supabase }}

## How to move your app from Lovable

1. **Sync to GitHub.** Connect GitHub in Lovable's settings and confirm the repository contains your latest commit.
2. **Connect your agent.** Paste the prompt above into Claude Code, Cursor, or Codex and sign in through the browser verification link.
3. **Inspect the export.** Let the agent run `ohmyhost init --dry-run` to identify the framework, Supabase calls, required public variables, and any unsupported dependencies.
4. **Pick your backend path.** Confirm whether to keep Supabase (default) or run the Postgres migration skill.
5. **Configure secrets and callbacks.** Enter private runtime secrets via stdin or the remote portal prompt, then add the Dev and Prod hostnames to Supabase's Redirect URLs and Site URL.
6. **Deploy to Dev.** The agent creates or reuses a project (US default or EU, chosen once at creation at identical pricing), links the repo or saves managed source, and builds Dev behind a private reusable share link.
7. **Verify auth and deep routes.** Sign in with Google or email on Dev, load a protected route, hard-reload it, test a deep link, and log out.
8. **Promote to Prod.** Promote the exact verified Dev build artifact to Prod without rebuilding; isolated data mode keeps Prod rows untouched by Dev tests.
9. **Attach a custom domain.** Once Prod passes checks, your agent gives you the DNS records. A subdomain such as `www` uses a CNAME. If your main domain points to an IP address today and your DNS provider refuses a CNAME there, you get A records with the new addresses instead. You then open the DNS editor twice. Lovable keeps your domain until you disconnect it there, so do that right after the second visit and let your agent apply the domain again at once ([steps for a main domain](https://docs.ohmyho.st/domains#your-previous-host-still-holds-the-domain)). Add the custom domain to Supabase Redirect URLs and re-verify login. The "Powered by ohmyho.st" badge waives the custom-hostname credits on Free and Paid.

These steps map directly to [Getting Started](/skills/ohmyhost-get-started/SKILL.md), [Deploy](/skills/ohmyhost-deploy/SKILL.md), and [Domains and Email](/skills/ohmyhost-domains-and-mail/SKILL.md).

## Login verification checklist

Run these checks on your Dev share link, your Prod `<three-words>.check.omh.st` URL, and your custom domain after cutover:

- The three `VITE_SUPABASE_*` variables match the Supabase project you kept; mismatched values load the UI but reject every login.
- Supabase Authentication lists the active host in Redirect URLs, and Site URL points at your production address.
- Your Google OAuth client still points at Supabase's callback URL (if keeping Supabase) or at your new auth provider's callback.
- A signed-in session survives a hard browser refresh on a protected route, and Magic Links redirect to the new host instead of Lovable.
- Anonymous requests to the raw Dev URL return `404` by design—test Dev using the reusable share link, not the unauthenticated URL.

If any step fails, ask your agent to inspect the latest deployment logs and operation status rather than guessing from browser errors.

## How much it costs

Lovable's pricing page ({{ checked lovable }}) bundles chat prompts, cloud hosting, and in-app AI calls into one monthly credit pool: {{ price vendor.lovable.pro }} per month including VAT for {{ price vendor.lovable.proCredits }} credits, with example prompts estimated at {{ price vendor.lovable.landingPageCredits }} credits for a landing page and {{ price vendor.lovable.authCredits }} credits for authentication—meaning live app usage competes directly with development iterations.

On ohmyhost, credits cover infrastructure only; your coding agent uses your existing AI subscription. Free gives {{ number plan.freeCredits }} credits per UTC month, and Paid costs {{ usd plan.paidUsd }} per month for {{ number plan.paidCredits }} credits shared across all projects. Monthly credits expire at period end; both Free and Paid accounts can purchase non-expiring top-up credits.

### Keeping Supabase for auth and data

When Supabase handles Postgres and login, ohmyhost meters only the frontend build, requests, CPU milliseconds, one deployed script, and an optional unbranded custom domain:

{{ table workload.lovableFrontend }}

Using the built-in `<three-words>.check.omh.st` hostname (or displaying the "Powered by ohmyho.st" badge on your own domain) removes the custom-hostname fee and keeps the workload inside the {{ number plan.freeCredits }} monthly Free credits.

### Moving Postgres and email onto ohmyhost

If you also migrate off Lovable Cloud onto managed Postgres and transactional email, a small production app looks like this:

{{ table workload.smallApp }}

Adding an unbranded custom domain adds {{ shortRate domain.custom_hostname }} (about {{ credits unit.customHostnameMonth }} per month) unless the "Powered by ohmyho.st" badge is enabled. Deployed scripts consume about {{ credits unit.deployedScriptMonth }} per month, while sleeping Postgres instances accrue zero RAM charges after five minutes of inactivity (allocated disk and seven-day backups remain included, and worker bandwidth is unbilled). You can cap spend per project with a [monthly budget](https://docs.ohmyho.st/budgets); if a workspace hits zero credits, a seven-day grace period keeps funded services running before unfunded services suspend.

## FAQ

### Will Google Sign-In keep working after migration?

Yes, once redirect URLs match. If you keep Supabase, verify your Google OAuth client still targets Supabase's callback URL and add your Dev, Prod, and custom ohmyhost domains to Supabase's Redirect URLs and Site URL. If you migrate authentication away from Supabase, register the new provider's callback URLs and test a full login cycle on Dev before promoting.

### Can I keep prompting in Lovable after deploying to ohmyhost?

Yes. Two-way GitHub sync turns Lovable prompts into commits that your agent can deploy on demand. Avoid editing the same files in Lovable and in your local agent at the same time so you do not create merge conflicts on `main`.

### How do I export data out of Lovable Cloud?

In Lovable, open **More → Database → Manage → Settings → Export project data** ([Lovable backup docs](https://docs.lovable.dev/features/database-backups#export-your-database), accessed 2026-10-27). That export includes schema, rows, and user password hashes, while storage objects, edge function code, secrets, and auth provider settings move separately—covered step by step in [How to Migrate from Lovable Cloud](/blog/move-out-of-lovable-cloud).

### Do I have to use a terminal to deploy?

Almost never. Your coding agent installs the CLI, generates the browser sign-in link, and handles every build and promotion step. The only time you touch your terminal is to pipe a private runtime secret over stdin (or use the private web portal prompt if running from a remote chat without a shell)—and apps using only public `VITE_SUPABASE_*` values need no private secrets at all.

{{ sources supabase lovable }}

[From Bolt](/from/bolt) · [Supabase Comparison](/vs/supabase) · [Cost Breakdown](/pricing/breakdown) · [Hosting a Lovable App After Export](/blog/host-a-lovable-app-after-export)
