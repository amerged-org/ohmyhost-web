import { createHash } from "node:crypto";
import { runInNewContext } from "node:vm";
import { expect, it } from "vitest";
import worker from "../src/worker-main.js";

const portal = "https://app.ohmyho.st";
const url = "https://ohmyho.st/analytics/conversion-receipt";
const id = "7406c7fa-4c39-4ae2-8b9e-ea364537b31d";
const grant = `omh_ga_conversions=v1.granted; omh_ga_conversions_since=${Date.now() - 1000}`;
const receipt = {
  type: "omh.conversion.record",
  version: 1,
  event: "sign_up",
  receipt_id: id,
  campaign: {
    utm_source: "chatgpt",
    utm_medium: "paid",
    utm_campaign: "ohmyho_kampagne",
    utm_content: "publish_with_ohmyhost",
    utm_term: "broad_control",
    account_id: "private",
  },
};

async function frame(
  options: {
    cookie?: string;
    top?: boolean;
    referrer?: string;
    href?: string;
    blocked?: boolean;
    revokeOnLoad?: boolean;
    storage?: Map<string, string>;
  } = {},
) {
  const response = await worker.fetch(new Request(url));
  const html = await response.text();
  const script = html.match(/<script>([\s\S]+)<\/script>/u)?.[1];
  if (!script) throw new Error("Missing receipt script");
  const records: [Record<string, unknown>, string][] = [];
  const parent = {
    postMessage: (message: Record<string, unknown>, target: string) =>
      records.push([message, target]),
  };
  const scripts: string[] = [];
  const storage = options.storage ?? new Map<string, string>();
  const calls: unknown[][] = [];
  const dataLayer = {
    push(args: ArrayLike<unknown>) {
      const command = Array.from(args);
      calls.push(command);
      if (command[0] === "event")
        (command[2] as { event_callback: () => void }).event_callback();
    },
  };
  const document = {
    cookie: options.cookie ?? grant,
    referrer: options.referrer ?? "",
    createElement: () => ({ remove() {} }),
    head: {
      appendChild(node: { src: string; onload(): void; onerror(): void }) {
        scripts.push(node.src);
        if (options.revokeOnLoad)
          document.cookie = "omh_ga_conversions=v1.denied";
        if (options.blocked) node.onerror();
        else node.onload();
      },
    },
  };
  type Message = { origin: string; source: object; data: unknown };
  let listener: undefined | ((event: Message) => Promise<unknown>);
  const context = {
    parent,
    document,
    location: { href: options.href ?? url },
    URLSearchParams,
    dataLayer,
    setTimeout,
    clearTimeout,
    navigator: {
      locks: { request: (_name: string, fn: () => unknown) => fn() },
    },
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    },
    addEventListener: (_name: string, fn: typeof listener) => {
      listener = fn;
    },
  };
  runInNewContext(
    (options.top ? "globalThis.parent = globalThis;" : "") + script,
    context,
  );
  return {
    response,
    html,
    script,
    scripts,
    calls,
    records,
    storage,
    parent,
    async send(
      data: unknown = receipt,
      origin = portal,
      source: object = parent,
    ) {
      await listener?.({ data, origin, source });
      return records.at(-1)?.[0]?.["status"];
    },
  };
}

it("serves a clean, non-cacheable receipt isolated from the normal public site and pixels", async () => {
  const f = await frame({ top: true });
  const hash = createHash("sha256").update(f.script).digest("base64");
  expect(f.response.headers.get("content-security-policy")).toContain(
    `'sha256-${hash}'`,
  );
  expect(f.response.headers.get("content-security-policy")).toContain(
    "frame-ancestors https://app.ohmyho.st",
  );
  expect(f.response.headers.get("referrer-policy")).toBe("no-referrer");
  expect(f.response.headers.get("cache-control")).toBe("no-store");
  expect(f.response.headers.get("x-robots-tag")).toContain("noindex");
  expect(f.html).not.toMatch(
    /contents_viewed|bzrcdn|cookie-notice|startSiteAnalytics/u,
  );
  expect(f.records).toHaveLength(0);
  await f.send();
  expect(f.scripts).toHaveLength(0);
  expect(
    (await worker.fetch(new Request(url + "?receipt=private"))).status,
  ).toBe(404);
  expect(
    await (await worker.fetch(new Request(url, { method: "HEAD" }))).text(),
  ).toBe("");
});

it("accepts only the exact parent, origin, canonical receipt and clean frame URL", async () => {
  const f = await frame();
  expect(f.records).toEqual([
    [{ type: "omh.conversion.ready", version: 1 }, portal],
  ]);
  await f.send(receipt, "https://dev.app.ohmyho.st");
  await f.send(receipt, portal, {});
  await f.send({ ...receipt, receipt_id: "cus_personal_id" });
  expect(f.scripts).toHaveLength(0);
  for (const opts of [
    { referrer: portal + "/auth?private" },
    { href: url + "#private" },
  ]) {
    const rejected = await frame(opts);
    await rejected.send();
    expect(rejected.records).toHaveLength(0);
  }
});

it.each([
  "",
  "omh_analytics=v1.granted",
  "omh_ga_conversions=v1.denied",
  "omh_ga_conversions=v1.granted",
  "omh_ga_conversions=v1.granted; omh_ga_conversions_since=9999999999999",
  grant + "; omh_ga_conversions=v1.denied",
  "omh_ga_conversions=v1.denied; " + grant,
  grant + "; omh_ga_conversions_since=1700000000000",
])(
  "loads no Google code without both a specific grant and valid grant time (%s)",
  async (cookie) => {
    const f = await frame({ cookie });
    expect(await f.send()).toBe("no_consent");
    expect(f.calls).toHaveLength(0);
    expect(f.scripts).toHaveLength(0);
    expect(f.storage.size).toBe(0);
  },
);

it("keeps creator landing attribution separate from conversion receipts", async () => {
  const f = await frame();
  expect(
    await f.send({
      ...receipt,
      campaign: {
        r: "sp-j27-zac-yt-desc",
        utm_source: "zac",
        utm_medium: "paid_creator",
        utm_campaign: "omh_jan27",
        utm_content: "yt-desc",
      },
    }),
  ).toBe("queued");
  expect(JSON.stringify(f.calls)).not.toMatch(
    /sp-j27|paid_creator|omh_jan27|yt-desc|zac/u,
  );
});

it("submits one consented signup with clean context and public campaign values", async () => {
  const f = await frame();
  expect(await f.send({ ...receipt, email: "private@example.org" })).toBe(
    "queued",
  );
  expect(f.scripts).toEqual([
    "https://www.googletagmanager.com/gtag/js?id=G-C1PWJM238R",
  ]);
  expect(f.calls.find((call) => call[0] === "config")?.[2]).toMatchObject({
    send_page_view: false,
    page_location: url,
    page_referrer: "",
    campaign_content: "publish_with_ohmyhost",
    campaign_term: "broad_control",
    cookie_domain: "ohmyho.st",
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  expect(
    f.calls.filter((call) => call[0] === "event").map((call) => call[1]),
  ).toEqual(["sign_up"]);
  expect(f.calls.find((call) => call[0] === "event")?.[2]).toMatchObject({
    acquisition_creative: "publish_with_ohmyhost",
    acquisition_context: "broad_control",
  });
  expect(JSON.stringify(f.calls)).not.toMatch(/private|7406c7fa/u);
  expect(f.records.at(-1)).toEqual([
    {
      type: "omh.conversion.result",
      version: 1,
      receipt_id: id,
      status: "queued",
    },
    portal,
  ]);
  await f.send();
  expect(f.calls.filter((call) => call[0] === "event")).toHaveLength(1);
  const retry = await frame({ storage: f.storage });
  expect(await retry.send()).toBe("duplicate");
  expect(retry.scripts).toHaveLength(0);
});

it("records a positive first purchase with only approved financial fields and an opaque transaction ID", async () => {
  const purchase = {
    ...receipt,
    event: "purchase",
    value: 19.75,
    currency: "EUR",
    invoice_id: "private",
    acquisition_creative: "one_tiny_app_three_bills",
    acquisition_context: "indie_builders",
    email: "private",
    callback: portal + "/private",
  };
  const f = await frame();
  expect(await f.send(purchase)).toBe("queued");
  const sent = f.calls.filter((call) => call[0] === "event");
  expect(sent).toHaveLength(1);
  expect(sent[0]?.[1]).toBe("purchase");
  expect(sent[0]?.[2]).toMatchObject({
    acquisition_creative: "one_tiny_app_three_bills",
    acquisition_context: "indie_builders",
    value: 19.75,
    currency: "EUR",
    transaction_id: id,
    items: [{ item_id: "subscription", quantity: 1, price: 19.75 }],
  });
  expect(f.calls.find((call) => call[0] === "config")?.[2]).not.toHaveProperty(
    "campaign_source",
  );
  expect(JSON.stringify(f.calls)).not.toContain("private");
  for (const change of [
    { value: 0 },
    { value: -1 },
    { value: Number.NaN },
    { currency: "ZZZ" },
  ]) {
    const invalid = await frame();
    expect(await invalid.send({ ...purchase, ...change })).toBe("invalid");
    expect(invalid.scripts).toHaveLength(0);
  }
});

it("omits unverified purchase cohorts and disregards purchase-session UTMs for acquisition", async () => {
  const f = await frame();
  await f.send({
    ...receipt,
    event: "purchase",
    value: 12,
    currency: "USD",
    acquisition_creative: "private@example.test",
    acquisition_context: "other",
  });
  const fields = f.calls.find((call) => call[0] === "event")?.[2];
  expect(fields).not.toHaveProperty("acquisition_creative");
  expect(fields).not.toHaveProperty("acquisition_context");
  expect(JSON.stringify(f.calls)).not.toContain("private");
});

it("does not claim failed loads or enqueue conversions after withdrawal", async () => {
  for (const [options, status] of [
    [{ blocked: true }, "unavailable"],
    [{ revokeOnLoad: true }, "no_consent"],
  ] as const) {
    const f = await frame(options);
    expect(await f.send()).toBe(status);
    expect(f.calls).toHaveLength(0);
    expect(f.storage.size).toBe(0);
  }
});
