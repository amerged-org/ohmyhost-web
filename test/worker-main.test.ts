import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { runInNewContext } from "node:vm";

import { describe, expect, it } from "vitest";

import {
  HOME_DESCRIPTION,
  HOME_IMAGE_PATH,
  HOME_TITLE,
} from "../src/home-positioning.js";
import { CLIENT_RELEASE } from "../src/customer-entry.js";
import { START_PROMPT, START_PROMPT_URL } from "../src/site-identity.js";
import worker from "../src/worker-main.js";

describe("public entry and unassigned Free-host fallback", () => {
  it("serves the complete shared start prompt without visitor details", async () => {
    const original = await readFile(
      new URL("../site/start-prompt.md", import.meta.url),
      "utf8",
    );
    expect(original).toContain(
      "https://ohmyho.st/skills/ohmyhost-get-started/SKILL.md",
    );
    expect(original).toContain(
      "After signing in, use the user and organization that whoami reports; never guess an account, organization or project ID.",
    );
    for (const suffix of ["", "?r=ref-example"]) {
      const result = await worker.fetch(
        new Request(START_PROMPT_URL + suffix, {
          headers: { cookie: "omh_referral=visitor" },
        }),
      );
      expect(result.status).toBe(200);
      expect(result.headers.get("content-type")).toBe(
        "text/markdown; charset=utf-8",
      );
      expect(result.headers.has("set-cookie")).toBe(false);
      expect(await result.text()).toBe(original);
    }
    const head = await worker.fetch(
      new Request(START_PROMPT_URL, { method: "HEAD" }),
    );
    expect(head.status).toBe(200);
    expect(await head.text()).toBe("");
  });

  it("serves the public home and favicon without reflecting request data", async () => {
    const assetRules = await readFile(
      new URL("../public/.assetsignore", import.meta.url),
      "utf8",
    );
    expect(assetRules).toContain("!pages/**");
    expect(assetRules).toContain("!logos/**");
    // The rules upload nothing by default, so a public directory missing here is never deployed.
    for (const entry of await readdir(new URL("../public/", import.meta.url), {
      withFileTypes: true,
    }))
      if (entry.isDirectory() && entry.name !== "research")
        expect(assetRules, `public/${entry.name} is not uploaded`).toContain(
          entry.name === ".well-known"
            ? "!.well-known/openai-apps-challenge"
            : entry.name === "review"
              ? "!review/2026-10-08/ohmyhost-review.mp4"
              : `!${entry.name}/**`,
        );
    expect(assetRules).not.toContain("!.well-known/**");
    const assets = new SiteAssetFixture();
    const home = await worker.fetch(
      new Request("https://ohmyho.st/?ticket=private-ticket"),
      {
        ASSETS: assets,
      },
    );
    expect(home.status).toBe(200);
    expect(home.headers.get("content-type")).toContain("text/html");
    const html = await home.text();
    expect(html).toContain('</a></div>\n  </div>\n  <div class="fbot">');
    expect(html).toContain("<span>© 2026 OhMyHost — Made in Europe</span>");
    expect(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/u)?.[1]).toBe(
      '<span class="thin">Cloud for</span> <span style="display:inline-block">Small Software</span>',
    );
    for (const [attribute, name] of [
      ["property", "og:title"],
      ["name", "twitter:title"],
    ])
      expect(html).toContain(
        `<meta ${attribute}="${name}" content="${HOME_TITLE}">`,
      );
    for (const [attribute, name] of [
      ["property", "og:description"],
      ["name", "twitter:description"],
    ])
      expect(html).toContain(
        `<meta ${attribute}="${name}" content="${HOME_DESCRIPTION}">`,
      );
    expect(html).toContain("From a personal tool to a production app.");
    expect(html).toContain(
      "OhMyHost is prepaid-credit hosting for apps built with",
    );
    expect(html).toContain(
      "1,000 credits. Our small-app example uses ≈ 567, including 2,000 emails. Every project shares the balance. Higher usage needs more credits.",
    );
    expect(html).not.toContain("Postgres ≈ 100–200");
    expect(html).toContain(
      "<b>Each extra project</b><span>credits it uses</span>",
    );
    expect(html).not.toContain(
      "The same information is available through MCP.",
    );
    expect(html).toContain("<b>Everything is MCP-first.</b>");
    expect(html).toContain("You can also see them in the portal.");
    const graph = JSON.parse(
      html.match(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/u,
      )?.[1] ?? "{}",
    )["@graph"] as Array<Record<string, unknown>>;
    for (const type of ["WebSite", "Organization"])
      expect(graph.find((node) => node["@type"] === type)).toMatchObject({
        name: "OhMyHost",
        alternateName: "ohmyho.st",
      });
    expect(html).toContain(`<title>${HOME_TITLE}</title>`);
    expect(html).toContain(
      "Independent comparison; no affiliation or endorsement.",
    );
    expect(html).not.toContain("An alternative. Know the differences.");
    expect(html).toContain("200 credits, free every month. No card required.");
    const pricingSection = html.slice(
      html.indexOf('<section id="price">'),
      html.indexOf('<section id="from">'),
    );
    expect(pricingSection.match(/class="note"/gu)).toHaveLength(1);
    expect(pricingSection).toContain(
      "Monthly credits expire at period end. Top-ups never expire. Usage is metered.",
    );
    // The $10 card carries one small corner chip; the copy repeats it in bold.
    const paidCard = pricingSection.slice(
      pricingSection.indexOf('<div class="plan on">'),
    );
    expect(paidCard.match(/class="keep"/gu)).toHaveLength(1);
    expect(paidCard).toContain(
      '<span class="keep">Top-ups never expire</span>',
    );
    expect(paidCard).toContain("<li>1000 credits per month, no rollover</li>");
    expect(paidCard.match(/uses credits/gu)).toHaveLength(1);
    expect(paidCard).toMatch(
      /<p class="plan-usage">uses credits<\/p>\s*<ul class="stag">/u,
    );
    expect(paidCard).toContain("<li>Email that sends</li>");
    expect(paidCard).toContain("<li>More capacity when you need it</li>");
    expect(pricingSection).toContain(
      "Get 1000 credits each paid month; buy non-expiring top-ups on Free or Paid.",
    );
    expect(pricingSection).not.toContain("fresh 1000");
    expect(html).not.toContain("skip Vercel");
    expect(html).toContain("about 30 seconds");
    expect(html).not.toContain("about two minutes");
    expect(html).not.toContain("No dashboard");
    expect(html).not.toContain("you don't get a dashboard");
    expect(html).not.toContain("No UI.");
    expect(html).not.toContain("no CLI to install");
    // The shared card carries that copy as text instead of the bare brand mark.
    expect(html).toContain(
      `<meta property="og:image" content="https://ohmyho.st${HOME_IMAGE_PATH}">`,
    );
    const header = html.match(/<nav>[\s\S]*?<\/nav>/u)?.[0];
    // One door-entry icon at the right edge replaces the two text buttons; the middle holds the start button.
    expect(header).not.toContain(">Log in<");
    expect(header).not.toContain(">Sign up<");
    expect(header).toMatch(
      /<a class="themer nav-door" href="\/login" aria-label="Log in or sign up"[^>]*><svg[^>]*aria-hidden="true">[\s\S]*?<\/svg><\/a>\s*<\/div>\s*<\/nav>$/u,
    );
    expect(header).not.toContain("intent=signup");
    expect(header?.indexOf('id="navcopy"')).toBeLessThan(
      header?.indexOf("nav-door") ?? 0,
    );
    expect(html).toContain(
      '<a href="https://docs.ohmyho.st/" rel="noopener">Docs</a>',
    );
    // Support is the agent's feedback report, explained on the docs Support page.
    expect(html).toContain(
      '<a href="https://docs.ohmyho.st/support" rel="noopener">Support</a>',
    );
    expect(html).not.toContain('href="#stack"');
    expect(header).toContain("<span>Start in 1 click</span>");
    expect(html).toContain('<dialog id="start-prompt"');
    expect(html).toMatch(/aria-label="Close" autofocus>\s*<svg/u);
    expect(html).toMatch(/data-copy-prompt-again>\s*<svg/u);
    expect(html).toContain("<span>Copy prompt</span>");
    const fallback =
      html.match(
        /<textarea class="body prompt"[^>]*>([\s\S]*?)<\/textarea>/u,
      )?.[1] ?? "";
    expect(fallback).toBe(START_PROMPT);
    expect(html).toContain(`href="${START_PROMPT_URL}"`);
    expect(html).not.toContain("If you are running inside ChatGPT");
    expect(html).not.toContain("shcopy2");
    expect(html).not.toMatch(/user_[0-9A-Z]{26}/u);
    expect(html).not.toContain("Get beta access");
    expect(html).not.toContain("Beta access");
    expect(html).not.toContain('id="beta-modal"');
    expect(html).not.toContain('id="beta-form"');
    // Cookie preferences use a dialog; the former signup modal stays removed.
    expect(html).toContain("dialog.id = 'omh-cookie-dialog'");
    expect(html.match(/rel="icon"/gu)).toHaveLength(1);
    expect(html).not.toContain("fetch('/stats.json'");
    expect(html).not.toContain('id="proof"');
    expect(html).not.toContain("intro-pending");
    expect(html).toContain("Your database, exported &amp; connected.");
    expect(html).toContain('width="96" height="96" loading="lazy"');
    expect(html).toContain(
      '<b><a href="https://www.linkedin.com/in/auto-mate/" rel="noopener">Sebastian</a></b> · Builder, OhMyHost',
    );
    expect(html).toContain('alt="Builder of OhMyHost"');
    expect(
      await readFile(
        new URL("../public/pages/index.md", import.meta.url),
        "utf8",
      ),
    ).toContain("[Sebastian](https://www.linkedin.com/in/auto-mate/)");
    const pricing = html.slice(
      html.indexOf('<section id="price">'),
      html.indexOf('<div class="slid up">'),
    );
    expect(pricing.match(/data-copy/gu)).toHaveLength(1);
    expect(
      html.slice(html.indexOf("<nav>"), html.indexOf("</nav>")),
    ).not.toContain('href="#export"');
    expect(html).toContain(
      'powered by <a href="https://amerged.com" rel="noopener">amerged.com</a>',
    );
    expect(html).toContain(
      '<a class="sales" href="/contact">Bigger than this? Talk to us.</a>',
    );
    expect(html).toContain(
      'href="https://docs.ohmyho.st/pricing" rel="noopener">See all usage rates</a>',
    );
    const comparisonStart = html.indexOf('<div class="vs stag">');
    const comparison = html.slice(
      comparisonStart,
      html.indexOf("</section>", comparisonStart),
    );
    expect(
      comparison.match(/<details class="bill" open><summary>/gu),
    ).toHaveLength(2);
    expect(comparison.match(/class="li"/gu)).toHaveLength(13);
    // In-app AI draws on shared credits. The legacy standalone AI price stays out of the bill.
    expect(comparison).not.toMatch(/AI (models|credits)/u);
    expect(html).not.toContain("AI models");
    expect(pricing).not.toContain("AI credits");
    expect(html).toContain(
      "<div><dt>1,000 emails</dt><dd>180 credits</dd></div>",
    );
    expect(comparison.match(/Functions &amp; cron/gu)).toHaveLength(2);
    for (const card of comparison.split('<div class="card').slice(1)) {
      const bill = card.indexOf('<details class="bill" open>');
      const billEnd = card.indexOf("</details>");
      expect(bill).toBeGreaterThan(card.indexOf('<p class="scen">'));
      expect(billEnd).toBeLessThan(card.indexOf('<div class="tot">'));
      expect(
        card.slice(bill, billEnd).match(/class="li"/gu)?.length,
      ).toBeGreaterThanOrEqual(6);
      expect(card.slice(billEnd)).not.toContain('class="li"');
    }
    const comparisonEnd = html.indexOf("</section>", comparisonStart);
    expect(html.indexOf("details.bill")).toBeGreaterThan(
      html.lastIndexOf("</details>", comparisonEnd),
    );
    expect(html.indexOf("details.bill")).toBeLessThan(comparisonEnd);
    expect(html).toContain(".vs .card .tot{order:-1");
    expect(html).toContain("details.bill");
    expect(html).not.toContain("Auth0");
    const navigation = {
      "sec-fetch-mode": "navigate",
      "sec-fetch-dest": "document",
    };
    for (const [cf, requestHeaders, expectedRegion] of [
      [{ country: "NL", continent: "EU" }, navigation, "eu"],
      [{ country: "US", continent: "NA" }, navigation, "us"],
      [undefined, { ...navigation, "cf-ipcountry": "NL" }, ""],
      [{ country: "NL", continent: "EU" }, {}, ""],
    ] as const) {
      const request = new Request("https://ohmyho.st/", {
        headers: requestHeaders,
      });
      Object.defineProperty(request, "cf", { value: cf });
      const response = await worker.fetch(request, { ASSETS: assets });
      const page = await response.text();
      expect(page).toContain(
        `<meta name="ohmyhost-region-hint" content="${expectedRegion}">`,
      );
      expect(response.headers.get("cache-control")).toBe(
        "sec-fetch-mode" in requestHeaders
          ? "private, no-cache"
          : "public, max-age=0, s-maxage=300, must-revalidate",
      );
      const script = [...page.matchAll(/<script>([\s\S]*?)<\/script>/gu)]
        .map((match) => match[1] ?? "")
        .find((text) => text.includes('meta[name="ohmyhost-region-hint"]'));
      expect(script).toBeDefined();
      let copied = "";
      let finishWrite!: () => void;
      const clipboardWrite = new Promise<void>((resolve) => {
        finishWrite = resolve;
      });
      let click: ((event: unknown) => Promise<void>) | undefined;
      let resetCopyIcon: (() => void) | undefined;
      let clipboardBlocked = false;
      const label = { textContent: "" };
      const status = { textContent: "" };
      const promptField = { value: fallback };
      const referral = expectedRegion === "eu" ? "ref-example & test" : "";
      const copyButtonClasses = new Set<string>();
      const copyButton = {
        matches: (selector: string) =>
          selector.includes("[data-copy-prompt-again]"),
        classList: {
          add: (name: string) => copyButtonClasses.add(name),
          remove: (name: string) => copyButtonClasses.delete(name),
        },
      };
      const button = {
        querySelector: () => label,
        closest: () => null,
        matches: (selector: string) => selector.includes("[data-start-prompt]"),
        classList: { add() {} },
      };
      const dialogClasses = new Set<string>();
      let dialogClick: ((event: unknown) => void) | undefined;
      const dialog = {
        open: false,
        classList: {
          remove: (name: string) => dialogClasses.delete(name),
          toggle: (name: string, force?: boolean) =>
            force ? dialogClasses.add(name) : dialogClasses.delete(name),
        },
        addEventListener(name: string, handler: (event: unknown) => void) {
          if (name === "click") dialogClick = handler;
        },
        getBoundingClientRect: () => ({
          left: 100,
          right: 500,
          top: 100,
          bottom: 400,
        }),
        querySelector: (selector: string) =>
          selector === "[data-copy-prompt-again]"
            ? copyButton
            : selector === "textarea.prompt"
              ? promptField
              : status,
        showModal() {
          this.open = true;
        },
        close() {
          this.open = false;
        },
      };
      const example = { textContent: fallback + "\n" };
      const other = { textContent: "Unrelated prompt" };
      const context = {
        START_PROMPT: "",
        document: {
          querySelector: (selector: string) =>
            selector.includes("ohmyhost-region-hint")
              ? { content: expectedRegion }
              : selector.includes("ohmyhost-signup-source")
                ? { content: referral }
                : null,
          querySelectorAll: (selector: string) =>
            selector === ".copy-block code.language-text"
              ? [example, other]
              : [],
          getElementById: (id: string) =>
            id === "start-prompt" ? dialog : null,
          addEventListener: (
            _name: string,
            handler: (event: unknown) => Promise<void>,
          ) => {
            click = handler;
          },
        },
        navigator: {
          clipboard: {
            writeText: async (text: string) => {
              if (clipboardBlocked) throw Error("Clipboard denied");
              copied = text;
              await clipboardWrite;
            },
          },
        },
        setTimeout: (callback: () => void) => {
          resetCopyIcon = callback;
          return 1;
        },
        clearTimeout: () => {
          resetCopyIcon = undefined;
        },
      };
      runInNewContext(script ?? "", context);
      if (!click) throw Error("Homepage copy handler missing");
      const clickEvent = (trigger: unknown) => ({
        target: { closest: () => trigger },
        preventDefault() {},
        stopImmediatePropagation() {},
      });
      const opening = click(clickEvent(button));
      expect(dialog.open).toBe(true);
      expect(status.textContent).toBe("Copying to clipboard…");
      expect(copied).toBe(promptField.value);
      expect(copied.startsWith(START_PROMPT + " ")).toBe(true);
      expect(
        copied.includes(
          "I came from https://ohmyho.st/?r=ref-example%20%26%20test.",
        ),
      ).toBe(Boolean(referral));
      expect(copied.includes("I came from")).toBe(Boolean(referral));
      expect(copied).toBe(context.START_PROMPT);
      expect(example.textContent).toBe(copied);
      expect(other.textContent).toBe("Unrelated prompt");
      finishWrite();
      await opening;
      expect(status.textContent).toMatch(/^Copied to clipboard\./u);
      expect(label.textContent).toBe("");
      expect(copied).toContain(
        expectedRegion
          ? `use ${expectedRegion.toUpperCase()} based on this browser's region unless I specify another region`
          : "ask me once whether to use EU or US unless I already specified a region",
      );
      expect(copied).toContain(
        "Keep existing projects in their current region.",
      );
      expect(dialogClasses.has("copied")).toBe(true);
      expect(copyButtonClasses.has("done")).toBe(true);
      resetCopyIcon?.();
      expect(copyButtonClasses.has("done")).toBe(false);
      expect(dialogClasses.has("copied")).toBe(true);
      copied = "";
      await click(clickEvent(copyButton));
      expect(copied).toBe(promptField.value);
      expect(copyButtonClasses.has("done")).toBe(true);
      resetCopyIcon?.();
      expect(copyButtonClasses.has("done")).toBe(false);
      await click(clickEvent(copyButton));
      clipboardBlocked = true;
      await click(clickEvent(copyButton));
      expect(copyButtonClasses.has("done")).toBe(false);
      expect(dialogClasses.has("copied")).toBe(false);
      dialogClick?.({ target: dialog, clientX: 250, clientY: 250 });
      expect(dialog.open).toBe(true);
      dialogClick?.({ target: dialog, clientX: 20, clientY: 20 });
      expect(dialog.open).toBe(false);
    }
    expect(html).not.toContain("logos/auth0.svg");
    expect(html).toContain("Bring your own auth provider or use ours.");
    expect(html).toContain("email and password sign-in on approved projects");
    expect(html).toContain(
      "Better Auth, WorkOS, or another compatible OAuth, OIDC, or SAML integration",
    );
    expect(html).toMatch(
      /<a href="https:\/\/docs\.ohmyho\.st\/application-auth"[^>]*>Set up application auth<\/a>/u,
    );
    expect(html).toContain(
      'id="auth-logos" style="grid-template-columns:repeat(3,1fr)"',
    );
    expect(
      (
        await worker.fetch(new Request("https://ohmyho.st/logos/auth0.svg"), {
          ASSETS: assets,
        })
      ).status,
    ).toBe(404);
    expect(
      (
        await worker.fetch(new Request("https://ohmyho.st/logos/workos.svg"), {
          ASSETS: assets,
        })
      ).status,
    ).toBe(200);
    const icon = await worker.fetch(
      new Request("https://ohmyho.st/favicon.svg"),
    );
    expect(await icon.text()).toContain("M30 86 H15 L27 63");
    for (const [path, mime] of [
      ["/favicon.ico", "image/x-icon"],
      ["/apple-touch-icon.png", "image/png"],
      ["/brand/assets/founder.png", "image/png"],
      ["/brand/assets/omega-light.svg", "image/svg+xml"],
    ]) {
      const response = await worker.fetch(
        new Request(`https://ohmyho.st${path}`),
        {
          ASSETS: assets,
        },
      );
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe(mime);
    }
    expect(
      (
        await worker.fetch(
          new Request(
            "https://ohmyho.st/brand/reference/2026-09-14/manifest.json",
          ),
          { ASSETS: assets },
        )
      ).status,
    ).toBe(404);
    const installer = await worker.fetch(
      new Request("https://omh.st/0.sh?r=hostmebaby&token=private"),
      { ASSETS: assets },
    );
    expect(installer.status).toBe(200);
    const installerText = await installer.text();
    expect(installerText).toContain("OHMYHOST_SIGNUP_SOURCE='hostmebaby'");
    expect(
      await (
        await worker.fetch(new Request("https://omh.st/0.sh"), {
          ASSETS: assets,
        })
      ).text(),
    ).toContain("OHMYHOST_SIGNUP_SOURCE=''");
    expect(installerText).toContain(`omh_release='${CLIENT_RELEASE}'`);
    expect(installerText).toContain(
      "Read the current project source binding first and continue its saved source",
    );
    expect(installerText).toContain(
      "honor an explicit source choice without asking again",
    );
    expect(installerText).toContain(
      "only an unbound directory without one needs the single choice",
    );
    expect(installerText).not.toMatch(/upload source path|source uploads/u);
    expect(installerText).toContain(
      "Hermes 0.21 or newer is required for interactive onboarding.",
    );
    expect(installerText.indexOf("Hermes 0.21 or newer")).toBeLessThan(
      installerText.indexOf("npm install --global"),
    );
    expect(installerText).toContain(
      "Project directory (JSON string): $omh_project_json",
    );
    expect(installerText).toContain("do not deploy a different workspace");
    expect(installerText).not.toContain("private");
    expect(installerText).not.toContain("@CLIENT_RELEASE@");
    expect((await worker.fetch(new Request("http://omh.st/0.sh"))).status).toBe(
      308,
    );
    for (const image of ["/og.png", "/logo.png"]) {
      const response = await worker.fetch(
        new Request(`https://ohmyho.st${image}`),
        {
          ASSETS: assets,
        },
      );
      expect(response.headers.get("content-type")).toBe("image/png");
      expect(
        Array.from(new Uint8Array(await response.arrayBuffer()).slice(0, 4)),
      ).toEqual([137, 80, 78, 71]);
    }
    const brand = await worker.fetch(new Request("https://ohmyho.st/brand"), {
      ASSETS: assets,
    });
    // The approved artifact carries no <link rel="canonical">, so the header supplies it.
    expect(brand.headers.get("link")).toBe(
      '<https://ohmyho.st/brand>; rel="canonical", </brand.md>; rel="alternate"; type="text/markdown"',
    );
    const preparedBrand = await readFile(
      new URL("../public/pages/brand.html", import.meta.url),
      "utf8",
    );
    expect(await brand.text()).toBe(
      preparedBrand.replace(
        "</head>",
        '<meta name="ohmyhost-region-hint" content=""></head>',
      ),
    );
    for (const path of [
      "/index.md",
      "/brand.md",
      "/api/openapi.yaml",
      "/robots.txt",
      "/sitemap.xml",
      "/mcp-tools.json",
      "/mcp.json",
      "/client-release.json",
      "/.well-known/agent-skills/index.json",
    ]) {
      const response = await worker.fetch(
        new Request(`https://ohmyho.st${path}`),
        {
          ASSETS: assets,
        },
      );
      expect(response.status).toBe(200);
      expect((await response.text()).length).toBeGreaterThan(30);
    }
    for (const path of [
      "/docs",
      "/docs/cli",
      "/docs/mcp",
      "/docs/skills",
      "/docs/domains",
      "/docs/usage",
      "/docs/backups",
    ]) {
      expect(
        (await worker.fetch(new Request(`https://ohmyho.st${path}.md`))).status,
      ).toBe(308);
    }
    const login = await worker.fetch(
      new Request(
        "https://ohmyho.st/login?r=hostmebaby&next=https://foreign.example&token=secret",
      ),
    );
    expect(login.headers.get("location")).toBe(
      "https://app.ohmyho.st/login?r=hostmebaby",
    );
    expect(home.headers.get("link")).toContain("/index.md");
    expect(home.headers.get("content-security-policy")).toContain(
      "font-src 'self'",
    );
    expect(html).not.toMatch(/fonts\.googleapis|fonts\.gstatic/u);
    expect(html).toContain('id="cookie-notice"');
    const font = (
      await readdir(new URL("../public/fonts", import.meta.url))
    ).find((name) => name.endsWith(".ttf"));
    const fontResponse = await worker.fetch(
      new Request(`https://ohmyho.st/fonts/${font}`),
      {
        ASSETS: assets,
      },
    );
    expect(fontResponse.headers.get("content-type")).toBe("font/ttf");
    expect(
      Array.from(new Uint8Array(await fontResponse.arrayBuffer()).slice(0, 4)),
    ).toEqual([0, 1, 0, 0]);
    expect(html).toContain('href="https://docs.ohmyho.st/"');
    const docs = await worker.fetch(new Request("https://ohmyho.st/docs"));
    expect(docs.status).toBe(308);
    expect(docs.headers.get("location")).toBe("https://docs.ohmyho.st/");
    const llms = await worker.fetch(new Request("https://ohmyho.st/llms.txt"));
    expect(llms.status).toBe(200);
    expect(await llms.text()).toContain(
      "/skills/ohmyhost-build-portable-app/SKILL.md",
    );
    const skill = await worker.fetch(
      new Request(
        "https://ohmyho.st/skills/ohmyhost-build-portable-app/SKILL.md",
      ),
    );
    expect(skill.status).toBe(200);
    expect(await skill.text()).toContain("feedback");
    const terms = await (
      await worker.fetch(new Request("https://ohmyho.st/terms"))
    ).text();
    expect(terms).toContain(
      "A project chooses its hosting region when it is created: US by default, or EU.",
    );
    expect(terms).not.toContain("placements are in US East");
    expect(
      await (
        await worker.fetch(new Request("https://ohmyho.st/pricing"))
      ).text(),
    ).toContain("Prices are identical in US and EU.");
    const breakdown = await (
      await worker.fetch(new Request("https://ohmyho.st/pricing/breakdown.md"))
    ).text();
    expect(breakdown).toContain(
      "| `build.sandbox.standard-3` | 60 build seconds | 1.204938 |",
    );
    expect(breakdown).toContain("24.098743 credits");
    expect(breakdown).not.toContain("1.642857");
    const privacy = await (
      await worker.fetch(new Request("https://ohmyho.st/privacy"))
    ).text();
    expect(privacy).toContain(
      "US or EU region for their PGCF application database",
    );
    expect(privacy).toContain("Contabo infrastructure in the US");
    expect(privacy).not.toContain(
      "New customer application/database placements are in US East.",
    );
    expect(html).not.toContain("private-ticket");
    expect(home.headers.get("content-security-policy")).toContain(
      "default-src 'none'",
    );
    expect(
      await (
        await worker.fetch(
          new Request("https://ohmyho.st/", { method: "HEAD" }),
        )
      ).text(),
    ).toBe("");
    expect(
      (
        await worker.fetch(new Request("https://ohmyho.st/favicon.svg"))
      ).headers.get("content-type"),
    ).toContain("image/svg+xml");
    expect(
      (await worker.fetch(new Request("https://ohmyho.st/missing"))).status,
    ).toBe(404);
  });

  it("serves screenshot PNGs unchanged and rejects paths outside their directory", async () => {
    const png = new Uint8Array(
      await readFile(new URL("../public/og/blog.png", import.meta.url)),
    );
    const requests: string[] = [];
    const assets = {
      async fetch(request: Request) {
        requests.push(request.url);
        return new URL(request.url).pathname === "/shots/missing.png"
          ? new Response(null, { status: 404 })
          : new Response(png);
      },
    };
    const url = "https://ohmyho.st/shots/lovable-github-settings.png";
    for (const method of ["GET", "HEAD"]) {
      const response = await worker.fetch(
        new Request(`${url}?ticket=private-ticket`, { method }),
        {
          ASSETS: assets,
        },
      );
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("image/png");
      expect(response.headers.get("cache-control")).toBe(
        "public, max-age=86400",
      );
      expect(new Uint8Array(await response.arrayBuffer())).toEqual(
        method === "HEAD" ? new Uint8Array() : png,
      );
    }
    expect(
      (
        await worker.fetch(new Request("https://ohmyho.st/shots/missing.png"), {
          ASSETS: assets,
        })
      ).status,
    ).toBe(404);
    expect(requests).toEqual([url, url, "https://ohmyho.st/shots/missing.png"]);
    for (const path of [
      "/shots/manifest.json",
      "/shots/nested/screenshot.png",
      "/shots/screenshot.PNG",
      "/shots/screenshot_name.png",
      "/shots/../pages/home.html",
    ])
      expect(
        (
          await worker.fetch(new Request(`https://ohmyho.st${path}`), {
            ASSETS: assets,
          })
        ).status,
        path,
      ).toBe(404);
    expect(requests).toHaveLength(3);
  });

  it("puts the responsive Ship it film above the original diagram and searchable features", async () => {
    const ASSETS = new SiteAssetFixture();
    const home = await worker.fetch(new Request("https://ohmyho.st/"), {
      ASSETS,
    });
    const html = await home.text();
    const header =
      html.match(/<header class="concept">[\s\S]*?<\/header>/u)?.[0] ?? "";
    expect(header).toContain("<video");
    expect(header).toContain('preload="none"');
    expect(header).not.toContain("autoplay");
    expect(header).not.toContain('id="halo"');
    expect(header).toContain(HOME_DESCRIPTION);
    expect(header).toContain("Watch the film");
    expect(header).not.toContain('class="byline"');
    expect(header).not.toContain("data-seek=");
    expect(header.indexOf('class="founder"')).toBeLessThan(
      header.indexOf('class="agent-row harnesses"'),
    );
    const agents = [
      "Codex",
      "Claude Code",
      "ChatGPT",
      "Antigravity",
      "Grok Build",
      "Hermes",
    ];
    expect(
      Array.from(
        header.matchAll(/data-harness="([^"]+)"/gu),
        (match) => match[1],
      ),
    ).toEqual(agents);
    agents.forEach((_, i) =>
      expect(header).toContain(`/video/agent-${i}.webp`),
    );
    for (const shape of ["wide", "tall"]) {
      expect(header).toContain(`/video/ship-it-${shape}.webp`);
      expect(header).toContain(`/video/ship-it-${shape}.mp4?v=23`);
    }
    expect(header).toContain("/video/ship-it.en.vtt?v=23");
    expect(header).toContain('datetime="PT1M12S"');
    expect(html).not.toContain('id="templates"');
    expect(html).not.toContain("Example app templates");
    expect(home.headers.get("content-security-policy")).toContain(
      "media-src 'self'",
    );
    const section =
      html.match(/<section id="features"[\s\S]*?<\/section>/u)?.[0] ?? "";
    expect(html.indexOf(section)).toBeGreaterThan(html.indexOf("</header>"));
    expect(section).toContain("Plug-and-play hosting for AI coding agents");
    expect(html.match(/id="halo"/gu)).toHaveLength(1);
    expect(section.match(/<animateMotion /gu)).toHaveLength(11);
    const md = await (
      await worker.fetch(new Request("https://ohmyho.st/index.md"), { ASSETS })
    ).text();
    const groups = [
      ...section.matchAll(/<div><h3>([^<]+)<\/h3>([\s\S]*?)<\/div>/gu),
    ];
    expect(groups.map((group) => group[1])).toEqual([
      "Deploy",
      "Data",
      "AI &amp; compute",
      "Connect",
      "Manage",
      "Automate",
    ]);
    for (const group of groups)
      expect(group[2]?.match(/<a href=/gu)).toHaveLength(5);
    const schema = JSON.parse(
      html.match(
        /<script type="application\/ld\+json">([\s\S]*?)<\/script>/u,
      )?.[1] ?? "{}",
    )["@graph"] as Array<{ featureList?: string[] }>;
    const names = schema.find((node) => node.featureList)?.featureList ?? [];
    expect(new Set(names).size).toBe(30);
    for (const name of names) {
      expect(section).toContain(name);
      expect(md).toContain("[" + name + "](");
    }
    for (const title of [
      "Table watches",
      "Scheduled SQL",
      "Make connections",
      "n8n workflows",
      "Zapier workflows",
      "Live previews",
      "Dev and Prod",
      "Database backups",
      "AI credits",
      "Container jobs",
      "PDF generation",
    ]) {
      expect(section.indexOf(title)).toBeGreaterThan(
        section.indexOf('id="halo"'),
      );
      expect(md).toContain(title);
    }
  });

  it("serves only the launch assets and forwards byte ranges without visitor data", async () => {
    const requests: Request[] = [];
    const ASSETS = {
      async fetch(req: Request) {
        requests.push(req);
        return new Response(new Uint8Array([0, 1]), {
          status: 206,
          headers: { "content-range": "bytes 0-1/10" },
        });
      },
    };
    for (const [file, type] of [
      ["ship-it-wide.mp4", "video/mp4"],
      ["ship-it-tall.mp4", "video/mp4"],
      ["ship-it-wide.webp", "image/webp"],
      ["ship-it-tall.webp", "image/webp"],
      ["ship-it.en.vtt", "text/vtt"],
    ]) {
      const url = "https://ohmyho.st/video/" + file;
      const response = await worker.fetch(
        new Request(url + "?r=demo", {
          headers: { range: "bytes=0-1", cookie: "private=1" },
        }),
        { ASSETS },
      );
      expect(response.status).toBe(206);
      expect(response.headers.get("content-type")).toContain(type);
      expect(response.headers.get("content-range")).toBe("bytes 0-1/10");
      expect(requests.at(-1)?.url).toBe(url);
      expect(requests.at(-1)?.headers.get("range")).toBe("bytes=0-1");
      expect(requests.at(-1)?.headers.has("cookie")).toBe(false);
    }
    expect(
      (
        await worker.fetch(new Request("https://ohmyho.st/video/outtake.mp4"), {
          ASSETS,
        })
      ).status,
    ).toBe(404);
    expect(requests).toHaveLength(5);
  });

  it("lets a browser seek in the demo when static assets ignore Range", async () => {
    const ASSETS = {
      async fetch() {
        return new Response(new Uint8Array([0, 1, 2, 3, 4]), {
          headers: { "content-length": "5", etag: '"demo"' },
        });
      },
    };
    const get = (range: string, extra: Record<string, string> = {}) =>
      worker.fetch(
        new Request("https://ohmyho.st/video/ship-it-wide.mp4", {
          headers: { range, ...extra },
        }),
        { ASSETS },
      );
    for (const [range, expected, body] of [
      ["bytes=0-", "0-4", [0, 1, 2, 3, 4]],
      ["bytes=0-1", "0-1", [0, 1]],
      ["bytes=2-", "2-4", [2, 3, 4]],
      ["bytes=-2", "3-4", [3, 4]],
    ] as const) {
      const response = await get(range);
      expect(response.status).toBe(206);
      expect(response.headers.get("content-range")).toBe(`bytes ${expected}/5`);
      expect(response.headers.get("accept-ranges")).toBe("bytes");
      expect(response.headers.get("content-length")).toBe(String(body.length));
      expect([...new Uint8Array(await response.arrayBuffer())]).toEqual(body);
    }
    expect((await get("bytes=5-")).status).toBe(416);
    expect((await get("bytes=1-3", { "if-range": '"older"' })).status).toBe(
      200,
    );
  });

  it("keeps the embargoed study outside the public asset bundle", async () => {
    const publicRoot = new URL("../public/", import.meta.url);
    const rules = await readFile(new URL(".assetsignore", publicRoot), "utf8");
    expect(rules).not.toMatch(/^!\/?research(?:\/|$)/mu);
    await expect(
      readFile(new URL("research/vibe-coding-study-2027.pdf", publicRoot)),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("serves the original reviewed MP4 and preserves the asset response without forwarding credentials", async () => {
    const url = "https://ohmyho.st/review/2026-10-08/ohmyhost-review.mp4";
    const bytes = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]);
    const requests: Request[] = [];
    const assets = {
      async fetch(request: Request) {
        requests.push(request);
        return new Response(request.method === "HEAD" ? null : bytes, {
          headers: {
            "content-type": "video/mp4",
            "content-length": String(bytes.length),
            etag: '"review-video"',
          },
        });
      },
    };
    for (const method of ["GET", "HEAD"]) {
      const response = await worker.fetch(
        new Request(`${url}?token=private`, {
          method,
          headers: {
            authorization: "Bearer private",
            cookie: "private",
            range: "bytes=0-3",
            "if-range": '"review-video"',
            "if-none-match": '"different-video"',
          },
        }),
        { ASSETS: assets },
      );
      // Static assets currently return the complete file for Range requests.
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("video/mp4");
      expect(response.headers.get("content-length")).toBe(String(bytes.length));
      expect(response.headers.get("etag")).toBe('"review-video"');
      expect(response.headers.get("content-range")).toBeNull();
      expect(response.headers.get("cache-control")).toBe(
        "public, max-age=31536000, immutable",
      );
      expect(response.headers.get("content-security-policy")).toContain(
        "media-src 'self'",
      );
      expect(new Uint8Array(await response.arrayBuffer())).toEqual(
        method === "HEAD" ? new Uint8Array() : bytes,
      );
    }
    for (const [index, request] of requests.entries()) {
      expect(request.url).toBe(url);
      expect(request.method).toBe(index === 0 ? "GET" : "HEAD");
      expect([...request.headers]).toEqual([
        ["if-none-match", '"different-video"'],
        ["if-range", '"review-video"'],
        ["range", "bytes=0-3"],
      ]);
    }
    const partial = await worker.fetch(new Request(url), {
      ASSETS: {
        fetch: async () =>
          new Response(bytes.slice(0, 4), {
            status: 206,
            headers: {
              "content-range": "bytes 0-3/8",
              "content-length": "4",
              "accept-ranges": "bytes",
            },
          }),
      },
    });
    expect(partial.status).toBe(206);
    expect(partial.headers.get("content-range")).toBe("bytes 0-3/8");
    expect(partial.headers.get("content-length")).toBe("4");
    expect(partial.headers.get("accept-ranges")).toBe("bytes");
    expect(new Uint8Array(await partial.arrayBuffer())).toEqual(
      bytes.slice(0, 4),
    );
    const unchanged = await worker.fetch(new Request(url), {
      ASSETS: { fetch: async () => new Response(null, { status: 304 }) },
    });
    expect(unchanged.status).toBe(304);
    expect(await unchanged.text()).toBe("");
    expect((await worker.fetch(new Request(url))).status).toBe(503);
    const missing = await worker.fetch(new Request(url), {
      ASSETS: { fetch: async () => new Response(null, { status: 404 }) },
    });
    expect(missing.status).toBe(404);
    expect(missing.headers.get("cache-control")).toBe("no-store");
    for (const path of [
      "/review/2026-10-08/raw.png",
      "/review/2026-10-08/manifest.json",
      "/review/2026-10-08/other.mp4",
      "/review/2026-10-08/ohmyhost-review-v4.mp4",
      "/review/2026-10-08/ohmyhost-review.mp4/",
      "/review/2026-10-08/ohmyhost-review-v2.mp4/",
      "/review/2026-10-08/ohmyhost-review-v3.mp4/",
      "/review/2026-10-09/ohmyhost-review.mp4",
    ])
      expect(
        (
          await worker.fetch(new Request(`https://ohmyho.st${path}`), {
            ASSETS: assets,
          })
        ).status,
      ).toBe(404);
    expect(requests).toHaveLength(2);
    expect(
      (
        await worker.fetch(new Request(url, { method: "POST" }), {
          ASSETS: assets,
        })
      ).status,
    ).toBe(405);
    const assetRules = await readFile(
      new URL("../public/.assetsignore", import.meta.url),
      "utf8",
    );
    expect(assetRules).toContain("!review/2026-10-08/ohmyhost-review.mp4");
    expect(assetRules).not.toContain("!review/**");
  });

  it("serves the revised review video while preserving the original immutable bytes", async () => {
    const url = "https://ohmyho.st/review/2026-10-08/ohmyhost-review-v2.mp4";
    const bytes = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]);
    const requests: Request[] = [];
    const assets = {
      async fetch(request: Request) {
        requests.push(request);
        return new Response(request.method === "HEAD" ? null : bytes);
      },
    };
    for (const method of ["GET", "HEAD"]) {
      const response = await worker.fetch(new Request(url, { method }), {
        ASSETS: assets,
      });
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("video/mp4");
      expect(response.headers.get("cache-control")).toBe(
        "public, max-age=31536000, immutable",
      );
      expect(new Uint8Array(await response.arrayBuffer())).toEqual(
        method === "HEAD" ? new Uint8Array() : bytes,
      );
    }
    expect(requests.map((request) => [request.url, request.method])).toEqual([
      [url, "GET"],
      [url, "HEAD"],
    ]);
    const original = await readFile(
      new URL(
        "../public/review/2026-10-08/ohmyhost-review.mp4",
        import.meta.url,
      ),
    );
    expect(createHash("sha256").update(original).digest("hex")).toBe(
      "5c85bca243f532b0b26162673f9ded7fbf73d6dadd7f04799d6af93a7134cb2f",
    );
    const rules = await readFile(
      new URL("../public/.assetsignore", import.meta.url),
      "utf8",
    );
    expect(rules).toContain("!review/2026-10-08/ohmyhost-review-v2.mp4");
    expect(rules).not.toContain("!review/**");
    expect(rules).not.toContain("!review/2026-10-08/**");
  });

  it("serves the comparison review video while preserving the second immutable version", async () => {
    const url = "https://ohmyho.st/review/2026-10-08/ohmyhost-review-v3.mp4";
    const bytes = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]);
    const requests: Request[] = [];
    const assets = {
      async fetch(request: Request) {
        requests.push(request);
        return new Response(request.method === "HEAD" ? null : bytes);
      },
    };
    for (const method of ["GET", "HEAD"]) {
      const response = await worker.fetch(new Request(url, { method }), {
        ASSETS: assets,
      });
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("video/mp4");
      expect(new Uint8Array(await response.arrayBuffer())).toEqual(
        method === "HEAD" ? new Uint8Array() : bytes,
      );
    }
    expect(requests.map((request) => [request.url, request.method])).toEqual([
      [url, "GET"],
      [url, "HEAD"],
    ]);
    const previous = await readFile(
      new URL(
        "../public/review/2026-10-08/ohmyhost-review-v2.mp4",
        import.meta.url,
      ),
    );
    expect(createHash("sha256").update(previous).digest("hex")).toBe(
      "940ad3dd4d79fae4a1178fbbdcc5bc1faa844a872c8ef9d55b2afc7429a18a8b",
    );
    const rules = await readFile(
      new URL("../public/.assetsignore", import.meta.url),
      "utf8",
    );
    expect(rules).toContain("!review/2026-10-08/ohmyhost-review-v3.mp4");
    expect(rules).not.toContain("!review/**");
    expect(rules).not.toContain("!review/2026-10-08/**");
  });

  it("serves the exact plaintext domain challenge and strips request credentials", async () => {
    const challenge = await readFile(
      new URL("../public/.well-known/openai-apps-challenge", import.meta.url),
      "utf8",
    );
    expect(challenge).toBe("Yg48eH8K2D6mhlVlVhLHj0s7Mdh_BGNd7bGZ4HHRxvE");
    expect(new TextEncoder().encode(challenge)).toHaveLength(43);
    const requests: Request[] = [];
    const assets = {
      async fetch(request: Request) {
        requests.push(request);
        return new Response(challenge);
      },
    };
    const url = "https://ohmyho.st/.well-known/openai-apps-challenge";
    for (const method of ["GET", "HEAD"]) {
      const response = await worker.fetch(
        new Request(url + "?token=private", {
          method,
          headers: { authorization: "Bearer private", cookie: "private" },
        }),
        { ASSETS: assets },
      );
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe(
        "text/plain; charset=utf-8",
      );
      expect(response.headers.get("cache-control")).toBe("no-store");
      expect(await response.text()).toBe(method === "HEAD" ? "" : challenge);
    }
    expect(requests).toHaveLength(2);
    for (const [index, request] of requests.entries()) {
      expect(request.url).toBe(url);
      expect(request.method).toBe(index === 0 ? "GET" : "HEAD");
      expect(request.headers.has("authorization")).toBe(false);
      expect(request.headers.has("cookie")).toBe(false);
    }
    expect((await worker.fetch(new Request(url))).status).toBe(503);
    const missing = await worker.fetch(new Request(url), {
      ASSETS: { fetch: async () => new Response("not found", { status: 404 }) },
    });
    expect(missing.status).toBe(404);
    expect(await missing.text()).toBe("");
    expect(
      (
        await worker.fetch(new Request(url, { method: "POST" }), {
          ASSETS: assets,
        })
      ).status,
    ).toBe(405);
    for (const path of [
      "/.well-known/openai-apps-challenge/",
      "/.well-known/openai-apps-challenge.txt",
      "/.well-known/other-challenge",
    ])
      expect(
        (
          await worker.fetch(new Request("https://ohmyho.st" + path), {
            ASSETS: assets,
          })
        ).status,
      ).toBe(404);
    expect(requests).toHaveLength(2);
  });

  it("moves legacy documentation directly to its canonical HTML or Markdown page", async () => {
    const routes: Record<string, string> = {
      "/docs": "/",
      "/docs/": "/",
      "/docs.md": "/index.md",
      "/docs/index.md": "/llms.txt",
      "/docs/mcp": "/agents/mcp",
      "/docs/agents/mcp.md": "/agents/mcp.md",
      "/docs/mcp.md": "/agents/mcp.md",
      "/docs/nextjs": "/frameworks/nextjs",
      "/docs/vite": "/frameworks/vite",
      "/docs/react.md": "/frameworks/vite.md",
      "/docs/tanstack": "/frameworks/tanstack",
      "/docs/postgres": "/database",
      "/docs/credits": "/usage",
      "/docs/spend-cap": "/budgets",
      "/docs/dev-and-prod": "/environments",
      "/docs/changelog": "/changelog",
      "/docs/cli/": "/cli",
      "/docs/missing.md": "/missing.md",
      "/api": "/api",
      "/api.md": "/api.md",
      "/llms-full.txt": "/llms-full.txt",
    };
    for (const [path, target] of Object.entries(routes))
      for (const method of ["GET", "HEAD"]) {
        const response = await worker.fetch(
          new Request(
            `https://ohmyho.st${path}?token=private&next=https://foreign.example`,
            {
              method,
            },
          ),
        );
        expect(response.status).toBe(308);
        expect(response.headers.get("location")).toBe(
          `https://docs.ohmyho.st${target}`,
        );
        expect(response.headers.get("vary")).toBe("Accept");
        expect(await response.text()).toBe("");
      }
    for (const path of ["/docs", "/docs/cli", "/api"]) {
      const response = await worker.fetch(
        new Request(`https://ohmyho.st${path}`, {
          headers: { accept: "text/markdown" },
        }),
      );
      expect(response.headers.get("location")).toBe(
        `https://docs.ohmyho.st${path === "/docs" ? "/index" : path.replace("/docs", "")}.md`,
      );
      expect(
        (
          await worker.fetch(
            new Request(`https://ohmyho.st${path}`, { method: "POST" }),
          )
        ).status,
      ).toBe(405);
    }
    const config = await worker.fetch(
      new Request("https://ohmyho.st/mcp.json"),
    );
    expect(await config.json()).toEqual({
      mcpServers: {
        ohmyho: {
          command: "ohmyhost-mcp",
          env: { OHMYHOST_ENVIRONMENT: "production" },
        },
      },
    });
    const release = await worker.fetch(
      new Request("https://ohmyho.st/client-release.json"),
    );
    expect(await release.json()).toEqual({
      version: CLIENT_RELEASE,
      manifest_url: `https://ohmyho.st/releases/${CLIENT_RELEASE}/manifest.json`,
    });
    const index = await worker.fetch(new Request("https://ohmyho.st/llms.txt"));
    const text = await index.text();
    expect(text).toContain("Builder Sebastian Mertens");
    expect(text).toContain("https://docs.ohmyho.st/quickstart.md");
    expect(text).not.toContain("https://ohmyho.st/docs/");
    expect(text).toContain("https://ohmyho.st/mcp.json");
    expect(text).toContain("Develop and save app versions with ohmyhost");
    expect(text).toContain("https://app.ohmyho.st/mcp");
    expect(text).toContain("For clients that support authenticated remote MCP");
    expect(text).toContain("Connected chats use client-managed OAuth");
    expect(text).toContain(
      "A new app developed entirely in chat starts with managed versions",
    );
    expect(text).toContain(
      "existing server binding and an explicit source choice remain authoritative",
    );
    expect(text).toContain(
      "Local agents retain their CLI login or private automation credential",
    );
    const rulesResponse = await worker.fetch(
      new Request("https://ohmyho.st/AGENTS.md"),
    );
    const authResponse = await worker.fetch(
      new Request("https://ohmyho.st/auth.md"),
    );
    for (const response of [rulesResponse, authResponse]) {
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toContain("text/markdown");
    }
    const rules = await rulesResponse.text();
    const authentication = await authResponse.text();
    const authRouting = authentication.slice(
      0,
      authentication.indexOf("## Connected chat"),
    );
    const entryRule = rules.match(/^2\. (.+)$/mu)?.[1] ?? "";
    for (const guidance of [authRouting, entryRule]) {
      expect(guidance).toMatch(
        /execution environment.*reachable checkout.*saved project binding/u,
      );
      expect(guidance).toMatch(
        /matching local CLI\/MCP profile or private token source.*explicitly chooses remote/u,
      );
      expect(guidance).toMatch(/remote tools alone does not choose/u);
      expect(guidance).toMatch(
        /verify.*identity and workspace.*continuing.*stop.*mismatch/u,
      );
    }
    expect(rules).toContain("server's current source binding comes first");
    expect(rules).toContain("An explicit choice skips that question");
    expect(rules).toContain("secret_input_request and its private portal link");
    expect(rules).toContain("stdin command from secret_set_command");
    expect(authentication).toContain(
      "No copied API token or device-code login is needed",
    );
    expect(authentication).toContain("same person as the chat connection");
    expect(authentication).toContain(
      "local stdio MCP server uses that saved CLI login",
    );
    const sitemap = await worker.fetch(
      new Request("https://ohmyho.st/sitemap.xml"),
    );
    expect(await sitemap.text()).not.toContain("https://ohmyho.st/docs");
    const unsafe = await worker.fetch(
      new Request("https://ohmyho.st/docs//foreign.example/path.md"),
    );
    expect(new URL(unsafe.headers.get("location") ?? "").origin).toBe(
      "https://docs.ohmyho.st",
    );
  });

  it.each([
    ["GET", "/chatgpt-plugin"],
    ["HEAD", "/chatgpt-plugin/?utm_source=example"],
  ])("opens the official ChatGPT listing for %s %s", async (method, path) => {
    const response = await worker.fetch(
      new Request(`https://ohmyho.st${path}`, { method }),
    );
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(
      "https://chatgpt.com/plugins/plugin_asdk_app_6ac65badeff48191b585ba035bb78f6b",
    );
  });

  it("redirects bare and unassigned Free hosts to the fixed home without ticket or query", async () => {
    for (const method of ["GET", "HEAD"]) {
      const response = await worker.fetch(
        new Request(
          "https://www.ohmyho.st/pricing?r=hostmebaby&token=private",
          { method },
        ),
      );
      expect(response.status).toBe(308);
      expect(response.headers.get("location")).toBe(
        "https://ohmyho.st/pricing?r=hostmebaby&token=private",
      );
      expect(await response.text()).toBe("");
      expect(
        (
          await worker.fetch(
            new Request("http://www.ohmyho.st/docs/mcp?r=one&r=two"),
          )
        ).headers.get("location"),
      ).toBe("https://ohmyho.st/docs/mcp?r=one&r=two");
    }
    for (const host of [
      "omh.st",
      "check.omh.st",
      "dev.check.omh.st",
      "calm-river-builds.check.omh.st",
      "dev-calm-river-builds.dev.check.omh.st",
    ]) {
      for (const method of ["GET", "HEAD"]) {
        const response = await worker.fetch(
          new Request(
            `https://${host}/private?ticket=private-ticket&next=https://foreign.example`,
            { method },
          ),
        );
        expect(response.status).toBe(302);
        expect(response.headers.get("location")).toBe("https://ohmyho.st/");
        expect(response.headers.get("cache-control")).toBe("no-store");
        expect(response.headers.get("referrer-policy")).toBe("no-referrer");
        expect(await response.text()).toBe("");
        const referred = await worker.fetch(
          new Request(
            `https://${host}/private?r=hostmebaby&ticket=private-ticket&next=https://foreign.example`,
            { method },
          ),
        );
        expect(referred.headers.get("location")).toBe(
          host === "omh.st" || host === "check.omh.st"
            ? "https://ohmyho.st/?r=hostmebaby"
            : "https://ohmyho.st/",
        );
        const ambiguous = await worker.fetch(
          new Request(`https://${host}/?r=one&r=two`, { method }),
        );
        expect(ambiguous.headers.get("location")).toBe("https://ohmyho.st/");
      }
    }
  });

  it("does not redirect writes, protected API hosts or foreign domains", async () => {
    for (const host of [
      "ohmyho.st",
      "omh.st",
      "check.omh.st",
      "missing.check.omh.st",
    ]) {
      const response = await worker.fetch(
        new Request(`https://${host}/`, {
          method: "POST",
          body: "private-payload",
        }),
      );
      expect(response.status).toBe(405);
      expect(response.headers.has("location")).toBe(false);
      expect(await response.text()).not.toContain("private-payload");
    }
    for (const host of [
      "app.ohmyho.st",
      "dev.app.ohmyho.st",
      "poc.waitrez.com",
      "foreigncheck.omh.st",
      "check.omh.st.foreign.example",
      "ohm.st",
    ]) {
      const response = await worker.fetch(
        new Request(`https://${host}/`, { headers: { host: "ohmyho.st" } }),
      );
      expect(response.status).toBe(404);
      expect(response.headers.has("location")).toBe(false);
    }
  });
});

it("serves only pinned public client assets and strips credentials before the asset binding", async () => {
  const fixture = new PublicAssetFixture();
  const url = `https://ohmyho.st/releases/${CLIENT_RELEASE}/ohmyhost-product-cli-${CLIENT_RELEASE}.tgz`;
  const response = await worker.fetch(
    new Request(url + "?token=private", {
      headers: { authorization: "Bearer private", cookie: "private" },
    }),
    { ASSETS: fixture },
  );
  expect(response.status).toBe(200);
  expect(await response.text()).toBe("test-client-archive");
  expect(response.headers.get("cache-control")).toContain("immutable");
  expect(fixture.requests).toHaveLength(1);
  expect(fixture.requests[0]?.url).toBe(url);
  expect(fixture.requests[0]?.headers.has("authorization")).toBe(false);
  expect(fixture.requests[0]?.headers.has("cookie")).toBe(false);
  expect((await worker.fetch(new Request(url))).status).toBe(503);
  const unknown = await worker.fetch(
    new Request("https://ohmyho.st/releases/0.1.1/.env.local"),
    {
      ASSETS: fixture,
    },
  );
  expect(unknown.status).toBe(404);
  expect(fixture.requests).toHaveLength(1);
  expect(
    (
      await worker.fetch(
        new Request("https://ohmyho.st/.well-known/skills/index.json"),
      )
    ).headers.get("content-type"),
  ).toContain("application/json");
  const index = await (
    await worker.fetch(
      new Request("https://ohmyho.st/.well-known/skills/index.json"),
    )
  ).json();
  expect(index.skills).toHaveLength(10);
  expect(index.skills).toContainEqual(
    expect.objectContaining({
      name: "ohmyhost-deploy",
      url: "https://ohmyho.st/skills/ohmyhost-deploy/SKILL.md",
    }),
  );
  for (const entry of index.skills) {
    const document = await worker.fetch(new Request(entry.url));
    expect(document.status).toBe(200);
    expect(await document.text()).toContain(`name: ${entry.name}`);
  }
  // Only the current release is downloadable; superseded versions never reach assets.
  const currentUrl = `https://ohmyho.st/releases/${CLIENT_RELEASE}/ohmyhost-product-cli-${CLIENT_RELEASE}.tgz`;
  expect(
    (await worker.fetch(new Request(currentUrl), { ASSETS: fixture })).status,
  ).toBe(200);
  expect(fixture.requests).toHaveLength(2);
  for (const retired of ["0.1.9", "0.1.8", "0.1.7", "0.1.6", "0.1.5"])
    expect(
      (
        await worker.fetch(
          new Request(
            `https://ohmyho.st/releases/${retired}/ohmyhost-customer-runtime-${retired}.tgz`,
          ),
          { ASSETS: fixture },
        )
      ).status,
    ).toBe(404);
  for (const invalid of [
    "https://ohmyho.st/releases/0.1.3/ohmyhost-product-cli-0.1.3.tgz",
    "https://ohmyho.st/releases/0.1.0/manifest.json",
    "https://ohmyho.st/releases/0.1.4/ohmyhost-product-cli-0.1.4.tgz",
    `https://ohmyho.st/releases/${CLIENT_RELEASE}/ohmyhost-product-cli-0.1.3.tgz`,
    "https://ohmyho.st/releases/0.1.9/manifest.json",
    `https://ohmyho.st/releases/${CLIENT_RELEASE}/.env.local`,
  ])
    expect(
      (await worker.fetch(new Request(invalid), { ASSETS: fixture })).status,
    ).toBe(404);
  expect(fixture.requests).toHaveLength(2);
});

class PublicAssetFixture {
  readonly requests: Request[] = [];
  async fetch(request: Request) {
    this.requests.push(request);
    return new Response("test-client-archive", {
      headers: { "content-type": "application/gzip" },
    });
  }
}

class SiteAssetFixture {
  async fetch(request: Request) {
    const path = new URL(request.url).pathname;
    if (
      ![
        "/pages/home.html",
        "/pages/og.png",
        "/pages/logo.png",
        "/pages/brand.html",
        "/pages/index.md",
        "/pages/brand.md",
        "/pages/openapi.yaml",
        "/pages/0.sh",
        "/logos/workos.svg",
      ].includes(path) &&
      !/^\/pages\/brand-assets\/[a-z0-9-]+\.(?:svg|png|ico)$/u.test(path) &&
      !/^\/fonts\/[a-f0-9]{16}\.ttf$/u.test(path)
    )
      return new Response(null, { status: 404 });
    const text = await readFile(new URL(`../public${path}`, import.meta.url));
    return new Response(new Uint8Array(text));
  }
}

describe("signup attribution", () => {
  const creator = "sp-j27-zac-yt-desc";
  const creatorLabels =
    "utm_source=zac&utm_medium=paid_creator&utm_campaign=omh_jan27&utm_content=yt-desc";
  const portal = "https://app.ohmyho.st/login";

  it.each([
    ["zac", "yt-desc"],
    ["zac", "yt-pin"],
    ["zac", "skool"],
    ["pe48", "yt-desc"],
    ["josh", "yt-desc"],
    ["vibebauer", "nl"],
    ["vibebauer", "x1"],
    ["vibebauer", "x2"],
    ["dhruvam", "x1"],
    ["jeff", "x1"],
    ["maurice", "x1"],
    ["zain", "yt-desc"],
  ])(
    "maps the registered %s/%s placement at sign-in",
    async (alias, placement) => {
      const r = `sp-j27-${alias}-${placement}`;
      const response = await worker.fetch(
        new Request(
          `https://ohmyho.st/login?r=${r}&intent=signup&token=private&utm_extra=private`,
        ),
      );
      expect(response.status).toBe(302);
      const target = new URL(response.headers.get("location") ?? "");
      expect(target.origin + target.pathname).toBe(portal);
      expect([...target.searchParams]).toEqual(
        Object.entries({
          r,
          intent: "signup",
          utm_source: alias,
          utm_medium: "paid_creator",
          utm_campaign: "omh_jan27",
          utm_content: placement,
        }),
      );
      expect(response.headers.get("set-cookie")).toBe(
        `omh_referral=${r}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000`,
      );
    },
  );

  it("preserves the winning source through the prompt and both routes to the portal", async () => {
    const page = await worker.fetch(
      new Request(`https://ohmyho.st/?r=${creator}&token=private`, {
        headers: { cookie: "omh_referral=sp-j27-vibebauer-x2" },
      }),
      { ASSETS: new SiteAssetFixture() },
    );
    const html = await page.text();
    expect(page.headers.get("cache-control")).toBe("no-store");
    const cookie = page.headers.get("set-cookie")?.split(";")[0] ?? "";
    expect(cookie).toBe("omh_referral=" + creator);
    expect(html).toContain(`href="/login?r=${creator}"`);
    expect(html).not.toMatch(
      /href="https:\/\/(?:docs\.ohmyho\.st|github\.com)[^"]*sp-j27/u,
    );
    const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/gu)].find(
      (match) => match[1]?.includes('meta[name="ohmyhost-region-hint"]'),
    )?.[1];
    const meta = html.match(
      /<meta name="ohmyhost-signup-source" content="([^"]+)"([^>]*)>/u,
    );
    const prompt = { value: START_PROMPT };
    runInNewContext(script ?? "", {
      document: {
        querySelector: (selector: string) =>
          selector.includes("signup-source")
            ? {
                content: meta?.[1],
                dataset: {
                  creator: meta?.[2]?.includes('data-creator="true"')
                    ? "true"
                    : undefined,
                },
              }
            : null,
        querySelectorAll: () => [],
        getElementById: (id: string) =>
          id === "start-prompt"
            ? { querySelector: () => prompt, addEventListener() {} }
            : null,
        addEventListener() {},
      },
    });
    expect(prompt.value).toContain(`https://ohmyho.st/login?r=${creator}`);
    expect(prompt.value).not.toMatch(/token|utm_/u);
    const login = await worker.fetch(
      new Request("https://ohmyho.st/login", { headers: { cookie } }),
    );
    expect(login.headers.get("location")).toBe(
      `${portal}?r=${creator}&${creatorLabels}`,
    );
    const direct = await worker.fetch(
      new Request("https://ohmyho.st/", { headers: { cookie } }),
      {
        ASSETS: {
          fetch: async () =>
            new Response(
              `<a href="${portal}">Sign in</a><a href="${portal}?r=ref-example">Partner</a>`,
            ),
        },
      },
    );
    expect(await direct.text()).toBe(
      `<a href="${portal}?r=${creator}&amp;${creatorLabels.replaceAll("&", "&amp;")}">Sign in</a><a href="${portal}?r=ref-example">Partner</a>`,
    );
  });

  it.each(["ref-example", "flag-example"])(
    "never overwrites a %s cookie with a creator link",
    async (partner) => {
      const request = (path: string) =>
        new Request(`https://ohmyho.st${path}?r=${creator}`, {
          headers: { cookie: "omh_referral=" + partner },
        });
      const assets = { ASSETS: new SiteAssetFixture() };
      const landing = await worker.fetch(request("/pricing"), assets);
      expect(landing.headers.has("set-cookie")).toBe(false);
      const html = await landing.text();
      expect(html).toContain(
        `<meta name="ohmyhost-signup-source" content="${partner}">`,
      );
      expect(html).toContain(`href="/login?r=${partner}"`);
      expect(
        (await worker.fetch(request("/login"))).headers.get("location"),
      ).toBe(`${portal}?r=${partner}`);
      expect(
        await (await worker.fetch(request("/0.sh"), assets)).text(),
      ).toContain(`OHMYHOST_SIGNUP_SOURCE='${partner}'`);
    },
  );

  it.each([
    `r=${creator}&r=sp-j27-jeff-x1`,
    "r=sp-j27-zac-x1",
    "r=sp-j27-zac-yt-desc-extra",
    `r=${creator}&utm_source=jeff`,
    `r=${creator}&utm_content=yt-desc&utm_content=yt-desc`,
    creatorLabels,
  ])("rejects ambiguous or forged creator attribution (%s)", async (query) => {
    const login = await worker.fetch(
      new Request("https://ohmyho.st/login?" + query),
    );
    expect(login.headers.get("location")).toBe(portal);
    expect(login.headers.has("set-cookie")).toBe(false);
    const direct = await worker.fetch(
      new Request("https://ohmyho.st/?" + query),
      {
        ASSETS: {
          fetch: async () => new Response(`<a href="${portal}">Sign in</a>`),
        },
      },
    );
    expect(await direct.text()).toBe(`<a href="${portal}">Sign in</a>`);
  });

  it("a new ad click takes precedence over an older creator cookie", async () => {
    const paid =
      "utm_source=chatgpt&utm_medium=paid&utm_campaign=ohmyho_kampagne";
    const login = await worker.fetch(
      new Request("https://ohmyho.st/login?" + paid, {
        headers: { cookie: "omh_referral=" + creator },
      }),
    );
    expect(login.headers.get("location")).toBe(portal + "?" + paid);
  });

  it.each([
    ["vercel_supabase_alternative", "stack_switchers"],
    ["keep_nextjs_leave_vercel", "business_apps"],
    ["one_tiny_app_three_bills", "indie_builders"],
    ["publish_with_ohmyhost", "broad_control"],
    ["supabase_just_for_postgres", ""],
  ])(
    "forwards public campaign labels through /login for %s",
    async (creative, segment) => {
      const expected = new URLSearchParams({
        r: "partner-a",
        intent: "signup",
        utm_source: "chatgpt",
        utm_medium: "paid",
        utm_campaign: "ohmyho_kampagne",
        utm_content: creative,
        utm_source_platform: "chatgpt_ads",
        utm_id: "cmpn_0123456789abcdef0123456789abcdef",
      });
      if (segment) expected.set("utm_term", segment);
      const response = await worker.fetch(
        new Request(
          `https://ohmyho.st/login?${expected}&next=https://example.org&email=private&ad_id=private&oppref=private`,
        ),
      );
      expect(response.status).toBe(302);
      const target = new URL(response.headers.get("location") ?? "");
      expect(target.origin + target.pathname).toBe(
        "https://app.ohmyho.st/login",
      );
      expect(Object.fromEntries(target.searchParams)).toEqual(
        Object.fromEntries(expected),
      );
      expect(response.headers.get("set-cookie") ?? "").not.toContain("utm");
    },
  );

  it("drops unknown or ambiguous public campaign fields from the account handoff", async () => {
    const root =
      "https://ohmyho.st/login?utm_source=chatgpt&utm_medium=paid&utm_campaign=ohmyho_kampagne";
    const response = await worker.fetch(
      new Request(
        root +
          "&utm_content=private&utm_id=cmpn_bad&utm_term=indie_builders&utm_term=private&utm_source_platform=private&utm_secret=private",
      ),
    );
    const target = new URL(response.headers.get("location") ?? "");
    expect(target.search).toBe(
      "?utm_source=chatgpt&utm_medium=paid&utm_campaign=ohmyho_kampagne",
    );
  });

  it("keeps referral and campaign labels on the website's account links", async () => {
    const assets = new SiteAssetFixture();
    const query = new URLSearchParams([
      ["r", "partner-a"],
      ["utm_source", "first"],
      ["UTM_SOURCE", "chat & ☀"],
      ["UTM_CUSTOM_CAMPAIGN", "launch=1"],
      ["utm_oversized", "x".repeat(257)],
      ["next", "https://foreign.example"],
    ]);
    const landing = await worker.fetch(
      new Request(`https://ohmyho.st/?${query}`),
      { ASSETS: assets },
    );
    const html = await landing.text();
    expect(landing.headers.get("cache-control")).toBe("no-store");
    expect(html).toContain(
      'href="/pricing?utm_source=chat+%26+%E2%98%80&amp;utm_custom_campaign=launch%3D1"',
    );
    expect(html).toContain(
      'href="/login?r=partner-a&amp;utm_source=chat+%26+%E2%98%80&amp;utm_custom_campaign=launch%3D1"',
    );
    expect(html).not.toContain("intent=signup");
    expect(html).not.toContain("utm_oversized=");
    expect(html).toContain(
      'href="/?utm_source=chat+%26+%E2%98%80&amp;utm_custom_campaign=launch%3D1#free-plan"',
    );
    expect(html).toContain(
      'href="/?utm_source=chat+%26+%E2%98%80&amp;utm_custom_campaign=launch%3D1#price"',
    );
    expect(html).not.toMatch(
      /href="https:\/\/docs\.ohmyho\.st[^" ]*utm_source=/u,
    );
    const pricing = await worker.fetch(
      new Request(`https://ohmyho.st/pricing?${query}`),
    );
    expect(pricing.headers.get("cache-control")).toBe("no-store");
    expect(await pricing.text()).toContain(
      'href="/login?r=partner-a&amp;utm_source=chat+%26+%E2%98%80&amp;utm_custom_campaign=launch%3D1" aria-label="Log in or sign up"',
    );
    const limits = new URLSearchParams();
    limits.set("utm_bytes", "☀".repeat(256));
    for (let i = 0; i < 21; i++) limits.set(`utm_x${i}`, "a");
    const renderedLoginSearch = async () => {
      const response = await worker.fetch(
        new Request(`https://ohmyho.st/?${limits}`),
        {
          ASSETS: assets,
        },
      );
      const href = (await response.text()).match(
        /href="(\/login\?[^"]+)">Log in<\/a>/u,
      )?.[1];
      if (!href) throw new Error("Missing account link with campaign labels");
      return new URL(href.replaceAll("&amp;", "&"), "https://ohmyho.st")
        .searchParams;
    };
    const limited = await renderedLoginSearch();
    expect(limited.has("utm_bytes")).toBe(true);
    expect(limited.size).toBeLessThanOrEqual(20);
    limits.set("utm_bytes", "😀".repeat(256));
    expect((await renderedLoginSearch()).has("utm_bytes")).toBe(false);
  });

  it.each([
    ["?intent=signup", "?intent=signup"],
    [
      "?r=partner-a&intent=signup&utm_source=chat&view=tokens",
      "?r=partner-a&intent=signup",
    ],
    ["?r=partner-a&intent=sign-in", "?r=partner-a"],
    ["?intent=signup&intent=signup", ""],
    ["?r=invalid%20source&intent=SIGNUP", ""],
  ])(
    "allows only the referral and one literal signup intent on /login%s",
    async (query, expected) => {
      const response = await worker.fetch(
        new Request(`https://ohmyho.st/login${query}`),
      );
      expect(response.status).toBe(302);
      expect(response.headers.get("location")).toBe(
        `https://app.ohmyho.st/login${expected}`,
      );
    },
  );

  it("carries a link's source into the page without letting it write markup", async () => {
    const assets = new SiteAssetFixture();
    const home = await worker.fetch(
      new Request('https://ohmyho.st/?r=launch"><script>alert(1)</script>'),
      { ASSETS: assets },
    );
    const html = await home.text();
    // The source reaches the page as an escaped attribute, never as markup.
    expect(html).toContain(
      '<meta name="ohmyhost-signup-source" content="launch',
    );
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&quot;");
    expect(home.headers.get("set-cookie")).toContain("omh_referral=");

    // A document page carries the same attribution, and takes it from the cookie too.
    const document = await worker.fetch(
      new Request("https://ohmyho.st/pricing", {
        headers: { cookie: "omh_referral=partner-a" },
      }),
      { ASSETS: assets },
    );
    expect(await document.text()).toContain(
      '<meta name="ohmyhost-signup-source" content="partner-a">',
    );
  });

  it("embeds the pinned OpenAI oaiq contents_viewed conversion pixel on HTML pages", async () => {
    const assets = new SiteAssetFixture();
    for (const url of ["https://ohmyho.st/", "https://ohmyho.st/pricing"]) {
      const response = await worker.fetch(new Request(url), { ASSETS: assets });
      expect(response.status).toBe(200);
      const html = await response.text();
      const csp = response.headers.get("content-security-policy") ?? "";
      expect(html).toContain('pixelId:"SfPX2M62tCoHqKxz13wywr"');
      expect(html).toContain(
        'oaiq("measure","contents_viewed",{type:"contents"})',
      );
      expect(csp).toContain("https://bzrcdn.openai.com");
      expect(csp).toContain("https://bzr.openai.com");
      expect(csp.match(/script-src[^;]+/u)?.[0]).not.toContain("unsafe-inline");
    }
    const md = await worker.fetch(new Request("https://ohmyho.st/pricing.md"), {
      ASSETS: assets,
    });
    expect(await md.text()).not.toContain("oaiq");
  });
});
