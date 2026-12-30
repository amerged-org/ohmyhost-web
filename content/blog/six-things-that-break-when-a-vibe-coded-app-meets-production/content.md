# Six Things That Break When a Vibe-Coded App Meets Production

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · Published September 20, 2026 · Updated December 18, 2026

Your app renders cleanly in a builder preview, but live traffic exposes six gaps fast: hardcoded `localhost` URLs, broken OAuth callbacks and CORS, local SQLite assumptions, leaked secrets, build-time vs. runtime env mismatches, and unverified transactional email. A passing preview build only verifies compilation, not production readiness.

This guide shows what to hand to your coding agent and what to test yourself before opening the URL to users. Examples use ohmyhost, where your agent deploys a protected Dev preview before promoting to Prod. The worked month below uses about {{ credits workload.lovableFirstMonth }}, and the Free plan grants {{ number plan.freeCredits }} credits per UTC month.

Start from your repository and write down what each core button actually triggers—such as writing a record, uploading an image, or sending a password reset. Those side effects are easy to skip when a prototype only looks complete. If your source came from Lovable, pair this checklist with [hosting a Lovable app after export](/blog/host-a-lovable-app-after-export) to check Supabase keys, OAuth redirects, and SPA routing.

<!-- publish-at: 2026-12-23T17:00:00Z -->
For research on how teams verify generated code before they replace a paid tool, read the [Vibe Coding Study for 2027](/blog/vibe-coding-2027-evidence-and-outlook).
<!-- end-publish-at -->

## 1. Replace hardcoded localhost and preview URLs

Code generated during a local or sandbox session often hardcodes `http://localhost:3000`, `127.0.0.1`, or temporary builder origins. Once deployed, those URLs fail silently in users' browsers or try to connect to the hosting container itself.

Have your agent scan the codebase for local endpoints and sample env files before deploying:

```sh
rg -n "localhost|127\.0\.0\.1|0\.0\.0\.0" src/ app/
git ls-files ".env*"
```

```text
Audit this repo for deployment blockers: hardcoded localhost URLs, missing
runtime configuration, OAuth callbacks, and outbound API origins. Explain
which user flow each item affects, fix code issues, and list account settings
I must provide privately. Run write checks only against a dev environment.
```

On ohmyhost, runtime secrets load separately from the build sandbox, and outbound `fetch` calls require explicit HTTPS origin declarations rather than reading a checked-in `.env` file. See the [portable app skill](/skills/ohmyhost-build-portable-app/SKILL.md) for how your agent checks and declares those origins.

Always confirm which database Dev and Prod each hit before creating test rows. Dev environments on ohmyhost are access-protected by default; ask your agent for the reusable owner share link instead of assuming an anonymous `404` means the deployment crashed (see [environments](https://docs.ohmyho.st/environments)).

## 2. Fix OAuth callbacks, cookies, and CORS

Sign-in can pass on `localhost` and fail immediately on a deployed hostname. Identity providers reject unregistered redirect URIs, and session cookies tied to an old preview domain stop authenticating once the hostname changes.

Give your agent both your Dev and Prod origins so it can align callback URLs, logout URLs, and trusted origins with your auth provider. Remember that the ohmyhost account used to deploy the project is completely separate from your application's end-user authentication. Better Auth and customer-managed WorkOS AuthKit are documented in the [application auth guide](https://docs.ohmyho.st/application-auth), and for internal team dashboards you can enforce employee SSO and least-privilege database boundaries directly with [Company Login and Scoped Database Grants](/blog/company-login-and-scoped-database-grants).

For third-party APIs, separate browser calls from server calls. APIs requiring private keys belong behind your own server route rather than in client JavaScript. For public browser APIs, do not accept "CORS enabled" at face value—verify the exact allowed origin and auth header, since wildcard `*` origins break credentialed requests.

Test the complete loop yourself after deployment: sign in with a test account, visit a protected route, hard-reload it, sign out, and sign back in. Repeat that test once you attach a custom domain; a custom hostname costs about {{ credits unit.customHostnameMonth }} per month on Paid (or Free/Paid with the `Powered by ohmyho.st` banner waiving domain credits).

## 3. Replace local SQLite and ephemeral disk assumptions

Generated prototypes often reach for SQLite files (`./dev.db`), local JSON stores, or local upload directories. Serverless Workers runtimes do not keep writable local filesystems across requests, so local disk writes vanish or fail in production.

If you are migrating from Replit, whose built-in database and uploaded assets sit outside Git, follow the [Replit migration guide](/from/replit). On ohmyhost, persistent relational data belongs in managed Postgres (or an external database) and binary uploads belong in object storage.

```text
Inspect where this app persists data and uploaded files. Design a production
storage plan using managed Postgres or existing external services while keeping
current features intact. Test against isolated dev data and verify row counts,
foreign keys, and writes before touching production.
```

Switching from SQLite to Postgres takes more than changing a driver string: check autoincrement primary keys, timestamp timezones, boolean literals, and string length constraints. If your export already uses Supabase, apply the [Supabase Postgres migration skill](/skills/ohmyhost-migrate-supabase-postgres/SKILL.md) only to the layers you intend to move—auth, storage buckets, and edge functions still need their own plan.

Pick your default US or EU region and Dev/Prod database isolation when creating the project, following the [database skill](/skills/ohmyhost-manage-database/SKILL.md), [database docs](https://docs.ohmyho.st/database), and [migrations guide](https://docs.ohmyho.st/migrations). Managed Postgres bills {{ credits unit.activeDatabaseHour512 }} per awake hour at {{ number 512 }} MiB RAM, or {{ credits unit.activeDatabaseHour256 }} per awake hour on the Free-tier {{ number 256 }} MiB profile, sleeping automatically after five minutes of inactivity with zero awake RAM charges while asleep. Allocated disk and seven-day backups come with each profile; check whether cron jobs or health checks keep the database awake longer than expected.

## 4. Rotate any secret that ever touched Git

If an API key or database password was ever committed to `.env`—even in a private repo—deleting it in a follow-up commit leaves it inside Git history. Rotate exposed credentials at the provider immediately and enter fresh replacements through your host's private input flow.

On ohmyhost, local agents pass secrets via stdin and remote chats use a secure portal link so raw values never enter conversation logs or tool arguments (see [secrets documentation](https://docs.ohmyho.st/secrets)). Verify `.gitignore` excludes `.env*` before generating replacements:

```text
Audit environment variables and secrets across this project without printing
values. Separate public browser config from private server secrets, flag any
key that touched Git history for rotation, and verify the production bundle
contains zero server credentials.
```

Confirm each key's role explicitly—a public publishable key has completely different risk than a service-role key or billing secret.

## 5. Catch build-time vs. runtime configuration errors

Local dev servers inject `.env` everywhere, masking a classic production bug: client bundles (`VITE_*` / `NEXT_PUBLIC_*`) embed variables at build time, whereas server secrets only exist at request time.

On ohmyhost, runtime secrets are intentionally absent inside the build sandbox. If a database client or SDK throws during module import because it eagerly reads `process.env.SECRET_KEY` at build time, initialize it lazily inside the request path rather than hardcoding fallbacks:

```ts
// Read runtime bindings inside the request handler rather than at module top level
export async function handleRequest(env: { API_SECRET?: string }) {
  if (env.API_SECRET === undefined) {
    return new Response("Missing API_SECRET binding", { status: 500 });
  }
  return new Response("Configured");
}
```

Before running a build, your agent shows the deployment plan and build quote—reserving roughly {{ credits unit.buildReservation }} and settling actual build time at {{ shortRate build.sandbox.standard-3 }}. If a build fails, inspect the build logs via the [deployment troubleshooting skill](/skills/ohmyhost-troubleshoot-deployment/SKILL.md) before ripping out packages.

After deployment, hard-reload deep routes directly in your browser rather than only checking `/`. Also [delete old versions](https://docs.ohmyho.st/stored-versions) you no longer need: each stored version consumes about {{ credits unit.deployedScriptMonth }} per month while kept available for instant rollbacks.

## 6. Test real transactional email delivery

Sign-up confirmations and password resets often report `200 OK` in a UI toast even when the underlying mail provider rejects the unverified sender domain.

You can wire an external mail API with server-side secrets or enable ohmyhost's managed transactional email on a Paid plan using a domain you own. Following the [domains and mail skill](/skills/ohmyhost-domains-and-mail/SKILL.md) and [email guide](https://docs.ohmyho.st/email), your agent provisions DNS records (or applies them via authorized Cloudflare access) and monitors propagation separately for sending and receiving.

Test the actual user flow end to end with a real inbox: click sign-up or password reset, confirm delivery out of spam, verify the `Reply-To` header, and click the confirmation link to make sure its hostname matches Prod rather than `localhost`. Managed mail carries zero monthly domain fee and bills {{ shortRate mail.sent }}.

## Deploy to Dev and verify before Prod

Use either an authorized GitHub repository or managed source versions via the [deploy skill](/skills/ohmyhost-deploy/SKILL.md):

```text
{{ prompt }}
```

Have your agent deploy Dev first and supply a route-by-route test checklist. Confirm sign-in, protected reloads, database writes, uploads, and outgoing mail on Dev, then promote that verified build to Prod (applying production migrations cleanly without copying test rows) and re-run the checks on the public domain.

You can cap project spend with monthly budgets in warning or stop mode—every project draws from your organization's shared credit balance. Paid costs {{ usd plan.paidUsd }}/month for {{ number plan.paidCredits }} monthly credits (which expire at period end), while non-expiring top-ups stay optional and off unless enabled.

Here is how a typical first month with managed Postgres and transactional mail breaks down:

{{ table workload.lovableFirstMonth }}

Active Postgres hours drive most of that example; static apps without a database omit those rows, and keeping an external mailer removes the mail line while shifting its bill back to that provider.

## FAQ

### Can a vibe-coded export deploy without code edits?

Simple static sites with zero database, auth, or email dependencies often deploy directly. Full-stack apps usually need callback URL, secret binding, and SPA rewrite checks first. For [Bolt.new exports](/from/bolt), always double-check OAuth redirects and deep-link reloads.

### What if my app relies on Supabase?

Inventory which Supabase pieces you actually use—Postgres, Auth, Storage, Edge Functions, or Realtime—and migrate only what makes sense, or keep Supabase connected externally while moving frontend hosting.

### How do I pass secrets without pasting them in chat?

Use your client's private input flow: terminal stdin locally or the secure portal link in remote chat. Verify secret names only, and keep temporary export passwords out of commits and docs.

### Do I need the Paid plan to test in Dev?

No. Hosting, 256 MiB Postgres, and platform hostnames run inside the {{ number plan.freeCredits }} monthly credits on Free. Managed transactional email requires Paid ({{ usd plan.paidUsd }}/month for {{ number plan.paidCredits }} credits), and custom domains require Paid or the `Powered by ohmyho.st` banner on Free.

### Why does my Dev preview URL return an error when opened anonymously?

Dev environments default to access-protected on ohmyhost so unapproved work stays private. Ask your agent for the owner share link, or create the project with public Dev access; Prod URLs are public by default.

[Deploy with Claude Code](/for/claude-code) · [Switch from Lovable](/from/lovable) · [Post-quantum security](/blog/post-quantum-security-on-ohmyho-st) · [Cost breakdown](/pricing/breakdown)
