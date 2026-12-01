/**
 * One booking (account-elevation WP2, 1 Dec 2026), on the WP1 parts: the slim hero band (back link, treatment,
 * when line, status chip, countdown), ONE card with the four facts (`.cw-dl--4`) and the actions in two rows, and
 * the policy card holding Cancel booking. On a phone (below 1024) the ONE primary rides in a bar pinned to the
 * bottom edge: the only fixed element besides the toast (D3), so nothing above it may carry a transform.
 *
 * The sheets (native <dialog>) are in styles/dialogs.ts. Colour = `--cw-acct2-*` tokens only.
 */
const A = (name) => `var(--cw-acct2-${name})`;
const MIX = (name, pct) => `color-mix(in srgb, var(--cw-acct2-${name}) ${pct}%, transparent)`;
export const PORTAL_BOOKING_CSS = `
/* ── Hero: back link (and the brand, when another brand's) above the treatment ── */
.carisma-portal[data-cw-portal="booking"] .cw-hero__text { display: flex; flex-direction: column; }
.carisma-portal .cw-bk-crumbs { order: -1; display: flex; flex-wrap: wrap; align-items: center; gap: 0 16px; margin: -10px 0 0 -4px; }
.carisma-portal .cw-bk-crumbs + .cw-pills { margin-top: 20px; }
.carisma-portal[data-cw-portal="booking"] .cw-hero__text > .cw-title { margin-top: 2px; }
.carisma-portal[data-cw-portal="booking"] .cw-hero__text > .cw-rule { margin-bottom: 14px; }
.carisma-portal .cw-back {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  padding: 0 6px 0 4px;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 500;
  color: ${A("text")};
}
.carisma-portal .cw-back .cw-icon { transition: transform 300ms var(--cw-soft); }
.carisma-portal .cw-back:hover .cw-icon { transform: translateX(-3px); }
.carisma-portal .cw-back:hover span { text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 1px; }
.carisma-portal .cw-bk-brand { color: ${A("text")}; }
.carisma-portal[data-cw-portal="booking"] .cw-pill > .cw-icon { width: 16px; height: 16px; color: ${A("text")}; }

/* ── Layout ──────────────────────────────────────────────────────────── */
.carisma-portal .cw-bk { display: flex; flex-direction: column; gap: 44px; }

/* ── The card: four facts, then the actions under a hairline ────────── */
.carisma-portal .cw-bk-facts dd { font-size: 19px; }
.carisma-portal .cw-bk-facts > div > :is(.cw-sub, .cw-fine, .cw-tlink, .cw-bk-money__chips) { display: flex; margin-top: 6px; }
.carisma-portal .cw-bk-facts .cw-tlink { min-height: 36px; margin-top: 4px; gap: 6px; }
.carisma-portal .cw-bk-facts .cw-tlink .cw-icon { width: 14px; height: 14px; }
.carisma-portal .cw-bk-facts > div > .cw-bk-money__chips { margin-top: 10px; }
.carisma-portal .cw-bk-money__row { justify-content: space-between; gap: 12px; max-width: 220px; }
.carisma-portal .cw-bk-money__row.is-muted { color: ${A("muted")}; }
.carisma-portal .cw-bk-money__due-amount { color: ${A("due")}; }
.carisma-portal .cw-bk-money__free { font-size: 16px; font-weight: 400; color: ${A("body")}; }
.carisma-portal .cw-bk-treats { margin-top: 20px; }
.carisma-portal .cw-bk-treats .cw-label { margin-right: 8px; }

.carisma-portal .cw-bk-actions {
  display: grid;
  gap: 14px;
  margin-top: 28px;
  padding-top: 24px;
  box-shadow: inset 0 1px 0 ${A("hair")};
}
.carisma-portal .cw-bk-actions__main { gap: 12px; }
.carisma-portal .cw-bk-quiet { display: flex; flex-wrap: wrap; align-items: center; gap: 0 26px; }
/* Add to calendar / the wallets: text links in the brand's text colour (the canvas's .tlink). */
.carisma-portal .cw-bk-quiet .cw-bk-quiet__item:not(.cw-btn--danger) {
  padding: 0;
  font-weight: 500;
  color: ${A("text")};
  text-decoration: none;
}
.carisma-portal .cw-bk-quiet .cw-bk-quiet__item:not(.cw-btn--danger):hover { color: ${A("deep")}; text-decoration: underline; }
.carisma-portal .cw-bk-quiet__cancel { margin-left: auto; }
.carisma-portal .cw-bk-actions .cw-reason { margin-top: 2px; }
.carisma-portal .cw-bk-deadline { color: ${A("ink")}; }

/* ── Policy card: the lead, the brand's sentence, Cancel booking ─────── */
.carisma-portal .cw-bk-policy__lead { font-size: 17px; line-height: 1.4; font-weight: 500; color: ${A("ink")}; }
.carisma-portal .cw-bk-policy__text { margin-top: 8px; font-size: 15px; line-height: 1.55; color: ${A("muted")}; max-width: 640px; }
.carisma-portal .cw-bk-policy__actions { margin-top: 22px; }
.carisma-portal .cw-bk-cancel { color: ${A("bad")}; box-shadow: inset 0 0 0 1.5px ${MIX("bad", 35)}; }
.carisma-portal .cw-bk-cancel:hover { color: ${A("bad")}; box-shadow: inset 0 0 0 1.5px ${A("bad")}; }

/* ── Skeleton ────────────────────────────────────────────────────────── */
.carisma-portal .cw-bk-skel { display: grid; gap: 28px; }
.carisma-portal .cw-bk-skel__facts { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px; }

/* The primary sits in the action row on a desk ... */
@media (min-width: 1024px) {
  .carisma-portal .cw-bk-cta { display: contents; }
}

/* ... and below a desk rides in a bar pinned to the bottom edge. */
@media (max-width: 1023.98px) {
  .carisma-portal .cw-bk.has-cta { padding-bottom: 76px; }
  .carisma-portal .cw-bk-cta {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 60;
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px));
    background: color-mix(in srgb, var(--cw-acct2-g1) 92%, transparent);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    box-shadow: inset 0 1px 0 ${A("hair")};
    animation: cw-dock-in 420ms var(--cw-ease) both;
  }
  .carisma-portal .cw-bk-cta .cw-btn { display: flex; width: 100%; max-width: 560px; margin: 0 auto; }
  .carisma-portal[data-cw-portal="booking"] .cw-status { bottom: calc(96px + env(safe-area-inset-bottom, 0px)); }
}
@keyframes cw-dock-in { from { transform: translateY(100%); } to { transform: none; } }

@media (max-width: 760px) {
  /* WP7: "Directions" (36 px) reaches a 44 px tap box on a phone (transparent; no change to the look). */
  .carisma-portal .cw-bk-where__map { position: relative; }
  .carisma-portal .cw-bk-where__map::after { content: ""; position: absolute; inset: -4px 0; }
  .carisma-portal .cw-bk { gap: 32px; }
  .carisma-portal .cw-bk-facts dd { font-size: 18px; }
  .carisma-portal .cw-bk-quiet { flex-direction: column; align-items: flex-start; }
  .carisma-portal .cw-bk-quiet__cancel { margin-left: 0; }
  .carisma-portal .cw-bk-skel__facts { grid-template-columns: minmax(0, 1fr); }
}

/* ── Toast action ("Update your calendar") ───────────────────────────── */
.carisma-portal .cw-toast { align-items: center; }
.carisma-portal .cw-toast__text { flex: 1 1 auto; min-width: 0; }
.carisma-portal .cw-toast__action {
  flex: none;
  min-height: 44px;
  margin: -12px -6px -12px 0;
  padding: 0 6px;
  border: 0;
  background: none;
  color: inherit;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-thickness: 1px;
  cursor: pointer;
  white-space: nowrap;
}
.carisma-portal button.cw-link {
  display: inline-block;
  padding: 12px 0;
  margin: -12px 0;
  border: 0;
  background: none;
  font-weight: 500;
  cursor: pointer;
}
`;
//# sourceMappingURL=booking.js.map