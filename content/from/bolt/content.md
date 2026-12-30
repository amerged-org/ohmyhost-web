# Deploy a Bolt.new export: Host your Bolt app on ohmyhost

Exporting a Bolt.new project gives you standard application code—usually Vite with React and a Supabase backend—without the environment configuration that wired everything together. Connect the GitHub export or unpack the ZIP locally, paste one prompt into your coding agent, and it separates public build config from private secrets, deploys to a private Dev URL, and promotes to Prod after you verify it.

The Free plan provides {{ number plan.freeCredits }} credits per UTC month, and the Paid plan costs {{ usd plan.paidUsd }} per month for {{ number plan.paidCredits }} credits shared across every project in your workspace.

{{ figure flow.bolt-export }}

## Export from Bolt

Bolt gives you two ways to pull code out: a GitHub integration or a ZIP download.

If you connect GitHub in Bolt's project settings, Bolt creates a private repository on `main` and commits changes that do not break the build ([Bolt Git docs](https://support.bolt.new/integrations/git), accessed 2026-09-20). Your coding agent can link that repository directly through the ohmyhost GitHub App. As long as the integration stays active, Bolt keeps pushing to `main`, so pick one author—either Bolt or your local agent—before making edits. Two writers committing to the same branch quickly produce merge conflicts and broken lockfiles.

A ZIP download contains source files only: no `.env` values, no Supabase keys, no database rows, and no uploaded objects. Extract the archive into a local checkout to publish managed source versions with the [Deploy skill](/skills/ohmyhost-deploy/SKILL.md), or push it to a fresh GitHub repository first.

Check your framework before starting. ohmyhost runs Vite with React, Next.js, TanStack Start, and Astro on Cloudflare Workers. Bolt exports built with Expo or SvelteKit—or any backend that relies on a persistent container server—will not deploy here.

## What breaks right after export

Moving a Bolt app out of its preview sandbox surfaces a handful of predictable wiring issues.

### Missing environment variables

Bolt stores your Supabase URL and publishable anon key in a local environment file that is excluded from ZIP exports and ignored by Git. Because those two client values ship inside the browser bundle anyway, keep them in your non-secret build config (`vite.config` or checked-in public config—managed snapshots exclude `.env` files).

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

Private credentials—third-party API keys, webhook signing secrets, or a Supabase service role key—belong strictly in server runtime secrets. Your agent sets them per environment via a local stdin command or a private remote portal input, so raw secret values never touch the chat transcript or Git history. If your Bolt prototype imported a Supabase service role key in browser code, refactor that call to a server endpoint before deploying. See [Secrets](https://docs.ohmyho.st/secrets).

### Stale OAuth and magic-link callbacks

Every ohmyhost project gets separate Dev and Prod hostnames under `<three-words>.check.omh.st`. Your auth provider—Supabase Auth, Better Auth, or WorkOS AuthKit—still points at Bolt's preview URL or an old Netlify host. Add the Dev hostname first, verify a full sign-in round trip, and then add the Prod hostname and any custom domain. Your platform login for ohmyhost is completely separate from your application's end-user authentication ([Application Auth](https://docs.ohmyho.st/application-auth)).

### Netlify rewrites and missing packageManager

Bolt's built-in hosting targets Netlify, so exported projects often ship `_redirects` or `netlify.toml` rules to route client paths to `index.html`. ohmyhost ignores Netlify config and serves Vite SPA fallbacks natively, though deep links such as `/settings` should always be tested with a hard browser reload on Dev.

Exported projects also frequently omit a `packageManager` field or matching lockfile. ohmyhost requires a single `packageManager` declaration in `package.json` alongside its lockfile (`pnpm-lock.yaml`, `package-lock.json`, or `yarn.lock`), which your agent adds during inspection. Finally, if your app subscribes to Supabase Realtime channels, keep Supabase connected—managed Postgres on ohmyhost does not include a managed Realtime replacement.

## Insert this prompt

Open the exported repository in Claude Code, Cursor, or Codex and paste the prompt below. The agent reads the onboarding instructions, installs the CLI and local MCP server if needed, and prints a browser verification URL with a short confirmation code. Sign in once in your browser, and the agent drives the rest through the {{ tools }} tools documented in [the MCP tool catalog](/mcp-tools.json).

```text
{{ prompt }}
```

Every build, promotion, rollback, or destructive change follows a two-step gate: the agent generates a plan showing costs and affected resources, and only executes after you review and confirm it.

## How to move your app from Bolt

1. **Prepare the source.** Keep Bolt's GitHub repository connected (and pause edits inside Bolt while deploying) or extract the ZIP into a local directory and verify `package.json` has a matching lockfile.
2. **Run a dry-run inspection.** Your agent inspects the checkout before reserving any build credits:
   ```sh
   ohmyhost init --dry-run --json
   ```
   It reports the detected framework, missing `packageManager` metadata, unused Netlify config, and which Supabase features the code actually imports.
3. **Choose where Supabase lives.** Keep Supabase as your external backend by declaring its browser and server origins in `ohmyhost.yaml`, or convert Postgres tables and queries to managed Postgres using the [Supabase Migration Skill](/skills/ohmyhost-migrate-supabase-postgres/SKILL.md).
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
4. **Create the project and link source.** The agent creates an ohmyhost project in either the US or EU region (permanent at creation, identical pricing), links the authorized GitHub repository or publishes a managed source snapshot, and selects shared or isolated Dev/Prod data.
5. **Review the plan, set secrets, and deploy Dev.** After reviewing the deployment plan, enter private values through the local stdin command or private remote portal link, then start the Dev build and wait for completion.
6. **Verify Dev and promote to Prod.** Open the protected Dev environment via its reusable share link, test a hard reload on a deep route, sign in, and verify a database read and write. Once Dev passes, promote the exact built artifact to Prod without rebuilding or copying Dev records into Prod data, then update your production auth callback URLs.

Read the [Deploy skill](/skills/ohmyhost-deploy/SKILL.md) and the [Vite framework guide](https://docs.ohmyho.st/frameworks/vite) for full runtime details.

## Custom domains and transactional email

Your project includes `<three-words>.check.omh.st` hostnames for Dev and Prod on the Free plan. Custom domains on Prod require either the Paid plan or, on the Free plan, enabling the "Powered by ohmyho.st" badge—which also waives custom-hostname credits on both plans. Without the badge, a linked custom hostname is billed at {{ shortRate domain.custom_hostname }} (about {{ credits unit.customHostnameMonth }} per month). Your agent plans the hostname, shows the required DNS records (usually a CNAME plus validation records, or A records for a main domain whose DNS provider refuses a CNAME)—or configures them directly if you authorize Cloudflare DNS—and waits for HTTPS readiness before you update OAuth redirects ([Domains](https://docs.ohmyho.st/domains)).

If your app already sends welcome or password-reset mail through Supabase Auth or a third-party API, keep that integration and verify it on Dev. To send mail natively through ohmyhost, you need a Paid plan and a verified sender subdomain such as `mail.yourdomain.com`. There is no monthly fee for the sender domain; sending is metered at {{ shortRate mail.sent }}. Transactional mail is processed in the US regardless of project region ([Email](https://docs.ohmyho.st/email)).

## How much it costs

All projects in your workspace draw from one shared credit balance with no per-project base fee. Monthly credits ({{ number plan.freeCredits }} on Free, {{ number plan.paidCredits }} for {{ usd plan.paidUsd }} on Paid) expire at the end of each period. Free and Paid workspaces can buy top-ups that never expire. Each top-up below {{ usd plan.topUpVolumeMinimumUsd }} before tax gives you {{ number plan.topUpPerUsd }} credits per dollar. At {{ usd plan.topUpVolumeMinimumUsd }} or more, every dollar in that checkout buys {{ number plan.topUpVolumePerUsd }} credits. Auto-recharge stays off unless you enable it on Paid.

Hosting only the frontend on ohmyhost while keeping Supabase Free keeps credit usage very low, because worker bandwidth is not metered:

{{ table workload.boltKeepSupabase }}

That fits comfortably inside the {{ number plan.freeCredits }} monthly Free credits. Moving the database to managed Postgres and adding an unbranded custom domain looks like this:

{{ table workload.boltOwnDomain }}

Managed Postgres bills by RAM and active time: {{ credits unit.activeDatabaseHour512 }} per active hour at {{ number 512 }} MiB RAM, or {{ credits unit.activeDatabaseHour256 }} per active hour on the {{ number 256 }} MiB Free size. Databases sleep after five minutes of inactivity with zero RAM charges while asleep, and allocated disk plus seven-day backups are included. Each deployed script costs about {{ credits unit.deployedScriptMonth }} per month, and customer object storage is metered separately. You can set a monthly [project budget](https://docs.ohmyho.st/budgets) in `continue` or `stop` mode; if your workspace balance hits zero, a {{ number plan.graceDays }}-day grace period keeps funded services online before unfunded services suspend.

If you keep Supabase, Supabase's own billing stays separate: Supabase Free remains {{ usd vendor.supabase.free }}, while Supabase Pro starts at {{ usd vendor.supabase.pro }} per month for your first project's compute. {{ checked supabase }}

## FAQ

### Do I have to migrate off Supabase?

No. Keep Supabase if your app relies on Supabase Realtime, Storage, or hosted auth workflows you do not want to rewrite. Have your agent declare the required browser origins in `runtime.browser`, add any server-side API calls to `runtime.egress.allow`, and register the Dev and Prod hostnames in Supabase's redirect URL allowlist. Your authentication provider stays untouched unless you explicitly ask to migrate it.

### Can I keep editing in Bolt after deploying?

You can, as long as only one tool owns writes to `main`. If Bolt remains connected to GitHub, every non-breaking prompt in Bolt pushes a commit, which could race with edits from Claude Code or Cursor. Most teams finish initial prototyping in Bolt, export once, disconnect Bolt's Git sync, and continue iterating locally with a coding agent.

### Does the Bolt ZIP include database rows or secrets?

No. The ZIP contains source code only; database tables, uploaded files, and `.env` secrets stay in Bolt and Supabase. To move data to managed Postgres, export a Postgres schema and data dump from Supabase, let the migration skill generate additive SQL migrations, and load rows over a temporary database session.

### Can I export my database later?

Yes. Workspace owners can request a password-protected ZIP containing a portable SQL dump at any time—up to one request per project per rolling 24-hour window, with a signed download link valid for 24 hours. Exports are free, work even at zero credits, and restore cleanly into any standard Postgres host ([Backups](https://docs.ohmyho.st/backups)).

{{ sources supabase }}

[From Lovable](/from/lovable) · [Deploy with Claude Code](/for/claude-code) · [Cost Breakdown](/pricing/breakdown) · [Hosting a Lovable App After Export](/blog/host-a-lovable-app-after-export)
