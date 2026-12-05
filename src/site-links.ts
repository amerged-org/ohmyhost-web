/** Footer link groups shared by the homepage and every document page. Leaf module: no imports. */
export type SiteLinkGroup = {
  readonly heading: string;
  readonly links: ReadonlyArray<readonly [label: string, href: string]>;
};

export const FOOTER_GITHUB_LINK =
  '<a class="footer-github" href="https://github.com/amerged-org/ohmyhost" rel="noopener"><img src="/logos/github.svg" alt="OhMyHost on GitHub" width="18" height="18" loading="lazy"></a>';

export const SITE_LINKS: readonly SiteLinkGroup[] = [
  {
    heading: "product",
    links: [
      ["Log in", "/login"],
      ["Pricing details", "/pricing"],
      ["Stack", "/#stack"],
      ["Export", "/#export"],
      ["Changelog", "/changelog"],
      ["Status", "/status"],
    ],
  },
  {
    heading: "compare",
    links: [
      ["vs Vercel", "/vs/vercel"],
      ["vs Supabase", "/vs/supabase"],
      ["vs Resend", "/vs/resend"],
      ["vs Railway", "/vs/railway"],
      ["Cost breakdown", "/pricing/breakdown"],
    ],
  },
  {
    heading: "deploy from",
    links: [
      ["Claude Code", "/for/claude-code"],
      ["Cursor", "/for/cursor"],
      ["Codex", "/for/codex"],
      ["Lovable", "/from/lovable"],
      ["Bolt", "/from/bolt"],
      ["Replit", "/from/replit"],
      ["Vercel and Supabase", "/from/vercel-supabase"],
    ],
  },
  {
    heading: "developers",
    links: [
      ["Docs", "https://docs.ohmyho.st/"],
      ["Quantum-safe hosting", "/blog/post-quantum-security-on-ohmyho-st"],
      ["Post-quantum security", "https://docs.ohmyho.st/post-quantum-security"],
      ["Astro hosting", "/frameworks/astro"],
      ["MCP server", "https://docs.ohmyho.st/agents/mcp"],
      ["CLI", "https://docs.ohmyho.st/cli"],
      ["API", "https://docs.ohmyho.st/api"],
      ["Skills", "https://docs.ohmyho.st/skills"],
      ["Support", "https://docs.ohmyho.st/support"],
    ],
  },
  {
    heading: "company",
    links: [
      ["About", "/about"],
      ["Philosophy", "/philosophy"],
      ["Blog", "/blog"],
      ["Open source", "/open-source"],
      [
        "PostgreSQL platform",
        "https://github.com/amerged-org/cloudflare-postgres",
      ],
      ["Seb Builds", "https://sebmer.com"],
    ],
  },
  {
    heading: "legal",
    links: [
      ["Privacy", "/privacy"],
      ["Cookies", "/cookies"],
      ["Terms", "/terms"],
      ["DPA", "/dpa"],
      ["Contact", "/contact"],
    ],
  },
];

/** The six footer columns, identical on the homepage and on every document page. */
export function footerColumnsHtml(): string {
  return SITE_LINKS.map(
    ({ heading, links }) =>
      `<div class="fcol"><p class="fh">${heading}</p>${links
        .map(
          ([label, href]) =>
            `<a href="${href}"${href.startsWith("https://") ? ' rel="noopener"' : ""}>${label}</a>`,
        )
        .join("")}</div>`,
  ).join("");
}

/** Marks every anchor that leaves ohmyho.st so a new tab cannot reach the opener. */
export function externalLinkRel(html: string): string {
  return html.replaceAll(
    /<a href="(https?:\/\/(?!ohmyho\.st\/)[^"]*)"(?![^>]*\brel=)/gu,
    '<a href="$1" rel="noopener"',
  );
}
