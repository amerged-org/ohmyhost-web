# ohmyhost as an alternative to Railway for side projects

Railway runs containers continuously and meters every second of vCPU and memory on top of a monthly plan minimum. That fits queue workers and WebSocket servers, while side projects getting forty visits a week still pay for idle memory. ohmyhost meters requests, CPU milliseconds, and active Postgres hours from one shared balance, with {{ number plan.freeCredits }} free monthly credits or {{ number plan.paidCredits }} credits for {{ usd plan.paidUsd }}.

The runtime trade-off is structural: Railway boots any Docker image or buildpack, whereas ohmyhost runs Astro, Next.js, Vite with React, and TanStack Start on Cloudflare Workers. Low-traffic JavaScript apps cost less on request-metered Workers; anything that needs a persistent process belongs on Railway.

{{ figure bills.railway }}

## What Railway charges

Railway structures plans around a monthly minimum usage floor rather than an extra platform fee: usage up to the floor is covered, and anything above it bills per second.

- **Free:** {{ usd vendor.railway.free }} {{ text vendor.railway.free.unit }}, covering {{ text vendor.railway.free.includes }}. After the trial ends, the dollar acts as a monthly credit threshold rather than a cash fee ([Railway pricing](https://railway.com/pricing), accessed 2026-09-20).
- **Hobby:** {{ usd vendor.railway.hobby }} {{ text vendor.railway.hobby.unit }}, backed by {{ text vendor.railway.hobby.includes }}.
- **Pro:** {{ usd vendor.railway.pro }} {{ text vendor.railway.pro.unit }}, including {{ text vendor.railway.pro.includes }}.

Below the plan floor, each running container accrues four meters:

- **vCPU:** ${{ value vendor.railway.vcpuSecond.usd }} {{ text vendor.railway.vcpuSecond.unit }}, or roughly {{ usdPerMonth vendor.railway.vcpuSecond }} for one full vCPU running a 30-day month.
- **Memory:** ${{ value vendor.railway.memoryGbSecond.usd }} {{ text vendor.railway.memoryGbSecond.unit }}, or about {{ usdPerMonth vendor.railway.memoryGbSecond }} per GB of RAM over a 30-day month.
- **Volumes and object storage:** mounted volumes run about {{ usdPerMonth vendor.railway.volumeGbSecond }} per GB per 30-day month while active; object storage is {{ usd vendor.railway.objectStorageGbMonth }} {{ text vendor.railway.objectStorageGbMonth.unit }}.
- **Egress:** {{ usd vendor.railway.egressGb }} {{ text vendor.railway.egressGb.unit }}.

Memory is the silent multiplier on container hosts. A running container holds its allocated RAM whether or not requests arrive. Railway offers a per-service serverless sleep option that suspends a service after minutes without outbound packets, though cold wakes add latency and can fail the first request—and outbound telemetry or an open database pool keeps the service awake ([Railway serverless docs](https://docs.railway.com/deployments/serverless), accessed 2026-09-20).

{{ checked railway }}

## What ohmyhost meters

ohmyhost has no per-second memory meter for your web runtime and no per-project base fee. Every project in a workspace draws from one shared credit pool: {{ number plan.freeCredits }} credits per UTC month on Free, or {{ usd plan.paidUsd }} per month for {{ number plan.paidCredits }} credits on Paid. Monthly credits expire at period end. Free and Paid workspaces can buy top-ups that never expire. Each top-up below {{ usd plan.topUpVolumeMinimumUsd }} before tax gives you {{ number plan.topUpPerUsd }} credits per dollar. At {{ usd plan.topUpVolumeMinimumUsd }} or more, every dollar in that checkout buys {{ number plan.topUpVolumePerUsd }} credits. Auto-recharge is optional and requires Paid.

Usage meters align with request-driven web workloads:

- **Requests and CPU:** {{ shortRate wfp.requests }} and {{ shortRate wfp.cpu }}. Time spent waiting on Postgres or upstream `fetch` calls does not count as CPU time, and worker bandwidth is unbilled.
- **Postgres RAM by active hour:** {{ shortRate pgcf.memory.active }}. Free supports {{ number 256 }} MiB RAM ({{ credits unit.activeDatabaseHour256 }} per active hour), while {{ number 512 }} MiB costs {{ credits unit.activeDatabaseHour512 }} per active hour. All sizes sleep after five minutes of inactivity, and allocated disk plus seven-day backups are included with zero separate CPU or connection fees.
- **Files, builds, and scripts:** customer object storage is {{ shortRate r2.storage.standard }}; builds run {{ shortRate build.sandbox.standard-3 }}; each deployed script costs about {{ credits unit.deployedScriptMonth }} per month; SQL exports are free.
- **Custom domains and mail:** a custom hostname costs about {{ credits unit.customHostnameMonth }} per month unless the "Powered by ohmyho.st" badge is displayed (which works on Free or Paid and waives domain credits). Verified transactional email requires a Paid plan at {{ shortRate mail.sent }} with zero monthly domain fee.

Scheduled tasks count as standard request invocations plus CPU time rather than a separate daemon meter, configured directly in `ohmyhost.yaml` and handled by `scheduled` in your Worker ([Functions docs](https://docs.ohmyho.st/functions)):

```yaml
version: 1
functions:
  crons:
    - "0 * * * *"
```

A quiet side project adds up like this:

{{ table workload.quietProject }}

It pays for active database hours, builds, requests, and one deployed script—and nothing between visitors. A project can enforce a monthly [budget](https://docs.ohmyho.st/budgets) in `continue` or `stop` mode; if a workspace reaches zero credits, a {{ number plan.graceDays }}-day grace period keeps funded services running before unfunded services suspend.

## Where Railway wins

Railway is a general-purpose container platform, and there are clear workloads where Railway is the right engineering choice and ohmyhost does not fit:

- **Non-JavaScript runtimes and custom containers.** Python, Go, Rust, Ruby, PHP, Elixir, and JVM services deploy straight from a Dockerfile or buildpack on Railway. ohmyhost runs JavaScript and TypeScript frameworks on Cloudflare Workers and has no always-on container web runtime.
- **Long-lived stateful processes.** WebSocket servers, background queue consumers, Discord bots, and in-memory loops need continuous uptime. Railway meters them cleanly per second, whereas ohmyhost enforces finite per-request CPU budgets.
- **Persistent mounted disks and self-hosted infra.** Services writing local disk state get persistent volumes on Railway for roughly {{ usdPerMonth vendor.railway.volumeGbSecond }} per GB per 30-day month. Self-hosting Redis, ClickHouse, or custom Postgres extensions also belongs on Railway.
- **Single always-on microservice under the Hobby floor.** A small continuous worker fitting inside Railway's {{ usd vendor.railway.hobby }} Hobby minimum paired with Resend Free ({{ text vendor.resend.free.includes }} for {{ usd vendor.resend.free }}) is tough to beat for a single persistent service.

Railway also accepts Docker image pushes, CLI directory uploads, and starter templates, while ohmyhost deploys TypeScript/JavaScript projects from managed source snapshots or an authorized GitHub repository.

{{ checked railway }}

{{ checked resend }}

## Where usage-based credits pay off

A solo developer juggling nine repositories—two live, seven mostly idle—feels container billing immediately. Five quiet projects on ohmyhost total roughly:

{{ table workload.fiveQuietProjects }}

That leaves most of the {{ number plan.paidCredits }} credits from a {{ usd plan.paidUsd }} Paid plan untouched. On Railway, those same five apps mean five services running their own per-second memory clocks unless you configure serverless sleep and accept cold starts.

Service boundaries also simplify billing. Railway Pro plus Resend Pro runs {{ usd scenario.railwayStack }} per month across two vendors before overages (Resend Pro includes {{ text vendor.resend.pro.includes }} for {{ usd vendor.resend.pro }}). For high email volume, dedicated Resend pricing wins on unit rate; for low-volume transactional mail, ohmyhost bills {{ shortRate mail.sent }} out of the same credit pool without a second subscription. And for media-heavy side projects, unbilled worker egress avoids Railway's {{ usd vendor.railway.egressGb }} per GB egress charge.

{{ checked railway }}

{{ checked resend }}

## What ohmyhost does not run

Check runtime limits before migrating an app off containers ([Limits docs](https://docs.ohmyho.st/limits)):

- **No container web servers or non-JS languages.** Dockerfiles for web servers, Python/Go/Rust web apps, and native C++ Node add-ons fail during dry-run planning with the exact blocking file path.
- **Framework scope.** Supported web frameworks are Astro, Next.js (built with ohmyhost's OpenNext overlay), Vite with React, and TanStack Start ([Next.js](https://docs.ohmyho.st/frameworks/nextjs), [Vite](https://docs.ohmyho.st/frameworks/vite), [TanStack Start](https://docs.ohmyho.st/frameworks/tanstack)).
- **No mounted volumes or TCP Postgres sockets.** Store user uploads in object storage ({{ shortRate r2.storage.standard }}) and use the ohmyhost runtime database binding instead of raw socket `pg` drivers.
- **Keep your own user auth.** Better Auth and customer-owned WorkOS AuthKit are verified integrations; platform sign-in remains separate from end-user sessions ([Application Auth](https://docs.ohmyho.st/application-auth)).

## Side-by-side comparison

{{ figure comparison.railway }}

The left side compares two separate monthly minimums before per-second compute. The right side shows one shared credit balance covering a small app for a month—about {{ credits workload.smallApp }} total, itemized in [the cost breakdown](/pricing/breakdown).

### How to switch from Railway

Instead of a deployment dashboard, ohmyhost pairs your coding agent (Claude Code, Cursor, or Codex) with the CLI and [the MCP tool catalog](/mcp-tools.json).

1. **Bootstrap your agent.** Point your agent to `https://ohmyho.st/llms.txt` and the [get-started skill](/skills/ohmyhost-get-started/SKILL.md) to install the CLI and MCP server, sign in via browser verification, and select your workspace.
2. **Run a compatibility check.** Inspect the repository locally before creating cloud resources:
   ```sh
   ohmyhost init --dry-run --json
   ```
3. **Link source and plan Dev.** Follow the [GitHub deploy skill](/skills/ohmyhost-deploy-github/SKILL.md) (or publish managed source) to create a project in US or EU, authorize your GitHub repo, and review the deployment plan.
4. **Move secrets and data.** Pipe environment secrets via local stdin commands (never paste secrets in chat), run your versioned SQL migrations, and import existing Railway rows using temporary `psql` credentials.
5. **Verify Dev and promote.** Test real reads, writes, and logins on Dev's reusable share link, promote the tested artifact to Prod, and optionally set a monthly project budget.

## FAQ

### Is ohmyhost cheaper than Railway?

For low-traffic and multi-project portfolios, usually yes: one quiet project runs about {{ credits workload.quietProject }} per month, and five run about {{ credits workload.fiveQuietProjects }} inside a {{ usd plan.paidUsd }} Paid plan. For a single always-on container or high-throughput service fitting under Railway's Hobby floor, Railway is often cheaper.

### Can I run a Docker container or Python app on ohmyhost?

No. Web deployments support Astro, Next.js, Vite with React, and TanStack Start on Cloudflare Workers from managed source or authorized GitHub repos. Apps needing Docker web servers, Python/Go/Rust runtimes, or native Node add-ons should stay on Railway.

### What happens when credits run out?

Hitting zero triggers a {{ number plan.graceDays }}-day grace period while funded services keep running; any top-up clears it. Afterward, unfunded services suspend while data, logs, SQL exports, and credit top-ups remain accessible. Projects with a `stop` budget halt at their own cap before draining the workspace balance.

### Does an idle Postgres database cost anything?

No RAM fees apply after five minutes of inactivity, and allocated disk plus seven-day backups stay included. When queries wake the database, {{ number 512 }} MiB RAM bills {{ credits unit.activeDatabaseHour512 }} per active hour and {{ number 256 }} MiB bills {{ credits unit.activeDatabaseHour256 }} ([Database docs](https://docs.ohmyho.st/database)).

### Can I export my database back to Railway?

Yes. Owners can request a password-protected ZIP containing a portable SQL dump up to once per project per rolling 24-hour window, with a 24-hour signed download link—free even at zero credits ([Backups](https://docs.ohmyho.st/backups)).

### Is there a deployment dashboard like Railway's?

No. Deployments, promotions, domains, and usage checks run through your coding agent via the {{ tools }} MCP tools ([MCP tools reference](https://docs.ohmyho.st/mcp-tools)) or the CLI, while `app.ohmyho.st` displays projects, credit balances, budgets, and API tokens.

{{ sources railway resend }}

[Comparison with Vercel](/vs/vercel) · [Cost breakdown](/pricing/breakdown) · [Deploying from Codex](/for/codex) · [Railway vs. Render vs. Fly vs. ohmyhost for solo developers](/blog/railway-vs-render-vs-fly-vs-ohmyho-st-for-solo-developers-2026)

ohmyhost is an independent service and is neither affiliated with nor supported by Vercel, Supabase, or Resend. All trademarks belong to their respective owners.
