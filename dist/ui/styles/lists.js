/**
 * Visits: Overview and Bookings (account-elevation WP2, 1 Dec 2026), on the WP1 parts (styles/base.ts:
 * `.cw-hero`, `.cw-row`, `.cw-needcard`, `.cw-date`, `.cw-line`, `.cw-pill`, …). This sheet only places them:
 * the booking row's stretched title link, the next-visit card beside the greeting, the Circle slot + wallet card
 * row, the Refer a friend row. Colour = `--cw-acct2-*` tokens only; phone at 760, frame at 1024.
 */
const A = (name) => `var(--cw-acct2-${name})`;
const MIX = (name, pct) => `color-mix(in srgb, var(--cw-acct2-${name}) ${pct}%, transparent)`;
const DISPLAY = "var(--cw-account-display-font)";
const BODY = "var(--cw-account-body-font)";
export const PORTAL_LISTS_CSS = `
/* ── Booking row (Bookings, "Also coming up"): the parts' .cw-row ───────── */
.carisma-portal .cw-appt .cw-appt__link { color: inherit; outline: none; }
/* The treatment is the row's link: stretched over the row; the buttons and the reason's phone link sit above it. */
.carisma-portal .cw-appt .cw-appt__link::after { content: ""; position: absolute; inset: 0; border-radius: inherit; }
.carisma-portal .cw-appt .cw-appt__link:focus-visible::after { outline: 2px solid var(--cw-account-focus); outline-offset: 3px; }
.carisma-portal .cw-appt:hover .cw-appt__link { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 4px; }
.carisma-portal .cw-appt .cw-row__actions { position: relative; z-index: 1; gap: 4px 16px; }
.carisma-portal .cw-appt .cw-row__actions > .cw-chip { margin-right: 2px; }
.carisma-portal .cw-appt .cw-row__sub { display: block; }
.carisma-portal .cw-appt .cw-reason { position: relative; z-index: 1; margin-top: 6px; }
.carisma-portal .cw-appt--past .cw-row__title { color: ${A("ink")}; }

/* The server's reason when a door is closed, and the late-window sentence (rows, next visit, booking page). */
.carisma-portal .cw-reason {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  max-width: 62ch;
  font-size: 14px;
  line-height: 1.5;
  color: ${A("muted")};
}
.carisma-portal .cw-reason > .cw-icon { width: 16px; height: 16px; margin-top: 2px; color: ${A("muted")}; }
.carisma-portal .cw-reason a {
  color: ${A("text")};
  text-decoration: underline;
  text-underline-offset: 3px;
  white-space: nowrap;
}

/* ── Overview: the hero band holds the greeting and, beside it, the next visit ── */
.carisma-portal[data-cw-portal="home"] .cw-hero { grid-template-columns: minmax(0, 1fr) min(404px, 48%); column-gap: 32px; }
/* The greeting beside the 404 px card: "Good afternoon," (the longest) on line one, her name on line two at 1440
   (measured: 415-441 px at 40 px against a 393 px column, so three lines). One run of text, never split. */
.carisma-portal[data-cw-portal="home"] .cw-hero__text > .cw-title {
  --cw-h-size: clamp(1.8125rem, 0.25rem + 2.3vw, 2.125rem);
  font-size: clamp(1.8125rem, 0.25rem + 2.3vw, 2.125rem);
}
.carisma-portal .cw-hero__text > .cw-circle-slot:not([hidden]) + .cw-pills { margin-top: 12px; }

.carisma-portal .cw-next {
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 26px 26px 20px;
  border-radius: 24px;
  background: ${A("g0")};
  box-shadow: 0 30px 60px -36px ${MIX("shadow-color", 55)}, inset 0 0 0 1px ${A("hair")};
}
.carisma-portal .cw-next__top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.carisma-portal .cw-next__row { display: grid; grid-template-columns: 72px minmax(0, 1fr); gap: 18px; align-items: start; }
.carisma-portal .cw-next__text { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.carisma-portal .cw-next__title {
  font-family: ${DISPLAY};
  font-weight: var(--cw-account-display-weight);
  text-transform: ${A("case")};
  letter-spacing: ${A("track")};
  font-size: 20px;
  line-height: 1.3;
  color: ${A("display")};
  text-wrap: balance;
  overflow-wrap: anywhere;
}
.carisma-portal .cw-next__title .cw-next__link { color: inherit; text-decoration: none; }
.carisma-portal .cw-next__title .cw-next__link:hover { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 5px; }
.carisma-portal :is(.cw-next__when, .cw-next__where) { font-size: 15px; line-height: 1.5; color: ${A("body")}; }
.carisma-portal .cw-next__when { margin-top: 4px; }
.carisma-portal .cw-next__rel { display: flex; align-items: center; gap: 7px; margin-top: 8px; font-size: 15px; font-weight: 500; color: ${A("ink")}; }
.carisma-portal .cw-next__rel > .cw-icon { color: ${A("text")}; }
.carisma-portal .cw-next__reason {
  display: grid;
  gap: 6px;
  padding: 12px 14px;
  border-radius: 14px;
  background: ${A("g1")};
}
.carisma-portal .cw-next__reason .cw-reason { color: ${A("body")}; }
.carisma-portal .cw-next .cw-actions { gap: 12px; }
/* Two buttons side by side in a 404 px card (Confirm I'm coming + Cancel): a little less side padding. */
.carisma-portal .cw-next .cw-actions > .cw-btn { padding: 0 22px; }
.carisma-portal .cw-next__foot { margin-top: -6px; }

/* A new member: the invitation in the same place, as the parts' empty card. */
.carisma-portal .cw-ov-start { padding: 34px 28px; background: ${A("g0")}; box-shadow: 0 30px 60px -36px ${MIX("shadow-color", 55)}, inset 0 0 0 1px ${A("hair")}; }

/* ── Overview: the Circle slot (7/12) beside the wallet card (5/12) ────── */
/* One aligned row: both cards start and end level (the Circle card carries its own head inside, so there is no
   section head above the row to offset against). */
.carisma-portal .cw-ov-pair { display: flex; flex-wrap: wrap; gap: 24px; align-items: stretch; }
/* The slot is display:contents (circle.ts): its block is the flex item. Hidden, it takes no room: the card fills the row. */
.carisma-portal .cw-ov-pair > .cw-circle-slot > * { flex: 7 1 0; min-width: 0; }
.carisma-portal .cw-ov-pair > .cw-ov-wallet { flex: 5 1 0; min-width: 0; }
/* Under the minimum age the Circle card is one sentence: it takes its own line, the wallet card the full row under it. */
.carisma-portal .cw-ov-pair > .cw-circle-slot > .cw-cc-ov--minor { flex: 1 1 100%; }

.carisma-portal .cw-ov-wallet { display: flex; flex-direction: column; }
.carisma-portal .cw-ov-wallet .cw-big { margin-top: 14px; }
.carisma-portal .cw-ov-wallet .cw-big > .cw-num { font-size: clamp(2.125rem, 1.8rem + 0.9vw, 2.5rem); }
.carisma-portal .cw-ov-wallet .cw-big > .cw-sub { font-size: 15px; color: ${A("muted")}; }
.carisma-portal .cw-ov-wallet__lines { margin-top: 12px; }
.carisma-portal .cw-ov-wallet .cw-line .cw-t3 { font-size: 16px; }
.carisma-portal .cw-ov-wallet .cw-note { margin-top: 6px; }
.carisma-portal .cw-ov-wallet__foot { margin-top: auto; padding-top: 10px; }
.carisma-portal .cw-ov-wallet__empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 22px 6px 6px; text-align: center; }
.carisma-portal .cw-ov-wallet__empty > .cw-t3 { margin-top: 10px; }
.carisma-portal .cw-ov-wallet__empty + .cw-ov-wallet__foot { text-align: center; }

/* ── Overview: the Refer a friend row (one link) ─────────────────────── */
.carisma-portal .cw-ov-refer {
  min-height: 88px;
  padding: 18px 26px;
  background: linear-gradient(120deg, ${A("g0")} 0%, ${A("tint")} 100%);
}
.carisma-portal .cw-ov-refer .cw-row__title { font-family: ${BODY}; }
.carisma-portal .cw-ov-refer:hover .cw-tlink .cw-icon { transform: translateX(4px); }

/* ── Details ─────────────────────────────────────────────────────────── */
.carisma-portal .cw-details .cw-note { margin-top: 26px; }

/* ── The Wallet's Carisma credit line (circle.ts circleWalletLineHTML, until the Circle package restyles it) ── */
.carisma-portal .cw-strip {
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto;
  gap: 16px;
  align-items: center;
  min-height: 76px;
  padding: 16px 24px;
  border-radius: var(--cw-account-radius);
  background: var(--cw-account-card-bg);
  color: var(--cw-account-card-ink);
  transition: transform 260ms var(--cw-ease), box-shadow 260ms var(--cw-ease);
}
.carisma-portal .cw-strip:hover { transform: translateY(-1px); box-shadow: 0 14px 30px -18px color-mix(in srgb, var(--cw-account-ink) 80%, transparent); }
.carisma-portal .cw-strip__icon {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb, var(--cw-account-card-ink) 30%, transparent);
}
.carisma-portal .cw-strip__text { display: grid; gap: 2px; min-width: 0; }
.carisma-portal .cw-strip__label {
  font-family: var(--cw-account-label-font);
  font-size: 11.5px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: var(--cw-account-label-tracking);
  opacity: 0.8;
}
.carisma-portal .cw-strip__value { font-size: 15px; line-height: 22px; }
.carisma-portal .cw-strip__arrow { transition: transform 260ms var(--cw-ease); }
.carisma-portal .cw-strip:hover .cw-strip__arrow { transform: translateX(3px); }

/* ── Phones ──────────────────────────────────────────────────────────── */
@media (max-width: 760px) {
  .carisma-portal[data-cw-portal="home"] .cw-hero { grid-template-columns: minmax(0, 1fr); }
  .carisma-portal .cw-appt { align-items: flex-start; }
  .carisma-portal .cw-appt .cw-row__actions { gap: 4px 18px; }
  .carisma-portal .cw-next { padding: 22px 20px 16px; }
  .carisma-portal .cw-next__row { grid-template-columns: 64px minmax(0, 1fr); gap: 14px; }
  .carisma-portal .cw-next .cw-date--lg { width: 64px; height: 76px; }
  .carisma-portal .cw-next .cw-date--lg .cw-date__day { font-size: 30px; }
  .carisma-portal .cw-next__title { font-size: 19px; }
  /* WP7: the next visit's title link gets a 44 px tap box on a phone (transparent, no change to the look). */
  .carisma-portal .cw-next__title .cw-next__link { position: relative; }
  .carisma-portal .cw-next__title .cw-next__link::after { content: ""; position: absolute; inset: -13px -4px; }
  .carisma-portal .cw-next .cw-actions { flex-direction: column; align-items: stretch; gap: 10px; }
  .carisma-portal .cw-next .cw-actions > .cw-btn { width: 100%; }
  .carisma-portal .cw-ov-start { padding: 28px 20px; }
  .carisma-portal .cw-ov-pair { flex-direction: column; align-items: stretch; gap: 32px; }
  .carisma-portal .cw-ov-refer { padding: 16px 18px; }
  /* The arrow-only row (no headline) keeps its arrow beside the title: a full-width basis there squeezed the title to
     one letter per line (WP7). */
  .carisma-portal .cw-ov-refer:not(.cw-row--keep) .cw-row__actions { flex: 1 1 100%; }
}
`;
//# sourceMappingURL=lists.js.map