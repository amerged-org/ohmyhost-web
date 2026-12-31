# Get your app from Vercel and Supabase

Vercel and Supabase form a proven stack, yet running them side by side splits every application across two accounts, two dashboards, and two separate monthly base fees before a single visitor arrives. Vercel Pro costs {{ usd vendor.vercel.pro }} per month, Supabase Pro costs {{ usd vendor.supabase.pro }}, and each extra Supabase project adds {{ usd vendor.supabase.microProject }}.

On OhMyHost, one prepaid credit balance covers hosting, managed Postgres, transactional email, and custom domains across every project you run: {{ usd plan.paidUsd }} per month for {{ number plan.paidCredits }} credits, with no per-project fee. Even better, you do not have to migrate your database on day one—moving only the frontend first keeps your migration small and reversible.

Still evaluating options? Compare [all-in-one Vercel and Supabase alternatives](/blog/all-in-one-vercel-supabase-alternatives)—including Appwrite, Firebase, Nhost, and OhMyHost—before committing to a move.

## What breaks during a migration

Most migration hiccups are straightforward once you know where Vercel and Supabase hide assumptions. Your coding agent walks through each boundary systematically before switching traffic.

- **Build-time public variables vs. runtime secrets.** Browser bundles embed `VITE_` or `NEXT_PUBLIC_` variables at compile time, while server handlers read private keys at request time. Vercel mixes both into one environment variable table, masking accidental leaks into client imports. OhMyHost intentionally runs builds without runtime secrets so any server secret imported during build fails loudly instead of shipping to browsers.
- **Auth Site URL and Redirect URLs.** Supabase Auth validates every login callback against its configured Site URL and Redirect URL allowlist. Until you add your new Dev and Production hostnames in Supabase, OAuth and magic-link logins redirect users straight back to your old Vercel domain.
- **Database connection mode.** If you keep Supabase as an external backend, nothing changes—your app retains its existing client SDK and publishable key. If you import a Postgres dump into OhMyHost, your server code connects through the managed `OHMYHOST_DATABASE` binding rather than an external `pg` TCP pool, so local pool health checks must be updated.
- **Branch previews vs. named environments.** Vercel generates ephemeral URLs per Git branch; OhMyHost provides two dedicated environments, Dev and Prod, each with isolated secrets and configurable shared or isolated database modes. Dev stays private behind an owner share link by default, returning HTTP `404` to anonymous callers unless you choose public Dev at project creation.

## How to move your app from Vercel and Supabase

Paste this prompt into the coding agent working on your repository:

```text
{{ prompt }}
```

1. **Audit what the app actually uses.** Run `ohmyhost init --dry-run --json` and inspect the framework, app directory, package manager, auth flow, database calls, file uploads, and external APIs. Remember that Git holds only code—database rows, uploaded storage objects, and runtime secrets live outside the repository.
2. **Choose a phased or full migration.** Keeping Supabase as your external database and auth provider is the fastest first step: user accounts and Postgres rows stay untouched while only the frontend moves. When you are ready to consolidate Postgres too, follow the [Supabase Migration Skill](/skills/ohmyhost-migrate-supabase-postgres/SKILL.md) to map only the queries, RPCs, and auth paths your code actually executes.
3. **Configure secrets and Supabase redirects.** Push the selected commit if deploying from GitHub, or snapshot local files using the [Deployment Skill](/skills/ohmyhost-deploy/SKILL.md). Provide private secrets through local stdin or the private remote input portal, and add your new Dev and Production hosts to Supabase's Redirect URLs allowlist.
4. **Verify login, writes, and email in Dev.** Run any pending migrations against Dev, open the Dev share link, sign in end to end, visit a protected route, execute a real write, and verify outbound emails before touching Production.
5. **Promote the verified build to Production.** Promote the tested Dev artifact directly to Production without rebuilding—isolated deployments apply schema migrations cleanly without copying Dev rows into Production—then update Supabase's Site URL and attach your custom domain. Does your main domain point to an IP address at Vercel today? If your DNS provider refuses a CNAME there, you get A records with the new addresses ([Domains](https://docs.ohmyho.st/domains#connect-your-main-domain)).

```sh
ohmyhost init --dry-run --json
```

## What the stack costs after migrating

If Supabase continues handling authentication and Postgres, OhMyHost meters only the frontend deployment—builds, HTTP requests, Worker CPU time, the stored script, and an unbranded hostname:

{{ table workload.lovableFrontend }}

If you migrate the database to managed Postgres here as well, your monthly bill covers active database compute hours too, with allocated disk storage and seven-day backups included:

{{ table workload.smallApp }}

Quiet projects pay only for active resources: a deployed script uses about {{ credits unit.deployedScriptMonth }} per month alongside any stored files, while database RAM stops incurring charges after five minutes of inactivity. Review the underlying workload assumptions before comparing one shared credit pool against stacked SaaS base plans.

{{ sources vercel supabase }}

## When you should stay on Vercel or Supabase

Stay on Vercel if your team depends on per-branch preview deployments, Vercel's built-in image optimization pipeline, or Next.js features outside Workers support. Keep Supabase if your application relies heavily on Supabase Realtime channels, the Supabase Storage API, or Supabase Edge Functions and rewriting them is not worth the effort—you can still move the frontend to OhMyHost and keep Supabase behind it.

Migrating the full stack pays off when you run several projects, when monthly seat and base instance fees outweigh actual compute usage, or when you prefer managing hosting, Postgres, transactional email, and custom domains under one balance.

[Compare with Vercel](/vs/vercel) · [Compare with Supabase](/vs/supabase) · [Cost breakdown](/pricing/breakdown) · [Framework guides](https://docs.ohmyho.st/frameworks/vite) · [Application auth](https://docs.ohmyho.st/application-auth)
