#!/usr/bin/env node
/**
 * Local pre-publish LLM editorial judge (plus optional AI-classifier advisory check):
 *   node scripts/review-editorial-llm.mjs --changed
 *   node scripts/review-editorial-llm.mjs --files content/from/bolt/content.md --env-file ../.env.local
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { join, relative, resolve } from "node:path";
import process from "node:process";
/* global URL, fetch */
import { fileURLToPath } from "node:url";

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
const {
  buildEditorialReviewMessages,
  formatReviewReport,
  parseEditorialReviewResponse,
  resolveReviewProvider,
} = await import("../src/content/editorial-review.ts");

function parseArgs(argv) {
  const options = {
    files: [],
    changed: false,
    minScore: 8,
    model: undefined,
    baseUrl: undefined,
    envFile: undefined,
    json: false,
    strictClassifier: false,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--changed") {
      options.changed = true;
    } else if (arg === "--json") {
      options.json = true;
    } else if (arg === "--strict-classifier") {
      options.strictClassifier = true;
    } else if (arg === "--files" && argv[index + 1]) {
      options.files.push(
        ...argv[index + 1]
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      );
      index += 1;
    } else if (arg === "--min-score" && argv[index + 1]) {
      options.minScore = Number(argv[index + 1]);
      index += 1;
    } else if (arg === "--model" && argv[index + 1]) {
      options.model = argv[index + 1];
      index += 1;
    } else if (arg === "--base-url" && argv[index + 1]) {
      options.baseUrl = argv[index + 1];
      index += 1;
    } else if (arg === "--env-file" && argv[index + 1]) {
      options.envFile = argv[index + 1];
      index += 1;
    } else if (arg && !arg.startsWith("--")) {
      options.files.push(arg);
    } else {
      throw new Error(`Unknown or incomplete option: ${arg}`);
    }
  }
  if (
    !Number.isFinite(options.minScore) ||
    options.minScore < 1 ||
    options.minScore > 10
  ) {
    throw new Error("--min-score must be a number between 1 and 10");
  }
  return options;
}

function loadEnvFile(filePath) {
  const resolved = resolve(root, filePath);
  if (!existsSync(resolved)) {
    throw new Error(`Env file not found: ${resolved}`);
  }
  const extra = {};
  for (const rawLine of readFileSync(resolved, "utf8").split(/\r?\n/u)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    extra[key] = value;
  }
  return extra;
}

function changedContentFiles() {
  const diff = execFileSync(
    "git",
    ["diff", "--name-only", "origin/main", "--", "content/"],
    { cwd: root, encoding: "utf8" },
  );
  const untracked = execFileSync(
    "git",
    ["ls-files", "--others", "--exclude-standard", "--", "content/"],
    { cwd: root, encoding: "utf8" },
  );
  return [...new Set([...diff.split("\n"), ...untracked.split("\n")])]
    .map((item) => item.trim())
    .filter((item) => item.endsWith("/content.md"));
}

function routePathFromFile(file) {
  const rel = relative(join(root, "content"), resolve(root, file)).replaceAll(
    "\\",
    "/",
  );
  if (!rel.endsWith("/content.md") || rel.startsWith("..")) {
    throw new Error(`Expected a content/<path>/content.md file, got: ${file}`);
  }
  return `/${rel.slice(0, -"/content.md".length)}`;
}

function plainTextForClassifier(markdown) {
  return markdown
    .replaceAll(/```[\s\S]*?```/gu, " ")
    .replaceAll(/<[^>]+>/gu, " ")
    .replaceAll(/\{\{[^}]+\}\}/gu, " ")
    .replaceAll(/\[([^\]]+)\]\([^)]+\)/gu, "$1")
    .replaceAll(/\s+/gu, " ")
    .trim();
}

async function runOptionalClassifier(env, markdown) {
  const text = plainTextForClassifier(markdown);
  const saplingKey = env["SAPLING_API_KEY"]?.trim();
  if (saplingKey) {
    const response = await fetch("https://api.sapling.ai/api/v1/aidetect", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ key: saplingKey, text }),
    });
    if (response.ok) {
      const data = await response.json();
      if (typeof data.score === "number") {
        return { provider: "sapling", aiProbability: data.score };
      }
    }
  }
  const gptZeroKey = env["GPTZERO_API_KEY"]?.trim();
  if (gptZeroKey) {
    const response = await fetch("https://api.gptzero.me/v2/predict/text", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": gptZeroKey,
      },
      body: JSON.stringify({ document: text }),
    });
    if (response.ok) {
      const data = await response.json();
      const score = data?.documents?.[0]?.completely_generated_prob;
      if (typeof score === "number") {
        return { provider: "gptzero", aiProbability: score };
      }
    }
  }
  return undefined;
}

async function callJudge(provider, path, markdown, minScore) {
  const messages = buildEditorialReviewMessages(path, markdown);
  const response = await fetch(provider.url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${provider.apiKey}`,
    },
    body: JSON.stringify({
      model: provider.model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages,
    }),
  });
  if (!response.ok) {
    throw new Error(
      `Editorial review provider ${provider.name} (${provider.model}) returned HTTP ${response.status}`,
    );
  }
  const payload = await response.json();
  const content = payload?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) {
    throw new Error(
      `Editorial review provider ${provider.name} returned an empty message`,
    );
  }
  return parseEditorialReviewResponse(content, minScore);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const env = options.envFile
    ? { ...loadEnvFile(options.envFile), ...process.env }
    : process.env;
  const files = options.changed ? changedContentFiles() : options.files;
  if (files.length === 0) {
    process.stdout.write("content:review: no content.md files selected\n");
    return;
  }

  const provider = resolveReviewProvider(env, {
    model: options.model,
    baseUrl: options.baseUrl,
  });

  const reports = [];
  let failed = false;

  for (const file of files) {
    const absPath = resolve(root, file);
    const routePath = routePathFromFile(absPath);
    const markdown = readFileSync(absPath, "utf8");
    const deterministicIssues = auditEditorialQuality(routePath, markdown);
    const review = await callJudge(
      provider,
      routePath,
      markdown,
      options.minScore,
    );
    const classifier = await runOptionalClassifier(env, markdown);
    const result = classifier ? { ...review, classifier } : review;
    const classifierFailed =
      options.strictClassifier &&
      classifier !== undefined &&
      classifier.aiProbability >= 0.85;
    const pagePassed =
      deterministicIssues.length === 0 && result.passed && !classifierFailed;
    if (!pagePassed) failed = true;
    reports.push({
      path: routePath,
      model: provider.model,
      deterministicIssues,
      ...result,
      passed: pagePassed,
    });
  }

  if (options.json) {
    process.stdout.write(`${JSON.stringify(reports, null, 2)}\n`);
  } else {
    for (const report of reports) {
      if (report.deterministicIssues.length > 0) {
        for (const issue of report.deterministicIssues) {
          process.stderr.write(
            `${issue.path} [${issue.rule}]: ${issue.detail}\n`,
          );
        }
      }
      process.stdout.write(
        `${formatReviewReport(report.path, report, options.minScore)}\n\n`,
      );
    }
  }

  if (failed) process.exitCode = 1;
}

main().catch((error) => {
  process.stderr.write(
    `${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
});
