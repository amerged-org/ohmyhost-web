import { readFile } from "node:fs/promises";
import { URL } from "node:url";
import commands from "../content/data/home-commands.json" with { type: "json" };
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

export const telemetryFaq = commands.telemetry;

export async function addHomeShowcase(html) {
  const css = await readFile(
    new URL("../site/home-showcase.css", import.meta.url),
    "utf8",
  );
  const dashboard =
    /<details><summary><h3>Do you have a dashboard\?<\/h3>[\s\S]*?<\/details>/u;
  if (!dashboard.test(html)) throw Error("Homepage dashboard FAQ missing");
  return addHomeCommands(html)
    .replace(
      dashboard,
      (entry) => `${entry}
    <details id="telemetry"><summary><h3>${escape(telemetryFaq.question)}</h3></summary><p>${escape(telemetryFaq.answer)} <a href="https://docs.ohmyho.st/troubleshooting#read-diagnostic-pages">Read the deployment log guide</a>.</p></details>`,
    )
    .replace("</head>", () => `<style>${css}</style></head>`);
}
