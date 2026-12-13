# Astro Hosting for Static Websites and Cloudflare SSR

Host static Astro websites and server-side rendered applications on OhMyHost. Your coding agent inspects the repository, builds an isolated Dev preview, verifies rendered routes and interactive islands, and promotes that exact tested artifact to Production. Astro SSR runs on Cloudflare Workers through the official Cloudflare adapter, without a custom Dockerfile or manual infrastructure setup.

Start with {{ number plan.freeCredits }} free credits. The Paid plan costs {{ usd plan.paidUsd }} per month before taxes and grants {{ number plan.paidCredits }} monthly credits shared across your projects. Builds, requests, and optional services draw from that balance; see [Astro hosting pricing](/pricing).

[Deploy your Astro site](https://docs.ohmyho.st/quickstart) · [Read the Astro configuration guide](https://docs.ohmyho.st/frameworks/astro)

## A live Astro site: sebmer.com

[Seb Builds](https://sebmer.com) runs on OhMyHost Astro hosting. We migrated the original Next.js site to static Astro while preserving its project pages, essays, build logs, feeds, public JSON endpoints, and URL structure. Before promoting the Dev build to Production, we verified the generated HTML pages, metadata tags, images, and browser theme controls against the live preview.

The [Astro migration source repository](https://github.com/sebmer-com/sebbuilds/tree/ohmyhost-poc-astro) is public and shows the content pipeline and static build output behind that deployment. A separate hosted SSR test application validates request-time pages, Astro middleware, an API endpoint, pre-rendered hybrid routes, and an interactive React island. Together, those benchmarks cover both static asset delivery and Worker-backed rendering.

## Static Astro Hosting or Server-Side Rendering?

| Rendering Mode | Best Suited For | What OhMyHost Deploys |
| --- | --- | --- |
| Static Astro site | Blogs, documentation, portfolios, and marketing sites updated on publish | Pre-built HTML, CSS, images, and client scripts served from `dist/` |
| Astro SSR | Pages or API endpoints that read headers, cookies, or request state | A Cloudflare Worker built with `@astrojs/cloudflare` plus static assets from `dist/client/` |
| Hybrid SSR with pre-rendered pages | Sites mixing public content with dynamic routes | Static files for pre-rendered routes and a Worker for on-demand routes |

Adding an interactive React, Vue, or Svelte island does not require full SSR. Astro renders the surrounding page at build time and hydrates only that component in the browser. Choose server-side rendering only when a route or endpoint genuinely depends on incoming request context, session state, or live database queries.

Keep your existing rendering mode when moving from another host. Running a local preflight inspection validates your `astro.config` file, lockfile, and framework version before uploading anything, reporting the detected runtime mode alongside any configuration blockers.

```sh
ohmyhost init --dry-run --json
```

For an SSR project using the official Cloudflare adapter, keep the standard `src/` layout and configure `astro.config.mjs` with `output: "server"`, sessions disabled, and passthrough image handling:

```js
import cloudflare from "@astrojs/cloudflare";
import { defineConfig } from "astro/config";

export default defineConfig({
  output: "server",
  adapter: cloudflare({
    imageService: "passthrough",
  }),
  session: false,
});
```

## How to host an Astro website

Work from an existing GitHub connection or a managed source snapshot. Your coding agent can inspect a local checkout, resolve any adapter or dependency blockers, and deploy the verified commit without leaving your terminal.

1. **Inspect the repository.** Run `ohmyhost init --dry-run --json` to verify the Astro rendering mode, package manager lockfile, dependency versions, and required runtime services before creating a build plan.
2. **Prepare the configuration.** Confirm static output uses `astro build` into `dist/`, or configure `@astrojs/cloudflare` for SSR with passthrough images and sessions disabled.
3. **Build an isolated Dev preview.** Confirm the deployment plan for the chosen commit or source version and build it in Dev, which stays private by default via a reusable owner share link.
4. **Verify routes and interactive islands.** Check nested pages, feeds, metadata, and client-side hydration; for SSR projects, exercise dynamic routes, middleware redirects, and API endpoints.
5. **Promote to Production and connect your domain.** Promote the verified Dev artifact directly to Production without rebuilding, then plan and apply your custom domain once Production responds cleanly.

Paste this prompt into the coding agent working on your repository:

```text
{{ prompt }}
```

The deployment plan shows the exact source revision and resource changes before anything runs. Because OhMyHost builds standard Astro output directly from your repository, you never maintain a custom `Dockerfile` or manual Wrangler deployment pipeline.

## Astro Hosting Prices

The Free plan starts with {{ number plan.freeCredits }} monthly credits and a generated `<three-words>.check.omh.st` project address. The Paid plan costs {{ usd plan.paidUsd }} per month before taxes and provides {{ number plan.paidCredits }} monthly credits shared across every project in your workspace. Usage beyond that allowance draws from top-up credits; monthly plan credits expire at the end of each billing cycle and do not roll over.

Builds, deployed Worker scripts, incoming requests, and optional Postgres, object storage, or transactional email services are metered at published rates. A static blog and a high-traffic SSR application can share one workspace balance while consuming very different resources.

On the Paid plan, you can attach any custom domain without platform branding. Projects on the Free plan can also use a customer-owned domain at no domain-credit charge as long as the project keeps the "Powered by ohmyho.st" badge enabled. Review the [current pricing](/pricing) and the [detailed hosting cost breakdown](/pricing/breakdown) to estimate your monthly workload.

## Astro SSR Compatibility and Limits

Server-side rendering runs through `@astrojs/cloudflare` inside Cloudflare Workers, so request-time dependencies must be Worker-compatible. A package that works inside Node.js during a static build can fail at runtime if it expects Node filesystem APIs or native binaries during SSR requests.

Keep Astro's default source and output directories (`src/` and `dist/` for static, `dist/client/` for SSR). Disable native KV-backed Astro sessions (`session: false`) and use `imageService: "passthrough"` for SSR builds. Customer-defined Cloudflare bindings, provider cache integrations, and Cloudflare Images transforms are outside this managed integration's scope. See the [Astro Deployment Guide](https://docs.ohmyho.st/frameworks/astro) for exact version minimums and supported flags.

Your site keeps its existing authentication provider—whether Better Auth, WorkOS AuthKit, Supabase, or another OAuth flow. Optional managed Postgres, file storage, and transactional email services follow their own runtime contracts, so verify login, protected reads, and writes in Dev before promoting.

## Questions About Astro Hosting

### Is Astro free to use?

Yes. Astro is free and open source under the [MIT License](https://github.com/withastro/astro/blob/main/LICENSE). Hosting is billed separately on OhMyHost: every account starts with {{ number plan.freeCredits }} free monthly credits, and builds, requests, and optional backend services draw from that balance as explained on the [pricing page](/pricing).

### Can I host a static Astro website without a database?

Yes. Static Astro sites publish straight from generated HTML and assets in `dist/` with no database required. Blogs, portfolios, and documentation sites can read all Markdown or JSON content at build time and only add Postgres later if user accounts or dynamic writes are introduced.

### Is Astro only for static websites?

No. Astro supports static builds, full SSR, and hybrid sites where selected routes pre-render while others run on demand. On OhMyHost, request-driven pages, middleware, and API endpoints execute on Cloudflare Workers via the official Astro adapter, and client-side islands remain interactive in both modes.

### Can I choose EU hosting for an Astro project?

Yes. Select the EU project region when creating the project. New EU projects run their builds, databases, and new file storage in the EU, and you can inspect the active database configuration at any time to confirm its compute region. The Customer API cannot move an existing project's region after creation, while static assets travel over Cloudflare's global edge network and transactional email sends through the U.S. mail pipeline. See the [Hosting Region Guide](https://docs.ohmyho.st/environments#choose-a-hosting-region-once) for full scope details.

### Can I test an Astro deployment before it goes live?

Yes. Every change builds to an isolated Dev environment first. Once you verify routes, islands, and backend calls on the Dev preview, OhMyHost promotes that exact tested artifact to Production without running a second build, ensuring visitors receive the identical bytes you tested.

### Which Astro hosting provider should I choose?

Choose OhMyHost if you want your coding agent to inspect the repository, build Dev previews, and promote verified artifacts to Production under one workspace balance. If you want raw Wrangler bindings, KV sessions, or custom Cloudflare infrastructure controls, compare options in [The Best Astro Hosts for 2027](/blog/best-astro-hosting-2027).

[Deploy Astro on OhMyHost](https://docs.ohmyho.st/quickstart) · [Check the Astro setup](https://docs.ohmyho.st/frameworks/astro)

Other frameworks: [Next.js](/frameworks/nextjs) · [Vite and React](/frameworks/vite) · [TanStack Start](/frameworks/tanstack)
