import { expect, it } from "vitest";
import worker from "../src/worker-main.js";

it("gives creators a shareable demo brief with prompts and agent-readable guides", async () => {
  const url = "https://ohmyho.st/influencer";
  const page = await worker.fetch(new Request(url));
  expect(page.status).toBe(200);
  expect(page.headers.get("x-robots-tag")).toContain("noindex");
  const html = await page.text();
  expect(html).toContain('href="/influencer.md"');
  expect(html).toContain("data-copy-code");
  const mirror = await worker.fetch(new Request(`${url}.md`));
  expect(mirror.status).toBe(200);
  const markdown = await mirror.text();
  expect(markdown).toContain("/from/lovable");
  for (const guide of ["sources", "previews", "backups", "container-jobs"]) {
    expect(markdown).toContain(`https://docs.ohmyho.st/${guide}`);
  }
});
