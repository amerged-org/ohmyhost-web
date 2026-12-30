# Railway vs. Render vs. Fly.io vs. ohmyhost for Solo Developers: 2026 Pricing

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · Published September 20, 2026 · Updated December 27, 2026

Before comparing monthly hosting tiers, ask your coding agent what your app actually needs in production: web compute, a database, storage, background workers, and transactional email. A low headline price for a web service leaves out half the bill when Postgres and email are billed separately.

Railway starts at a {{ usd vendor.railway.hobby }}/month minimum on Hobby. Render Hobby adds {{ usd vendor.render.hobby }}/month in workspace fees on top of compute starting at {{ usd vendor.render.webService512 }}/month. Fly.io bills machines by the second starting at {{ usd vendor.fly.sharedCpu1x }}/month for a small shared instance. ohmyhost provides {{ number plan.paidCredits }} monthly credits on Paid for {{ usd plan.paidUsd }}/month across all projects—where the small full-stack example below uses about {{ credits workload.smallApp }}.

Every competitor price below reflects list rates verified on the dates cited in the source notes. Use them to sanity-check your expected workload with your agent before picking a plan.

{{ figure bills.railway }}

## Map what your repository actually runs

Static sites, server-rendered Next.js apps, and long-running background workers map to very different billing models. A marketing site with one contact form can still require a database and a transactional mail sender.

Have your agent inspect the repository first:

```text
Inspect this repository and list every production runtime requirement: web app,
database, file storage, transactional email, and background jobs. Show which
needs Railway, Render, Fly.io, and ohmyhost each satisfy, and flag any
runtime gaps or unverified assumptions. Do not provision services yet.
```

Check `package.json` and the repo root for container dependencies before comparing prices:

```sh
ls -la Dockerfile docker-compose.yml 2>/dev/null || true
cat package.json
```

If your agent recommends rewriting core parts of the app just to fit a platform's runtime limits, weigh that engineering time against the hosting savings. If you are specifically shopping for zero-cost tiers, compare ongoing limits, hibernation rules, and commercial-use policies in our [2026 free tier comparison for hosting and Postgres](/blog/free-vercel-supabase-alternatives-2026).

## How each platform meters your bill

Railway deducts measured compute and storage from a monthly minimum fee. Render pairs a per-user workspace tier with fixed-size service and Postgres instances. Fly.io meters raw machines, volumes, and bandwidth per second with no monthly platform minimum. ohmyhost deducts measured usage across all projects in your organization from one prepaid credit balance.

To model a realistic estimate, tell your agent whether cold-start wakeups are acceptable, whether Postgres must stay awake around the clock, and whether background jobs poll the database while visitors are away.

### Railway

Railway's Free tier provides {{ text vendor.railway.free.includes }}. Hobby costs {{ usd vendor.railway.hobby }}/month as a minimum commitment that includes {{ usd vendor.railway.hobby }} of usage credit for one developer; Pro costs {{ usd vendor.railway.pro }}/month with {{ usd vendor.railway.pro }} of included usage and team seats. You pay extra only when metered usage crosses the included credit.

Railway meters compute per second: over a full 30-day month, 1 vCPU lists at {{ usdPerMonth vendor.railway.vcpuSecond }}, 1 GB of RAM at {{ usdPerMonth vendor.railway.memoryGbSecond }}, and 1 GB of volume storage at {{ usdPerMonth vendor.railway.volumeGbSecond }}. Outbound network egress is {{ usd vendor.railway.egressGb }}/GB, and object storage is {{ usd vendor.railway.objectStorageGbMonth }}/GB-month.

Enabling Railway Serverless puts inactive services to sleep and wakes them on incoming requests. Confirm with your agent whether your database sleeps alongside your web service—background workers or health checks can keep instances awake continuously. See [Railway's serverless docs](https://docs.railway.com/deployments/serverless) (checked September 20, 2026).

### Render

Render's Hobby tier starts at {{ usd vendor.render.hobby }}/month before compute and includes {{ text vendor.render.hobby.includes }}; Pro costs {{ usd vendor.render.pro }}/month plus compute with expanded instance options, bandwidth, custom domains, and build minutes.

On the checked price list, a small web service starts at {{ usd vendor.render.webService512 }}/month and scales up to {{ usd vendor.render.webService2g }}/month for the larger tested tier. Managed Postgres starts at {{ usd vendor.render.postgres256 }}/month, with the next checked step at {{ usd vendor.render.postgres1g }}/month and scalable storage at {{ usd vendor.render.postgresStorageGb }}/GB. Beyond included allowances, bandwidth runs {{ usd vendor.render.bandwidthGb }}/GB, extra custom domains cost {{ usd vendor.render.domainOverage }}/month, build minutes cost {{ usd vendor.render.buildMinutes }} per {{ number 1000 }} minutes, and persistent disks cost {{ usd vendor.render.diskGbMonth }}/GB-month.

Render's free web services spin down on idle and incur cold-start delays, while free Postgres databases expire unless upgraded—important boundaries documented in [Render's free tier limits](https://render.com/docs/free) (checked September 20, 2026).

### Fly.io

Fly.io's verified rate sheet carries no monthly minimum fee. Running a small shared-CPU machine in Ashburn continuously for a full month lists at {{ usd vendor.fly.sharedCpu1x }}/month, and the checked performance machine lists at {{ usd vendor.fly.performance1x }}/month, with extra RAM at {{ usd vendor.fly.additionalRamGb }}/GB-month.

When a Fly Machine stops, CPU and RAM billing halt while the root filesystem continues billing at {{ usd vendor.fly.stoppedMachineGb }}/GB-month. Volumes cost {{ usd vendor.fly.volumeGbMonth }}/GB-month, volume snapshots cost {{ usd vendor.fly.snapshotGbMonth }}/GB-month past the free tier, and outbound traffic in North America and Europe lists at {{ usd vendor.fly.egressGb }}/GB.

Your agent can enable Autostop and Autostart per [Fly.io's autostop docs](https://fly.io/docs/launch/autostop-autostart/) (checked September 20, 2026) and verify cold-start latency on the first request. Because Postgres is not on our verified Fly.io price list, remember to price database hosting separately.

{{ checked railway }}

{{ checked render }}

{{ checked fly }}

## Pricing the same small app across all four

Our benchmark workload is a [Next.js app](/frameworks/nextjs) with Postgres, light object storage, intermittent database activity, periodic builds, and transactional email. For ohmyhost, the table below prices exact quantities from the rate card. For Railway, Render, and Fly.io, we apply their published list formulas rather than guessing container telemetry we did not measure.

Ask your agent to estimate both an idle month and a busy launch month:

```text
Price a quiet month and an active month for this app on each compatible host.
Include compute, Postgres, storage, builds, egress, and transactional email.
Cite current list prices, list every assumption, separate fixed commitments
from variable estimates, and flag any unpriced component.
```

Sanity-check the assumptions yourself: a site sending signup confirmations generates very different mail volume than a read-only brochure site, and a scheduled cron job can prevent a database from ever sleeping.

### On Railway

Start with the {{ usd vendor.railway.hobby }}/month Hobby minimum (covering your first {{ usd vendor.railway.hobby }} of compute, volume, and egress at {{ usd vendor.railway.egressGb }}/GB). Whether total monthly usage stays inside that minimum depends on how much active vCPU and RAM your app and Postgres services draw. Price transactional mail separately: the chart above illustrates Railway Pro paired with Resend Pro at {{ usd scenario.railwayStack }}/month before usage beyond included credits.

### On Render

Combining Hobby ({{ usd vendor.render.hobby }}), a small web service ({{ usd vendor.render.webService512 }}), and the smallest checked Postgres instance ({{ usd vendor.render.postgres256 }}) totals {{ usd scenario.renderSmallApp }}/month before email, extra storage ({{ usd vendor.render.postgresStorageGb }}/GB), or bandwidth overages ({{ usd vendor.render.bandwidthGb }}/GB). Verify the selected database disk size covers both existing tables and near-term growth.

### On Fly.io

A small shared-CPU machine running 24/7 lists at {{ usd vendor.fly.sharedCpu1x }}/month. Enabling Autostop shifts idle periods down to the {{ usd vendor.fly.stoppedMachineGb }}/GB-month root filesystem rate, plus {{ usd vendor.fly.volumeGbMonth }}/GB for volumes and {{ usd vendor.fly.egressGb }}/GB for egress. Add your chosen managed Postgres and email provider bills before comparing this directly against stacks that include database numbers.

### On ohmyhost

The small full-stack workload uses about {{ credits workload.smallApp }} including builds, active Postgres hours, and transactional email—fitting comfortably inside the {{ number plan.paidCredits }} monthly credits on the {{ usd plan.paidUsd }}/month Paid plan. Inspect the itemized lines below and swap in your own traffic assumptions.

{{ checked railway }}

{{ checked render }}

{{ checked fly }}

{{ checked resend }}

## Match the platform to what you want to operate

Choose **Railway** when you need arbitrary Dockerfiles, multi-service private networks, or runtimes outside JavaScript web frameworks. Choose **Render** if you prefer predictable fixed-size web and Postgres tiers with zero guesswork about monthly base charges. Choose **Fly.io** when you want low-level machine placement, regional control, and per-second stop/start behavior and are comfortable managing the database side yourself.

Choose **ohmyhost** when you build Astro, Next.js, Vite/React, or TanStack Start apps with a coding agent and want hosting, Postgres, custom domains, and transactional mail under one shared credit balance with zero per-project base fee. ohmyhost does not run general-purpose Docker containers, so have your agent verify compatibility if your app depends on custom binaries or long-running daemons.

Also look past launch day: decide how you will debug failed logins, test migrations, inspect credit spikes, and roll back bad releases. Your agent handles those workflows faster when your deployment platform exposes clean diagnostics and deterministic rollbacks.

## How ohmyhost credit pricing works

The Free tier grants {{ number plan.freeCredits }} credits per UTC month, and Paid grants {{ number plan.paidCredits }} credits per billing period for {{ usd plan.paidUsd }}. Monthly credits expire at period end. Both plans allow top-ups that never expire. A single top-up of {{ usd plan.topUpVolumeMinimumUsd }} or more before tax buys {{ number plan.topUpVolumePerUsd }} credits for every dollar. Smaller top-ups buy {{ number plan.topUpPerUsd }} credits per dollar. Each credit has a nominal value of {{ usd plan.usdPerCredit }}.

Every project in your organization shares this balance, and you can set per-project monthly budgets in warning or stop mode. Hitting zero triggers a {{ number plan.graceDays }}-day grace period: paid services stay active while unfunded services suspend after the grace window ends, with zero automatic recharges unless enabled. Review [pricing](https://docs.ohmyho.st/pricing) and [budgets](https://docs.ohmyho.st/budgets) before setting thresholds.

{{ table workload.smallApp }}

Active database hours bill strictly for RAM while awake: {{ credits unit.activeDatabaseHour512 }} per awake hour at {{ number 512 }} MiB RAM, or {{ credits unit.activeDatabaseHour256 }} per awake hour on the Free-compatible {{ number 256 }} MiB tier. Databases sleep after five minutes of inactivity with zero active RAM billing while asleep, and allocated disk plus seven-day backups are included in the active rate (see the [database sizing guide](https://docs.ohmyho.st/database)). Deployed scripts and R2 storage bill separately.

A quiet side project uses far less:

{{ table workload.quietProject }}

That quiet workload fits well inside the Free monthly quota. Deployed scripts bill about {{ credits unit.deployedScriptMonth }} per script per month, and an attached custom domain bills about {{ credits unit.customHostnameMonth }} per month unless the project displays the `Powered by ohmyho.st` banner (which waives domain credits on both Free and Paid plans). Email sender domains carry zero monthly base fee, worker bandwidth and SQL exports are free, and sending mail costs {{ shortRate mail.sent }}.

## Test in Dev before moving live traffic

Point your agent at the repository to build a Dev preview using either an authorized GitHub repo or managed source versions. Your agent prepares a deployment plan with a build quote first, deploys to Dev, and gives you the preview link to test before any Prod promotion.

You do not need to memorize tool names—just ask for expected credits, the inspected commit, and the Dev preview link, and enter secrets through the private input flow. US hosting is default and EU hosting is available at project creation for the same credit rates; `app.ohmyho.st` shows projects, credits, budgets, and API tokens, while the [MCP tools catalog](https://docs.ohmyho.st/mcp-tools) documents all {{ tools }} tools for your agent.

```text
Prepare a Dev deployment on ohmyhost from the current branch. Show the build
quote, required runtime settings, and estimated monthly credits. Return the
Dev link and a short verification checklist for auth, data, uploads, and mail,
keeping my live production site untouched.
```

Click through the Dev link yourself—sign in, save a record, hard-reload, and verify any outgoing email—and ask your agent to outline the DNS cutover and rollback path before touching production.

To connect a fresh agent session to ohmyhost:

```text
{{ prompt }}
```

## FAQ

### Which host is cheapest for a mostly idle side project?

It depends on whether your database sleeps too. Fly.io Autostop and Railway Serverless cut idle app compute, while Render's small web service plus Postgres totals {{ usd scenario.renderSmallApp }}/month. On ohmyhost, the quiet project workload runs about {{ credits workload.quietProject }}/month, well inside the {{ number plan.freeCredits }}-credit Free allowance.

### Can ohmyhost run my custom Dockerfile?

No. ohmyhost runs Astro, Next.js, Vite/React, and TanStack Start on Workers rather than arbitrary containers. If your app depends on custom Docker containers or native binaries, choose a container host like Railway, Render, or Fly.io.

### What happens when ohmyhost credits hit zero?

A zero balance opens a {{ number plan.graceDays }}-day grace period that clears as soon as you top up. Paid services remain online during and after grace, while unpaid services suspend once grace expires. Data exports, diagnostics, billing, and cancellation stay accessible, and automatic top-ups stay off unless you opt in.

### How can I export my Postgres database if I leave?

An organization owner can trigger a free, asynchronous password-encrypted ZIP containing a portable SQL dump, even at zero credits, subject to rolling rate limits per [the backup docs](https://docs.ohmyho.st/backups). Source files and uploads are separate, so test restoring the SQL dump on your target Postgres server as part of any exit rehearsal.

### Do custom domains and transactional email require a Paid plan?

Transactional email requires a Paid plan ({{ usd plan.paidUsd }}/month for {{ number plan.paidCredits }} credits), with zero monthly fee per sender domain and per-recipient sending charges. A custom hostname requires Paid, or Free with the `Powered by ohmyho.st` banner enabled and an active Prod deployment; without the banner, a hostname costs about {{ credits unit.customHostnameMonth }} per month.

{{ sources railway render fly resend }}

[ohmyhost vs Railway](/vs/railway) · [Cost breakdown](/pricing/breakdown) · [Deploy from Codex](/for/codex)
