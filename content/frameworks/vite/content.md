# Vite and React Hosting for Static Apps

Deploy Vite and React single-page applications as static files on OhMyHost. The platform builds your bundle, distributes static assets across the Cloudflare network, and serves `index.html` with an HTTP `200` status for paths without a matching file so deep client routes reload cleanly. Whenever your application needs server logic, a same-origin API companion Worker handles `/api/*` requests.

Start with {{ number plan.freeCredits }} free credits. The Paid plan costs {{ usd plan.paidUsd }} per month before taxes and includes {{ number plan.paidCredits }} monthly credits across all projects. Builds, requests, and optional companion services draw from that balance; see [Pricing](/pricing).

[Read the Vite guide in the documentation](https://docs.ohmyho.st/frameworks/vite) · [Open the sample repository](https://github.com/amerged-org/ohmyhost-framework-examples/tree/main/vite-react)

## What We Verified in the Sample Repository

The [public Vite and React example](https://github.com/amerged-org/ohmyhost-framework-examples/tree/main/vite-react) is a Vite 8 and React 19 application featuring an interactive counter and a live route-path indicator.

| Check | Observed Result | How to Reproduce |
| --- | --- | --- |
| Local production build | Outputs `dist/` containing `index.html` and bundled scripts | Run `pnpm run build` inside `vite-react/` |
| `ohmyhost init --root vite-react --dry-run --json` | Status `analyzed`, framework `vite`, version approved, zero blockers, runtime `static` | Run locally offline without signing in |
| Hosted build and live URL | **Not run for this sample.** Actual hosted builds run on OhMyHost | No live sample URL is claimed |

## How to host a Vite and React app

1. **Run a local preflight inspection.** Execute `ohmyhost init --dry-run --json` at the repository root. For monorepos or multi-app folders, pass `--root <app-dir>` to target the specific Vite project.
2. **Pin your package manager and lockfile.** Commit a matching lockfile (`pnpm-lock.yaml`, `package-lock.json`, or `bun.lock`) and verify that Vite resolves to version `5.4.6` or newer.
3. **Keep `base` at the root path.** Omit `base` in `vite.config.ts` or set it explicitly to `"/"`.
4. **Build and test in Dev.** Open the isolated Dev preview, click through client-side navigation, and hard-reload a nested route directly in the browser to confirm the SPA fallback behaves properly.
5. **Promote to Production.** Promote the verified Dev artifact to Production without rebuilding, then connect and verify your custom domain.

```sh
ohmyhost init --dry-run --json
```

```ts
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  base: "/",
  plugins: [react()],
});
```

Paste this prompt into the coding agent working on your repository:

```text
{{ prompt }}
```

## Adding a same-origin API companion

When a Vite frontend needs backend endpoints, Postgres access, or private API keys, running `ohmyhost init` generates the companion contract alongside your static app. Implement your browser-called endpoints under same-origin `/api/*` routes and store all private credentials as runtime secrets rather than build-time environment variables.

Any variable prefixed with `VITE_` is baked directly into the client JavaScript bundle during `vite build` and is readable by every visitor. Keep API keys, database credentials, and webhook secrets strictly in server-side runtime secrets. Scheduled cron jobs are declared in `ohmyhost.yaml` and execute inside the companion Worker.

## Platform Limits

These rules come from the [Vite documentation](https://docs.ohmyho.st/frameworks/vite), reviewed on October 27, 2026:

- **No inline scripts or styles.** By default, Vite apps hosted on OhMyHost disallow inline script or style blocks. External scripts, fonts, and API endpoints must be declared as allowed browser origins.
- **Keep `base` set to `/`.** Subpath deployments where `base` points to a non-root prefix are not supported.
- **Client-side routing packages do not make it a server app.** Adding React Router, TanStack Router, or TanStack Query to a Vite frontend still uses the static Vite workflow rather than [TanStack Start](/frameworks/tanstack).
- **Render your own 404 screen.** Because unmatched static paths serve `index.html`, handle unknown routes inside your client-side router with a dedicated fallback component.
- **A clean local build is not end-to-end proof.** Local compilation cannot confirm that hosted authentication redirects, browser origin policies, or API companion endpoints work until tested on Dev.

## Questions About Vite and React Hosting

### Do I need a server just for client-side routing?

No. OhMyHost automatically serves `index.html` for any route that does not match a built static file, so single-page navigation and direct page reloads work without adding a server or companion Worker.

### Can I host an exported Lovable app here?

Yes, whenever the export is a Vite and React project. Follow our [checklist for hosting a Lovable app after export](/blog/host-a-lovable-app-after-export) to review Supabase keys and redirects, or jump straight to [deploying your exported Lovable app](/from/lovable).

### Is the Vite sample running on a live URL?

No. We maintain the sample repository as a reproducible dry-run and local build fixture rather than a live deployed website, so this page links directly to the source code.

### Is Vite free to use?

Yes. Vite is open source under the [MIT License](https://github.com/vitejs/vite/blob/main/LICENSE). OhMyHost hosting is billed separately from your credit balance, starting with {{ number plan.freeCredits }} free monthly credits.

[Deploy a Vite app on OhMyHost](https://docs.ohmyho.st/quickstart) · Other frameworks: [Astro](/frameworks/astro) · [Next.js](/frameworks/nextjs) · [TanStack Start](/frameworks/tanstack)
