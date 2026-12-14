import { readFile } from "node:fs/promises";
import { expect, it } from "vitest";

import worker from "../src/worker-main.js";

const get = (path: string) =>
  worker.fetch(new Request(`https://ohmyho.st${path}`));

it("serves the closed catering project's notice without listing it for discovery", async () => {
  const page = await get("/von-thomas");
  expect(page.status).toBe(200);
  expect(page.headers.get("x-robots-tag")).toContain("noindex");
  const html = await page.text();
  expect(html).toContain('<html lang="de"');
  expect(html).toContain("Neue Bestellungen sind nicht mehr möglich.");
  expect(html).toContain('details lang="en"');
  expect(html).toContain("New orders can no longer be placed.");
  const main =
    html.split('<div class="document-body">')[1]?.split("</main>")[0] ?? "";
  expect(
    main
      .replace(/<[^>]+>/gu, " ")
      .trim()
      .split(/\s+/u).length,
  ).toBeLessThanOrEqual(600);
  expect(main).toContain('src="/images/daniel-thomas-feuerplatte.webp"');
  const photo = await readFile(
    new URL("../public/images/daniel-thomas-feuerplatte.webp", import.meta.url),
  );
  expect(photo.toString("ascii", 8, 12)).toBe("WEBP");
  for (const path of ["/sitemap.xml", "/llms.txt", "/blog"]) {
    const index = await get(path);
    expect(index.status).toBe(200);
    expect(await index.text()).not.toContain("/von-thomas");
  }
});

it("limits the sebmer.com form embed to the notice's HTML", async () => {
  const page = await get("/von-thomas");
  const html = await page.text();
  expect(html).toContain('src="https://tally.so/embed/3jeJVa?');
  expect(html).toContain('href="https://tally.so/r/3jeJVa"');
  expect(page.headers.get("content-security-policy")).toContain(
    "frame-src https://tally.so",
  );
  for (const path of ["/contact", "/von-thomas.md"]) {
    const other = await get(path);
    expect(other.headers.get("content-security-policy")).not.toContain(
      "tally.so",
    );
  }
});
