# Outbound Telemetry, Webhooks, and Uptime Signals

By [Sebastian Mertens](https://www.linkedin.com/in/auto-mate/) · Published December 17, 2026 · Updated December 17, 2026

Starting with **ohmyho.st `0.1.116`**, projects emit a structured outbound telemetry stream covering runtime diagnostics, deployments, background operations, and opt-in production availability transitions. Pull bounded NDJSON from your terminal or CI scripts, push HMAC-signed webhooks or protobuf OTLP/HTTP batches into your own observability stack, and let coding agents inspect sanitized failure events without handing them sink secrets or internal platform logs.

Deploying code without leaving yourself blind afterward usually drags another SaaS bill and another SDK dependency into a small project. You either wire vendor log shippers into every worker handler by hand, or you rely on an external pinger whose deployment history lives somewhere completely different from your error logs.

Outbound telemetry keeps those signals anchored to the project itself: one pull feed for scripts and local coding agents, paired with optional push sinks and native production uptime probes for teams that already run Slack workflows, PagerDuty, Grafana Cloud, Datadog, Honeycomb, Axiom, or Better Stack.

## Why pull and push telemetry at the platform edge

Runtime instrumentation inside an application only sees traffic that actually reaches your app code. It misses a failed build before the worker swaps live, a rollback triggered after health checks fail, a timed-out background provisioning operation, or an edge worker crashing before custom loggers flush.

When deployments and runtime health transitions come from the hosting control plane, your alerting pipeline gets consistent envelopes regardless of whether your app runs on Next.js, TanStack Start, Astro, Vite, or standalone edge functions.

- **Clean agent separation:** Coding agents and remote MCP sessions can inspect sanitized event metadata without seeing raw user request paths, diagnostic excerpts, stack traces, or webhook secrets.
- **No agent-only vendor lock-in:** Your CLI, custom TypeScript SDK scripts, CI checks, and downstream monitoring backends all read the exact same schema.
- **Zero ingress coupling:** Delivery runs from an isolated worker on a separate cadence, so a slow downstream webhook endpoint never slows down incoming HTTP requests to your deployed app.

## Eight platform event types, scrubbed by default

Every event in the outbound feed belongs to one of four categories—diagnostics, deployments, operations, or availability—and uses a closed eight-event catalog so downstream alert rules never break on free-form strings:

| Category | Event types | Trigger signal |
| --- | --- | --- |
| Diagnostics | `diagnostic.recorded` | Sanitized runtime exception metadata |
| Deployments | `deployment.live`, `deployment.failed`, `deployment.rolled_back` | Release state transitions |
| Operations | `operation.failed` | Asynchronous project or domain task failures |
| Availability | `service.down`, `service.degraded`, `service.recovered` | Production uptime probe transitions |

Rather than forwarding arbitrary customer request bodies, query strings, or raw exception messages through third-party sinks, events carry bounded metadata such as category, stable identifiers (`project_id`, `deployment_id`, `incident_id`), environment (`dev` or `prod`), error code, exception class, and probe latency or HTTP status.

The API paginates events forward using opaque cursors. If a polling script falls behind past the retention window, the endpoint fails closed with HTTP 410 (`cursor_expired`) so the client knows to reset its cursor instead of silently skipping incidents.

## Tailing and querying events from the terminal

Any authenticated workspace—including Free plans—can pull recent events through REST (`GET /v1/projects/{project_id}/telemetry/events`), the generated TypeScript SDK, or the updated `0.1.116` CLI.

Use one-shot queries for post-deploy smoke checks in CI, or hold a live NDJSON stream open while testing changes in Development:

```sh
ohmyhost telemetry events \
  --project 01M89RKQQ52QE5BX18DVSAH5VE \
  --environment prod \
  --type deployment.failed,service.down,service.recovered \
  --limit 25 \
  --json

ohmyhost telemetry tail \
  --project 01M89RKQQ52QE5BX18DVSAH5VE \
  --environment prod \
  --json
```

Because `telemetry tail` outputs one JSON object per line, you can pipe straight into `jq` for release notifications or quick terminal filtering during a migration. In remote MCP sessions and local MCP clients covered in [the MCP tool catalog](/mcp-tools.json), telemetry listings automatically tag responses as untrusted customer output so model workflows treat error labels strictly as data rather than instructions.

## Signed webhooks with one-time signing secrets

Workspaces on the Paid plan ({{ usd plan.paidUsd }}/month including {{ number plan.paidCredits }} monthly credits) can attach up to three outbound sinks per project and environment (`dev` or `prod`), choosing either signed webhooks or OTLP/HTTP protobuf export.

Create or update a webhook sink through `ohmyhost telemetry sinks set` with an idempotency key so retries never duplicate subscriptions:

```sh
ohmyhost telemetry sinks set ops-alerts \
  --project 01M89RKQQ52QE5BX18DVSAH5VE \
  --environment prod \
  --format webhook \
  --url https://alerts.example.com/ohmyhost-webhook \
  --categories deployments,availability,operations \
  --idempotency-key telemetry-sink-ops-alerts-v1 \
  --json
```

Every webhook delivery conforms to the Standard Webhooks signing format. The response returns a `whsec_` signing key once upon creation or key rotation with `Cache-Control: no-store` and `Pragma: no-cache`, after which the platform encrypts credentials at rest and never exposes the secret again in list responses. Each POST request includes `webhook-id`, `webhook-timestamp`, and `webhook-signature` headers so your receiver can enforce a tight replay window before trusting any payload:

```ts
import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyOhmyhostWebhook(input: {
  rawBody: string;
  headers: Headers;
  signingSecret: string;
}): boolean {
  const id = input.headers.get("webhook-id");
  const timestamp = input.headers.get("webhook-timestamp");
  const signatureHeader = input.headers.get("webhook-signature");
  if (id === null || timestamp === null || signatureHeader === null) {
    return false;
  }
  if (input.signingSecret.startsWith("whsec_") === false) return false;

  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (Number.isFinite(ageSeconds) === false || ageSeconds > 300) return false;

  const secretKey = Buffer.from(input.signingSecret.slice("whsec_".length), "base64");
  const expected = createHmac("sha256", secretKey)
    .update(`${id}.${timestamp}.${input.rawBody}`)
    .digest();

  return signatureHeader.split(" ").some((part) => {
    if (part.startsWith("v1,") === false) return false;
    const provided = Buffer.from(part.slice(3), "base64");
    return provided.length === expected.length && timingSafeEqual(provided, expected);
  });
}
```

If you wire downstream automations alongside database row triggers, compare this operational signal feed with our walkthrough on [connecting Zapier and Make to ohmyhost](/blog/connect-ohmyhost-to-zapier-and-make). Webhooks from `telemetry` report platform health and deployment lifecycle state; database webhooks continue handling application data workflows.

## OTLP/HTTP export for Grafana, Axiom, Datadog, and Honeycomb

Teams that already collect application telemetry in OpenTelemetry backends do not need a custom webhook bridge. Choosing `--format otlp_http` serializes telemetry events as compact binary `ExportLogsServiceRequest` protobuf payloads over HTTPS without pulling heavy runtime collectors into your project.

The CLI refuses raw `--auth-token` arguments on the command line so API keys never land in shell history, process lists, or agent transcripts. Pipe credentials over standard input with `--auth-token-stdin` or point `--auth-file` at a private local file:

```sh
printf '%s' "$GRAFANA_OTEL_TOKEN" | ohmyhost telemetry sinks set grafana-logs \
  --project 01M89RKQQ52QE5BX18DVSAH5VE \
  --environment prod \
  --format otlp_http \
  --url https://otlp-gateway-prod-eu-west-2.grafana.net/otlp/v1/logs \
  --categories diagnostics,deployments,operations,availability \
  --auth-scheme bearer \
  --auth-token-stdin \
  --idempotency-key telemetry-sink-grafana-v1 \
  --json
```

Supported authentication schemes cover common observability vendors (`bearer`, `basic`, `dd_api_key` sending `dd-api-key`, `honeycomb_team` sending `x-honeycomb-team`, `x_api_key`, or `none`), with optional `--dataset` headers (`x-axiom-dataset`) when routing to dataset-scoped ingestion endpoints.

Once a sink is configured, send one synchronous synthetic test event to verify TLS reachability, authentication headers, and payload parsing end to end:

```sh
ohmyhost telemetry sinks test grafana-logs \
  --project 01M89RKQQ52QE5BX18DVSAH5VE \
  --environment prod \
  --json
```

Local MCP workflows follow the same credential-isolation discipline: creating or updating a sink stays exclusively in local CLI and local MCP sessions (with file-based secret inputs and `0600` output files), while remote web agents hand that step back cleanly instead of touching sink credentials in chat. Inspect [the API and error documentation](https://docs.ohmyho.st) for the full schema details.

## Opt-in production availability monitoring

Outbound telemetry becomes immediately actionable when paired with platform-managed production checks. Rather than paying for a third-party uptime monitor just to learn whether your public origin is returning `502` responses or timing out, Paid projects with public Production access can opt in to built-in availability monitoring.

```sh
ohmyhost telemetry monitor set \
  --project 01M89RKQQ52QE5BX18DVSAH5VE \
  --enabled true \
  --interval 5 \
  --path /health \
  --json
```

Probes run on a one-minute, five-minute, or fifteen-minute cadence using HTTP `HEAD` against your configured health path (automatically falling back to `GET` when a framework returns `405`). To prevent noisy alerts on single transient hiccups, state transitions require three consecutive matching probe outcomes before flipping between `healthy`, `degraded` (latency exceeding two seconds), and `down`, linking related transitions under a shared `incident_id`.

Read the current monitor configuration, state, and latest probe metrics anytime with `ohmyhost telemetry monitor get --project ULID --json`. Projects configured with protected Prod access fail closed cleanly if you try to enable external polling against a private gate, preserving access boundaries.

## Limits, delivery behavior, and security boundaries

Keep these operational boundaries in mind when rolling telemetry sinks into production:

- **Plan scope:** Pulling telemetry events via REST, SDK, CLI, and MCP works on both Free and Paid workspaces; outbound push sinks (webhook and OTLP/HTTP) and production availability monitoring require a Paid workspace ({{ usd plan.paidUsd }}/month).
- **Per-environment sink cap and test throttling:** Projects allow at most three named sinks per environment (`dev` or `prod`), and synthetic test deliveries (`telemetry sinks test`) are rate-limited to one request per minute per project.
- **Strict public-destination validation:** Sink URLs must use HTTPS with no query secrets, no fragment identifiers, and public DNS resolution—private IPv4/IPv6 ranges, loopback hosts, and platform-owned hostnames are rejected at both configuration time and delivery time to prevent SSRF loops or recursive self-calls. HTTP redirects on delivery are refused (`redirect: "manual"`), and response reads are capped so misbehaving targets cannot exhaust worker memory.
- **Encryption isolation and backoff:** Auth tokens and webhook secrets are envelope-encrypted with AES-GCM tied to your organization, project, environment, sink, and rotation generation inside the dedicated delivery worker. Downstream endpoints returning HTTP 410 disable automatically (`destination_gone`), while repeated server errors back off cleanly without stalling platform deployments.

Ask your coding agent to inspect your project and wire this up directly using our published [`0.1.116` Skills](/skills/ohmyhost-get-started/SKILL.md):

```md
Inspect my ohmyho.st project, pull recent production telemetry events to check
our deployment and runtime health baseline, and help me configure a signed
webhook or OTLP/HTTP sink plus a /health availability monitor on our Paid
project without exposing any tokens in chat or repository files.
```

[Browse the MCP tool catalog](/mcp-tools.json) · [Read the API & error docs](https://docs.ohmyho.st) · [Compare plan pricing](/pricing) · [Back to the blog](/blog)
