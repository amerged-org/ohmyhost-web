# A Supabase alternative that bills Postgres by active hours

Supabase prices Postgres per running project: Pro starts at {{ usd vendor.supabase.pro }} per month for your first Micro instance, then adds {{ usd vendor.supabase.microProject }} per month for each extra project whether anyone opens it or not. ohmyhost meters Postgres by active RAM hours at {{ credits unit.activeDatabaseHour512 }} for {{ number 512 }} MiB—with disk and seven-day backups included—from one {{ usd plan.paidUsd }} balance shared across every project.

{{ figure bills.supabase }}

## What Supabase charges

Supabase bills first at the organization level and then by per-project compute instances. The Pro plan starts at {{ usd vendor.supabase.pro }} per month and includes {{ text vendor.supabase.pro.includes }}. That first Micro instance is the only compute included in the base subscription.

Every additional active database requires its own paid instance: {{ usd vendor.supabase.microProject }} per month for Micro, or {{ usd vendor.supabase.smallProject }} per month for Small. Running {{ text scenario.supabaseFiveProjects.name }} totals {{ usd scenario.supabaseFiveProjects }} per month before extra storage or egress.

Beyond included quotas, disk adds {{ usd vendor.supabase.diskGb }} {{ text vendor.supabase.diskGb.unit }}, and egress adds {{ usd vendor.supabase.egressGb }} {{ text vendor.supabase.egressGb.unit }} ({{ usd vendor.supabase.cachedEgressGb }} {{ text vendor.supabase.cachedEgressGb.unit }}). Because each instance stays online 24/7, Supabase's fixed pricing favors databases under continuous load—and because Supabase is a backend platform rather than a frontend host, you still need a separate account to host your web app.

{{ checked supabase }}

## Postgres on ohmyhost: sizes and credits

ohmyhost deploys Astro, Next.js, Vite with React, and TanStack Start apps on Cloudflare Workers and attaches managed Postgres to any project that declares a database. There is no per-project base fee. Free gives {{ number plan.freeCredits }} credits per UTC month, while Paid costs {{ usd plan.paidUsd }} per month for {{ number plan.paidCredits }} credits. Monthly credits expire at period end. Free and Paid workspaces can buy top-ups that never expire. A top-up of {{ usd plan.topUpVolumeMinimumUsd }} or more before tax gives you {{ number plan.topUpVolumePerUsd }} credits per dollar on the full purchase. Smaller top-ups give you {{ number plan.topUpPerUsd }} per dollar. Auto-recharge is optional and requires Paid.

### Five database sizes

{{ table databaseSizes }}

Active compute bills proportionally at {{ shortRate pgcf.memory.active }}. Each size bundles its total Postgres disk volume (including WAL and filesystem overhead) and seven-day backups, with zero separate charges for CPU, network, or connection count. Incoming queries wake a sleeping database; five minutes without queries puts it back to sleep with zero RAM billing while asleep. You can inspect current size and wake state without waking the instance, and scale RAM up through your agent (shrinking storage while running is not allowed; see [Database docs](https://docs.ohmyho.st/database)).

Because each deployed Worker script runs {{ shortRate wfp.script }}, an idle database project costs roughly {{ credits workload.idleDatabase }} per month—just the hosted script, while sleeping RAM, disk, and backups cost nothing.

### Five quiet projects for a month

{{ table workload.fiveQuietProjects }}

All five projects fit comfortably inside one {{ usd plan.paidUsd }} Paid month with headroom left over—the same five projects that require five separate compute instances on Supabase. Every project draws from your workspace's single credit pool, optionally capped by a monthly [project budget](https://docs.ohmyho.st/budgets) in `continue` or `stop` mode. If workspace credits hit zero, a seven-day grace period keeps funded services running before unfunded services suspend.

## Keep Supabase or import a dump

Keeping Supabase and migrating Postgres into ohmyhost are separate decisions, and both should be verified against your actual codebase before changing DNS.

### Path 1: Host on ohmyhost, keep Supabase

A Lovable or Bolt export typically ships a Vite/React frontend wired to Supabase. Your coding agent audits the repo and declares exact browser connection origins alongside server-side HTTPS allowlists (up to {{ number 13 }} exact HTTPS origins) inside `ohmyhost.yaml`, leaving undeclared origins blocked:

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

Publishable client keys stay in the frontend bundle, while server-only keys pass into runtime secrets via terminal stdin commands or the private remote portal link. Workers do not open raw TCP Postgres sockets to Supabase, so server routes call Supabase over HTTPS. Supabase's own billing stays separate while ohmyhost meters only frontend builds, requests, CPU milliseconds, and the deployed script.

### Path 2: Migrate schema and rows to managed Postgres

Invoke the [Migration Skill](/skills/ohmyhost-migrate-supabase-postgres/SKILL.md) to run `ohmyhost init --dry-run --json` and catalog every query, RPC, RLS claim, auth check, storage call, Edge Function, and Realtime subscription in your codebase.

Schema conversion reads a structure-only dump of your `public` (and optional `private`) schemas and emits additive [migration files](https://docs.ohmyho.st/migrations) such as `20261101120000_init.sql`. Supabase's `auth` and `storage` schemas are never exported. Because ohmyhost apps query Postgres from server routes via the `OHMYHOST_DATABASE` binding rather than browser PostgREST calls, Supabase RLS policies are omitted from the migration output and permission checks move into your server handlers:

```sql
-- YYYYMMDDHHMMSS_init.sql (additive schema migration for server-side binding)
create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null,
  title text not null,
  created_at timestamptz not null default now()
);
```

Load rows over time-limited `ohmyhost database psql` credentials (which permit row writes without altering schema and expire automatically), verify reads and writes in Dev, and promote migrations cleanly to Prod without copying Dev rows. Be explicit about boundaries: auth users, storage buckets, Edge Functions, and Realtime channels are not inside a SQL dump.

Whenever you want to export later, workspace owners can request an asynchronous, password-encrypted ZIP containing a portable SQL dump—one request per project per rolling 24-hour window, downloadable for 24 hours, free even at zero credits ([Export skill](/skills/ohmyhost-export-database/SKILL.md), [Backups](https://docs.ohmyho.st/backups)).

## You keep control of end-user authentication

ohmyhost never replaces your application's user pool or authentication provider. Two integrations are verified:

- **Better Auth:** either use the managed Better Auth bridge (explicitly enabled in project config with its own `auth` schema on managed Postgres; optional password-reset/verification emails require a Paid plan and verified sender domain) or run self-hosted Better Auth as a normal dependency.
- **WorkOS AuthKit (self-hosted):** supply your own WorkOS account, wire Dev and Prod callback URLs, and store the client secret via terminal stdin.

If you keep Supabase, you keep Supabase Auth as-is. If you migrate away from Supabase Auth, the migration skill can map `auth.users` references to Better Auth's `auth."user"` table and server-side session checks ([Application Auth](https://docs.ohmyho.st/application-auth)). Your developer login to ohmyhost stays completely separate from your application's users.

## Side-by-side comparison

{{ figure comparison.supabase }}

| Capability | Supabase Pro | ohmyhost Paid |
| --- | --- | --- |
| Base price | {{ usd vendor.supabase.pro }} per month, from | {{ usd plan.paidUsd }} per month for {{ number plan.paidCredits }} credits |
| Extra project | {{ usd vendor.supabase.microProject }} per month per Micro instance | Zero base fee; draws from shared balance |
| Database compute | First Micro instance included (24/7) | {{ shortRate pgcf.memory.active }}, billed only when awake |
| Disk storage | {{ usd vendor.supabase.diskGb }} {{ text vendor.supabase.diskGb.unit }} | Total disk bundled per RAM tier (includes WAL/overhead) |
| Egress | {{ usd vendor.supabase.egressGb }} {{ text vendor.supabase.egressGb.unit }} | Worker bandwidth unbilled |
| App hosting | Separate hosting account needed | Astro, Next.js, Vite/React, TanStack Start on Workers |
| User auth | Hosted Supabase Auth | Yours: Better Auth or WorkOS AuthKit |
| Realtime | Included | Not built in |
| Data export | Standard Postgres tools | Free password-encrypted SQL ZIP once per rolling 24 hours |

High-traffic, always-awake apps look very different from five quiet ones: {{ text workload.smallApp.name }} runs about {{ credits workload.smallApp }} on ohmyhost including hosting and mail, whereas a database that never sleeps favors Supabase's monthly fixed-price instance model. {{ checked supabase }}

## When Supabase is the better choice

- **Built-in Realtime.** Supabase streams Postgres row changes and presence over WebSockets directly to browsers. ohmyhost has no managed Realtime protocol; keep Supabase or another Realtime provider if live subscriptions matter.
- **Vector search with pgvector.** Supabase documents and bundles `pgvector` as a first-class workflow; ohmyhost does not target vector workloads.
- **Turnkey hosted auth pool.** Supabase Auth ships social logins, phone OTP, and hosted MFA out of the box, whereas ohmyhost provides integrations you configure and own.
- **Edge Functions ecosystem.** Supabase bundles Deno Edge Functions alongside its database; ohmyhost runs server routes and cron handlers inside your web framework.
- **Always-awake databases.** {{ text workload.alwaysOnDatabase.name }} runs roughly {{ credits workload.alwaysOnDatabase }} (about {{ usdValue workload.alwaysOnDatabase }} in credit value) on ohmyhost, whereas Supabase Pro covers a 24/7 Micro instance inside its base plan.
- **Browser table & SQL studio.** Supabase offers an in-browser table editor, SQL console, and log viewer. On ohmyhost, your coding agent queries up to 100 rows at a time via [the MCP tool catalog](/mcp-tools.json), and `app.ohmyho.st` manages billing, budgets, and tokens rather than rows.

{{ checked supabase }}

## When ohmyhost fits best

- **Portfolios of mostly quiet apps.** Five low-traffic projects total roughly {{ credits workload.fiveQuietProjects }} per month rather than five separate monthly instances.
- **Sleep-friendly databases.** Internal tools, client demos, and side projects wake on demand, sleep after five minutes of inactivity, and drop to zero RAM cost between sessions.
- **Hosting, Postgres, email, and domains on one balance.** Transactional mail ({{ shortRate mail.sent }} on Paid) and custom hostnames ({{ shortRate domain.custom_hostname }}, or waived with the "Powered by ohmyho.st" badge) draw from the same {{ number plan.paidCredits }} monthly credits.
- **Agent-driven deploys with explicit region control.** Deploy from [Claude Code](/for/claude-code), [Cursor](/for/cursor), or [Codex](/for/codex) using two-step plan-and-execute confirmations ([MCP tools reference](https://docs.ohmyho.st/mcp-tools)). Choose US (default) or EU once at project creation—at identical prices—so Postgres, builds, and object storage stay in-region (transactional mail always processes in the US).

## How to move with your agent

1. **Choose your source mode.** Link an authorized GitHub repository (such as a synced Lovable export) or publish local files as managed source versions.
2. **Connect your coding agent.** Follow the setup prompt in [Claude Code](/for/claude-code), [Cursor](/for/cursor), or [Codex](/for/codex) to sign in via browser verification and bind your workspace.
3. **Pick keep vs. migrate.** Keep Supabase by declaring `runtime.egress.allow` and `runtime.browser` in `ohmyhost.yaml` and piping secrets over stdin, or run the [Migration Skill](/skills/ohmyhost-migrate-supabase-postgres/SKILL.md) to generate additive SQL migrations and load rows over temporary `psql` access:
   ```sh
   ohmyhost init --dry-run --json
   ohmyhost database psql
   ```
4. **Verify Dev, then promote.** Review the deployment plan, test sign-in and database reads/writes on Dev's share link, promote the tested artifact to Prod, and optionally add a monthly stop budget.
5. **Back up before canceling.** Export a full Supabase backup first and keep your Supabase Pro plan active until production checks pass on ohmyhost.

## FAQ

### Does ohmyhost replace Supabase Auth?

No. End-user authentication stays under a provider you control: Better Auth (managed bridge or self-hosted) or self-hosted WorkOS AuthKit, or Supabase Auth if you keep your Supabase project. Your ohmyhost developer login stays separate.

### Can I host my frontend on ohmyhost and keep my Supabase database?

Yes. Declare exact browser origins in `runtime.browser` and up to {{ number 13 }} server HTTPS origins in `runtime.egress.allow`, store private keys via terminal stdin secrets, and test login, reads, writes, and storage on Dev. Supabase's own database subscription remains separate.

### What does an idle Postgres project cost on ohmyhost?

About {{ credits workload.idleDatabase }} per month for the deployed Worker script. Sleeping Postgres accrues zero RAM charges after five minutes of inactivity, with allocated disk and seven-day backups included; five quiet projects waking one hour each total about {{ credits workload.fiveQuietProjects }}.

### How do I export my database?

Request an export through your agent to generate a password-encrypted ZIP containing a portable SQL dump—one request per project per rolling 24-hour window, downloadable for 24 hours, free even at zero credits. Source code and object files stay separate.

### Is there a per-project base fee?

No. Every project draws from the same workspace credit pool and pays only for its own builds, requests, CPU milliseconds, active database hours, files, and deployed scripts.

### Can I pin my database to the EU?

Yes, at no extra cost. Select the EU region once when creating a project to keep Postgres, files, and build sandboxes in the EU (US is default, pricing is identical, and region cannot change after creation; transactional email still processes in the US).

{{ sources supabase vercel resend }}

[Vercel Compared](/vs/vercel) · [Switching from Vercel and Supabase](/from/vercel-supabase) · [Where Your Credits Go](/pricing/breakdown) · [Supabase vs. Vercel: Do You Need Both?](/blog/supabase-vs-vercel-do-you-need-both) · [Free Vercel and Supabase Alternatives](/blog/free-vercel-supabase-alternatives-2026) · [Vercel and Supabase on One Platform](/blog/all-in-one-vercel-supabase-alternatives)

ohmyhost is an independent service and is neither affiliated with nor supported by Vercel, Supabase, or Resend. All trademarks belong to their respective owners.
