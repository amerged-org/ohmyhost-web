# Open source at ohmyhost

Amerged publishes the ohmyho.st CLI, MCP server, TypeScript SDK, application runtime and Better Auth integration on npm under Apache-2.0. Each package includes its source and third-party notices. You can also browse the MCP server, website, documentation and framework examples in [Amerged’s GitHub organization](https://github.com/amerged-org).

## Apache-2.0: the client packages

Published by Amerged under the [Apache-2.0 licence](https://www.apache.org/licenses/LICENSE-2.0). The CLI and MCP server need Node.js 22 or newer.

| Package | Purpose |
| --- | --- |
| [@amerged/ohmyhost-cli](https://www.npmjs.com/package/@amerged/ohmyhost-cli) | Command-line client |
| [@amerged/ohmyhost-mcp](https://www.npmjs.com/package/@amerged/ohmyhost-mcp) | Local MCP server |
| [@amerged/ohmyhost-sdk](https://www.npmjs.com/package/@amerged/ohmyhost-sdk) | TypeScript API client |
| [@amerged/ohmyhost-runtime](https://www.npmjs.com/package/@amerged/ohmyhost-runtime) | Database, mail and storage clients for applications |
| [@amerged/ohmyhost-auth](https://www.npmjs.com/package/@amerged/ohmyhost-auth) | Better Auth integration |

```sh
npm install --global @amerged/ohmyhost-cli @amerged/ohmyhost-mcp
npm install @amerged/ohmyhost-sdk
npm install "@ohmyhost/customer-runtime@npm:@amerged/ohmyhost-runtime@<version>"
```

Upgrade the CLI and MCP server first. Your application imports the runtime as `@ohmyhost/customer-runtime`, so install it under that name as the exact npm alias `ohmyhost init` reports, with `<version>` taken from that report, and commit the updated lockfile. Every `@ohmyhost/customer-runtime/*` import stays unchanged. The website also offers the current release as archives, but only the current one: older archive URLs return 404, so do not pin an application to an `ohmyho.st/releases/` URL, and older runtime versions carry no compatibility promise.

The MCP server's source is also on GitHub: with every release, [amerged-org/ohmyhost-mcp](https://github.com/amerged-org/ohmyhost-mcp) receives every file of the published `@amerged/ohmyhost-mcp` package except the built `dist/` bundle and its README, byte for byte. Its `release.json` records the npm integrity of the full package and the SHA-256 of each omitted file.

The runtime and auth packages matter most for portability: they are the code your application imports, so the parts of your app that touch our platform are readable, forkable and licensed to you.

## MIT: the documentation

[amerged-org/ohmyhost-docs](https://github.com/amerged-org/ohmyhost-docs) holds the source of [docs.ohmyho.st](https://docs.ohmyho.st/) under the MIT licence. Fix a typo, add a framework note or improve a guide with a pull request.

## MIT: the website

[amerged-org/ohmyhost-web](https://github.com/amerged-org/ohmyhost-web) holds the public website, page content and design assets under MIT. Website changes have their own review and release process. Contributions to page content or the website belong in this repository.

## Public: everything an agent reads

- [llms.txt](https://ohmyho.st/llms.txt) — the index an agent reads first.
- [AGENTS.md](https://ohmyho.st/AGENTS.md) — the five rules for an agent that operates ohmyhost.
- [Skills](https://docs.ohmyho.st/skills) — task Skills served at `/skills/<name>/SKILL.md` and listed at `/.well-known/agent-skills/index.json`.
- [MCP tool catalog](https://ohmyho.st/mcp-tools.json) — every tool with its description; `/mcp.json` holds the client configuration.
- [OpenAPI 3.1 contract](https://ohmyho.st/api/openapi.json) — the REST `/v1` API the CLI, the MCP server and the SDK all call.
- [auth.md](https://ohmyho.st/auth.md) — how an agent authenticates.

## Where to find working examples

The [framework examples](https://github.com/amerged-org/ohmyhost-framework-examples) show how to deploy a Next.js, Vite or TanStack Start app. To see how traffic reaches a managed PostgreSQL database, read about [encryption and database connections](/blog/post-quantum-security-on-ohmyho-st).

## How to contribute

Open a pull request on the [website repository](https://github.com/amerged-org/ohmyhost-web) for website changes or the [docs repository](https://github.com/amerged-org/ohmyhost-docs) for documentation. Send product bugs and feature requests through your agent's `feedback_submit` tool, and read ohmyhost's replies to your own report with `feedback_status`. Reports stay private; they are not published. Roadmap votes live on the [homepage](/).

[Documentation](https://docs.ohmyho.st/) · [Philosophy](/philosophy) · [About](/about) · [Contact](/contact)
