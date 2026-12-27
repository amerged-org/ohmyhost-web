# What Vercel, Supabase, and Resend Cost for Five Side Projects

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · Published September 20, 2026 · Updated December 27, 2026

Running Vercel Pro, Supabase Pro, and Resend Pro together lists at {{ usd scenario.threeSubscriptions }}/month for one project and {{ usd scenario.fiveProjects }}/month for five projects under the instance sizes priced here. Your actual total depends on which tiers your apps require and how much compute each project consumes—hand that inventory to your agent before comparing subscriptions against usage-based hosting.

{{ figure bills.vercel }}

While our [ohmyhost introduction](/blog/introducing-ohmyho-st) walks through agent-driven deployments, this post focuses purely on the math. Start with what you already pay each vendor, then compare identical workloads line by line—you do not need to move a single project to run the numbers.

## Break down the single-project baseline

Our baseline assumes one solo developer on the Pro tier of each provider, though not every side project needs Pro plans. Gather your current plan names and usage metrics and let your agent organize them without guessing missing numbers. For architectural differences between frontend hosting and backend services in this stack, see [Supabase vs. Vercel: do you need both?](/blog/supabase-vs-vercel-do-you-need-both).

- **Vercel Pro:** {{ usd vendor.vercel.pro }}/month for one deploying developer, refunded as {{ usd vendor.vercel.pro }} of monthly usage credit with free viewer seats. Extra deploying seats add {{ usd vendor.vercel.developerSeat }} {{ text vendor.vercel.developerSeat.unit }}, and function calls past included credit bill at {{ usd vendor.vercel.functionInvocations }} per million.
- **Supabase Pro:** Starts at {{ usd vendor.supabase.pro }}/month, covering {{ text vendor.supabase.pro.includes }}, with extra disk billed at {{ usd vendor.supabase.diskGb }} {{ text vendor.supabase.diskGb.unit }}.
- **Resend Pro:** {{ usd vendor.resend.pro }}/month for {{ text vendor.resend.pro.includes }}, plus {{ usd vendor.resend.overageThousand }} {{ text vendor.resend.overageThousand.unit }} beyond that quota.

Before overages, those three subscriptions sum to {{ usd scenario.threeSubscriptions }}/month. Weigh what those tiers bundle before treating the full sum as pure waste: Supabase Pro covers app user authentication MAUs (whereas on ohmyhost you run Better Auth or your own WorkOS AuthKit separately from platform login), and Vercel Pro adds team deployment previews.

```text
Audit the plan names, invoices, and usage exports I provide. Separate fixed
base subscriptions, developer seats, per-project compute fees, and usage
overages. Map each service to concrete app features, flag missing bills, and
keep unknown metrics explicit instead of inventing estimates.
```

{{ checked vercel }}
{{ checked supabase }}
{{ checked resend }}

## See what happens at five side projects

Now expand from one app to five: one active app with real signups plus four low-traffic experiments or dormant utilities you leave online. Under this stack's pricing rules, adding projects increases Supabase compute without adding Vercel seats or another Resend plan.

Vercel Pro remains {{ usd vendor.vercel.pro }}/month because a solo developer holds one seat ({{ usd vendor.vercel.developerSeat }} {{ text vendor.vercel.developerSeat.unit }} applies only to additional deploying teammates). Resend Pro stays {{ usd vendor.resend.pro }}/month because its email quota pools across verified sender domains.

Supabase changes the math because compute is provisioned per project. Supabase Pro includes compute credit for one Micro project; each additional active project adds {{ usd vendor.supabase.microProject }} {{ text vendor.supabase.microProject.unit }}, putting five active Supabase projects alone at {{ usd scenario.supabaseFiveProjects }}/month (or {{ usd vendor.supabase.smallProject }} {{ text vendor.supabase.smallProject.unit }} per Small instance).

Across all three vendors for five active projects:

- Vercel Pro (1 seat): {{ usd vendor.vercel.pro }}
- Supabase Pro (first project): {{ usd vendor.supabase.pro }}
- Four additional Supabase Micro projects: {{ usd vendor.supabase.microProject }} each
- Resend Pro (shared quota): {{ usd vendor.resend.pro }}
- **Combined monthly base:** {{ usd scenario.fiveProjects }}

Of course, not every portfolio needs three Pro tiers. Vercel Hobby costs {{ usd vendor.vercel.hobby }} for {{ text vendor.vercel.hobby.includes }}, and Resend Free costs {{ usd vendor.resend.free }} for {{ text vendor.resend.free.includes }}. If non-commercial limits and email caps fit all five projects, the total drops to {{ usd scenario.fiveProjectsFreeTiers }}/month—meaning every dollar goes to Supabase per-project compute.

{{ checked vercel }}
{{ checked supabase }}
{{ checked resend }}

## Price the exact same five projects on ohmyhost

ohmyhost charges zero base fee per project; every project draws from one shared organization credit balance. Free includes {{ number plan.freeCredits }} credits per UTC month, and Paid costs {{ usd plan.paidUsd }}/month for {{ number plan.paidCredits }} monthly credits (which expire at period end). Both Free and Paid workspaces can buy top-ups that never expire. A top-up of {{ usd plan.topUpVolumeMinimumUsd }} or more before tax gives you {{ number plan.topUpVolumePerUsd }} credits per dollar on the full purchase. Smaller top-ups give you {{ number plan.topUpPerUsd }} per dollar.

On the [rate card](https://docs.ohmyho.st/pricing), requests bill {{ shortRate wfp.requests }}, {{ number 512 }} MiB Postgres bills {{ credits unit.activeDatabaseHour512 }} per awake hour (with disk and seven-day backups included in the profile), and transactional email bills {{ shortRate mail.sent }}. Database CPU, connection count, worker bandwidth, and SQL exports carry zero separate meter.

### What one quiet side project uses

Idle projects stop paying for database RAM automatically after five minutes of inactivity while keeping disk and seven-day backups intact. Only deployed scripts stay metered continuously at about {{ credits unit.deployedScriptMonth }} per script per month:

{{ table workload.quietProject }}

With a check.omh.st platform hostname, that quiet profile runs well inside Free. Custom hostnames require Paid (or the `Powered by ohmyho.st` banner on Free, which waives domain credits on both plans), otherwise billing about {{ credits unit.customHostnameMonth }} per linked hostname per month.

### What one active small app uses

Assume one of your five projects sees steady signups, eight awake database hours per month, and transactional emails:

{{ table workload.smallApp }}

Active database hours and per-recipient email dominate this bill, so have your agent verify which actions trigger emails and whether background jobs wake Postgres repeatedly. Transactional sending requires Paid and a verified sender domain (zero monthly base fee per sender domain).

### Combining four quiet projects and one active app

Putting four quiet projects alongside that active small app gives this itemized monthly portfolio:

{{ table workload.fiveSideProjects }}

That total—about {{ credits workload.fiveSideProjects }}—fits inside the {{ number plan.paidCredits }} credits included with the {{ usd plan.paidUsd }}/month Paid plan under these activity assumptions. Heavier database uptime, larger RAM tiers, or higher mail volume draw from optional top-ups. Hitting zero credits triggers a {{ value plan.graceDays }}-day grace period where paid services stay online while unfunded builds pause until topped up, with automatic top-ups off unless you enable them.

Compare {{ usd scenario.fiveProjects }}/month in fixed subscriptions against {{ usd plan.paidUsd }}/month here—noting that the lower number relies on four projects staying genuinely quiet and compatible with ohmyhost's runtime. Check [scenarios and assumptions](/blog/supabase-vs-vercel-do-you-need-both) before treating any example total as your own forecast.

### Run the numbers on your own repos

Gather your repo list and metrics, inspect whether the apps fit Astro, Next.js, Vite/React, or TanStack Start, and have your agent generate a per-project range:

```text
Estimate this portfolio on ohmyhost using the current rate card and my usage
data. Include builds, awake database hours, stored files, deployed scripts,
mail, and domains, plus any external services that remain separate. Show a
per-project quiet vs. busy monthly breakdown with explicit assumptions.
```

Compare line items rather than just bottom-line totals, and include migration effort for auth or custom backend logic even though engineering hours do not show up on a hosting invoice. Once you deploy a Dev test, monitor real burn via the [usage and budgets skill](/skills/ohmyhost-usage-and-budgets/SKILL.md) and [budgets documentation](https://docs.ohmyho.st/budgets).

{{ checked vercel }}
{{ checked supabase }}
{{ checked resend }}

## When one busy app flips the comparison

Low-traffic portfolios favor shared credit pools, whereas one continuously busy production app can tip back toward fixed subscriptions. Here is a high-traffic single app with a custom domain and sender domain:

{{ table workload.busyApp }}

At roughly {{ usdValue workload.busyApp }} in credit value (primarily top-ups), that workload exceeds {{ usd scenario.threeSubscriptions }}/month for Vercel Pro, Supabase Pro, and Resend Pro—assuming the app fits their base quotas:

- **Database compute:** {{ number 4096 }} MiB RAM with {{ number 8 }} GiB total disk for 200 awake hours costs {{ credits unit.twoHundredDatabaseHours4096 }}, whereas Supabase Pro covers one Micro instance inside {{ usd vendor.supabase.pro }}/month. Compare actual RAM and active hours rather than treating different instance sizes as identical.
- **Transactional mail:** Twenty thousand recipients runs about {{ credits unit.twentyThousandMailRecipients }}. Resend Pro covers {{ text vendor.resend.pro.includes }} for {{ usd vendor.resend.pro }}/month—see [ohmyhost vs. Resend](/vs/resend) for break-even math, where {{ text workload.fiftyThousandRecipients.name }} costs about {{ credits workload.fiftyThousandRecipients }}.
- **Functions and requests:** Vercel Pro bundles {{ usd vendor.vercel.pro }} of usage credit and bills {{ usd vendor.vercel.functionInvocations }}/million extra function invocations, while high-throughput Workers traffic stays small relative to heavy Postgres hours.
- **Team seats and app auth:** Vercel Pro includes free viewer seats and Supabase Pro bundles MAU auth; ohmyhost skips per-seat charges while leaving app auth to Better Auth or your own WorkOS AuthKit.
- **Previews and runtimes:** Vercel creates per-branch PR previews and supports wider framework presets; ohmyhost gives each project Dev and Prod hosts and runs Astro, Next.js, Vite/React, and TanStack Start without arbitrary Docker containers.

Remember you do not have to move all three layers at once—you can host frontends on ohmyhost while leaving heavy email or Supabase services where they make financial sense.

{{ checked vercel }}
{{ checked supabase }}
{{ checked resend }}

## Cap project spending with monthly budgets

Before deploying a test portfolio, check your current credit account and set explicit per-project monthly budgets in credits. Use **warn** (`continue`) mode on live client apps that must stay online when notified, and **stop** mode on experimental projects you want halted at a ceiling:

```sh
ohmyhost credits account --organization "$ORGANIZATION_ID" --json
```

```text
Show my current organization balance and configure a monthly project budget
for this test app. Ask me to pick the credit limit and warn vs. stop mode,
apply it, and read back the saved setting. Keep automatic recharge off unless
I opt in, and list any retained or delayed charges that can still accrue.
```

Compare your first month's measured breakdown against the estimate so you know exactly whether database awake time, deployed scripts, or email drove spend.

## FAQ

### Does ohmyhost charge a monthly base fee per project?

No. Every project draws from one shared organization balance ({{ number plan.freeCredits }} monthly credits on Free; {{ number plan.paidCredits }} monthly credits for {{ usd plan.paidUsd }} on Paid). Projects only consume credits for what they reserve and use: deployed scripts, storage, awake Postgres hours, requests, mail, and unbannered custom hostnames.

### What does one quiet side project cost per month?

About {{ credits workload.quietProject }}/month ({{ usdValue workload.quietProject }} in credit value), covering one awake 256 MiB database hour, two build minutes, light traffic, and one deployed script. Databases sleep automatically when idle; deployed scripts and stored files remain metered while active.

### Why does Supabase cost so much more across five projects?

Supabase Pro covers compute for your first Micro project, and each additional project provisions its own Micro instance at {{ usd vendor.supabase.microProject }} {{ text vendor.supabase.microProject.unit }}, reaching {{ usd scenario.supabaseFiveProjects }}/month for five active projects on Supabase alone—bringing the combined stack with Vercel Pro and Resend Pro to {{ usd scenario.fiveProjects }}/month.

### Can I cap what a single project spends?

Yes. Set a per-project monthly credit budget in either warn mode (alerts at the threshold while traffic continues) or stop mode (rejects new work past the threshold) via your agent or the usage dashboard. Note that delayed metering from in-flight usage can still settle after a stop threshold fires.

### Can I export my databases and leave anytime?

Yes. An organization owner can request one free, asynchronous password-encrypted ZIP containing a portable SQL dump per project within each rolling 24-hour window (downloadable for 24 hours via a signed link), even with zero credits. Follow the [database export skill](/skills/ohmyhost-export-database/SKILL.md) to restore onto Supabase or any Postgres server.

{{ sources vercel supabase resend }}

[Cost breakdown](/pricing/breakdown) · [Compare Vercel](/vs/vercel) · [Compare Supabase](/vs/supabase)
