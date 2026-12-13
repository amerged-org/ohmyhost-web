# ohmyhost-web

The website of **[ohmyho.st](https://ohmyho.st)** — hosting that a coding agent operates through
MCP: one prepaid credit balance for the app, its Postgres database, transactional mail and its
domains.

This repository holds the pages and the Worker that serves them. The platform itself (API, CLI, MCP
server, build and runtime) is a separate, private repository.

- Live site: <https://ohmyho.st>
- Documentation: <https://docs.ohmyho.st>
- Agent entry point: <https://ohmyho.st/llms.txt>

## What is here

| Path                   | Contents                                                                                    |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| `content/`             | Every page. The folder path is the URL; each page carries `page.json` and `content.md`.     |
| `content/data/`        | The dated competitor prices, plans, workloads and units the pages quote.                    |
| `src/`                 | The Worker: page metadata, structured data, figures, the content tree and token resolution. |
| `site/`                | The approved homepage and brand templates, verified by SHA-256 during preparation.          |
| `platform-inputs.json` | Pricing, Skills and the MCP tool catalog, published by the platform.                        |

## Working on a page

```sh
pnpm install
pnpm build      # resolves content tokens and bundles the Worker
pnpm test       # rendering, structured data and the content truth gate
```

## Editorial publication workflow

See [`docs/editorial-pipeline.md`](docs/editorial-pipeline.md) for the full authoring standard.
Blog posts and landing pages are written in clean, natural developer English for people who give
the work to their coding Agent—without DeepL round-trips, synthetic typos, raw 6-decimal rate
dumps, or internal MCP tool-schema lists in prose. Explain what the reader wants to achieve, what
to ask their Agent and what result they should check (using `{{ shortRate ... }}` for metered rates
in prose and concrete code/CLI examples where helpful). Use short, direct headings and plain
language. Put concise, task-specific prompts at useful handoff points, even when an outline has no
explicit prompt placeholder. Keep the technical evidence and limitations, but let the Agent inspect
the repository and choose its commands. Do not repeat a generic prompt in place of explaining the
task. Preserve owner-supplied wording exactly when it is marked for preservation; adding a prompt
or copy formatting is not permission to rewrite that prose.

The brand guide and content pages have a **View Markdown** link in their heroes. Content pages also offer **Copy page as .md**
there. The copy action includes the complete Markdown page and its task prompts. Individual
fenced prompts have their own copy button.

Publish at most one new blog article per day. This is an editorial limit, not a daily quota or a
search-engine requirement. Keep existing publication dates when revising articles; update only the
modification date for substantive changes. Existing articles may be improved together.

1. Write a draft with `status: "draft"` in its `page.json`.
2. Review the article's usefulness, source accuracy, pricing evidence and linked author byline before
   changing its status to `published`.
3. Run a separate internal-link pass after writing or updating the content: connect relevant guides,
   comparisons and articles, then revisit older pages to add useful links back to the new article.
   Use descriptive link text. Every published article needs an incoming link in another published
   page's body; its own links, the blog index, shared navigation and footer do not count.
4. Run `pnpm content:quality`, `pnpm content:links`, and `pnpm content:review --changed`
   (passing `--env-file` if your OpenRouter/OpenAI key lives outside the shell) during authoring
   to check deterministic prose rules, internal links, and the LLM editorial quality rubric, then
   run `pnpm test` for the full content and rendering checks. Complete the normal lint, typecheck
   and build checks before release (`content:review` stays local so offline CI needs no API secrets).
5. After publication, verify the live article and the revised older pages, including their links,
   author byline and Markdown representation.

To schedule an article, set its published status and use a full UTC timestamp such as
`2026-12-23T17:00:00Z` for `published`. Deploy the reviewed article before that time. The
Worker opens the article, Markdown, cover, blog index and sitemap on the first request at or
after its release. To delay a related paragraph until another publication is available,
enclose it on separate lines in `<!-- publish-at: 2026-12-23T17:15:00Z -->` and
`<!-- end-publish-at -->`.

The link pass is part of each publication or meaningful update; it is independent of content
generation and does not automatically rewrite prose or create links.

## License

MIT — see [LICENSE](LICENSE).
