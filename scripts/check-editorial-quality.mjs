/** Read-only editorial quality gate: node scripts/check-editorial-quality.mjs. */
import { registerHooks } from "node:module";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
/* global URL */

registerHooks({
  resolve(specifier, context, next) {
    if (
      specifier.startsWith(".") &&
      specifier.endsWith(".js") &&
      context.parentURL?.endsWith(".ts")
    )
      return next(`${specifier.slice(0, -3)}.ts`, context);
    return next(specifier, context);
  },
});

const root = fileURLToPath(new URL("../", import.meta.url));
const { auditEditorialQuality } = await import(
  "../src/content/editorial-quality.ts"
);
const { pageFolders, readPage } = await import("../src/content/tree.ts");
const { PRIVATE_ARTICLE_BODIES } = await import("../src/customer-entry.ts");

const INDEXABLE_PREFIXES = [
  "/blog/",
  "/vs/",
  "/for/",
  "/from/",
  "/frameworks/",
];

const issues = [];
for (const { directory, url } of pageFolders(join(root, "content"))) {
  if (!INDEXABLE_PREFIXES.some((prefix) => url.startsWith(prefix))) continue;
  if (PRIVATE_ARTICLE_BODIES.has(url)) continue;
  const page = readPage(directory, url);
  issues.push(...auditEditorialQuality(page.path, page.markdown));
}

if (issues.length > 0) {
  for (const issue of issues) {
    process.stderr.write(`${issue.path} [${issue.rule}]: ${issue.detail}\n`);
  }
  process.stderr.write(`editorial quality failed: ${issues.length} issue(s)\n`);
  process.exitCode = 1;
} else {
  process.stdout.write("editorial quality: 0 issues across indexable pages\n");
}
