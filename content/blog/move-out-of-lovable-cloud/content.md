# How to Move Out of Lovable Cloud

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · Published October 21, 2026 · Updated December 13, 2026

Leaving Lovable Cloud takes more than pushing source files to GitHub: your coding agent also needs your database records, storage objects, and backend configuration. Start by checking Lovable's built-in database export; if you only need to copy selected application tables into a new Postgres schema, have Lovable expose a temporary read-only API so your agent can pull the data cleanly.

This guide focuses on that temporary export bridge. Lovable builds and serves the scoped read-only API inside your existing project, while your own coding agent authenticates, downloads paginated rows, and loads them into a destination database you control.

If your frontend code is not in GitHub yet, complete [how to export Lovable code to GitHub](/blog/how-to-export-lovable-code-to-github) first. Copying SQL rows will not migrate auth sessions, storage files, or Edge Functions on its own, so each step below keeps those pieces distinct.

<nav aria-label="On this page" style="display:block;height:auto"><p><strong>On this page</strong></p><ul><li><a href="#available-export">Check existing export</a></li><li><a href="#export-api">Request a read-only API from Lovable</a></li><li><a href="#api-documentation">Generate OpenAPI documentation</a></li><li><a href="#download-data">Download data locally</a></li><li><a href="#import-data">Populate your new database</a></li><li><a href="#finish-the-move">Test the app and complete the move</a></li></ul></nav>

<div id="available-export"></div>

## Check the built-in export first

Before building a custom export route, check whether Lovable's native export already gives you everything needed. In Lovable, open **More → Database → Manage → Settings → Export project data**. Per [Lovable's database export documentation](https://docs.lovable.dev/features/database-backups#export-your-database), that archive includes schema, table rows, and auth users with password hashes, while storage objects and external integration settings stay separate. The database must be awake, and size or rate limits apply.

Ask your agent to compare both paths before writing migration code:

```text
I am moving this app off Lovable Cloud. Inspect the repository and list every
backend capability it uses. Check whether Lovable's built-in database export
fits my destination, or if a temporary read-only API is better for selected
application tables. Detail what each path covers, what stays missing, and
what the target database needs. Do not modify source data or live traffic.
```

If the built-in archive matches your target Postgres host, plan a direct restore instead of building an API bridge. Use the API workflow below when you want row-level control into an existing schema—knowing it is a temporary custom endpoint you create and retire, not a native Lovable feature.

<figure class="fig"><a href="/images/lovable-cloud-export-bridge.png" target="_blank" rel="noopener" aria-label="Open the diagram showing how to export from Lovable Cloud in full size"><img src="/images/lovable-cloud-export-bridge.png" alt="How to export data from Lovable Cloud via a secure, read-only API: An agent copies application data to a new database" width="1200" height="675" fetchpriority="high" decoding="async"></a><figcaption>The API is a temporary bridge for shared application data. Its public documentation does not contain any data records or keys. Files, authentication, and functions have their own migration steps.</figcaption></figure>

<div id="export-api"></div>

## Ask Lovable to build a temporary read-only API

Describe the exact scope in Lovable: you own the app and want an authenticated, read-only HTTPS endpoint covering only approved application tables. Have Lovable list table names and columns first so you can verify the list before code is generated—system internals, auth credentials, and secrets stay excluded.

```text
I own this project and want to export its application data to a backend I control.
First list the application tables and columns so I can confirm the scope. Then
build a temporary read-only HTTPS API for those approved tables only. Enforce
read-only behavior on the server; reject arbitrary SQL, write methods, auth
internals, and secrets.
Require a fresh private export key in the X-Export-Key header on every data
route alongside any required platform auth, with an enforced expiry and quick
revocation. Show me where to set the secret without pasting it in chat or code.
Return bounded pages with a stable cursor and clear end-of-data flag, and
verify that missing, expired, or revoked keys fail cleanly.
```

Let Lovable surface any platform limits or gateway requirements, and never treat a generated endpoint as ready until both authentication rejection and scope boundaries are verified. Read-only stops callers from mutating rows, but an unprotected read route still leaks every row it returns.

### Set and verify a private export key

Have your local agent generate a high-entropy random token, then store that exact value both in Lovable's server secrets (see [Lovable's secrets guide](https://docs.lovable.dev/features/secrets)) and in your agent's local private environment. Keep it out of git history, URLs, and OpenAPI docs.

This dedicated export token is distinct from your database service role key: the server route uses privileged database access internally while enforcing strict table allowlists and key expiry at the HTTP boundary. See [Supabase's API key guidance](https://supabase.com/docs/guides/getting-started/api-keys) for why service-role credentials stay strictly server-side.

```text
Help me store the same strong random export key in Lovable's server secrets
and in your local private config using the secure secret input flow, without
printing the token in chat. Verify an authenticated read succeeds and an
unauthenticated request returns 401/403, reporting status without private rows.
```

```sh
curl -s -o /dev/null -w "%{http_code}\n" https://YOUR-APP.lovable.app/api/export/orders
```

<div id="api-documentation"></div>

## Generate OpenAPI documentation for the bridge

Once the routes respond, have Lovable publish an `/openapi.json` contract describing the endpoints, pagination parameters, and lossless types so your agent does not guess payload shapes:

```text
Generate a valid OpenAPI JSON spec for the export API at /openapi.json.
Document the live server URL, approved read endpoints, X-Export-Key header,
cursor pagination, rate limits, and error schemas. Use lossless JSON types
for bigints, exact decimals, timestamps, bytea, and nulls. Confirm the spec
matches the live routes, keeps all data routes authenticated, and includes zero
real keys or sample customer records.
```

Open `/openapi.json` in a browser to verify valid JSON returns, then hand that URL to your agent. Remember that OpenAPI documents the contract—your server still enforces every auth check, as highlighted in [OpenAPI security schemes](https://learn.openapis.org/specification/security.html).

<div id="download-data"></div>

## Download the data locally first

Before touching the destination database, pull every page into a local backup directory with a manifest. That gives you an auditable snapshot if an import script hits a constraint mismatch or needs column mapping adjustments.

```text
Read the export API spec at [OpenAPI URL] using the export key from private
local configuration—never print the token or place it in query strings.
Before fetching page one, confirm whether this is a consistent snapshot or
a live rehearsal, and ask before pausing writes for a final cutover.
Download all pages for every approved table into a private local folder,
preserving IDs, types, and nulls. Write a manifest recording table names,
row counts, checksums, and any incomplete tables without skipping errors.
```

Check the manifest for empty tables or missing columns rather than assuming zero rows means an empty source. Remember that cursor pagination across a live database does not freeze concurrent writes: rows inserted or edited mid-export can drift across pages, as detailed in [PostgreSQL transaction isolation docs](https://www.postgresql.org/docs/current/transaction-iso.html). Use a live export for rehearsal runs, then schedule a brief write pause (including cron jobs) for the final transfer.

<div id="import-data"></div>

## Populate your prepared destination database

If your target database already has migrations applied, point your agent there so it inspects existing tables instead of overwriting data. If not, have it spin up an isolated Dev database from your repository's migration history (see [Lovable's database docs](https://docs.lovable.dev/features/database)) and compare schemas against the downloaded manifest before loading rows:

```text
Use the prepared isolated Dev database and local export folder. Compare
source and target schemas first, preserving primary keys, foreign keys,
timestamps, nulls, and column types. Order table loads around foreign keys,
reset identity sequences afterward, and make retries idempotent.
If target tables already have rows, stop and propose a merge plan—never
truncate tables, drop constraints, or disable RLS without approval. Keep
webhooks, mailers, and background jobs disabled during rehearsal. Verify
row counts, key parity, sample rows, and foreign-key integrity after load.
```

Verify the loaded data with direct SQL checks as well as opening records in the Dev UI:

```sql
-- Compare row counts and confirm sequences advance past max ID
SELECT COUNT(*) AS row_count, MAX(id) AS max_id FROM public.orders;
```

Matching row totals only prove volume; spot-check real records in the app under a test user to confirm dates, currency precision, and row-level access rules behave identically.

## Migrate everything outside application tables

Copying Postgres tables covers only one layer. Account for the remaining backend pieces before planning cutover:

| Component | What needs separate migration |
| --- | --- |
| Application tables | Imported rows, types, constraints, and sequence offsets |
| Auth accounts | Password hashes and provider links—profile tables alone are not logins |
| Uploaded files | Storage objects copied across buckets with matching access checks |
| Server functions | Edge Functions under `supabase/functions/` adapted with runtime secrets |
| Schedules and connectors | Cron triggers and external webhooks re-bound to the new host |

A full database export can include auth password hashes for a compatible restore ([Supabase's auth user migration guide](https://supabase.com/docs/guides/troubleshooting/migrating-auth-users-between-projects)), whereas a JSON table export does not transfer credentials or active OAuth sessions. Likewise, copying a table row containing a file path does not copy the underlying file object, as [Supabase's backup docs](https://supabase.com/docs/guides/platform/backups) note. Edge Functions in `supabase/functions/` and TanStack Start server routes also need their secrets and schedules recreated per [Lovable's external hosting guide](https://docs.lovable.dev/tips-tricks/external-deployment-hosting).

If your target is managed Postgres on ohmyhost, ask your agent which Supabase services you are replacing versus keeping external—a database connection string does not replace Supabase Auth or Realtime.

<div id="finish-the-move"></div>

## Verify the app and retire the bridge

Stand up a Dev preview wired to the migrated backend while keeping the original Lovable app live for real visitors:

```text
Deploy a Dev preview wired to the new backend. Verify migrated rows, login,
protected routes, file uploads, server functions, and disabled/sandboxed jobs,
and list any remaining Lovable Cloud or connector dependencies.
Provide the preview URL and a manual test checklist, then propose the final
cutover and rollback plan. Wait for approval before switching Prod traffic.
Once cutover succeeds, revoke the export key, delete the export API routes,
and confirm requests fail.
```

Sign in as a migrated user, inspect familiar records, and download an existing uploaded file before approving Prod cutover. On ohmyhost, your agent can follow the [migration and deployment skills](https://docs.ohmyho.st/skills) for the services you are moving, then run the full hosting checklist in [hosting a Lovable app after export](/blog/host-a-lovable-app-after-export).

## FAQ

### Do I have to build an export API to leave Lovable Cloud?

No. Check Lovable's native database export first. A temporary API bridge is only needed when you want to pull selected application tables into an existing schema. Lovable also offers an [external MCP server](https://docs.lovable.dev/integrations/lovable-mcp-server) whose database tools can write and alter schemas, so review permissions carefully before granting broad access for a read-only export.

### Does the temporary API back up my entire project?

No. It covers only the shared application tables you explicitly allowlist. Request a completeness manifest and handle auth accounts, storage buckets, functions, and secrets separately.

### Should I keep the export API running after migrating?

No. Treat it strictly as a temporary migration bridge: revoke the export key and remove the route once cutover is verified. If you intend to run an external frontend long-term against Lovable Cloud, build proper user-authenticated APIs instead.
