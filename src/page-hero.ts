/** Decorative gradient used by related pages under one descriptive, cacheable URL. */
export function heroImage(path: string): string {
  const section = path.split("/")[1];
  let image = "cloud-platform-deep-blue";
  if (section === "blog" || section === "from") {
    image = "hosting-guides-midnight-tide";
  } else if (
    ["for", "frameworks", "brand", "open-source"].includes(section ?? "")
  ) {
    image = "developer-resources-emerald-current";
  }
  return `<img class="page-hero-image" src="/images/${image}.webp" width="1600" height="640" alt="" fetchpriority="high">`;
}

export function markdownLink(path: string): string {
  const mirror = path === "/" ? "/index" : path;
  const href = mirror.split("/").map(encodeURIComponent).join("/") + ".md";
  return `<a class="page-markdown-link" href="${href}" type="text/markdown">View Markdown</a>`;
}

export const PAGE_HERO_CSS = `
.page-hero {
  position: relative;
  isolation: isolate;
  color: #fff;
  background-color: #091c2c;
}
.page-hero > .page-hero-image,
.page-hero::before {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  pointer-events: none;
}
.page-hero > .page-hero-image {
  z-index: -2;
  display: block;
  object-fit: cover;
}
.page-hero::before {
  content: "";
  z-index: -1;
  background: linear-gradient(90deg, rgb(3 14 29 / 74%), rgb(3 14 29 / 34%));
}
.page-hero .page-markdown-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 8px 18px;
  border: 1px solid rgb(255 255 255 / 62%);
  border-radius: 999px;
  background: #0a1c2a;
  color: #fff;
  font: 500 14px/1.35 var(--sans, sans-serif);
  text-decoration: none;
}
.page-hero .page-markdown-link:hover {
  color: #0a1c2a;
  background: #fff;
}
.page-hero :focus-visible {
  outline: 2px solid #fff;
  outline-offset: 3px;
}
`;
