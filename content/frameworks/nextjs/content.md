# Next.js Hosting on Cloudflare Workers

Run standard Next.js App Router applications on Cloudflare Workers through OhMyHost. Your coding agent inspects the repository, builds an isolated Dev preview, verifies dynamic pages and route handlers, and promotes that exact tested artifact to Production. Because OhMyHost injects its own OpenNext adapter at build time, your repository needs no Wrangler config or OpenNext boilerplate.

Start with {{ number plan.freeCredits }} free credits. The Paid plan costs {{ usd plan.paidUsd }} per month before taxes and includes {{ number plan.paidCredits }} monthly credits across all projects. Builds and requests draw from that balance; see [Pricing](/pricing).

[Read the Next.js guide in the documentation](https://docs.ohmyho.st/frameworks/nextjs) · [Open the sample repository](https://github.com/amerged-org/ohmyhost-framework-examples/tree/main/nextjs)

## What We Verified in the Sample Repository

We maintain a minimal Next.js reference app in a [public example repository](https://github.com/amerged-org/ohmyhost-framework-examples/tree/main/nextjs). It pairs a server-rendered App Router page that reads incoming request context with a route handler at `/api/hello`.

| Check | Observed Result | How to Reproduce |
| --- | --- | --- |
| Local production build (`Next.js 16.4.3`) | Built cleanly; `/` and `/api/hello` marked dynamic | Run `pnpm run build` inside `nextjs/` |
| `ohmyhost init --root nextjs --dry-run --json` | Status `analyzed`, framework `nextjs`, version approved, zero blockers, requirement `nextjs-adapter` | Run locally offline without signing in |
| Hosted Workers build and live URL | **Not run for this sample.** Actual OpenNext packaging runs on OhMyHost | No live sample URL is claimed |

This verification confirms that the repository layout, lockfile, and `next.config` meet the platform's documented constraints. It does not substitute for a live Dev deployment of your own application.

## How to host a Next.js app

1. **Run a local preflight check.** Execute `ohmyhost init --dry-run --json` inside the repository. The command inspects `package.json`, `next.config`, and the lockfile, surfacing version requirements or config blockers before anything uploads.
2. **Pin `packageManager` and React dependencies.** Declare an explicit `packageManager` field, commit a matching lockfile, and ensure `react` and `react-dom` match the Next.js release requirements.
3. **Keep the standard build script.** Leave `"build": "next build"` (or `next build --webpack`) in `package.json`. OhMyHost supplies the OpenNext adapter and passes `--webpack` automatically for supported Next.js builds. Keep a default-exported `next.config` and avoid conflicting `open-next.config` variants.
4. **Build in Dev.** Select the pushed commit or source snapshot, review the deployment plan, and build an isolated Dev preview.
5. **Test every dynamic route.** Open nested App Router pages, hard-reload them directly, exercise `/api/*` route handlers and server actions, and inspect browser console and server logs.
6. **Promote to Production.** Promote the verified Dev artifact to Production without rebuilding, then link and test your custom domain.

```sh
ohmyhost init --dry-run --json
```

```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  // Keep default output mode; avoid output: "standalone" or "export"
};

export default nextConfig;
```

Paste this prompt into the coding agent working on your repository:

```text
{{ prompt }}
```

## Limits on Cloudflare Workers

These runtime rules come from the [Next.js documentation](https://docs.ohmyho.st/frameworks/nextjs), reviewed on October 27, 2026. Check that reference for any newer version minimums or opt-in cache behavior.

- **Security minimum version.** Keep Next.js and its lockfile at or above the minimum version reported by `ohmyhost init`. Older unpatched versions are rejected during inspection, and the sample build log above reflects the version tested at the time.
- **No default time-based revalidation or ISR.** Pre-built routes are frozen with the deployment artifact by default. Time-based incremental static regeneration and unconfigured on-demand revalidation are not supported in the default read-only cache; a new deployment updates cached pages.
- **No `output: "standalone"` or `output: "export"`.** Keep the standard build output and do not set a non-root `basePath` or `assetPrefix`.
- **Webpack-compatible Tailwind and loaders.** Projects loading Tailwind exclusively through `@tailwindcss/turbopack` are refused until a PostCSS configuration that Webpack can evaluate is present.
- **No runtime `eval` or `new Function`.** Cloudflare Workers block dynamic code evaluation at request time. Compile MDX during the build rather than evaluating MDX strings per request.
- **No persistent local filesystem.** Writes to local disk inside the Worker do not persist across requests. Store application state in managed Postgres and uploaded objects in file storage.
- **Strict Content Security Policy.** Inline scripts require a per-request nonce to execute under the default browser policy.

A clean local build proves only that compilation succeeds. Verify authentication, server actions, database queries, and error paths inside the Dev preview before promoting to Production.

## Questions About Hosting Next.js

### Do I need to rewrite my Next.js application?

Usually not. Standard App Router pages, layouts, and route handlers run without custom boilerplate. Run `ohmyhost init --dry-run --json` first so your agent catches any incompatible `next.config` flag, outdated package, or Turbopack-only loader before building.

### Can I use Server Actions and Route Handlers?

Yes. Route handlers are exercised directly in the public `/api/hello` sample, and Server Actions run on the Workers runtime as well. Always test mutation handlers, authentication checks, and error states against the Dev preview before promoting to Production.

### Is the Next.js sample repository running on a live URL?

No. We keep the sample repository as a verifiable local reference and dry-run fixture rather than hosting it on a public URL, so this page links directly to the source repository instead of claiming a live demo.

### Is Next.js free to use?

Yes. Next.js is open source under the [MIT License](https://github.com/vercel/next.js/blob/canary/license.md). Hosting is billed separately on OhMyHost: accounts start with {{ number plan.freeCredits }} free monthly credits, and builds and requests draw from your credit balance.

### How does this compare to Vercel?

Read [OhMyHost vs Vercel](/vs/vercel) for a documented, side-by-side comparison of pricing, preview environments, database integrations, and Workers constraints.

[Deploy Next.js on OhMyHost](https://docs.ohmyho.st/quickstart) · Other frameworks: [Astro](/frameworks/astro) · [Vite and React](/frameworks/vite) · [TanStack Start](/frameworks/tanstack)
