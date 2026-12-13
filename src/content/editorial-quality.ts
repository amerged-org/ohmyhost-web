import mcpTools from "../generated-mcp-tools.json" with { type: "json" };

const MCP_TOOL_NAMES = new Set(
  mcpTools.tools.map((tool: { name: string }) => tool.name),
);

export interface EditorialIssue {
  readonly path: string;
  readonly rule: string;
  readonly detail: string;
}

const CLICHE_PATTERNS: ReadonlyArray<readonly [string, RegExp]> = [
  ["contrastive-hook", /\bminus the one thing\b/iu],
  ["llm-filler", /\bnone of them come as a surprise\b/iu],
  [
    "prompt-guardrail-leak",
    /\bkeep the current source code of an existing project until you explicitly request\b/iu,
  ],
  ["llm-vocabulary", /\b(?:delve|tapestry)\b/iu],
  ["llm-vocabulary", /\btestament to\b/iu],
  ["llm-list-framing", /\bThree things stop working\b/u],
  ["llm-list-framing", /\bTwo smaller ones\b/u],
];

const TRIPLE_LETTER_ALLOWLIST = new Set(["www", "css", "ssh", "iii", "ttl"]);
const MAX_MCP_TOOLS_IN_PROSE = 3;
const REPEATED_GUARDRAIL_PHRASES: ReadonlyArray<readonly [string, RegExp]> = [
  ["nothing recharges automatically", /\bnothing recharges automatically\b/giu],
  [
    "your auth provider will never be replaced",
    /\byour auth provider will never be replaced\b/giu,
  ],
  ["containers are not available", /\bcontainers are not available\b/giu],
  ["never appears in the chat", /\bnever appears in the chat\b/giu],
];

/**
 * Checks indexable editorial prose for surface noise (injected typos, double spaces,
 * spacing before punctuation), raw 6-decimal credit rates, narrative MCP tool-schema
 * dumping, and formulaic LLM phrasing.
 */
export function auditEditorialQuality(
  path: string,
  markdown: string,
): EditorialIssue[] {
  const issues: EditorialIssue[] = [];
  const withoutBlocks = markdown
    .replaceAll(/```[\s\S]*?```/gu, "\nCODEBLOCK\n")
    .replaceAll(
      /<figure[\s\S]*?<\/figure>|<div class="vs">[\s\S]*?<\/div><\/div><\/div>/gu,
      "\nFIGURE\n",
    )
    .replaceAll(/^\|.*\|$/gmu, "TABLE")
    .replaceAll(/\]\([^)]+\)/gu, "](URL)")
    .replaceAll(/https?:\/\/\S+/gu, "URL");

  const prose = withoutBlocks
    .replaceAll(/`[^`\n]+`/gu, "CODE")
    .replaceAll(/\{\{[^}]+\}\}/gu, "TOKEN");

  for (const match of prose.matchAll(/[a-zA-Z0-9)] +[,.;:!?]/gu)) {
    issues.push({
      path,
      rule: "space-before-punctuation",
      detail: JSON.stringify(match[0]),
    });
  }

  for (const match of prose.matchAll(/[a-zA-Z0-9.,)]  +[a-zA-Z0-9(]/gu)) {
    issues.push({
      path,
      rule: "double-space",
      detail: JSON.stringify(match[0]),
    });
  }

  for (const match of prose.matchAll(/\b[a-z]*([a-z])\1\1[a-z]*\b/giu)) {
    const word = match[0];
    if (TRIPLE_LETTER_ALLOWLIST.has(word.toLowerCase())) continue;
    issues.push({
      path,
      rule: "triple-letter-typo",
      detail: word,
    });
  }

  for (const match of withoutBlocks.matchAll(/\b\d+\.\d{4,}\s+credits\b/giu)) {
    issues.push({
      path,
      rule: "unrounded-credit-rate",
      detail: match[0],
    });
  }

  for (const match of withoutBlocks.matchAll(/\{\{\s*rate\s+[^}]+\}\}/gu)) {
    issues.push({
      path,
      rule: "raw-rate-token",
      detail: `${match[0]} (use {{ shortRate ... }} in editorial prose)`,
    });
  }

  const toolMentions = [
    ...withoutBlocks.matchAll(/\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/gu),
  ]
    .map((match) => match[0])
    .filter((name) => MCP_TOOL_NAMES.has(name));

  if (toolMentions.length > MAX_MCP_TOOLS_IN_PROSE) {
    issues.push({
      path,
      rule: "mcp-tool-dump",
      detail: `${toolMentions.length} MCP tool names in prose (${toolMentions.slice(0, 5).join(", ")})`,
    });
  }

  for (const [rule, pattern] of CLICHE_PATTERNS) {
    const match = prose.match(pattern);
    if (match) {
      issues.push({
        path,
        rule,
        detail: JSON.stringify(match[0]),
      });
    }
  }

  for (const [label, pattern] of REPEATED_GUARDRAIL_PHRASES) {
    const count = [...prose.matchAll(pattern)].length;
    if (count >= 2) {
      issues.push({
        path,
        rule: "repeated-guardrail",
        detail: `${JSON.stringify(label)} repeated ${count} times (state platform limits once)`,
      });
    }
  }

  return issues;
}
