import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  privateArticleKey,
  privatePdfKey,
  privateStudyPath,
  PrivateStudyFixture,
} from "./private-study-fixture.js";
import worker from "../src/worker-main.js";

const origin = "https://ohmyho.st";
const post = privateStudyPath;
const archive = "/blog/vibe-coding-study-2027";
const cover = "/og/blog-vibe-coding-2027-evidence-and-outlook.png";
const pdf = "/research/vibe-coding-study-2027.pdf";
const releasePdfSha =
  "16261b3c8c315ad8bba29994a273932b949a8d85d414d5e8c0612c4c750c925a";
const medium = "https://medium.com/p/383e2acdd3b4";
const launch = Date.parse("2026-12-23T17:00:00Z");
const commentary = launch + 15 * 60 * 1000;

const pdfKey = privatePdfKey;
const legacyCover = "/og/blog-vibe-coding-study-2027.png";

// Only the time-gated cover is a static asset. A PDF must come from the private binding.
const assets = {
  async fetch(request: Request) {
    if (new URL(request.url).pathname !== cover)
      return new Response(null, { status: 404 });
    const file = await readFile(new URL(`../public${cover}`, import.meta.url));
    return new Response(
      request.method === "HEAD" ? null : new Uint8Array(file),
      { headers: { "content-length": String(file.length) } },
    );
  },
};

function fetchPage(
  path: string,
  init?: RequestInit,
  storage = new PrivateStudyFixture(),
) {
  return worker.fetch(new Request(origin + path, init), {
    ASSETS: assets,
    RESEARCH_FILES: storage,
  });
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
      const storage = new PrivateStudyFixture();
      for (const method of ["GET", "HEAD"]) {
        for (const [path, accept, type] of [
          [post, "text/html", "text/html"],
          [post, "text/markdown", "text/markdown"],
          [post + ".md", "text/markdown", "text/markdown"],
          [cover, "image/png", "image/png"],
        ] as const) {
          const response = await fetchPage(
            path,
            {
              method,
              headers: { accept },
            },
            storage,
          );
          expect(response.status, `${offset} ${method} ${path} ${accept}`).toBe(
            expected,
          );
          if (expected === 404)
            expect(response.headers.get("cache-control")).toContain("no-store");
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
            expect(text).toContain(
              "This synthetic sentence exercises delivery from the private store.",
            );
            if (type === "text/html")
              expect(text).toContain(
                `<link rel="canonical" href="${origin}${post}">`,
              );
            else expect(text).toMatch(/^# /);
          }
        }
      }
      if (expected === 404) expect(storage.calls).toEqual([]);
      else {
        expect(storage.calls).toContainEqual([privateArticleKey, "text"]);
        expect(
          storage.calls.every(
            ([key, type]) => key === privateArticleKey && type === "text",
          ),
        ).toBe(true);
      }
    }
  });

  it("changes the blog, its structured data and the sitemap without a second deployment", async () => {
    vi.setSystemTime(launch - 1);
    const listing = await fetchPage("/blog");
    const previous = listing.headers.get("etag");
    const before = await listing.text();
    expect(before).not.toContain(archive);
    expect(before).not.toContain(post);
    mustExpireBy(listing, 0);
    for (const path of ["/blog.md", "/sitemap.xml", "/llms.txt"]) {
      const response = await fetchPage(path);
      expect(response.status, path).toBe(200);
      const body = await response.text();
      for (const hidden of [archive, post, pdf])
        expect(body, path).not.toContain(hidden);
      if (path === "/blog.md" || path === "/sitemap.xml")
        mustExpireBy(response, 0);
    }

    vi.setSystemTime(launch);
    const after = await fetchPage("/blog", {
      headers: previous ? { "if-none-match": previous } : {},
    });
    expect(after.status).toBe(200);
    const html = await after.text();
    expect(html.split(`href="${post}"`).length - 1).toBe(1);
    expect(html).not.toContain(archive);
    const schema = html.match(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/,
    )?.[1];
    expect(schema).toBeTruthy();
    const graph = JSON.parse(schema ?? "")["@graph"] as Array<{
      "@type": string;
      blogPost?: Array<{ url: string }>;
    }>;
    const urls = graph
      .find((entry) => entry["@type"] === "Blog")
      ?.blogPost?.map((entry) => entry.url);
    expect(urls?.filter((url) => url === origin + post)).toHaveLength(1);
    expect(urls).not.toContain(origin + archive);
    const markdown = await (await fetchPage("/blog.md")).text();
    expect(markdown.split(post).length - 1).toBe(1);
    expect(markdown).not.toContain(archive);
    const sitemap = await (await fetchPage("/sitemap.xml")).text();
    expect(sitemap.split(`<loc>${origin}${post}</loc>`).length - 1).toBe(1);
    expect(sitemap).not.toContain(archive);
  });

  it("hides the legacy routes before launch and redirects each representation at launch", async () => {
    for (const method of ["GET", "HEAD"]) {
      for (const [path, accept, target] of [
        [archive, "text/html", post],
        [archive, "text/markdown", post + ".md"],
        [archive + ".md", "text/html", post + ".md"],
        [legacyCover, "image/png", cover],
      ] as const) {
        const init = { method, headers: { accept } };
        vi.setSystemTime(launch - 1);
        const hidden = await fetchPage(path, init);
        expect(hidden.status, path).toBe(404);
        expect(hidden.headers.get("cache-control")).toContain("no-store");
        expect(hidden.headers.has("location")).toBe(false);
        vi.setSystemTime(launch);
        const moved = await fetchPage(path, init);
        expect([301, 308]).toContain(moved.status);
        expect(new URL(moved.headers.get("location") ?? "", origin).href).toBe(
          origin + target,
        );
        if (path === archive)
          expect(moved.headers.get("vary")).toMatch(/accept/i);
        expect((await fetchPage(target, init)).status).toBe(200);
      }
    }
  });

  it("begins serving the private PDF at the release instant for GET and HEAD", async () => {
    const fixture = new TextEncoder().encode(
      "%PDF-1.7\nPrivate test fixture\n%%EOF",
    );
    const storage = new PrivateStudyFixture(null, fixture);
    const env = { ASSETS: assets, RESEARCH_FILES: storage };
    vi.setSystemTime(launch - 1);
    for (const method of ["GET", "HEAD"]) {
      const hidden = await worker.fetch(
        new Request(origin + pdf, { method }),
        env,
      );
      expect(hidden.status).toBe(404);
      expect(hidden.headers.get("cache-control")).toContain("no-store");
    }
    expect(storage.calls).toEqual([]);
    vi.setSystemTime(launch);
    for (const method of ["GET", "HEAD"]) {
      const response = await worker.fetch(
        new Request(origin + pdf, { method }),
        env,
      );
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("application/pdf");
      expect(response.headers.get("content-disposition")).toBe(
        `attachment; filename="${pdfKey}"`,
      );
      expect(response.headers.get("content-length")).toBe(
        String(fixture.byteLength),
      );
      expect(new Uint8Array(await response.arrayBuffer())).toEqual(
        method === "GET" ? fixture : new Uint8Array(),
      );
    }
    expect((await fetchPage(pdf)).status).toBe(503);
  });

  // Release operators can run the exact same HTTP path with the signed-off private bytes.
  const releaseFile = process.env["STUDY_RELEASE_PDF"];
  it.skipIf(!releaseFile)(
    "serves the verified release SHA-256 from the private binding",
    async () => {
      vi.setSystemTime(launch);
      if (!releaseFile)
        throw new Error("STUDY_RELEASE_PDF must name the private release file");
      const bytes = await readFile(releaseFile);
      const file = await worker.fetch(new Request(origin + pdf), {
        ASSETS: assets,
        RESEARCH_FILES: new PrivateStudyFixture(null, bytes),
      });
      expect(file.status).toBe(200);
      expect(
        createHash("sha256")
          .update(Buffer.from(await file.arrayBuffer()))
          .digest("hex"),
      ).toBe(releasePdfSha);
    },
  );

  it("fails closed after launch when the private article or binding is missing", async () => {
    vi.setSystemTime(launch);
    const unavailableStore = new PrivateStudyFixture();
    vi.spyOn(unavailableStore, "get").mockRejectedValue(
      new Error("fixture unavailable"),
    );
    for (const env of [
      { ASSETS: assets },
      { ASSETS: assets, RESEARCH_FILES: new PrivateStudyFixture(null) },
      { ASSETS: assets, RESEARCH_FILES: new PrivateStudyFixture("  ") },
      { ASSETS: assets, RESEARCH_FILES: unavailableStore },
    ]) {
      for (const [path, accept] of [
        [post, "text/html"],
        [post, "text/markdown"],
        [post + ".md", "text/html"],
      ] as const) {
        for (const method of ["GET", "HEAD"]) {
          const unavailable = await worker.fetch(
            new Request(origin + path, { method, headers: { accept } }),
            env,
          );
          expect(unavailable.status, path).toBe(503);
          expect(unavailable.headers.get("cache-control")).toContain(
            "no-store",
          );
          expect(await unavailable.text()).not.toContain(
            "A private publication fixture",
          );
        }
      }
    }
  });

  const releaseMarkdownFile = process.env["STUDY_RELEASE_MARKDOWN"];
  it.skipIf(!releaseMarkdownFile)(
    "renders the signed-off private article and its exact copy at both releases",
    async () => {
      if (!releaseMarkdownFile)
        throw new Error("Missing private release Markdown fixture");
      const raw = await readFile(releaseMarkdownFile, "utf8");
      const hash = (value: string) =>
        createHash("sha256").update(value).digest("hex");
      expect(hash(raw)).toBe(
        "ded211d23bf6945ca93837254a6509c4790d9511046d9634b83759fbdebc6073",
      );
      const store = new PrivateStudyFixture(raw);
      for (const [instant, digest, wordCount] of [
        [
          launch,
          "92e689aa0b437699e0583df836a70d3b72e9bc02d419e5011fde384a95c9f0ba",
          1379,
        ],
        [
          commentary,
          "2463e4712dae7e2836bdce659a3f79c5df218994db69bc751dffaf002267335c",
          1394,
        ],
      ] as const) {
        vi.setSystemTime(instant);
        const markdown = await (
          await fetchPage(post + ".md", undefined, store)
        ).text();
        expect(hash(markdown)).toBe(digest);
        expect(markdown.trim().split(/\s+/u)).toHaveLength(wordCount);
        const html = await (await fetchPage(post, undefined, store)).text();
        const embedded = html.match(
          /<script type="application\/json" data-article-markdown>([\s\S]*?)<\/script>/u,
        );
        expect(JSON.parse(embedded?.[1] ?? "null")).toBe(markdown);
        expect(html).toContain(`<h1>${markdown.split("\n")[0]?.slice(2)}</h1>`);
      }
    },
  );

  it("exposes the Medium link at 17:15 UTC independently of the website launch", async () => {
    for (const instant of [launch, commentary - 1, commentary]) {
      vi.setSystemTime(instant);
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
