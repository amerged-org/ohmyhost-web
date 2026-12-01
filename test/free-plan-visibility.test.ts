import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";

import { expect, it } from "vitest";

import { AGENT_INDEX, DOCUMENTATION } from "../src/customer-entry.js";
import worker from "../src/worker-main.js";

const publicDir = new URL("../public/", import.meta.url);
const FREE_ARTICLE = "/blog/free-vercel-supabase-alternatives-2026";
const ALL_IN_ONE_ARTICLE = "/blog/all-in-one-vercel-supabase-alternatives";

class PagesFixture {
  async fetch(request: Request) {
    const path = new URL(request.url).pathname;
    const file = new URL(`.${path}`, publicDir);
    if (!path.startsWith("/pages/") || !existsSync(file))
      return new Response(null, { status: 404 });
    return new Response(new Uint8Array(await readFile(file)));
  }
}

async function websitePage(path = "/"): Promise<string> {
  return (
    await worker.fetch(new Request(`https://ohmyho.st${path}`), {
      ASSETS: new PagesFixture(),
    })
  ).text();
}

it("shows one Free-plan banner above the shared navigation and links to the homepage card", async () => {
  for (const path of ["/", "/blog", "/pricing", "/brand"]) {
    const html = await websitePage(path);
    const body = html.slice(html.indexOf("<body"));
    const banners = [
      ...body.matchAll(
        /<a class="freebar" href="\/#free-plan"[^>]*>([\s\S]*?)<\/a>/gu,
      ),
    ];
    expect(banners, path).toHaveLength(1);
    expect(banners[0]?.[1]).toContain("Always Free");
    expect(banners[0]?.[1]).toContain("no credit card");
    expect(banners[0]?.index).toBeLessThan(body.indexOf('id="top"'));
  }
  for (const path of ["/index.md", "/brand.md"])
    expect(await websitePage(path), path).not.toContain("](/#free-plan)");
  const body = await websitePage();
  // It points at the Free plan card itself, not only at the pricing section.
  expect(body).toMatch(/<div class="plan" id="free-plan">/u);
  expect(body.indexOf('id="free-plan"')).toBeGreaterThan(
    body.indexOf('<section id="price">'),
  );
});

it("states that the Free allowance renews every month wherever the homepage describes it", async () => {
  const home = await websitePage();
  expect(home).toContain("200 <u>credits every month</u>");
  expect(home).toContain("200 credits every month, hosting and a database");
  expect(home).not.toContain("Free to try.");
  expect(home).toContain("Yes: 200 credits every month, no card.");
  // A customer-owned domain also works on Free with the Powered by flag; the FAQ and the card agree.
  expect(home).toMatch(/Your own domain <em>with the Powered by flag<\/em>/u);
  expect(home).not.toContain("or your own domain on the $10 plan");
  const offers = [
    ...home.matchAll(/"@type":"Offer","name":"Free"[^}]*\}/gu),
  ].map((match) => match[0]);
  expect(offers).toHaveLength(1);
  expect(offers[0]).toContain("200 credits every UTC month");
  // The Free card links to the free-plan comparison and its quiet-app example.
  expect(home).toContain(`href="${FREE_ARTICLE}"`);
  expect(home).toContain(`href="${ALL_IN_ONE_ARTICLE}"`);
});

it("makes the free start visible in the homepage search description", async () => {
  const home = await websitePage();
  const description =
    home.match(/<meta name="description" content="([^"]*)"/u)?.[1] ?? "";
  expect(description).toContain("Start free");
  expect(description.length).toBeLessThanOrEqual(160);
});

it("says every month on the pricing page and links both comparisons from the pages people compare on", () => {
  expect(DOCUMENTATION["/pricing"]).toMatch(
    /^Free gives 200 credits every month, with no card\./mu,
  );
  for (const path of ["/pricing", "/vs/supabase", "/vs/vercel"]) {
    expect(DOCUMENTATION[path], path).toContain(`](${FREE_ARTICLE})`);
    expect(DOCUMENTATION[path], path).toContain(`](${ALL_IN_ONE_ARTICLE})`);
  }
});

it("tells agents what the product is and where the two comparisons are", () => {
  const summary = AGENT_INDEX.split("\n## ")[0] ?? "";
  expect(summary).toMatch(/Free: 200 credits every month, no card/u);
  expect(summary).toMatch(/Vercel, Supabase and Resend/u);
  const comparisons = AGENT_INDEX.split("## Pricing and comparisons")[1] ?? "";
  expect(comparisons).toContain(`https://ohmyho.st${FREE_ARTICLE}.md`);
  expect(comparisons).toContain(`https://ohmyho.st${ALL_IN_ONE_ARTICLE}.md`);
});

it("compares the integrated platforms by capability and dated free-plan limits instead of founder scores", () => {
  const article = DOCUMENTATION[ALL_IN_ONE_ARTICLE] ?? "";
  for (const name of [
    "Appwrite",
    "Netlify",
    "InsForge",
    "Firebase",
    "Nhost",
    "ohmyhost",
  ])
    expect(article, name).toContain(name);
  expect(article).not.toMatch(
    /\d(?:\.\d)?\s*\/\s*10|our pick|our winner|top pick|rating out of|scorecard|Best Vercel/iu,
  );
  for (const label of ["Included", "Integration", "Paid only", "Not provided"])
    expect(article, label).toContain(label);
  // Every competitor figure carries its dated source line.
  for (const vendor of ["Appwrite", "Netlify", "InsForge"])
    expect(article).toMatch(
      new RegExp(`checked on 2026-10-22 — \\[${vendor} pricing\\]`, "u"),
    );
  // The close competitors' own catches are named, not only ours.
  expect(article).toMatch(/paused after 1 week of inactivity/u);
  expect(article).toMatch(/deleted/u);
  expect(article).toMatch(/Vercel/u);
});
