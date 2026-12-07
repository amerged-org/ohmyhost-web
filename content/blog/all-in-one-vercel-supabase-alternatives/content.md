# Combining App Hosting and Postgres on One Platform: Architecture Notes

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · Published October 10, 2026 · Updated December 7, 2026

Several platforms combine app hosting and a backend into a single account: Appwrite, Firebase, InsForge, Netlify, Nhost, and ohmyhost. These notes outline what each platform provides, what their free plans allow, and the trade-offs involved. There is no ranking, because the right setup depends on the auth system, storage, and database your repository already uses.

First-party note: I build ohmyhost, so treat this as technical documentation from one vendor rather than an independent buyer's guide. External platforms are listed alphabetically and our platform appears last alongside its own gaps. Figures for Appwrite, InsForge, and Netlify come from their pricing pages on October 22, 2026; Firebase and Nhost are summarized from documentation without free-quota tables. Have your agent check current pages before switching.

## What Each Free Plan Covers

**Included** means the free plan provides it natively. **Integration** means it works with a service you connect and operate yourself. **Paid only** means a paid plan is required. **Not provided** means the platform does not have a managed feature for this.

| Platform | App Hosting | Postgres | Registration | File Storage | Drawbacks of the free plan |
| --- | --- | --- | --- | --- | --- |
| Appwrite | Included (Sites) | Dedicated databases only; Free uses TablesDB | Included | Included | Projects are paused after a quiet week; the only exception is the paid plan |
| InsForge | Included, hosted on Vercel | Included | Included | Included | Projects are paused after 1 week of inactivity |
| Netlify | Included | Included (Netlify Database) | Included (Identity) | Included (blob storage) | Projects are paused when the 300 credits are used up |
| ohmyhost (our platform) | Included | Included | Integration (Better Auth or WorkOS AuthKit) | Included, uses credits | Email is only available on the paid plan; real-time is not provided |

Firebase and Nhost are omitted from this table because we did not compare their free quotas side by side; their sections below describe what each one offers and what it costs to get started. Already using Vercel and Supabase? Keep them on your shortlist. They come from separate providers, which puts them outside a table of single-account platforms, and that alone is not a problem that needs solving. Switching platforms only makes sense if it improves something important without breaking what already works.

## Check what you're already using

Vercel builds and deploys the app. Supabase hosts your PostgreSQL data and provides services such as Auth, Storage, Realtime, and Edge Functions. Your app might use all of these or just the database. Have your agent review the code before comparing alternative solutions; a list of subscriptions does not show which features would require migration work. [Vercel Functions](https://vercel.com/docs/functions) and [Supabase's database overview](https://supabase.com/docs/guides/database/overview) describe the separate responsibilities.

Also check your test setup. Vercel creates preview deployments, and [Supabase Branching](https://supabase.com/docs/guides/deployment/branching) can provision isolated backend instances with their own credentials. The Vercel integration links matching previews and backend branches. Keep in mind that a preview URL does not create its own database automatically. Have your agent show you which backend a preview is using before you test a change that writes or deletes records. [Vercel environments](https://vercel.com/docs/deployments/environments) and [Supabase's branching integration](https://supabase.com/docs/guides/deployment/branching/integrations) explain this mapping.

Consolidating billing does not always require replacing this stack. Supabase's [Vercel Marketplace Integration](https://supabase.com/docs/guides/integrations/vercel-marketplace) offers unified billing, resource management through Vercel, and automatic synchronization of environment variables. Supabase currently documents this integration as a public alpha, while the backend continues to be provided by Supabase. If your only issue is managing invoices, have your agent check whether this option applies to your account before planning a migration.

There is no rule that says every small app needs both paid plans. Your hosting plan, your database plan, and your workload are separate decisions. Vercel's Hobby plan is limited to personal, non-commercial use; Supabase's Free plan has its own project and inactivity limits. See [Vercel Hobby](https://vercel.com/docs/plans/hobby) and [Supabase Pricing](https://supabase.com/pricing). For a detailed reference of free-tier limits, read [Vercel Hobby and Supabase Free limits](/blog/free-vercel-supabase-alternatives-2026); for a direct breakdown of their split responsibilities, read [Supabase vs. Vercel](/blog/supabase-vs-vercel-do-you-need-both).

## Ask for an app inventory

You do not have to find every dependency yourself. Open the repository with your agent and ask for an inventory in plain language. It should connect technical details to things users actually do: logging in, uploading a file, receiving an email, or seeing a live update. This gives you something concrete to compare against the platform notes below.

Ask your agent to perform this inventory using this prompt:

```text
Inspect this app without changing it. List its framework, server routes, database, login, files, realtime features and background jobs. For each, explain what the user would notice if it stopped working and whether it depends on a provider-specific service.
```

Read the results and add any missing features. Your agent can inspect code, while you know the workflows your customers rely on. Mark these as required before evaluating any platform.

## Appwrite: Services and Previews

Check out Appwrite if you want frontend hosting and ready-to-use backend services in one console. [Appwrite Sites](https://appwrite.io/products/sites) hosts static pages, single-page applications, and supported server-side rendered frameworks. Deployments can be made from Git, via the CLI, or by manual upload. Their [preview deployments](https://appwrite.io/docs/products/sites/previews) provide developers with branch and pull request URLs. Previews are private and require an Appwrite account within the site's organization; their URLs do not isolate the backend on their own.

On the backend, Appwrite provides [authentication](https://appwrite.io/docs/products/auth), [file storage](https://appwrite.io/docs/products/storage), and [Functions](https://appwrite.io/docs/products/functions). Functions can respond to HTTP requests or events and execute scheduled tasks. If your app needs these features, ask your agent how much of your existing code can remain and which calls would need Appwrite's SDKs and permissions.

Ask your agent to describe the database connection in detail. Appwrite's managed [native PostgreSQL](https://appwrite.io/docs/products/databases/postgresql) supports standard database drivers and ORMs. Direct SQL access bypasses the Appwrite SDK and its authorization layer, so using a native database involves a different architecture than using Appwrite's database APIs. A connection via SQL does not automatically apply Appwrite's user permissions, so your agent must verify that the server prevents users from reading or modifying other users' data.

Appwrite is a good fit if you want an integrated console, SDKs, and frontend previews. The self-hosting option also provides an additional deployment path. Before making your choice, consider which components you might need to migrate later. A standard Postgres connection is easier to replace than application code tied to a provider's authentication, storage, and permissions. The [self-hosting documentation](https://appwrite.io/docs/advanced/self-hosting) describes the operational alternative.

Appwrite also documents [the ability to pause PostgreSQL computing power while retaining storage](https://appwrite.io/docs/products/databases/postgresql/maintenance), which matters for inactive projects on a paid plan.

The free plan has its own rules. Appwrite's pricing page lists {{ text vendor.appwrite.free.includes }}. The [changelog](https://appwrite.io/changelog/entry/2026-02-20-1) from February 2026 explains the pause: a free project with no development activity for 7 consecutive days will be paused; its data is preserved, end users cannot access it, and background tasks such as Cron and scheduled functions stop until resumed in the console. A later [announcement](https://appwrite.io/changelog/entry/2026-06-29) states that a free project paused for 90 days will be deleted along with its resources after email warnings. Paid projects are never paused due to inactivity, and Appwrite's pricing page lists "No project pausing" as a feature of the paid plan. Retrieved October 22, 2026.

The database is the other catch. Free plans use TablesDB. Native PostgreSQL is available as a dedicated database, starting at {{ usd vendor.appwrite.dedicatedDatabase.usd }} per month per database: {{ text vendor.appwrite.dedicatedDatabase.includes }}. If standard SQL drivers are important to you, factor in the cost of the dedicated database, not just the free tier.

{{ checked appwrite }}

## Firebase: Choosing a Database

When using Firebase, first ask your agent which products it recommends, because similar product names can hide very different setups. [App Hosting](https://firebase.google.com/docs/app-hosting) builds applications, runs their dynamic code on Cloud Run, and delivers them via Cloud CDN. Next.js and Angular have preconfigured support maintained by Google; other frameworks depend on their adapter and support status. Check the [Framework Guide](https://firebase.google.com/docs/app-hosting/frameworks-tooling) before choosing a deployment path.

For data, [Firestore](https://firebase.google.com/docs/firestore) is a document database with real-time listeners and offline synchronization, suited for applications built around that model. Firebase also offers [SQL Connect](https://firebase.google.com/docs/sql-connect), formerly known as Data Connect, which is powered by Cloud SQL for PostgreSQL. It provides schemas, authenticated endpoints, and typed client SDKs. The [announcement of SQL Connect](https://firebase.blog/posts/2026/03/fdc-native-sql) confirms the name change and support for native SQL operations.

Firebase Authentication, Cloud Storage, and Cloud Functions round out the backend. Integrating them is useful if your app already relies on Firebase client SDKs, and these services come with their own authorization and configuration models. The relevant entry points are [Authentication](https://firebase.google.com/docs/auth), [Storage](https://firebase.google.com/docs/storage), and [Functions](https://firebase.google.com/docs/functions).

Check what you are signing up for before activating services. App Hosting requires the Blaze plan with pay-as-you-go billing, even if usage stays within free quotas. SQL Connect incurs costs for the API service and a separate underlying Cloud SQL instance. The App Hosting staging guide recommends separate Firebase projects, while classic [Firebase Hosting has its own workflow for preview channels](https://firebase.google.com/docs/hosting/test-preview-deploy). Have your agent follow the documentation for the specific product selected, as a preview feature in Hosting does not automatically apply to App Hosting. See [App Hosting Costs](https://firebase.google.com/docs/app-hosting/costs), [SQL Connect Pricing](https://firebase.google.com/docs/sql-connect/pricing), and [App Hosting Environments](https://firebase.google.com/docs/app-hosting/multiple-environments).

Firebase is worthwhile if its client-side services are central to your app. Ask your agent to explain this benefit using a feature you need as an example. A Firestore application can export its data, but replacing its query model, real-time behavior, and security rules is a technical project in its own right. PostgreSQL makes the database layer more conventional, while SQL Connect adds its own API layer on top. [Firestore Export and Import](https://firebase.google.com/docs/firestore/manage-data/export-import) documents the data flow.

## InsForge: Backend First, Frontend on Vercel

InsForge is a backend platform. Its [pricing page](https://insforge.dev/pricing) states that each project runs on its own dedicated server, which hosts the project's API servers and its Postgres database. Authentication, file storage, and edge functions are included with the project.

Frontend hosting is provided by [InsForge Sites](https://docs.insforge.dev/core-concepts/deployments/overview). The CLI uploads your frontend source code via InsForge, which generates a Vercel production deployment; static assets are served by Vercel's global CDN, and server-side code runs in the Vercel project's default region unless you change it. InsForge therefore provides one workflow and one invoice, though the underlying frontend runtime remains Vercel.

The free plan lists {{ text vendor.insforge.free.includes }}. The pricing page states, "Free projects are paused after 1 week of inactivity." Paid plans bill for the computing power of each project's backend server separately. Retrieved October 22, 2026.

{{ checked insforge }}

## Netlify: A Credit Pool for Deployments, Compute, and Traffic

Check out Netlify if you want frontend hosting with Postgres, authentication, and file storage all under one account. [Netlify Database](https://www.netlify.com/platform/database/) is described as "a fully managed Postgres database built into the platform" that "syncs with every preview." [Netlify Identity](https://docs.netlify.com/manage/security/secure-access-to-sites/identity/overview/) is available at no extra charge on every credit-based plan, and the documentation does not specify an upper limit for active users. Files are stored in blob storage, and server code runs as Functions.

The Free plan on Netlify's [Pricing page](https://www.netlify.com/pricing/) lists {{ text vendor.netlify.free.includes }}. Everything accesses the same pool, so a busy month with deployments, functions, and traffic competes for the same 300 monthly credits. Netlify's own [plan comparison](https://www.netlify.com/pricing/personal-vs-free) states the consequence: "When you reach that limit, projects pause until the next billing cycle." Make sure an app with real users can handle this before relying on it. Retrieved October 22, 2026.

Netlify's free plan is stronger than ours in two ways: a custom domain with SSL is included on the Free plan without a badge requirement (whereas ohmyho.st Free requires the "Powered by" notice for a custom domain), and Identity offers hosted sign-in without a third-party integration. Ask your agent which of these your app uses and how much each would consume under your expected traffic.

{{ checked netlify }}

## Nhost: Postgres and Containers

Check out Nhost if your app needs both PostgreSQL and GraphQL. Its managed stack combines [PostgreSQL](https://docs.nhost.io/products/database), Hasura APIs, authentication, storage, and functions. This makes it useful for teams that want a ready-to-use backend built around a relational database. The [Nhost overview](https://docs.nhost.io/getting-started) explains how these services work together.

The hosting component runs on [Nhost Run](https://docs.nhost.io/products/run), which provides custom containers alongside the backend. The [Getting Started Guide](https://docs.nhost.io/products/run/getting-started) describes exposed ports and service endpoints. This runtime can serve a containerized web application. It is a capable integrated stack, though packaging a container is a different experience than choosing a frontend framework and getting a managed build pipeline.

Your agent can evaluate the container setup for you. Ask if it can package the existing app as-is, how it will verify that the container starts correctly, and what you will need to manage afterward. Nhost's plans are per organization, with a single invoice covering all projects. Take into account the computing power of the backend project and the Run service you assign; check the [pricing page](https://nhost.io/pricing) for your project's actual configuration. A backend subscription alone does not cover the cost of a frontend container that runs continuously.

Nhost's Postgres foundation and the [Self-Hosting Documentation](https://docs.nhost.io/platform/self-hosting) offer a clear exit path. The work required after a database export revolves around Hasura metadata, permissions, authentication, and storage integration. Ask your agent to list these separately: a SQL dump preserves relational data, but it does not mean your entire backend can be restored elsewhere without adjustments.

## Where ohmyhost fits — and where it does not

ohmyhost fits when you want a coding agent to manage supported repositories — Astro, Next.js, Vite/React, or TanStack Start — alongside standard Postgres from a shared credit balance across several small projects. Choose the repository and explain what you want to run; your agent will check whether it fits. The [platform documentation](https://docs.ohmyho.st/) explains the services and supported workflows.

The Free plan provides {{ number plan.freeCredits }} credits each month without a credit card. The Paid plan starts at {{ usd plan.paidUsd }} for {{ number plan.paidCredits }} monthly credits shared across projects, with no separate base fee per project. Builds, runtime, database processing power, stored data, and activated services draw from this credit balance. Dormant databases do not consume RAM credits, and storage plus seven-day backups do not add extra charges beyond the stored-data rules, while deployed scripts and customer files continue to draw credits. A credit balance of zero triggers a {{ number plan.graceDays }}-day grace period, after which unfunded services are suspended. This model suits a portfolio of low-traffic apps; a high-traffic app with a continuously active database can cost more than a fixed instance. The [free-plan limits reference](/blog/free-vercel-supabase-alternatives-2026) walks through a low-traffic monthly example.

Know the gaps before making a decision:

- **Sign-up is an integration.** ohmyhost does not run its own user pool. Better Auth and WorkOS AuthKit are the verified integrations, and signing in to ohmyhost is separate from your customers signing in to your app. Ask your agent what happens to existing accounts before agreeing to an auth migration. The [Application Authentication Guide](https://docs.ohmyho.st/application-auth) covers integrations, and the [Supabase Migration Skill](/skills/ohmyhost-migrate-supabase-postgres/SKILL.md) inventories the services an existing app calls. Auth users, storage objects, and real-time behavior each require separate migration decisions.
- **No managed Realtime.** If your app relies on Supabase Realtime, keep that service or plan a replacement.
- **Email and custom domains.** Transactional email is only available on the paid plan. You can use your own domain on the free plan only while the "Powered by ohmyho.st" notice is displayed, or on the paid plan without it.
- **Fixed Dev and Prod environments.** Each project has Dev and Prod environments with configurable shared or isolated data. This differs from creating an isolated frontend and backend for every pull request. Check the [Environment Guide](https://docs.ohmyho.st/environments) against your workflow.
- **Frameworks, not long-running web containers.** Persistent web servers belong on a container host such as Nhost Run rather than here.

For database portability, [encrypted SQL exports](https://docs.ohmyho.st/backups) provide a documented way to transfer data to another PostgreSQL host.

## Compare your shortlist

Use your agent's inventory now. Select the providers that match your requirements, and ask it to evaluate the same app across each one. Look for what stays unchanged, what requires code edits, and what is unsupported — with source links you can verify.

Use this prompt to compare your shortlist against the inventory:

```text
Compare my current setup with the platforms I shortlisted using the app inventory above. Show required code changes, login and data migration work, preview isolation and costs at my actual usage. Check current official docs and dated pricing. Explain any unknowns before recommending a move.
```

Treat the output as an engineering checklist. If a feature is unsupported on a candidate platform, decide whether that feature can stay on its existing service. There is no need to replace a working backend just to reduce the number of product names in your stack.

- **Appwrite** fits teams wanting a frontend and backend managed through an integrated console, site previews, and built-in app services — provided you accept free-tier pausing or choose a paid plan.
- **Firebase** fits apps that benefit from its client SDK ecosystem, or supported full-stack apps compatible with App Hosting that choose between Firestore and SQL Connect.
- **InsForge** fits backend-first projects that pair a dedicated backend server with Vercel frontend hosting.
- **Netlify** fits teams wanting Postgres, hosted authentication, and blob storage alongside frontend hosting under one credit pool.
- **Nhost** fits teams wanting PostgreSQL and GraphQL/Hasura paired with custom container deployments via Nhost Run.
- **Vercel with Supabase** remains a solid choice when branch previews, auth, storage, and edge functions already fit your product.
- **ohmyhost (our platform)** fits supported repositories deployed by a coding agent using standard PostgreSQL and a shared, usage-based credit balance.

Once you pick a candidate, start with a test deployment. For ohmyhost, your agent can follow the [Getting Started Guide](/skills/ohmyhost-get-started/SKILL.md). Verify the result in your browser: log in, open a protected page, save a record, and test any required file or real-time paths.

When ready, request a test deployment with this prompt:

```text
Prepare a test deployment on the platform I chose. Explain the data and login setup first, keep production traffic on the current host, and give me a short browser checklist for the features we marked as required. Show remaining migration work before we plan the live move.
```

A working test gives you stronger evidence than a feature matrix. If the app runs cleanly and ongoing costs match your estimate, plan the production cutover. If the test uncovers major rewrites, keep your current setup while deciding whether the move is worth the effort.

## FAQ

### Which platform combines Vercel and Supabase into one?

None of them replaces both for every app. Appwrite combines site hosting with ready-made backend services. Firebase combines App Hosting with Firestore or SQL Connect and Firebase Auth. InsForge provides a backend server while running frontend hosting on Vercel. Netlify integrates its frontend host with Netlify Database, Identity, and blob storage. Nhost pairs its Postgres and Hasura stack with Run containers. ohmyhost combines app hosting and managed Postgres while leaving authentication to an integration. Choose based on the services your repository actually uses.

### Can you pause or stop these free plans?

Yes, each in its own way. Appwrite pauses a free project after 7 days without development activity and deletes it after 90 days of being paused. InsForge pauses free projects after 1 week of inactivity. Netlify pauses projects when the 300 monthly credits are used up until the next billing cycle. On ohmyhost, {{ number plan.freeCredits }} credits refresh every UTC month, and a zero balance triggers a {{ number plan.graceDays }}-day grace period before unfunded services are suspended.

### Can Vercel and Supabase already share billing?

Yes. Projects created through the [Vercel Marketplace integration](https://supabase.com/docs/guides/integrations/vercel-marketplace) can use unified billing through Vercel, resource management, and synchronized environment variables. Hosting and the backend continue to be provided by separate vendors, so a single invoice alone is not a reason to migrate.

### Is an all-in-one hosting platform a drop-in replacement for Supabase?

No. A PostgreSQL migration moves relational data, whereas authenticated users, uploaded files, real-time subscriptions, edge functions, and row-level permissions require separate decisions. Review the [Supabase Migration Skill](/skills/ohmyhost-migrate-supabase-postgres/SKILL.md) before switching, and keep using an external service if migrating would drop functionality your app depends on.

### Does ohmyhost replace Supabase Auth?

No. ohmyhost does not run its own user pool; your app keeps an external auth provider, with Better Auth and WorkOS AuthKit as verified integrations. If your app relies on Supabase Auth, keep using that service or plan the authentication migration as a separate task.

{{ sources appwrite netlify insforge }}

Also accessed on October 22, 2026: Appwrite's [Pausing Policy](https://appwrite.io/changelog/entry/2026-02-20-1) and [Deletion Notice](https://appwrite.io/changelog/entry/2026-06-29), Netlify's [Plan Comparison](https://www.netlify.com/pricing/personal-vs-free), the [Identity Documentation](https://docs.netlify.com/manage/security/secure-access-to-sites/identity/overview/), and InsForge's [Sites Documentation](https://docs.insforge.dev/core-concepts/deployments/overview). Firebase and Nhost documentation was reviewed on October 10, 2026. Published quotas and prices are subject to change.

[Free-Plan Limits Reference](/blog/free-vercel-supabase-alternatives-2026) · [ohmyhost vs. Supabase](/vs/supabase) · [Supabase vs. Vercel](/blog/supabase-vs-vercel-do-you-need-both) · [Pricing](/pricing)
