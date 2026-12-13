# Hosting TanStack Start: Static Mode and Edge Mode

Host TanStack Start applications on OhMyHost in either Static mode or Edge mode. Static mode pre-renders routes at build time with no server runtime required, while Edge mode executes server routes, loaders, and server functions on Cloudflare Workers. Your coding agent builds an isolated Dev preview and promotes the verified artifact to Production once checks pass.

Start with {{ number plan.freeCredits }} free credits. The Paid plan costs {{ usd plan.paidUsd }} per month before taxes and includes {{ number plan.paidCredits }} monthly credits across all projects. Builds, requests, and optional backend services draw from that balance; see [Pricing](/pricing).

[Read the TanStack guide in the documentation](https://docs.ohmyho.st/frameworks/tanstack) · [Open the sample repository](https://github.com/amerged-org/ohmyhost-framework-examples/tree/main/tanstack-start)

## What We Verified in the Sample Repository

The [public TanStack Start example](https://github.com/amerged-org/ohmyhost-framework-examples/tree/main/tanstack-start) is a TanStack Start `1.169` application with two routes configured in Static mode.

| Check | Observed Result | How to Reproduce |
| --- | --- | --- |
| Local production build | Pre-rendered `/` and `/about` cleanly | Run `pnpm run build` inside `tanstack-start/` |
| `ohmyhost init --root tanstack-start --dry-run --json` | Status `analyzed`, framework `tanstack-start`, version approved, zero blockers, runtime `static`, output `dist/client` | Run locally offline without signing in |
| Edge mode runtime | **Not exercised in this sample.** This fixture targets Static mode only | See the guide for Edge plugin order |
| Hosted Workers build and live URL | **Not run for this sample.** Actual hosted builds run on OhMyHost | No live sample URL is claimed |

## Static Mode or Edge Mode

| Mode | Best Suited For | Vite Plugin Configuration |
| --- | --- | --- |
| Static | Public pages and marketing sites that can be pre-rendered ahead of time | `tanstackStart({ prerender: { enabled: true } })` without the Cloudflare plugin |
| Edge | Server routes, authenticated loaders, and server functions executed per request | `cloudflare({ viteEnvironment: { name: "ssr" } })` placed before `tanstackStart()` |

Import `tanstackStart` from `@tanstack/react-start/plugin/vite`. For Static mode, the entire `vite.config.ts` stays concise:

```ts
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [tanstackStart({ prerender: { enabled: true } }), react()],
});
```

When switching to Edge mode, place `cloudflare({ viteEnvironment: { name: "ssr" } })` ahead of `tanstackStart()` in the `plugins` array so Vite builds both the Worker SSR bundle and client assets into the expected output structure.

## How to host a TanStack Start app

1. **Inspect the repository.** Run `ohmyhost init --dry-run --json` in the project directory. It detects `tanstack-start`, reports whether Static or Edge mode is configured, and lists any blockers before uploading.
2. **Verify minimum framework versions.** Ensure your lockfile resolves TanStack Start `1.168.60` or newer and Vite `5.4.6` or newer.
3. **Keep `vite build` as the build command.** You can chain a `tsc` typecheck step before or after `vite build` if your project checks types during build.
4. **Build and test in Dev.** Open the isolated Dev preview and test direct route loads, client-side navigation, data loaders, and server functions against your Dev environment.
5. **Promote to Production.** Promote the verified Dev build artifact directly to Production without rebuilding, then link your custom domain.

```sh
ohmyhost init --dry-run --json
```

Paste this prompt into the coding agent working on your repository:

```text
{{ prompt }}
```

## Platform Limits

These constraints are documented in the [TanStack Start guide](https://docs.ohmyho.st/frameworks/tanstack), reviewed on October 27, 2026:

- **Unknown paths return `404`.** Unlike a single-page [Vite and React app](/frameworks/vite) that falls back to `index.html`, TanStack Start serves an explicit `404` for unmatched routes.
- **TanStack Router or Query alone is not TanStack Start.** A client-side Vite app using `@tanstack/react-router` or `@tanstack/react-query` without `@tanstack/react-start` deploys under the standard Vite workflow instead.
- **Strict Content Security Policy.** Scripts and styles emitted during framework rendering receive the per-request nonce automatically; inline attributes, inline event handlers, or dynamically injected tags lacking that nonce are blocked by the browser.
- **Scheduled tasks run separately.** Cron or background jobs execute through `src/ohmyhost/worker.ts`, which the platform bundles alongside your framework output.
- **A clean local check is not a full verification.** Always exercise loaders, server functions, and database writes inside the Dev deployment before promoting to Production.

## Questions About TanStack Start Hosting

### Is my exported Lovable app TanStack Start?

Lovable projects created on or after May 13, 2026 may use TanStack Start instead of plain Vite. Open `package.json` and check for `@tanstack/react-start`: if it is listed, your app uses TanStack Start. Our [migration checklist after Lovable export](/blog/host-a-lovable-app-after-export) covers both stacks.

### Which rendering mode should I choose?

Choose Static mode when every page can be pre-rendered at build time and needs no server-side request context. Choose Edge mode whenever routes read cookies or headers, loaders query private data, or clients call server functions.

### Is the TanStack Start sample running on a live URL?

No. We maintain the sample repository as an offline build and preflight fixture rather than a live deployed site, so this page links directly to the source code.

### Is TanStack Start free to use?

Yes. TanStack Start is open source under the MIT License. OhMyHost hosting is billed separately through your credit balance, starting with {{ number plan.freeCredits }} free monthly credits.

[Deploy TanStack Start on OhMyHost](https://docs.ohmyho.st/quickstart) · Other frameworks: [Astro](/frameworks/astro) · [Next.js](/frameworks/nextjs) · [Vite and React](/frameworks/vite)
