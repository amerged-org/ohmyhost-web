import { heroImage, markdownLink } from "../src/page-hero.ts";

const staticHeroStyles = `<style>
  .static-hero {
    overflow: hidden;
    border-radius: 18px;
    background: #071523;
  }
  .static-hero-content { padding: clamp(24px, 5vw, 56px) clamp(20px, 4vw, 44px); }
  .static-hero h1 { color: #f5fafb; background: none; }
  .static-hero .lede, .static-hero .eyebrow { color: #d3e2e8; }
  .static-hero .lede { margin-block: 16px 0; }
  .static-hero .page-markdown-link { margin-top: 20px; }
  .brand-intro .lede { max-width: 62ch; }
  main.wrap > header:has(.home-intro) { padding-top: clamp(16px, 3vw, 32px); }
  @media (max-width: 480px) {
    .static-hero { border-radius: 12px; }
    .static-hero h1 { overflow-wrap: anywhere; }
  }
</style>`;

/** Place the existing heading and lead over the same artwork used on content pages. */
export function applyStaticPageHero(name, html) {
  const home = name === "home";
  const path = home ? "/" : "/brand";
  const intro = home
    ? /(<header>\s*)(<p class="eyebrow\b[^>]*>[\s\S]*?<p class="lede\b[^>]*>[\s\S]*?<\/p>)/u
    : /(<main class="main">\s*)(<h1\b[^>]*>[\s\S]*?<p class="lede"[^>]*>[\s\S]*?<\/p>)/u;
  if (!intro.test(html))
    throw new Error(`Missing hero in the ${name} template`);
  return html
    .replace("</head>", `${staticHeroStyles}</head>`)
    .replace(
      intro,
      (_match, opening, content) =>
        `${opening}<div class="page-hero static-hero ${home ? "home-intro" : "brand-intro"}">${heroImage(path)}<div class="static-hero-content">${content}\n${markdownLink(path)}</div></div>`,
    );
}
