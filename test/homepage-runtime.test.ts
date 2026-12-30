import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";
import { MOBILE_THEME_SCRIPT } from "../src/generated-site-frame.js";

it("marks the discount on the slider and shows the flag from $100", () => {
  const home = readFileSync(
    new URL("../public/pages/home.html", import.meta.url),
    "utf8",
  );
  expect(home).toMatch(
    /class="price-line">[^\n]*id="s-amt"[^\n]*<u>\/mo<\/u><\/div><span id="s-discount"><\/span>/u,
  );
  expect(home).toContain(
    '<span>$100</span><span class="tier-discount">−20%</span>',
  );
  const script = Array.from(home.matchAll(/<script>([\s\S]*?)<\/script>/gu))
    .map((match) => match[1])
    .find((body) => body?.includes("getElementById('s-dial')"));
  const attributes = new Map<string, string>();
  const dial = Object.assign(new EventTarget(), {
    value: 0,
    setAttribute: (name: string, value: string) => attributes.set(name, value),
  });
  const amount = { textContent: "" };
  const discount = { textContent: "" };
  const credits = { textContent: "" };
  const rate = { innerHTML: "", textContent: "" };
  const elements: Record<string, unknown> = {
    "s-dial": dial,
    "s-amt": amount,
    "s-cred": credits,
    "s-rate": rate,
    "s-discount": discount,
    "s-auto": { addEventListener() {}, getAttribute: () => "false" },
  };
  runInNewContext(script ?? "", {
    document: { getElementById: (id: string) => elements[id] },
  });
  const select = (step: number) => {
    dial.value = step;
    dial.dispatchEvent(new Event("input"));
    return [amount.textContent, credits.textContent, discount.textContent];
  };
  const flag = "20% less per credit from $100";
  expect(select(8)).toEqual(["$90", "9,000 credits", ""]);
  expect(rate.textContent).toBe("100 credits per dollar on one top-up");
  expect(select(9)).toEqual(["$100", "12,500 credits", flag]);
  expect(rate.textContent).toBe("125 credits per dollar on one top-up");
  expect(select(10)).toEqual(["$200", "25,000 credits", flag]);
  expect(select(16)).toEqual(["$800", "100,000 credits", flag]);
  expect(attributes.get("aria-valuetext")).toBe(
    `$800 per month, 100,000 credits, ${flag}`,
  );
  expect(select(18)).toEqual(["$1,000", "125,000 credits", flag]);
  expect(rate.innerHTML).toContain('href="/contact"');
  expect(select(0)).toEqual(["$10", "1,000 credits", ""]);
  expect(attributes.get("aria-valuetext")).toBe("$10 per month, 1,000 credits");
});

it("follows the mobile system theme and restores the desktop selection after resizing", () => {
  const systemLight = Object.assign(new EventTarget(), { matches: true });
  const mobileViewport = Object.assign(new EventTarget(), { matches: true });
  const root = { dataset: { theme: "dark" } };
  const themeColor = { content: "#000000" };
  runInNewContext(MOBILE_THEME_SCRIPT, {
    document: { documentElement: root, querySelector: () => themeColor },
    localStorage: { theme: "dark" },
    matchMedia: (query: string) => {
      if (query === "(prefers-color-scheme: light)") return systemLight;
      expect(query).toBe(
        "(max-width: 760px), (hover: none) and (pointer: coarse)",
      );
      return mobileViewport;
    },
  });
  expect(root.dataset.theme).toBe("light");
  expect(themeColor.content).toBe("#ffffff");

  function change(query: typeof mobileViewport, matches: boolean) {
    query.matches = matches;
    query.dispatchEvent(new Event("change"));
  }
  change(systemLight, false);
  expect(root.dataset.theme).toBe("dark");
  expect(themeColor.content).toBe("#000000");
  change(mobileViewport, false);
  root.dataset.theme = "light";
  change(systemLight, true);
  change(systemLight, false);
  expect(root.dataset.theme).toBe("light");
  change(mobileViewport, true);
  expect(root.dataset.theme).toBe("dark");
  change(mobileViewport, false);
  expect(root.dataset.theme).toBe("light");
});

it("defers initial scroll measurement and updates progress without layout writes", () => {
  const header = readFileSync(
    new URL("../site/site-header.js", import.meta.url),
    "utf8",
  );
  const script = header.match(
    /\/\* sticky header \+ scroll progress \*\/([\s\S]*?)\n\}\)\(\);/u,
  )?.[1];
  expect(script).toBeDefined();
  let scrollTop = 0;
  let scrollHeight = 2000;
  const reads: string[] = [];
  const styles: Record<string, string> = {};
  const frames: Array<() => void> = [];
  const listeners = new Map<string, () => void>();
  let stuck = false;
  runInNewContext(script ?? "", {
    document: {
      createElement: () => ({ className: "", style: styles }),
      body: { appendChild() {}, scrollTop: 0 },
      documentElement: {
        get scrollTop() {
          reads.push("scrollTop");
          return scrollTop;
        },
        get scrollHeight() {
          reads.push("scrollHeight");
          return scrollHeight;
        },
        get clientHeight() {
          reads.push("clientHeight");
          return 1000;
        },
      },
      getElementById: () => ({
        classList: {
          toggle(_name: string, active: boolean) {
            stuck = active;
          },
        },
      }),
    },
    requestAnimationFrame: (frame: () => void) => frames.push(frame),
    addEventListener: (name: string, callback: () => void) =>
      listeners.set(name, callback),
  });
  expect(reads).toEqual([]);
  frames.shift()?.();
  expect(reads).toEqual([]);
  frames.shift()?.();
  expect(styles["transform"]).toBe("scaleX(0)");
  for (const [position, progress] of [
    [500, "scaleX(0.5)"],
    [1000, "scaleX(1)"],
  ] as const) {
    scrollTop = position;
    listeners.get("scroll")?.();
    frames.shift()?.();
    expect(styles["transform"]).toBe(progress);
    expect(stuck).toBe(true);
  }
  scrollHeight = 1000;
  listeners.get("scroll")?.();
  frames.shift()?.();
  expect(styles["transform"]).toBe("scaleX(0)");
  expect(styles["width"]).toBeUndefined();
});

it("shows matching agent, CLI and API examples before a single setup action", () => {
  const page = (file: string) =>
    readFileSync(new URL("../public/pages/" + file, import.meta.url), "utf8");
  const home = page("home.html");
  const md = page("index.md");
  const how =
    home.match(/<section id="how"[^>]*>[\s\S]*?<\/section>/u)?.[0] ?? "";
  expect(how).toContain("API, CLI and MCP first.");
  expect(how).toContain("We keep the UI simple on purpose.");
  expect(how).toContain('id="example-projects" checked');
  expect(how.match(/data-start-prompt/gu)).toHaveLength(1);
  expect(how).toMatch(
    /data-start-prompt[^>]*aria-controls="start-prompt">[\s\S]*?<span>Copy prompt to start<\/span>/u,
  );
  expect(how.indexOf("data-start-prompt")).toBeGreaterThan(
    how.lastIndexOf("data-copy-code"),
  );
  expect(home).not.toContain('id="hstack"');
  expect(home).not.toContain("querySelectorAll('#hstack .pcard')");
  const examples = how.split('<div class="command-list">').slice(1);
  expect(examples).toHaveLength(4);
  expect(examples[3]).toContain("structured JSON logs through MCP");
  expect(examples[3]).toContain(
    "We’ve chosen OpenTelemetry (OTel) as our standard",
  );
  const api = JSON.parse(page("openapi.json"));
  for (const [index, [name, cli, path]] of (
    [
      ["Projects", "ohmyhost project list --json", "/v1/projects"],
      [
        "Credits",
        'ohmyhost credits balance --organization "$ORGANIZATION_ID" --json',
        "/v1/organizations/{organization_id}/credits",
      ],
      [
        "Budgets",
        'ohmyhost budget get --project "$PROJECT_ID" --json',
        "/v1/projects/{project_id}/credit-budget",
      ],
      [
        "Telemetry",
        'ohmyhost deployment logs --project "$PROJECT_ID" --deployment "$DEPLOYMENT_ID" --json',
        "/v1/projects/{project_id}/deployments/{deployment_id}/logs",
      ],
    ] as const
  ).entries()) {
    const example = examples[index] ?? "";
    expect(example.match(/data-copy-code/gu)).toHaveLength(3);
    const values = Array.from(
      example.matchAll(/<pre><code>([\s\S]*?)<\/code><\/pre>/gu),
      (m) =>
        (m[1] ?? "")
          .replaceAll("&quot;", '"')
          .replace(/<\/?(?:wbr|span)>/gu, ""),
    );
    expect(values).toHaveLength(3);
    expect(values[0]).toContain("OhMyHost");
    expect(values[1]).toBe(cli);
    expect(api.paths[path].get).toBeDefined();
    const url = path
      .replace("{organization_id}", "$ORGANIZATION_ID")
      .replace("{project_id}", "$PROJECT_ID")
      .replace("{deployment_id}", "$DEPLOYMENT_ID");
    expect(values[2]).toContain("https://app.ohmyho.st" + url);
    expect(values[2]).toContain("Authorization: Bearer $OHMYHOST_TOKEN");
    expect(md).toContain("### " + name);
    for (const value of values) expect(md).toContain(value);
  }
});

it("describes current telemetry consistently in the FAQ, Markdown and search data", () => {
  const home = readFileSync(
    new URL("../public/pages/home.html", import.meta.url),
    "utf8",
  );
  const md = readFileSync(
    new URL("../public/pages/index.md", import.meta.url),
    "utf8",
  );
  const question = "What telemetry can my agent read?";
  const answer =
    home.match(/<details id="telemetry">.*?<p>(.*?) <a href=/u)?.[1] ?? "";
  expect(answer).toContain("route, HTTP status, request ID and duration");
  expect(home).toContain(`<h3>${question}</h3>`);
  expect(md).toContain(question);
  expect(md).toContain(answer);
  const graph = JSON.parse(
    home.match(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/u,
    )?.[1] ?? "{}",
  )["@graph"];
  const faq = graph.find(
    (entry: { "@type": string }) => entry["@type"] === "FAQPage",
  );
  expect(faq.mainEntity).toContainEqual({
    "@type": "Question",
    name: question,
    acceptedAnswer: { "@type": "Answer", text: answer },
  });
});
