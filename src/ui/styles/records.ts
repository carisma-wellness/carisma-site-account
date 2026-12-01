/**
 * Wallet, payments, membership and documents (account-elevation WP3, 1 Dec 2026).
 *
 * Same contract as every portal sheet: each rule starts `.carisma-portal`, colours are `var(--cw-acct2-*)` only
 * (alpha through color-mix), headings take their type through the private `--cw-h-*` properties, media queries at
 * 1024 / 760 only. The pages are built from the parts in parts.ts (hero band, stat tiles, keepsake, rows, beads,
 * mini bar, definition grid, note); this sheet only places them and draws the two objects of their own: the gift
 * card (a keepsake) and the membership card (the brand's metal).
 *
 * The last block is NOT these pages': Refer a friend (refer.ts, WP5) still draws its friend rows with
 * `.cw-docs / .cw-doc*` and its paused state with `.cw-settled*`, so those rules stay exactly as they were until
 * that page is rebuilt.
 */
const A = (name: string) => `var(--cw-acct2-${name})`;
const MIX = (name: string, pct: number) => `color-mix(in srgb, var(--cw-acct2-${name}) ${pct}%, transparent)`;
const DISPLAY = "var(--cw-account-display-font)";
const LABEL = "var(--cw-account-label-font)";
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";

export const PORTAL_RECORDS_CSS = `
/* ── Record root ─────────────────────────────────────────────────────── */
/* browser.ts still wraps a record body in .cw-legacy; around a record root
   that wrapper steps out of the layout, so each block rises on its own. */
.carisma-portal .cw-legacy:has(> .cw-rec) { display: contents; }
.carisma-portal .cw-rec { display: flex; flex-direction: column; gap: 44px; min-width: 0; }
.carisma-portal .cw-rec > * { min-width: 0; }
.carisma-portal .cw-rec > .cw-rise:nth-child(2) { animation-delay: 60ms; }
.carisma-portal .cw-rec > .cw-rise:nth-child(3) { animation-delay: 120ms; }
.carisma-portal .cw-rec > .cw-rise:nth-child(n + 4) { animation-delay: 180ms; }
.carisma-portal .cw-rec :is(.cw-gifts, .cw-packs) { margin: 0; padding: 0; list-style: none; }

/* ── Wallet: the hero's figure, its "elsewhere" line ─────────────────── */
.carisma-portal .cw-rec .cw-hero .cw-big { margin-top: 10px; }
.carisma-portal .cw-balance__elsewhere { margin-top: 10px; max-width: 46ch; }
.carisma-portal .cw-rec--wallet .cw-hero__side { align-self: center; }

/* ── Wallet: gift cards, keepsakes two-up (a snap row on a phone) ────── */
.carisma-portal .cw-gifts { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; border-radius: 22px; }
.carisma-portal .cw-gifts:focus-visible { outline: 2px solid ${A("ink")}; outline-offset: 4px; }
.carisma-portal .cw-gift { min-width: 0; color: ${A("ink")}; }
.carisma-portal .cw-gift--spent { opacity: 0.62; }
.carisma-portal .cw-gift__top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.carisma-portal .cw-gift__brand {
  font-family: ${LABEL};
  font-size: 12.5px;
  line-height: 1.3;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  color: ${A("ink")};
  overflow-wrap: anywhere;
}
.carisma-portal .cw-gift__from { max-width: 55%; font-size: 14px; line-height: 1.35; color: ${A("body")}; text-align: right; overflow-wrap: anywhere; }
.carisma-portal .cw-gift__tag { flex: none; }
.carisma-portal .cw-gift__money { display: grid; gap: 8px; }
.carisma-portal .cw-gift__balance { font-size: clamp(2.375rem, 1.9rem + 1.2vw, 2.75rem); line-height: 1; }
.carisma-portal .cw-gift__of { font-size: 15px; line-height: 1.5; color: ${A("body")}; }
.carisma-portal .cw-gift__foot { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.carisma-portal .cw-gift__foot > .cw-mini { flex: 1; margin-top: 0; background: ${MIX("g0", 75)}; box-shadow: inset 0 0 0 1px ${A("key")}; }
.carisma-portal .cw-gift__spacer { flex: 1; }
.carisma-portal .cw-gift__code {
  font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  font-size: 13.5px;
  line-height: 1.3;
  letter-spacing: 0.12em;
  color: ${A("ink")};
  white-space: nowrap;
}

/* ── Wallet: packages as cards (beads, the count, what is owed, the two outlined buttons) ── */
.carisma-portal .cw-packs { display: grid; gap: 16px; }
.carisma-portal .cw-pack { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 24px; align-items: center; }
.carisma-portal .cw-pack__body { min-width: 0; }
.carisma-portal .cw-pack__head { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 12px; }
.carisma-portal .cw-pack__name { font-size: 19px; line-height: 1.35; overflow-wrap: anywhere; }
.carisma-portal .cw-pack__meter { margin-top: 14px; }
.carisma-portal .cw-pack__meter--bar { max-width: 360px; }
.carisma-portal .cw-pack__meter--bar .cw-mini { margin-top: 0; }
.carisma-portal .cw-pack__meta { margin-top: 12px; }
.carisma-portal .cw-pack__count { font-weight: 500; color: ${A("ink")}; }
.carisma-portal .cw-pack__due { display: inline-flex; align-items: center; gap: 8px; margin-top: 10px; font-size: 14.5px; line-height: 1.4; font-weight: 500; color: ${A("due")}; }
.carisma-portal .cw-pack__due .cw-icon { width: 18px; height: 18px; flex: none; }
.carisma-portal .cw-pack__hint { margin-top: 8px; font-size: 14px; line-height: 1.5; color: ${A("muted")}; }
.carisma-portal .cw-pack__actions { justify-content: flex-end; flex-wrap: nowrap; }
.carisma-portal .cw-pack-venues { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 16px; }

/* ── Payments: the "to pay" card and the history rows ────────────────── */
.carisma-portal .cw-ledger__link {
  color: inherit;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 4px;
  text-decoration-color: transparent;
  transition: text-decoration-color 160ms ${EASE};
}
.carisma-portal .cw-ledger__link:hover { text-decoration-color: currentColor; }
.carisma-portal .cw-ledger__link:focus-visible { outline: 2px solid ${A("ink")}; outline-offset: 3px; border-radius: 4px; }
.carisma-portal .cw-ledger__desk { font-size: 14px; line-height: 1.4; color: ${A("muted")}; white-space: nowrap; }
.carisma-portal .cw-ledger__receipt { font-size: 15px; }
.carisma-portal .cw-ledger__group + .cw-ledger__group { margin-top: 24px; }
.carisma-portal .cw-ledger__month { margin: 4px 0 12px 6px; }
.carisma-portal .cw-hero__text > .cw-lede .cw-settled-line :is(b, strong) { color: ${A("ok")}; }

/* ── Documents: rows (file tile, name, date · type · kind, View) ─────── */
.carisma-portal .cw-docrow .cw-doc__title { font: inherit; color: inherit; }
.carisma-portal .cw-doc__open { white-space: nowrap; }
.carisma-portal .cw-doc__ext { font-size: 0.95em; }
.carisma-portal .cw-doc__desk { font-size: 14px; line-height: 1.4; color: ${A("muted")}; white-space: nowrap; }

/* ── Membership: the card object (the brand's metal) ─────────────────── */
.carisma-portal .cw-mcard {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  width: 380px;
  max-width: 100%;
  aspect-ratio: 1.586;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
  padding: 26px 28px;
  border-radius: 22px;
  background: ${A("metal")};
  color: ${A("on-metal")};
  text-shadow: ${A("on-metal-shadow")};
  box-shadow: 0 34px 60px -30px ${MIX("shadow-color", 75)}, inset 0 1px 0 ${MIX("g0", 50)};
}
.carisma-portal .cw-mcard::before {
  content: "";
  position: absolute;
  inset: 10px;
  border-radius: 14px;
  box-shadow: inset 0 0 0 1px ${MIX("g0", 40)};
  pointer-events: none;
}
.carisma-portal .cw-mcard::after {
  content: "";
  position: absolute;
  z-index: -1;
  top: -40%;
  left: -20%;
  width: 60%;
  height: 180%;
  background: linear-gradient(100deg, ${MIX("g0", 0)}, ${MIX("g0", 22)}, ${MIX("g0", 0)});
  transform: rotate(12deg);
  pointer-events: none;
}
.carisma-portal .cw-mcard > * { position: relative; }
.carisma-portal .cw-mcard__top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.carisma-portal .cw-mcard__brand {
  font-family: ${LABEL};
  font-size: 12px;
  line-height: 1.3;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  opacity: 0.88;
  overflow-wrap: anywhere;
}
.carisma-portal .cw-mcard__chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  flex: none;
  min-height: 28px;
  padding: 0 12px 0 11px;
  border-radius: 999px;
  background: ${MIX("g0", 92)};
  color: ${A("ink")};
  text-shadow: none;
  font-family: ${LABEL};
  font-size: 11.5px;
  line-height: 1;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  white-space: nowrap;
}
.carisma-portal .cw-mcard__chip::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.carisma-portal .cw-mcard__chip--ok { color: ${A("ok")}; }
.carisma-portal .cw-mcard__chip--warn { color: ${A("due")}; }
.carisma-portal .cw-mcard__chip--bad { color: ${A("bad")}; }
.carisma-portal .cw-mcard__chip--neutral { color: ${A("muted")}; }
.carisma-portal .cw-mcard__chip--neutral::before { background: transparent; box-shadow: inset 0 0 0 1px currentColor; }
.carisma-portal .cw-mcard__plan {
  font-family: ${DISPLAY};
  font-weight: var(--cw-account-display-weight);
  text-transform: ${A("case")};
  letter-spacing: ${A("track")};
  font-size: 26px;
  line-height: 1.15;
  text-wrap: balance;
  overflow-wrap: anywhere;
}
.carisma-portal .cw-mcard__label { margin-top: 6px; font-size: 15px; line-height: 1.4; opacity: 0.9; overflow-wrap: anywhere; }
.carisma-portal .cw-mcard__price { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; font-size: 15px; opacity: 0.94; }
.carisma-portal .cw-mcard__amount { font-family: ${DISPLAY}; font-size: 30px; line-height: 1; font-variant-numeric: lining-nums tabular-nums; }

/* ── Membership: the facts card, the (switched-off) controls, the phone note ── */
.carisma-portal .cw-mctl > .cw-note { margin-top: 26px; }
.carisma-portal .cw-mctl__do { display: grid; justify-items: start; gap: 10px; margin-top: 24px; }
.carisma-portal .cw-mctl__note { max-width: 60ch; }
.carisma-portal .cw-mnote a { white-space: nowrap; }

/* ── Kept for Refer a friend (refer.ts draws these until WP5 rebuilds it) ── */
.carisma-portal .cw-docs {
  display: grid;
  padding: 0 24px;
  background: var(--cw-account-surface);
  border: 1px solid var(--cw-account-line);
  border-radius: var(--cw-account-radius);
}
.carisma-portal .cw-doc {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto;
  gap: 18px;
  align-items: center;
  min-height: 72px;
  padding: 14px 0;
}
.carisma-portal .cw-doc + .cw-doc { border-top: 1px solid var(--cw-account-line); }
.carisma-portal .cw-doc__main { display: grid; gap: 3px; min-width: 0; }
.carisma-portal .cw-doc__title { font-size: 16px; line-height: 22px; font-weight: 500; color: var(--cw-account-ink); overflow-wrap: anywhere; }
.carisma-portal .cw-doc__meta { font-size: 14px; line-height: 18px; color: var(--cw-account-muted); }
.carisma-portal .cw-settled {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr);
  gap: 20px;
  align-items: center;
  padding: 24px 28px;
  border-radius: var(--cw-account-radius);
  background: var(--cw-account-ok-soft);
  color: var(--cw-account-ok-text);
}
.carisma-portal .cw-settled__icon {
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, currentColor 35%, transparent);
}
.carisma-portal .cw-settled__title {
  font-family: var(--cw-account-display-font);
  font-weight: var(--cw-account-display-weight);
  font-size: 22px;
  line-height: 28px;
  color: var(--cw-account-ok-text);
}
.carisma-portal .cw-settled__sub { font-size: 14px; line-height: 20px; color: var(--cw-account-ok-text); margin-top: 2px; }

/* ── Phones ──────────────────────────────────────────────────────────── */
@media (max-width: 760px) {
  .carisma-portal .cw-rec { gap: 32px; }
  /* Gift cards: a horizontal snap row, the next card peeking. */
  .carisma-portal .cw-gifts {
    display: flex;
    gap: 14px;
    margin: 0 -16px;
    padding: 4px 16px 22px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scroll-snap-type: x mandatory;
    scroll-padding: 0 16px;
    scrollbar-width: none;
    border-radius: 0;
  }
  .carisma-portal .cw-gift { flex: none; width: 86%; scroll-snap-align: center; }
  .carisma-portal .cw-gift__balance { font-size: 38px; }
  .carisma-portal .cw-pack { grid-template-columns: minmax(0, 1fr); gap: 20px; }
  .carisma-portal .cw-pack__actions { flex-wrap: nowrap; }
  .carisma-portal .cw-pack__actions.cw-actions > .cw-btn:not(.cw-btn--quiet):not(.cw-btn--danger) { flex: 1 1 0; width: auto; min-width: 0; }
  /* History rows: the amount over its Receipt, so the name keeps the width. */
  .carisma-portal .cw-ledger__row.cw-row--keep .cw-row__actions { flex-direction: column; align-items: flex-end; gap: 2px; }
  .carisma-portal .cw-ledger__row--due .cw-row__actions { justify-content: space-between; }
  .carisma-portal .cw-mcard { width: 100%; padding: 22px 24px; }
  .carisma-portal .cw-mcard__plan { font-size: 24px; }
  .carisma-portal .cw-mctl__do { justify-items: stretch; }
  .carisma-portal .cw-docs { padding: 0 16px; }
  .carisma-portal .cw-doc { gap: 14px; }
  .carisma-portal .cw-settled { grid-template-columns: 40px minmax(0, 1fr); gap: 16px; padding: 20px; }
  .carisma-portal .cw-settled__icon { width: 40px; height: 40px; }
}
@media (prefers-reduced-motion: reduce) {
  .carisma-portal .cw-gifts { scroll-behavior: auto; }
  .carisma-portal .cw-ledger__link { transition: none; }
}
`;
