/** The project notice shares the site frame, with room for a portrait and the sebmer.com form. */
export const VON_THOMAS_CSS = `
.docs-content .document-hero { padding: clamp(20px, 3vw, 36px); }
.docs-content .document-hero h1 { max-width: none; font-size: clamp(32px, 4.5vw, 54px); }
.docs-content .document-hero .crumbs { margin-bottom: 14px; }
.document-hero .notice-actions { display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 24px; margin-top: 12px; }
.docs-content .notice-actions > a { color: white; }
.notice-actions > a { display: inline-flex; align-items: center; min-height: 44px; }
.notice-actions summary { font-size: 14px; cursor: pointer; padding: 10px 0; }
.notice-actions details[open] { width: 100%; }
.docs-content .document-byline { margin-block: 12px; }
.docs-content .document-body p { color: color-mix(in srgb, var(--foreground) 47%, var(--muted-foreground)); }
.document-body { max-width: 930px; }
.catering-notice {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 36%;
  column-gap: clamp(24px, 5vw, 66px);
  align-items: start;
  grid-template-rows: auto 1fr;
  font-size: 17px;
}
.catering-notice .notice-lead { font-size: clamp(21px, 2.2vw, 26px); line-height: 1.35; margin-top: 0; text-wrap: pretty; }
.catering-notice img { grid-area: 1 / 2 / 3 / 3; width: 100%; border-radius: 14px; }
.catering-notice summary { cursor: pointer; padding: 10px 0; width: fit-content; }
#kontakt { padding: 0; max-width: 680px; margin: 48px auto 0; border-top: 1px solid var(--border); scroll-margin-top: 90px; }
#kontakt iframe { display: block; margin-top: 22px; background: #000; color-scheme: dark; border: 1px solid var(--border); border-radius: 14px; padding: 18px; }
#kontakt a { font-size: 14px; }
@media (max-width: 680px) {
  ohmyhost-flag { display: none; }
  .catering-notice { grid-template-columns: 1fr; grid-template-rows: auto; gap: 6px; }
  .catering-notice img { grid-area: 2 / 1; aspect-ratio: 5 / 4; object-fit: cover; object-position: 50% 40%; }
  #kontakt { margin-top: 28px; }
  #kontakt iframe { height: 800px; padding: 16px; }
}
`;
