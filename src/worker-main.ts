import {
  signupSource,
  siteRequestResponse,
  type PublicControlBinding,
} from "./site-requests.js";
import {
  customerDocument,
  PRIVATE_ARTICLE_BODIES,
  isClientDownload,
  documentationRedirect,
} from "./customer-entry.js";
import { BRAND_ASSET_FILES } from "./brand-assets.js";
import { HOME_IMAGE_PATH } from "./home-positioning.js";
import { appendPaidCampaign, creatorCampaign } from "./paid-campaign.js";
import {
  CONVERSION_RECEIPT_HASH,
  CONVERSION_RECEIPT_SCRIPT,
  LAUNCH_MEDIA,
  SITE_ICON,
} from "./generated-site-frame.js";
import { sitemapEntries, WEBSITE_PAGE_PATHS } from "./page-meta.js";
import { editorialResponse, prefersMarkdown } from "./editorial-response.js";
import {
  isUnreleased,
  publicationCacheSeconds,
  studyRedirect,
} from "./publication.js";
import { websiteIndexNowKey } from "./indexnow.js";
// A shell-single-quoted assignment carries this value into the installer script.
const SHELL_SAFE_SOURCE = /^[a-z0-9][a-z0-9_-]{0,63}$/u;
const HOME = "https://ohmyho.st/";

// Static assets can ignore the single byte ranges browsers use for MP4 playback.
// Keep the initial open-ended request streaming and leave native 206s untouched.
async function playableFilm(
  request: Request,
  response: Response,
  fileSize: number,
): Promise<Response> {
  if (response.status !== 200) return response;
  const headers = response.headers;
  const size = Number(headers.get("content-length") ?? fileSize);
  if (!Number.isSafeInteger(size) || size <= 0) return response;
  headers.set("accept-ranges", "bytes");
  const match = /^bytes=(\d*)-(\d*)$/iu.exec(
    request.headers.get("range") ?? "",
  );
  const validator = request.headers.get("if-range");
  if (
    request.method !== "GET" ||
    !match ||
    (!match[1] && !match[2]) ||
    (validator &&
      validator !== headers.get("etag") &&
      validator !== headers.get("last-modified"))
  )
    return response;
  const start = match[1]
    ? Number(match[1])
    : Math.max(0, size - Number(match[2]));
  const end =
    match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start > end) {
    await response.body?.cancel();
    headers.set("content-range", `bytes */${size}`);
    headers.delete("content-length");
    return new Response(null, { status: 416, headers });
  }
  const body =
    start === 0 && end === size - 1
      ? response.body
      : (await response.blob()).slice(start, end + 1);
  headers.set("content-range", `bytes ${start}-${end}/${size}`);
  headers.set("content-length", String(end - start + 1));
  return new Response(body, { status: 206, headers });
}
const OPENAI_CONVERSION_TAG =
  '<script>!function(w,d,s,u){if(w.oaiq)return;var q=function(){q.q.push(arguments)};q.q=[];w.oaiq=q;var j=d.createElement(s);j.async=1;j.src=u;var f=d.getElementsByTagName(s)[0];f.parentNode.insertBefore(j,f);}(window,document,"script","https://bzrcdn.openai.com/sdk/oaiq.min.js");oaiq("init",{pixelId:"SfPX2M62tCoHqKxz13wywr",debug:true});oaiq("measure","contents_viewed",{type:"contents"});</script>';
const ROBOTS = [
  "User-agent: *",
  "Content-Signal: ai-train=yes, search=yes, ai-input=yes",
  "Allow: /",
  "",
  ...[
    "Google-Extended",
    "GoogleOther",
    "GPTBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "ClaudeBot",
    "Claude-SearchBot",
    "Claude-User",
    "PerplexityBot",
  ].flatMap((agent) => [`User-agent: ${agent}`, "Allow: /", ""]),
  "Sitemap: https://ohmyho.st/sitemap.xml",
  "",
].join("\n");
const ATTRIBUTE_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  '"': "&quot;",
  "'": "&#39;",
  "<": "&lt;",
  ">": "&gt;",
};
const UTM_KEY = /^utm_[a-z0-9_]{1,60}$/u;

/** Keep campaign labels bounded and optional; malformed attribution never blocks navigation. */
function campaignParameters(search: URLSearchParams): URLSearchParams {
  const last = new Map<string, string>();
  for (const [rawKey, value] of search) {
    const key = rawKey.toLowerCase();
    if (UTM_KEY.test(key)) last.set(key, value);
  }
  const accepted: Record<string, string> = {};
  for (const [key, value] of last) {
    if (Object.keys(accepted).length >= 20) break;
    if (Array.from(value).length > 256) continue;
    const candidate = { ...accepted, [key]: value };
    if (new TextEncoder().encode(JSON.stringify(candidate)).length > 1024)
      continue;
    accepted[key] = value;
  }
  return new URLSearchParams(accepted);
}

/** Only the registered r code selects a creator. Free-form labels cannot establish one. */
function resolveCampaign(search: URLSearchParams, cookieSource?: string) {
  const sources = search.getAll("r");
  const querySource =
    sources.length === 1 ? signupSource(sources[0]) : undefined;
  let source = sources.length ? querySource : cookieSource;
  const labels = creatorCampaign(source);
  const campaign = campaignParameters(search);
  if (labels) {
    if (cookieSource && /^(?:ref|flag)-/u.test(cookieSource)) {
      source = cookieSource;
    } else {
      // Check the raw entries before campaignParameters collapses duplicates.
      const seen = new Set<string>();
      for (const [rawKey, value] of search) {
        const key = rawKey.toLowerCase();
        if (!Object.hasOwn(labels, key)) continue;
        if (seen.has(key) || labels[key as keyof typeof labels] !== value) {
          source = undefined;
          break;
        }
        seen.add(key);
      }
    }
  }
  const creator = creatorCampaign(source);
  const reserved =
    campaign.get("utm_campaign") === "omh_jan27" ||
    campaign.get("utm_medium") === "paid_creator" ||
    sources.some((value) => value.startsWith("sp-j27-"));
  return {
    source,
    remember: querySource && source === querySource,
    campaign: creator
      ? new URLSearchParams(creator)
      : reserved
        ? new URLSearchParams()
        : campaign,
    creator,
  };
}

/** Carry campaigns only through known website navigation, never into external links or assets. */
function campaignLinks(
  html: string,
  campaign: URLSearchParams,
  source?: string,
): string {
  if (!campaign.size) return html;
  const creator = creatorCampaign(source);
  return html
    .split(/(<script\b[^>]*>[\s\S]*?<\/script>)/giu)
    .map((part) => {
      if (/^<script\b/iu.test(part)) return part;
      return part.replace(/<a\b[^>]*>/giu, (tag) =>
        tag.replace(
          /(\s)href=(['"])(.*?)\2/iu,
          (attribute, whitespace: string, quote: string, raw: string) => {
            const href = raw.replaceAll("&amp;", "&");
            if (
              href.startsWith("#") ||
              (!href.startsWith("/") &&
                !href.startsWith(HOME) &&
                !href.startsWith("https://app.ohmyho.st/login"))
            )
              return attribute;
            let target: URL;
            try {
              target = new URL(href, HOME);
            } catch {
              return attribute;
            }
            const portalLogin =
              target.origin === "https://app.ohmyho.st" &&
              target.pathname === "/login";
            // Same-site navigation already carries the source in the referral cookie.
            // Only a direct link to the portal needs its own campaign fields.
            if (creator && (!portalLogin || target.searchParams.has("r")))
              return attribute;
            if (
              !portalLogin &&
              (target.origin !== new URL(HOME).origin ||
                !(
                  WEBSITE_PAGE_PATHS.has(target.pathname) ||
                  ["/", "/login", "/brand", "/api"].includes(target.pathname)
                ))
            )
              return attribute;
            if (portalLogin && source && !target.searchParams.has("r"))
              target.searchParams.set("r", source);
            for (const [key, value] of campaign)
              target.searchParams.set(key, value);
            const updated = href.startsWith("/")
              ? `${target.pathname}${target.search}${target.hash}`
              : target.href;
            const escaped = updated.replaceAll(
              /["&'<>]/gu,
              (character) => ATTRIBUTE_ESCAPES[character] ?? "",
            );
            return `${whitespace}href=${quote}${escaped}${quote}`;
          },
        ),
      );
    })
    .join("");
}

function loginLinks(html: string, attribution: string): string {
  return html.replaceAll(
    /href="(https:\/\/ohmyho\.st)?\/login(\?intent=signup)?"/gu,
    (_, origin: string | undefined, signup: string | undefined) =>
      `href="${origin ?? ""}/login?r=${attribution}${signup ? "&amp;intent=signup" : ""}"`,
  );
}

function signupSourceMeta(source: string): string {
  const escaped = source.replaceAll(
    /["&'<>]/gu,
    (character) => ATTRIBUTE_ESCAPES[character] ?? "",
  );
  const marker = creatorCampaign(source) ? ' data-creator="true"' : "";
  return `<meta name="ohmyhost-signup-source" content="${escaped}"${marker}></head>`;
}

function browserRegionMeta(request: Request): string {
  const cf = (
    request as Request & { cf?: { country?: unknown; continent?: unknown } }
  ).cf;
  let region = "";
  if (
    request.headers.get("sec-fetch-mode") === "navigate" &&
    request.headers.get("sec-fetch-dest") === "document" &&
    typeof cf?.country === "string" &&
    /^[A-Z]{2}$/u.test(cf.country) &&
    cf.country !== "XX"
  ) {
    if (cf.country === "CY" || cf.continent === "EU") region = "eu";
    else if (
      typeof cf.continent === "string" &&
      /^(AF|AN|AS|NA|OC|SA)$/u.test(cf.continent)
    )
      region = "us";
  }
  return `<meta name="ohmyhost-region-hint" content="${region}"></head>`;
}

export default {
  async fetch(
    request: Request,
    env?: {
      ASSETS: { fetch(request: Request): Promise<Response> };
      CONTROL_API?: PublicControlBinding;
      RESEARCH_FILES?: {
        get(key: string, type: "arrayBuffer"): Promise<ArrayBuffer | null>;
        get(key: string, type: "text"): Promise<string | null>;
      };
    },
  ): Promise<Response> {
    const url = new URL(request.url);
    const host = url.hostname;
    const ownHost =
      host === "ohmyho.st" ||
      host === "www.ohmyho.st" ||
      host === "omh.st" ||
      host === "check.omh.st" ||
      host.endsWith(".check.omh.st");
    const headers = new Headers({
      "cache-control": "no-store",
      "strict-transport-security": "max-age=31536000; includeSubDomains",
      "referrer-policy": "no-referrer",
      "x-content-type-options": "nosniff",
      "content-security-policy":
        "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    });
    if (!ownHost || !["https:", "http:"].includes(url.protocol))
      return new Response(null, { status: 404, headers });
    const asOf = Date.now();
    if (
      (host === "ohmyho.st" || host === "www.ohmyho.st") &&
      isUnreleased(url.pathname, asOf)
    )
      return new Response(null, { status: 404, headers });
    if (url.origin === "https://ohmyho.st") {
      const answered = await siteRequestResponse(request, env?.CONTROL_API);
      if (answered) {
        for (const [key, value] of headers)
          if (key !== "content-security-policy")
            answered.headers.set(key, value);
        return request.method === "HEAD"
          ? new Response(null, answered)
          : answered;
      }
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      headers.set("allow", "GET, HEAD");
      return new Response(null, { status: 405, headers });
    }
    if (
      url.origin === "https://ohmyho.st" &&
      url.pathname === "/analytics/conversion-receipt"
    ) {
      headers.set("x-robots-tag", "noindex, nofollow");
      if (url.search) return new Response(null, { status: 404, headers });
      headers.set("content-type", "text/html; charset=utf-8");
      headers.set(
        "content-security-policy",
        `default-src 'none'; script-src 'sha256-${CONVERSION_RECEIPT_HASH}' https://www.googletagmanager.com; connect-src https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com; img-src https://www.google-analytics.com https://region1.google-analytics.com; base-uri 'none'; form-action 'none'; frame-ancestors https://app.ohmyho.st`,
      );
      const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>ohmyho.st</title></head><body><script>${CONVERSION_RECEIPT_SCRIPT}</script></body></html>`;
      return new Response(request.method === "HEAD" ? null : html, { headers });
    }
    if (
      host === "www.ohmyho.st" ||
      (host === "ohmyho.st" && url.protocol === "http:")
    ) {
      const target = new URL(HOME);
      target.pathname = url.pathname;
      target.search = url.search;
      headers.set("location", target.href);
      return new Response(null, { status: 308, headers });
    }
    const withoutSlash = url.pathname.replace(/\/+$/u, "");
    const wantsMarkdown = prefersMarkdown(request.headers.get("accept"));
    const replacement =
      host === "ohmyho.st" && studyRedirect(withoutSlash, wantsMarkdown);
    if (replacement) {
      const target = new URL(url);
      target.pathname = replacement;
      headers.set("location", target.href);
      headers.set("vary", "Accept");
      return new Response(null, { status: 308, headers });
    }
    if (host === "ohmyho.st" && withoutSlash === "/chatgpt-plugin") {
      headers.set(
        "location",
        "https://chatgpt.com/plugins/plugin_asdk_app_6ac65badeff48191b585ba035bb78f6b",
      );
      return new Response(null, { status: 302, headers });
    }
    if (
      host === "ohmyho.st" &&
      withoutSlash &&
      withoutSlash !== url.pathname &&
      WEBSITE_PAGE_PATHS.has(withoutSlash)
    ) {
      const target = new URL(url);
      target.pathname = withoutSlash;
      headers.set("location", target.href);
      return new Response(null, { status: 308, headers });
    }
    let cookieSource: string | undefined;
    try {
      const value = request.headers
        .get("cookie")
        ?.split(";")
        .map((item) => item.trim())
        .find((item) => item.startsWith("omh_referral="));
      if (value)
        cookieSource = signupSource(
          decodeURIComponent(value.slice("omh_referral=".length)),
        );
    } catch {
      /* Ignore malformed optional attribution cookies. */
    }
    const { source, remember, campaign, creator } = resolveCampaign(
      url.searchParams,
      cookieSource,
    );
    // Signup is open: the source is attribution only, so it never hides or unlocks anything.
    const attribution =
      source !== undefined && SHELL_SAFE_SOURCE.test(source)
        ? source
        : undefined;
    const contentPage =
      ["/", "/brand", "/api", "/login"].includes(url.pathname) ||
      url.pathname === "/docs.md" ||
      url.pathname === "/docs" ||
      url.pathname.startsWith("/docs/") ||
      WEBSITE_PAGE_PATHS.has(url.pathname);
    if (
      host === "ohmyho.st" &&
      url.protocol === "https:" &&
      contentPage &&
      remember &&
      source
    ) {
      headers.set(
        "set-cookie",
        `omh_referral=${encodeURIComponent(source)}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000`,
      );
    }
    if (
      url.pathname === "/0.sh" &&
      (host === "omh.st" || host === "ohmyho.st")
    ) {
      if (url.protocol !== "https:") {
        headers.set("location", "https://omh.st/0.sh");
        return new Response(null, { status: 308, headers });
      }
      headers.set("content-type", "text/x-shellscript; charset=utf-8");
      if (!env?.ASSETS)
        return new Response(
          request.method === "HEAD" ? null : "Installer unavailable.",
          {
            status: 503,
            headers,
          },
        );
      const script = await env.ASSETS.fetch(new Request(`${HOME}pages/0.sh`));
      if (!script.ok)
        return new Response(null, { status: script.status, headers });
      const text = (await script.text()).replace(
        "set -euo pipefail",
        `set -euo pipefail\nOHMYHOST_SIGNUP_SOURCE='${attribution ?? ""}'`,
      );
      return new Response(request.method === "HEAD" ? null : text, { headers });
    }
    if (host !== "ohmyho.st" || url.protocol !== "https:") {
      const referralHost = host === "omh.st" || host === "check.omh.st";
      headers.set(
        "location",
        referralHost && source !== undefined
          ? `${HOME}?r=${encodeURIComponent(source)}`
          : HOME,
      );
      return new Response(null, { status: 302, headers });
    }
    if (url.pathname === "/.well-known/openai-apps-challenge") {
      headers.set("content-type", "text/plain; charset=utf-8");
      if (!env?.ASSETS) return new Response(null, { status: 503, headers });
      const asset = await env.ASSETS.fetch(
        new Request(`${HOME.slice(0, -1)}${url.pathname}`, {
          method: request.method,
        }),
      );
      return new Response(
        request.method === "HEAD" || !asset.ok ? null : asset.body,
        { status: asset.status, headers },
      );
    }
    if (url.pathname === "/research/vibe-coding-study-2027.pdf") {
      const file = await env?.RESEARCH_FILES?.get(
        "vibe-coding-study-2027.pdf",
        "arrayBuffer",
      );
      if (!file) return new Response(null, { status: 503, headers });
      headers.set("content-type", "application/pdf");
      headers.set("content-length", String(file.byteLength));
      headers.set(
        "content-disposition",
        'attachment; filename="vibe-coding-study-2027.pdf"',
      );
      headers.set("cache-control", "public, max-age=0, must-revalidate");
      return new Response(request.method === "HEAD" ? null : file, { headers });
    }
    const launchMedia = LAUNCH_MEDIA.get(url.pathname);
    if (
      launchMedia ||
      url.pathname === "/review/2026-10-08/ohmyhost-review.mp4" ||
      url.pathname === "/review/2026-10-08/ohmyhost-review-v2.mp4" ||
      url.pathname === "/review/2026-10-08/ohmyhost-review-v3.mp4"
    ) {
      if (!env?.ASSETS) return new Response(null, { status: 503, headers });
      const assetHeaders = new Headers();
      for (const name of ["range", "if-range", "if-none-match"]) {
        const value = request.headers.get(name);
        if (value !== null) assetHeaders.set(name, value);
      }
      const asset = await env.ASSETS.fetch(
        new Request(`${HOME.slice(0, -1)}${url.pathname}`, {
          method: request.method,
          headers: assetHeaders,
        }),
      );
      const response = new Response(
        request.method === "HEAD" ? null : asset.body,
        asset,
      );
      for (const [name, value] of headers) response.headers.set(name, value);
      if (response.ok || response.status === 304) {
        response.headers.set("content-type", launchMedia?.type ?? "video/mp4");
        response.headers.set(
          "cache-control",
          launchMedia
            ? "public, max-age=86400"
            : "public, max-age=31536000, immutable",
        );
        response.headers.set(
          "content-security-policy",
          "default-src 'none'; media-src 'self'; base-uri 'none'; frame-ancestors 'none'",
        );
        if (launchMedia?.type === "video/mp4")
          return playableFilm(request, response, launchMedia.size);
      }
      return response;
    }
    const indexNowKey = websiteIndexNowKey(url.pathname);
    if (indexNowKey) {
      headers.set("content-type", "text/plain; charset=utf-8");
      headers.set("cache-control", "public, max-age=86400");
      return new Response(request.method === "HEAD" ? null : indexNowKey, {
        headers,
      });
    }
    if (url.pathname === "/robots.txt") {
      headers.set("content-type", "text/plain; charset=utf-8");
      headers.set("cache-control", "public, max-age=3600");
      return new Response(request.method === "HEAD" ? null : ROBOTS, {
        headers,
      });
    }
    if (url.pathname === "/sitemap.xml") {
      headers.set("content-type", "application/xml; charset=utf-8");
      headers.set(
        "cache-control",
        `public, max-age=${publicationCacheSeconds(asOf, 3600)}`,
      );
      return new Response(
        request.method === "HEAD"
          ? null
          : `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${sitemapEntries(
              asOf,
            )
              .map(
                ({ path, lastmod }) =>
                  `<url><loc>https://ohmyho.st${path}</loc><lastmod>${lastmod}</lastmod></url>`,
              )
              .join("")}</urlset>`,
        { headers },
      );
    }
    if (url.pathname === "/login") {
      const target = new URL("https://app.ohmyho.st/login");
      if (attribution) target.searchParams.set("r", attribution);
      const intents = url.searchParams.getAll("intent");
      if (intents.length === 1 && intents[0] === "signup")
        target.searchParams.set("intent", "signup");
      if (creator) {
        for (const [key, value] of campaign)
          target.searchParams.set(key, value);
      } else {
        appendPaidCampaign(url.searchParams, target.searchParams);
      }
      headers.set("location", target.href);
      return new Response(null, { status: 302, headers });
    }
    const redirect = documentationRedirect(url.pathname, wantsMarkdown);
    if (redirect) {
      headers.set("location", redirect);
      headers.set("vary", "Accept");
      return new Response(null, { status: 308, headers });
    }
    const documentPath =
      wantsMarkdown && WEBSITE_PAGE_PATHS.has(url.pathname)
        ? `${url.pathname}.md`
        : url.pathname;
    const privateBodyKey = PRIVATE_ARTICLE_BODIES.get(
      documentPath.replace(/\.md$/u, ""),
    );
    let privateMarkdown: string | undefined;
    if (privateBodyKey) {
      try {
        privateMarkdown =
          (await env?.RESEARCH_FILES?.get(privateBodyKey, "text")) ?? undefined;
      } catch {
        // Missing storage or an unreadable edition must never publish the build-time abstract.
      }
      if (!privateMarkdown?.trim())
        return new Response(null, { status: 503, headers });
    }
    const document = customerDocument(documentPath, asOf, privateMarkdown);
    if (document) {
      let documentText = document.text;
      if (attribution) documentText = loginLinks(documentText, attribution);
      if (document.type.startsWith("text/html")) {
        documentText = campaignLinks(documentText, campaign, attribution);
        documentText = documentText.replace(
          "</head>",
          () => `${OPENAI_CONVERSION_TAG}</head>`,
        );
        const hashes = [];
        for (const script of documentText.matchAll(
          /<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gu,
        )) {
          const hash = new Uint8Array(
            await crypto.subtle.digest(
              "SHA-256",
              new TextEncoder().encode(script[1] ?? ""),
            ),
          );
          hashes.push(`'sha256-${btoa(String.fromCharCode(...hash))}'`);
        }
        headers.set(
          "content-security-policy",
          `default-src 'none'; script-src 'self' https://www.googletagmanager.com https://bzrcdn.openai.com ${hashes.join(" ")}; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com https://bzr.openai.com; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`,
        );
        if (documentPath === "/von-thomas")
          headers.set(
            "content-security-policy",
            `${headers.get("content-security-policy")}; frame-src https://tally.so`,
          );
        if (source)
          documentText = documentText.replace("</head>", () =>
            signupSourceMeta(source),
          );
        documentText = documentText.replace("</head>", () =>
          browserRegionMeta(request),
        );
      }
      headers.set("content-type", document.type);
      headers.set("vary", "Accept");
      if (document.type.startsWith("text/html"))
        headers.set(
          "link",
          `<${url.pathname}.md>; rel="alternate"; type="text/markdown"`,
        );
      const canonicalPath = documentPath.endsWith(".md")
        ? documentPath.slice(0, -3)
        : documentPath;
      if (WEBSITE_PAGE_PATHS.has(canonicalPath))
        return editorialResponse(
          request,
          documentText,
          headers,
          canonicalPath,
          asOf,
        );
      if (document.type.startsWith("text/markdown"))
        headers.set("x-robots-tag", "noindex, follow");
      return new Response(request.method === "HEAD" ? null : documentText, {
        headers,
      });
    }
    if (isClientDownload(url.pathname)) {
      if (!env?.ASSETS)
        return new Response("Client release is unavailable.", {
          status: 503,
          headers,
        });
      const asset = await env.ASSETS.fetch(
        new Request(`${HOME.slice(0, -1)}${url.pathname}`, {
          method: request.method,
        }),
      );
      const response = new Response(asset.body, asset);
      for (const [name, value] of headers) response.headers.set(name, value);
      if (response.ok)
        response.headers.set(
          "cache-control",
          "public, max-age=31536000, immutable",
        );
      return response;
    }
    if (url.pathname === "/favicon.svg") {
      headers.set("content-type", "image/svg+xml");
      headers.set("cache-control", "public, max-age=86400");
      return new Response(request.method === "HEAD" ? null : SITE_ICON, {
        headers,
      });
    }
    const pages: Record<string, string> = {
      "/": "home.html",
      "/og.png": "og.png",
      "/logo.png": "logo.png",
      "/favicon.ico": "brand-assets/favicon.ico",
      "/apple-touch-icon.png": "brand-assets/apple-touch-icon.png",
      ...Object.fromEntries(
        BRAND_ASSET_FILES.map((file) => [
          `/brand/assets/${file}`,
          `brand-assets/${file}`,
        ]),
      ),
      "/index.md": "index.md",
      "/brand": "brand.html",
      "/brand.md": "brand.md",
      "/api/openapi.yaml": "openapi.yaml",
      "/api/openapi.json": "openapi.json",
    };
    const markdownPath =
      url.pathname === "/" ? "/index.md" : `${url.pathname}.md`;
    const selected =
      wantsMarkdown && pages[markdownPath] ? markdownPath : url.pathname;
    const page = pages[selected];
    const logo =
      /^\/logos\/(?:astro|composio|github|make|n8n|nextjs|postgres|react|tanstack|vite|zapier|betterauth|workos|gdrive|s3|r2)\.svg$/u.test(
        url.pathname,
      );
    const font = /^\/fonts\/[a-f0-9]{16}\.ttf$/u.test(url.pathname);
    const social = /^\/og\/[a-z0-9-]+\.png$/u.test(url.pathname);
    // Article illustrations, rendered from the SVG sources next to their post.
    const illustration = /^\/images\/[a-z0-9-]+\.png$/u.test(url.pathname);
    // Owner-supplied screenshots retain their original pixels and dimensions.
    const screenshot = /^\/shots\/[a-z0-9-]+\.png$/u.test(url.pathname);
    const hero = /^\/images\/[a-z0-9-]+\.webp$/u.test(url.pathname);
    const image = social || illustration || screenshot || hero;
    if (!page && !logo && !font && !image) {
      const apiRequest = url.pathname.startsWith("/v1/");
      headers.set(
        "content-type",
        apiRequest
          ? "application/problem+json"
          : "text/markdown; charset=utf-8",
      );
      const body = apiRequest
        ? JSON.stringify({
            type: "https://ohmyho.st/api/errors/resource-not-found",
            title: "Resource not found",
            status: 404,
            code: "resource_not_found",
            detail:
              "The product API base is https://app.ohmyho.st/v1. Read https://ohmyho.st/api/openapi.json.",
          })
        : "# Page not found\n\nRead [llms.txt](https://ohmyho.st/llms.txt), the [documentation index](https://docs.ohmyho.st/llms.txt), or [OpenAPI](https://ohmyho.st/api/openapi.json).\n";
      return new Response(request.method === "HEAD" ? null : body, {
        status: 404,
        headers,
      });
    }
    if (!env?.ASSETS)
      return new Response(
        request.method === "HEAD" ? null : "Page is unavailable.",
        {
          status: 503,
          headers,
        },
      );
    // Both share URLs serve the same card. The new path refreshes cached link previews.
    if (url.pathname === HOME_IMAGE_PATH) url.pathname = "/og/home.png";
    const asset = await env.ASSETS.fetch(
      new Request(
        `${HOME.slice(0, -1)}${logo || font || image ? url.pathname : `/pages/${page}`}`,
      ),
    );
    if (!asset.ok) return new Response(null, { status: asset.status, headers });
    if (page?.endsWith(".png") || page?.endsWith(".ico") || font || image) {
      headers.set(
        "content-type",
        font
          ? "font/ttf"
          : page?.endsWith(".ico")
            ? "image/x-icon"
            : hero
              ? "image/webp"
              : "image/png",
      );
      if (font) headers.set("access-control-allow-origin", "*");
      headers.set(
        "cache-control",
        font ? "public, max-age=31536000, immutable" : "public, max-age=86400",
      );
      return new Response(request.method === "HEAD" ? null : asset.body, {
        headers,
      });
    }
    let body = await asset.text();
    const type =
      logo || page?.endsWith(".svg")
        ? "image/svg+xml"
        : page?.endsWith(".md")
          ? "text/markdown; charset=utf-8"
          : page?.endsWith(".yaml")
            ? "application/yaml; charset=utf-8"
            : page?.endsWith(".json")
              ? "application/json; charset=utf-8"
              : "text/html; charset=utf-8";
    if (type === "image/svg+xml")
      headers.set("cache-control", "public, max-age=86400");
    if (type.startsWith("text/html")) {
      if (attribution) body = loginLinks(body, attribution);
      body = campaignLinks(body, campaign, attribution);
      if (page !== "brand.html")
        body = body.replace("</head>", () => `${OPENAI_CONVERSION_TAG}</head>`);
      const hashes: string[] = [];
      for (const script of body.matchAll(
        /<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gu,
      )) {
        const hash = new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(script[1] ?? ""),
          ),
        );
        hashes.push(`'sha256-${btoa(String.fromCharCode(...hash))}'`);
      }
      headers.set(
        "content-security-policy",
        `default-src 'none'; script-src 'self' https://www.googletagmanager.com https://bzrcdn.openai.com ${hashes.join(" ")}; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' data:; ${page === "home.html" ? "media-src 'self'; " : ""}connect-src 'self' https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com https://bzr.openai.com; worker-src blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      );
      headers.set(
        "link",
        page === "brand.html"
          ? // The approved /brand artifact is hash-locked and has no canonical tag of its own.
            `<https://ohmyho.st/brand>; rel="canonical", <${markdownPath}>; rel="alternate"; type="text/markdown"`
          : `<${markdownPath}>; rel="alternate"; type="text/markdown"`,
      );
      if (source)
        body = body.replace("</head>", () => signupSourceMeta(source));
      body = body.replace("</head>", () => browserRegionMeta(request));
    }
    headers.set("content-type", type);
    headers.set("vary", "Accept");
    const canonicalPath =
      selected === "/index.md" ? "/" : selected.replace(/\.md$/u, "");
    if (WEBSITE_PAGE_PATHS.has(canonicalPath))
      return editorialResponse(request, body, headers, canonicalPath);
    return new Response(request.method === "HEAD" ? null : body, { headers });
  },
};
