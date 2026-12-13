import { expect, it } from "vitest";

import { auditEditorialQuality } from "../src/content/editorial-quality.js";

it("accepts clean developer prose and ignores code blocks, tables, and figures", () => {
  const clean = [
    "# Deploy with clean prose",
    "",
    "This guide explains how to prepare `package.json`, configure secrets, and test `/settings` on Dev.",
    "",
    "```sh",
    "ohmyhost init --dry-run",
    "# project_create source_link deployment_plan deployment_create",
    "```",
    "",
    "| Tool | Purpose |",
    "| --- | --- |",
    "| `project_create` | Create a project |",
    "| `source_link` | Link a repository |",
    "| `deployment_plan` | Plan a build |",
    "| `deployment_create` | Start a build |",
    "",
    '<figure class="fig" aria-label="Flow"><figcaption>Calls project_create, source_link, deployment_plan, deployment_create.</figcaption></figure>',
    "",
    "See www and CSS notes at [MCP tools](/mcp-tools.json).",
  ].join("\n");

  expect(auditEditorialQuality("/blog/clean", clean)).toEqual([]);
});

it("flags injected typos, spacing glitches, raw rates, MCP tool dumps, and LLM clichés", () => {
  const dirty = [
    "# A broken post",
    "",
    "This is X minus the one thing that made it work , and  it has a Firssttt missiing token.",
    "",
    "Requests cost 98.571429 credits and {{ rate wfp.requests }}.",
    "",
    "Nothing recharges automatically on Paid. Later we repeat it: nothing recharges automatically.",
    "",
    "The agent calls `project_create`, `source_link`, `deployment_plan`, and `deployment_create` every time.",
  ].join("\n");

  const rules = auditEditorialQuality("/blog/dirty", dirty).map(
    (issue) => issue.rule,
  );
  expect(rules).toContain("space-before-punctuation");
  expect(rules).toContain("double-space");
  expect(rules).toContain("triple-letter-typo");
  expect(rules).toContain("unrounded-credit-rate");
  expect(rules).toContain("raw-rate-token");
  expect(rules).toContain("mcp-tool-dump");
  expect(rules).toContain("contrastive-hook");
  expect(rules).toContain("repeated-guardrail");
});
