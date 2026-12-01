/**
 * The sheets: reschedule picker, cancel (fee preview, Circle points line), book a package session, leave Carisma
 * Circle, pause membership, and the toast (account-elevation WP6, 1 Dec 2026). The canvas did not draw them, so
 * they are built from the parts' family (build/PRIMITIVES.md, canvas-src/acct.css): a glass sheet with the display
 * face title over the diamond rule, ONE filled button (the hooked .cw-btn--primary), outlined secondary, quiet
 * cancel; day chips in the date tile's language, times as pills of the segmented switch's family; on a phone
 * (≤ 760) a bottom sheet with full-width buttons of 48 px.
 *
 * Sheets: native <dialog>, appended INSIDE .carisma-portal, so the brand's --cw-acct2-* tokens reach it by
 * inheritance even in the top layer. Emitted right after PORTAL_BOOKING_CSS (it overrides that sheet's toast).
 * Colour = --cw-acct2-* only (alpha through color-mix), every selector under .carisma-portal, queries at 760 only.
 */
const A = (name) => `var(--cw-acct2-${name})`;
const MIX = (name, pct) => `color-mix(in srgb, var(--cw-acct2-${name}) ${pct}%, transparent)`;
const DISPLAY = "var(--cw-account-display-font)";
const LABEL = "var(--cw-account-label-font)";
const BODY = "var(--cw-account-body-font)";
/** The sheet's glass: the page's soft glow in one corner over white. */
const SHEET = `radial-gradient(80% 60% at 100% 0%, ${MIX("glow", 70)} 0%, ${MIX("g0", 0)} 62%), linear-gradient(170deg, ${A("g0")} 0%, ${A("g1")} 100%)`;
/** A card inside the sheet (summary, nothing-free, the date tile). */
const TILE = `linear-gradient(160deg, ${A("g0")} 0%, ${A("tint2")} 100%)`;
const LIFT = `0 12px 26px -12px ${MIX("shadow-color", 55)}, 0 2px 5px ${MIX("shadow-color", 18)}, inset 0 1px 0 ${MIX("g0", 45)}`;
export const PORTAL_DIALOGS_CSS = `
/* ── Sheet frame ─────────────────────────────────────────────────────── */
.carisma-portal .cw-dialog {
  box-sizing: border-box;
  width: min(560px, calc(100vw - 32px));
  max-width: none;
  max-height: min(780px, calc(100vh - 48px));
  margin: auto;
  padding: 0;
  border: 0;
  border-radius: 28px;
  background: ${SHEET};
  color: ${A("body")};
  font-family: ${BODY};
  font-size: 16px;
  line-height: 1.55;
  font-variant-numeric: tabular-nums lining-nums;
  box-shadow: 0 40px 90px -36px ${MIX("shadow-color", 62)}, 0 4px 14px -6px ${MIX("shadow-color", 22)}, inset 0 0 0 1px ${MIX("g0", 92)};
  overflow: hidden;
  overscroll-behavior: contain;
}
.carisma-portal .cw-dialog[open] {
  display: flex;
  flex-direction: column;
  animation: cw-dialog-in 420ms var(--cw-soft) both;
}
/* ::backdrop inherits the tokens only in newer browsers: the fallback keeps an older one dimmed, never clear. */
.carisma-portal .cw-dialog::backdrop {
  background: color-mix(in srgb, var(--cw-acct2-shadow-color, black) 34%, transparent);
  -webkit-backdrop-filter: blur(6px) saturate(1.05);
  backdrop-filter: blur(6px) saturate(1.05);
  animation: cw-fade-in 280ms var(--cw-ease) both;
}
@keyframes cw-dialog-in { from { opacity: 0.001; transform: translateY(14px) scale(0.985); } to { opacity: 1; transform: none; } }
@keyframes cw-sheet-in { from { transform: translateY(100%); } to { transform: none; } }
@keyframes cw-fade-in { from { opacity: 0; } to { opacity: 1; } }
/* A fixed height on a desk: choosing a time reveals the review bar INSIDE the sheet instead of growing it (a
   centred dialog that grows jumps up). */
@media (min-width: 761px) {
  .carisma-portal :is(.cw-dialog--reschedule, .cw-dialog--package-book) { height: min(700px, calc(100vh - 48px)); }
}
/* Rows are their content's height. The body scrolls; without this a row that is itself a scroller (the day strip)
   has a min-height of 0 and the grid squeezes it once the sheet is taller than the screen. */
.carisma-portal :is(.cw-dialog--reschedule, .cw-dialog--package-book) .cw-dialog__body { grid-auto-rows: max-content; }
.carisma-portal .cw-dialog__grab { display: none; }
.carisma-portal .cw-dialog__head { flex: none; display: flex; align-items: flex-start; gap: 16px; padding: 32px 32px 20px; }
/* Title, the diamond rule (two pseudo-elements on their own row), then the sub line. */
.carisma-portal .cw-dialog__heading {
  display: grid;
  grid-template-columns: 44px 6px minmax(0, 1fr);
  align-items: center;
  column-gap: 8px;
  flex: 1 1 auto;
  min-width: 0;
}
.carisma-portal .cw-dialog__heading::after,
.carisma-portal .cw-dialog__heading::before { content: ""; grid-row: 2; margin: 14px 0 12px; }
.carisma-portal .cw-dialog__heading::after { grid-column: 1; height: 1px; background: linear-gradient(90deg, ${A("deep")}, ${MIX("deep", 0)}); }
.carisma-portal .cw-dialog__heading::before { grid-column: 2; width: 6px; height: 6px; background: ${A("mark")}; transform: rotate(45deg); }
.carisma-portal .cw-dialog__title { grid-column: 1 / -1; grid-row: 1; overflow-wrap: anywhere; text-wrap: balance; }
.carisma-portal .cw-dialog__sub { grid-column: 1 / -1; grid-row: 3; font-size: 15px; line-height: 1.5; color: ${A("muted")}; }
.carisma-portal .cw-dialog__close {
  flex: none;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin: -6px -8px 0 0;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: ${MIX("g0", 80)};
  box-shadow: inset 0 0 0 1px ${A("hair")};
  color: ${A("muted")};
  cursor: pointer;
  transition: box-shadow 300ms var(--cw-soft), color 200ms var(--cw-ease), transform 300ms var(--cw-soft);
}
.carisma-portal .cw-dialog__close:hover { background: ${A("g0")}; box-shadow: inset 0 0 0 1.5px ${A("deep")}; color: ${A("ink")}; transform: rotate(90deg); }
.carisma-portal .cw-dialog__body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: grid;
  gap: 22px;
  align-content: start;
  padding: 4px 32px 30px;
}
.carisma-portal .cw-dialog__foot {
  flex: none;
  padding: 18px 32px calc(20px + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid ${A("hair")};
  background: ${MIX("g0", 88)};
}
.carisma-portal .cw-dialog__foot:empty { display: none; }
.carisma-portal .cw-dialog__foot[data-open] { animation: cw-rise 360ms var(--cw-soft) both; }
/* The sheet's buttons: the filled one leads and grows, a quiet one sits beside it. */
.carisma-portal :is(.cw-rs-review__actions, .cw-cx-actions) { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 24px; }
.carisma-portal :is(.cw-rs-review__actions, .cw-cx-actions) > .cw-btn--primary { flex: 1 1 220px; }
.carisma-portal :is(.cw-rs-review__actions, .cw-cx-actions) > .cw-btn--secondary { flex: 0 1 auto; }

/* ── Days: the date tile's language ──────────────────────────────────── */
.carisma-portal .cw-rs-days {
  display: flex;
  gap: 10px;
  margin: 0 -32px;
  padding: 10px 32px 14px;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scroll-padding: 0 32px;
  scrollbar-width: none;
  -webkit-mask-image: linear-gradient(to right, transparent 0, black 24px, black calc(100% - 40px), transparent);
  mask-image: linear-gradient(to right, transparent 0, black 24px, black calc(100% - 40px), transparent);
}
.carisma-portal .cw-rs-days::-webkit-scrollbar { display: none; }
.carisma-portal .cw-rs-day {
  appearance: none;
  -webkit-appearance: none;
  position: relative;
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  width: 64px;
  height: 78px;
  margin: 0;
  padding: 0;
  border: 0;
  border-radius: 16px;
  background: ${TILE};
  box-shadow: inset 0 0 0 1px ${A("hair")};
  color: ${A("ink")};
  cursor: pointer;
  scroll-snap-align: start;
  -webkit-tap-highlight-color: transparent;
  transition: box-shadow 320ms var(--cw-soft), transform 320ms var(--cw-soft), background 320ms var(--cw-soft);
}
.carisma-portal .cw-rs-day:hover { box-shadow: inset 0 0 0 1.5px ${A("deep")}; transform: translateY(-2px); }
.carisma-portal .cw-rs-day:active { transform: scale(0.97); }
.carisma-portal :is(.cw-rs-day__wk, .cw-rs-day__mon) {
  font-family: ${LABEL};
  font-size: 11.5px;
  line-height: 1;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.16em;
  color: ${A("text")};
}
.carisma-portal .cw-rs-day__mon { color: ${A("muted")}; }
.carisma-portal .cw-rs-day__num {
  margin: 2px 0 1px;
  font-family: ${DISPLAY};
  font-weight: 400;
  font-size: 26px;
  line-height: 1;
  color: ${A("ink")};
}
/* The booking's own day: a small diamond in the corner (never pre-selected by accident). */
.carisma-portal .cw-rs-day.is-current::after {
  content: "";
  position: absolute;
  top: 8px;
  right: 8px;
  width: 5px;
  height: 5px;
  background: ${A("mark")};
  transform: rotate(45deg);
}
.carisma-portal .cw-rs-day[aria-pressed="true"] {
  background: ${A("metal")};
  box-shadow: ${LIFT};
  transform: translateY(-2px);
}
.carisma-portal .cw-rs-day[aria-pressed="true"] :is(.cw-rs-day__wk, .cw-rs-day__mon, .cw-rs-day__num) {
  color: ${A("on-metal")};
  text-shadow: ${A("on-metal-shadow")};
}
.carisma-portal .cw-rs-day[aria-pressed="true"].is-current::after { background: ${A("on-metal")}; }
.carisma-portal .cw-rs-other { display: grid; gap: 8px; justify-items: start; margin-top: -14px; }
.carisma-portal .cw-rs-other__toggle { font-size: 15px; }
.carisma-portal .cw-rs-other__field { display: grid; gap: 8px; }
.carisma-portal .cw-rs-other__field[hidden] { display: none; }
.carisma-portal .cw-rs-other__input {
  box-sizing: border-box;
  min-height: 48px;
  min-width: 220px;
  padding: 0 16px;
  border: 0;
  border-radius: 14px;
  background: ${A("g0")};
  box-shadow: inset 0 0 0 1.5px ${A("field")};
  color: ${A("ink")};
  font-family: ${BODY};
  font-size: 16px;
}
.carisma-portal .cw-rs-other__input:focus { box-shadow: inset 0 0 0 1.5px ${A("deep")}; }

/* ── Times: pills of the segmented switch's family ───────────────────── */
.carisma-portal .cw-rs-times { display: grid; gap: 20px; min-height: 104px; align-content: start; }
.carisma-portal .cw-rs-times > .cw-btn { justify-self: start; }
/* "Who would you like to see?": the question, then the names flowing on one line in their own row box. */
.carisma-portal .cw-rs-times > .cw-rs-note { margin: 0 0 -8px; color: ${A("ink")}; font-size: 15.5px; }
.carisma-portal .cw-rs-staff { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.carisma-portal .cw-rs-group { display: grid; gap: 10px; }
.carisma-portal .cw-rs-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(94px, 1fr)); gap: 10px; }
.carisma-portal .cw-rs-time {
  appearance: none;
  -webkit-appearance: none;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  min-height: 48px;
  margin: 0;
  padding: 0 10px;
  border: 0;
  border-radius: 999px;
  background: ${MIX("g0", 82)};
  box-shadow: inset 0 0 0 1px ${A("hair")};
  color: ${A("ink")};
  font-family: ${BODY};
  font-size: 15.5px;
  line-height: 1;
  font-weight: 500;
  font-variant-numeric: tabular-nums lining-nums;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: box-shadow 300ms var(--cw-soft), background 300ms var(--cw-soft), color 200ms var(--cw-ease), transform 300ms var(--cw-soft);
}
.carisma-portal .cw-rs-time:not(:disabled):hover { background: ${A("g0")}; box-shadow: inset 0 0 0 1.5px ${A("deep")}; }
.carisma-portal .cw-rs-time:active { transform: scale(0.97); }
.carisma-portal .cw-rs-time[aria-pressed="true"] {
  background: ${A("metal")};
  box-shadow: ${LIFT};
  color: ${A("on-metal")};
  text-shadow: ${A("on-metal-shadow")};
}
.carisma-portal .cw-rs-time.is-current {
  cursor: default;
  background: ${MIX("g0", 40)};
  box-shadow: none;
  outline: 1px dashed ${A("field")};
  outline-offset: -1px;
  color: ${A("muted")};
}
.carisma-portal .cw-rs-time__tag {
  font-family: ${LABEL};
  font-size: 11.5px;
  line-height: 1;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.14em;
}
.carisma-portal .cw-rs-time.is-current .cw-rs-time__clock { font-size: 14px; line-height: 1.05; }
.carisma-portal .cw-rs-skel { height: 48px; border-radius: 999px; }
.carisma-portal .cw-rs-skel--day { flex: none; width: 64px; height: 78px; border-radius: 16px; }
.carisma-portal .cw-rs-none {
  display: grid;
  justify-items: start;
  gap: 8px;
  padding: 22px 24px;
  border-radius: 20px;
  background: ${TILE};
  box-shadow: inset 0 0 0 1px ${A("hair")};
}
.carisma-portal .cw-rs-none__title { font-size: 17px; line-height: 1.35; font-weight: 500; color: ${A("ink")}; }
.carisma-portal .cw-rs-none__text { font-size: 15px; line-height: 1.55; color: ${A("muted")}; }
.carisma-portal .cw-rs-none__text a { color: ${A("text")}; text-decoration: underline; text-underline-offset: 3px; }
.carisma-portal .cw-rs-none .cw-btn { margin-top: 8px; }
.carisma-portal .cw-rs-alert {
  padding: 14px 18px;
  border-radius: 16px;
  background: ${A("bad-bg")};
  box-shadow: inset 0 0 0 1px ${MIX("bad", 16)};
  color: ${A("bad")};
  font-size: 15px;
  line-height: 1.5;
  font-weight: 500;
  animation: cw-rise 320ms var(--cw-soft) both;
}
.carisma-portal .cw-rs-note { margin-top: -6px; color: ${A("muted")}; }

/* ── Review bar: the change in words, then the one button that moves anything ── */
.carisma-portal .cw-rs-review { display: grid; gap: 16px; }
.carisma-portal .cw-rs-review > .cw-rs-note { margin: 0; font-size: 14px; line-height: 1.5; }
.carisma-portal .cw-rs-change { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 12px; font-size: 15px; line-height: 1.45; }
.carisma-portal .cw-rs-change__old {
  color: ${A("muted")};
  text-decoration: line-through;
  text-decoration-thickness: 1px;
  text-decoration-color: ${MIX("muted", 70)};
}
.carisma-portal .cw-rs-change__arrow { color: ${A("text")}; }
.carisma-portal .cw-rs-change__new { font-size: 17px; font-weight: 500; color: ${A("ink")}; }

/* ── Book a package session: the choices are a switch, never a second filled button ── */
.carisma-portal .cw-dialog .cw-pack-venues { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; }
.carisma-portal .cw-dialog .cw-pack-venues > .cw-btn { letter-spacing: 0.1em; }
.carisma-portal .cw-dialog .cw-pack-venues > .cw-btn[aria-pressed="true"] {
  background: ${A("tint")};
  box-shadow: inset 0 0 0 1.5px ${A("deep")}, 0 6px 14px -8px ${MIX("shadow-color", 60)};
  color: ${A("ink")};
}
/* Chosen: the brand diamond before the words (never colour alone). */
.carisma-portal .cw-dialog .cw-pack-venues > .cw-btn[aria-pressed="true"]::before {
  content: "";
  flex: none;
  width: 6px;
  height: 6px;
  background: ${A("mark")};
  transform: rotate(45deg);
}

/* ── Cancel, leave, pause: the summary card and its lines ────────────── */
.carisma-portal .cw-dialog--cancel .cw-dialog__body { gap: 16px; }
.carisma-portal .cw-cx-swap {
  padding: 6px 18px;
  border-radius: 16px;
  background: ${A("tint")};
  font-size: 15px;
  line-height: 1.5;
  color: ${A("ink")};
}
.carisma-portal .cw-cx-summary {
  display: grid;
  gap: 8px;
  padding: 22px 24px;
  border-radius: 20px;
  background: ${TILE};
  box-shadow: inset 0 0 0 1px ${A("hair")};
  font-size: 15.5px;
  line-height: 1.55;
  color: ${A("ink")};
}
.carisma-portal .cw-cx-summary > .cw-label { color: ${A("text")}; }
.carisma-portal .cw-cx-summary--warn { background: ${A("due-bg")}; box-shadow: inset 0 0 0 1px ${A("due-line")}; }
.carisma-portal .cw-cx-summary--warn > .cw-label { color: ${A("due")}; }
.carisma-portal .cw-cx-summary--ok { background: ${A("ok-bg")}; box-shadow: none; }
.carisma-portal .cw-cx-summary--ok > .cw-label { color: ${A("ok")}; }
.carisma-portal .cw-cx-summary--bad { background: ${A("bad-bg")}; box-shadow: inset 0 0 0 1px ${MIX("bad", 14)}; }
.carisma-portal .cw-cx-summary--bad > .cw-label { color: ${A("bad")}; }
/* Leave Carisma Circle: the points under the amount speak in the summary's own tone (never the brand colour on rose). */
.carisma-portal .cw-cx-summary--bad > .cw-circle__points { margin: 0; color: ${A("bad")}; font-size: 15px; }
.carisma-portal .cw-cx-summary__amount {
  font-family: ${DISPLAY};
  font-weight: 400;
  font-size: 34px;
  line-height: 1.05;
  letter-spacing: 0.01em;
  color: ${A("ink")};
}
.carisma-portal .cw-cx-line { font-size: 15.5px; line-height: 1.55; color: ${A("ink")}; }
.carisma-portal .cw-cx-policy { max-width: 60ch; }

/* ── Toast: the ink card, its action an outlined pill (wraps under the words when they need the room) ── */
.carisma-portal .cw-toast {
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  padding: 14px 16px 14px 20px;
  border-radius: 20px;
  font-size: 15px;
  line-height: 1.45;
}
.carisma-portal .cw-toast::before {
  content: "";
  flex: none;
  width: 6px;
  height: 6px;
  background: ${A("brand")};
  transform: rotate(45deg);
}
.carisma-portal .cw-toast--bad::before { background: ${A("bad-bg")}; border-radius: 50%; transform: none; width: 8px; height: 8px; }
.carisma-portal .cw-toast__text { flex: 1 1 220px; }
.carisma-portal .cw-toast__action {
  min-height: 44px;
  margin: -4px -4px -4px 20px;
  padding: 0 16px;
  border-radius: 999px;
  box-shadow: inset 0 0 0 1px ${MIX("g0", 45)};
  font-family: ${LABEL};
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  text-decoration: none;
  transition: box-shadow 300ms var(--cw-soft), background 300ms var(--cw-soft);
}
.carisma-portal .cw-toast__action:hover { background: ${MIX("g0", 12)}; box-shadow: inset 0 0 0 1px ${MIX("g0", 80)}; }

/* ── A phone: the sheet rises from the bottom edge, buttons full width ── */
@media (max-width: 760px) {
  .carisma-portal .cw-dialog {
    width: 100%;
    max-height: 90vh;
    max-height: 90dvh;
    margin: auto 0 0;
    border-radius: 28px 28px 0 0;
  }
  .carisma-portal .cw-dialog[open] { animation: cw-sheet-in 420ms cubic-bezier(0.32, 0.72, 0, 1) both; }
  .carisma-portal .cw-dialog__grab {
    display: block;
    flex: none;
    width: 40px;
    height: 4px;
    margin: 10px auto 0;
    border-radius: 2px;
    background: ${A("field")};
    opacity: 0.4;
  }
  .carisma-portal .cw-dialog__head { padding: 16px 16px 14px 22px; }
  .carisma-portal .cw-dialog__heading::after,
  .carisma-portal .cw-dialog__heading::before { margin: 10px 0 8px; }
  .carisma-portal .cw-dialog__body { padding: 2px 22px 24px; gap: 20px; }
  .carisma-portal .cw-dialog__foot { padding: 14px 22px calc(16px + env(safe-area-inset-bottom, 0px)); }
  .carisma-portal .cw-rs-days { margin: 0 -22px; padding: 10px 22px 12px; scroll-padding: 0 22px; gap: 8px; }
  .carisma-portal .cw-rs-grid { grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 8px; }
  .carisma-portal .cw-cx-summary { padding: 18px 20px; }
  .carisma-portal .cw-cx-summary__amount { font-size: 30px; }
  .carisma-portal :is(.cw-rs-review__actions, .cw-cx-actions) { flex-direction: column; align-items: stretch; gap: 10px; }
  .carisma-portal :is(.cw-rs-review__actions, .cw-cx-actions) > .cw-btn { flex: none; width: 100%; min-height: 48px; }
  .carisma-portal .cw-rs-other__input { min-width: 0; width: 100%; }
  .carisma-portal .cw-toast__action { padding: 0 14px; letter-spacing: 0.12em; }
}
`;
//# sourceMappingURL=dialogs.js.map