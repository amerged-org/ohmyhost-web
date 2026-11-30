import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import worker from "../src/worker-main.js";

const origin = "https://ohmyho.st";
const post = "/blog/vibe-coding-2027-evidence-and-outlook";
const archive = "/blog/vibe-coding-study-2027";
const cover = "/og/blog-vibe-coding-2027-evidence-and-outlook.png";
const pdf = "/research/vibe-coding-study-2027.pdf";
const releasePdfSha =
  "16261b3c8c315ad8bba29994a273932b949a8d85d414d5e8c0612c4c750c925a";
const medium = "https://medium.com/p/383e2acdd3b4";
const launch = Date.parse("2026-12-23T17:00:00Z");
const commentary = launch + 15 * 60 * 1000;

// Use the checked-in artifacts; a permissive asset stub would hide a missing cover or PDF.
const assets = {
  async fetch(request: Request) {
    const path = new URL(request.url).pathname;
    if (path !== cover && path !== pdf)
      return new Response(null, { status: 404 });
    const file = await readFile(new URL(`../public${path}`, import.meta.url));
    return new Response(
      request.method === "HEAD" ? null : new Uint8Array(file),
      {
        headers: { "content-length": String(file.length) },
      },
    );
  },
};

function fetchPage(path: string, init?: RequestInit) {
  return worker.fetch(new Request(origin + path, init), { ASSETS: assets });
}

function mustExpireBy(response: Response, seconds: number) {
  const control = response.headers.get("cache-control") ?? "";
  if (/\b(?:no-store|no-cache)\b/i.test(control)) return;
  // Browsers use max-age, while shared caches may prefer s-maxage.
  const ages = [...control.matchAll(/(?:^|,\s*)(?:s-maxage|max-age)=(\d+)/gi)];
  expect(ages.length, control).toBeGreaterThan(0);
  for (const age of ages)
    expect(Number(age[1]), control).toBeLessThanOrEqual(seconds);
  expect(control).not.toMatch(/stale-while-revalidate|stale-if-error/i);
}

describe("December research publication (UTC)", () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ["Date"] }));
  afterEach(() => vi.useRealTimers());

  it("opens HTML, negotiated Markdown, the Markdown mirror and the OG image at the same instant", async () => {
    for (const [offset, expected] of [
      [-1, 404],
      [0, 200],
    ] as const) {
      vi.setSystemTime(launch + offset);
      for (const method of ["GET", "HEAD"]) {
        for (const [path, accept, type] of [
          [post, "text/html", "text/html"],
          [post, "text/markdown", "text/markdown"],
          [post + ".md", "text/markdown", "text/markdown"],
          [cover, "image/png", "image/png"],
        ] as const) {
          const response = await fetchPage(path, {
            method,
            headers: { accept },
          });
          expect(response.status, `${offset} ${method} ${path} ${accept}`).toBe(
            expected,
          );
          if (expected === 404) mustExpireBy(response, 0);
          else expect(response.headers.get("content-type")).toContain(type);
          if (method === "HEAD") expect(await response.text()).toBe("");
          else if (expected === 200 && path === cover) {
            const image = Buffer.from(await response.arrayBuffer());
            expect(image.subarray(0, 8).toString("hex")).toBe(
              "89504e470d0a1a0a",
            );
          } else if (expected === 200) {
            const text = await response.text();
            expect(text).toContain(pdf);
            if (type === "text/html")
              expect(text).toContain(
                `<link rel="canonical" href="${origin}${post}">`,
              );
            else expect(text).toMatch(/^# /);
          }
        }
      }
    }
  });

  it("changes the blog, its structured data and the sitemap without a second deployment", async () => {
    vi.setSystemTime(launch - 1);
    const listing = await fetchPage("/blog");
    const previous = listing.headers.get("etag");
    const before = await listing.text();
    expect(before).toContain(archive);
    expect(before).not.toContain(post);
    mustExpireBy(listing, 0);
    for (const path of [
      "/blog.md",
      "/sitemap.xml",
      "/llms.txt",
      archive,
      archive + ".md",
    ]) {
      const response = await fetchPage(path);
      expect(response.status, path).toBe(200);
      expect(await response.text(), path).not.toContain(post);
      if (path === "/blog.md" || path === "/sitemap.xml")
        mustExpireBy(response, 0);
    }

    vi.setSystemTime(launch);
    const after = await fetchPage("/blog", {
      headers: previous ? { "if-none-match": previous } : {},
    });
    expect(after.status).toBe(200);
    const html = await after.text();
    expect(html).toContain(`href="${post}"`);
    const schema = html.match(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
    )?.[1];
    expect(schema).toBeTruthy();
    expect(JSON.stringify(JSON.parse(schema ?? "null"))).toContain(
      origin + post,
    );
    expect(await (await fetchPage("/blog.md")).text()).toContain(post);
    const sitemap = await (await fetchPage("/sitemap.xml")).text();
    expect(sitemap).toContain(`<loc>${origin}${post}</loc>`);
    expect(sitemap).toContain(`<loc>${origin}${archive}</loc>`);
  });

  it("exposes the Medium link at 17:15 while keeping the signed-off study PDF accessible throughout", async () => {
    for (const instant of [launch - 1, launch, commentary - 1, commentary]) {
      vi.setSystemTime(instant);
      const file = await fetchPage(pdf);
      expect(file.status).toBe(200);
      expect(file.headers.get("content-type")).toBe("application/pdf");
      const digest = createHash("sha256")
        .update(Buffer.from(await file.arrayBuffer()))
        .digest("hex");
      expect(digest).toBe(releasePdfSha);
      expect(await (await fetchPage(archive + ".md")).text()).toContain(pdf);
      if (instant < launch) continue;
      for (const [path, accept] of [
        [post, "text/html"],
        [post, "text/markdown"],
        [post + ".md", "text/markdown"],
      ] as const) {
        const article = await fetchPage(path, { headers: { accept } });
        const text = await article.text();
        if (instant < commentary) {
          expect(text).not.toContain(medium);
          mustExpireBy(article, Math.floor((commentary - instant) / 1000));
        } else {
          expect(text).toContain(medium);
        }
      }
    }
  });
});
