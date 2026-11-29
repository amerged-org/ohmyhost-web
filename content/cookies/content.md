# Cookie notice

Effective date: September 24, 2026. Optional analytics choices updated November 29, 2026.

## Technical cookies and optional analytics

You can choose two separate Google Analytics purposes. **Page analytics** measures public website and documentation visits and certain website actions. **Signup and first-payment analytics** lets us measure a confirmed signup and the first paid subscription payment against public campaign labels when available. A purchase event includes the subscription amount before tax, currency and a random transaction reference for deduplication. Google receives no names, email addresses, account IDs, payment-provider IDs or invoice numbers in these events.

Use **Choose settings** to enable either purpose and **Save preferences**. **Allow page analytics** enables page measurement only. **Decline both** and **Turn off all** leave both purposes off. Existing page analytics consent keeps its original scope. You can withdraw either choice through the cookie icon on [ohmyho.st](/) and continue to use the service. A new signup or payment choice takes effect from the time you grant it.

After a confirmed event and with signup and first-payment consent, the production portal can open an isolated document hosted on ohmyho.st. That document sends the event to Google Analytics. Ordinary account pages and development environments do not send GA4 page views. Technical cookies support login, security, referral handling and requested functions such as roadmap votes. A referral label is retained for acquisition analysis as explained in the Privacy notice; it is not a cross-site visitor identifier.

| Technology | Purpose | Duration / scope |
| --- | --- | --- |
| omh_referral | Remember the entry link’s r value and pass it to the login link and install command as signup attribution; no unique visitor identifier | Up to 30 days; first-party, Secure, HttpOnly, SameSite=Lax |
| omh_analytics | Remember the page analytics choice | Up to 180 days, first-party preference shared with docs |
| omh_ga_conversions | Remember the separate signup and first-payment analytics choice | Up to 180 days, first-party preference shared with the production portal |
| omh_ga_conversions_since | Record when the current signup and first-payment consent began so earlier events are excluded | Up to 180 days, deleted on withdrawal |
| omh_conversion_receipts_v1 (local storage) | Remember random event references so a browser can suppress repeated confirmations | Each reference suppresses repeats for up to 180 days. A later eligible event prunes expired entries. Visiting ohmyho.st after consent has expired or been withdrawn clears this record where browser storage is available. Without a further visit, expired entries can remain in storage |
| _ga and _ga_C1PWJM238R | Pseudonymous Google Analytics visitor and session measurement for the authorized purpose | Up to 180 days after use, first-party |
| __Host-omh-session | Keep the authenticated account portal session, protect form actions and renew WorkOS access server-side | Up to seven days; encrypted and authenticated, host-only, Secure, HttpOnly, SameSite=Lax; cleared on logout or invalidation |
| __Host-omh-login | Protect the browser login handoff using state and PKCE | Up to ten minutes; Secure, HttpOnly, SameSite=Lax; cleared after the handoff |
| __Host-ohmyhost_dev_access | Authorise access to a protected customer Dev environment after its share link or an owner access link is opened; access is checked again on every request | Up to twelve hours; host-only, Secure, HttpOnly, SameSite=Lax |
| Authentication and security cookies used by WorkOS and the identity provider you sign in through it | Maintain the requested login and protect authentication | The login service's session/security expiry; only when that service is used |
| Cloudflare security cookies, where its protection requires them | Detect abusive traffic or remember a successfully completed security challenge | Expiry follows the enabled mechanism, described in [Cloudflare’s cookie documentation](https://developers.cloudflare.com/fundamentals/reference/policies-compliances/cloudflare-cookies/) |
| __Host-omh_voter | Restore your roadmap votes for this browser; the server stores only a hash of the random identifier, not a verified personal identity | Up to twelve months after use; host-only, Secure, HttpOnly, SameSite=Lax; not used for analytics, advertising or account access |

## Documentation and separate provider pages

Our documentation at docs.ohmyho.st is hosted by Mintlify, which may use its own cookies and service telemetry for that service. Its delivery, search and assistant receive the requests you submit and use their own service infrastructure. The table includes our Google Analytics integration on website and docs; it does not classify every cookie used by Mintlify as technical. See [Mintlify’s privacy notice](https://www.mintlify.com/legal/privacy) for its processing. The page analytics choice covers sanitized page views on the website and docs, website login-link clicks and prompt-copy success or failure. Google Signals and advertising personalization are disabled. Automatic outbound-click and file-download measurement is off.

The hosting CLI's locally stored credentials are not website cookies. Application-auth cookies in a customer's own application are controlled by that customer. Likewise, a separately opened GitHub, identity-provider or payment-provider page operates under that provider's own cookie notice; this notice does not classify those independent sites' cookies.

## Your controls

You can remove or block cookies in your browser and clear site storage. Blocking a login, security or private-access cookie can prevent the function you requested from working. Clearing site storage lets you choose again. You can use the website, create an account and subscribe with both optional purposes off. Turning both off clears the first-party Google Analytics cookies accessible from the public site. Blocking the roadmap cookie prevents votes from being saved; deleting it disconnects this browser from its earlier votes until those records expire. The separate completion measurement applies only to confirmed events.

[Privacy notice](/privacy) · [Contact form](/contact)

Prompt-copy events contain fixed action labels, not the copied text, raw campaign values or an account identifier. A copied prompt used in a separate agent is not linked to a website visit.

Server-side service improvement uses minimized account and operational milestones separately from the optional website and docs analytics described above. It does not use an analytics cookie in the account portal. The [Privacy notice](/privacy) explains the purposes, access and retention.
