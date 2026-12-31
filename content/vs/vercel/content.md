# Vercel alternative with a database: ohmyhost vs. Vercel

Running a typical app stack on Vercel, Supabase, and Resend means managing three dashboards, three invoices, and three monthly plans—where quiet side projects cost just as much as active ones. ohmyhost consolidates hosting, Postgres, custom domains, and transactional mail into one {{ usd plan.paidUsd }} balance of {{ number plan.paidCredits }} monthly credits shared across every project, with {{ credits workload.smallApp }} covering a typical small app.

Vercel Pro starts at {{ usd vendor.vercel.pro }} per month before you add Postgres or transactional email; the standard three-vendor stack totals {{ usd scenario.threeSubscriptions }} per month for one developer and one project.

{{ figure bills.vercel }}

## What Vercel charges

Vercel excels at frontend delivery and serverless functions, billing per developer seat who deploys. Because Vercel does not include managed Postgres or built-in transactional email out of the box, most full-stack apps add two more subscriptions:

- **Hobby:** {{ usd vendor.vercel.hobby }} {{ text vendor.vercel.hobby.unit }}, including {{ text vendor.vercel.hobby.includes }}. Vercel restricts Hobby to personal, non-commercial use ([Vercel pricing](https://vercel.com/pricing), accessed 2026-09-20), so commercial apps move to Pro.
- **Pro:** {{ usd vendor.vercel.pro }} {{ text vendor.vercel.pro.unit }}, with {{ usd vendor.vercel.pro }} of included monthly usage credit and free viewer seats.
- **Developer seats:** {{ usd vendor.vercel.developerSeat }} {{ text vendor.vercel.developerSeat.unit }}. Adding a second deployer doubles the base fee to {{ usd scenario.vercelProTwoSeats }} per month.
- **Usage beyond included credit:** {{ usd vendor.vercel.functionInvocations }} {{ text vendor.vercel.functionInvocations.unit }} (Pro CDN requests and fast data transfer have no per-GB overage on the current tier).

Adding managed data and mail multiplies the stack. Supabase Pro starts at {{ usd vendor.supabase.pro }} per month for the first project's Micro instance, plus {{ usd vendor.supabase.microProject }} per month for each extra Micro project. Resend Free covers {{ text vendor.resend.free.includes }} at {{ usd vendor.resend.free }}, and Resend Pro adds {{ usd vendor.resend.pro }} {{ text vendor.resend.pro.unit }} for {{ text vendor.resend.pro.includes }}.

One project across Vercel Pro, Supabase Pro, and Resend Pro runs {{ usd scenario.threeSubscriptions }} per month before overages. Expand to five projects and that stack reaches {{ usd scenario.fiveProjects }} per month because each extra Supabase project requires its own paid instance.

{{ checked vercel }} {{ checked supabase }} {{ checked resend }}

## What ohmyhost charges for the same workload

ohmyhost uses one shared workspace balance with zero per-project fees and zero per-seat fees. Paid workspaces cost {{ usd plan.paidUsd }} per month for {{ number plan.paidCredits }} credits; Free workspaces receive {{ number plan.freeCredits }} credits per UTC month. Monthly credits expire at period end. Free and Paid workspaces can buy top-ups that never expire. Each top-up below {{ usd plan.topUpVolumeMinimumUsd }} before tax gives you {{ number plan.topUpPerUsd }} credits per dollar. At {{ usd plan.topUpVolumeMinimumUsd }} or more, every dollar in that checkout buys {{ number plan.topUpVolumePerUsd }} credits. Each credit has a nominal value of {{ usd plan.usdPerCredit }}. Auto-recharge is optional and requires Paid. Any teammate in your workspace can deploy without extra seat charges.

Here is the [pricing guide](https://docs.ohmyho.st/pricing) breakdown for a small app with moderate traffic, transactional email, and eight active hours of Postgres:

{{ table workload.smallApp }}

Email and Postgres drive most of that total. Active Postgres costs {{ credits unit.activeDatabaseHour512 }} per hour at {{ number 512 }} MiB RAM ({{ credits unit.activeDatabaseHour256 }} on the {{ number 256 }} MiB Free size) and sleeps after five minutes of inactivity with zero RAM charges while asleep; allocated disk and seven-day backups are included. Requests run {{ shortRate wfp.requests }} with unbilled worker bandwidth, and verified transactional mail on Paid plans bills {{ shortRate mail.sent }} with zero monthly domain fee.

Two small retainers apply while a project sits quiet: each deployed Worker script costs about {{ credits unit.deployedScriptMonth }} per month, and an unbranded custom hostname costs about {{ credits unit.customHostnameMonth }} per month (waived on Free or Paid when displaying the "Powered by ohmyho.st" badge). SQL exports are free. A quiet side project waking Postgres one hour a month costs about {{ credits workload.quietProject }}, and five of them total about {{ credits workload.fiveQuietProjects }}.

## In a direct comparison

{{ figure comparison.vercel }}

The left column prices one developer and one project at {{ usd scenario.threeSubscriptions }} per month before overages or a second seat—jumping to {{ usd scenario.fiveProjects }} for five projects as each additional Supabase database bills {{ usd vendor.supabase.microProject }} per month. The right column holds at {{ usd plan.paidUsd }} across one or nine projects; only credit consumption scales with traffic.

The flip side is pure usage metering with no flat monthly capacity cushion. A high-traffic app running Postgres 200 hours a month with 5 million requests and 20,000 mail recipients consumes about {{ credits workload.busyApp }} ({{ usdValue workload.busyApp }} in credit value) versus {{ usd scenario.threeSubscriptions }} for the three fixed subscriptions. Portfolios of quiet apps favor ohmyhost; sustained 24/7 traffic favors Vercel plus Supabase.

{{ checked vercel }} {{ checked supabase }} {{ checked resend }}

## When Vercel is the better choice

- **One high-traffic production app.** Once Postgres stays awake most of every day, a fixed-price Supabase instance outperforms hourly billing: the heavy workload above reaches {{ usdValue workload.busyApp }} in monthly credits and keeps climbing with traffic.
- **Frameworks outside the Workers adapter set.** ohmyhost runs Astro, Next.js, Vite with React, and TanStack Start from managed source or authorized GitHub repos with no container web runtime. SvelteKit, Nuxt, Remix, and custom runtimes run on Vercel, not here.
- **Day-zero Next.js platform releases.** Vercel builds Next.js, so new framework primitives land there natively first. ohmyhost compiles Next.js through its OpenNext Workers overlay—verify every Next.js upgrade in Dev before promoting ([Next.js docs](https://docs.ohmyho.st/frameworks/nextjs)).
- **Teams wanting a browser deployment dashboard.** Vercel creates per-branch preview URLs and offers a collaborative web dashboard with free viewer seats. ohmyhost uses two environments per project (Dev and Prod) and deploys exclusively through your coding agent or CLI, while `app.ohmyho.st` manages projects, credits, budgets, and API tokens.
- **Non-commercial static sites.** Vercel Hobby costs {{ usd vendor.vercel.hobby }} per month and includes {{ text vendor.vercel.hobby.includes }}, while ohmyhost Free grants {{ number plan.freeCredits }} monthly credits at {{ shortRate wfp.requests }}. Compare both free quotas against your site's traffic if you need no database or mail.
- **Git-push-only workflows without an agent.** There is no web "Deploy" button on ohmyhost; if you prefer pushing to `main` in Git and letting a web UI handle previews, Vercel's native Git pipeline fits better.

{{ checked vercel }} {{ checked supabase }}

## When ohmyhost fits best

- **Multiple small apps and demos.** With zero per-project base fees and zero seat fees, five quiet apps run roughly {{ credits workload.fiveQuietProjects }} per month while sleeping databases drop to zero RAM charges.
- **One credit pool for hosting, Postgres, mail, and domains.** Consolidate hosting, managed Postgres, verified transactional email, and custom domains under {{ number plan.paidCredits }} monthly credits—while keeping your own user authentication via Better Auth or customer-owned WorkOS AuthKit ([Application Auth](https://docs.ohmyho.st/application-auth)).
- **Agent-native workflows with two-step safety.** Drive every action from [Claude Code](/for/claude-code), [Cursor](/for/cursor), or [Codex](/for/codex) across {{ tools }} tools in [the MCP tool catalog](/mcp-tools.json), where builds, promotions, rollbacks, and deletions require confirming a plan before execution.
- **Portable exports and region pinning.** Request a free password-encrypted SQL ZIP once per project per rolling 24-hour window (valid 24 hours, even at zero credits; [Backups](https://docs.ohmyho.st/backups)). Pin new projects once at creation to US (default) or EU at identical pricing (transactional mail processes in the US).
- **Hard spending caps.** Set a monthly [project budget](https://docs.ohmyho.st/budgets) in `continue` or `stop` mode. Hitting zero workspace credits triggers a {{ number plan.graceDays }}-day grace period before unfunded services suspend, and auto-recharge stays disabled unless enabled by the owner.

## How to move with your agent

Migrate hosting first and decide separately on the database. If your app only uses Supabase as Postgres, the [Migration Skill](/skills/ohmyhost-migrate-supabase-postgres/SKILL.md) converts queries to the managed database binding and preserves versioned migrations. If you rely on Supabase Auth, Storage, Realtime, or Edge Functions, keep Supabase connected as an external backend by allowlisting its origins in `ohmyhost.yaml`:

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

Keep Resend as-is if you prefer, or switch low-volume transactional mail onto ohmyhost once Prod is live. Open your repository in [Claude Code](/for/claude-code), [Cursor](/for/cursor), or [Codex](/for/codex) and follow its setup prompt:

1. **Bootstrap and inspect.** Your agent checks local CLI auth, generates a browser sign-in link if needed, and runs a dry-run check before reserving build credits:
   ```sh
   ohmyhost init --dry-run --json
   ```
2. **Create or reuse the project.** Pick US or EU once for a new project, choose shared or isolated Dev/Prod data, and link an authorized GitHub repository or save managed source snapshots.
3. **Plan, set secrets, and build Dev.** Review the deployment plan and build reservation, pipe private secrets through local stdin commands (or the remote portal prompt—never in chat), and start the Dev build.
4. **Verify Dev and promote.** Open the protected Dev environment using its reusable share link, test login and real database reads/writes, and promote the tested artifact to Prod without rebuilding.
5. **Attach DNS and mail, then retire old plans.** Plan and apply your custom domain, with a CNAME or, for a main domain whose DNS provider refuses one, with A records ([Domains](https://docs.ohmyho.st/domains#connect-your-main-domain)) and optional verified sender subdomain ([Email](https://docs.ohmyho.st/email)), then cancel Vercel Pro once production traffic is verified.

## FAQ

### Is ohmyhost cheaper than Vercel?

For portfolios of small or intermittent apps, usually yes: {{ usd plan.paidUsd }} per month buys {{ number plan.paidCredits }} shared credits across every project with no per-seat or per-database surcharges. High-traffic apps whose databases run 24/7 can cost more on hourly metering than fixed-price Vercel + Supabase tiers.

### Can I switch hosting off Vercel while keeping Supabase?

Yes. Keep Supabase for Auth, Storage, Realtime, or Edge Functions by declaring its origins in `ohmyhost.yaml` and keeping its secrets in runtime env vars, or migrate pure Postgres tables into ohmyhost's managed database.

### Does ohmyhost have a free plan?

Yes. Free provides {{ number plan.freeCredits }} credits per UTC month, Dev and Prod URLs on `check.omh.st`, and a {{ number 256 }} MiB RAM / {{ number 500 }} MiB disk Postgres database with seven-day backups. Custom domains work on Free when displaying the "Powered by ohmyho.st" badge (waiving domain credits), while managed outbound email requires Paid ({{ usd plan.paidUsd }} per month). Monthly credits expire at period end; purchased top-ups never expire.

### How do I export my Postgres database?

Ask your agent to trigger a database export: workspace owners receive a password-protected ZIP containing a portable SQL dump once per project per rolling 24-hour window, with a signed 24-hour download link—free even at zero credits.

### Do I need a coding agent to deploy?

Yes. Because there is no deployment dashboard, deployments, promotions, domains, mail, and exports run through Claude Code, Cursor, Codex, or the ohmyhost CLI. `app.ohmyho.st` manages billing, credit balances, budgets, and API tokens.

### What happens when credits run out?

A zero workspace balance starts a {{ number plan.graceDays }}-day grace period while funded services keep running; afterward, unfunded services suspend while data, SQL exports, and credit purchases remain accessible. Project `stop` budgets halt a single project before draining workspace credits.

{{ sources vercel supabase resend }}

[Cost Breakdown](/pricing/breakdown) · [From Vercel and Supabase](/from/vercel-supabase) · [vs. Supabase](/vs/supabase) · [How much Vercel, Supabase, and Resend cost for five side projects](/blog/what-vercel-supabase-resend-cost-for-five-side-projects) · [Free Vercel and Supabase Alternatives](/blog/free-vercel-supabase-alternatives-2026) · [Vercel and Supabase on a Single Platform](/blog/all-in-one-vercel-supabase-alternatives)

ohmyhost is an independent service and is neither affiliated with nor supported by Vercel, Supabase, or Resend. All trademarks belong to their respective owners.
