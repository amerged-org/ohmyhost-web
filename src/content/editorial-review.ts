export const EDITORIAL_RUBRIC_DIMENSIONS = [
  "natural_voice_and_rhythm",
  "schema_and_tool_restraint",
  "boundary_conciseness",
  "developer_utility",
  "ai_slop_absence",
] as const;

export type EditorialDimension = (typeof EDITORIAL_RUBRIC_DIMENSIONS)[number];

export type EditorialReviewScores = Record<EditorialDimension, number>;

export interface EditorialReviewFinding {
  readonly section: string;
  readonly quote: string;
  readonly issue: string;
  readonly suggestion: string;
}

export interface ClassifierAdvisory {
  readonly provider: string;
  readonly aiProbability: number;
}

export interface EditorialReviewResult {
  readonly verdict: "pass" | "revise";
  readonly passed: boolean;
  readonly scores: EditorialReviewScores;
  readonly summary: string;
  readonly findings: readonly EditorialReviewFinding[];
  readonly classifier?: ClassifierAdvisory;
}

export interface ReviewProviderConfig {
  readonly name: string;
  readonly url: string;
  readonly apiKey: string;
  readonly model: string;
}

export interface ChatMessage {
  readonly role: "system" | "user";
  readonly content: string;
}

const DEFAULT_OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const DEFAULT_OPENROUTER_MODEL = "openai/gpt-4.1-mini";
const DEFAULT_OPENAI_MODEL = "gpt-4.1-mini";

export function resolveReviewProvider(
  env: Readonly<Record<string, string | undefined>>,
  options: { readonly model?: string; readonly baseUrl?: string } = {},
): ReviewProviderConfig {
  const customKey = env["OHMYHOST_EDITORIAL_API_KEY"]?.trim();
  if (customKey) {
    return {
      name: "custom",
      url:
        options.baseUrl ??
        env["OHMYHOST_EDITORIAL_BASE_URL"]?.trim() ??
        DEFAULT_OPENROUTER_URL,
      apiKey: customKey,
      model:
        options.model ??
        env["OHMYHOST_EDITORIAL_MODEL"]?.trim() ??
        DEFAULT_OPENROUTER_MODEL,
    };
  }

  const openRouterKey =
    env["OPENROUTER_API_KEY"]?.trim() || env["OPENROUTER_API_DEV"]?.trim();
  if (openRouterKey) {
    return {
      name: "openrouter",
      url: options.baseUrl ?? DEFAULT_OPENROUTER_URL,
      apiKey: openRouterKey,
      model:
        options.model ??
        env["OHMYHOST_EDITORIAL_MODEL"]?.trim() ??
        DEFAULT_OPENROUTER_MODEL,
    };
  }

  const openAiKey = env["OPENAI_API_KEY"]?.trim();
  if (openAiKey) {
    return {
      name: "openai",
      url: options.baseUrl ?? DEFAULT_OPENAI_URL,
      apiKey: openAiKey,
      model:
        options.model ??
        env["OHMYHOST_EDITORIAL_MODEL"]?.trim() ??
        DEFAULT_OPENAI_MODEL,
    };
  }

  throw new Error(
    "Missing editorial review API key. Set OHMYHOST_EDITORIAL_API_KEY, OPENROUTER_API_KEY, OPENROUTER_API_DEV, or OPENAI_API_KEY (or pass --env-file).",
  );
}

export function buildEditorialReviewMessages(
  path: string,
  markdown: string,
): readonly ChatMessage[] {
  const system = [
    "You are a senior developer-documentation editor reviewing a technical guide or blog post for ohmyho.st.",
    "Evaluate whether the draft reads like authentic, authoritative engineering writing rather than unedited LLM output or DeepL translation.",
    "Important domain conventions to ACCEPT (do not penalize):",
    "- Template tokens like {{ shortRate ... }}, {{ credits ... }}, {{ usd ... }}, {{ table ... }}, {{ figure ... }}, {{ tools }}, {{ prompt }}, {{ checked ... }}, {{ sources ... }} are build-time price/catalog/chart tokens.",
    "- Standard technical terms (Vite, Next.js, Postgres, OAuth, Wrangler, CLI commands, SQL, YAML, env vars) are normal developer prose.",
    "- MCP tool names inside fenced code blocks, Markdown tables, or <figure> captions are fine; penalize only dumping internal snake_case tool names into narrative paragraphs.",
    "Score each dimension from 1 (poor) to 10 (publication-ready):",
    "1. natural_voice_and_rhythm: Natural English cadence, varied paragraph/sentence length, no DeepL calques, synthetic typos, or parallel 3-4 sentence example chains ('A customer uploads... A portal needs...').",
    "2. schema_and_tool_restraint: Plain-English workflow steps in prose rather than reciting internal MCP tool schemas, 6-decimal billing precision, raw test-assertion artifacts (such as `%PDF-1.4` magic-byte headers), or unnecessary internal spec trivia (such as reserved internal version-slot counts) that the reader does not need.",
    "3. boundary_conciseness: Platform limits/prerequisites stated once cleanly rather than repeating defensive prompt guardrails across sections.",
    "4. developer_utility: Concrete CLI commands, config/code snippets, and real troubleshooting details rather than abstract filler.",
    "5. ai_slop_absence: Free of contrastive LLM hooks ('X minus the one thing', 'Most X live comfortably... until...'), parallel example chains, symmetrical bold-lead bullet walls, and empty filler.",
    "Return ONLY valid JSON with exact shape:",
    '{"verdict":"pass"|"revise","scores":{"natural_voice_and_rhythm":1-10,"schema_and_tool_restraint":1-10,"boundary_conciseness":1-10,"developer_utility":1-10,"ai_slop_absence":1-10},"summary":"1-2 sentences","findings":[{"section":"heading","quote":"exact short quote","issue":"what reads synthetic/cluttered","suggestion":"concrete rewrite"}]}',
  ].join("\n");

  const user = `Review page ${path}:\n\n${markdown}`;
  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/u);
  return match?.[1] ? match[1].trim() : trimmed;
}

export function parseEditorialReviewResponse(
  rawContent: string,
  minScore = 8,
): EditorialReviewResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripJsonFences(rawContent));
  } catch (error) {
    throw new Error(
      `Invalid JSON from editorial review model: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Editorial review response must be a JSON object");
  }

  const record = parsed as Record<string, unknown>;
  const verdict = record["verdict"];
  if (verdict !== "pass" && verdict !== "revise") {
    throw new Error(`Invalid editorial review verdict: ${String(verdict)}`);
  }

  const rawScores = record["scores"];
  if (!rawScores || typeof rawScores !== "object") {
    throw new Error("Editorial review response is missing scores");
  }

  const scoreRecord = rawScores as Record<string, unknown>;
  const scores = {} as EditorialReviewScores;
  for (const dimension of EDITORIAL_RUBRIC_DIMENSIONS) {
    const value = scoreRecord[dimension];
    if (
      typeof value !== "number" ||
      !Number.isFinite(value) ||
      value < 1 ||
      value > 10
    ) {
      throw new Error(`Invalid score for ${dimension}: ${String(value)}`);
    }
    scores[dimension] = value;
  }

  const summary =
    typeof record["summary"] === "string" ? record["summary"].trim() : "";
  const rawFindings = Array.isArray(record["findings"])
    ? record["findings"]
    : [];
  const findings: EditorialReviewFinding[] = rawFindings
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === "object",
    )
    .map((item) => ({
      section:
        typeof item["section"] === "string" ? item["section"] : "General",
      quote: typeof item["quote"] === "string" ? item["quote"] : "",
      issue: typeof item["issue"] === "string" ? item["issue"] : "",
      suggestion:
        typeof item["suggestion"] === "string" ? item["suggestion"] : "",
    }));

  const meetsThreshold = EDITORIAL_RUBRIC_DIMENSIONS.every(
    (dimension) => scores[dimension] >= minScore,
  );

  return {
    verdict,
    passed: verdict === "pass" && meetsThreshold,
    scores,
    summary,
    findings,
  };
}

export function formatReviewReport(
  path: string,
  result: EditorialReviewResult,
  minScore: number,
): string {
  const lines = [
    `${path}: ${result.passed ? "PASS" : "REVISE"} (verdict=${result.verdict}, minScore=${minScore})`,
    ...EDITORIAL_RUBRIC_DIMENSIONS.map(
      (dimension) => `  - ${dimension}: ${result.scores[dimension]}/10`,
    ),
  ];
  if (result.classifier) {
    lines.push(
      `  - advisory classifier (${result.classifier.provider}): ${(result.classifier.aiProbability * 100).toFixed(1)}% AI-probability`,
    );
  }
  if (result.summary) {
    lines.push(`  Summary: ${result.summary}`);
  }
  for (const finding of result.findings) {
    lines.push(
      `  Finding [${finding.section}]: ${finding.issue}`,
      ...(finding.quote ? [`    Quote: ${finding.quote}`] : []),
      ...(finding.suggestion ? [`    Fix: ${finding.suggestion}`] : []),
    );
  }
  return lines.join("\n");
}
