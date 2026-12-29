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
  expect(mirror.headers.get("x-robots-tag")).toContain("noindex");
  const markdown = await mirror.text();
  expect(html).toContain("<h2>Examples to show</h2>");
  const examples = markdown
    .split("## Examples to show")[1]
    ?.split("## Prompts for your agent")[0]
    ?.match(/^- .+$/gmu);
  expect(examples).toHaveLength(26);
  expect(examples?.slice(0, 2).join(" ")).toContain("/vs/vercel");
  expect(examples?.slice(0, 2).join(" ")).toContain("/vs/supabase");
  expect(markdown).toContain("/from/lovable");
  for (const guide of ["sources", "previews", "backups", "container-jobs"]) {
    expect(markdown).toContain(`https://docs.ohmyho.st/${guide}`);
  }
});
