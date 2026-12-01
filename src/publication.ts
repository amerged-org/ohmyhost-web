import { BLOG_POSTS, CONTENT_PAGE_LIST } from "./pages/index.js";
import { schemaDate } from "./site-identity.js";

// A dated paragraph can link to another scheduled page or to a later publication elsewhere.
const datedParagraph =
  /<!-- publish-at: (\S+) -->\r?\n([\s\S]*?)\r?\n<!-- end-publish-at -->/gu;
const routeRelease = new Map<string, number>();
const transitions = new Set<number>();
const studyPath = "/blog/vibe-coding-2027-evidence-and-outlook";
const legacyStudyPath = "/blog/vibe-coding-study-2027";
const legacyStudyCover = "/og/blog-vibe-coding-study-2027.png";
for (const post of BLOG_POSTS) {
  const at = Date.parse(schemaDate(post.published ?? post.modified));
  transitions.add(at);
  routeRelease.set(post.path, at);
  if (post.ogImage) routeRelease.set(post.ogImage, at);
}
// Former entry points and the report share the canonical article's release instant.
const studyRelease = routeRelease.get(studyPath) ?? Number.POSITIVE_INFINITY;
for (const path of [
  legacyStudyPath,
  legacyStudyCover,
  "/research/vibe-coding-study-2027.pdf",
])
  routeRelease.set(path, studyRelease);

for (const page of CONTENT_PAGE_LIST)
  for (const block of page.markdown.matchAll(datedParagraph))
    transitions.add(Date.parse(schemaDate(block[1] ?? "")));
const orderedTransitions = [...transitions].sort((a, b) => a - b);

export function isUnreleased(path: string, asOf: number): boolean {
  const key = path.replace(/\/+$/u, "").replace(/\.md$/u, "");
  return (routeRelease.get(key) ?? -Infinity) > asOf;
}

/** Redirect superseded study addresses only after the release gate has allowed the request. */
export function studyRedirect(path: string, markdown: boolean): string | null {
  if (path === legacyStudyCover)
    return "/og/blog-vibe-coding-2027-evidence-and-outlook.png";
  if (path === legacyStudyPath || path === `${legacyStudyPath}.md`)
    return markdown || path.endsWith(".md") ? `${studyPath}.md` : studyPath;
  return null;
}

export function visibleBlogPosts(asOf: number) {
  return BLOG_POSTS.filter((post) => !isUnreleased(post.path, asOf));
}

export function releaseMarkdown(markdown: string, asOf: number): string {
  return markdown.replace(datedParagraph, (_, at: string, body: string) =>
    Date.parse(at) <= asOf ? body : "",
  );
}

/** A cached representation must expire by the next editorial change. */
export function publicationCacheSeconds(asOf: number, maximum: number): number {
  const next = orderedTransitions.find((instant) => instant > asOf);
  return next === undefined
    ? maximum
    : Math.min(maximum, Math.floor((next - asOf) / 1000));
}
