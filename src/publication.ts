import { BLOG_POSTS, CONTENT_PAGE_LIST } from "./pages/index.js";
import { schemaDate } from "./site-identity.js";

// A dated paragraph can link to another scheduled page or to a later publication elsewhere.
const datedParagraph =
  /<!-- publish-at: (\S+) -->\r?\n([\s\S]*?)\r?\n<!-- end-publish-at -->/gu;
const routeRelease = new Map<string, number>();
const transitions = new Set<number>();
for (const post of BLOG_POSTS) {
  const at = Date.parse(schemaDate(post.published ?? post.modified));
  transitions.add(at);
  routeRelease.set(post.path, at);
  if (post.ogImage) routeRelease.set(post.ogImage, at);
}
for (const page of CONTENT_PAGE_LIST)
  for (const block of page.markdown.matchAll(datedParagraph))
    transitions.add(Date.parse(schemaDate(block[1] ?? "")));
const orderedTransitions = [...transitions].sort((a, b) => a - b);

export function isUnreleased(path: string, asOf: number): boolean {
  const key = path.replace(/\/+$/u, "").replace(/\.md$/u, "");
  return (routeRelease.get(key) ?? -Infinity) > asOf;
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
