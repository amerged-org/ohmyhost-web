import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";

// Exercise the exact inline script assembled for the browser by pages:prepare.
const home = readFileSync(
  new URL("../public/pages/home.html", import.meta.url),
  "utf8",
);
const analyticsScript =
  [...home.matchAll(/<script>([\s\S]*?)<\/script>/gu)].find((match) =>
    match[1]?.includes("globalThis.omhAnalytics"),
  )?.[1] ?? "";
if (!analyticsScript) throw new Error("Missing website analytics script");

function browser(host = "ohmyho.st", initialCookie = "", source?: string) {
  const nodes = new Map<string, Element>();
  const cookies = new Map(
    initialCookie ? [["omh_analytics", initialCookie]] : [],
  );
  const listeners = new Map<string, ((event?: unknown) => unknown)[]>();
  const localEntries = new Map<string, string>();
  const scripts: Element[] = [];
  class Element {
    id = "";
    hidden = false;
    textContent = "";
    innerHTML = "";
    src = "";
    checked = false;
    open = false;
    parentElement: Element | null = null;
    attributes = new Map<string, string>();
    callbacks = new Map<string, () => void>();
    appendChild(node: Element) {
      node.parentElement = this;
      if (node.id) nodes.set(node.id, node);
      if (node.src) scripts.push(node);
      return node;
    }
    setAttribute(name: string, value: string) {
      this.attributes.set(name, value);
    }
    showModal() {
      this.open = true;
    }
    close() {
      this.open = false;
    }
    addEventListener(name: string, fn: () => void) {
      this.callbacks.set(name, fn);
    }
    focus() {}
    remove() {}
  }
  let footer = new Element();
  const themeControl = new Element();
  themeControl.parentElement = footer;
  const document = {
    readyState: "complete",
    title: "ohmyho.st",
    referrer: "https://example.com/?email=private",
    head: new Element(),
    body: new Element(),
    createElement: () => new Element(),
    querySelector: (selector: string) => {
      if (selector === 'meta[name="ohmyhost-signup-source"]' && source)
        return { content: source };
      if (host === "docs.ohmyho.st")
        return selector.includes("Switch to system theme")
          ? themeControl
          : null;
      return selector === "footer .fbot" ? footer : null;
    },
    getElementById: (id: string) => nodes.get(id),
    querySelectorAll: () => [],
    addEventListener: (name: string, fn: (event?: unknown) => unknown) =>
      listeners.set(name, [...(listeners.get(name) ?? []), fn]),
    get cookie() {
      return [...cookies].map(([key, val]) => `${key}=${val}`).join("; ");
    },
    set cookie(value: string) {
      const [pair = ""] = value.split(";");
      const [key = "", val = ""] = pair.split("=");
      if (value.includes("Max-Age=0")) cookies.delete(key);
      else cookies.set(key, val);
    },
  };
  let reloads = 0;
  const navigations: string[] = [];
  let prevented = 0;
  const location = {
    hostname: host,
    pathname: "/",
    origin: `https://${host}`,
    href: `https://${host}/?token=private`,
    assign: (href: string) => {
      navigations.push(href);
    },
    reload: () => {
      reloads++;
    },
  };
  const history = {
    pushState: (_state: unknown, _unused: string, path: string) => {
      location.pathname = path;
    },
    replaceState: (_state: unknown, _unused: string, path: string) => {
      location.pathname = path;
    },
  };
  const timers = new Map<number, () => void>();
  let timerId = 0;
  let tick = () => {};
  const context = {
    document,
    location,
    history,
    URL,
    Date,
    localStorage: { removeItem: (key: string) => localEntries.delete(key) },
    navigator: { clipboard: { writeText: async () => {} } },
    trackAcquisition: undefined as
      | undefined
      | ((
          name: string,
          context: Record<string, string>,
        ) => void | Promise<void>),
    dataLayer: [] as unknown[][],
    addEventListener: document.addEventListener,
    setTimeout: (fn: () => void) => {
      timers.set(++timerId, fn);
      return timerId;
    },
    clearTimeout: (id: number) => {
      timers.delete(id);
    },
    setInterval: (fn: () => void) => {
      tick = fn;
      return 0;
    },
  };
  const run = () => runInNewContext(analyticsScript, context);
  const click = (id: string) => {
    const node = nodes.get(id);
    expect(node, id).toBeDefined();
    node?.callbacks.get("click")?.();
  };
  const flush = () => {
    while (timers.size) {
      const [id, fn] = [...timers][0] ?? [];
      if (id === undefined || !fn) break;
      timers.delete(id);
      fn();
    }
  };
  return {
    run,
    runRequests: () =>
      runInNewContext(
        readFileSync(
          new URL("../site/site-requests.js", import.meta.url),
          "utf8",
        ),
        context,
      ),
    clickTarget: async (target: unknown) => {
      for (const fn of listeners.get("click") ?? [])
        await fn({
          target,
          button: 0,
          preventDefault() {
            prevented++;
          },
          stopImmediatePropagation() {},
        });
    },
    context,
    navigations,
    prevented: () => prevented,
    nodes,
    localEntries,
    cookies,
    scripts,
    click,
    flush,
    location,
    history,
    reloads: () => reloads,
    footer: () => footer,
    replaceFooter: () => {
      footer = new Element();
      themeControl.parentElement = footer;
      tick();
    },
  };
}

it("loads no Google code until explicit consent and stops after withdrawal", async () => {
  const b = browser();
  b.run();
  b.runRequests();
  const login = {
    closest: (selector: string) =>
      selector === "a[href]"
        ? { href: "https://ohmyho.st/login?utm_source=private@example.com" }
        : null,
  };
  const signup = {
    closest: (selector: string) =>
      selector === "a[href]"
        ? { href: "https://ohmyho.st/login?intent=signup" }
        : null,
  };
  const foreign = {
    closest: (selector: string) =>
      selector === "a[href]"
        ? { href: "https://foreign.example/login?account=private" }
        : null,
  };
  const label = { textContent: "" };
  const button = {
    dataset: {},
    querySelector: () => label,
    closest: () => null,
    classList: { add() {}, remove() {} },
  };
  const prompt = {
    closest: (selector: string) => (selector === "a[href]" ? null : button),
  };
  const block = { querySelector: () => ({ textContent: "private command" }) };
  const commandButton = {
    ...button,
    closest: (selector: string) => (selector === ".copy-block" ? block : null),
  };
  const command = {
    closest: (selector: string) =>
      selector === "a[href]" ? null : commandButton,
  };
  const articleToolbar = {
    classList: { remove() {}, add() {} },
    querySelector: (selector: string) =>
      selector === "[data-article-copy-status]"
        ? { textContent: "" }
        : { textContent: JSON.stringify("private article") },
  };
  const articleButton = {
    ...button,
    dataset: { copyArticle: "" },
    closest: () => articleToolbar,
    setAttribute() {},
    removeAttribute() {},
  };
  const article = {
    closest: (selector: string) =>
      selector === "a[href]" ? null : articleButton,
  };
  await b.clickTarget(login);
  await b.clickTarget(prompt);
  expect(b.scripts).toHaveLength(0);
  b.context.trackAcquisition?.("cta_click", { cta: "login" });
  expect(b.context.dataLayer).toHaveLength(0);
  expect(b.nodes.get("omh-analytics-accept")?.textContent).toBe(
    "Allow page analytics",
  );
  expect(b.nodes.get("omh-analytics-edit")?.textContent).toBe(
    "Choose settings",
  );
  expect(b.nodes.get("omh-analytics-settings")?.parentElement).toBe(b.footer());
  expect(b.nodes.get("omh-analytics-settings")?.textContent).toBe("");
  b.click("omh-analytics-edit");
  expect(b.nodes.get("omh-cookie-dialog")?.open).toBe(true);
  expect(b.nodes.get("omh-analytics-toggle")?.checked).toBe(false);
  b.click("omh-analytics-save");
  expect(b.scripts).toHaveLength(0);
  expect(b.cookies.get("omh_analytics")).toBe("v1.denied");
  b.click("omh-analytics-settings");
  const analyticsToggle = b.nodes.get("omh-analytics-toggle");
  if (!analyticsToggle) throw new Error("Analytics toggle missing");
  analyticsToggle.checked = true;
  b.click("omh-analytics-save");
  expect(b.scripts).toHaveLength(1);
  expect(b.scripts[0]?.src).toContain("G-C1PWJM238R");
  const events = () => b.context.dataLayer.filter((row) => row[0] === "event");
  expect(events()).toHaveLength(1);
  const beforeCta = b.prevented();
  const navigation = b.clickTarget(login);
  expect(b.prevented()).toBe(beforeCta + 1);
  expect(b.navigations).toEqual([]);
  expect(events().at(-1)?.[2]).not.toHaveProperty("event_callback");
  b.flush();
  await navigation;
  expect(b.navigations).toEqual([
    "https://ohmyho.st/login?utm_source=private@example.com",
  ]);
  // A blocked tag cannot hold sign-in navigation past the local timeout.
  const blockedTagNavigation = b.clickTarget(signup);
  b.flush();
  await blockedTagNavigation;
  expect(b.navigations.at(-1)).toBe("https://ohmyho.st/login?intent=signup");
  expect(events().at(-1)?.[1]).toBe("cta_click");
  expect(events().at(-1)?.[2]).toMatchObject({ cta: "login" });
  await b.clickTarget(foreign);
  await b.clickTarget(command);
  await b.clickTarget(article);
  await b.clickTarget(prompt);
  b.context.navigator.clipboard.writeText = async () => {
    throw Error("denied");
  };
  await b.clickTarget(prompt);
  expect(events().map((row) => row[1])).toEqual([
    "page_view",
    "cta_click",
    "cta_click",
    "prompt_copy_success",
    "prompt_copy_failure",
  ]);
  expect(JSON.stringify(b.context.dataLayer)).not.toContain("private");
  b.cookies.set("_ga", "old");
  b.click("omh-analytics-settings");
  b.click("omh-analytics-off");
  expect(b.cookies.has("_ga")).toBe(false);
  expect(b.reloads()).toBe(1);
  b.history.pushState(null, "", "/pricing");
  b.flush();
  await b.clickTarget(login);
  await b.clickTarget(prompt);
  expect(events()).toHaveLength(5);
});

const paidCampaign =
  "utm_source=chatgpt&utm_medium=paid&utm_campaign=ohmyho_kampagne";

it("uses the registered placement for consented landing and acquisition events", () => {
  const b = browser("ohmyho.st", "", "sp-j27-vibebauer-x2");
  b.location.href =
    "https://ohmyho.st/?r=sp-j27-vibebauer-x2&token=private&utm_extra=private#private";
  b.run();
  b.context.trackAcquisition?.("cta_click", { cta: "login" });
  expect(b.context.dataLayer).toHaveLength(0);
  b.click("omh-analytics-accept");
  const events = ["cta_click", "prompt_copy_success", "prompt_copy_failure"];
  for (const name of events)
    b.context.trackAcquisition?.(name, {
      cta: "prompt_page",
      url: "private",
      utm_content: "private",
    });
  const calls = b.context.dataLayer.filter((call) => call[0] === "event");
  expect(calls.map((c) => c[1])).toEqual(["page_view", ...events]);
  for (const call of calls)
    expect(call[2]).toMatchObject({
      page_location:
        "https://ohmyho.st/?utm_source=vibebauer&utm_medium=paid_creator&utm_campaign=omh_jan27&utm_content=x2",
    });
  expect(JSON.stringify(b.context.dataLayer)).not.toMatch(/private|sp-j27/u);
  expect(b.cookies.get("omh_ga_conversions")).toBe("v1.denied");
  expect(b.cookies.has("omh_ga_conversions_since")).toBe(false);
  b.click("omh-analytics-settings");
  b.click("omh-analytics-off");
  b.context.trackAcquisition?.("prompt_copy_failure", { cta: "prompt_page" });
  expect(
    b.context.dataLayer.filter((call) => call[0] === "event"),
  ).toHaveLength(4);
});

it("keeps a later action attributable without turning an internal page view into a landing", () => {
  const b = browser("ohmyho.st", "v1.granted", "sp-j27-zac-yt-pin");
  b.location.pathname = "/pricing";
  b.location.href = "https://ohmyho.st/pricing?private=1";
  b.run();
  b.context.trackAcquisition?.("cta_click", { cta: "login" });
  const calls = b.context.dataLayer.filter((call) => call[0] === "event");
  expect(calls[0]?.[2]).toMatchObject({
    page_location: "https://ohmyho.st/pricing",
  });
  expect(calls[1]?.[2]).toMatchObject({
    page_location:
      "https://ohmyho.st/pricing?utm_source=zac&utm_medium=paid_creator&utm_campaign=omh_jan27&utm_content=yt-pin",
  });
});

it.each([
  ["ohmyho.st", "ref-example", "r=sp-j27-zac-yt-desc"],
  ["ohmyho.st", "sp-j27-no-x1", "r=sp-j27-no-x1"],
  [
    "ohmyho.st",
    "sp-j27-zac-yt-desc",
    "r=sp-j27-zac-yt-desc&r=sp-j27-zac-yt-desc",
  ],
  [
    "ohmyho.st",
    "",
    "utm_source=zac&utm_medium=paid_creator&utm_campaign=omh_jan27&utm_content=yt-desc",
  ],
  ["docs.ohmyho.st", "sp-j27-zac-yt-desc", "r=sp-j27-zac-yt-desc"],
])(
  "ignores unverified campaign input on %s (%s, %s)",
  (host, source, query) => {
    const b = browser(host, "v1.granted", source);
    b.location.href = `https://${host}/?${query}`;
    b.run();
    expect(JSON.stringify(b.context.dataLayer)).not.toMatch(
      /utm_|sp-j27|ref-example/u,
    );
  },
);

it.each([
  "vercel_supabase_alternative",
  "keep_nextjs_leave_vercel",
  "one_tiny_app_three_bills",
  "publish_with_ohmyhost",
  "supabase_just_for_postgres",
])(
  "attributes one consented page view to the public %s creative",
  (creative) => {
    const b = browser();
    const id = "cmpn_0123456789abcdef0123456789abcdef";
    const measured = `https://ohmyho.st/?${paidCampaign}&utm_content=${creative}&utm_id=${id}&utm_source_platform=chatgpt_ads`;
    b.location.href = `${measured}&utm_term=private%40example.org&oppref=private&ad_id=private&email=private#private`;
    b.run();
    expect(b.context.dataLayer).toHaveLength(0);
    b.click("omh-analytics-accept");
    b.history.replaceState(null, "", "/");
    b.flush();
    const config = b.context.dataLayer.find((row) => row[0] === "config");
    expect(config?.[2]).toMatchObject({
      send_page_view: false,
      page_location: measured,
    });
    const views = b.context.dataLayer.filter((row) => row[1] === "page_view");
    expect(views).toHaveLength(1);
    expect(views[0]?.[2]).toMatchObject({
      page_location: measured,
      page_referrer: "https://example.com/",
    });
    expect(JSON.stringify(b.context.dataLayer)).not.toContain("private");
  },
);

it("keeps arbitrary or ambiguous campaign values out of measurement URLs", () => {
  const b = browser("ohmyho.st", "v1.granted");
  b.location.href = `https://ohmyho.st/?${paidCampaign}&utm_content=private%40example.org&utm_id=private&utm_source_platform=private&utm_extra=private#private`;
  b.run();
  const views = () =>
    b.context.dataLayer.filter((row) => row[1] === "page_view");
  expect(views()[0]?.[2]).toMatchObject({
    page_location: `https://ohmyho.st/?${paidCampaign}`,
  });
  b.location.href = `https://ohmyho.st/pricing?${paidCampaign}&utm_source=private&utm_content=one_tiny_app_three_bills`;
  b.history.pushState(null, "", "/pricing");
  b.flush();
  expect(views()[1]?.[2]).toMatchObject({
    page_location: "https://ohmyho.st/pricing",
    page_referrer: "https://ohmyho.st/",
  });
  expect(JSON.stringify(b.context.dataLayer)).not.toContain("private");
});

it.each([
  "stack_switchers",
  "business_apps",
  "indie_builders",
  "broad_control",
])(
  "recognizes the public %s campaign experiment label after consent",
  (segment) => {
    const b = browser();
    const measured = `https://ohmyho.st/?${paidCampaign}&utm_content=publish_with_ohmyhost&utm_term=${segment}`;
    b.location.href = measured + "&email=private";
    b.run();
    expect(b.context.dataLayer).toHaveLength(0);
    b.click("omh-analytics-accept");
    const views = b.context.dataLayer.filter((row) => row[1] === "page_view");
    expect(views).toHaveLength(1);
    expect(views[0]?.[2]).toMatchObject({ page_location: measured });
  },
);

it("uses shared consent on Docs and counts each route once including browser back", () => {
  const b = browser("docs.ohmyho.st", "v1.granted");
  b.run();
  b.run();
  const views = () =>
    b.context.dataLayer.filter(
      (row) => row[0] === "event" && row[1] === "page_view",
    );
  expect(b.scripts).toHaveLength(1);
  expect(views()).toHaveLength(1);
  b.history.pushState(null, "", "/quickstart");
  b.history.replaceState(null, "", "/quickstart");
  b.flush();
  expect(views()).toHaveLength(2);
  b.history.pushState(null, "", "/");
  b.flush();
  expect(views()).toHaveLength(3);
  b.cookies.set("omh_analytics", "v1.denied");
  b.history.pushState(null, "", "/tokens");
  b.flush();
  expect(views()).toHaveLength(3);
});

it("never initializes on app, Dev, previews or with a legacy notice preference", () => {
  for (const host of [
    "app.ohmyho.st",
    "dev.app.ohmyho.st",
    "preview.example.com",
  ]) {
    const b = browser(host, "v1.granted");
    b.run();
    expect(b.scripts).toHaveLength(0);
    expect(b.nodes.size).toBe(0);
  }
  const b = browser("ohmyho.st", "invalid");
  b.run();
  expect(b.scripts).toHaveLength(0);
});

it("preserves a prior page consent while asking separately about completions", () => {
  const b = browser("ohmyho.st", "v1.granted");
  b.run();
  expect(b.scripts).toHaveLength(1);
  expect(b.nodes.get("cookie-notice")?.hidden).toBe(false);
  expect(b.cookies.has("omh_ga_conversions")).toBe(false);
  expect(b.cookies.has("omh_ga_conversions_since")).toBe(false);
  b.click("omh-analytics-edit");
  expect(b.nodes.get("omh-analytics-toggle")?.checked).toBe(true);
  const completions = b.nodes.get("omh-conversions-toggle");
  if (!completions) throw new Error("Missing conversion preference");
  expect(completions.checked).toBe(false);
  completions.checked = true;
  b.click("omh-cookie-close");
  expect(b.cookies.get("omh_ga_conversions")).toBe("v1.denied");
  expect(b.cookies.get("omh_analytics")).toBe("v1.granted");
  expect(b.nodes.get("cookie-notice")?.hidden).toBe(true);
  b.click("omh-analytics-settings");
  expect(completions.checked).toBe(false);
});

it("saves independent conversion consent, and clears it and local receipts on withdrawal", () => {
  const b = browser();
  b.run();
  b.click("omh-analytics-edit");
  const completions = b.nodes.get("omh-conversions-toggle");
  if (!completions) throw new Error("Missing conversion preference");
  expect(completions.checked).toBe(false);
  completions.checked = true;
  b.click("omh-analytics-save");
  expect(b.cookies.get("omh_ga_conversions")).toBe("v1.granted");
  expect(b.cookies.get("omh_ga_conversions_since")).toMatch(/^\d{13}$/u);
  expect(b.cookies.get("omh_analytics")).toBe("v1.denied");
  expect(b.context.dataLayer).toHaveLength(0);
  expect(b.scripts).toHaveLength(0);
  b.localEntries.set("omh_conversion_receipts_v1", "recent");
  b.cookies.set("_ga", "shared");
  b.click("omh-analytics-settings");
  expect(completions.checked).toBe(true);
  b.click("omh-cookie-close");
  expect(b.cookies.get("omh_ga_conversions")).toBe("v1.granted");
  b.click("omh-analytics-settings");
  b.click("omh-analytics-off");
  expect(b.cookies.get("omh_ga_conversions")).toBe("v1.denied");
  expect(b.cookies.get("omh_analytics")).toBe("v1.denied");
  expect(b.cookies.has("omh_ga_conversions_since")).toBe(false);
  expect(b.localEntries.size).toBe(0);
  expect(b.cookies.has("_ga")).toBe(false);
  expect(b.context.dataLayer).toHaveLength(0);
});

it("offers decline on the notice and never treats page analytics as permission for completions", () => {
  const b = browser();
  b.run();
  b.click("omh-analytics-decline");
  expect(b.cookies.get("omh_analytics")).toBe("v1.denied");
  expect(b.cookies.get("omh_ga_conversions")).toBe("v1.denied");
  expect(b.scripts).toHaveLength(0);
  const pages = browser();
  pages.run();
  pages.click("omh-analytics-accept");
  expect(pages.cookies.get("omh_analytics")).toBe("v1.granted");
  expect(pages.cookies.get("omh_ga_conversions")).toBe("v1.denied");
  const priorDenial = browser("ohmyho.st", "v1.denied");
  priorDenial.run();
  expect(priorDenial.nodes.get("cookie-notice")?.hidden).toBe(true);
  expect(priorDenial.cookies.has("omh_ga_conversions")).toBe(false);
});

it("keeps shared GA cookies when only conversion consent is withdrawn", () => {
  const b = browser("ohmyho.st", "v1.granted");
  b.cookies.set("omh_ga_conversions", "v1.granted");
  b.cookies.set("omh_ga_conversions_since", String(Date.now() - 1000));
  b.cookies.set("_ga", "shared");
  b.localEntries.set("omh_conversion_receipts_v1", "recent");
  b.run();
  b.click("omh-analytics-settings");
  const completions = b.nodes.get("omh-conversions-toggle");
  if (!completions) throw new Error("Missing conversion preference");
  completions.checked = false;
  b.click("omh-analytics-save");
  expect(b.cookies.get("omh_analytics")).toBe("v1.granted");
  expect(b.cookies.get("omh_ga_conversions")).toBe("v1.denied");
  expect(b.cookies.get("_ga")).toBe("shared");
  expect(b.localEntries.size).toBe(0);
  expect(b.reloads()).toBe(0);
});

it("keeps an uninterrupted conversion grant timestamp and starts a new one on regrant", () => {
  const b = browser("ohmyho.st", "v1.granted");
  const original = String(Date.now() - 10000);
  b.cookies.set("omh_ga_conversions", "v1.granted");
  b.cookies.set("omh_ga_conversions_since", original);
  b.run();
  b.click("omh-analytics-settings");
  const pages = b.nodes.get("omh-analytics-toggle");
  const completions = b.nodes.get("omh-conversions-toggle");
  if (!pages || !completions) throw new Error("Missing purpose preferences");
  pages.checked = false;
  expect(completions.checked).toBe(true);
  b.click("omh-analytics-save");
  expect(b.cookies.get("omh_ga_conversions_since")).toBe(original);
  b.click("omh-analytics-settings");
  b.click("omh-analytics-off");
  expect(b.cookies.has("omh_ga_conversions_since")).toBe(false);
  b.click("omh-analytics-settings");
  completions.checked = true;
  b.click("omh-analytics-save");
  expect(Number(b.cookies.get("omh_ga_conversions_since"))).toBeGreaterThan(
    Number(original),
  );
});

it("requires a new positive choice when the conversion grant timestamp is missing or invalid", () => {
  for (const since of ["", "not-a-time", String(Date.now() + 86400000)]) {
    const b = browser("ohmyho.st", "v1.granted");
    b.cookies.set("omh_ga_conversions", "v1.granted");
    b.localEntries.set("omh_conversion_receipts_v1", "stale");
    if (since) b.cookies.set("omh_ga_conversions_since", since);
    b.run();
    expect(b.localEntries.size).toBe(0);
    expect(b.nodes.get("cookie-notice")?.hidden).toBe(false);
    b.click("omh-analytics-edit");
    expect(b.nodes.get("omh-conversions-toggle")?.checked).toBe(false);
    b.click("omh-cookie-close");
    expect(b.cookies.get("omh_ga_conversions")).toBe("v1.denied");
    expect(b.cookies.has("omh_ga_conversions_since")).toBe(false);
  }
});

it("dismisses settings without consent and keeps the icon in a replaced Docs footer", () => {
  const b = browser("docs.ohmyho.st");
  b.run();
  b.click("omh-analytics-edit");
  b.click("omh-cookie-close");
  expect(b.cookies.get("omh_analytics")).toBe("v1.denied");
  expect(b.nodes.get("cookie-notice")?.hidden).toBe(true);
  expect(b.nodes.get("omh-cookie-dialog")?.open).toBe(false);
  expect(b.scripts).toHaveLength(0);
  b.replaceFooter();
  expect(b.nodes.get("omh-analytics-settings")?.parentElement).toBe(b.footer());
  b.click("omh-analytics-settings");
  expect(b.nodes.get("omh-cookie-dialog")?.open).toBe(true);
  b.click("omh-cookie-close");
  b.click("omh-analytics-accept");
  expect(b.scripts).toHaveLength(1);
});
