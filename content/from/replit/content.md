# Bring your Replit app here

Replit makes prototyping fast, but exporting a Repl leaves behind platform-only features: Replit's key-value store, Replit Auth, built-in object storage, the Secrets panel, and `.replit` runtime rules. Your coding agent bridges that gap by mapping what your application actually uses, swapping Replit-specific dependencies for portable code and managed services, and verifying everything in Dev before Production.

Hosting, managed Postgres, transactional email, and custom domains all draw from a single prepaid balance—{{ usd plan.paidUsd }} per month for {{ number plan.paidCredits }} credits across all projects, with no per-project fee.

## What stays behind inside Replit

- **Replit Key-Value Database.** Replit's built-in key-value store has no direct equivalent outside Replit. Moving off it means converting keys into relational tables inside managed Postgres and deciding what each key pattern represents—a schema step best designed intentionally with your agent and committed as SQL migrations.
- **Replit Auth.** Replit's built-in identity headers stop at Replit's edge. Replace them with a portable provider such as Better Auth, WorkOS AuthKit, or an existing OAuth provider. Because user password hashes cannot be exported from Replit Auth, existing accounts must sign in with OAuth or complete a password reset on first login.
- **Object Storage.** Files uploaded by users live outside your Git repository. Export those objects and copy them into OhMyHost file storage under the exact object keys your application expects.
- **`.replit` and `replit.nix` configuration.** Those files configure a Replit container rather than a portable production build. Replace them with standard framework conventions: an explicit `packageManager` field, a committed lockfile, and a deterministic build script in `package.json`.
- **Always-on container billing.** An always-on Repl bills by the hour even when nobody visits. On OhMyHost, deployed apps run on demand: a stored script uses about {{ credits unit.deployedScriptMonth }} per month, requests bill per invocation, and an inactive Postgres database pauses automatically after five minutes of inactivity with zero RAM charges while asleep.

## How to move your app from Replit

Paste this prompt into the coding agent working on your exported Replit repository:

```text
{{ prompt }}
```

1. **Inventory the exported repository.** Run `ohmyhost init --dry-run --json` to inspect the framework, app directory, package manager, dependencies, and platform blockers against your actual repository instead of guessing from a generic checklist.
2. **Replace Replit-only bindings with portable code.** Map key-value records into versioned Postgres migrations, wire up Better Auth, WorkOS AuthKit, or OAuth in [application authentication](https://docs.ohmyho.st/application-auth), copy stored user uploads into OhMyHost storage, and convert any background loops that assumed a continuously running process into request handlers or scheduled jobs.
3. **Configure environment secrets and database migrations.** Push your changes if using a GitHub source, or save a managed source snapshot through the [Deploy skill](/skills/ohmyhost-deploy/SKILL.md). Supply private keys via local stdin or the private remote input portal, and apply your SQL migrations against the Dev environment.
4. **Verify the isolated Dev preview.** Dev stays private by default behind an owner share link. Open the preview URL, sign in through your new auth flow, hit a protected route, perform a real database write, and inspect any outbound transactional emails.
5. **Promote to Production and attach a domain.** Once Dev passes every functional check, promote that exact tested build artifact to Production without rebuilding, then plan and verify your custom domain DNS record.

```sh
ohmyhost init --dry-run --json
```

## How much it costs on OhMyHost

A small application running its own managed Postgres database and sending transactional email uses roughly this per month:

{{ table workload.smallApp }}

Attaching an unbranded custom domain costs {{ shortRate domain.custom_hostname }} (about {{ credits unit.customHostnameMonth }} per month) and requires a Paid plan. Projects on the Free plan can also link a custom domain at zero domain-credit cost as long as the project keeps the "Powered by ohmyho.st" badge enabled. Wait until Production has a healthy active deployment before linking DNS; without a custom domain, every project already serves on `<three-words>.check.omh.st` at no extra charge.

If your workspace balance reaches zero, a seven-day grace period keeps paid services online while you top up. You can also configure a per-project monthly budget to pause new paid work before an unexpected traffic spike drains your balance.

## When you should stay on Replit

Stay on Replit if your workflow centers on its browser IDE, real-time multiplayer editing on the same machine, or a stateful process that must stay resident in memory between incoming requests. OhMyHost executes requests and scheduled jobs on demand rather than keeping an idle container running 24/7.

Migrate when your project has outgrown the sandbox: real users relying on uptime, relational data in Postgres, deliverable transactional email, and predictable usage-based billing across all of your projects.

[Migrating from Lovable](/from/lovable) · [Migrating from Bolt](/from/bolt) · [Cost Breakdown](/pricing/breakdown) · [Framework Guides](https://docs.ohmyho.st/frameworks/vite) · [Application Authentication](https://docs.ohmyho.st/application-auth)
