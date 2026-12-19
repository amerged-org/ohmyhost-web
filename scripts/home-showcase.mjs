import { readFile } from "node:fs/promises";
import { URL } from "node:url";
import commands from "../content/data/home-commands.json" with { type: "json" };
import copy from "../content/data/home-features.json" with { type: "json" };

const icons = {
  "Full-stack hosting":
    "M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17",
  "EU and US regions":
    "M12 22Q20 14 20 10a8 8 0 1 0-16 0Q4 14 12 22ZM15 10a3 3 0 1 0-6 0 3 3 0 1 0 6 0Z",
  "Project context": "M3 4H21V17H10L5 21V17H3ZM7 9H17M7 12H13",
  "Live previews":
    "M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z",
  "Dev and Prod": "M3 4H21V18H3ZM12 4V18M8 21H16",
  "GitHub deployments":
    "M6 8V16M6 6a2 2 0 1 0 0-4 2 2 0 1 0 0 4ZM6 21a2 2 0 1 0 0-4 2 2 0 1 0 0 4ZM18 8a2 2 0 1 0 0-4 2 2 0 1 0 0 4ZM18 8C18 15 6 11 6 17",
  "Managed Postgres":
    "M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0ZM4 6V18a8 3 0 1 0 16 0V6M4 12a8 3 0 1 0 16 0",
  "Database backups": "M3 5V10H8M3 10a9 9 0 1 1 0 5M12 7V12L15 14",
  "File storage": "M3 5H10L12 8H21V19H3ZM3 10H21",
  "AI credits":
    "M10 3Q10 11 2 12Q10 13 10 21Q11 13 19 12Q11 11 10 3ZM19 2V8M16 5H22",
  "PDF generation": "M5 2H14L19 7V22H5ZM14 2V8H19M9 12H15M9 16H13",
  "Container jobs":
    "M12 2L21 7V17L12 22L3 17V7ZM3 7L12 12L21 7M12 12V22M7.5 4.5L16.5 9.5",
  "Custom domains":
    "M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0ZM2 12H22M12 2C6 7 6 17 12 22C18 17 18 7 12 2Z",
  "Transactional email": "M2 5H22V19H2ZM2 6L12 13L22 6",
  "User authentication":
    "M16 7a4 4 0 1 0-8 0 4 4 0 1 0 8 0ZM4 21V19Q4 14 12 14Q20 14 20 19V21",
  "Functions and cron": "M7 6L2 12L7 18M17 6L22 12L17 18M14 3L10 21",
  Webhooks:
    "M15 5a3 3 0 1 0-6 0 3 3 0 1 0 6 0ZM8 18a3 3 0 1 0-6 0 3 3 0 1 0 6 0ZM22 18a3 3 0 1 0-6 0 3 3 0 1 0 6 0ZM10.5 8L6.5 15M13.5 8L17.5 15M8 18H16",
  "Private secrets": "M5 10H19V21H5ZM8 10V7a4 4 0 1 1 8 0V10M12 14V17",
  "Agent tools": "M2 4H22V20H2ZM6 9L9 12L6 15M12 15H17",
  "Releases and logs": "M3 7H21M3 12H16M3 17H10M14 17L16 19L21 14",
  "Project budgets": "M3 4V20H21M8 15V11M13 15V5M18 15V8",
  "Encrypted SQL exports": "M4 13V20H20V13M12 3V15M7 10L12 15L17 10",
  "Realtime voice": "M2 10V14M6 6V18M10 3V21M14 7V17M18 5V19M22 10V14",
  "Inbound email":
    "M3 13L6 5H8M16 5H18L21 13V19H3ZM3 13H8L10 15H14L16 13H21M12 2V11M9 8L12 11L15 8",
  "Credit reports": "M4 3H20V21H4ZM8 8H16M8 12H16M8 16H12",
  "Scheduled SQL":
    "M3 6H21V12M3 10H15M3 6V20H10M8 3V8M16 3V8M22 17a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM17 14V17L19 18",
  "Table watches":
    "M3 4H21V12M3 9H21M3 4V20H8M8 4V16M10 17Q16 9 22 17Q16 25 10 17ZM17 17a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
  "Make connections":
    "M9 15L15 9M6 12L4 14A4.3 4.3 0 0 0 10 20L13 17M11 7L14 4A4.3 4.3 0 0 1 20 10L18 12",
  "Zapier workflows": "M14 2L4 14H11L10 22L20 10H13Z",
  "n8n workflows":
    "M3 4H9V10H3ZM15 14H21V20H15ZM6 10V14Q6 17 9 17H15M13 4H21V10M15 10L21 4",
};

export const agents = [
  "Codex",
  "Claude Code",
  "ChatGPT",
  "Antigravity",
  "Grok Build",
  "Hermes",
];
export const featureNames = copy.groups.flatMap((group) =>
  group.items.map((item) => item.title),
);
export const featureMarkdown = copy.groups
  .map(
    ({ name, items }) =>
      "### " +
      name +
      "\n\n" +
      items
        .map(
          ({ title, href, description }) =>
            `- [${title}](${href}) — ${description}`,
        )
        .join("\n"),
  )
  .join("\n\n");

function escape(text) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
}

function command(label, docs, value) {
  // Keep flags intact on phones without adding whitespace to copied commands.
  const code = escape(value)
    .replaceAll("/$", "/<wbr>$")
    .replace(/ (--?[a-zA-Z]+)/gu, " <span>$1</span>");
  return `<div class="copy-block">
    <a href="https://docs.ohmyho.st/${docs}" aria-label="${label} documentation">${label}<svg aria-hidden="true" width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 13 13 3M4 3h9v9"/></svg></a>
    <pre><code>${code}</code></pre>
    <button type="button" class="shcopy" data-copy-code aria-label="Copy ${label} example" title="Copy ${label} example">
      <svg class="copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>
      <svg class="copy-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>
      <span role="status"></span>
    </button>
  </div>`;
}

function commandExample({ label, mcp, cli, path, hint }, index) {
  const id = "example-" + label.toLowerCase();
  const api = `curl -fsS "https://app.ohmyho.st${path}" -H "Authorization: Bearer $OHMYHOST_TOKEN"`;
  return `<input type="radio" name="example" id="${id}"${index === 0 ? " checked" : ""}>
  <label for="${id}">${escape(label)}</label>
  <div class="command-list">
    ${command("MCP", "agents/mcp", mcp)}
    ${command("CLI", "cli", cli)}
    ${command("API", "api", api)}
    <p>${escape(hint).replace(/`([^`]+)`/gu, "<code>$1</code>")}</p>
  </div>`;
}

// Keep the existing Free offer and wire its single action to the shared starter prompt.
function addHomeCommands(html) {
  const walkthrough = html.match(/<section id="how">[\s\S]*?<\/section>/u)?.[0];
  const band = walkthrough?.match(/<div class="band up">[\s\S]*?<\/div>/u)?.[0];
  if (!band?.includes("Start in 1 click"))
    throw Error("Homepage setup action missing");
  return html.replace(
    walkthrough,
    () => `<section id="how" aria-labelledby="how-title">
    <h2 id="how-title">${escape(commands.title)}</h2>
    <p class="sub">${escape(commands.lead)}</p>
    <fieldset class="command-examples" aria-label="Choose a command example">
      ${commands.examples.map(commandExample).join("\n")}
    </fieldset>
    ${band.replace("Start in 1 click", escape(commands.action))}
  </section>`,
  );
}

function feature({ title, description, href }) {
  if (!icons[title]) throw new Error(`Missing homepage icon for ${title}`);
  return `<a href="${escape(href)}" title="${escape(description)}"><span><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[title]}"/></svg>${escape(title)}</span></a>`;
}

const harnesses = agents
  .map(
    (name, i) =>
      `<button type="button" data-harness="${name}" aria-label="Copy setup prompt for ${name}" title="Copy setup prompt for ${name}"><span class="agent-name"><img src="/video/agent-${i}.webp" width="26" height="26" alt="">${name}</span></button>`,
  )
  .join("\n");
const groups = copy.groups
  .map(
    ({ name, items }) =>
      `<div><h3>${escape(name)}</h3>${items.map(feature).join("\n")}</div>`,
  )
  .join("\n");

export const telemetryFaq = commands.telemetry;

// Keep the approved heading, lead and animated SVG tied to the source template.
export async function addHomeShowcase(html) {
  const header = html.match(/<header>[\s\S]*?<\/header>/u)?.[0];
  const diagram = header?.match(
    /<div class="art">\s*<svg[\s\S]*?<\/svg>\s*<\/div>/u,
  )?.[0];
  const heading = header?.match(/<h1[^>]*>(.*?)<\/h1>/u)?.[1];
  const lead = header?.match(/<p class="lede hero-a"[^>]*>(.*?)<\/p>/u)?.[1];
  const noScript = header?.match(/<noscript>[\s\S]*?<\/noscript>/u)?.[0];
  if (!diagram || !heading || !lead || !noScript)
    throw Error("Homepage header boundary missing");
  const [film, script, css] = await Promise.all(
    ["home-film.html", "home-film.js", "home-showcase.css"].map((name) =>
      readFile(new URL("../site/" + name, import.meta.url), "utf8"),
    ),
  );
  const hero = `<header class="concept">
    <div class="story-heading"><h1>${heading}</h1>
      <div><p class="lede intro">${lead}</p></div>
    </div>
    ${film.replace("{{harnesses}}", () => harnesses)}
    ${noScript}
  </header>`;
  const section = `<section id="features" aria-labelledby="features-title">
    <div class="why-head">
      <div class="why-copy"><h2 id="features-title">${escape(copy.title)}</h2><p>${escape(copy.lead)}</p></div>
      ${diagram}
    </div>
    <div class="directory">${groups}</div>
    <p class="fy-note">Features vary by plan. External AI subscriptions are separate. <a href="/pricing">Plans and usage rates <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></a></p>
  </section>`;
  const dashboard =
    /<details><summary><h3>Do you have a dashboard\?<\/h3>[\s\S]*?<\/details>/u;
  if (!dashboard.test(html)) throw Error("Homepage dashboard FAQ missing");
  return addHomeCommands(html)
    .replace(
      dashboard,
      (entry) => `${entry}
    <details id="telemetry"><summary><h3>${escape(telemetryFaq.question)}</h3></summary><p>${escape(telemetryFaq.answer)} <a href="https://docs.ohmyho.st/troubleshooting#read-diagnostic-pages">Read the deployment log guide</a>.</p></details>`,
    )
    .replace('data-theme="dark"', 'data-theme="light"')
    .replace(
      'name="theme-color" content="#000000"',
      'name="theme-color" content="#ffffff"',
    )
    .replace("</head>", () => `<style>${css}</style></head>`)
    .replace(header, () => `${hero}\n${section}`)
    .replace("</body>", () => `<script>${script}</script></body>`);
}
