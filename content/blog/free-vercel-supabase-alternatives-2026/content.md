# Vercel Hobby and Supabase Free Limits: A Reference to Documented Free Plans

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · Published September 28, 2026 · Updated December 7, 2026

Vercel Hobby prohibits commercial use, and Supabase Free pauses inactive projects after seven days. Because most small apps need both hosting and Postgres, this reference documents how Appwrite, Cloudflare, Fly.io, InsForge, Neon, Netlify, Railway, Render, and ohmyho.st define their free quotas, commercial rules, pausing behavior, and hard limits.

<figure class="fig"><img src="/images/free-alternatives-two-accounts.png" alt="Free alternative to Vercel and Supabase: Vercel Hobby plus Supabase Free means two accounts and two sets of limits; a free plan for the app and database means one account" width="1200" height="675" fetchpriority="high" decoding="async"><figcaption>The typical free stack consists of two products. Each option below answers the same question: how much of this pair does a free plan cover?</figcaption></figure>

First-party note: we operate ohmyho.st, so treat this as technical reference notes compiled from public provider pages rather than an independent ranking. Information regarding Supabase and Vercel was rechecked on October 27, 2026; the other providers are dated according to their own sources (September 28 or October 22, 2026). Each section links to its source. Have your agent verify current terms before you create an account.

## Supabase Free vs. Vercel Hobby: The Short Answer

Read on October 27, 2026, on each provider's own website. Use this as an initial filter, and then check the source for the exact wording.

| Question | Supabase Free | Vercel Hobby |
| --- | --- | --- |
| How many projects? | {{ text vendor.supabaseFree.projects.includes }} | {{ text vendor.vercelHobby.projects.includes }} |
| Which database will you get? | {{ text vendor.supabaseFree.database.includes }} | {{ text vendor.vercelHobby.database.includes }} |
| Does it pause or stop? | {{ text vendor.supabaseFree.pausing.includes }} | {{ text vendor.vercelHobby.atLimit.includes }} |
| Can you use it for commercial purposes? | There is no rule against this on the pricing and suspension pages. We have not read the full terms and conditions. | {{ text vendor.vercelHobby.commercial.includes }} |
| Source | [Supabase Pricing](https://supabase.com/pricing), [Pausing a Project](https://supabase.com/docs/guides/platform/free-project-pausing) | [Vercel Hobby Plan](https://vercel.com/docs/plans/hobby), [Fair Use Guidelines](https://vercel.com/docs/limits/fair-use-guidelines) |

Supabase Free is a backend, not an app hosting service, and Vercel Hobby is an app hosting service without its own database. Together, this means two accounts, each with its own limits. The following sections explain each rule and document the other free tiers alphabetically, with our own platform listed last.

{{ checked supabaseFree }}

{{ checked vercelHobby }}

If you are still deciding which part of this stack to use for what, [Supabase vs. Vercel: Do You Need Both?](/blog/supabase-vs-vercel-do-you-need-both) explains the distinction between app hosting and backend services and when combining them makes sense.

## Get started with your app

Open the repository with your agent and explain who the app is for. A personal experiment, a client project, and an app with paying users may require different plans, even if their traffic is similar. Check these points before comparing the quotas:

1. **The app itself.** Does it require server-side code, or just static files? Decide whether it is acceptable to wait for a sleeping service to wake up.
2. **A Postgres database that retains its data.** Being paused due to inactivity is a nuisance; a database that expires and gets deleted is a migration you did not plan for.
3. **Permission for commercial use.** A side project that starts generating revenue should not violate the plan's rules on the day it does so.
4. **What happens at the limit.** Decide whether you can accept a paused app, and check whether the selected setup could incur charges.
5. **Your own domain.** Decide whether a provider address is sufficient or whether your domain needs to be up and running from the start.

To create this inventory, start with this prompt:

```text
Inspect this app and list the hosting, database, login, files and mail it needs. Ask me whether it is personal or commercial and whether it needs a custom domain. Separate required services from optional ones before comparing free plans.
```

Your agent should specify the actual database engine and external services it finds. "Uses a database" is not enough to compare Postgres with SQLite. Keep this list handy while you read the table.

## Compare the documented limits

The baseline pair appears first, followed by third-party providers in alphabetical order, with ohmyho.st (our platform) listed last.

| Free Plan | App Hosting | Postgres | Business Use | At the Limit | Own Domain |
| --- | --- | --- | --- | --- | --- |
| Vercel Hobby | Yes | From a Marketplace Partner | Not allowed | Wait for the next 30 days | Yes |
| Supabase Free | No, just the backend | Yes, pauses after a quiet week | No restrictions found | Limited, not calculated | No |
| Appwrite Free | Yes, with Sites | No, Free uses TablesDB; PostgreSQL is a separate database | Not reviewed | Project hits a limit and pauses after a quiet week | Not reviewed |
| Cloudflare Workers Free | Yes | No, D1 is SQLite | The plan page says: not business-critical | Requests fail with an error | Yes, with the domain on Cloudflare |
| Fly.io | Trial phase only | Not free | Not applicable | Apps stop until billing is set up | Not applicable |
| InsForge Free | Yes, it runs on Vercel | Yes, the project is paused after 1 week of inactivity | Not reviewed | Not reviewed | Not reviewed |
| Neon Free | No | Yes, it scales to zero | No restrictions found | Compute operations are suspended, but data is preserved | Not applicable |
| Netlify Free | Yes | Yes, Netlify Database | Not reviewed | Projects pause until the next billing cycle | Yes, with SSL |
| Railway Free | Yes, for $1 a month | Yes, on a 0.5-GB volume | Pro is recommended for commercial apps | Services stop | No, after the trial period |
| Render Hobby | Yes, sleeps after 15 minutes of inactivity | Yes, expires and is deleted after 30 days | Documentation states: Not for production | Services disabled | Yes |
| ohmyho.st Free (our platform) | Yes, edge runtime stays awake | Yes, becomes inactive and wakes on next query | No restrictions found | Stops after a grace period | With the "Powered by" flag |

Each row links to sources at the bottom. "No restrictions found" means we did not find rules against business use on the pages we reviewed; it is not written legal clearance from the provider. "Not reviewed" means we did not read the provider's full terms and conditions or limits page for that column, so have your agent check it. Keep in mind that a free quota and a recommendation for production use are not the same thing. Your agent should show you the applicable terms and conditions so you can decide whether a plan fits your app.

<figure class="fig"><img src="/images/free-alternatives-catches.png" alt="Four Pitfalls of Free Plans: Render web services go dormant after 15 minutes of inactivity, Supabase Free projects are paused after a quiet week, free Render Postgres is deleted after 30 days, Vercel Hobby prohibits commercial use" width="1200" height="675" loading="lazy" decoding="async"><figcaption>The four pitfalls that matter most for a small, real-world app. Read in each provider's documentation on September 28, 2026.</figcaption></figure>

## Vercel Hobby Limits and Commercial Use

For a personal frontend, Vercel offers the Hobby plan {{ text vendor.vercel.hobby.includes }}. Before comparing traffic quotas, check the usage restrictions in the Fair Use Policy: "Hobby plans are limited to strictly non-commercial, personal use. Any commercial use of the platform requires a Pro or Enterprise plan" ([Vercel Fair Use Policy](https://vercel.com/docs/limits/fair-use-guidelines), accessed October 27, 2026).

Vercel does not have its own database: Vercel states it lets you "connect to external Postgres databases via the Marketplace," so the database comes from a provider like Neon or Supabase on its own plan ([Postgres on Vercel](https://vercel.com/docs/postgres), accessed October 27, 2026). When you reach the limit, Vercel stops the service instead of charging you: "If you exceed the usage limits of the Hobby Plan, you'll have to wait 30 days before you can use the feature again" ([Vercel Hobby Plan](https://vercel.com/docs/plans/hobby), accessed October 27, 2026).

{{ checked vercel }}

## Supabase Free Plan: Limits and Pausing

If your app already uses Supabase login, files, or real-time features, be sure to include these when comparing databases. The Free Plan offers Postgres plus Auth, Storage, and Realtime: {{ text vendor.supabase.free.includes }}. Supabase clearly states the pausing policy: it "pauses Free Plan projects that show little activity over a 7-day period," and a paused project can be restored "up to 1 year" later ([Supabase: Pausing Free Projects](https://supabase.com/docs/guides/platform/free-project-pausing), accessed October 27, 2026).

Keep your own app host in the plan. Supabase Free provides the backend, while Edge Functions execute server-side code, but "Delivering HTML content is only supported with your own domains (otherwise, GET requests that return text/html are rewritten to text/plain)" ([Supabase Function Limits](https://supabase.com/docs/guides/functions/limits), accessed October 27, 2026), and custom domains are a paid add-on that the pricing page does not list as part of the Free Plan. Your agent should also factor in the cost of frontend hosting, and you should decide who will restore a paused project if you leave the app unused for a while.

{{ checked supabase }}

## Appwrite Free: Checking the Pause Status

Appwrite hosts frontends with Sites and provides login, storage, and functions. Its pricing page lists {{ text vendor.appwrite.free.includes }}. The changelog is clear regarding pausing: a free project with no development activity for 7 consecutive days will be paused, and one that remains paused for 90 days will be deleted after email warnings ([Pausing Policy](https://appwrite.io/changelog/entry/2026-02-20-1), [Deletion Notice](https://appwrite.io/changelog/entry/2026-06-29), accessed October 22, 2026). Free projects use TablesDB; native PostgreSQL is a separate database plan starting at {{ usd vendor.appwrite.dedicatedDatabase.usd }} per month. The [All-in-One Comparison](/blog/all-in-one-vercel-supabase-alternatives) covers sites, login, and storage in more detail.

{{ checked appwrite }}

## Cloudflare: Check the Database

Cloudflare Workers Free offers {{ text vendor.cloudflare.free.includes }}. D1, Cloudflare's database, adds {{ text vendor.cloudflareD1.free.includes }}.

Ask your agent if the app can use SQLite before you choose D1. D1 is "Cloudflare's managed, serverless database with the SQL semantics of SQLite" ([Cloudflare D1](https://developers.cloudflare.com/d1/), accessed September 28, 2026), so an app written for Postgres would require modifications or an external Postgres instance behind Hyperdrive. Cloudflare's Plans page describes its Free Plan as "for personal or hobby projects that aren't business-critical" ([Cloudflare Plans](https://www.cloudflare.com/plans/), accessed September 28, 2026). Regarding the daily limit: "Cloudflare returns Error 1027" ([Workers Limits](https://developers.cloudflare.com/workers/platform/limits/), accessed September 28, 2026), and a custom Worker domain requires "an active Cloudflare zone," which means the domain's DNS is hosted by Cloudflare ([Workers Custom Domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/), accessed September 28, 2026).

{{ checked cloudflare }}

{{ checked cloudflareD1 }}

## Fly.io: Budget After the Trial Period

Fly.io lists usage-based pricing, such as {{ usd vendor.fly.sharedCpu1x }} per month for a shared-cpu-1x machine, while new organizations receive a trial period: "2 hours of machine runtime or 7 days of access, whichever comes first." After that, apps "stop," and you cannot deploy "until billing is set up" ([Fly.io Trial Period](https://docs.fly.io/about/free-trial/), accessed September 28, 2026). Use the trial period to test a deployment, and then make your own decision about ongoing use. Your agent should not count the trial period toward your recurring quota.

For workloads that require a paid plan, the [comparison of Railway, Render, Fly.io, and ohmyho.st](/blog/railway-vs-render-vs-fly-vs-ohmyho-st-for-solo-developers-2026) outlines their billing models and calculates the same assumptions for small apps.

{{ checked fly }}

## InsForge Free: Checking for Pauses and Hosts

InsForge's free plan lists {{ text vendor.insforge.free.includes }}. Frontend hosting is handled by Vercel: the CLI uploads your source code, and InsForge creates a Vercel production deployment ([InsForge Sites](https://docs.insforge.dev/core-concepts/deployments/overview), accessed October 22, 2026). Having an account therefore does not eliminate the dependency on Vercel. Have your agent review InsForge's terms and conditions and how the service behaves under load before relying on the free plan.

{{ checked insforge }}

## Neon: Keep an App Host

Check out Neon if you need PostgreSQL itself, and compare the other Supabase services separately if your app uses them. Neon Free offers {{ text vendor.neon.free.includes }} without a credit card. The free plan has clear limits and pauses compute at each one: "If you use up your CU hours or public network transfer, your compute will be suspended until the next billing cycle," write operations that increase storage will fail at the storage limit, and "None of these limits will delete your data" ([Neon Plans](https://neon.com/docs/introduction/plans), accessed September 28, 2026).

This database plan still needs an app host from elsewhere. Have your agent specify both parts of the planned setup so that the deployment plan is complete. Vercel has migrated its legacy Postgres databases to Neon, while ohmyho.st runs its managed Postgres database on [PGCF](https://github.com/amerged-org/cloudflare-postgres), an open-source PostgreSQL platform.

{{ checked neon }}

## Netlify Free: A Credit Pool

Netlify's Free plan includes {{ text vendor.netlify.free.includes }}. Netlify Database is a managed Postgres database, and Netlify Identity covers login on every credit-based plan. Deployments, compute, bandwidth, and requests share the same credits, and Netlify's own comparison guide specifies the limit: "If you reach this limit, projects will be paused until the next billing cycle" ([Personal vs. Free](https://www.netlify.com/pricing/personal-vs-free), accessed October 22, 2026). Custom domains with SSL are included in the Free plan without a badge requirement, whereas ohmyho.st requires the "Powered by" flag for custom domains on its Free plan. See the [All-in-One Comparison](/blog/all-in-one-vercel-supabase-alternatives) for what else is covered.

{{ checked netlify }}

## Railway: Separate the Trial and the Plan

Railway's Free Plan is {{ text vendor.railway.free.includes }}. After the trial period, "the free trial reverts to the Free Plan, which offers $1 in free credit per month" ([Railway Trial Period](https://docs.railway.com/pricing/free-trial), accessed September 28, 2026).

Have your agent estimate the cost of the service after the trial period ends. That credit balance is a small budget: according to the list, RAM alone costs {{ usdPerMonth vendor.railway.memoryGbSecond }} per GB for a full month, so a service that runs 24/7 will not fit within that budget, whereas one that stays dormant most of the time will. The pricing table lists custom domains as "1 trial period, then 0," and the trial page warns that "Railway deletes stateful volumes created by trial accounts 30 days after their credits expire." Regarding commercial use: "If you're running a commercial application, we strongly recommend upgrading to the Pro plan" ([Railway Pricing FAQ](https://docs.railway.com/pricing/faqs), accessed September 28, 2026).

{{ checked railway }}

## Render: Plan Around Database Expiry

Render separates the workspace plan from the resources you run. The Hobby workspace is free (excluding compute costs) and includes {{ text vendor.render.hobby.includes }}. Its free instance types are {{ text vendor.render.freeWebService.includes }} and {{ text vendor.render.freePostgres.includes }}.

Render's own Free plan is clear about its limits: it "shuts down a free web service that receives no incoming traffic for 15 minutes," provides "750 free instance hours per workspace and calendar month," and "free Render Postgres databases expire 30 days after creation," followed by a 14-day grace period, after which Render deletes the database and its data. The same page states: "Do not use them for production applications" ([Render Free Instances](https://render.com/docs/free), accessed September 28, 2026). These limits may be suitable for a temporary demo. Ask your agent to record the demo's end date and check when the database expires. If the data needs to be preserved, choose a permanent database plan or schedule an export before the deadline.

{{ checked render }}

## Where ohmyho.st Free fits (and its limits)

Free starts each UTC month with {{ number plan.freeCredits }} credits and no card. The app runs on an edge runtime that stays awake. Its managed database uses {{ number 256 }} MiB of RAM with a total of {{ number 500 }} MiB of storage and includes seven days of backups; it goes to sleep after five minutes of inactivity and wakes up with all data intact upon the next query. Each project receives a Dev and a Prod address. Your agent manages the platform via CLI or MCP, and you test the app at the returned address.

The quota is shared across all metered services, so ask your agent which ones your app will use. The example below is a low-traffic app with a small database that is deployed twice a month. Use it as a starting point for your own estimate:

{{ table workload.freePlanApp }}

Keep in mind the real limits: database compute is the biggest expense here. An app that keeps its database constantly busy will exceed the Free Plan's quota — the small app featured on our pricing pages uses about {{ credits workload.smallApp }} per month, which requires {{ usd plan.paidUsd }} for {{ number plan.paidCredits }} credits on the Paid Plan. RAM, storage, and seven-day backups for a dormant database cost nothing extra, while an otherwise unused project with its script deployed uses about {{ credits workload.idleDatabase }} per month. A custom domain works on the Free Plan only as long as the project displays the small "Powered by ohmyho.st" label, and transactional email requires the Paid plan. When your balance reaches zero, a grace period of {{ number plan.graceDays }} days begins; after that, unfunded services suspend. Both Free and Paid workspaces can purchase non-expiring top-ups (without unlocking Paid-only features).

## Choose what you want to try

Select the options that match the app you actually have. Then provide your agent with an estimate of usage: expected visitors, database activity, stored files, and emails. If you do not know, ask it to show you a "light" scenario and a "heavy" scenario with detailed assumptions.

Once you have finished the inventory and estimate, have your agent review the shortlist:

```text
Compare the shortlisted free plans against this app and my usage estimate. Check current official terms for commercial use, inactivity, data expiry, custom domains and charges at the limit. Show which services remain external and explain what would stop working if an allowance runs out.
```

Choose a reasonable set of limits. A generous request quota will not help if the app requires an unsupported database, and a working demo does not prove that your data will still be available next month.

- **A personal project that is already running on Vercel.** Keep it on the Hobby plan and add Neon or Supabase for the data. Switch plans the day it becomes a business, because the Hobby plan prohibits commercial use.
- **An app that also requires hosted login on a free account.** Netlify with Identity or Appwrite provides this; accept Netlify's credit pool or Appwrite's pause during a quiet week. ohmyho.st leaves application login to Better Auth or WorkOS AuthKit.
- **An edge app that works with SQLite.** Compare Cloudflare Workers and D1, and keep in mind the Cloudflare DNS requirement for a Worker custom domain.
- **Just one database.** Neon, if you want a simple Postgres that never pauses for a manual restore; Supabase, if you want its authentication and storage features and can live with the weekly pause.
- **A throwaway demo.** Render's free web service and free Postgres, knowing that the database will be gone after 30 days plus a grace period.
- **A commercial small app that needs Postgres on one balance (our platform).** ohmyho.st hosts the app and managed Postgres within the shared monthly credit quota and lets your coding agent deploy it; keep the Powered by flag enabled if you use a custom domain on the Free plan.

<figure class="fig"><img src="/images/free-alternatives-pick.png" alt="Choose a free plan based on your needs: personal project, Vercel Hobby with Neon; only a database, Neon or Supabase; edge app with SQLite, Cloudflare; app plus Postgres in one account, ohmyho.st" width="1200" height="675" loading="lazy" decoding="async"><figcaption>Choose based on what the project needs, not on a score.</figcaption></figure>

## Check the test deployment

Once you have chosen a plan, have your agent set up the app. It should explain which services it is configuring and which account-related steps you need to complete yourself. You do not need to copy a series of terminal commands to prove that the app works; open the test address and verify its actual features.

To prepare for the test deployment, use:

```text
Prepare this app on the free plan I selected. Confirm the connected database and use test data. Give me the test URL and a short checklist for login, saving records, file access and page reloads where those features exist. Explain the plan limits I need to remember after the test.
```

Test the app as a visitor would. Log in, save a record, reload the page, and check whether the record remains. If the plan pauses on inactivity, test the cold-start or restore experience. Before relying on a free tier, decide where your data will migrate if limits tighten. Keep the source code and an export path accessible so you can move as the project grows.

## FAQ

### Can I use Vercel's free plan for a commercial project?

No. Vercel's fair use guidelines limit the Hobby plan to non-commercial, personal use and require the Pro or Enterprise plan for any commercial use. A free option that allows commercial use must come from another platform.

### Does Supabase put free projects on hold?

Yes. Supabase pauses free projects that show little activity over a 7-day period. A paused project can be restored within one year, but until someone restores it, the app that depends on it will be unavailable.

### Does Render delete free Postgres databases?

Yes. Free Render Postgres databases expire 30 days after creation, and after a 14-day grace period, Render deletes the database along with its data. Upgrade or export your data before that date.

### Does Fly.io still offer a free plan?

Not for new organizations. Fly.io offers a trial period of 2 hours of machine runtime or 7 days, whichever comes first, and apps stop running once the trial ends until billing is set up.

### Which free plans include hosting, Postgres, and login access?

Netlify's Free plan includes hosting, Netlify Database, and Identity Login with no documented limit on active users. Appwrite offers Sites and login, though its free database is TablesDB instead of PostgreSQL. InsForge combines a Postgres backend and login with frontend hosting that runs on Vercel. ohmyho.st Free includes hosting and Postgres, while application login comes from your own auth integration. The [all-in-one comparison](/blog/all-in-one-vercel-supabase-alternatives) shows what each platform covers.

### Which free plans don't require a credit card?

The pricing pages for Railway and Neon both state that a credit card is not required, and ohmyho.st Free does not require one either. Fly.io requires payment setup after the trial period.

{{ sources supabaseFree vercelHobby vercel supabase cloudflare cloudflareD1 render railway neon fly appwrite netlify insforge }}

[ohmyho.st vs. Vercel](/vs/vercel) · [ohmyho.st vs. Supabase](/vs/supabase) · [Railway vs. Render vs. Fly.io](/blog/railway-vs-render-vs-fly-vs-ohmyho-st-for-solo-developers-2026) · [Pricing](/pricing)
