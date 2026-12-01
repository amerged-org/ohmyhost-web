const motifs = [
  "cobalt-jade-inlet",
  "seaglass-teal-current",
  "ultramarine-copper-fold",
  "midnight-blue-apricot",
  "crimson-blood-orange",
  "amber-honey-current",
  "azure-cyan-shallows",
  "indigo-vermilion-current",
  "deep-petrol-ember",
  "scarlet-tangerine-gold",
  "blaue-falte",
  "gezeiten-malachit",
] as const;

const featuredMotifs: Readonly<Record<string, (typeof motifs)[number]>> = {
  "/": "midnight-blue-apricot",
  "/blog": "crimson-blood-orange",
  "/pricing": "scarlet-tangerine-gold",
  "/from/lovable": "blaue-falte",
  "/about": "gezeiten-malachit",
};

/** Unassigned pages keep the same motif across requests and when other pages are published. */
export function heroImage(path: string): string {
  let motif = featuredMotifs[path];
  if (!motif) {
    let hash = 0;
    for (const character of path)
      hash = (hash * 33 + character.charCodeAt(0)) >>> 0;
    motif = motifs[hash % motifs.length] ?? motifs[0];
  }
  return `<img class="page-hero-image" src="/images/ohmyhost-hero-${motif}.webp" width="1600" height="640" alt="" fetchpriority="high">`;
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
  background: linear-gradient(90deg, rgb(0 0 0 / 60%) 0 68%, rgb(0 0 0 / 55%) 83%, rgb(0 0 0 / 12%));
}
@media (max-width: 760px) {
  .page-hero::before { background: rgb(0 0 0 / 60%); }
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
