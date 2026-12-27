# Supabase vs. Vercel: Do You Need Both?

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · Published September 20, 2026 · Updated December 27, 2026

You do not automatically need both Supabase and Vercel: Vercel runs your frontend and server functions, while Supabase supplies Postgres, auth, storage, and realtime APIs. Before picking plans, have your agent inspect what your app actually calls. Paid plans start at {{ usd vendor.vercel.pro }}/month for Vercel Pro and {{ usd vendor.supabase.pro }}/month for Supabase Pro, though single-platform stacks are also viable.

If you want a wider look at bundled backend and hosting platforms, compare [Appwrite, Firebase, Nhost, and ohmyhost](/blog/all-in-one-vercel-supabase-alternatives) alongside your app's database, runtime, and deployment model.

{{ figure bills.supabase }}

## What Vercel runs and bills

Vercel builds your Git repository, serves static assets on its CDN, and executes server routes as Functions. Postgres is not native to a raw Vercel deployment—it comes from a Marketplace partner or an external provider such as Supabase. Always ask your agent which database URL a Vercel project actually hits before treating Vercel as the entire stack.

Vercel Hobby costs {{ usd vendor.vercel.hobby }} and includes {{ text vendor.vercel.hobby.includes }}, restricted to personal, non-commercial use per Vercel's pricing FAQ (`vercel.com/pricing`, checked September 20, 2026). Commercial projects require a paid plan.

Vercel Pro lists at {{ usd vendor.vercel.pro }} {{ text vendor.vercel.pro.unit }}, credited back monthly against function and build usage, with CDN requests, Fast Data Transfer, and viewer seats covered at no extra seat fee. Extra deploying developers cost {{ usd vendor.vercel.developerSeat }} {{ text vendor.vercel.developerSeat.unit }}, and function invocations past the credit allowance cost {{ usd vendor.vercel.functionInvocations }} {{ text vendor.vercel.functionInvocations.unit }}.

For multi-project builders, remember that Vercel Pro charges per deploying seat rather than per project—so one solo developer can host multiple apps on one Pro seat, though that seat fee repeats every month even when apps sit quiet.

{{ checked vercel }}

## What Supabase runs and bills

Supabase bundles managed PostgreSQL with an auto-generated REST API, authentication, object storage, Realtime subscriptions, Edge Functions, and a web table editor. Some apps use Supabase strictly as a Postgres host; others depend heavily on Auth, Storage, and Realtime. Either way, Supabase does not serve your Next.js SSR frontend.

On Supabase Free, projects pause after a short period of inactivity and active Free projects are capped (`supabase.com/pricing`, checked September 20, 2026). A paused database stops responding until manually unpaused in the dashboard—fine for personal sandboxes, frustrating for unpredictable client demos.

Supabase Pro starts at {{ usd vendor.supabase.pro }}/month and includes {{ text vendor.supabase.pro.includes }}. Crucially, Supabase meters compute per project: every additional active project adds its own Micro compute instance at {{ usd vendor.supabase.microProject }} {{ text vendor.supabase.microProject.unit }}, or {{ usd vendor.supabase.smallProject }} {{ text vendor.supabase.smallProject.unit }} for a Small instance. Extra disk costs {{ usd vendor.supabase.diskGb }} {{ text vendor.supabase.diskGb.unit }} and extra egress costs {{ usd vendor.supabase.egressGb }} {{ text vendor.supabase.egressGb.unit }}.

Because every added project provisions its own database compute, a portfolio of low-traffic side apps stacks up fixed monthly compute charges quickly unless idle ones stay on Free and pause.

{{ checked supabase }}

## Inventory what your repository actually uses

A classic indie stack pairs Vercel for Next.js, Supabase for Postgres and Auth, and Resend for transactional email (shown above with Resend Pro). Inspect your codebase before assuming you need every paid tier:

```sh
rg -n "@supabase/|resend|better-auth|@workos-inc" package.json src/
```

```text
Inspect this repository and map what Vercel, Supabase, and any mail service
actually handle. List each feature tied to each vendor, which database each
environment targets, and the minimum paid tiers required for commercial use.
Do not modify code or migrate services yet.
```

Break the answer down by concrete capability—authentication, SQL storage, file uploads, live subscriptions, and outgoing email—so you know what must keep working before evaluating alternatives.

Notice how the two subscription models scale across a multi-project portfolio:

- **Vercel scales by seat:** One solo developer pays one seat across many projects.
- **Supabase scales by project:** Each extra paid project adds {{ usd vendor.supabase.microProject }}/month for Micro compute (or sits paused on Free).
- **Fixed commitments stay flat during quiet months:** Base seat and per-project compute fees recur even when traffic drops near zero.

{{ checked supabase }}

## Comparing a shared credit balance on ohmyhost

ohmyhost combines app hosting (Astro, Next.js, Vite/React, and TanStack Start) with managed PostgreSQL, custom domains, and transactional mail under one organization credit balance, operated by your coding agent from an authorized GitHub repo or managed source snapshots.

Every project gets Dev and Prod hosts on `check.omh.st` with zero per-project base subscription. Custom domains and custom mail sender domains unlock on Paid, and custom domains also work on Free when displaying the `Powered by ohmyho.st` banner (which waives domain credits on both plans). Manage projects, budgets, and API tokens at `app.ohmyho.st` while your agent handles builds and promotions.

The Free plan grants {{ number plan.freeCredits }} credits per UTC month. Paid costs {{ usd plan.paidUsd }}/month for {{ number plan.paidCredits }} monthly credits (expiring at period end). Free and Paid workspaces can buy non-expiring top-ups. Each top-up below {{ usd plan.topUpVolumeMinimumUsd }} before tax gives you {{ number plan.topUpPerUsd }} credits per dollar. At {{ usd plan.topUpVolumeMinimumUsd }} or more, every dollar in that checkout buys {{ number plan.topUpVolumePerUsd }} credits. A credit has a nominal value of {{ usd plan.usdPerCredit }}.

Key metered rates are straightforward: requests run {{ shortRate wfp.requests }}, active Postgres costs {{ credits unit.activeDatabaseHour512 }} per awake hour at {{ number 512 }} MiB RAM (or {{ credits unit.activeDatabaseHour256 }} at {{ number 256 }} MiB on Free), and databases sleep after five minutes idle with zero active RAM charges while asleep. Disk allocation and seven-day backups are included with the database profile, deployed scripts run about {{ credits unit.deployedScriptMonth }} per script per month, and worker bandwidth is free. Always verify whether background cron jobs or health checks keep Postgres awake overnight.

Comparing multi-project subscriptions side by side: Vercel Pro plus Supabase Pro totals {{ usd scenario.vercelSupabase }}/month for one project (or {{ usd scenario.threeSubscriptions }}/month with Resend Pro), rising to {{ usd scenario.vercelSupabaseFiveProjects }}/month for five projects on Vercel Pro plus Supabase Pro with four extra Micro instances. On ohmyhost, a five-project portfolio with one active app and four quiet projects looks like this:

{{ table workload.portfolio }}

That portfolio fits inside the {{ number plan.paidCredits }} monthly credits on Paid under those exact activity assumptions. Separately, a busier standalone small app with more mail runs about {{ credits workload.smallApp }}, while a quiet side project runs about {{ credits workload.quietProject }}. Set per-project monthly budgets in warn or stop mode so spikes are caught early; hitting zero balance opens a {{ value plan.graceDays }}-day grace period where paid services stay online and unpaid services suspend after grace ends. See our [five-side-project cost breakdown](/blog/what-vercel-supabase-resend-cost-for-five-side-projects) for the complete Resend-included math.

```text
Compare my current Vercel and Supabase stack against ohmyhost using our
actual repository inventory and traffic. Include mail, storage, custom
domains, and external dependencies, showing quiet vs. busy months, migration
effort, and any unsupported runtime features before recommending a move.
```

{{ checked vercel }}
{{ checked supabase }}
{{ checked resend }}

## Five cases where staying on Vercel or Supabase wins

Usage-based hosting is not automatically better or cheaper. Stick with your existing stack when any of these apply:

1. **You rely on Supabase beyond plain Postgres.** Supabase Auth, Storage, Realtime websockets, and Edge Functions are tightly integrated products. Moving an SQL dump does not recreate them: ohmyhost supports Better Auth and customer-managed WorkOS AuthKit for auth, while Realtime and Edge Functions have no drop-in runtime counterpart. The [Supabase migration skill](/skills/ohmyhost-migrate-supabase-postgres/SKILL.md) explicitly flags gaps rather than pretending every feature ports cleanly.
2. **You run one high-traffic app with a continuously busy database.** One heavy production app serving millions of requests and hundreds of active 4 GiB database hours runs about {{ credits workload.busyApp }} per month (around {{ usdValue workload.busyApp }} in credit value via top-ups), whereas Vercel Pro plus Supabase Pro starts at {{ usd scenario.vercelSupabase }}/month if your workload stays within their quotas.
3. **You depend on per-branch PR previews.** Vercel generates unique preview URLs per pull request with free viewer seats. ohmyhost gives each project a Dev host and a Prod host, without per-branch preview environments.
4. **Your framework requires containers or an unsupported runtime.** ohmyhost runs Astro, Next.js, Vite/React, and TanStack Start—not SvelteKit, Nuxt, or arbitrary Dockerfiles. Vercel supports wider framework presets, and [our Railway, Render, and Fly.io comparison](/blog/railway-vs-render-vs-fly-vs-ohmyho-st-for-solo-developers-2026) covers container hosts.
5. **Everything sits comfortably on free tiers.** Non-commercial personal apps that fit inside Vercel Hobby ({{ usd vendor.vercel.hobby }}) and Supabase Free may need nothing more right now—check our [2026 free tier comparison](/blog/free-vercel-supabase-alternatives-2026) before changing working setups.

{{ checked vercel }}
{{ checked supabase }}

## Test the smallest possible change first

You can move frontend hosting while keeping Supabase intact, or stay on Vercel and trim unused Supabase compute instances. Pick the narrowest change that solves your actual bottleneck and validate it in Dev first:

```text
Prepare the single change we chose for a Dev test deployment. Confirm the
target test database, required env vars, and estimated monthly cost first,
leaving my existing backend untouched unless selected. Deploy to Dev after I
approve, and return browser verification steps for login, protected routes,
writes, uploads, and mail.
```

Walk through the Dev URL yourself before making any production cutover plan.

## FAQ

### Do I have to use both Supabase and Vercel?

No. You only need a host for your app and a database/backend where your app persists state. You can pair Vercel with another Postgres host, keep Supabase behind another frontend host, or consolidate compatible apps onto one platform like ohmyhost.

### Can I move frontend hosting to ohmyhost and keep Supabase?

Yes. Keep Supabase for Postgres, Auth, or Storage, deploy the frontend to Dev on ohmyhost, configure your Supabase credentials and OAuth callback URLs, and verify every flow before migrating any data later.

### What happens to Supabase Auth users if I migrate Postgres?

A SQL dump alone does not recreate user login flows or sessions. On ohmyhost, application auth uses Better Auth or your own WorkOS AuthKit (separate from ohmyhost platform login), and the migration skill verifies auth flows in Dev before any Prod cutover.

### What does a quiet side project cost on ohmyhost?

Roughly {{ credits workload.quietProject }}/month ({{ usdValue workload.quietProject }} in credit value), covering one active {{ number 256 }} MiB database hour (with disk and seven-day backups included in that profile), light request traffic, and one deployed script. Databases sleep after five minutes idle; stored scripts remain metered while deployed.

### Can I export my Postgres database if I leave ohmyhost?

Yes. An organization owner can trigger a free, asynchronous password-encrypted ZIP containing a portable SQL dump (one request per project per rolling 24 hours, valid for 24 hours), even at zero credits, and restore it on Supabase or any other Postgres host.

{{ sources vercel supabase resend }}

[Compare Supabase](/vs/supabase) · [Compare Vercel](/vs/vercel) · [From Vercel & Supabase](/from/vercel-supabase)
