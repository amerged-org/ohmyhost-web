import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { format } from "prettier";
import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, writeFile, rm } from "node:fs/promises";
import { fileURLToPath, URL } from "node:url";
import TurndownService from "turndown";
import {
  HOME_DESCRIPTION,
  HOME_IMAGE_ALT,
  HOME_IMAGE_PATH,
  HOME_TITLE,
} from "../src/home-positioning.ts";
import { SITE_NAME, SITE_WORDMARK, WEBSITE } from "../src/site-identity.ts";
import { appendPaidCampaign } from "../src/paid-campaign.ts";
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
const { credits, number, priceLine, priceWorkload } = await import(
  "../src/content/format.ts"
);
const { WORKLOADS } = await import("../src/content/sources.ts");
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
  `<style>${await readFile(`${directory}site/analytics.css`, "utf8")}</style><script>(${startSiteAnalytics.toString()})(${appendPaidCampaign.toString()});</script>` +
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
const accountLink =
  '<a class="themer nav-door" href="/login" aria-label="Log in or sign up" title="Log in or sign up">' +
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="m10 17 5-5-5-5"/><path d="M15 12H3"/></svg></a>';
const navigationCss = `
nav .themer,nav .nav-door{flex:0 0 44px;width:44px;height:44px}
nav .themer svg,nav .nav-door svg{width:18px;height:18px}
nav .nav-door{color:var(--foreground)}
nav .nav-door:focus-visible{outline:2px solid var(--foreground);outline-offset:2px}
nav .r{gap:8px}
nav .r>.btn{min-width:0;min-height:44px;padding:9px 16px;font-size:13.5px}
nav:has(#navcopy){position:relative}
nav .r>#navcopy{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);white-space:nowrap}
@media(max-width:760px),(hover:none) and (pointer:coarse){
  #themer{display:none}
  :root[data-theme="light"]{color-scheme:light}
  :root[data-theme="dark"]{color-scheme:dark}
  :root[data-theme="light"] nav .mark img{filter:brightness(0)}
}
@media(max-width:480px){
  nav:has(.nav-door){height:66px;flex-wrap:nowrap;gap:8px;padding-block:0}
  nav .fbrandrow{gap:6px}
  nav .fbrandrow .ohm{width:18px;height:18px;flex-basis:18px}
  nav .fbrandrow .mark{font-size:13px}
  nav .r>.btn{padding-inline:12px}
}
@media(max-width:389px){
  #top>.wrap{padding-inline:12px}
  nav .r>#navcopy .ohm{display:none}
}
@media(max-width:360px){nav a[href="https://docs.ohmyho.st/"]{display:none}}
`;
const footerCss =
  "footer .fbot{align-items:center;justify-content:space-between;flex-wrap:nowrap;gap:12px}footer .fbot>span{white-space:nowrap}" +
  ".fbrand .footer-github{display:flex;align-items:center;width:44px;height:44px}" +
  ".footer-github img{display:block;opacity:.75}" +
  ".footer-github:is(:hover,:focus-visible) img{opacity:1}" +
  ':root[data-theme="light"] .footer-github img{filter:brightness(0)}';
const frameOverrides = navigationCss + contrastCss + footerCss;
const receiptScript = `(${startConversionReceipt.toString()})(${appendPaidCampaign.toString()});`;
const receiptScriptHash = createHash("sha256")
  .update(receiptScript)
  .digest("base64");
if (!sharedCss) throw new Error("The approved design stylesheet is missing");
await writeFile(
  `${directory}src/generated-site-frame.ts`,
  await format(
    "// Generated from the approved template and site request assets.\n" +
      `export const SITE_CSS = ${JSON.stringify(fontCss + sharedCss + frameOverrides)};\n` +
      `export const MOBILE_THEME_SCRIPT = ${JSON.stringify(mobileThemeScript)};\n` +
      `export const ACCOUNT_LINK = ${JSON.stringify(accountLink)};\n` +
      `export const SITE_ICON = ${JSON.stringify(await readFile(`${brandAssets}/favicon.svg`, "utf8"))};\n` +
      `export const PRIVACY_UI = ${JSON.stringify(privacyUi)};\n` +
      `export const CONVERSION_RECEIPT_SCRIPT = ${JSON.stringify(receiptScript)};\n` +
      `export const CONVERSION_RECEIPT_HASH = ${JSON.stringify(receiptScriptHash)};\n` +
      `export const SITE_SCRIPT = ${JSON.stringify(await readFile(`${directory}site/site-requests.js`, "utf8"))};\n` +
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
    html = addHomepageStartDialog(
      hardenHomepageMarkup(applyApprovedHomepageChanges(html)),
    );
    html = html.replace(
      '<h2 class="up">Why one balance instead of five subscriptions.</h2>',
      '<h2 class="up" id="philosophy">Why one balance instead of five subscriptions.</h2>',
    );
    html = html
      .replace(
        "12 tools found",
        `${JSON.parse(await readFile(`${directory}src/generated-mcp-tools.json`, "utf8")).tools.length} tools found`,
      )
      .replaceAll("create_project", "project_create")
      .replaceAll("provision_postgres", "deployment_plan")
      .replaceAll("set_env", "secret_set_command")
      .replaceAll("verify_email_sender", "mail_status")
      .replaceAll("add_domain", "domain_paid_apply")
      .replaceAll(
        "https://lovable.ohm.st",
        "https://calm-river-builds.check.omh.st",
      );
    html = html.replaceAll(
      "omh create lovable\\nomh db up\\nomh domain add lovable\\nomh deploy",
      'ohmyhost init --dry-run --json\\nohmyhost project context --project "$PROJECT_ID" --json',
    );
    html = html
      .replaceAll("omh create lovable", "ohmyhost init --dry-run --json")
      .replaceAll("omh db up", "ohmyhost plan --help")
      .replaceAll("omh domain add lovable", "ohmyhost deploy --help")
      .replaceAll("omh deploy", "ohmyhost project status --help");
    html = html.replaceAll(
      "Read https://ohmyho.st/llms.txt and set up hosting for this repo on ohmyho.st: create the project, provision Postgres, add the domain and deploy. Ask me only if you need a decision.",
      "Read https://ohmyho.st/llms.txt and https://ohmyho.st/skills/ohmyhost-get-started/SKILL.md. Connect this agent to OhMyHost and develop and deploy this application using only the capabilities it needs. Keep the saved project source. For an unbound checkout, publish the current files as managed source unless I ask for GitHub. After signing in, use the user and organization that whoami reports; never guess an account, organization or project ID. Follow the deployment Skill and verify the app in Live Preview.",
    );
    html = html.replace(
      "</body>",
      `<script>${await readFile(`${directory}site/site-requests.js`, "utf8")}</script></body>`,
    );
  }
  if (name === "brand") {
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
          "<style>.side,.main{min-width:0}.shell{grid-template-columns:236px minmax(0,1fr)}@media(max-width:900px){.shell{grid-template-columns:minmax(0,1fr)}.side{padding:20px}.side .tag{margin-bottom:14px}.brand-toc{display:flex;gap:18px;overflow-x:auto;white-space:nowrap;padding-bottom:8px}.brand-toc h5{display:none}.brand-toc a{flex:none}.side .mark{margin-right:48px}}</style></head>",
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
        return `${open}${JSON.stringify(data).replaceAll("<", "\\u003c")}${close}`;
      },
    );
  html = html.replace("</body>", `${privacyUi}</body>`);
  await writeFile(`${output}/${name}.html`, html);
  await writeFile(
    `${output}/${name === "home" ? "index" : name}.md`,
    `${markdown.turndown(html)}\n`,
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
    "And you don't get a dashboard. Ask Codex, Claude, whatever you run — <b>our MCP hands back your usage and your data.</b> No UI. This was built for agents.":
      "Deploy through Codex, Claude or the agent you already use. <b>The portal shows your projects, credits and budgets.</b> The same information is available through MCP.",
    "How to deploy a vibe-coded app with Claude Code, Cursor or Codex.":
      "Deploy your first app with one prompt.",
    "No dashboard, no CLI to install. Hosting for AI-built apps starts with one prompt in the tool you already write code in.":
      "Open your project in Claude Code, Cursor, or Codex and paste the setup prompt. Your agent gives you a live preview to check before you publish.",
    "It points your agent at <code>llms.txt</code>, the list of every MCP tool for hosting a vibe-coded app.":
      "The prompt points your agent to the tools it needs to deploy your project.",
    "No dashboard, no keys pasted between tabs.":
      "Deploy through your agent; check projects and usage in the portal.",
    "about two minutes, no Dockerfile, no CLI to install, no dashboard.":
      "about 30 seconds. Your agent handles setup and deployment; the portal shows projects, credits and budgets.",
    "No. Ask your agent. The MCP server returns your usage, projects and data on request — the same interface the agent used to deploy.":
      "Yes. The portal shows projects, credits, budgets and API tokens. Your agent handles deployments and can read usage through MCP.",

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
    "second project <em>0 extra</em>": "second project: <em>usage only</em>",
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
      '<span class="badge">Hosting in the <b>US</b> or <b>EU</b></span>',
    '"addressLocality": "Palo Alto"': '"addressLocality": "Venray"',
    '"addressRegion": "CA"': '"addressRegion": "Limburg"',
    '"addressCountry": "US"': '"addressCountry": "NL"',
    "From Amsterdam, Netherlands to Palo Alto, CA, US — deploy with ohmyho.st":
      'powered by <a href="https://amerged.com">amerged.com</a> · <a href="/open-source">Open source</a>',
    // Paid-only top-ups never expire during continuous membership (platform D311): one chip and a few
    // bold words in the existing copy, without changing the approved layout.
    '<div class="plan on">\n      <h3>Credits</h3>':
      '<div class="plan on">\n      <style>.plan.on{position:relative}.keep{position:absolute;top:26px;right:0;font-family:var(--mono);font-size:11px;line-height:1.5;color:var(--foreground);border:1px solid var(--border-strong);border-radius:5px;padding:2px 7px;white-space:nowrap}.keepb{color:var(--foreground);font-weight:500}</style><span class="keep">Top-ups never expire</span>\n      <h3>Credits</h3>',
    "Spend the credits on any app, get a fresh 1000 every month, top up whenever.":
      "Spend the credits on any app. Get 1000 credits each paid month; on Paid, top up whenever.",
    "<li>1000 fresh credits each month</li>":
      "<li>1000 credits per month, no rollover</li>",
    "<li>Scales up on its own</li>":
      "<li>More capacity when you need it <em>uses credits</em></li>",
    '<span class="sales">Bigger than this? Talk to us.</span>':
      '<a class="sales" href="/contact">Bigger than this? Talk to us.</a>',
    "Dev and prod, both included": "Dev and prod for every project",
    "Dev and prod environments are included for each project, not billed as two. Quiet projects use close to zero credits.":
      "Every project has Dev and Prod. Isolated data uses two independently metered databases; retained resources use credits even when traffic is quiet.",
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
      '<img src="/brand/assets/founder.png" width="96" height="96" loading="lazy" alt="Founder of ohmyho.st" style="border-radius:50%;flex:0 0 96px;object-fit:cover">',
    "<b>Sebastian</b> · founder, ohmyho.st":
      '<b><a href="https://www.linkedin.com/in/auto-mate/">Sebastian</a></b> · founder, ohmyho.st',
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
    // The slider states the purchase rule of PRICING.md: more credits above USD 100, never a cheaper consumption rate.
    ": '20% off above $100 — 125 credits per dollar';":
      ": '125 credits per dollar above $100';",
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
  // Keep the export section and footer link; the top navigation stays compact.
  html = html.replace('        <a href="#export">Export</a>\n', "");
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
    .replaceAll(
      "Nightly Postgres exports to your own bucket.",
      "Encrypted Postgres exports on request.",
    )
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
  // avoiding layout writes and incompatible simultaneous entrance animations.
  for (const [before, after] of [
    [
      "bar.style.width=(max>0?y/max*100:0)+'%';",
      "bar.style.transform='scaleX('+(max>0?Math.max(0,Math.min(1,y/max)):0)+')';",
    ],
    [
      "  onScroll();",
      "  requestAnimationFrame(function(){requestAnimationFrame(onScroll);});",
    ],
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
  // Measure sticky cards after first paint and schedule resize work without
  // clearing transforms before reading their layout geometry.
  for (const [before, after] of [
    [
      "  addEventListener('resize', () => { cards.forEach(c => c.style.transform = ''); frame(); });",
      "  addEventListener('resize', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } });",
    ],
    [
      "  frame();\n})();\n</script>",
      "  requestAnimationFrame(() => requestAnimationFrame(frame));\n})();\n</script>",
    ],
  ]) {
    if (!html.includes(before))
      throw new Error(`Homepage stack audit boundary missing: ${before}`);
    html = html.replace(before, after);
  }
  const loadingStyles =
    "<style>.bar{width:100%;transform:scaleX(0);transform-origin:left}header .art .dot{opacity:1;animation:none}#halostop{animation:none}.hero-halo{opacity:.7272727;animation:haloBreath 6s ease-in-out 1.6s infinite}@keyframes haloBreath{0%,100%{opacity:.4545455}50%{opacity:1}}@media(prefers-reduced-motion:reduce){.hero-halo{animation:none}}</style>";
  const heroFonts =
    '<link rel="preload" href="/fonts/ec926d5065eaca49.ttf" as="font" type="font/ttf" crossorigin><link rel="preload" href="/fonts/3e756954468ff1cb.ttf" as="font" type="font/ttf" crossorigin>';
  html = html.replace("</head>", `${loadingStyles}${heroFonts}</head>`);
  // Show the complete hero on first paint; continuous dot motion and halo breathing remain.
  const heroReady =
    "<style>header .hero-a,header .art .fadein{opacity:1;transform:none;animation:none}header .art .wire{stroke-dashoffset:0;animation:none}</style>";
  // Owner-approved 2026-10-22: a slim band above the navigation links down to the Free plan card.
  const freeBar =
    '<a class="freebar" href="#free-plan"><b>Always Free</b><span> · no credit card</span><i aria-hidden="true">›</i></a>';
  const freeBarCss =
    "<style>.freebar{display:flex;justify-content:center;align-items:center;gap:6px;padding:9px 16px;font-size:13.5px;line-height:1.3;text-align:center;color:var(--foreground);background:var(--accent-soft);border-bottom:1px solid var(--border);text-decoration:none}.freebar b{font-weight:600}.freebar i{font-style:normal;transition:transform .15s}.freebar:hover i{transform:translateX(3px)}.freebar:focus-visible{outline:2px solid var(--foreground);outline-offset:-2px}#free-plan{scroll-margin-top:96px}.free-more{margin:14px 0 0;font-size:13.5px;color:var(--muted-foreground)}.free-more a{color:var(--foreground);text-decoration:underline;text-underline-offset:3px}@media(prefers-reduced-motion:reduce){.freebar i{transition:none}}</style>";
  if (!html.includes('<div class="top" id="top">'))
    throw new Error("Homepage navigation boundary missing for the Free band");
  html = html.replace(
    '<div class="top" id="top">',
    `${freeBar}<div class="top" id="top">`,
  );
  return html
    .replace("</head>", `${heroReady}${freeBarCss}</head>`)
    .replace(
      "</header>",
      '<noscript><p class="under"><a href="/docs/quickstart">Read the getting-started guide for your agent →</a></p></noscript></header>',
    );
}

function addHomepageStartDialog(html) {
  const panel =
    /<div class="next" id="next">[\s\S]*?<div class="body prompt">([^<]+)<\/div>[\s\S]*?<\/p>\s*<\/div>/u;
  const legacyHandler =
    / {2}\/\* every Start free \/ Send to your agent button copies the prompt \*\/[\s\S]*?(?= {2}var termLines)/u;
  const actions =
    /(<button\b[^>]*(?:\bdata-copy(?=[\s>])|\bid="copy")[^>]*)(>\s*<svg[\s\S]*?<\/svg>\s*<span(?: id="btnlabel")?>)[^<]*(<\/span>)/gu;
  if (
    !panel.test(html) ||
    !legacyHandler.test(html) ||
    !html.match(actions)?.length
  )
    throw new Error("Homepage start prompt boundary missing");

  return html
    .replace(
      actions,
      '$1 data-start-prompt aria-haspopup="dialog" aria-controls="start-prompt"$2Start in 1 click$3',
    )
    .replace(legacyHandler, "")
    .replace(
      panel,
      `<dialog id="start-prompt" aria-labelledby="start-prompt-title" aria-describedby="start-prompt-status">
    <div class="start-prompt-head">
      <h2 id="start-prompt-title">Paste into your coding agent</h2>
      <form method="dialog">
        <button class="themer" type="submit" aria-label="Close" autofocus>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button>
      </form>
    </div>
    <p id="start-prompt-status" role="status"></p>
    <div class="term">
      <div class="bar2">
        <span id="start-prompt-label">Setup prompt</span>
        <button class="shcopy" type="button" data-copy-prompt-again>
          <svg class="copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15H4.5A1.5 1.5 0 0 1 3 13.5v-9A1.5 1.5 0 0 1 4.5 3h9A1.5 1.5 0 0 1 15 4.5V5"/></svg>
          <svg class="copy-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4 10-10"/></svg>
          <span>Copy prompt</span>
        </button>
      </div>
      <textarea class="body prompt" aria-labelledby="start-prompt-label" readonly>$1</textarea>
    </div>
  </dialog>`,
    )
    .replace(
      "</head>",
      `<style>
#start-prompt {
  box-sizing:border-box;
  width:min(32rem,calc(100% - 2rem));
  max-height:calc(100dvh - 2rem);
  margin:auto;
  padding:clamp(14px,4vw,22px);
  border:1px solid var(--border-strong);
  border-radius:var(--r);
  background:var(--background);
  color:var(--foreground);
  box-shadow:0 16px 64px #0003;
  text-align:left;
  overflow:auto;
  overscroll-behavior:contain;
}
#start-prompt::backdrop{background:#0008}
#start-prompt .start-prompt-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
#start-prompt h2{font-size:clamp(18px,4.6vw,22px);line-height:1.2;margin:0;text-align:left}
#start-prompt .themer{width:44px;height:44px;border-color:transparent}
#start-prompt .themer:hover{border-color:var(--border)}
#start-prompt .themer svg{width:18px;height:18px}
#start-prompt-status{min-height:1.45em;color:var(--muted-foreground);margin:4px 0 12px;font-size:14px;line-height:1.45}
#start-prompt.copied #start-prompt-status{color:#4ade80}
:root[data-theme="light"] #start-prompt.copied #start-prompt-status{color:#15803d}
#start-prompt .term{margin:0;max-width:none;transition:border-color .2s,box-shadow .2s}
#start-prompt.copied .term{border-color:#4ade80;box-shadow:0 0 0 1px #4ade8033}
:root[data-theme="light"] #start-prompt.copied .term{border-color:#15803d;box-shadow:0 0 0 1px #15803d33}
#start-prompt .bar2{align-items:center;justify-content:space-between;padding:0 6px 0 12px;color:var(--muted-foreground);font-size:11px}
#start-prompt .shcopy{min-height:44px;padding:0 8px;color:var(--muted-foreground);white-space:nowrap}
#start-prompt .shcopy:hover{background:var(--background);color:var(--foreground)}
#start-prompt .copy-check,#start-prompt .shcopy.done .copy-icon{display:none}
#start-prompt .shcopy.done{color:#4ade80;animation:startCopyPop .45s cubic-bezier(.2,1.2,.4,1)}
#start-prompt .shcopy.done .copy-check{display:block;color:#4ade80}
:root[data-theme="light"] #start-prompt .shcopy.done,:root[data-theme="light"] #start-prompt .shcopy.done .copy-check{color:#15803d}
@keyframes startCopyPop{0%{transform:scale(.92)}50%{transform:scale(1.08)}100%{transform:scale(1)}}
@media(prefers-reduced-motion:reduce){#start-prompt .term{transition:none}#start-prompt .shcopy.done{animation:none}}
#start-prompt .prompt {
  display:block;
  width:100%;
  height:clamp(6rem,24dvh,9rem);
  padding:12px;
  border:0;
  background:transparent;
  color:var(--foreground);
  font:12px/1.65 var(--mono);
  resize:none;
  overflow-wrap:anywhere;
  overscroll-behavior:contain;
}
#start-prompt :focus-visible{outline-offset:-3px}
@media(max-width:480px){#start-prompt-status{min-height:2.9em}}
@media(max-width:380px){#navcopy{white-space:normal;line-height:1.15;text-align:center}#navcopy .ohm{display:none}}
</style></head>`,
    );
}

/** Search and social hardening of the approved homepage: landmark, one description, shared footer, image sizes. */
function hardenHomepageMarkup(html) {
  // The owner's approved social copy is applied earlier in preparation; hardening leaves it alone.
  for (const [before, after] of Object.entries({
    '\n<div class="wrap">\n': '\n<main class="wrap">\n',
    '<meta name="description" content="Hosting, Postgres, email and a domain for every app you build with Claude Code, Cursor, Codex or Lovable. One prompt to deploy, one balance for the services you run here — no per-project base fee. One prepaid balance instead of Vercel, Supabase and Resend subscriptions. From $10/month.">\n':
      "",
    '<span class="ghi"><img src="logos/github.svg" alt="GitHub logo" loading="lazy"':
      '<span class="ghi"><img src="logos/github.svg" alt="GitHub logo" width="16" height="16" loading="lazy"',
    // Docs sits with the other section links; the right-hand group is for account actions.
    '        <a href="#">Docs</a>\n': "",
    '        <a href="#stack">Stack</a>\n': "",
    '        <a href="#faq">FAQ</a>\n':
      '        <a href="#faq">FAQ</a>\n        <a href="https://docs.ohmyho.st/">Docs</a>\n',
    // Sign-in is one icon at the right edge of the header; it opens the portal, which offers sign-in and sign-up.
    "    </button>\n      </div>\n    </nav>": `    </button>\n        ${accountLink}\n      </div>\n    </nav>`,
    "It includes hosting, a Postgres database and a you.ohmyho.st subdomain. Custom domains, email and database exports come with the $10 plan.":
      "It includes hosting, a Postgres database and a Dev and a Prod host, each on a generated three-word address such as humble-kiwis-find.check.omh.st. Your own domain works on Free while the Powered by ohmyho.st flag shows, and on Paid. Email needs Paid. Encrypted SQL exports are on every plan; linking your own domain and sending mail use credits.",
    "<li>you.ohmyho.st</li>": "",
    '<b class="worked">Worked example: six quiet projects plus one with real users ≈ 600 credits a month. Ten dollars covers it.</b>':
      '<span class="worked">The worked example includes hosting, database usage and transactional mail, including the deployed script and mail. See the <a href="/pricing/breakdown">full cost breakdown</a>.</span>',
    ".worked{display:block;margin-top:12px;color:var(--foreground);font-weight:500;font-size:15px}":
      ".worked{display:block;margin-top:12px;font-size:15px}.worked a{color:var(--foreground);text-decoration:underline;text-underline-offset:3px}",
    "When usage reaches it, ohmyho.st stops the project before it costs more; the site stays up and read-only.":
      "When usage reaches it, ohmyho.st stops new spending on the project before it costs more.",
    "There is no web console to learn.": "",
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
