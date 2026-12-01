/**
 * One booking, and the two sheets that act on it.
 *
 * Page (DESIGN-SPEC "Booking detail"): the shell's h1 is the treatment; the
 * back link and brand label ride above it. Hero lockup + facts on the left,
 * money + actions in a sticky 280px column on a desk; one stacked column on
 * a phone with the single primary pinned in a blurred bottom bar (the only
 * blur in the portal).
 *
 * Sheets: native <dialog>, appended INSIDE .carisma-portal so the brand tokens
 * reach it by inheritance even in the top layer. A bottom sheet under 600px,
 * a 520px card above. Every colour below is a var(--cw-account-*) token; the
 * scrim alone falls back to a neutral black, because it must darken a light
 * brand and a dark one alike and no brand token does both.
 */
export const PORTAL_BOOKING_CSS = `
/* ── Page header: back link + brand label above the treatment ────────── */
.carisma-portal[data-cw-portal="booking"] .cw-head { gap: 8px; margin-bottom: 28px; }
.carisma-portal[data-cw-portal="booking"] .cw-lede {
  order: -1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 16px;
  margin: -10px 0 0 -8px;
}
.carisma-portal .cw-back {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  min-height: 44px;
  padding: 0 8px 0 2px;
  border-radius: var(--cw-account-radius-control);
  font-size: 14px;
  font-weight: 500;
  color: var(--cw-account-accent-text);
}
.carisma-portal .cw-back svg { transition: transform 220ms var(--cw-ease); }
.carisma-portal .cw-back:hover svg { transform: translateX(-2px); }
.carisma-portal .cw-back:hover span { text-decoration: underline; text-underline-offset: 4px; text-decoration-thickness: 1px; }
.carisma-portal .cw-bk-brand { color: var(--cw-account-accent-text); }

/* ── Layout ──────────────────────────────────────────────────────────── */
.carisma-portal .cw-bk { display: flex; flex-direction: column; gap: 40px; }
.carisma-portal .cw-bk__main { display: grid; gap: 28px; align-content: start; min-width: 0; }
/* Opacity only: a transform animation (even one that has finished and fills)
   makes this column the containing block of the phone's fixed CTA bar, which
   then rides inside the column instead of on the viewport's bottom edge. */
.carisma-portal .cw-bk__side { display: grid; gap: 20px; align-content: start; min-width: 0; animation: cw-fade-in 480ms var(--cw-ease) 60ms both; }

/* ── Hero lockup ─────────────────────────────────────────────────────── */
.carisma-portal .cw-bk-hero { display: grid; gap: 4px; }
.carisma-portal .cw-bk-hero__day {
  font-family: var(--cw-account-display-font);
  font-weight: var(--cw-account-display-weight);
  text-transform: var(--cw-account-display-case);
  letter-spacing: var(--cw-account-display-tracking);
  font-size: 22px;
  line-height: 28px;
  color: var(--cw-account-display-ink);
  text-wrap: balance;
}
.carisma-portal .cw-bk-hero__time { font-size: 17px; line-height: 24px; color: var(--cw-account-ink); font-variant-numeric: tabular-nums lining-nums; }
.carisma-portal .cw-bk-hero__meta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; margin-top: 12px; }
.carisma-portal .cw-bk-hero__rel { font-size: 14px; line-height: 20px; font-weight: 500; color: var(--cw-account-accent-text); }

/* ── Facts ───────────────────────────────────────────────────────────── */
.carisma-portal .cw-bk-facts { border-top: 1px solid var(--cw-account-line); }
.carisma-portal .cw-bk-facts .cw-fact { grid-template-columns: 104px minmax(0, 1fr); padding: 16px 0; }
.carisma-portal .cw-bk-where { display: grid; gap: 2px; justify-items: start; }
.carisma-portal .cw-bk-where__venue { font-size: 16px; line-height: 24px; color: var(--cw-account-ink); }
.carisma-portal .cw-bk-where__addr { font-size: 14px; line-height: 20px; color: var(--cw-account-muted); }
.carisma-portal .cw-bk-where__map {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  min-height: 44px;
  margin: -4px 0 -12px;
  font-size: 14px;
  font-weight: 500;
}
.carisma-portal .cw-bk-skel-facts { display: grid; gap: 18px; padding-top: 20px; }

/* ── Money card ──────────────────────────────────────────────────────── */
.carisma-portal .cw-bk-money { display: grid; gap: 14px; padding: 22px 24px 24px; box-shadow: var(--cw-account-shadow); }
.carisma-portal .cw-bk-money__rows { display: grid; gap: 8px; }
.carisma-portal .cw-bk-money__row { display: flex; justify-content: space-between; gap: 16px; font-size: 15px; line-height: 22px; }
.carisma-portal .cw-bk-money__row.is-muted { color: var(--cw-account-muted); }
.carisma-portal .cw-bk-money__due {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--cw-account-line);
}
.carisma-portal .cw-bk-money__due.is-alone { padding-top: 0; border-top: 0; }
.carisma-portal .cw-bk-money__due-label { font-size: 15px; line-height: 22px; font-weight: 500; color: var(--cw-account-ink); }
.carisma-portal .cw-bk-money__due-amount,
.carisma-portal .cw-bk-money__paid-amount {
  font-family: var(--cw-account-display-font);
  font-weight: var(--cw-account-display-weight);
  letter-spacing: 0;
  font-size: 24px;
  line-height: 28px;
  color: var(--cw-account-warn-text);
  font-variant-numeric: tabular-nums lining-nums;
}
.carisma-portal .cw-bk-money__paid { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.carisma-portal .cw-bk-money__paid-label { font-size: 13px; line-height: 18px; color: var(--cw-account-muted); }
.carisma-portal .cw-bk-money__paid-amount { color: var(--cw-account-ink); margin-top: 2px; }
.carisma-portal .cw-bk-money__vat { margin-top: -6px; }
.carisma-portal .cw-bk-money__free { font-size: 15px; line-height: 22px; color: var(--cw-account-muted); }
.carisma-portal .cw-bk-money .cw-bk-cta { margin-top: 4px; }
.carisma-portal .cw-bk-cta .cw-btn { width: 100%; }

/* ── Actions ─────────────────────────────────────────────────────────── */
.carisma-portal .cw-bk-actions { display: grid; gap: 12px; }
.carisma-portal .cw-bk-actions__more { display: grid; gap: 10px; }
.carisma-portal .cw-bk-actions__more .cw-btn { width: 100%; }
.carisma-portal .cw-bk-actions .cw-reason { font-size: 14px; line-height: 20px; margin-top: 2px; }
.carisma-portal .cw-bk-deadline { color: var(--cw-account-ink); }
.carisma-portal .cw-bk-quiet { display: flex; flex-direction: column; align-items: flex-start; margin-top: 4px; }
.carisma-portal .cw-bk-quiet__item { justify-content: flex-start; gap: 10px; padding: 0 2px; }
.carisma-portal .cw-bk-quiet__item svg { opacity: 0.85; }
.carisma-portal .cw-bk-quiet__cancel { margin-top: 24px; }
.carisma-portal .cw-bk-quiet__item:first-child.cw-bk-quiet__cancel { margin-top: 0; }

/* ── Policy ──────────────────────────────────────────────────────────── */
.carisma-portal .cw-bk-policy { gap: 10px; }
.carisma-portal .cw-bk-policy__lead { font-size: 16px; line-height: 24px; font-weight: 500; color: var(--cw-account-ink); }
.carisma-portal .cw-bk-policy__text { font-size: 15px; line-height: 23px; color: var(--cw-account-muted); }

@media (min-width: 1024px) {
  .carisma-portal .cw-bk {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 280px;
    column-gap: 48px;
    row-gap: 48px;
    align-items: start;
  }
  .carisma-portal .cw-bk__main { grid-column: 1; grid-row: 1; }
  .carisma-portal .cw-bk__side { grid-column: 2; grid-row: 1 / span 2; position: sticky; top: 112px; }
  .carisma-portal .cw-bk-policy { grid-column: 1; grid-row: 2; }
}

/* A phone: the ONE primary rides in a bar pinned to the bottom edge. */
@media (max-width: 1023.98px) {
  .carisma-portal .cw-bk.has-cta { padding-bottom: 76px; }
  .carisma-portal .cw-bk-cta {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 60;
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px));
    background: color-mix(in srgb, var(--cw-account-ground) 92%, transparent);
    -webkit-backdrop-filter: blur(12px);
    backdrop-filter: blur(12px);
    border-top: 1px solid var(--cw-account-line);
    animation: cw-dock-in 420ms var(--cw-ease) both;
  }
  .carisma-portal .cw-bk-cta .cw-btn { display: flex; max-width: 560px; margin: 0 auto; }
  .carisma-portal .cw-bk-money .cw-bk-cta { margin: 0; }
  .carisma-portal[data-cw-portal="booking"] .cw-status { bottom: calc(96px + env(safe-area-inset-bottom, 0px)); }
}
@keyframes cw-dock-in { from { transform: translateY(100%); } to { transform: none; } }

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
