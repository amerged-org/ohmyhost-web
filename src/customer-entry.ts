import { LEGAL_DOCUMENTS } from "./legal-documents.js";
import MCP_REFERENCE from "./generated-mcp-tools.json" with { type: "json" };
import {
  SITE_CSS,
  MOBILE_THEME_SCRIPT,
  ACCOUNT_LINK,
  SITE_SCRIPT,
  PRIVACY_UI,
  FIGURE_SCRIPT,
} from "./generated-site-frame.js";
import { LAUNCH_DOCUMENTS } from "./launch-pages.js";
import { pageMeta } from "./page-meta.js";
import { SITE_NAME, SITE_WORDMARK } from "./site-identity.js";
import { blogIndexMarkdown, CONTENT_PAGES } from "./pages/index.js";
import {
  isUnreleased,
  releaseMarkdown,
  visibleBlogPosts,
} from "./publication.js";
import {
  externalLinkRel,
  FOOTER_GITHUB_LINK,
  footerColumnsHtml,
} from "./site-links.js";
import { breadcrumbHtml, headTags } from "./structured-data.js";
import { marked } from "marked";
import { SKILL_RESOURCES } from "./generated-skills.js";

import { CLIENT_RELEASE } from "./generated-release.js";

export { CLIENT_RELEASE };
export const RELEASE_PATH = `/releases/${CLIENT_RELEASE}`;
const CLIENT_PACKAGES = [
  "product-cli",
  "mcp",
  "sdk-ts",
  "customer-runtime",
  "customer-auth-better-auth",
];

const skills = SKILL_RESOURCES;
export const DOCS_ORIGIN = "https://docs.ohmyho.st";
export const MCP_CONFIG = {
  mcpServers: {
    ohmyho: {
      command: "ohmyhost-mcp",
      env: { OHMYHOST_ENVIRONMENT: "production" },
    },
  },
};

const DOC_ALIASES: Readonly<Record<string, string>> = {
  mcp: "agents/mcp",
  "agents/mcp": "agents/mcp",
  astro: "frameworks/astro",
  nextjs: "frameworks/nextjs",
  vite: "frameworks/vite",
  react: "frameworks/vite",
  tanstack: "frameworks/tanstack",
  postgres: "database",
  credits: "usage",
  "spend-cap": "budgets",
  "dev-and-prod": "environments",
};

export function documentationRedirect(
  path: string,
  markdown = false,
): string | null {
  if (path === "/llms-full.txt") return `${DOCS_ORIGIN}/llms-full.txt`;
  if (path === "/api" || path === "/api.md")
    return `${DOCS_ORIGIN}/api${markdown || path.endsWith(".md") ? ".md" : ""}`;
  if (path === "/docs/index.md") return `${DOCS_ORIGIN}/llms.txt`;
  if (path === "/docs" || path === "/docs/" || path === "/docs.md")
    return `${DOCS_ORIGIN}/${markdown || path.endsWith(".md") ? "index.md" : ""}`;
  if (!path.startsWith("/docs/")) return null;
  const raw = path.slice(6).replace(/\/$/u, "");
  const isMarkdown = markdown || raw.endsWith(".md");
  const slug = raw.endsWith(".md") ? raw.slice(0, -3) : raw;
  // Assign pathname on a fixed URL: a customer path never selects another origin.
  const target = new URL(DOCS_ORIGIN);
  target.pathname = `/${DOC_ALIASES[slug] ?? slug}${isMarkdown ? ".md" : ""}`;
  return target.href;
}

/** Full editions stored privately. The public content tree carries their index metadata and abstracts. */
export const PRIVATE_ARTICLE_BODIES: ReadonlyMap<string, string> = new Map([
  [
    "/blog/vibe-coding-2027-evidence-and-outlook",
    "dec23-study-article-ded211d2.md",
  ],
]);

export const DOCUMENTATION: Record<string, string> = {
  ...LAUNCH_DOCUMENTS,
  ...LEGAL_DOCUMENTS,
  ...CONTENT_PAGES,
  "/auth.md": `# Authenticate an ohmyhost agent

Before continuing an existing app, inspect the execution environment, reachable checkout and saved project binding; reuse a matching local CLI/MCP profile or private token source unless the user explicitly chooses remote access. The availability of remote tools alone does not choose a route; verify the chosen identity and workspace before continuing, and stop on a mismatch.

## Connected chat

For a chat that supports authenticated remote MCP, connect https://app.ohmyho.st/mcp and complete the client's OAuth sign-in. Confirm the intended account with identity_get. Current membership, role and any token restrictions determine access. A new app developed entirely in chat keeps its versions with ohmyhost; GitHub is needed only when it is the selected source. No copied API token or device-code login is needed for this connection.

The get-started Skill handles workspace setup when needed. For protected secret input, sign in to the portal as the same person as the chat connection; keep values out of chat, source and tool arguments. Verify an authenticated tool call before proceeding.

## Local CLI and MCP

Run ohmyhost login --json, open its sign-in link and confirmation code, then use ohmyhost whoami --json to confirm the selected organization. The local stdio MCP server uses that saved CLI login. Reuse the selected account and the project's current source.

## Private automation

For an automation platform, create a user API token from Profile → API Tokens or the interactive CLI. New tokens do not expire and remain valid until revoked. The full token is shown once; keep it in a private environment file or the automation platform's secret field. Send it as a Bearer token to the API. Never put it in a URL, project notes or a prompt.

Existing tokens keep their original expiry. Browser and CLI login sessions have separate lifetimes. Use an interactive-login process without OHMYHOST_TOKEN for organization or token management; do not delete the saved token file.

[Get started](https://docs.ohmyho.st/quickstart.md) · [Login and tokens](https://docs.ohmyho.st/login-tokens.md) · [MCP](https://docs.ohmyho.st/agents/mcp.md)
`,
  "/login": `# Log in to ohmyhost

[Continue to login](https://app.ohmyho.st/login), then connect your [CLI](https://docs.ohmyho.st/cli) or [MCP server](https://docs.ohmyho.st/agents/mcp).

Ask your agent for project status, usage and changes.
`,
};

/** Instructions for a coding agent that meets ohmyhost in a repository or a prompt. */
export const PUBLIC_AGENTS = `# AGENTS.md — working with ohmyhost

ohmyhost hosts Astro, Next.js, Vite/React and TanStack apps, keeps their versions with ohmyhost or connects a GitHub repository the customer authorizes. Postgres, domains, transactional mail and credits use one organization balance. Operate through authenticated remote MCP, the ohmyhost CLI, local stdio MCP or the REST /v1 API, using the capabilities available in this client.

1. Read https://ohmyho.st/llms.txt, the get-started Skill at https://ohmyho.st/skills/ohmyhost-get-started/SKILL.md and the source-routing Skill at https://ohmyho.st/skills/ohmyhost-deploy/SKILL.md.
2. Inspect the execution environment, reachable checkout and saved project binding; reuse a matching local CLI/MCP profile or private token source unless the user explicitly chooses remote access. The availability of remote tools alone does not choose a route; verify the chosen identity and workspace with identity_get before continuing, and stop on a mismatch. A supported remote chat connects https://app.ohmyho.st/mcp through OAuth. A local agent installs current clients when needed and keeps the sign-in link/code flow from \`ohmyhost login --json\`. Never paste credentials into chat.
3. Reuse the existing project; read project_context_get and source_get before acting. The server's current source binding comes first. Choose a new source from the actual checkout and the customer's preference: a new app developed entirely in chat keeps versions with ohmyhost; an explicitly selected GitHub repository uses GitHub. For an unbound local checkout without GitHub, ask once whether to keep versions with ohmyhost or set up GitHub. An explicit choice skips that question. Source choice follows the app across local and cloud agents.
4. Keep the customer's authentication provider, region, data and existing project URLs. Deliver remote-chat secrets through secret_input_request and its private portal link; local agents use the stdin command from secret_set_command. Plan the exact saved commit with deployment_plan, run deployment_create, observe its accepted operation and verify Dev. Publish only when requested and authorized, using the deployment Skill's guarded promotion flow.
5. Discover remote tools from the connected server; read the local catalog at https://ohmyho.st/mcp-tools.json and API errors at https://docs.ohmyho.st/limits.md. Reuse the original operation and idempotency key after uncertainty. Connection, source saving and a successful build each need their own returned proof; report a working address only after app verification.

Pricing and limits: https://ohmyho.st/pricing.md · https://docs.ohmyho.st/limits.md · Report a defect: the feedback_submit tool.
`;

export const AGENT_INDEX = `# ohmyhost

> Hosting for agents. Develop and save app versions with ohmyhost or connect the GitHub repository you choose. Preview and publish Astro, Next.js, Vite/React and TanStack apps, then manage databases, domains, email, credits and SQL exports through connected chat, CLI, MCP or REST API. App hosting and managed Postgres on one balance, an alternative to Vercel, Supabase and Resend. Free: 200 credits every month, no card.

## When to use ohmyhost

- Develop or update an app using its saved ohmyhost or authorized GitHub source.
- Resume the same project: authenticate, identify its workspace and read project context and current source before acting.
- Connect a domain or sender, follow DNS/TLS/DKIM readiness, or diagnose a failed deployment.
- Check measured consumption, change a monthly project budget, or request an encrypted SQL export.
- Keep the app's existing authentication provider; enable only the hosting capabilities it needs.

## Get started

- [AGENTS.md](https://ohmyho.st/AGENTS.md): Five rules for a coding agent that operates ohmyho.st.
- [Agent setup playbook](https://ohmyho.st/skills/ohmyhost-get-started/SKILL.md): Connect the available client, verify its account and reuse the customer's workspace.
- [Develop and deploy](https://ohmyho.st/skills/ohmyhost-deploy/SKILL.md): Reuse the saved source or choose managed versions or GitHub once, then verify Dev and publish when requested.
- [Quickstart](https://docs.ohmyho.st/quickstart.md): Select the app's source, deploy one version and verify it.
- [Authentication](https://ohmyho.st/auth.md): Connected-chat OAuth, local CLI sessions and private automation tokens.
- [Account portal](https://app.ohmyho.st/login): Projects, profile, credits and billing after sign-in.

## Connected chat, CLI, MCP and REST

- [Remote product MCP](https://app.ohmyho.st/mcp): For clients that support authenticated remote MCP, complete OAuth. Current membership, role and any token restrictions determine access. Verify actual tool access after connecting.
- [CLI installation and commands](https://docs.ohmyho.st/cli.md): Install the published npm archive and run ohmyhost login.
- [MCP setup](https://docs.ohmyho.st/agents/mcp.md): Connect through the client's supported transport; preserve the local stdio workflow for terminal agents.
- [Local MCP tool reference](https://docs.ohmyho.st/mcp-tools.md): Actual local-client tool names and input schemas; discover remote tools from the connected server.
- [MCP client configuration](https://ohmyho.st/mcp.json): Token-free local server settings to merge into your harness.
- [MCP machine-readable catalog](https://ohmyho.st/mcp-tools.json): Discover the current tools; this is not an authenticated remote endpoint.
- [OpenAPI JSON](https://ohmyho.st/api/openapi.json): Canonical REST /v1 schemas; production API base https://app.ohmyho.st.
- [OpenAPI YAML](https://ohmyho.st/api/openapi.yaml): The same contract in YAML.
- [API errors and limits](https://docs.ohmyho.st/limits.md): Typed errors, authorization and polling.
- [Current release](https://ohmyho.st/client-release.json): Current version and immutable manifest URL.
- [Release manifest](https://ohmyho.st${RELEASE_PATH}/manifest.json): Exact CLI, MCP and SDK archives with integrity hashes.

Connected chats use client-managed OAuth, with no copied platform token. A new app developed entirely in chat starts with managed versions; the existing server binding and an explicit source choice remain authoritative. Private application values go through the portal secret-input link. Local agents retain their CLI login or private automation credential. New user API tokens have no expiry and remain valid until revoked; existing keys retain their recorded expiry. Browser and CLI sessions are separate. Use Bearer authentication for private REST requests. Public discovery and project/user IDs grant no authority. Product access is checked for the current user, organization, project and action. Read the operation's returned polling guidance and reuse mutation idempotency keys after uncertainty.

## Task Skills

- [Skill catalog](https://ohmyho.st/.well-known/agent-skills/index.json): Installable Skills and their descriptions.
${skills
  .filter((skill) => skill.relativePath === "SKILL.md")
  .map(
    (skill) =>
      `- [${skill.skillName}](https://ohmyho.st/skills/${skill.skillName}/SKILL.md)`,
  )
  .join("\n")}

## Documentation by task

- [Documentation index](https://docs.ohmyho.st/llms.txt): All product guides with titles.
- [Full product documentation](https://docs.ohmyho.st/llms-full.txt): Complete published guides and API reference.
- [Selected GitHub sources](https://docs.ohmyho.st/github.md): Repository consent and deployment when GitHub is the app's source.
- [Databases and compute](https://docs.ohmyho.st/database.md): Profiles, Dev/Prod choices and migrations.
- [Domains and mail](https://docs.ohmyho.st/domains.md): Setup and follow-up checks.
- [Usage and budgets](https://docs.ohmyho.st/usage.md): Shared credits, measured costs and project limits.
- [Billing](https://docs.ohmyho.st/billing.md): Plan access, monthly and non-expiring credits, Stripe when enabled.
- [SQL exports](https://docs.ohmyho.st/backups.md): Asynchronous password-encrypted ZIP exports and downloads.
- [Troubleshooting](https://docs.ohmyho.st/troubleshooting.md): Actionable errors and customer-agent feedback.

## Pricing and comparisons

- [Pricing](https://ohmyho.st/pricing.md): Free 200 credits a month; Paid $10 for 1,000 monthly credits; one balance for every project.
- [Cost breakdown](https://ohmyho.st/pricing/breakdown.md): Every published rate, worked workloads in credits and the same workloads as separate subscriptions.
- [ohmyhost vs Vercel](https://ohmyho.st/vs/vercel.md): Dated list prices, the same small app priced both ways, where Vercel is the better choice.
- [ohmyhost vs Supabase](https://ohmyho.st/vs/supabase.md): Postgres compute and storage by usage against Supabase Pro and per-project compute.
- [ohmyhost vs Resend](https://ohmyho.st/vs/resend.md): Mail per recipient plus a sender zone against Resend plans; break-even by volume.
- [ohmyhost vs Railway](https://ohmyho.st/vs/railway.md): Requests, CPU time and database credits against per-second vCPU, memory and volumes.
- [Free Vercel and Supabase alternatives](https://ohmyho.st/blog/free-vercel-supabase-alternatives-2026.md): The free plans of ohmyhost, Vercel Hobby, Supabase, Cloudflare, Render, Railway, Neon and Fly.io side by side, with limits and catches.
- [Vercel and Supabase in one platform](https://ohmyho.st/blog/all-in-one-vercel-supabase-alternatives.md): ohmyhost, Appwrite, Netlify, InsForge, Firebase and Nhost compared by capability and free-plan limits, without scores.

## Deploy from your agent

- [Claude Code](https://ohmyho.st/for/claude-code.md): One prompt, the MCP tool sequence, what Claude Code asks, Dev and Prod, costs.
- [Cursor](https://ohmyho.st/for/cursor.md): Cursor MCP settings and the same deployment path.
- [Codex](https://ohmyho.st/for/codex.md): Codex MCP registration, tokens and budgets for agents that run unattended.
- [From Lovable](https://ohmyho.st/from/lovable.md): Export to GitHub, what breaks by hand, keep or migrate Supabase, verify the login.
- [From Bolt](https://ohmyho.st/from/bolt.md): Export from Bolt.new and deploy with secrets, callback URLs and a domain.
- [Astro hosting](https://ohmyho.st/frameworks/astro.md): Static Astro and Workers SSR with a verified publication workflow.
- [Next.js hosting](https://ohmyho.st/frameworks/nextjs.md): Supported versions, the build command, a public example and Workers limits.
- [Vite and React hosting](https://ohmyho.st/frameworks/vite.md): Static apps, client-route reloads and the optional API companion.
- [TanStack Start hosting](https://ohmyho.st/frameworks/tanstack.md): Static and edge modes, the Vite plugin setup and limits.
- [From Replit](https://ohmyho.st/from/replit.md): Move a Replit app to Dev and Prod hosting with Postgres.
- [From Vercel and Supabase](https://ohmyho.st/from/vercel-supabase.md): Two bills become one balance; keep Supabase or import a dump.

## Company and legal

- [About](https://ohmyho.st/about.md): Amerged B.V., Venray, Netherlands; founder Sebastian Mertens; how the service runs.
- [Philosophy](https://ohmyho.st/philosophy.md): Buy in bulk, add a small margin, one balance for every project, take your database and go.
- Read the [ohmyho.st hosting platform](https://github.com/amerged-org/ohmyhost) under Elastic License 2.0 to trace builds and deployments, and [managed PostgreSQL](https://github.com/amerged-org/cloudflare-postgres) under Apache-2.0 to trace database infrastructure. Both repositories are public. Your application source stays in your project. [Licenses](https://ohmyho.st/open-source.md).
- [Blog](https://ohmyho.st/blog.md): Notes from the build with dated, priced comparisons and migration guides.
- [Brand](https://ohmyho.st/brand.md)
- [Privacy](https://ohmyho.st/privacy.md)
- [DPA](https://ohmyho.st/dpa.md)
- [Contact](https://ohmyho.st/contact)
`;

function articleAgentTools(
  path: string,
  markdown: string,
  modified: string,
): string {
  // Keep the copy payload identical to the Markdown response, including prompts.
  // Escaping '<' prevents any article text from closing this inert JSON script.
  const payload = JSON.stringify(markdown).replaceAll("<", "\\u003c");
  const modifiedDay = modified.slice(0, 10);
  const date = new Date(`${modifiedDay}T00:00:00Z`).toLocaleDateString(
    "en-US",
    {
      month: "long",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    },
  );
  return `<aside class="page-bar" data-article-tools aria-label="Page details"><p class="page-bar-line">Updated <time datetime="${modifiedDay}">${date}</time> by <a href="https://www.linkedin.com/in/auto-mate/" rel="noopener">Sebastian Mertens</a></p><button type="button" class="page-bar-copy" data-copy-article title="Copy this page as Markdown to the clipboard"><span>Copy page as .md</span></button><p class="page-bar-llm">LLM? Read this page as plain Markdown: <a href="${path}.md">${path}.md</a></p><p class="article-copy-status" data-article-copy-status role="status" aria-live="polite" aria-atomic="true"></p><script type="application/json" data-article-markdown>${payload}</script></aside>`;
}

export function customerDocument(
  path: string,
  asOf = Number.POSITIVE_INFINITY,
  privateMarkdown?: string,
): { text: string; type: string } | null {
  if (path === "/mcp.json")
    return { text: JSON.stringify(MCP_CONFIG), type: "application/json" };
  if (path === "/client-release.json")
    return {
      text: JSON.stringify({
        version: CLIENT_RELEASE,
        manifest_url: `https://ohmyho.st${RELEASE_PATH}/manifest.json`,
      }),
      type: "application/json",
    };
  if (path === "/mcp-tools.json")
    return { text: JSON.stringify(MCP_REFERENCE), type: "application/json" };
  if (path === "/.well-known/agent-skills/index.json")
    path = "/.well-known/skills/index.json";
  if (path === "/llms.txt")
    return {
      text: releaseMarkdown(AGENT_INDEX, asOf),
      type: "text/plain; charset=utf-8",
    };
  if (path === "/AGENTS.md")
    return {
      text: releaseMarkdown(PUBLIC_AGENTS, asOf),
      type: "text/markdown; charset=utf-8",
    };
  const documentPath =
    path === "/auth.md"
      ? path
      : path.endsWith(".md")
        ? path.slice(0, -3)
        : path;
  if (isUnreleased(documentPath, asOf)) return null;
  const source =
    documentPath === "/blog"
      ? blogIndexMarkdown(visibleBlogPosts(asOf))
      : (privateMarkdown ?? DOCUMENTATION[documentPath]);
  if (source) {
    const markdown = releaseMarkdown(source, asOf);
    const markdownMirror = markdown.replaceAll(/<svg[\s\S]*?<\/svg>/gu, "");
    if (path.endsWith(".md"))
      return {
        text: markdownMirror,
        type: "text/markdown; charset=utf-8",
      };
    const meta = pageMeta(documentPath, asOf);
    return {
      type: "text/html; charset=utf-8",
      text: `<!doctype html><html lang="en" data-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="https://ohmyho.st/favicon.svg" type="image/svg+xml"><link rel="alternate icon" href="https://ohmyho.st/favicon.ico"><link rel="apple-touch-icon" href="https://ohmyho.st/apple-touch-icon.png">${headTags(documentPath, meta, markdown, asOf)}<script>${MOBILE_THEME_SCRIPT}</script><style>${SITE_CSS}
.docs-content{max-width:76ch;margin:64px auto 90px}.docs-content h1{font-size:clamp(36px,6vw,58px);margin-bottom:28px}.docs-content h2{font-size:26px;text-align:left;margin:36px 0 14px}.docs-content p,.docs-content li{color:var(--muted-foreground);line-height:1.75;margin:14px 0}.docs-content ul,.docs-content ol{padding-left:24px}.docs-content a{text-decoration:underline;text-underline-offset:4px;color:var(--foreground)}.docs-content pre{padding:20px;background:var(--muted);border:1px solid var(--border);border-radius:12px;overflow:auto;line-height:1.7}.copy-block{position:relative;margin:20px 0}.copy-block pre{margin:0;padding-top:52px}.copy-block code.language-text{display:block;white-space:pre-wrap;overflow-wrap:anywhere}.copy-code{position:absolute;right:4px;top:4px;width:44px;height:44px;display:flex;align-items:center;justify-content:center;border:0;border-radius:8px;background:transparent;color:var(--muted-foreground);cursor:pointer}.copy-code:hover,.copy-code:focus-visible{background:var(--border);color:var(--foreground)}.copy-code .copy-check,.copy-code.done .copy-icon{display:none}.copy-code.done .copy-check{display:block}.copy-code.copy-error{color:#e85d5d}.copy-feedback{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}.article-agent-tools{margin:24px 0 36px;padding:20px;border:1px solid var(--border);border-radius:12px;background:var(--muted)}.page-bar{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px 16px;margin:0 0 28px;padding:0 0 14px;border-bottom:1px solid var(--border)}.docs-content .page-bar-line{margin:0;font:12.5px var(--mono);color:var(--muted-foreground)}.docs-content .page-bar-line a{color:var(--foreground)}.page-bar-copy{display:inline-flex;align-items:center;min-height:32px;padding:0 12px;border:1px solid var(--border);border-radius:8px;background:transparent;color:var(--muted-foreground);font:12.5px var(--mono);cursor:pointer}.page-bar-copy:hover,.page-bar-copy:focus-visible{background:var(--border);color:var(--foreground)}.page-bar-copy[aria-disabled="true"]{cursor:wait;opacity:.7}.docs-content .page-bar-llm{flex-basis:100%;margin:0;font-size:12px;line-height:1.5;color:var(--subtle)}.docs-content .page-bar-llm a{color:var(--muted-foreground)}.page-bar.copy-error .article-copy-status{color:#e85d5d}.docs-content .article-agent-lead{margin:0 0 14px;color:var(--foreground);font-size:15px;line-height:1.5}.article-agent-actions{display:flex;align-items:center;flex-wrap:wrap;gap:14px 20px}.article-agent-actions .btn{min-height:44px;white-space:normal;text-align:left}.article-agent-actions .btn[aria-disabled="true"]{cursor:wait;opacity:.7}.article-agent-actions a{font:13px var(--mono);padding:12px 0}.docs-content .article-copy-status{margin:0;font-size:13px;line-height:1.5}.docs-content .article-copy-status:not(:empty){margin-top:12px}.article-agent-tools.copy-error .article-copy-status{color:#e85d5d}.docs-content code{font:13px var(--mono)}.docs-content table{display:block;overflow:auto;width:100%;border-collapse:collapse;font-size:14px;margin:24px 0}.docs-content th,.docs-content td{padding:12px;text-align:left;border-bottom:1px solid var(--border)}.docs-content blockquote{border-left:2px solid var(--border-strong);padding-left:20px}.docs-content strong{color:var(--foreground)}.fcol .fh{font-family:var(--mono);font-size:12px;font-weight:500;color:var(--subtle);margin:0 0 14px}.docs-content .crumbs{font:12.5px var(--mono);color:var(--muted-foreground);margin:0 0 20px;display:flex;flex-wrap:wrap;gap:6px}.docs-content .crumbs a{color:var(--muted-foreground);text-decoration:none}.docs-content .crumbs a:hover{color:var(--foreground)}.docs-content img{max-width:100%;height:auto}.docs-content .fig{margin:36px 0}.docs-content .fig svg{width:100%;height:auto;display:block}.docs-content figcaption{font:11.5px var(--mono);color:var(--subtle);margin-top:10px;line-height:1.6}.docs-content figcaption a{color:var(--muted-foreground)}nav{gap:18px}@media(max-width:760px){nav a.secondary{display:none}.docs-content{margin-top:38px}}</style></head><body><div class="wrap"><nav><a class="mark" href="/" style="display:flex;align-items:center;gap:9px"><img src="/brand/assets/omega-light.svg" width="23" height="23" alt="">${SITE_NAME}</a><a href="https://docs.ohmyho.st/">Docs</a><a class="secondary" href="https://docs.ohmyho.st/skills">Skills</a><a class="secondary" href="https://docs.ohmyho.st/api">API</a><a class="secondary" href="${documentPath}.md">Markdown</a><div class="r"><button class="btn g nochev" data-copy-prompt><span>Copy prompt</span></button>${ACCOUNT_LINK}</div></nav><main class="docs-content">${breadcrumbHtml(documentPath, meta)}${articleAgentTools(documentPath, markdownMirror, meta.modified)}${externalLinkRel(
        marked
          .parse(markdown, { async: false })
          .replace(
            meta.kind === "article"
              ? /<p>By <a [^>]*>Sebastian Mertens<\/a>[^<]*<\/p>/u
              : /(?!)/u,
            "",
          )
          .replaceAll(
            /(<pre><code[\s\S]*?<\/code><\/pre>)/gu,
            '<div class="copy-block"><button type="button" class="copy-code" data-copy-code aria-label="Copy text" title="Copy text"><svg class="copy-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg><svg class="copy-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg><span class="copy-feedback" role="status" aria-live="polite"></span></button>$1</div>',
          ),
      )}</main>${documentFooter()}</div><script>${SITE_SCRIPT}</script>${markdown.includes('class="fig"') ? `<script>${FIGURE_SCRIPT}</script>` : ""}${PRIVACY_UI}</body></html>`,
    };
  }
  if (path === "/.well-known/skills/index.json")
    return {
      text: JSON.stringify({
        skills: skills
          .filter((skill) => skill.relativePath === "SKILL.md")
          .map((skill) => ({
            name: skill.skillName,
            description: skill.description,
            url: `https://ohmyho.st/skills/${skill.skillName}/SKILL.md`,
          })),
      }),
      type: "application/json",
    };
  const skill = skills.find(
    (item) => path === `/skills/${item.skillName}/${item.relativePath}`,
  );
  return skill
    ? { text: skill.text, type: "text/markdown; charset=utf-8" }
    : null;
}

/** The homepage footer on every document page: brand block, the shared columns and the legal line. */
function documentFooter(): string {
  return `<footer><div class="fgrid"><div class="fbrand"><div class="fbrandrow"><svg class="ohm" viewBox="0 0 100 100" aria-hidden="true"><path d="M30 87 H14 L27 63 A31 31 0 1 1 73 63 L86 87 H70"/></svg><span class="mark">${SITE_WORDMARK}</span></div><p class="fslogan">Cloud for Small Software.</p><a class="status" href="/status">Status</a>${FOOTER_GITHUB_LINK}</div>${footerColumnsHtml()}</div><div class="fbot"><span>© 2026 ${SITE_NAME} — Made in Europe</span></div></footer>`;
}

export function isClientDownload(path: string): boolean {
  const parts = path.split("/");
  const version = parts[2] ?? "";
  const file = parts[3] ?? "";
  // Early releases have no backwards-support window: serve the current version only.
  if (
    parts.length !== 4 ||
    parts[0] !== "" ||
    parts[1] !== "releases" ||
    version !== CLIENT_RELEASE
  )
    return false;
  return (
    ["manifest.json", "SHA256SUMS", "openapi.json"].includes(file) ||
    CLIENT_PACKAGES.some((name) => file === `ohmyhost-${name}-${version}.tgz`)
  );
}
