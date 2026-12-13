import { expect, it } from "vitest";

import {
  buildEditorialReviewMessages,
  EDITORIAL_RUBRIC_DIMENSIONS,
  formatReviewReport,
  parseEditorialReviewResponse,
  resolveReviewProvider,
} from "../src/content/editorial-review.js";

it("resolves provider precedence without exposing secrets", () => {
  expect(() => resolveReviewProvider({})).toThrow(/Missing editorial review/);

  expect(
    resolveReviewProvider({
      OHMYHOST_EDITORIAL_API_KEY: "custom-secret",
      OHMYHOST_EDITORIAL_BASE_URL:
        "https://example.invalid/v1/chat/completions",
      OHMYHOST_EDITORIAL_MODEL: "custom/model",
      OPENROUTER_API_DEV: "ignored",
    }),
  ).toEqual({
    name: "custom",
    url: "https://example.invalid/v1/chat/completions",
    apiKey: "custom-secret",
    model: "custom/model",
  });

  expect(
    resolveReviewProvider({
      OHMYHOST_EDITORIAL_API_KEY: "custom-default",
    }),
  ).toMatchObject({
    name: "custom",
    url: "https://openrouter.ai/api/v1/chat/completions",
    model: "openai/gpt-4.1-mini",
  });

  expect(
    resolveReviewProvider(
      { OPENROUTER_API_DEV: "or-dev", OPENAI_API_KEY: "oa-key" },
      { model: "google/gemini-2.5-flash" },
    ),
  ).toEqual({
    name: "openrouter",
    url: "https://openrouter.ai/api/v1/chat/completions",
    apiKey: "or-dev",
    model: "google/gemini-2.5-flash",
  });

  expect(resolveReviewProvider({ OPENAI_API_KEY: "oa-key" })).toEqual({
    name: "openai",
    url: "https://api.openai.com/v1/chat/completions",
    apiKey: "oa-key",
    model: "gpt-4.1-mini",
  });
});

it("builds rubric messages and parses fenced or plain JSON responses", () => {
  const messages = buildEditorialReviewMessages(
    "/from/bolt",
    "# Title\n\nProse.",
  );
  expect(messages).toHaveLength(2);
  expect(messages[0]?.role).toBe("system");
  expect(messages[0]?.content).toContain("natural_voice_and_rhythm");
  expect(messages[0]?.content).toContain("magic-byte");
  expect(messages[0]?.content).toContain(
    "parallel 3-4 sentence example chains",
  );
  expect(messages[1]?.content).toContain("/from/bolt");

  const fenced = [
    "```json",
    JSON.stringify({
      verdict: "pass",
      scores: Object.fromEntries(
        EDITORIAL_RUBRIC_DIMENSIONS.map((dimension) => [dimension, 9]),
      ),
      summary: "Reads like clean developer documentation.",
      findings: [],
    }),
    "```",
  ].join("\n");

  const passed = parseEditorialReviewResponse(fenced, 8);
  expect(passed.passed).toBe(true);
  expect(passed.scores.natural_voice_and_rhythm).toBe(9);

  const failedByScore = parseEditorialReviewResponse(
    JSON.stringify({
      verdict: "pass",
      scores: {
        natural_voice_and_rhythm: 9,
        schema_and_tool_restraint: 7,
        boundary_conciseness: 9,
        developer_utility: 9,
        ai_slop_absence: 9,
      },
      summary: "One paragraph dumps internal tool names.",
      findings: [
        {
          section: "Deploy",
          quote: "Call project_create then source_link.",
          issue: "Internal MCP tool names in prose.",
          suggestion: "Describe creating the project and linking the repo.",
        },
      ],
    }),
    8,
  );
  expect(failedByScore.passed).toBe(false);

  const report = formatReviewReport(
    "/from/bolt",
    {
      ...failedByScore,
      classifier: { provider: "sapling", aiProbability: 0.123 },
    },
    8,
  );
  expect(report).toContain("/from/bolt: REVISE");
  expect(report).toContain("advisory classifier (sapling): 12.3%");
  expect(report).toContain("Finding [Deploy]");
  expect(report).toContain("Fix: Describe creating the project");

  expect(formatReviewReport("/from/bolt", passed, 8)).toContain(
    "/from/bolt: PASS",
  );
});

it("rejects malformed review JSON, invalid verdicts, or out-of-range scores", () => {
  expect(() => parseEditorialReviewResponse("not-json")).toThrow(
    /Invalid JSON/,
  );
  expect(() => parseEditorialReviewResponse("null")).toThrow(/JSON object/);
  expect(() =>
    parseEditorialReviewResponse(JSON.stringify({ verdict: "maybe" })),
  ).toThrow(/Invalid editorial review verdict/);
  expect(() =>
    parseEditorialReviewResponse(JSON.stringify({ verdict: "pass" })),
  ).toThrow(/missing scores/);
  expect(() =>
    parseEditorialReviewResponse(
      JSON.stringify({
        verdict: "pass",
        scores: { natural_voice_and_rhythm: 11 },
      }),
    ),
  ).toThrow(/Invalid score for natural_voice_and_rhythm/);
});
