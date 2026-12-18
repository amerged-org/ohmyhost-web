# Company Login and Scoped Database Grants on ohmyho.st

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · Published December 18, 2026 · Updated December 18, 2026

Internal tools break down along two boundaries as teams grow: every small app builds its own login screen, and every collaborator or coding agent needs database access without reading unrelated sensitive tables. Starting with **ohmyho.st `0.1.118`**, workspace owners can gate applications behind their own **Cloudflare Zero Trust** tenant on Paid plans and issue least-privilege **Scoped Database Grants** on both Free and Paid workspaces.

Instead of spinning up separate Postgres instances for each departmental dashboard or rewiring Okta and Google Workspace inside every codebase, teams keep one operational model. Edge access policies check who belongs to each team before any request hits your Worker, while database grants decide which schemas, views, and columns an app or coding agent may inspect, append to, read with filters, or leave completely unseen.

## Why shared internal databases and per-app auth collide

Most internal software starts as a single app with one Postgres database: time tracking, payroll exports, customer invoices, and onboarding checklists all live together because one builder controls the repository. Trouble starts the day a marketing teammate wants to vibe-code a funnel dashboard, or an operations lead hires a contractor to build a reporting view alongside the core billing database.

Rebuilding user authentication for every micro-app slows down simple utilities, yet sharing full database credentials gives every side tool direct SQL access to salaries and tax identifiers. Copying data into a second project avoids the permission risk at the cost of stale exports and synchronization glue nobody wants to maintain.

Separating employee identity at the edge from schema and table permissions inside managed [PGCF](https://github.com/amerged-org/cloudflare-postgres) solves both halves without duplicating tables or embedding an authentication vendor inside application code.

## How Company Login connects your Cloudflare Zero Trust tenant

On the Paid plan ({{ usd plan.paidUsd }}/month including {{ number plan.paidCredits }} monthly credits), workspace owners link their own Cloudflare Zero Trust team domain, Access Application audience tag, and organization groups to ohmyho.st. Employees sign in with the Google Workspace, Microsoft Entra ID, or Okta accounts they already hold inside Cloudflare Access.

Your platform login for managing ohmyho.st billing, API tokens, and deployments stays completely separate from employee access to deployed applications. Applications sit behind verified edge identity rather than replacing external customer SaaS logins ([Application Auth](https://docs.ohmyho.st/application-auth)).

Three mechanisms keep internal routing predictable once a project turns Company Login on:

- **Default host and preview lock:** Enabling `block_default_host` on a protected `prod` environment prevents anyone from bypassing your custom domain and its Cloudflare Access policy through the generated `.ohmyho.st` or `.check.omh.st` hostname. Live Preview URLs (`*.preview.omh.st` and `*.preview.dev.omh.st`) and preview access tickets are refused on environments protected by Company Login. Keep `dev` on OhMyHost's protected Dev access flow rather than enabling `block_default_host` on `dev`.
- **Public health paths:** Normalized `public_paths` allow explicit routes such as health probes or Stripe webhook listeners to respond without locking out external monitors or third-party callbacks.
- **Instant group and member sync:** Changes to organization groups, per-project access grants, or member revocations sync directly to your Cloudflare Access policies through `ohmyhost company-access sync-cloudflare`.

Custom hostnames required for Zero Trust routing bill at {{ credits unit.customHostnameMonth }} per month on Paid, giving each team route (`crm`, `finance`, `ops`, or `portal`) its own subdomain under corporate SSO.

### Configuring Company Login via CLI

Point your local agent or terminal script at an initialized organization and project after creating a Cloudflare Zero Trust Access application for your domain. Keep sensitive tokens out of AI prompts by exporting `CLOUDFLARE_ACCESS_TOKEN` inside your shell session or local secret manager:

```sh
ohmyhost company-access provider set \
  --org 01JEXAMPLEORG00000000000001 \
  --mode cloudflare_access \
  --team-domain acme-corp.cloudflareaccess.com \
  --json

ohmyhost company-access group create \
  --org 01JEXAMPLEORG00000000000001 \
  --slug marketing-ops \
  --name "Marketing Operations" \
  --json

ohmyhost company-access project policy-set \
  --project 01M89RKQQ52QE5BX18DVSAH5VE \
  --environment prod \
  --mode cloudflare_access \
  --aud 9f8e7d6c5b4a3210fedcba9876543210 \
  --block-default-host true \
  --public-paths "/api/health,/webhooks/stripe" \
  --json

ohmyhost company-access sync-cloudflare \
  --project 01M89RKQQ52QE5BX18DVSAH5VE \
  --environment prod \
  --account 0123456789abcdef0123456789abcdef \
  --cf-token "$CLOUDFLARE_ACCESS_TOKEN" \
  --domain marketing.example.com \
  --name "Marketing Funnel" \
  --apply-policy true \
  --json
```

When an employee leaves or switches departments, revoking membership takes effect immediately across the workspace access matrix without redeploying any application code:

```sh
ohmyhost company-access member revoke \
  --org 01JEXAMPLEORG00000000000001 \
  --member 01JEXAMPLEMEMBER0000000001 \
  --yes \
  --json
```

You can also hand the repository to your coding agent and let it map existing routes before flipping access enforcement:

```text
Inspect this ohmyhost project and check its custom domain and health routes.
Prepare a Company Login rollout using Cloudflare Zero Trust so only the
marketing-ops group reaches the app in Prod while keeping /api/health accessible.
Verify that the default check.omh.st hostname blocks unauthenticated bypass after
sync, and confirm the organization access state with the company-access matrix.
```

For full provider parameters, verified identity headers (`X-OhMyHost-User-Email`, `X-OhMyHost-User-Sub`, `X-OhMyHost-User-Groups`, `X-OhMyHost-User-Roles`, and `X-OhMyHost-Company-Member-Id`), bundle definitions, and onboarding webhook verification details, read [Company Login with Cloudflare Zero Trust](https://docs.ohmyho.st/company-login) or inspect the operations listed in [the MCP tool catalog](/mcp-tools.json).

### Workspace Portal and employee onboarding automation

Employees should not need to bookmark twelve internal hostnames or ask IT which dashboard belongs to which team. Every organization with Company Login enabled exposes a unified **Workspace Portal** (`ohmyhost portal apps`) showing only the applications an employee is authorized to open, paired with signed onboarding webhooks when new members or group bundles change.

When HR or IT attaches a teammate to an onboarding bundle (`company-access bundle create`), `ohmyhost company-access onboarding-deliveries` records each webhook notification attempt and delivery status, while `ohmyhost portal templates` surfaces approved internal starter templates so teams can stamp out recurring tools inside minutes rather than building boilerplate from scratch.

## How Scoped Database Grants protect sensitive rows and schemas

Company Login controls *who* may open an HTTP route, whereas **Scoped Database Grants** govern *which schemas, columns, and filtered views* a secondary app or coding agent may touch inside shared managed Postgres. Unlike Company Login—which sits on the Paid plan alongside custom domain policies—Scoped Database Grants are included on **both Free ({{ number plan.freeCredits }} monthly credits) and Paid workspaces**.

Free workspaces run Postgres at {{ credits unit.activeDatabaseHour256 }} per awake hour ({{ number 256 }} MiB RAM), and Paid workloads run profiles such as {{ number 512 }} MiB RAM at {{ credits unit.activeDatabaseHour512 }} per awake hour, sleeping automatically after five minutes of inactivity. Keeping multiple isolated app modules on one existing database saves duplicating schemas while keeping awake database hours consolidated.

Each rule inside a grant policy targets a schema and optional table under one of six explicit tiers:

| Grant tier | Schema visible | Row reads | Row writes | Intended workflow |
| --- | --- | --- | --- | --- |
| `hidden` | No | Denied | Denied | Sensitive payroll, HR, or tax tables left unseen by a collaborator or side tool |
| `schema_only` | Yes | Denied | Denied | Letting a coding agent write valid joins and types without seeing live rows |
| `read_filtered` | Yes | Column + `row_filter_sql` view | Denied | Exposing anonymized customer cohorts or lookup columns via a dedicated view |
| `append_only` | Yes | Denied | `rpc_functions` / insert path | Recording campaign events or form leads without reading existing rows |
| `write_scoped` | Yes | Explicit grant scope | Scoped mutations / `rpc_functions` | Updating campaign lead state or inserting conversion records safely |
| `schema_owner` | Yes | Full owned schema | DML via grant role; DDL via workspace migrations | Letting a marketing app own its own `marketing` schema without owning `public` |

### Schema-only agent introspection without row exposure

When a colleague asks Claude Code, Cursor, or Codex to build a new marketing analytics module on top of a core Postgres database, the agent needs exact column names, foreign-key references, and enum types to generate valid migrations and SQL queries. Giving a collaborator live database credentials exposes salary and invoice rows; sending manual schema exports goes stale overnight.

A `schema_only` rule on core tables—paired with `schema_owner` on an isolated `marketing` schema and `hidden` on sensitive finance tables—lets the assistant inspect structure cleanly via `ohmyhost database grant schema` without fetching live rows:

```sh
ohmyhost database grant create \
  --project 01M89RKQQ52QE5BX18DVSAH5VE \
  --environment prod \
  --name marketing-funnel-grant \
  --owned-schema marketing \
  --policy-json '{
    "rules": [
      { "schema": "public", "table": "salaries", "tier": "hidden" },
      { "schema": "public", "table": "invoices", "tier": "hidden" },
      {
        "schema": "public",
        "table": "customers",
        "tier": "read_filtered",
        "columns": ["id", "company_name", "plan"],
        "row_filter_sql": "is_active = true",
        "allow_references": true
      },
      { "schema": "marketing", "table": null, "tier": "schema_owner" }
    ]
  }' \
  --json

ohmyhost database grant schema \
  --project 01M89RKQQ52QE5BX18DVSAH5VE \
  --environment prod \
  --grant 01JEXAMPLEGRANT0000000001 \
  --json
```

Notice `allow_references: true` on `public.customers` combined with `read_filtered` on three non-sensitive columns: new marketing conversion tables can establish real foreign keys against `public.customers(id)` inside PostgreSQL while `public.salaries` and `public.invoices` stay completely excluded (`hidden`) from both runtime queries and schema discovery.

### Scoped keys (`omh_dgk_*`) and multi-app runtime bindings

Once your schema layout looks right in Dev, bind a grant directly to a secondary Worker with `ohmyhost database grant bind` or mint a scoped key (`omh_dgk_*`) for controlled `mode: "query"` queries (`mode: "migrate"` is disabled on scoped keys; apply DDL for an `owned_schema` through reviewed workspace migrations). Minting grant keys and executing raw `omh_dgk_*` queries stay restricted from unprivileged model prompts so keys remain strictly server-side credentials.

```sh
ohmyhost database grant bind \
  --project 01M89RKQQ52QE5BX18DVSAH5VE \
  --environment dev \
  --grant 01JEXAMPLEGRANT0000000001 \
  --json

ohmyhost database grant key-create \
  --project 01M89RKQQ52QE5BX18DVSAH5VE \
  --environment dev \
  --grant 01JEXAMPLEGRANT0000000001 \
  --name marketing-worker-dev \
  --expires-at 2027-03-01T00:00:00Z \
  --json
```

Inspect active grant bindings and verify policy rules directly before promoting to production:

```json
{
  "grantName": "marketing-funnel-grant",
  "ownedSchema": "marketing",
  "rules": [
    { "schema": "public", "table": "salaries", "tier": "hidden" },
    { "schema": "public", "table": "customers", "tier": "read_filtered" },
    { "schema": "marketing", "table": null, "tier": "schema_owner" }
  ]
}
```

Ask your coding agent to split a new feature module out cleanly without touching payroll tables:

```text
Audit this project's Postgres tables and prepare a Scoped Database Grant policy
that keeps payroll and invoice tables hidden, exposes public.customers as
read_filtered on non-sensitive identifier columns with foreign-key references
enabled, and grants schema_owner on a dedicated marketing schema in Dev. Show the
policy rules and verify schema output before binding anything to Prod.
```

Complete schema syntax, key expiration controls, and REST routes are documented in [Scoped Database Grants](https://docs.ohmyho.st/database-grants) and pair directly with versioned SQL deployments in [Migrations](https://docs.ohmyho.st/migrations) and [Secrets](https://docs.ohmyho.st/secrets).

## Plan availability and boundaries in one place

Every feature described here follows explicit workspace rules:

- **Free workspaces ({{ number plan.freeCredits }} monthly credits):** Include Scoped Database Grants across Postgres environments, schema inspection output, scoped runtime bindings, and Dev/Prod `check.omh.st` previews. Company Login, Cloudflare Zero Trust policy sync, signed onboarding webhooks, and custom hostname Access locking require a Paid workspace and return HTTP `402` (`paid_plan_required`) on Free accounts.
- **Paid workspaces ({{ usd plan.paidUsd }}/month, {{ number plan.paidCredits }} monthly credits):** Include Company Login with BYO Cloudflare Zero Trust, `block_default_host` enforcement, onboarding bundles, Workspace Portal sessions, and custom hostnames metered at {{ credits unit.customHostnameMonth }} per month.
- **External identity custody:** ohmyho.st validates the audience, team domain, and access grants you configure for your Cloudflare Zero Trust organization rather than provisioning DNS zones or creating SSO accounts inside Cloudflare on your behalf. Public end-user authentication remains separate under [Application Auth](https://docs.ohmyho.st/application-auth).
- **Direct access hygiene:** Temporary interactive database credentials created through `ohmyhost database access create` follow role permissions; keep `database grant key-create` and raw `omh_dgk_*` execution inside owner terminals or runtime secrets rather than agent chat logs.

## Verifying the full stack in minutes

After enabling Company Login on Paid or binding a Scoped Database Grant on Free or Paid, run three checks before inviting teammates:

1. Request your `.check.omh.st` default URL anonymously after turning on `block_default_host` and confirm bypass attempts fail closed.
2. Open your custom domain in a clean private browser window, authenticate with Cloudflare Access, and confirm authorized routes succeed while excluded groups receive HTTP `403`.
3. Run `ohmyhost database grant query --sql "SELECT * FROM public_customers_view LIMIT 5" --mode query --grant-key "$OMH_DGK"` in your terminal and confirm allowed columns return while querying a `hidden` payroll or invoice table fails closed.

From there, internal tools share identity at the edge and narrow data access by schema and column without splitting one core Postgres cluster into dozens of hard-to-sync copies. Pair this setup with [outbound telemetry and availability monitoring](/blog/outbound-telemetry-and-availability-monitoring) and [post-quantum TLS 1.3 transport security](/blog/post-quantum-security-on-ohmyho-st) to audit every login transition and database boundary across Dev and Prod.
