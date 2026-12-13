# Editorial Posting Pipeline

Every public guide, comparison, framework page, and blog post on `ohmyho.st` follows this
pipeline. Earlier drafts went through a German DeepL round-trip with deliberate spelling and
spacing slips; that workflow is retired. New and updated pages ship clean, authoritative developer
prose.

## Writing Standards

1. **Clean, direct prose — zero synthetic noise.** Never introduce intentional typos, doubled
   letters, transposed characters, or spaces before punctuation. Write directly in natural
   English for developers who inspect repositories, read terminal output, and hand work to a
   coding agent.
2. **Plain workflow descriptions instead of MCP tool-schema dumps or test artifacts.** Explain what
   the developer or coding agent accomplishes in plain English (for example, "link the GitHub
   repository", "plan and apply the custom domain", or "set private environment variables via local
   stdin"). Link to [the MCP tool catalog](/mcp-tools.json), the relevant Skill under `/skills/...`,
   or [docs.ohmyho.st](https://docs.ohmyho.st) for exact schemas. Keep snake_case MCP tool names
   out of narrative prose (at most 3 mentions outside fenced code blocks, Markdown reference
   tables, and generated figures; ideally 0 on landing and comparison pages). Keep raw
   test-assertion artifacts (such as `%PDF-1.4` magic-byte headers) and internal spec trivia (such
   as reserved slot counts) out of narrative prose unless the reader directly needs them.
3. **Human-readable pricing tokens.** Never hardcode prices or credit figures in prose. Use:
   - `{{ shortRate <meter> }}` for readable metered rates (for example,
     `about 98.57 credits per 1,000,000 requests` or `0.18 credits per 1 sent recipient`) instead
     of raw 6-decimal `{{ rate <meter> }}` tokens. Reserve exact `{{ rate <meter> }}` for
     non-indexed pricing tables (`/pricing` and `/pricing/breakdown`).
   - `{{ credits unit.<key> }}`, `{{ credits workload.<key> }}`, `{{ usd ... }}`, `{{ price ... }}`,
     `{{ table ... }}`, and `{{ checked <vendor> }}` for traceable workload examples and dated
     competitor figures.
4. **State platform limits once.** Put prerequisites, unsupported frameworks, or billing/grace-period
   boundaries in one clear callout, section, or FAQ entry instead of repeating prompt guardrails
   ("Nothing recharges automatically", "Your auth provider will never be replaced") across
   multiple paragraphs.
5. **Varied rhythm and concrete developer artifacts.** Avoid formulaic contrastive openers ("X
   minus the one thing...", "Most X live comfortably... until..."), parallel 3–4 sentence example
   chains ("A customer uploads... A portal needs..."), and monotonous
   `**Bold lead-in.** Two sentences.` lists. Mix crisp one-sentence points with deeper technical
   explanations and include concrete artifacts (`sh`, `json`, `env`, `sql`, `ts`, `toml` code
   blocks — keeping ` ```text ` strictly reserved for the `{{ prompt }}` block on `/for/*` and
   `/from/*` landing pages).
6. **Contract compliance.**
   - One `# ` heading and a 35–75 word opening summary paragraph.
   - Word floors: `/vs/*` >= 1,100, `/from/lovable` & `/from/bolt` >= 900, `/for/*` >= 700,
     `/blog/*` >= 1,200 (announcements >= 150).
   - No exclamation marks outside `![alt]` image syntax and no forbidden marketing filler.
   - Articles use `By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · Published ... · Updated ...`
     and preserve `published` when revising `modified`.

## Publication & Verification Workflow

1. Author or edit the page under `content/<path>/page.json` and `content/<path>/content.md`. Keep
   new blog articles at `status: "draft"` until reviewed, and publish at most one new blog article
   per day.
2. Run a dedicated internal-link pass so new or updated articles link naturally to relevant guides
   and receive at least one incoming editorial link from another published page's body.
3. Run the automated verification gates and the local LLM editorial review before committing:

   ```sh
   pnpm prepare:all
   pnpm content:quality
   pnpm content:links
   pnpm content:review --changed
   pnpm format:check
   pnpm lint
   pnpm typecheck
   pnpm build
   pnpm test
   ```

   - `pnpm content:review` runs locally during authoring rather than in offline CI (no API secrets are stored in this public MIT repository). It executes `auditEditorialQuality`, calls an OpenAI-compatible LLM judge (`OHMYHOST_EDITORIAL_API_KEY`, `OPENROUTER_API_KEY`, `OPENROUTER_API_DEV`, or `OPENAI_API_KEY`, optionally via `--env-file`) across five human-writing rubric dimensions (requiring `>= 8/10` on each and `verdict: "pass"`), and optionally attaches an advisory third-party AI-classifier reading when `SAPLING_API_KEY` or `GPTZERO_API_KEY` is configured. Revise any flagged section before marking a draft `published`.

4. Release the exact CI-green commit to `ohmyho-web-production`, verify HTTP 200 on the HTML,
   Markdown (`.md`), and `/sitemap.xml` routes, and notify IndexNow for changed URLs via
   `node scripts/indexnow-submit.mjs --host ohmyho.st --since YYYY-MM-DD --submit`.
