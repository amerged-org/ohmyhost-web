import { heroImage, markdownLink } from "../src/page-hero.ts";

const staticHeroStyles = `<style>
  .static-hero {
    overflow: hidden;
    border-radius: 18px;
    background: #071523;
  }
  .static-hero-content { padding: clamp(24px, 5vw, 56px) clamp(20px, 4vw, 44px); }
  .static-hero h1 { color: #f5fafb; background: none; }
  .static-hero .lede, .static-hero .eyebrow { color: #f0f5f7; }
  .static-hero .lede { margin-block: 16px 0; }
  .static-hero .page-markdown-link { margin-top: 20px; }
  .brand-intro .lede { max-width: 62ch; }
  @media (max-width: 480px) {
    .static-hero { border-radius: 12px; }
    .static-hero h1 { overflow-wrap: anywhere; }
  }
</style>`;

/** Place the brand guide's heading and lead over its artwork. */
export function applyBrandHero(html) {
  const intro =
    /(<main class="main">\s*)(<h1\b[^>]*>[\s\S]*?<p class="lede"[^>]*>[\s\S]*?<\/p>)/u;
  if (!intro.test(html)) throw new Error("Missing hero in the brand template");
  return html
    .replace("</head>", `${staticHeroStyles}</head>`)
    .replace(
      intro,
      (_match, opening, content) =>
        `${opening}<div class="page-hero static-hero brand-intro">${heroImage("/brand")}<div class="static-hero-content">${content}\n${markdownLink("/brand")}</div></div>`,
    );
}
