# How to Host a Claude Artifact on Your Own Domain

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · Published November 1, 2026 · Updated December 13, 2026

To put a Claude artifact on your own domain, export its source into a Vite project, split inline scripts and styles into dedicated files, deploy a Dev preview through your coding agent, and promote the tested build to Prod. A `claude.ai` share link is only a chat preview—not a standalone site under your domain.

You can kick off the conversion in the same Claude session with one prompt:

```text
Turn the artifact above into a Vite project. Move every inline script and inline style into its own file, keep the layout and behavior unchanged, and list the created files.
Then read https://ohmyho.st/llms.txt and the get-started Skill, create the project on ohmyhost, build it in Dev, and return the preview URL. Ask me before promoting to Prod or attaching a custom domain.
```

This guide explains what a Claude artifact share link covers, what changes when the code leaves `claude.ai`, and which built-in artifact features need real backend equivalents once you self-host.

## What a Claude artifact link actually provides

In Claude's Help docs, an artifact is a standalone output—such as a UI prototype, dashboard, presentation, or interactive utility—rendered beside the chat where you can iterate on it or share it.

Artifacts start private. Depending on your Claude plan, you can share a link, send email invitations, or publish within a Team or Enterprise workspace. According to Claude Help, link sharing is available on Pro, Max, Ultra, and Team plans, while older published chat artifacts remain accessible on the Free tier.

<figure class="fig"><a href="/shots/claude-help-share-artifacts.png" target="_blank" rel="noopener" aria-label="Open full-size screenshot of the Claude help page on sharing artifacts"><img src="/shots/claude-help-share-artifacts.png" alt="Claude help page 'Share artifacts' with a table of sharing options by plan" width="1280" height="900" loading="lazy" decoding="async"></a><figcaption>The Claude Help page lists how an artifact can be shared for each plan. Screenshot from November 1, 2026.</figcaption></figure>

Every built-in sharing path stays hosted on `claude.ai`, and most shared artifacts require visitors to sign in with a Claude account (older published chat artifacts are the main exception). Built-in sharing never maps to your own domain or runs your own backend routes.

## What changes when you move to your own domain

Once deployed to your own host, the page becomes a standard web application: anyone can visit without a Claude account, you control the hostname, and you own the backend routes and secrets. In exchange, you take responsibility for the structure and runtime rules that `claude.ai` handled invisibly inside its sandbox.

<figure class="fig"><a href="/images/claude-artifact-to-own-domain.png" target="_blank" rel="noopener" aria-label="Open full-size diagram of the steps from Claude artifact to your own domain"><img src="/images/claude-artifact-to-own-domain.png" alt="Diagram: A Claude artifact is turned into a project via an agent, tested in Dev, and published in Prod under your domain" width="1200" height="675" fetchpriority="high" decoding="async"></a><figcaption>The code leaves claude.ai, becomes a project, and runs first in Dev and then under your domain.</figcaption></figure>

Most artifacts ship as a single self-contained HTML file with inline `<style>` and `<script>` tags and CDN imports. That single-file pattern fails strict Content Security Policy rules on production hosts: as documented in the [Vite and React hosting guide](/frameworks/vite), ohmyhost forbids inline scripts and inline styles and requires external browser origins to be explicitly declared. Splitting the HTML file into modular assets resolves this before the first build:

```sh
artifact-app/
  package.json
  index.html
  src/
    main.ts
    styles.css
```

```json
{
  "name": "artifact-app",
  "private": true,
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "devDependencies": {
    "vite": "^6.0.0"
  }
}
```

## Five steps from artifact to custom domain

1. **Extract the source.** Copy the artifact code or download the HTML file directly from the artifact pane. If your Claude session already has the ohmyhost connector enabled, your agent can create the project directly without a manual download.
2. **Move scripts and styles into external files.** Extract every `<script>` and `<style>` block into `src/` files imported by `index.html`, keeping markup and visual styling identical.
3. **Audit external dependencies.** Check every third-party font, icon set, script CDN, or image URL so they are either bundled via npm or declared in your allowed browser origins.
4. **Verify in Dev.** Follow the [quickstart guide](https://docs.ohmyho.st/quickstart) to build and deploy to Dev, then click through interactive states and hard-reload any sub-route.
5. **Promote and attach your domain.** Once the Dev preview behaves as expected, promote that exact build to Prod and bind your hostname.

If you prefer working from a local editor such as Cursor, Claude Code, or Codex, save the downloaded file as `artifact.html` and run:

```text
Read https://ohmyho.st/llms.txt and the get-started Skill. Turn artifact.html in this directory into a Vite project, moving every inline script and inline style into separate files while keeping the UI identical.
Run a production build, deploy it to Dev on ohmyhost, and return the preview URL along with every external origin the page loads. Ask before promoting to Prod or connecting a domain.
```

## Features that stay behind on claude.ai

An interactive artifact can rely on Claude-hosted capabilities that do not exist in a standalone browser bundle. Spot those dependencies before you replace the share link.

<figure class="fig"><a href="/images/claude-artifact-what-stays-behind.png" target="_blank" rel="noopener" aria-label="Open full-size diagram of artifact functions that need to be replaced during migration"><img src="/images/claude-artifact-what-stays-behind.png" alt="Diagram: Storage, Claude calls, and sharing are only available on claude.ai; the database, secrets, and custom server routes belong to the project" width="1200" height="675" loading="lazy" decoding="async"></a><figcaption>A project replaces what was built into the artifact with its own building blocks.</figcaption></figure>

- **Artifact storage.** Claude's built-in storage API holds text values up to 20 MB per artifact, split between private per-user state and shared state. None of that data migrates automatically when you copy the code; a standalone site needs its own database—such as managed Postgres—if state must persist across sessions.
- **Embedded Claude API calls.** Inside `claude.ai`, an artifact can invoke Claude directly under the signed-in visitor's Anthropic session. On your own domain, visitors do not carry a Claude session, so any LLM call must move behind a server route using your own API key stored as a runtime secret.
- **Connected external apps.** Per-user OAuth connections managed inside Claude artifacts stay bound to `claude.ai`. Each external integration needs its own server-side auth or API setup once self-hosted.

<figure class="fig"><a href="/shots/claude-help-store-data.png" target="_blank" rel="noopener" aria-label="Open full-size screenshot of the Claude Help page on storage and connected apps"><img src="/shots/claude-help-store-data.png" alt="Claude help page with the sections 'Connect your apps to an artifact' and 'Store data in an artifact'" width="1280" height="900" loading="lazy" decoding="async"></a><figcaption>The Claude Help describes storage and connected apps as features of the artifact. Screenshot from November 1, 2026.</figcaption></figure>

- **Unpublishing risk.** Your `claude.ai` link continues working independently after migration. However, Claude warns that unpublishing an older chat artifact permanently deletes its stored data and prevents republishing—keep it intact until your standalone site is live and backed up.

## Adding a server companion when the artifact needs backend logic

Purely static calculators, landing pages, and client-side tools need only the Vite bundle. The moment your app stores records, proxies an AI API, or sends emails, add a server companion serving `/api/*` routes on the same origin, with API keys kept in server runtime secrets rather than browser code.

Before modifying anything, ask your agent to audit what the artifact relies on:

```text
Inspect the artifact source in this project. List every feature that depends on claude.ai internals: built-in storage, Claude API calls, connected apps, or share-only assumptions.
For each item, explain what the standalone site needs instead and which parts require server routes. Do not change code yet.
```

## Inspecting someone else's artifact before hosting it

You can adapt another person's shared artifact by copying its code into a new session and asking your agent to refactor it. Because Claude warns to only run code from authors you trust, treat imported artifact HTML like untrusted third-party code: before deploying it under your domain, have your agent list every external script URL, form action, and outbound `fetch` endpoint in the file.

## FAQ

### How much does it cost to host a converted artifact?

The Free plan includes {{ number plan.freeCredits }} credits per UTC month, which covers static builds and light traffic. Adding managed Postgres, server functions, or transactional email draws from the same balance based on usage; ask your agent to estimate consumption before publishing.

### Will built-in Claude calls inside an artifact keep working on my domain?

No. On `claude.ai`, those calls authenticate through the visitor's Claude account. On your own domain, your agent must move the call to a server route backed by your own API key stored as a private runtime secret.

### Does hosting on my own domain break the original claude.ai link?

No. The `claude.ai` share link stays active as long as you do not unpublish or revoke it, though edits made in each place evolve separately from that point on.

### Do I need to write code myself to migrate an artifact?

No. You test the Dev preview, verify the behavior, and approve the move to Prod while your agent handles extracting assets, building, configuring routes, and deploying.

## Hand the migration to your agent

Once your artifact works in Dev, decide whether to launch on the platform hostname first or bind your custom domain right away. If you are migrating a multi-file app rather than a single-file artifact, check [hosting a Lovable app after export](/blog/host-a-lovable-app-after-export) or read [using your own coding agent as a Lovable alternative](/blog/lovable-alternative-bring-your-own-llm). Technical CSP and asset rules for static sites are covered in the [Vite and React hosting guide](/frameworks/vite).
