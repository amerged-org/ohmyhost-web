import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";

import { PrivateStudyFixture } from "./private-study-fixture.js";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { schemaDate } from "../src/site-identity.js";

import { DOCUMENTATION, customerDocument } from "../src/customer-entry.js";
import { PAGE_META, pageMeta } from "../src/page-meta.js";
import { footerColumnsHtml } from "../src/site-links.js";
import worker from "../src/worker-main.js";

const platformRepository =
  /github\.com\/amerged-org\/(?:ohmyhost|cloudflare-postgres)(?![\w-])/u;

// These contracts inspect every compiled article in its published state.
beforeAll(() => vi.spyOn(Date, "now").mockReturnValue(Date.UTC(2100, 0, 1)));
afterAll(() => vi.restoreAllMocks());

const publicDir = new URL("../public/", import.meta.url);

function htmlPages(): string[] {
  return Object.keys(DOCUMENTATION).filter(
    (path) => !path.endsWith(".md") && path !== "/login",
  );
}

function jsonLd(html: string): Array<Record<string, unknown>> {
  const script = html.match(
    /<script type="application\/ld\+json">([\s\S]*?)<\/script>/u,
  )?.[1];
  expect(script, "JSON-LD script").toBeDefined();
  const parsed = JSON.parse(script ?? "{}") as {
    "@graph"?: Array<Record<string, unknown>>;
  };
  return parsed["@graph"] ?? [];
}

function attribute(html: string, tag: string): string {
  const match = html.match(new RegExp(`<meta ${tag} content="([^"]*)"`, "u"));
  expect(match, tag).not.toBeNull();
  return match?.[1] ?? "";
}

it("publishes the SEO contract for every rendered page", async () => {
  const paths = htmlPages();
  expect([...Object.keys(PAGE_META)].sort()).toEqual(
    [...paths, "/login"].sort(),
  );
  for (const [path, meta] of Object.entries(PAGE_META))
    if (meta.parent)
      expect(Object.keys(PAGE_META), `${path} parent`).toContain(meta.parent);
  const served = new Set([
    ...Object.keys(DOCUMENTATION),
    ...Object.keys(DOCUMENTATION).map((path) => `${path}.md`),
    "/",
    "/brand",
    "/index.md",
    "/llms.txt",
    "/mcp.json",
    "/mcp-tools.json",
    "/api/openapi.json",
    "/api/openapi.yaml",
  ]);
  for (const path of paths) {
    const document = customerDocument(path);
    expect(document?.type, path).toContain("text/html");
    const html = document?.text ?? "";
    expect(html.match(/class="copy-code"/gu)?.length ?? 0).toBe(
      html.match(/<pre><code/gu)?.length ?? 0,
    );
    const meta = pageMeta(path);
    expect(
      html.match(/<meta name="description"/gu),
      `${path} description count`,
    ).toHaveLength(1);
    const description = attribute(html, 'name="description"');
    expect(
      description.length,
      `${path} description length`,
    ).toBeGreaterThanOrEqual(150);
    expect(
      description.length,
      `${path} description length`,
    ).toBeLessThanOrEqual(160);
    expect(description).toBe(meta.description);
    const title = html.match(/<title>([^<]*)<\/title>/u)?.[1] ?? "";
    expect(title.length, `${path} title length`).toBeGreaterThanOrEqual(40);
    expect(title.length, `${path} title length`).toBeLessThanOrEqual(60);
    expect(title).toBe(meta.title);
    expect(html).toContain(
      `<link rel="canonical" href="https://ohmyho.st${path}">`,
    );
    expect(html).toContain(
      `<link rel="alternate" type="text/markdown" href="${path}.md">`,
    );
    expect(attribute(html, 'property="og:title"')).toBe(
      meta.socialTitle ?? meta.title,
    );
    expect(attribute(html, 'property="og:description"')).toBe(
      meta.socialDescription ?? meta.description,
    );
    expect(attribute(html, 'property="og:url"')).toBe(
      `https://ohmyho.st${path}`,
    );
    expect(attribute(html, 'name="twitter:card"')).toBe("summary_large_image");
    const image = attribute(html, 'property="og:image"');
    expect(image.startsWith("https://ohmyho.st/"), `${path} og:image`).toBe(
      true,
    );
    const imagePath = image.slice("https://ohmyho.st".length);
    if (imagePath !== "/og.png")
      expect(
        existsSync(new URL(`.${imagePath}`, publicDir)),
        `${path} ${imagePath}`,
      ).toBe(true);
    const graph = jsonLd(html);
    for (const type of ["WebSite", "Organization"])
      expect(
        graph.find((node) => node["@type"] === type),
        `${path} ${type}`,
      ).toMatchObject({
        name: "OhMyHost",
        alternateName: "ohmyho.st",
      });
    const types = graph.map((node) => node["@type"]);
    expect(types, path).toContain("BreadcrumbList");
    expect(types, path).toContain("Organization");
    expect(
      types.some((type) =>
        ["WebPage", "AboutPage", "CollectionPage"].includes(String(type)),
      ),
      `${path} page node`,
    ).toBe(true);
    const crumbs = graph.find((node) => node["@type"] === "BreadcrumbList") as {
      itemListElement: Array<{ item: string }>;
    };
    expect(crumbs.itemListElement[0]?.item).toBe("https://ohmyho.st/");
    expect(crumbs.itemListElement.at(-1)?.item).toBe(
      `https://ohmyho.st${path}`,
    );
    const footer = html.slice(html.lastIndexOf("<footer>"));
    expect(footer, `${path} footer`).toContain(footerColumnsHtml());
    expect(
      footer.match(/href="\//gu)?.length ?? 0,
      `${path} footer links`,
    ).toBeGreaterThanOrEqual(15);
    for (const [, link] of html.matchAll(/href="(\/[^"#?]*)/gu)) {
      const href = link ?? "";
      expect(
        served.has(href) ||
          href.startsWith("/skills/") ||
          href.startsWith("/docs") ||
          href.startsWith("/brand/assets/") ||
          href.startsWith("/og/") ||
          href.startsWith("/shots/") ||
          (/^\/images\/[a-z0-9-]+\.png$/u.test(href) &&
            existsSync(new URL(`.${href}`, publicDir))) ||
          href === "/api" ||
          href === "/favicon.svg" ||
          href === "/favicon.ico" ||
          href === "/apple-touch-icon.png",
        `${path} links to ${href}`,
      ).toBe(true);
    }
    const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
    for (const [anchor] of main.matchAll(
      /<a href="https?:\/\/(?!ohmyho\.st\/)[^>]*>/gu,
    ))
      expect(anchor, `${path} external link`).toContain('rel="noopener"');
    if (/^## FAQ$/mu.test(DOCUMENTATION[path] ?? "")) {
      const faq = graph.find((node) => node["@type"] === "FAQPage") as {
        mainEntity: unknown[];
      };
      const section =
        (DOCUMENTATION[path] ?? "")
          .split(/^## FAQ$/mu)[1]
          ?.split(/^## /mu)[0] ?? "";
      expect(faq.mainEntity, `${path} FAQ`).toHaveLength(
        section.match(/^### /gmu)?.length ?? 0,
      );
    }
    if (meta.kind === "howto") {
      const howTo = graph.find((node) => node["@type"] === "HowTo") as {
        step: unknown[];
      };
      expect(howTo.step.length, `${path} HowTo steps`).toBeGreaterThanOrEqual(
        3,
      );
    }
    if (meta.kind === "article") {
      const post = graph.find(
        (node) => node["@type"] === "BlogPosting",
      ) as Record<string, unknown>;
      expect(post["datePublished"]).toBe(
        schemaDate(meta.published ?? meta.modified),
      );
      expect(html).toContain(
        `<meta property="article:published_time" content="${schemaDate(meta.published ?? meta.modified)}">`,
      );
    }
    const mirror = customerDocument(`${path}.md`)?.text ?? "";
    expect(html, path).not.toMatch(platformRepository);
    expect(mirror, path).not.toMatch(platformRepository);
    expect(mirror.startsWith("# "), `${path} markdown mirror`).toBe(true);
    expect(mirror).not.toContain("<svg");
  }
  const about = jsonLd(customerDocument("/about")?.text ?? "");
  expect(about.map((node) => node["@type"])).toContain("AboutPage");
  expect(about.map((node) => node["@type"])).toContain("Person");
  const aboutHtml = customerDocument("/about")?.text ?? "";
  expect(aboutHtml).not.toMatch(
    /42154221|founder\.png|Not yet|What is not there yet/u,
  );
  expect(aboutHtml).toContain(
    '<a href="https://www.linkedin.com/in/auto-mate/" rel="noopener">Sebastian Mertens</a>',
  );
  expect(customerDocument("/about.md")?.text).toContain(
    "[Sebastian Mertens](https://www.linkedin.com/in/auto-mate/)",
  );
  expect(aboutHtml).toContain("the builder behind OhMyHost");
  expect(customerDocument("/philosophy.md")?.text).toContain(
    "Sebastian Mertens, Builder",
  );
  expect(aboutHtml).toContain("Apache-2.0");
  const blog = jsonLd(customerDocument("/blog")?.text ?? "").find(
    (node) => node["@type"] === "Blog",
  ) as {
    blogPost: unknown[];
  };
  expect(blog.blogPost).toHaveLength(
    paths.filter((path) => path.startsWith("/blog/")).length,
  );
  for (const path of paths.filter((path) => path.startsWith("/blog/")))
    expect(DOCUMENTATION["/blog"]).toContain(`](${path})`);
});

it("links every article's existing byline to the author's LinkedIn in HTML and Markdown", () => {
  for (const [path, meta] of Object.entries(PAGE_META)) {
    if (meta.kind !== "article") continue;
    expect(customerDocument(path)?.text, path).toMatch(
      /Updated <time datetime="\d{4}-\d{2}-\d{2}">[^<]+<\/time> by <a href="https:\/\/www\.linkedin\.com\/in\/auto-mate\/" rel="noopener">Sebastian Mertens<\/a>/u,
    );
    expect(customerDocument(`${path}.md`)?.text, path).toContain(
      "By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · ",
    );
  }
});

it("serves crawler, cache and transport metadata", async () => {
  const assets = new PagesFixture();
  const index = await worker.fetch(new Request("https://ohmyho.st/llms.txt"));
  const text = await index.text();
  expect(text).toContain("[Amerged on GitHub](https://github.com/amerged-org)");
  expect(text).not.toMatch(platformRepository);
  const robots = await worker.fetch(
    new Request("https://ohmyho.st/robots.txt"),
  );
  const rules = await robots.text();
  expect(rules).toContain(
    "User-agent: *\nContent-Signal: ai-train=yes, search=yes, ai-input=yes\nAllow: /\n",
  );
  for (const agent of [
    "Google-Extended",
    "GoogleOther",
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "ClaudeBot",
    "Claude-SearchBot",
    "Claude-User",
    "PerplexityBot",
  ]) {
    expect(rules).toContain(`User-agent: ${agent}\nAllow: /\n`);
  }
  expect(rules).toContain("\nSitemap: https://ohmyho.st/sitemap.xml\n");
  expect(robots.headers.get("cache-control")).toBe("public, max-age=3600");
  const sitemap = await worker.fetch(
    new Request("https://ohmyho.st/sitemap.xml"),
  );
  const xml = await sitemap.text();
  expect(sitemap.headers.get("cache-control")).toBe("public, max-age=3600");
  const urls = [
    ...xml.matchAll(
      /<url><loc>https:\/\/ohmyho\.st([^<]*)<\/loc><lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod><\/url>/gu,
    ),
  ];
  expect(urls.length).toBe(xml.match(/<url>/gu)?.length);
  const listed = urls.map((entry) => entry[1] ?? "");
  expect([...listed].sort()).toEqual(
    [
      "/",
      "/blog",
      ...htmlPages().filter((path) => /^(?:\/blog\/|\/vs\/)/u.test(path)),
      "/for/claude-code",
      "/for/codex",
      "/for/cursor",
      "/from/bolt",
      "/from/lovable",
      "/from/replit",
      "/from/vercel-supabase",
      "/frameworks/astro",
      "/frameworks/nextjs",
      "/frameworks/tanstack",
      "/frameworks/vite",
    ].sort(),
  );
  for (const [, path, lastmod] of urls) {
    if (path && path !== "/")
      expect(lastmod, path).toBe(PAGE_META[path]?.modified.slice(0, 10));
  }
  for (const path of ["/brand", ...htmlPages()].filter(
    (path) => !listed.includes(path),
  )) {
    const response = await worker.fetch(
      new Request(`https://ohmyho.st${path}`),
      {
        ASSETS: assets,
      },
    );
    expect(response.status, path).toBe(200);
    expect(response.headers.get("x-robots-tag"), path).toBe("noindex, follow");
  }
  for (const path of ["/blog.md", "/auth.md", "/AGENTS.md"]) {
    const document = await worker.fetch(
      new Request(`https://ohmyho.st${path}`),
    );
    expect(document.status, path).toBe(200);
    expect(document.headers.get("x-robots-tag"), path).toBe("noindex, follow");
  }
  for (const url of [
    "https://ohmyho.st/",
    "https://ohmyho.st/about",
    "https://ohmyho.st/docs",
    "https://ohmyho.st/missing",
  ]) {
    const response = await worker.fetch(new Request(url), { ASSETS: assets });
    expect(response.headers.get("strict-transport-security"), url).toBe(
      "max-age=31536000; includeSubDomains",
    );
  }
  expect(
    (await worker.fetch(new Request("https://ohmyho.st/about"))).headers.get(
      "cache-control",
    ),
  ).toBe("public, max-age=0, s-maxage=300, must-revalidate");
  const font = await worker.fetch(
    new Request("https://ohmyho.st/fonts/3386a05f6ece969e.ttf"),
    {
      ASSETS: assets,
    },
  );
  expect(font.headers.get("cache-control")).toBe(
    "public, max-age=31536000, immutable",
  );
  const logo = await worker.fetch(
    new Request("https://ohmyho.st/logos/workos.svg"),
    {
      ASSETS: assets,
    },
  );
  expect(logo.headers.get("cache-control")).toBe("public, max-age=86400");
  const favicon = await worker.fetch(
    new Request("https://ohmyho.st/favicon.svg"),
  );
  expect(favicon.headers.get("cache-control")).toBe("public, max-age=86400");
});

it("links to the Amerged GitHub organization directly below footer Status", async () => {
  const assets = new PagesFixture();
  for (const path of ["/", "/about"]) {
    const response = await worker.fetch(
      new Request("https://ohmyho.st" + path),
      {
        ASSETS: assets,
      },
    );
    const html = await response.text();
    expect(html, path).not.toMatch(platformRepository);
    const brand = html.match(
      /<div class="fbrand">[\s\S]*?<\/a>\s*<\/div>/u,
    )?.[0];
    expect(brand, path).toMatch(
      /Status(?:<\/span>)?<\/a>\s*<a class="footer-github" href="https:\/\/github\.com\/amerged-org" rel="noopener"><img src="\/logos\/github\.svg" alt="Amerged on GitHub"/u,
    );
  }
});

it("hardens the approved homepage markup for search and social", async () => {
  const assets = new PagesFixture();
  const home = await (
    await worker.fetch(new Request("https://ohmyho.st/"), { ASSETS: assets })
  ).text();
  expect(home).toContain('<main class="wrap">');
  expect(home.match(/<meta name="description"/gu)).toHaveLength(1);
  expect(home).not.toContain('href="#"');
  const columns = home.slice(
    home.indexOf('<div class="fcol">'),
    home.indexOf('<div class="fbot">'),
  );
  expect(columns.trim()).toBe(`${footerColumnsHtml()}\n  </div>`);
  expect(home).toContain('href="/philosophy"');
  expect(home).toContain('href="/open-source"');
  expect(home).not.toContain("github.com/amerged/docs");
  expect(home).toContain(
    "Next.js, Astro, Vite, TanStack and React on Postgres",
  );
  expect(home).toContain('src="logos/astro.svg" alt="Astro logo"');
  const integrations = home.match(
    /<p class="rowlbl up">through<\/p>\s*<div class="cells logos stag"[^>]*>([\s\S]*?)<\/div>/u,
  )?.[1];
  expect(integrations).toMatch(
    /<a href="https:\/\/zapier\.com\/apps\/ohmyhost\/integrations" rel="noopener" class="logo"[^>]*><span class="tile"[^>]*><img src="logos\/zapier\.svg"/u,
  );
  const unlinkedLogos = Array.from(
    (integrations ?? "").matchAll(
      /<span class="logo"><span class="tile"[^>]*><img src="logos\/([^"]+)\.svg"/gu,
    ),
    ([, logo]) => logo,
  );
  expect(unlinkedLogos).toEqual(expect.arrayContaining(["make", "composio"]));
  for (const [, source] of home.matchAll(/<img src="(logos\/[^"]+)"/gu)) {
    const response = await worker.fetch(
      new Request(`https://ohmyho.st/${source}`),
      { ASSETS: assets },
    );
    expect(response.status, source).toBe(200);
    expect(response.headers.get("content-type"), source).toBe("image/svg+xml");
  }

  for (const [img] of home.matchAll(/<img src="logos\/[^"]+"[^>]*>/gu))
    expect(img).toMatch(/width="\d+" height="\d+"/u);
  for (const [anchor] of home.matchAll(
    /<a [^>]*href="https:\/\/docs\.ohmyho\.st[^>]*>/gu,
  ))
    expect(anchor).toContain('rel="noopener"');
  for (const card of [
    'property="og:description"',
    'name="twitter:description"',
  ])
    expect(attribute(home, card)).toBe(attribute(home, 'name="description"'));
  const brand = await (
    await worker.fetch(new Request("https://ohmyho.st/brand"), {
      ASSETS: assets,
    })
  ).text();
  expect(brand.match(/<meta name="description"/gu)).toHaveLength(1);
  expect(brand).not.toMatch(
    /Nightly|AI models|No dashboard|\$71|5 accounts|omh create|myapp\.ohm\.st/u,
  );
  expect(brand).toContain("Cloud for Small Software.");
  expect(brand).toContain("ohmyhost init --dry-run");
  expect(brand).toContain(
    '<meta property="og:image" content="https://ohmyho.st/og.png">',
  );
});

it("gives every sitemap URL a self-referencing canonical in its HTML or Link header", async () => {
  const assets = new PagesFixture();
  const sitemap = await (
    await worker.fetch(new Request("https://ohmyho.st/sitemap.xml"), {
      ASSETS: assets,
    })
  ).text();
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/gu)].map(
    ([, loc]) => loc ?? "",
  );
  expect(locs.length).toBeGreaterThan(10);
  for (const loc of locs) {
    const response = await worker.fetch(new Request(loc), {
      ASSETS: assets,
      RESEARCH_FILES: new PrivateStudyFixture(),
    });
    expect(response.status, loc).toBe(200);
    expect(response.headers.get("x-robots-tag") ?? "", loc).not.toMatch(
      /noindex/iu,
    );
    const html = await response.text();
    expect(html, loc).not.toMatch(
      /<meta name="robots" content="[^"]*noindex/iu,
    );
    const tag = html.includes(`<link rel="canonical" href="${loc}">`);
    const header = (response.headers.get("link") ?? "").includes(
      `<${loc}>; rel="canonical"`,
    );
    expect(tag || header, `${loc} canonical`).toBe(true);
  }
});

class PagesFixture {
  async fetch(request: Request) {
    const path = new URL(request.url).pathname;
    if (
      !/^\/(?:pages\/[a-z0-9./-]+|logos\/[a-z0-9]+\.svg|fonts\/[a-f0-9]{16}\.ttf|og\/[a-z0-9-]+\.png|shots\/[a-z0-9-]+\.png)$/u.test(
        path,
      )
    )
      return new Response(null, { status: 404 });
    const file = new URL(`.${path}`, publicDir);
    if (!existsSync(file)) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(await readFile(file)));
  }
}

it("keeps the organization relationship separate from Sebastian’s Builder title", async () => {
  const response = await worker.fetch(new Request("https://ohmyho.st/about"), {
    ASSETS: new PagesFixture(),
  } as never);
  const graph = jsonLd(await response.text());
  const organization = graph.find((node) => node["@type"] === "Organization");
  const person = graph.find((node) => node["@type"] === "Person");
  expect(organization).toMatchObject({
    legalName: "Amerged B.V.",
    address: { addressLocality: "Venray", addressCountry: "NL" },
    founder: { "@id": "https://ohmyho.st/about#founder" },
    sameAs: ["https://github.com/amerged-org"],
  });
  // The founder's personal profile belongs to the person, never to the organization.
  expect(JSON.stringify(organization)).not.toContain("linkedin.com");
  expect(person).toMatchObject({
    "@id": "https://ohmyho.st/about#founder",
    name: "Sebastian Mertens",
    jobTitle: "Builder",
    sameAs: ["https://www.linkedin.com/in/auto-mate/"],
  });
});

it("aligns the homepage lead, search result and social previews with the small software positioning", async () => {
  const response = await worker.fetch(new Request("https://ohmyho.st/"), {
    ASSETS: new PagesFixture(),
  } as never);
  const html = await response.text();
  const description = attribute(html, 'name="description"');
  expect(description).toBe(
    "Need an alternative to Vercel, Supabase, Resend, AWS, or Azure? Start free and deploy with one prompt on the all-in-one hosting platform from OhMyHost.",
  );
  expect(description.length).toBeGreaterThanOrEqual(150);
  expect(description.length).toBeLessThanOrEqual(160);
  expect(html.match(/<p class="lede[^"]*"[^>]*>([^<]*)<\/p>/u)?.[1]).toBe(
    description,
  );
  expect(
    html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/u)?.[1]?.replace(/<[^>]+>/gu, ""),
  ).toBe("Cloud for Small Software");
  expect(html).toContain('<link rel="canonical" href="https://ohmyho.st/">');
  expect(html).not.toMatch(/<meta name="robots" content="[^"]*noindex/u);
  const title = html.match(/<title>([^<]+)<\/title>/u)?.[1];
  expect(title).toBe(
    "Cloud for Small Software | All-in-One Hosting by OhMyHost",
  );
  for (const [key, prefix] of [
    ["property", "og"],
    ["name", "twitter"],
  ]) {
    expect(attribute(html, `${key}="${prefix}:title"`)).toBe(title);
    expect(attribute(html, `${key}="${prefix}:description"`)).toBe(description);
    expect(attribute(html, `${key}="${prefix}:image"`)).toBe(
      "https://ohmyho.st/og/cloud-for-small-software.png",
    );
    expect(attribute(html, `${key}="${prefix}:image:alt"`)).toContain(
      "Cloud for Small Software",
    );
  }
  expect(attribute(html, 'property="og:site_name"')).toBe("OhMyHost");
  for (const type of ["WebSite", "Organization", "SoftwareApplication"])
    expect(jsonLd(html).find((node) => node["@type"] === type)).toMatchObject({
      name: "OhMyHost",
      url: "https://ohmyho.st/",
    });
  expect(
    jsonLd(html).find((node) => node["@type"] === "SoftwareApplication")?.[
      "description"
    ],
  ).toBe(description);
});
