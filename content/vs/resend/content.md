# A Resend alternative billed from your hosting balance

Most side projects send modest email volumes: welcome confirmations, password resets, and occasional receipts. Buying a standalone email subscription adds a third monthly bill for unused headroom. ohmyhost meters email per recipient—{{ credits unit.thousandMailRecipients dp=0 }} per 1,000 sent—out of the same {{ usd plan.paidUsd }} Paid balance as hosting and Postgres, with no monthly domain fee.

{{ figure bills.resend }}

## What Resend charges

Resend sells transactional and broadcast email as a dedicated platform with its own dashboard, message search, suppression management, and deliverability tooling. Pricing scales by monthly tier:

- **Free:** {{ usd vendor.resend.free }} {{ text vendor.resend.free.unit }}, covering {{ text vendor.resend.free.includes }}. The daily cap binds before the monthly cap: sending a 400-person product update in one day exceeds the free limit even inside the monthly total.
- **Pro:** {{ usd vendor.resend.pro }} {{ text vendor.resend.pro.unit }}, including {{ text vendor.resend.pro.includes }}.
- **Scale:** {{ usd vendor.resend.scale }} {{ text vendor.resend.scale.unit }}, including {{ text vendor.resend.scale.includes }}.
- **Overage and extra domains:** {{ usd vendor.resend.overageThousand }} {{ text vendor.resend.overageThousand.unit }}, and {{ usd vendor.resend.domainsAddon }} {{ text vendor.resend.domainsAddon.unit }}.

Resend plans are billed per account rather than per app, so one Pro subscription covers multiple projects until you exceed its domain allowance. The real comparison is a standalone monthly subscription against metered sending inside your hosting workspace. {{ checked resend }}

## What ohmyhost charges for mail

On ohmyhost, email is a metered capability attached to each project rather than a separate account. Enabling managed mail requires a Paid plan ({{ usd plan.paidUsd }} per month for {{ number plan.paidCredits }} credits shared across every project in your workspace). There is no monthly fee for verifying or keeping a sender domain.

Two meters govern mail usage:

- **Outbound mail:** {{ shortRate mail.sent }}. Billing counts **recipients**: each message targets a single `to` address, so notifying 400 subscribers counts as 400 messages and 400 recipients.
- **Inbound mail (optional):** {{ shortRate mail.received }}, billed only when inbound receiving is enabled. Incoming mail routes directly to a signed HTTPS webhook on your production app for storage in your own database, while ohmyhost buffers payloads for 72 hours for retries rather than acting as a permanent mailbox.

An idle verified email domain that neither sends nor receives messages costs zero credits. Hosting, Postgres, custom hostnames, and email all draw from the same monthly balance—no second vendor invoice and no per-project email surcharge.

## Break-even by monthly volume

The table compares one month of outbound transactional mail from your own sender domain against the lowest Resend plan covering that volume, valuing credits at the standard {{ number 100 }} credits per {{ usd 1 }} rate:

| Recipients per month | On ohmyhost | Lowest Resend plan |
| --- | ---: | --- |
| 2,000 | {{ credits workload.senderTwoThousand }} ({{ usdValue workload.senderTwoThousand }}) | Free, {{ usd vendor.resend.free }} |
| 10,000 | {{ credits workload.senderTenThousand }} ({{ usdValue workload.senderTenThousand }}) | Pro, {{ usd vendor.resend.pro }} |
| 35,000 | {{ credits workload.senderThirtyFiveThousand }} ({{ usdValue workload.senderThirtyFiveThousand }}) | Pro, {{ usd vendor.resend.pro }} |
| 50,000 | {{ credits workload.senderFiftyThousand }} ({{ usdValue workload.senderFiftyThousand }}) | Pro, {{ usd vendor.resend.pro }} |

Cost splits cleanly into three volume bands:

1. **Under 3,000/month (and at most 100/day):** Resend Free costs {{ usd vendor.resend.free }}, which metered billing cannot undercut if you stay inside the daily cap.
2. **3,000 to ~10,000/month:** metered sending wins—sending to 10,000 recipients costs {{ usdValue workload.senderTenThousand }} in credit value compared to {{ usd vendor.resend.pro }} for Resend Pro.
3. **Above ~11,000/month:** Resend Pro pulls ahead and widens its lead as volume climbs, because Resend's fixed tier holds at {{ usd vendor.resend.pro }} up to 50,000 emails whereas ohmyhost scales linearly ({{ usdValue workload.senderThirtyFiveThousand }} at 35,000 and {{ usdValue workload.senderFiftyThousand }} at 50,000). {{ checked resend }}

## How your coding agent wires mail

Email is opt-in: static and database apps deploy without any mail domain unless you ask for mail or declare `mail.enabled: true` in `ohmyhost.yaml`. When enabled, your agent guides setup through the [Domains and Mail skill](/skills/ohmyhost-domains-and-mail/SKILL.md) and [the MCP tool catalog](/mcp-tools.json):

```yaml
version: 1
mail:
  enabled: true
```

1. **Register a sender subdomain.** Using a subdomain like `mail.yourdomain.com` leaves your primary domain's existing inbox MX records untouched. Your agent binds that single verified sender domain to the project so both Dev and Prod can send through it. The built-in `check.omh.st` hostname cannot send mail, and there is no shared platform fallback sender.
2. **Publish DNS records.** Your agent prints the required DKIM and SPF records—or writes them automatically if you authorize Cloudflare DNS—and polls verification status until sending is ready.
3. **Send with the runtime client.** ohmyhost injects environment-scoped gateway URLs and credentials into your Worker runtime, so no third-party API key ever enters your repository or secrets store:
   ```ts
   import { createTransactionalMailClient } from "@ohmyhost/customer-runtime/mail";

   const mail = createTransactionalMailClient({
     endpoint: env.OHMYHOST_MAIL_GATEWAY_URL,
     key: env.OHMYHOST_MAIL_KEY,
     projectId: env.OHMYHOST_PROJECT_ID,
     fetch: (request) => fetch(request, { redirect: "manual" }),
   });
   ```
4. **Optional inbound webhook.** For receiving mail, your agent wires a production HTTPS route (such as `/api/email/inbound`), verifies a signed webhook test against Prod, and only then returns the MX records to enable inbound delivery.
5. **Clean teardown.** If you switch providers later, retiring managed mail via your agent disables the provider domain and keys immediately without disturbing your app hosting or website domain, and lists the DNS records to remove.

Credits are reserved per accepted recipient on submit and settled only when the mail provider accepts the message; rejected requests are not billed ([Email docs](https://docs.ohmyho.st/email)).

## Side-by-side comparison

{{ figure comparison.resend }}

The left column stacks a separate hosting/database bill with Resend Pro; the right column runs hosting, Postgres, and low-volume transactional mail out of one prepaid balance. Even when standalone Resend Pro looks close on email unit cost alone, consolidating onto one balance avoids carrying an idle {{ usd vendor.resend.pro }} monthly email subscription alongside projects whose databases already sleep between visits. {{ checked resend }}

## When Resend is the better choice

Once outbound mail crosses roughly 10,000 recipients a month, Resend becomes cheaper per email and widens that gap up to 50,000 emails and beyond. Resend is also the stronger tool whenever email is a core product surface rather than basic transactional plumbing: it provides a dedicated web dashboard, searchable per-message logs, granular delivery event webhooks, suppression list management, audience broadcasts, and dedicated deliverability tooling that a hosting platform intentionally omits.

Even if you host your app and Postgres on ohmyhost, you can keep Resend at zero extra cost from us: store your `RESEND_API_KEY` as a project runtime secret ([Secrets docs](https://docs.ohmyho.st/secrets)), call Resend's API from your server routes, and leave managed mail disabled.

## When ohmyhost mail fits best

Managed mail shines when email is a lightweight companion to apps you already host on ohmyhost—signup confirmations, magic links, password resets, and billing receipts. Sending to 2,000 recipients consumes only {{ credits workload.senderTwoThousand }} out of your {{ number plan.paidCredits }} monthly Paid credits, eliminating a second vendor invoice and keeping DNS setup inside the same agent session that deploys your code. Agencies and solo builders running multiple client sites can also give each project its own verified sender subdomain without juggling separate email subscriptions.

## FAQ

### Does managed email work on the Free plan?

No. Outbound and inbound managed mail require a Paid plan ({{ usd plan.paidUsd }} per month) so every sender identity maps to a verified, billing-backed domain. Free projects still get hosting, a {{ number 256 }} MiB Postgres database, and Dev/Prod hostnames, and can call external email APIs over HTTPS from server code.

### Can one API call send to multiple recipients at once?

Not currently. The runtime mail client dispatches one message per `to` address, and each unique recipient counts as one billed send. A team notification to ten members counts as ten sent recipients, so budget by total delivered addresses rather than template calls.

### Can I keep using Resend while hosting my app on ohmyhost?

Yes—and above 10,000 monthly recipients, keeping Resend is the most economical setup. Add your Resend API key via terminal stdin secrets, allow `https://api.resend.com` in `runtime.egress.allow` inside `ohmyhost.yaml`, and call Resend directly from your server code with zero ohmyhost mail fees:

```env
RESEND_API_KEY=re_...
```

### What happens to mail when credits hit zero?

Reaching zero credits starts a {{ number plan.graceDays }}-day grace period during which funded services—including transactional mail—continue working so password resets do not silently break. Buying a top-up clears the grace period; if it expires unresolved, unfunded services suspend while data and SQL exports stay intact.

### Is there a monthly fee when email volume is zero?

No. Keeping a verified sender subdomain on a Paid workspace carries zero monthly domain fee; credits apply only per sent recipient and per received message. Your project still incurs its normal hosting costs (such as deployed scripts and stored files).

{{ sources resend }}

[Cost Breakdown](/pricing/breakdown) · [ohmyhost vs. Vercel](/vs/vercel) · [Deploying from Claude Code](/for/claude-code) · [How Much Five Side Projects Cost](/blog/what-vercel-supabase-resend-cost-for-five-side-projects)

ohmyhost is an independent service and is neither affiliated with nor supported by Vercel, Supabase, or Resend. All trademarks belong to their respective owners.
