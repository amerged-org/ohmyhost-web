# Hosting a Lovable App After Export: A Migration Checklist

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · Published September 20, 2026 · Updated December 30, 2026

Once your Lovable project is on GitHub, run through this migration checklist with your coding agent before you point a domain at a new host. The sequence applies to any platform, not just ohmyhost. If you want to deploy straight from the exported repository, start with the guided [Lovable migration path](/from/lovable).

## The eight-step export checklist

Lovable's [external hosting guide](https://docs.lovable.dev/tips-tricks/external-deployment-hosting) (checked October 27, 2026) documents the project-level pieces that change outside Lovable. Verify each item in a Dev preview before switching live traffic:

1. **Identify the actual framework.** Older Lovable projects use React with Vite and emit static files to `dist/`, which need a static host with an `index.html` fallback. TanStack Start apps created on or after May 13, 2026 include `@tanstack/react-start` in `package.json` and require a server runtime.
2. **Separate frontend hosting from backend data.** Hosting, the integrated database, and user files are independent layers. You can move the web frontend first while leaving your existing backend untouched.
3. **Configure build-time and server-side variables.** `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, and `VITE_SUPABASE_PROJECT_ID` are baked into the client bundle during the build. TanStack Start apps also need `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_PROJECT_ID` available on the server, so any variable update requires a fresh build.
4. **Update OAuth callback URLs.** When using Google or another OAuth provider, register the preview and production callback addresses in your auth provider's allowlist. Existing user sessions will not carry over across domains, so signed-in users will authenticate again.
5. **Enable single-page route fallbacks.** If opening a deep link directly returns a 404, configure the host to rewrite unmatched navigation requests to `/index.html`.
6. **Plan data exports separately when moving the backend.** Request the database archive from **More → Database → Manage → Settings** inside Lovable. According to Lovable's docs, the export includes user accounts and password hashes so passwords survive a restore to Supabase, while storage objects, secrets, and auth provider settings must be migrated separately.
7. **Recreate Edge Function secrets and schedules.** Edge Function source lives under `supabase/functions/`, but its runtime secrets do not travel with Git. Recreate missing secrets and cron jobs, and remember that Lovable app connectors only operate while the app stays on the integrated backend.
8. **Verify end-to-end on a preview URL.** Deploy to a staging or Dev host, sign in, read and write a test record, and hard-reload a nested route before changing DNS.

The prompts below translate this checklist into bounded agent tasks so you can inspect results without running deployment commands by hand.

{{ figure flow.lovable-export }}

## Decide what moves now and what waits

Moving hosts and switching coding tools are separate decisions. You can keep editing inside Lovable while serving the frontend somewhere else, or open the repository in your local editor while keeping your current backend in place. Pick one change at a time so each step is easy to verify.

If cost drove the move, compare the whole stack rather than the frontend tier alone. Lovable's [pricing page](https://lovable.dev/pricing) (checked October 21, 2026) bundles building and hosting credits together. Moving the frontend does not remove database, file storage, email, or AI API bills if those services stay external.

For an initial test, you only need a working preview URL. You do not have to touch production records or update DNS just to verify that the app builds and renders on a new host. If you also plan to switch editors, read [using your own coding agent as a Lovable alternative](/blog/lovable-alternative-bring-your-own-llm) before changing hosting.

## Hand the repository to your agent

If the code is not in GitHub yet, follow [how to export Lovable code to GitHub](/blog/how-to-export-lovable-code-to-github) and note the repository owner, active branch, and sync status. If you want to verify the app on your own machine before picking a host, [run the Lovable project locally](/blog/run-lovable-project-locally) first.

Inspect `package.json` and your environment files before picking a deployment target. Lovable's [external hosting documentation](https://docs.lovable.dev/tips-tricks/external-deployment-hosting) separates static [React and Vite apps](/frameworks/vite) from [TanStack Start apps](/frameworks/tanstack) that ship server handlers. Having a `vite.config.ts` does not mean the app is static-only:

```json
{
  "dependencies": {
    "@tanstack/react-start": "^1.x",
    "react": "^19.x"
  }
}
```

```env
VITE_SUPABASE_URL=https://example-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_example
VITE_SUPABASE_PROJECT_ID=example-project

SUPABASE_URL=https://example-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_example
SUPABASE_PROJECT_ID=example-project
```

Start the audit with a read-only inspection prompt:

```text
Inspect my Lovable export at [REPOSITORY URL], branch [BRANCH], for hosting
on ohmyhost. Identify the framework, build output, backend, login setup,
file storage, and external APIs. Explain what can stay as it is and what
needs adapting. Prepare a Dev deployment plan without changing production
or moving data.
```

Ask your agent to state conclusions in plain product terms—for example, "uploads still write to your existing bucket"—and to record the exact commit SHA it inspected so the preview maps cleanly to the source.

## Verify configuration on the Dev preview

Once your agent applies the configuration and deploys to Dev, open the preview and check four behaviors in the browser:

- **Expected records load and save.** Confirm which database Dev points to before writing anything. Open an existing record, create a temporary test row, and verify where it landed.
- **Sign-in returns to the preview host.** Complete a login flow, refresh a protected route, and sign out. If OAuth sends you back to the old Lovable URL, update the allowlist using [Supabase's redirect URL guide](https://supabase.com/docs/guides/auth/redirect-urls) or the auth settings inside Lovable.
- **Secrets stay off the client bundle.** Have your agent check [Vite's environment mode rules](https://vite.dev/guide/env-and-mode) so private keys stay on the server and are collected via the host's private secret flow rather than pasted into chat.
- **Deep links survive a hard reload.** Navigate to a nested route and press reload. If a sub-route returns 404 even when `/` loads, fix the static rewrite rule for your framework.

Walk through one real user flow—sign-up, upload, booking submission, or test checkout—instead of trusting a passing home page check. For edge cases around email delivery, CORS, and checked-in credentials, see [six things that break when a vibe-coded app meets production](/blog/six-things-that-break-when-a-vibe-coded-app-meets-production).

## Connect your agent to ohmyhost

Open the repository in your editor and paste the startup prompt:

```text
{{ prompt }}
```

Your agent connects through its environment workflow—CLI and stdio MCP locally, or OAuth in a supported remote chat. You complete account sign-in and GitHub authorization directly in the browser; never paste API tokens or secrets into chat.

If this app already has an ohmyhost project, tell your agent to reuse it. Following the [deploy skill](/skills/ohmyhost-deploy/SKILL.md) preserves the existing project binding and source mode instead of creating duplicate projects. Before approving a build, check the workspace, region, target environment, source commit, and cost estimate. If the plan includes an unrequested database migration, narrow the scope back to the Dev preview.

## Test Dev before promoting to Prod

Wait for the build operation to finish and ask for the Dev preview URL—along with the owner share link if Dev access is protected. An accepted build request is not a live app.

```text
Deploy the inspected commit to Dev. Confirm which backend Dev targets
before writing any test data. Verify login, a protected route, a hard
reload, a read/write cycle, and file uploads if present. Return the
preview URL, deployed commit SHA, and any failing checks. Leave Prod
and my domain untouched.
```

Click through the app as a normal user. Watch where side effects go: a separate Dev URL does not guarantee separate email, payment, cron, or database targets unless each service has its own development configuration.

When Dev checks out, ask your agent to promote that exact verified build to Prod. Promotion deploys the tested artifact without rebuilding or copying Dev rows into Prod, though you should still verify production schema migrations and Prod secrets beforehand, then re-test the main flows on the public URL.

## Keep the backend or migrate it later

Keeping Supabase in place is often the fastest way to get off Lovable's frontend hosting. Ask your agent to verify database queries, login callbacks, storage reads/writes, and Edge Function calls from the new origin, and to list any integration that fails on the preview.

Moving to managed Postgres is a separate project. Importing a SQL dump does not recreate Supabase Auth, Storage buckets, Realtime subscriptions, or Edge Functions. Audit which of those features your app actually calls, plan replacements where needed, and keep the old backend online while you test:

```text
Plan a separate backend migration for this app. Inventory database tables,
auth users, storage objects, server functions, scheduled jobs, and
external connectors. Map each dependency to a replacement, explain how
to verify a test restore, and outline the cutover without modifying
production data or live traffic yet.
```

Lovable's [external hosting guide](https://docs.lovable.dev/tips-tricks/external-deployment-hosting) separates data, storage, auth, and connectors for the same reason. For step-by-step export prompts and a temporary read-only API bridge out of Lovable Cloud, follow [how to move out of Lovable Cloud](/blog/move-out-of-lovable-cloud).

## Connect your domain and transactional mail

Hold off on DNS changes until Prod is verified. A custom domain attaches to the Prod environment and only starts serving traffic once Prod has an active deployment. Ask your agent to report exact status—waiting on deployment, DNS propagation, or HTTPS—rather than assuming activation finished.

Custom domains require a Paid plan, or a Free plan with the `Powered by ohmyho.st` banner enabled (which waives domain credits on both plans). Without the banner, a linked custom hostname costs about {{ credits unit.customHostnameMonth dp=0 }} per month. Decide whether to keep the banner before provisioning the hostname.

If your DNS is on Cloudflare, your agent can guide the authorized setup or print the exact records for another provider: usually a `CNAME` and `TXT` records. If your provider refuses a `CNAME` at your main domain, such as `example.com`, your agent gives you `A` records instead. In that case, disconnect the domain at Lovable as soon as these records are in place, because Lovable [keeps it until then](https://docs.ohmyho.st/domains#your-previous-host-still-holds-the-domain). Warn your agent if the domain already serves live traffic so DNS updates wait for your explicit cutover sign-off.

Managed transactional email requires a Paid plan and a verified sender domain; attaching a web domain does not enable mail. There is no monthly fee per sender domain, and sending costs about {{ credits unit.thousandMailRecipients dp=0 }} per thousand recipients. Tell your agent if you already use the domain for company inboxes so existing `MX` records remain untouched.

## Estimating monthly cost

When you keep Supabase for the backend and move only the frontend to ohmyhost, your hosting bill covers builds, requests, compute, the deployed script, and a custom hostname:

{{ table workload.lovableFrontend }}

Moving the database and transactional mail onto ohmyhost adds active database RAM hours and per-recipient mail usage:

{{ table workload.lovableFirstMonth }}

Both sample workloads fit within the {{ number plan.paidCredits }} monthly credits included in the Paid plan at {{ usd plan.paidUsd }}/month. They are worked examples, not fixed quotes—ask your agent which line items match your traffic and what stays billed externally.

For comparison, running Vercel Pro, Supabase Pro, and Resend Pro as separate subscriptions totals {{ usd scenario.threeSubscriptions }}/month before overages. {{ checked vercel }} {{ checked supabase }} {{ checked resend }} Compare the two stacks against the exact features and database uptime your app requires.

## FAQ

### Will my Google login keep working after moving hosts?

Yes, once you add the new Dev and Prod URLs to your OAuth provider and auth callback allowlist, then test login, protected-route reload, and logout on each host. Repeat the check after binding a custom domain, because a working home page does not prove OAuth callbacks are valid.

### Can I keep building in Lovable after exporting?

Yes. Leave GitHub sync connected and merge reviewed updates onto the branch you deploy from. Code pushes to GitHub and production releases on ohmyhost stay separate decisions.

### Do I need to run terminal commands myself?

Not necessarily. Local editors can connect via the CLI or stdio MCP, while supported web chats can use remote MCP integrations. Ask your agent to follow the onboarding skill for its client; you only handle browser sign-in and private secret entry.

### How much does a Dev preview test cost?

The Free plan grants {{ number plan.freeCredits }} credits per UTC month, which covers initial builds, hosting, and small Postgres tests. Managed email requires the Paid plan, and Free-plan custom domains require the `Powered by ohmyho.st` flag. Have your agent estimate the build and runtime usage before running the test.

{{ sources vercel supabase resend }}

[Get your app from Lovable](/from/lovable) · [ohmyhost vs Supabase](/vs/supabase) · [Cost breakdown](/pricing/breakdown)

Moving a single-file prototype instead? Read [how to host a Claude artifact on your own domain](/blog/how-to-host-a-claude-artifact).
