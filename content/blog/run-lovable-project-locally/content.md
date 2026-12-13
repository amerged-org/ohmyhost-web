# How to Run a Lovable Project Locally

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · Published October 21, 2026 · Updated December 13, 2026

To run a Lovable project on your own machine, sync the project to GitHub and ask your coding agent—such as Codex, Claude Code, or Cursor—to clone the repository, install dependencies, and boot the dev server. Opening the local URL shows your UI running locally, while authentication, Postgres data, and file uploads still point to hosted services unless you configure local replacements.

Start with a quick prompt once the repo is synced:

```text
Start my Lovable project from [GitHub URL] locally.
```

Then check where login redirects and data writes actually land. A page rendering on `localhost` does not mean its database or file storage moved onto your laptop. Projects on Lovable Cloud keep their data in Lovable, while projects wired to your own Supabase instance still read and write there. If you want isolated test data, have your agent set up a local development database or point `.env.local` at a staging project; if you want to migrate data out permanently, see [how to move out of Lovable Cloud](/blog/move-out-of-lovable-cloud).

This guide focuses on day-to-day local development in your own editor, whether or not you move hosting later. If you still need to push the code to GitHub, start with [how to export Lovable code to GitHub](/blog/how-to-export-lovable-code-to-github).

<nav aria-label="On this page" style="display:block;height:auto"><p><strong>On this page</strong></p><ul><li><a href="#check-the-project">What stays in the cloud</a></li><li><a href="#clone-and-install">Clone the Lovable project</a></li><li><a href="#local-environment">Set up environment variables</a></li><li><a href="#start-and-test">Start and test the app</a></li><li><a href="#troubleshooting">Troubleshoot common localhost errors</a></li><li><a href="#local-development-faq">FAQ on local development</a></li></ul></nav>

<div id="check-the-project"></div>

## What stays in the cloud

Think of your exported app as a local frontend talking to hosted APIs. Your laptop serves the Vite or TanStack Start bundle, while authentication callbacks, SQL queries, storage uploads, and edge functions still execute wherever your environment config points them. Checking those targets prevents a test button click from emailing real customers or mutating live rows.

<figure class="fig"><a href="/images/lovable-local-development-map.png" target="_blank" rel="noopener" aria-label="Open the full-size local development diagram"><img src="/images/lovable-local-development-map.png" alt="Diagram showing how to run a Lovable project locally while keeping authentication, the database, and files hosted" width="1200" height="675" fetchpriority="high" decoding="async"></a><figcaption>When the app runs locally, the location where your code runs changes. Connected services require their own development environment if you want isolated test data.</figcaption></figure>

Before running anything that writes records, inspect three details:

- The exact repository and branch synced in Lovable.
- Which database and storage project the environment variables target.
- Which routes call hosted Edge Functions, AI gateways, or external webhooks.

```text
Audit which parts of this repository run locally and which reach hosted
services. List the database, auth provider, storage buckets, server functions,
and AI calls. Flag any setting pointing at production and explain what is
missing for an isolated local dev environment.
```

A Git branch isolates code commits, never database tables. If `.env` carries production URLs and anon keys, running locally still hits live records—a boundary Lovable notes in its [IDE local development docs](https://docs.lovable.dev/integrations/git-sync-overview#work-locally-in-your-ide).

<div id="clone-and-install"></div>

## Clone the Lovable project

Open your project's Git settings in Lovable and record the repository URL, active branch, and sync status. Use your own project's HTTPS or SSH clone URL rather than the example in the screenshot.

<figure class="fig"><a href="/shots/lovable-export-github-connected.png" target="_blank" rel="noopener" aria-label="Open full-size screenshot of the Lovable repository connection"><img src="/shots/lovable-export-github-connected.png" alt="Lovable repository settings showing the selected branch, connection status, GitHub sync status, and HTTPS clone address" width="1794" height="1094" loading="lazy" decoding="async"></a><figcaption>Check the branch and sync status, then copy your project’s clone address. Screenshot from our existing export guide.</figcaption></figure>

```text
Clone my Lovable project from [GitHub URL] using branch [source branch].
Create a new local working branch, open the repo, list what is needed to
boot locally, and tell me which backend target it is configured to hit.
```

If you prefer running the clone commands directly, confirm Git works (`git --version`) and pull the exact branch synced by Lovable:

```sh
git clone --branch YOUR-SOURCE-BRANCH https://github.com/YOUR-ACCOUNT/YOUR-REPOSITORY.git
cd YOUR-REPOSITORY
git switch -c local-development
git status
```

Passing `--branch` explicitly matters when Lovable syncs a branch other than the repository default. Private repositories use your local GitHub CLI or credential manager (see [GitHub's cloning docs](https://docs.github.com/en/repositories/creating-and-managing-repositories/cloning-a-repository)). Once open, verify one visible UI change from your latest Lovable session is present so you know you are working on the right commit.

<div id="start-and-test"></div>

## Install dependencies and boot the dev server

Let your agent inspect `package.json` and lockfiles (`package-lock.json`, `pnpm-lock.yaml`, or `bun.lock`) so it uses the package manager the project already expects rather than mixing lockfiles.

<div id="local-environment"></div>

Before booting the server, check `.env` and `.env.local`. Never paste secret keys into chat prompts or commit `.env.local` to GitHub. Review [Vite's env guide](https://vite.dev/guide/env-and-mode) to remember which prefixes ship to browser code:

```env
VITE_SUPABASE_URL=https://your-dev-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_dev_key
SUPABASE_SERVICE_ROLE_KEY=keep-in-local-untracked-env-only
```

Ask your agent to install dependencies, verify variables, and start the dev server:

```text
Start this project locally. Check README and package.json, use the existing
package manager, and install dependencies. List required environment variable
names and which backend they point to; if any are missing, tell me where to
enter them privately without printing values.
Return the localhost URL, then check login, a protected route, a test record
read/write against a development backend, and uploads if present. Report what
passed and what remains blocked.
```

Open the localhost URL in your browser and exercise real user flows: sign in, visit a protected route, hard-reload that route, create a test row, and upload a file if your app handles media. Also run a production build check (`npm run build` or `pnpm build`) once the dev server works—the dev server skips bundling steps that can fail during a real build.

### When local login redirects back to the live app

If clicking Sign In on `http://localhost:5173` drops you onto your published domain after OAuth, your auth provider's redirect URL or site URL still points only to production.

```text
Signing in from localhost redirects me to [the URL you land on]. Diagnose why.
Inspect the auth provider configuration, requested redirectTo parameter, and
allowed callback URLs. Update the local setup without breaking production
sign-in, then re-test login, page reload, and logout.
```

Check the right dashboard for your setup—Lovable Cloud auth settings live in a different place than a standalone Supabase project (see [Lovable's Supabase integration docs](https://docs.lovable.dev/integrations/supabase)). In Supabase Auth, both the localhost redirect URL must be on the allowlist and the client must pass it without replacing your live Site URL, as explained in [Supabase's redirect URL guide](https://supabase.com/docs/guides/auth/redirect-urls). Test again in a fresh incognito window so stale cookies do not hide broken redirects.

<div id="troubleshooting"></div>

## Troubleshoot common localhost errors

Share the exact browser console error or terminal stack trace along with the click that triggered it—there is no need to diagnose it first.

| Symptom | What to ask your agent to inspect |
| --- | --- |
| Dev server refuses to start | Missing Node version, lockfile mismatch, or `package.json` scripts |
| Blank white page at `localhost` | First uncaught browser console exception and missing `VITE_` variables |
| Empty lists or missing data | Target backend URL, signed-in session state, and RLS policies |
| Login jumps to the live site | OAuth redirect allowlist and client `redirectTo` callback origin |
| AI route fails locally | Whether a Lovable-managed connector needs a standalone API key |
| Local edit hits production rows | `.env` / `.env.local` targets; stop writes and point to a dev backend |

```text
I ran [action] at [local URL] expecting [expected result], and got
[exact error or screenshot]. Find the root cause, explain it briefly, apply
the smallest fix without altering unrelated config, and re-test the flow.
```

Keep Lovable's [IDE development caveats](https://docs.lovable.dev/integrations/git-sync-overview#work-locally-in-your-ide) in mind: Lovable-managed AI keys and connector gateways in TanStack Start apps are not exported to your laptop, and older Vite apps may still invoke hosted Edge Functions. Inspect what a failing route calls before letting an agent rewrite working backend logic.

## Review and push local changes back to GitHub

Once your local edits behave cleanly, inspect the diff before committing or pushing so local `.env` files never sneak into Git:

```sh
git status
git diff
```

```text
Show me every file changed while getting the app running locally, confirming
that no secrets or .env.local files are tracked. Commit the reviewed edits to
our working branch, explain how it relates to Lovable's synced branch, and
ask before merging into the shared branch or deploying.
```

Remember that Lovable reads from the single branch configured in its Git connection. Edits committed to `local-development` stay invisible in Lovable's preview until you merge them into the synced branch, and pushing commits to GitHub never auto-deploys live production hosting ([Lovable Git Sync overview](https://docs.lovable.dev/integrations/git-sync-overview)). Coordinate with teammates editing in Lovable so you do not overwrite each other on the same branch.

<div id="local-development-faq"></div>

## FAQ

### Does running a Lovable project locally cost anything?

Running the frontend dev server on your computer is free. However, external services the app calls—databases, runtime AI APIs, file storage, or email providers—keep billing under their own plans.

### Does localhost mean the app works offline?

No. `localhost` only serves the frontend bundle from your machine. Sign-in callbacks, database queries, and third-party APIs still require internet access unless you replace them with local containers or mocks.

### Do I need to migrate my database before coding locally?

No. You can inspect and edit UI or client logic locally against a development backend first, then treat production data migration as its own dedicated step. When you are ready for that move, use [how to move out of Lovable Cloud](/blog/move-out-of-lovable-cloud).

## Choose your next step

Now that the project builds and runs locally, you can keep iterating in your editor and syncing via GitHub, or deploy a Dev preview to ohmyhost when you want a shareable URL outside Lovable.

```text
I want to deploy this app to ohmyhost. Read https://docs.ohmyho.st/quickstart
and follow the current deployment skill. Reuse an existing project binding if
one exists, list required changes, and verify which backend services stay
external. Deploy to Dev and return the preview URL; ask before promoting to
Prod or attaching a domain.
```

For the complete deployment and domain cutover sequence, read [hosting a Lovable app after export](/blog/host-a-lovable-app-after-export). Still weighing whether to keep Lovable's browser editor vs. local coding agents? Read [using your own coding agent as a Lovable alternative](/blog/lovable-alternative-bring-your-own-llm).
