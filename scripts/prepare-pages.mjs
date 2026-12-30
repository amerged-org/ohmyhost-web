import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { format } from "prettier";
import { createHash } from "node:crypto";
import {
  mkdir,
  readdir,
  readFile,
  writeFile,
  rm,
  stat,
} from "node:fs/promises";
import { fileURLToPath, URL } from "node:url";
import TurndownService from "turndown";
import {
  HOME_DESCRIPTION,
  HOME_IMAGE_ALT,
  HOME_IMAGE_PATH,
  HOME_TITLE,
} from "../src/home-positioning.ts";
import {
  SITE_NAME,
  SITE_WORDMARK,
  WEBSITE,
  START_PROMPT,
  START_PROMPT_URL,
} from "../src/site-identity.ts";
import { appendPaidCampaign, creatorCampaign } from "../src/paid-campaign.ts";
import { PAGE_HERO_CSS } from "../src/page-hero.ts";
import {
  addHomeShowcase,
  agents,
  featureMarkdown,
  featureNames,
  telemetryFaq,
} from "./home-showcase.mjs";
import { applyBrandHero } from "./static-page-hero.mjs";
import { startSiteAnalytics } from "../site/analytics.js";
import { startConversionReceipt } from "../site/conversion-receipt.js";
import {
  clientRelease,
  creditPricingRates,
  databaseSizes,
  creditPricingTable,
  mcpTools,
  openapiJson,
  openapiYaml,
  skillResources,
} from "./platform-inputs.mjs";
import {
  externalLinkRel,
  FOOTER_GITHUB_LINK,
  footerColumnsHtml,
} from "../src/site-links.ts";

const directory = fileURLToPath(new URL("../", import.meta.url));
const output = `${directory}public/pages`;
const plans = JSON.parse(
  await readFile(`${directory}content/data/plans.json`, "utf8"),
);
// Reuse the content compiler's pricing functions for approved homepage copy.
registerHooks({
  resolve(specifier, context, next) {
    if (
      specifier.startsWith(".") &&
      specifier.endsWith(".js") &&
      context.parentURL?.endsWith(".ts")
    )
      return next(`${specifier.slice(0, -3)}.ts`, context);
    return next(specifier, context);
  },
});
const brandAssets = `${directory}brand/assets`;
await mkdir(output, { recursive: true });
await writeFile(
  `${directory}src/generated-pricing.ts`,
  await format(
    "// Generated from PRICING.md by pages:prepare.\n" +
      `export const CREDIT_PRICING_TABLE = ${JSON.stringify(creditPricingTable())};\n` +
      `export const CREDIT_RATES = ${JSON.stringify(creditPricingRates())} as const;\n` +
      `export const DATABASE_SIZES = ${JSON.stringify(databaseSizes())} as const;\n`,
    { parser: "typescript", printWidth: 100 },
  ),
);
await writeFile(
  `${directory}src/generated-mcp-tools.json`,
  `${JSON.stringify(mcpTools(), null, 2)}\n`,
);
const { credits, number, priceLine, priceWorkload, usd } = await import(
  "../src/content/format.ts"
);
const { WORKLOADS } = await import("../src/content/sources.ts");
const topUpThreshold = plans.topUpVolumeMinimumUsd;
const topUpDiscount = Math.round(
  (1 - plans.topUpPerUsd / plans.topUpVolumePerUsd) * 100,
);
const discountLabel = `${topUpDiscount}% less per credit from ${usd(topUpThreshold)}`;
const smallAppCredits = Math.round(
  priceWorkload(WORKLOADS.smallApp).microcredits / 1_000_000,
);
const smallAppEmails = WORKLOADS.smallApp.lines.find(
  (line) => line.meter === "mail.sent",
).quantity;
await writeFile(
  `${directory}src/generated-skills.ts`,
  await format(
    "// Generated from platform-inputs.json by pages:prepare.\n" +
      `export const SKILL_RESOURCES = ${JSON.stringify(skillResources())} as const;\n`,
    { parser: "typescript", printWidth: 100 },
  ),
);
await Promise.all(
  ["api.html", "api.md"].map((file) =>
    rm(`${output}/${file}`, { force: true }),
  ),
);
const markdown = new TurndownService({
  headingStyle: "atx",
  codeBlockStyle: "fenced",
});
markdown.addRule("hostingFeatures", {
  filter: (node) =>
    node.nodeName === "DIV" && node.classList.contains("directory"),
  replacement: () => "\n\n" + featureMarkdown + "\n\n",
});
markdown.addRule("commandExample", {
  filter: (node) =>
    node.nodeName === "LABEL" &&
    node.parentElement.classList.contains("command-examples"),
  replacement: (label) => "\n\n### " + label + "\n\n",
});
markdown.addRule("topUpDiscount", {
  filter: (node) => node.nodeName === "DIV" && node.classList.contains("ticks"),
  replacement: () => `\n\n${discountLabel} on the full top-up before tax.\n\n`,
});
markdown.addRule("creditRates", {
  filter: (node) => node.nodeName === "DL" && node.classList.contains("worth"),
  replacement: (_content, node) => {
    const rates = Array.from(
      node.querySelectorAll("dt"),
      (term) =>
        `- ${term.textContent} — ${term.nextElementSibling.textContent}`,
    );
    return `\n\n${rates.join("\n")}\n\n`;
  },
});
markdown.remove([
  "script",
  "style",
  "svg",
  "head",
  "button",
  "input",
  "dialog",
]);
const templates = {
  home: "99c3d2701c82c3ae9936ffa6c142169fd6fc136caa5ae33fbdacf36f6d93a2ac",
  brand: "d2a49d8a4b9d979c72958eebb2f2db4b7637405ccacd27100ce77e405a01bebe",
};
const fontCss = await readFile(`${directory}site/fonts.css`, "utf8");
// The website affiliate tab links to the guide for both the flag bonus and referral rewards.
// Customer-site powered-by flags and their attribution stay owned by the platform.
const privacyUi =
  `<style>${await readFile(`${directory}site/analytics.css`, "utf8")}</style><script>(${startSiteAnalytics.toString()})(${appendPaidCampaign.toString()}, ${creatorCampaign.toString()});</script>` +
  `${await readFile(`${directory}site/privacy-ui.html`, "utf8")}<script>${await readFile(`${directory}site/privacy-ui.js`, "utf8")}</script>` +
  (await readFile(`${directory}site/powered-by-flag.html`, "utf8"))
    .trim()
    .replaceAll("{{affiliateCredits}}", String(plans.flagReferralCredits)) +
  `<script>${await readFile(`${directory}site/affiliate-flag.js`, "utf8")}</script>`;
const approvedHome = await readFile(`${directory}site/home.html`, "utf8");
const sharedCss = approvedHome.match(/<style>([\s\S]*?)<\/style>/u)?.[1];
const mobileThemeScript = await readFile(
  `${directory}site/mobile-theme.js`,
  "utf8",
);
const contrastCss =
  ".mark i,.eyebrow,.fcol .fh,.fbot{color:var(--muted-foreground)}footer .fslogan{opacity:1!important}";
const siteHeader =
  (await readFile(`${directory}site/site-header.html`, "utf8"))
    .trim()
    .replace("{{siteName}}", SITE_NAME)
    .replace("{{siteWordmark}}", SITE_WORDMARK) +
  `<script>${await readFile(`${directory}site/site-header.js`, "utf8")}</script>`;
const homepageHeader = siteHeader.replace(
  '<div class="links">',
  '<div class="links"><a href="/#features">Features</a>',
);
const startPromptMarkdown = await readFile(
  `${directory}site/start-prompt.md`,
  "utf8",
);
const startPromptDialog = (
  await readFile(`${directory}site/start-prompt.html`, "utf8")
)
  .trim()
  .replace("{{startPromptUrl}}", START_PROMPT_URL)
  .replace("{{startPrompt}}", () =>
    START_PROMPT.replaceAll("&", "&amp;").replaceAll("<", "&lt;"),
  );
const navigationCss = await readFile(
  `${directory}site/site-header.css`,
  "utf8",
);
const promptCss = await readFile(`${directory}site/start-prompt.css`, "utf8");
const siteScript = await readFile(`${directory}site/site-requests.js`, "utf8");
const footerCss =
  "footer .fbot{align-items:center;justify-content:space-between;flex-wrap:nowrap;gap:12px}footer .fbot>span{white-space:nowrap}" +
  ".fbrand .footer-github{display:flex;align-items:center;width:44px;height:44px}" +
  ".footer-github img{display:block;opacity:.75}" +
  ".footer-github:is(:hover,:focus-visible) img{opacity:1}" +
  ':root[data-theme="light"] .footer-github img{filter:brightness(0)}';
const frameOverrides =
  navigationCss + promptCss + contrastCss + footerCss + PAGE_HERO_CSS;
const receiptScript = `(${startConversionReceipt.toString()})(${appendPaidCampaign.toString()});`;
const receiptScriptHash = createHash("sha256")
  .update(receiptScript)
  .digest("base64");
if (!sharedCss) throw new Error("The approved design stylesheet is missing");
// The asset binding sometimes supplies a stream without a Content-Length header.
const launchMedia = [];
for (const [file, type] of [
  ["ship-it-wide.mp4", "video/mp4"],
  ["ship-it-tall.mp4", "video/mp4"],
  ["ship-it-wide.webp", "image/webp"],
  ["ship-it-tall.webp", "image/webp"],
  ["ship-it.en.vtt", "text/vtt; charset=utf-8"],
  ...agents.map((_, i) => [`agent-${i}.webp`, "image/webp"]),
]) {
  const { size } = await stat(`${directory}public/video/${file}`);
  launchMedia.push([`/video/${file}`, { type, size }]);
}
await writeFile(
  `${directory}src/generated-site-frame.ts`,
  await format(
    "// Generated from the approved template and site request assets.\n" +
      `export const LAUNCH_MEDIA = new Map<string, { type: string; size: number }>(${JSON.stringify(launchMedia)});\n` +
      `export const SITE_CSS = ${JSON.stringify(fontCss + sharedCss + frameOverrides)};\n` +
      `export const MOBILE_THEME_SCRIPT = ${JSON.stringify(mobileThemeScript)};\n` +
      `export const SITE_HEADER = ${JSON.stringify(siteHeader)};\n` +
      `export const START_PROMPT_MARKDOWN = ${JSON.stringify(startPromptMarkdown)};\n` +
      `export const START_PROMPT_DIALOG = ${JSON.stringify(startPromptDialog)};\n` +
      `export const SITE_ICON = ${JSON.stringify(await readFile(`${brandAssets}/favicon.svg`, "utf8"))};\n` +
      `export const PRIVACY_UI = ${JSON.stringify(privacyUi)};\n` +
      `export const CONVERSION_RECEIPT_SCRIPT = ${JSON.stringify(receiptScript)};\n` +
      `export const CONVERSION_RECEIPT_HASH = ${JSON.stringify(receiptScriptHash)};\n` +
      `export const SITE_SCRIPT = ${JSON.stringify(siteScript)};\n` +
      `export const FIGURE_SCRIPT = ${JSON.stringify(await readFile(`${directory}site/figure-count.js`, "utf8"))};\n` +
      `export const OG_IMAGES: readonly string[] = ${JSON.stringify(await renderedOgSlugs())};\n`,
    { parser: "typescript", printWidth: 100 },
  ),
);
for (const [name, digest] of Object.entries(templates)) {
  const original = await readFile(`${directory}site/${name}.html`, "utf8");
  if (createHash("sha256").update(original).digest("hex") !== digest)
    throw new Error(`The supplied ${name} template was changed`);
  let html = original
    .replace("</head>", `<script>${mobileThemeScript}</script></head>`)
    .replace(
      /<link[^>]+href="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^>]*>/gu,
      "",
    )
    .replace(
      /<link\b[^>]*\brel="(?:icon|alternate icon|apple-touch-icon)"[^>]*>/gu,
      "",
    )
    .replace(
      "</head>",
      `<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="alternate icon" href="/favicon.ico"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><style>${fontCss}${frameOverrides}</style></head>`,
    );
  if (name === "home") {
    html = applyApprovedHomepageChanges(html);
    html = hardenHomepageMarkup(
      await addHomeShowcase(
        useSharedHomepageActions(
          html.replace(
            /<div class="top" id="top">[\s\S]*?<\/nav>\s*<\/div>\s*<\/div>/u,
            () => homepageHeader,
          ),
        ),
      ),
    );
    html = html.replace(
      '<h2 class="up">Why one balance instead of five subscriptions.</h2>',
      '<h2 class="up" id="philosophy">Why one balance instead of five subscriptions.</h2>',
    );
  }
  if (name === "brand") {
    html = html
      .replace(
        '<button class="themer" id="themer" aria-label="Toggle theme">◐</button>',
        () => siteHeader,
      )
      .replace(
        /document\.getElementById\('themer'\)\.addEventListener\('click',function\(\)\{[\s\S]*?\n\}\);/u,
        "",
      );

    // Accessible names for the existing design-system control demos.
    for (const [before, after] of [
      [
        '<button class="sw-toggle" aria-checked=',
        '<button class="sw-toggle" type="button" role="switch" aria-label="Auto top-up" aria-checked=',
      ],
      [
        '<input type="range" min="0" max="10"',
        '<input type="range" aria-label="Monthly budget" min="0" max="10"',
      ],
    ]) {
      if (!html.includes(before))
        throw new Error(`Brand control boundary missing: ${before}`);
      html = html.replace(before, after);
    }
    const vendors = JSON.parse(
      await readFile(`${directory}content/data/vendors.json`, "utf8"),
    );
    const replacements = JSON.parse(
      await readFile(`${directory}content/data/brand-copy.json`, "utf8"),
    );
    const values = {
      stackPrice:
        "$" +
        ["vercel", "supabase", "resend"].reduce(
          (total, vendor) => total + vendors[vendor].facts.pro.usd,
          0,
        ),
      paidPrice: "$" + plans.paidUsd,
      paidCredits: new Intl.NumberFormat("en-US").format(plans.paidCredits),
      checkedOn: vendors.vercel.checkedOn,
      vercelPrice: "$" + vendors.vercel.facts.pro.usd,
      supabasePrice: "$" + vendors.supabase.facts.pro.usd,
      resendPrice: "$" + vendors.resend.facts.pro.usd,
    };
    for (const [before, replacement] of Object.entries(replacements)) {
      if (!html.includes(before))
        throw new Error(`Brand copy boundary missing: ${before}`);
      const after = replacement.replace(/\{\{(\w+)\}\}/gu, (_, key) => {
        if (!(key in values))
          throw new Error(`Unknown brand copy value: ${key}`);
        return values[key];
      });
      html = html.replaceAll(before, after);
    }

    html = html.replace(
      /<!-- ---------------- LOGO ---------------- -->[\s\S]*?(?=<!-- ---------------- COLOR ---------------- -->)/u,
      await readFile(`${directory}site/brand-logo-section.html`, "utf8"),
    );
    html = html.replace(/\$10(?!\d)/gu, values.paidPrice);
    const mark = (await readFile(`${brandAssets}/omega-light.svg`, "utf8"))
      .replace("<svg ", '<svg width="24" height="24" aria-hidden="true" ')
      .replace('stroke="#F0F1F2"', 'stroke="currentColor"');
    html = html
      .replace(
        '<span class="mark">ohmyho<i>.st</i></span>',
        `<a class="mark" href="/" style="display:flex;align-items:center;gap:9px">${mark}<span>ohmyho<i>.st</i></span></a>`,
      )
      .replace(
        "<h5>foundations</h5>",
        '<nav class="brand-toc" aria-label="Design system sections"><h5>foundations</h5>',
      )
      .replace("</aside>", "</nav></aside>")
      .replace(
        "</head>",
        '<meta name="description" content="The ohmyho.st design system: colour tokens, type, the Ω mark, components and the drawing rules behind every page and figure, with interactive component demos."><meta property="og:title" content="ohmyho.st — Design System"><meta property="og:description" content="The ohmyho.st design system: colour tokens, type, the Ω mark, components and the drawing rules behind every page and figure, with interactive component demos."><meta property="og:image" content="https://ohmyho.st/og.png"><meta name="twitter:card" content="summary_large_image">' +
          "<style>.side,.main{min-width:0}@media(min-width:901px){.side{top:67px;height:calc(100dvh - 67px)}}.main [id]{scroll-margin-top:78px}.shell{grid-template-columns:236px minmax(0,1fr)}@media(max-width:900px){.shell{grid-template-columns:minmax(0,1fr)}.side{padding:20px}.side .tag{margin-bottom:14px}.brand-toc{display:flex;gap:18px;overflow-x:auto;white-space:nowrap;padding-bottom:8px}.brand-toc h5{display:none}.brand-toc a{flex:none}.side .mark{margin-right:48px}}</style></head>",
      );
  }
  html = html
    .replaceAll('href="/docs/mcp"', 'href="https://docs.ohmyho.st/agents/mcp"')
    .replaceAll('href="/docs/cli"', 'href="https://docs.ohmyho.st/cli"')
    .replaceAll('href="/docs"', 'href="https://docs.ohmyho.st/"');
  // Apply the public brand to the approved templates while preserving hostnames and the flag label.
  html = html
    .replaceAll("ohmyho.st (ohmyhost)", SITE_NAME)
    .replaceAll("ohmyho<i>.st</i>", SITE_WORDMARK)
    .replace(/ohmyho(<span\b[^>]*>)\.st(<\/span>)/gu, "OhMy$1Host$2")
    .replaceAll("ohmyho&lt;i&gt;.st&lt;/i&gt;", SITE_NAME)
    .replaceAll(
      '<p class="fslogan">Hosting for vibe-coded apps.</p>',
      '<p class="fslogan">Cloud for Small Software.</p>',
    )
    .replace(
      /(?<![\w@:/.-])(?<!Powered by )ohmyho\.st(?![\w/.-])/gu,
      SITE_NAME,
    );
  // The domain remains an alternate name, while every public schema uses the primary brand.
  if (name === "home")
    html = html.replace(
      /(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/u,
      (_match, open, text, close) => {
        const data = JSON.parse(text);
        const organization = data["@graph"].find(
          (node) => node["@type"] === "Organization",
        );
        organization.name = SITE_NAME;
        organization.alternateName = WEBSITE.alternateName;
        data["@graph"].push(WEBSITE);
        const app = data["@graph"].find(
          (node) => node["@type"] === "SoftwareApplication",
        );
        app.featureList = featureNames;
        const faqNode = data["@graph"].find(
          (node) => node["@type"] === "FAQPage",
        );
        if (faqNode && Array.isArray(faqNode.mainEntity)) {
          faqNode.mainEntity.push({
            "@type": "Question",
            name: telemetryFaq.question,
            acceptedAnswer: { "@type": "Answer", text: telemetryFaq.answer },
          });
          faqNode.mainEntity.push({
            "@type": "Question",
            name: "Is ohmyho.st quantum-secured?",
            acceptedAnswer: {
              "@type": "Answer",
              text: "Every public ohmyho.st edge (web apps, API, docs, and db.ohmyho.st) negotiates TLS 1.3 with hybrid X25519MLKEM768 key exchange against harvest-now, decrypt-later attacks, while app-to-Postgres calls run over same-account Service Bindings and stored secrets and backups use 256-bit symmetric cryptography. Public leaf certificate signatures remain ECDSA P-256 until Cloudflare's Q1 2027 Merkle Tree Certificates transition.",
            },
          });
        }
        return `${open}${JSON.stringify(data).replaceAll("<", "\\u003c")}${close}`;
      },
    );
  html = html.replace(
    "</body>",
    () =>
      `${startPromptDialog}<script>${siteScript}</script>${privacyUi}</body>`,
  );
  await writeFile(
    `${output}/${name}.html`,
    name === "brand" ? applyBrandHero(html) : html,
  );
  await writeFile(
    `${output}/${name === "home" ? "index" : name}.md`,
    `${markdown.turndown(html.replace(name === "home" ? homepageHeader : siteHeader, ""))}\n`,
  );
}

for (const [file, source] of Object.entries({
  "og.png": "og.png",
  "logo.png": "omega-dark.png",
}))
  await writeFile(
    `${output}/${file}`,
    await readFile(`${brandAssets}/${source}`),
  );
await mkdir(`${output}/brand-assets`, { recursive: true });
for (const file of await readdir(brandAssets))
  await writeFile(
    `${output}/brand-assets/${file}`,
    await readFile(`${brandAssets}/${file}`),
  );

const version = clientRelease().version;
if (!/^\d+\.\d+\.\d+$/u.test(version))
  throw new Error("The public client release is invalid");
await writeFile(
  `${directory}src/generated-release.ts`,
  await format(
    "// Generated from platform-inputs.json by pages:prepare.\n" +
      `export const CLIENT_RELEASE = ${JSON.stringify(version)};\n`,
    { parser: "typescript", printWidth: 100 },
  ),
);
await writeFile(
  `${output}/0.sh`,
  (await readFile(`${directory}site/0.sh`, "utf8")).replace(
    "@CLIENT_RELEASE@",
    version,
  ),
);
// The published contract arrives with the platform inputs, already bundled.
const contract = openapiJson();
await writeFile(`${output}/openapi.yaml`, openapiYaml());
await writeFile(
  `${output}/openapi.json`,
  `${JSON.stringify(contract, null, 2)}\n`,
);

/** P30: approved changes are applied without rewriting the supplied v97 source. */
function applyApprovedHomepageChanges(html) {
  html = html.replace(
    /<span class="logo">(<span class="tile"[^>]*><img src="logos\/zapier\.svg"[^>]*><\/span>Zapier)<\/span>/u,
    '<a href="https://zapier.com/apps/ohmyhost/integrations" class="logo" aria-label="OhMyHost on Zapier">$1</a>',
  );
  // Owner-approved 2026-11-05: link the existing tile to the published community package.
  html = html.replace(
    /<span class="logo">(<span class="tile" data-c="#EA4B71">[\s\S]*?<\/span>n8n)<\/span>/u,
    '<a href="https://www.npmjs.com/package/@amerged/n8n-nodes-ohmyhost" class="logo" aria-label="Install ohmyho.st for n8n from npm">$1</a>',
  );
  // Owner-approved stack addition, 2026-10-17; keep the supplied template immutable.
  html = html
    .replace(
      ".stackrow{grid-template-columns:repeat(5,1fr)}",
      ".stackrow{grid-template-columns:repeat(6,1fr)}",
    )
    .replaceAll(
      "Next.js, Vite, TanStack and React",
      "Next.js, Astro, Vite, TanStack and React",
    )
    .replaceAll(
      "Next.js, Vite.js, TanStack and React",
      "Next.js, Astro, Vite.js, TanStack and React",
    )
    .replace(
      '    <span class="st"><span class="tile" data-c="#336791">',
      '    <span class="st"><span class="tile" data-c="#FF5D01"><img src="logos/astro.svg" alt="Astro logo" loading="lazy"></span>Astro</span>\n    <span class="st"><span class="tile" data-c="#336791">',
    );
  html = html
    .replace(
      /(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*(">)/gu,
      `$1${HOME_TITLE}$2`,
    )
    .replace(
      /(<meta (?:property="og:description"|name="twitter:description") content=")[^"]*(">)/gu,
      (_match, open, close) => `${open}${HOME_DESCRIPTION}${close}`,
    );
  // The card carries the copy as text; the brand image alone showed only the mark.
  html = html
    .replace(
      /(<meta (?:property="og:image"|name="twitter:image") content=")[^"]*(">)/gu,
      `$1https://ohmyho.st${HOME_IMAGE_PATH}$2`,
    )
    .replace(
      '<meta property="og:image:width" content="1200">',
      `<meta property="og:image:alt" content="${HOME_IMAGE_ALT}"><meta name="twitter:image:alt" content="${HOME_IMAGE_ALT}"><meta property="og:image:width" content="1200">`,
    );
  html = html.replace(
    /<div class="cells worth stag">([\s\S]*?)<\/div>/u,
    '<dl class="cells worth stag">$1</dl>',
  );
  const exportAnswer =
    "Request a portable SQL dump in a password-encrypted ZIP through your agent, CLI or API. Exports run asynchronously, with one accepted request per project every 24 hours and a signed download link valid for 24 hours. Keep your password and restore on another Postgres host, or let your automation tool copy the encrypted file to your own storage.";
  const euAnswer =
    "Choose EU for a new project's database, files and builds; US is the default. Existing projects moved to US with their owner's authorization use US databases, while recorded R2 object locations remain unchanged. The customer API cannot change region later, and prices are identical. Transactional mail is processed in the US.";
  for (const [before, after] of Object.entries({
    " And you don't get a dashboard. Ask Codex, Claude, whatever you run — <b>our MCP hands back your usage and your data.</b> No UI. This was built for agents.":
      "</p>\n    <p><b>Everything is MCP-first.</b> Ask the agent that deployed your app to show you your projects, credits and budgets. You can also see them in the portal.",
    "about two minutes, no Dockerfile, no CLI to install, no dashboard.":
      "about 30 seconds. Ask your agent to check the deployment through MCP.",
    "No. Ask your agent. The MCP server returns your usage, projects and data on request — the same interface the agent used to deploy.":
      "Yes. Through MCP, your agent can list your projects, check your credits and set project budgets. The portal gives you the same overview and shows your API tokens.",

    "<span>© 2026 ohmyho.st</span>\n    <span>Made in the EU</span>":
      "<span>© 2026 ohmyho.st — Made in Europe</span>",

    "Built it with <b>Claude Code, Cursor, Codex or Lovable</b>? Paste one prompt. Your agent deploys it — skip Vercel, Resend and Supabase.":
      HOME_DESCRIPTION,
    "One host for everything you build. One bill for every project — not per project.":
      "Build a tool for yourself, share it with your team, or run an app for customers.",
    "Hosting for vibe-coded apps, built for the agent.":
      "From a personal tool to a production app.",
    "Claude Code hosting, Cursor deploys, Codex projects — all through one MCP server. Your agent creates the project, provisions Postgres, points the domain and deploys. You approve. It ships.":
      "A project can start with a single page. Add Postgres when you need to save data, transactional email when you need to reach users, and a custom domain when you’re ready to share.",
    "<h3>why</h3><p>You have nine projects. Two are alive. You pay for all nine.":
      "<h3>For your team</h3><p>Turn a spreadsheet into a shared dashboard or build a tool for the way your team works. Send them the link.",
    "<h3>how</h3><p>One host, one balance, every project. Not five subscriptions.":
      "<h3>For your customers</h3><p>Test changes in Dev before publishing to Prod. Add database capacity as more people use your app.",
    "Questions about hosting vibe-coded apps.":
      "Questions about deploying and running your app.",

    "header{text-align:center;padding:80px 0 0}":
      "header{text-align:center;padding:48px 0 0}",
    "h1{font-size:clamp(44px,9vw,80px)": "h1{font-size:clamp(36px,7.2vw,64px)",
    ".art{margin:40px auto 0;max-width:900px;width:100%}":
      ".art{margin:40px auto 0;max-width:855px;width:95%}",
    '<span class="thin">Ten dollars.</span><br>Host your vibe-coded apps.':
      '<span class="thin">Cloud for</span> <span style="display:inline-block">Small Software</span>',
    "<title>Hosting for vibe-coded apps — $10/mo for all your projects, not per project | ohmyho.st</title>": `<title>${HOME_TITLE}</title><meta name="description" content="${HOME_DESCRIPTION}">`,
    '"logo": "https://ohmyho.st/logo.png",':
      '"logo": "https://ohmyho.st/logo.png", "alternateName": "ohmyhost", "legalName": "Amerged B.V.", "identifier": {"@type":"PropertyValue","propertyID":"KVK","value":"42154221"}, "contactPoint": {"@type":"ContactPoint","contactType":"Customer support","url":"https://ohmyho.st/contact"},',
    "Hosting, Postgres, email, domain, AI models and backups behind one command. Built for AI coding agents via MCP.":
      HOME_DESCRIPTION,
    'class="cta hero-a" id="hero-cta" style="animation-delay:2.4s"':
      'class="cta" id="hero-cta"',
    'class="under hero-a" style="animation-delay:2.55s" id="under"':
      'class="under" id="under"',
    '  <p class="proof" id="proof" hidden></p>': "",
    "Export to GitHub, paste one prompt. The parts that break by hand come across with it.":
      "Export your Next.js or Vite app to GitHub, then deploy its hosting, database, domains and email with one agent prompt.",
    "Your database, exported. Nightly.":
      "Your database, exported &amp; connected.",
    "Plain Postgres dumps to Google Drive, Amazon S3 or Cloudflare R2 — sent through Zapier, Make, n8n or Composio. No lock-in, no export button to find.":
      "Request a portable SQL dump in a password-encrypted ZIP. Download it when ready, or use your automation tool to save it to Google Drive, Amazon S3 or Cloudflare R2.",
    "Postgres exports nightly through a connector to Google Drive, Amazon S3 or Cloudflare R2":
      "A customer automation tool transfers an encrypted Postgres export to Google Drive, Amazon S3 or Cloudflare R2",
    "Yes, any time. Your Postgres database is exported nightly as a plain dump to your own Google Drive, Amazon S3 or Cloudflare R2, sent through Zapier, Make, n8n or Composio. Restore it on any Postgres host. No export button to find, nothing to request.":
      exportAnswer,
    "Not yet. ohmyho.st is based in Palo Alto, CA, and an EU hosting region is the next thing on the roadmap — press + on the badge below to vote for it. Until then, we say so plainly rather than claim it.":
      euAnswer,
    // EU hosting is a per-project choice since 2026-09-18: a plain trust badge replaces the roadmap vote.
    '<span class="badge soon"><em>soon</em><b>Hosting in the EU</b><button class="want" data-f="eu" data-tip="Want this? Press +" aria-label="I want EU hosting">+</button></span>':
      '<span class="badge">Hosting in the <b>US</b> or <b>EU</b></span>\n    <a class="badge" href="/blog/post-quantum-security-on-ohmyho-st"><b>Quantum-safe</b> TLS 1.3</a>',
    '"addressLocality": "Palo Alto"': '"addressLocality": "Venray"',
    '"addressRegion": "CA"': '"addressRegion": "Limburg"',
    '"addressCountry": "US"': '"addressCountry": "NL"',
    "From Amsterdam, Netherlands to Palo Alto, CA, US — deploy with ohmyho.st":
      'powered by <a href="https://amerged.com">amerged.com</a> · <a href="/open-source">Open source</a>',
    // Top-ups are available on Free and Paid workspaces and never expire (D670): one chip and a few
    // bold words in the existing copy, without changing the approved layout.
    '<div class="plan on">\n      <h3>Credits</h3>':
      '<div class="plan on">\n      <style>.plan.on{position:relative}.keep{position:absolute;top:26px;right:0;font-family:var(--mono);font-size:11px;line-height:1.5;color:var(--foreground);border:1px solid var(--border-strong);border-radius:5px;padding:2px 7px;white-space:nowrap}.keepb{color:var(--foreground);font-weight:500}</style><span class="keep">Top-ups never expire</span>\n      <h3>Credits</h3>',
    "Spend the credits on any app, get a fresh 1000 every month, top up whenever.":
      "Spend the credits on any app. Get 1000 credits each paid month; buy non-expiring top-ups on Free or Paid.",
    "<li>1000 fresh credits each month</li>":
      "<li>1000 credits per month, no rollover</li>",
    // Fit the shared usage label in the existing gap so both plan lists stay aligned.
    ".plan.on ul{":
      ".plan-usage{margin-top:4px;font:11px/16px var(--mono);color:var(--muted-foreground)}\n  .plan.on ul{margin-top:2px;",
    '<ul class="stag">\n        <li>All of that</li>':
      '<p class="plan-usage">uses credits</p>\n      <ul class="stag">\n        <li>All of that</li>',
    "<li>Email that sends <em>uses credits</em></li>":
      "<li>Email that sends</li>",
    "<li>Scales up on its own</li>": "<li>More capacity when you need it</li>",
    '<span class="sales">Bigger than this? Talk to us.</span>':
      '<a class="sales" href="/contact">Bigger than this? Talk to us.</a>',
    "Dev and prod, both included": "Test and live environments (Dev and Prod)",
    "Dev and prod environments are included for each project, not billed as two. Quiet projects use close to zero credits.":
      "Every project has a live version. Paid workspaces can add a Dev environment for testing. Separate data uses independently metered databases. Retained resources use credits even when traffic is quiet.",
    '<p class="note">Credits reset on your billing day. Quiet projects burn almost nothing. Busy ones take credits as they go — top up any time.</p>':
      '<p class="note" style="color:var(--muted-foreground)">Monthly credits expire at period end. Top-ups never expire. Usage is metered. <a href="https://docs.ohmyho.st/pricing">See all usage rates</a>.</p>',
    "No card, no dashboard.": "No card required.",
    // Owner-approved 2026-10-22: the Free plan is the recurring monthly allowance it is, not a trial.
    "200 credits, free. No card required.":
      "200 credits, free every month. No card required.",
    '    <div class="plan">\n      <h3>Free</h3>\n      <p class="price">200 <u>credits</u></p>':
      '    <div class="plan" id="free-plan">\n      <h3>Free</h3>\n      <p class="price">200 <u>credits every month</u></p>',
    "<b>Free to try.</b> 200 credits, hosting and a database — no card.":
      "<b>Always free.</b> 200 credits every month, hosting and a database — no card.",
    '        <li class="no">Your own domain</li>\n':
      "        <li>Your own domain <em>with the Powered by flag</em></li>\n",
    '        <li class="no">Backups</li>\n      </ul>':
      '        <li>Seven-day database backups <em>included</em></li>\n      </ul>\n      <p class="free-more"><a href="/blog/free-vercel-supabase-alternatives-2026">What 200 credits cover</a> · <a href="/blog/all-in-one-vercel-supabase-alternatives">Compare all-in-one platforms</a></p>',
    '"description": "200 credits, hosting and a database"':
      '"description": "200 credits every UTC month, hosting and a database; no card required", "priceSpecification": {"@type": "UnitPriceSpecification", "price": "0", "priceCurrency": "USD", "billingIncrement": 1, "unitText": "MONTH"}',
    "Yes: 200 credits, no card.": "Yes: 200 credits every month, no card.",
    "Off. If you run out, the site stays up and read-only.":
      "Off. A zero balance starts a seven-day grace period. Refill to keep funded services running.",
    "ohmyho.st bills nothing while a project is idle, and email and domain are in the $10 base price.":
      "Database RAM stops charging after five idle minutes, with disk and seven-day backups included; customer files and retained Worker resources keep their own rates. Paid access enables email and custom domains; their usage is metered.",
    "Bring your own auth provider.":
      "Bring your own auth provider or use ours.",
    'WorkOS, Better Auth, Auth0 or anything else that speaks OAuth or SAML — wire it in, we don\'t lock you into ours.</p>\n  <div class="cells logos stag" style="grid-template-columns:repeat(4,1fr)">':
      'Use Omh Native Auth for email and password sign-in on approved projects, or connect Better Auth, WorkOS, or another compatible OAuth, OIDC, or SAML integration. <a href="https://docs.ohmyho.st/application-auth">Set up application auth</a>.</p>\n  <div class="cells logos stag" id="auth-logos" style="grid-template-columns:repeat(3,1fr)">',
    '<span class="avatar" aria-hidden="true"></span>':
      '<img src="/brand/assets/founder.png" width="96" height="96" loading="lazy" alt="Builder of ohmyho.st" style="border-radius:50%;flex:0 0 96px;object-fit:cover">',
    "<b>Sebastian</b> · founder, ohmyho.st":
      '<b><a href="https://www.linkedin.com/in/auto-mate/">Sebastian</a></b> · Builder, ohmyho.st',
    // PRICING.md is the only price source: no AI product, and every example equals the rate card.
    '<text x="748" y="234">ai models</text>':
      '<text x="748" y="234">functions &amp; cron</text>',
    "which runs hosting, domain, database, email, AI and backups":
      "which runs hosting, domain, database, email, functions and backups",
    '      <div class="li"><b>AI models</b><span>uses credits</span></div>\n':
      "",
    '        <li class="no">AI models</li>\n': "",
    '      <div class="li"><b>AI credits</b><span>≈ $5</span></div>\n': "",
    '<span class="count" data-to="70">$70</span>':
      '<span class="count" data-to="65">$65</span>',
    "Resend Pro $20 — around $70 for one project":
      "Resend Pro $20 — around $65 for one project",
    "        <li>AI models, any of them <em>uses credits</em></li>\n": "",
    "plus a linked domain, AI models and nightly exports":
      "plus a linked domain, functions and database exports",
    "Custom domains, email, AI models and backups come with the $10 plan.":
      "Custom domains, email and database exports come with the $10 plan.",
    "(2,000 emails ≈ $7 from your balance vs a $20 Resend Pro plan) and more expensive at high volume (50,000 emails ≈ $175 vs $20)":
      "(2,000 emails ≈ $4 from your balance vs a $20 Resend Pro plan) and more expensive at high volume (50,000 emails ≈ $90 vs $20)",
    "1,000 credits. 2,000 emails ≈ 700 credits, a small app's hosting and Postgres ≈ 100–200. Busy months use more; the slider below shows what.": `${number(plans.paidCredits)} credits. Our small-app example uses ≈ ${number(smallAppCredits)}, including ${number(smallAppEmails)} emails. Every project shares the balance. Higher usage needs more credits.`,
    ".worth span,.worth a{": ".worth > div{",
    ".worth h3{": ".worth dt{",
    ".worth u{": ".worth dd{",
    "<span><h3>10,000 db reads</h3><u>8 credits</u></span>": `<div><dt>1 active database hour, ${databaseSizes()[1].memoryMiB} MiB</dt><dd>${credits(priceLine("pgcf.memory.active", databaseSizes()[1].memoryMiB), 0)}</dd></div>`,
    "<span><h3>1,000 emails</h3><u>350 credits</u></span>": `<div><dt>1,000 emails</dt><dd>${credits(priceLine("mail.sent", 1000), 0)}</dd></div>`,
    "<span><h3>1 GB served</h3><u>40 credits</u></span>": `<div><dt>1M requests</dt><dd>${credits(priceLine("wfp.requests", 1_000_000), 0)}</dd></div>`,
    "<span><h3>a quiet month</h3><u>≈ 0 credits</u></span>":
      "<div><dt>Database disk and backups</dt><dd>included</dd></div>",
    // At the threshold the entire purchase qualifies, including the first pack.
    ".slid .amount{": `.slid .price-line{display:flex;align-items:center;gap:12px}
  #s-discount:empty{display:none}
  #s-discount{padding:5px 16px 5px 10px;background:var(--primary);color:var(--primary-foreground);
    border-radius:4px 0 0 4px;clip-path:polygon(0 0,100% 0,calc(100% - 6px) 50%,100% 100%,0 100%);
    font-size:12px;line-height:1.25;font-weight:500;text-align:center;text-wrap:pretty}
  @media(max-width:540px){.slid .row{row-gap:6px}.slid .row>div:first-child{width:100%}}
  .slid .amount{white-space:nowrap;`,
    '<div class="amount"><span id="s-amt">$10</span><u>/mo</u></div>': `<div class="price-line"><div class="amount"><span id="s-amt">${usd(plans.paidUsd)}</span><u>/mo</u></div><span id="s-discount"></span></div>`,
    "var credits = v<=100 ? v*100 : 10000 + (v-100)*125;": `var qualifies = v >= ${topUpThreshold};
    var perDollar = qualifies ? ${plans.topUpVolumePerUsd} : ${plans.topUpPerUsd};
    var credits = v * perDollar;
    var discount = qualifies ? '${discountLabel}' : '';
    document.getElementById('s-discount').textContent=discount;
    dial.setAttribute('aria-valuetext',"$"+f(v)+' per month, '+f(credits)+' credits'+(discount ? ', '+discount : ''));`,
    "rate.textContent = v<=100 ? '100 credits per dollar'\n                                : '20% off above $100 — 125 credits per dollar';":
      "rate.textContent = perDollar + ' credits per dollar on one top-up';",
    '<div class="rate" id="s-rate">100 credits per dollar</div>': `<div class="rate" id="s-rate">${plans.topUpPerUsd} credits per dollar on one top-up</div>`,
    // The threshold is the middle stop (9 of 18). Keep its tick centered under the thumb.
    ".slid .rate{font-size:12px;color:var(--subtle);":
      ".slid .rate{font-size:12px;color:var(--muted-foreground);",
    "background:transparent;cursor:grab;margin-top:16px;display:block}":
      "background:linear-gradient(var(--muted-foreground),var(--muted-foreground)) center/1px 11px no-repeat;cursor:grab;margin-top:16px;display:block}",
    "height:3px;background:var(--border-strong);border-radius:2px}":
      "height:3px;background:linear-gradient(to right,var(--border-strong) 50%,var(--muted-foreground) 50%);border-radius:2px}",
    ".ticks{display:flex;justify-content:space-between;font-family:var(--mono);font-size:11px;\n    color:var(--subtle);margin-top:2px}": `.ticks{position:relative;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;
    color:var(--muted-foreground);font:11px/20px var(--mono);margin-top:2px}
  .ticks span:last-child{text-align:right}
  .ticks .tier-discount{position:absolute;left:75%;transform:translateX(-50%);padding:0 6px;
    color:var(--foreground);background:var(--muted);border:1px solid var(--border);border-radius:5px;line-height:16px}`,
    'aria-label="Monthly credits"': `aria-label="Monthly credits" aria-description="${discountLabel} on a single top-up before tax."`,
    '<div class="ticks"><span>$10</span><span>$100</span><span>$1000</span></div>': `<div class="ticks" aria-hidden="true"><span>${usd(plans.paidUsd)}</span><span>${usd(topUpThreshold)}</span><span class="tier-discount">−${topUpDiscount}%</span><span>${usd(1000)}</span></div>`,
    "autotext.textContent='On. Every $10 of credits after this costs 10% less. Refills $'+f(v)+' when you drop below 10%.';":
      "autotext.textContent='On. Refills 1,000 credits for $9 when you drop below 100 credits.';",
    ": 'On. Every $10 of credits after this costs 10% less. Refills $'+f(steps[+dial.value])+' when you drop below 10%.';":
      ": 'On. Refills 1,000 credits for $9 when you drop below 100 credits.';",
  })) {
    if (!html.includes(before))
      throw new Error(
        `Approved homepage boundary missing: ${before.slice(0, 65)}`,
      );
    html = html.replaceAll(before, after);
  }
  const comparisonEnd = html.indexOf(
    "</section>",
    html.indexOf('<div class="vs stag">'),
  );
  html =
    html.slice(0, comparisonEnd) +
    '<p class="note" style="color:var(--muted-foreground)">Independent comparison; no affiliation or endorsement. <a href="/vs/vercel">Details</a>.</p>\n' +
    html.slice(comparisonEnd);
  html = html.replace(
    / {2}\/\* proof: a real number or nothing \*\/[\s\S]*?\n {2}\}\)\.catch\(function\(\)\{\}\);/u,
    "",
  );
  const auth0Tile =
    / *<span class="logo">[^\n]*logos\/auth0\.svg[^\n]*<\/span>\n/gu;
  if (html.match(auth0Tile)?.length !== 1)
    throw new Error("Expected the single Auth0 logo tile");
  html = html.replace(auth0Tile, "");
  if (html.includes("fetch('/stats.json'"))
    throw new Error("Obsolete homepage statistics remain");
  html = html
    .replaceAll("Nightly export to your bucket", "Encrypted database exports")
    .replaceAll("Nightly export", "Database export")
    .replaceAll("nightly exports", "on-demand database exports");
  const badgePattern =
    /<span class="badge soon">[^\n]*<button class="want"[^\n]*?<\/span>/gu;
  const badges = html.match(badgePattern);
  if (badges?.length !== 2)
    throw new Error("Expected the two remaining roadmap interest badges");
  html = html.replace(badgePattern, "");
  html = html.replace(
    /<script>\s*\(function\(\)\{\s*document\.querySelectorAll\('\.want'\)[\s\S]*?<\/script>/u,
    "",
  );
  if (html.includes("navigator.sendBeacon('/want'"))
    throw new Error("Obsolete optimistic feature handler remains");
  // EU hosting shipped as a per-project choice on 2026-09-18, so it is no longer a roadmap vote.
  const topics = [
    ["iso27001", "ISO 27001"],
    ["soc2", "SOC 2 Type II"],
  ];
  const roadmap = `<section id="roadmap" aria-labelledby="roadmap-title"><h2 id="roadmap-title">Vote on the roadmap</h2><p class="sub">Press thumbs up or down to vote.</p><div class="roadmap-topics">${topics.map(([feature, name]) => `<div class="roadmap-topic"><span class="badge soon"><em>planned</em><b>${name}</b></span><div role="group" aria-label="Vote for ${name}"><button type="button" class="roadmap-vote" data-f="${feature}" data-vote="up" aria-label="Vote for ${name}" aria-pressed="false" disabled>👍</button><button type="button" class="roadmap-vote" data-f="${feature}" data-vote="down" aria-label="Vote against ${name}" aria-pressed="false" disabled>👎</button></div></div>`).join("")}</div><p class="roadmap-message" role="status" aria-live="polite"></p><button type="button" class="btn g" data-vote-retry hidden>Retry</button><noscript><p class="sub">Enable JavaScript to save your vote.</p></noscript></section><style>.roadmap-topics{display:flex;justify-content:center;gap:16px;flex-wrap:wrap;margin-top:30px}.roadmap-topic{display:flex;align-items:center;gap:10px;border:1px solid var(--border);border-radius:14px;padding:12px}.roadmap-topic .badge{border:0;padding:0;font-size:14px}.roadmap-topic .badge b{color:var(--foreground)}.roadmap-topic .badge em{font-size:12px;color:var(--muted-foreground);border-color:var(--border-strong)}.roadmap-vote{font:inherit;font-size:18px;min-width:44px;min-height:44px;border:1px solid var(--border);border-radius:10px;background:var(--card);cursor:pointer}.roadmap-vote[aria-pressed=true]{border-color:var(--ok);background:var(--accent-soft)}.roadmap-vote:disabled{cursor:wait;opacity:.5}.roadmap-message{text-align:center;min-height:1.6em;color:var(--muted-foreground);margin-top:16px}#roadmap>[data-vote-retry]{display:block;margin:8px auto}#roadmap>[data-vote-retry][hidden]{display:none}</style>`;
  const securitySection =
    '<section id="security">\n' +
    '  <h2 class="up">Quantum-safe hosting with hybrid TLS 1.3.</h2>\n' +
    '  <p class="sub up">Aligned with the December 2026 NSA, CISA, and ONCD post-quantum advisory (PP-26-4956), every web app, API, and Postgres edge (<code>db.ohmyho.st</code>) negotiates hybrid post-quantum TLS 1.3 (<code>X25519MLKEM768</code>) against harvest-now, decrypt-later attacks. App-to-Postgres calls stay inside same-account Service Bindings, and stored secrets and backups use 256-bit symmetric encryption.</p>\n' +
    '  <div class="band up">\n' +
    "    <p><b>Hybrid TLS 1.3 live today.</b> Certificate transitions follow Cloudflare&apos;s Q1 2027 Merkle Tree roadmap.</p>\n" +
    '    <div class="cta" style="margin-top:0"><a class="btn g" href="/blog/post-quantum-security-on-ohmyho-st">Quantum-safe hosting guide</a><a class="btn" href="https://docs.ohmyho.st/post-quantum-security" rel="noopener">Security docs</a></div>\n' +
    "  </div>\n" +
    "</section>\n\n";
  const faqAnchor = '<section id="faq">';
  if (!html.includes(faqAnchor))
    throw new Error("FAQ boundary missing for security section");
  html = html.replace(faqAnchor, securitySection + faqAnchor);
  const securityFaq =
    '    <details><summary><h3>Is ohmyho.st quantum-secured?</h3></summary><p>Public endpoints — including hosted apps, the API, docs, and <code>db.ohmyho.st</code> — negotiate TLS 1.3 with hybrid <code>X25519MLKEM768</code> key exchange against harvest-now, decrypt-later attacks. App-to-Postgres queries travel over internal Cloudflare Service Bindings, and stored secrets and exports use <code>AES-256-GCM</code>. Public certificate signatures remain ECDSA P-256 until Cloudflare rolls out Merkle Tree Certificates in 2027. <a href="/blog/post-quantum-security-on-ohmyho-st">Read the blog post</a> · <a href="https://docs.ohmyho.st/post-quantum-security" rel="noopener">Post-quantum security docs</a>.</p></details>\n  </div>\n</section>';
  const faqCloseMarker = '  </div>\n</section>\n\n<div class="end">';
  if (!html.includes(faqCloseMarker))
    throw new Error("FAQ close boundary missing for security FAQ");
  html = html.replace(faqCloseMarker, `${securityFaq}\n\n<div class="end">`);
  const faqStart = html.indexOf('<section id="faq">');
  const faqEnd = html.indexOf("</section>", faqStart);
  if (faqStart < 0 || faqEnd < 0)
    throw new Error("FAQ boundary missing for roadmap");
  html = html.slice(0, faqEnd + 10) + roadmap + html.slice(faqEnd + 10);
  const vsStart = html.indexOf('<div class="vs stag">'),
    vsEnd = html.indexOf("</section>", vsStart);
  if (vsStart < 0 || vsEnd < 0)
    throw new Error("Pricing comparison cards missing");
  const comparison = html.slice(vsStart, vsEnd);
  const bill =
    /(<p class="scen">[^\n]*<\/p>\n)((?: {6}<div class="li">[^\n]*\n)+)/gu;
  if (comparison.match(bill)?.length !== 2)
    throw new Error("Expected the two itemized pricing bills");
  const billStyle =
    '<style>.bill{margin:0}.bill>summary{display:none;list-style:none;cursor:pointer}.bill>summary::-webkit-details-marker{display:none}.bill[open] .bill-show,.bill:not([open]) .bill-hide{display:none}@media(max-width:760px){.vs .card{display:flex;flex-direction:column}.vs .card h3{order:-3}.vs .card .scen{order:-2}.vs .card .tot{order:-1;margin-top:4px;padding-top:0;border-top:0}.vs .card .fill{order:-1}.vs .card .bill{margin-top:18px;border-top:1px solid var(--border)}.vs .card .bill>summary{display:flex;justify-content:space-between;align-items:center;min-height:44px;padding:6px 0;font-size:13.5px;color:var(--muted-foreground)}.vs .card .bill>summary::after{content:"+";font-family:var(--mono);font-size:16px}.vs .card .bill[open]>summary::after{content:"\\2212"}.vs .card .src{order:1}}</style>';
  const billScript =
    "<script>(()=>{const q=matchMedia('(max-width:760px)'),bills=document.querySelectorAll('details.bill'),sync=()=>bills.forEach(b=>{b.open=!q.matches;});sync();q.addEventListener('change',sync);})()</script>";
  html =
    html.slice(0, vsStart) +
    billStyle +
    comparison.replace(
      bill,
      '$1      <details class="bill" open><summary><span class="bill-show">Show the bill</span><span class="bill-hide">Hide the bill</span></summary>\n$2      </details>\n',
    ) +
    billScript +
    html.slice(vsEnd);
  const start = html.indexOf('<section id="price">'),
    end = html.indexOf('<div class="slid up">', start);
  if (start < 0 || end < 0) throw new Error("Pricing comparison missing");
  const pricing = html.slice(start, end);
  const buttons = pricing.match(
    /<button class="btn nochev startfree" data-copy>[\s\S]*?<\/button>/gu,
  );
  if (buttons?.length !== 2)
    throw new Error("Expected the two original pricing actions");
  html =
    html.slice(0, start) +
    pricing.replace(
      /<button class="btn nochev startfree" data-copy>[\s\S]*?<\/button>/gu,
      "",
    ) +
    '<div class="cta up" id="pricing-cta"><button class="btn nochev primary" data-copy><svg class="ohm" viewBox="0 0 100 100" aria-hidden="true"><path d="M30 87 H14 L27 63 A31 31 0 1 1 73 63 L86 87 H70"/></svg><span>Copy prompt for your agent</span></button></div>\n' +
    html.slice(end);
  // PageSpeed 2026-10-18: preserve the visual geometry and SVG path motion while
  // avoiding incompatible simultaneous entrance animations.
  for (const [before, after] of [
    [
      '<a href="/vs/vercel">Details</a>',
      '<a href="/vs/vercel" aria-label="Vercel comparison details">Details</a>',
    ],
    [
      '<stop id="halostop" offset="0%" stop-color="currentColor" stop-opacity=".08"/>',
      '<stop id="halostop" offset="0%" stop-color="currentColor" stop-opacity=".11"/>',
    ],
    [
      '<ellipse cx="410" cy="160" rx="200" ry="100" fill="url(#halo)"/>',
      '<ellipse class="hero-halo" cx="410" cy="160" rx="200" ry="100" fill="url(#halo)"/>',
    ],
  ]) {
    if (!html.includes(before))
      throw new Error(`Homepage audit boundary missing: ${before}`);
    html = html.replace(before, after);
  }
  const loadingStyles =
    "<style>#features .art .dot{opacity:1;animation:none}#halostop{animation:none}.hero-halo{opacity:.7272727;animation:haloBreath 6s ease-in-out 1.6s infinite}@keyframes haloBreath{0%,100%{opacity:.4545455}50%{opacity:1}}@media(prefers-reduced-motion:reduce){.hero-halo{animation:none}}</style>";
  const heroFonts =
    '<link rel="preload" href="/fonts/ec926d5065eaca49.ttf" as="font" type="font/ttf" crossorigin><link rel="preload" href="/fonts/3e756954468ff1cb.ttf" as="font" type="font/ttf" crossorigin>';
  html = html.replace("</head>", `${loadingStyles}${heroFonts}</head>`);
  // Show the complete hero on first paint; continuous dot motion and halo breathing remain.
  const heroReady =
    "<style>header .hero-a,#features .art .fadein{opacity:1;transform:none;animation:none}#features .art .wire{stroke-dashoffset:0;animation:none}</style>";
  const freePlanDetailsCss =
    "<style>.free-more{margin:14px 0 0;font-size:13.5px;color:var(--muted-foreground)}.free-more a{color:var(--foreground);text-decoration:underline;text-underline-offset:3px}</style>";
  return html
    .replace("</head>", `${heroReady}${freePlanDetailsCss}</head>`)
    .replace(
      "</header>",
      '<noscript><p class="under"><a href="/docs/quickstart">Read the getting-started guide for your agent →</a></p></noscript></header>',
    );
}

function useSharedHomepageActions(html) {
  const panel =
    /<div class="next" id="next">[\s\S]*?<div class="body prompt">[^<]+<\/div>[\s\S]*?<\/p>\s*<\/div>/u;
  // The card stack and its separate copy handlers are replaced by the command examples.
  const legacyHandler =
    / {2}var root = document\.documentElement;[\s\S]*? {2}\/\* every Start free \/ Send to your agent button copies the prompt \*\/[\s\S]*?var termLines=[^\n]+\n/u;
  const legacyCopy =
    /<script>\s*\(function\(\)\{\s*var check='<path [\s\S]*?<\/script>/u;
  const legacyStack =
    /<script>\s*\(\(\) => \{\s*const cards = \[\.\.\.document\.querySelectorAll\('#hstack \.pcard'\)[\s\S]*?<\/script>/u;
  const actions =
    /(<button\b[^>]*(?:\bdata-copy(?=[\s>])|\bid="copy")[^>]*)(>\s*<svg[\s\S]*?<\/svg>\s*<span(?: id="btnlabel")?>)[^<]*(<\/span>)/gu;
  if (
    !panel.test(html) ||
    !legacyHandler.test(html) ||
    !legacyCopy.test(html) ||
    !legacyStack.test(html) ||
    !html.match(actions)?.length
  )
    throw new Error("Homepage start prompt boundary missing");

  return html
    .replace(
      actions,
      '$1 data-start-prompt aria-haspopup="dialog" aria-controls="start-prompt"$2Start in 1 click$3',
    )
    .replace(legacyHandler, "")
    .replace(legacyCopy, "")
    .replace(legacyStack, "")
    .replace(/ {4}termLines\.forEach[^\n]+\n/u, "")
    .replace(/ {2}function runTerm\(\)\{[\s\S]*?\n {2}\}\n/u, "")
    .replace(panel, "");
}

/** Search and social hardening of the approved homepage: landmark, one description, shared footer, image sizes. */
function hardenHomepageMarkup(html) {
  // The owner's approved social copy is applied earlier in preparation; hardening leaves it alone.
  for (const [before, after] of Object.entries({
    '\n<div class="wrap">\n': '\n<main class="wrap">\n',
    '<meta name="description" content="Hosting, Postgres, email and a domain for every app you build with Claude Code, Cursor, Codex or Lovable. One prompt to deploy, one balance for the services you run here — no per-project base fee. One prepaid balance instead of Vercel, Supabase and Resend subscriptions. From $10/month.">\n':
      "",
    "It includes hosting, a Postgres database and a you.ohmyho.st subdomain. Custom domains, email and database exports come with the $10 plan.":
      "Free includes hosting, a Postgres database, live previews and a live site at an address such as humble-kiwis-find.check.omh.st. Your own domain works on Free while the Powered by ohmyho.st flag shows. Paid adds a separate test site and email sending. Encrypted SQL exports are available on every plan.",
    "<li>you.ohmyho.st</li>": "",
    '<b class="worked">Worked example: six quiet projects plus one with real users ≈ 600 credits a month. Ten dollars covers it.</b>':
      '<span class="worked">The worked example includes hosting, database usage and transactional mail, including the deployed script and mail. See the <a href="/pricing/breakdown">full cost breakdown</a>.</span>',
    ".worked{display:block;margin-top:12px;color:var(--foreground);font-weight:500;font-size:15px}":
      ".worked{display:block;margin-top:12px;font-size:15px}.worked a{color:var(--foreground);text-decoration:underline;text-underline-offset:3px}",
    "When usage reaches it, ohmyho.st stops the project before it costs more; the site stays up and read-only.":
      "When usage reaches it, ohmyho.st stops new spending on the project before it costs more.",
    " There is no web console to learn.": "",
    '<a href="/docs/quickstart">Read the getting-started guide for your agent →</a>':
      '<a href="https://docs.ohmyho.st/quickstart">Read the getting-started guide for your agent →</a>',
    '<span id="statustext">Status</span></a>': `<span id="statustext">Status</span></a>\n      ${FOOTER_GITHUB_LINK}`,
    ".fcol h4{": ".fcol h4,.fcol .fh{",
  })) {
    if (!html.includes(before))
      throw new Error(
        `Homepage hardening boundary missing: ${before.slice(0, 65)}`,
      );
    html = html.replaceAll(before, after);
  }
  const columnsStart = html.indexOf('    <div class="fcol">');
  const columnsEnd = html.indexOf('  <div class="fbot">');
  if (columnsStart < 0 || columnsEnd < columnsStart)
    throw new Error("Footer columns missing");
  html =
    html.slice(0, columnsStart) +
    `    ${footerColumnsHtml()}\n  </div>\n` +
    html.slice(columnsEnd);
  html = externalLinkRel(
    html.replaceAll(
      /<img src="logos\/([a-z0-9]+)\.svg" alt="([^"]+)" loading="lazy"/gu,
      '<img src="logos/$1.svg" alt="$2" width="18" height="18" loading="lazy"',
    ),
  );
  if (html.includes('href="#"'))
    throw new Error("Homepage placeholder link remains");
  return html;
}

/** Slugs of the committed 1200×630 social cards; a page without one falls back to the site image. */
async function renderedOgSlugs() {
  const manifest = `${directory}public/og/manifest.json`;
  if (!existsSync(manifest)) return [];
  return Object.keys(JSON.parse(await readFile(manifest, "utf8"))).sort();
}
