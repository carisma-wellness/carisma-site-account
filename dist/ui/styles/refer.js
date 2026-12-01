/**
 * Refer a friend (account-elevation WP5, 1 Dec 2026): the hero with the friend's invitation as a keepsake, one
 * share card (brand switch, link, Share on WhatsApp, Copy message, the message, the typed code), the reward
 * ladder standing above one path, the friends as ledger rows.
 *
 * Same contract as every portal sheet: each rule starts `.carisma-portal`, colours are `var(--cw-acct2-*)` only
 * (alpha through color-mix), headings take their type through the private `--cw-h-*` properties, media queries
 * at 1024 / 760 only. Built on the parts (hero band, card, keepsake, segmented switch, chips, rows, avatar,
 * note); this sheet places them and draws the two objects of its own: the invitation and the ladder.
 */
const A = (name) => `var(--cw-acct2-${name})`;
const MIX = (name, pct) => `color-mix(in srgb, var(--cw-acct2-${name}) ${pct}%, transparent)`;
const MONO = 'ui-monospace, "SF Mono", Menlo, monospace';
const FOIL = `radial-gradient(120% 120% at 100% 0%, ${A("g0")} 0%, ${MIX("g0", 0)} 55%), linear-gradient(140deg, ${A("g0")} 0%, ${A("tint2")} 55%, ${A("tint")} 100%)`;
/** Column gap of the ladder, used again to find each card's centre for the path. */
const GAP = "16px";
/** Where the path starts (the first card's centre) and how far it runs (to the last step reached). */
const EDGE = `calc((100% - (var(--cw-refer-n, 3) - 1) * ${GAP}) / (2 * var(--cw-refer-n, 3)))`;
const RUN = `max(0px, calc((var(--cw-refer-d, 0) - 1) * ((100% - (var(--cw-refer-n, 3) - 1) * ${GAP}) / var(--cw-refer-n, 3) + ${GAP})))`;
const PGAP = "10px";
const PEDGE = `calc((100% - (var(--cw-refer-n, 3) - 1) * ${PGAP}) / (2 * var(--cw-refer-n, 3)))`;
const PRUN = `max(0px, calc((var(--cw-refer-d, 0) - 1) * ((100% - (var(--cw-refer-n, 3) - 1) * ${PGAP}) / var(--cw-refer-n, 3) + ${PGAP})))`;
const NODE_RING = `0 0 0 4px ${A("g0")}, 0 0 0 9px ${MIX("shadow-color", 14)}, inset 0 1px 0 ${MIX("g0", 50)}`;
export const PORTAL_REFER_CSS = `/* ── Refer a friend ──────────────────────────────────────────────────── */
.carisma-portal .cw-rec--refer .cw-section > .cw-refer__privacy { margin-top: 14px; }

/* ── The invitation: the friend's gift as a keepsake beside the headline ── */
.carisma-portal .cw-rec--refer .cw-hero__side { align-self: center; }
.carisma-portal .cw-refer__invite {
  width: 360px;
  max-width: 100%;
  aspect-ratio: 1.5;
  background: ${FOIL};
  box-shadow: 0 34px 60px -32px ${MIX("shadow-color", 65)}, inset 0 0 0 1px ${MIX("g0", 90)};
  transform: rotate(2.2deg);
}
.carisma-portal .cw-refer__invitetop,
.carisma-portal .cw-refer__invitefoot { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.carisma-portal .cw-refer__invitetop .cw-icon { flex: none; width: 22px; height: 22px; color: ${A("text")}; }
.carisma-portal .cw-refer__offer { display: block; font-size: 54px; line-height: 1; text-transform: ${A("case")}; letter-spacing: ${A("track")}; overflow-wrap: anywhere; }
.carisma-portal .cw-refer__cond { margin: 8px 0 0; font-size: 15px; line-height: 1.5; color: ${A("body")}; text-wrap: pretty; }
.carisma-portal .cw-refer__code { font-family: ${MONO}; font-size: 15px; font-weight: 600; letter-spacing: 0.2em; color: ${A("ink")}; user-select: all; overflow-wrap: anywhere; }

/* ── The share card ──────────────────────────────────────────────────── */
/* Refer a friend, the hub (WebReferHub, 24 Nov 2026; restyled 1 Dec 2026): the link card with the brand switch,
   Share on WhatsApp and Copy message. Marker: referral-flow-20261124 */
.carisma-portal .cw-refer__cardhead { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.carisma-portal .cw-refer__cardhead .cw-sub { margin: 4px 0 0; }
.carisma-portal .cw-refer__switch { flex: none; }
.carisma-portal .cw-refer__tab:focus-visible { outline: 2px solid ${A("ink")}; outline-offset: 2px; }
.carisma-portal .cw-refer__panel { display: block; }
.carisma-portal .cw-refer__panel[hidden] { display: none; }
.carisma-portal .cw-refer__linkrow {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 18px;
  padding: 6px 6px 6px 22px;
  border-radius: 999px;
  background: ${A("g0")};
  box-shadow: inset 0 0 0 1.5px ${A("field")};
}
.carisma-portal .cw-refer__url {
  flex: 1 1 auto;
  min-width: 0;
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 16.5px;
  line-height: 1.4;
  color: ${A("ink")};
  user-select: all;
}
.carisma-portal .cw-refer__linkrow > .cw-refer__copy { flex: none; }
.carisma-portal :is(.cw-refer__copy, .cw-refer__way, .cw-refer__remind) { gap: 9px; }
.carisma-portal :is(.cw-refer__copy, .cw-refer__way, .cw-refer__remind) .cw-icon { flex: none; }
.carisma-portal .cw-refer__ways { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 12px; margin-top: 14px; }
.carisma-portal .cw-refer__way { width: 100%; min-width: 0; }
.carisma-portal .cw-refer__preview {
  position: relative;
  margin: 22px 0 0;
  padding: 18px 20px;
  border-radius: 6px 20px 20px 20px;
  background: ${A("g1")};
  box-shadow: inset 0 0 0 1px ${A("hair")};
  font-size: 15px;
  line-height: 1.6;
  color: ${A("ink")};
  overflow-wrap: anywhere;
}
.carisma-portal .cw-refer__preview > .cw-label { display: block; margin-bottom: 8px; }
.carisma-portal .cw-refer__typed {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px 16px;
  flex-wrap: wrap;
  margin: 18px 0 0;
  padding-top: 18px;
  box-shadow: inset 0 1px 0 ${A("hair")};
  font-size: 15px;
  line-height: 1.5;
  color: ${A("body")};
}
.carisma-portal .cw-refer__codeinline {
  padding: 9px 16px;
  border-radius: 12px;
  background: ${A("g0")};
  box-shadow: inset 0 0 0 1.5px ${A("field")};
  font-family: ${MONO};
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.2em;
  color: ${A("ink")};
  user-select: all;
  overflow-wrap: anywhere;
}
/* Why the code cannot be shared here yet (canRefer false): said where Share would be. */
.carisma-portal .cw-refer__blockednote { margin-top: 18px; }
.carisma-portal .cw-refer__blocked { margin: 0; font-size: 15px; line-height: 1.5; color: ${A("ink")}; max-width: 62ch; text-wrap: pretty; }

/* ── Paused: one quiet card, the rewards still below it ───────────────── */
.carisma-portal .cw-refer__paused { display: flex; align-items: center; gap: 18px; }
.carisma-portal .cw-refer__paused .cw-sub { margin: 4px 0 0; }

/* ── The rewards card: caption, the ladder above one path, the footer ─── */
.carisma-portal .cw-refer__cap { display: flex; align-items: baseline; justify-content: space-between; gap: 8px 20px; flex-wrap: wrap; }
.carisma-portal .cw-refer__count { margin: 8px 0 0; font-size: 19px; }
.carisma-portal .cw-refer__cap > .cw-sub { margin: 0; }
.carisma-portal .cw-refer__n { margin-left: 6px; color: ${A("muted")}; }
.carisma-portal .cw-refer__ladder {
  position: relative;
  display: grid;
  grid-template-columns: repeat(var(--cw-refer-n, 3), minmax(0, 1fr));
  gap: ${GAP};
  margin: 26px 0 0;
  padding: 0 0 44px;
  list-style: none;
}
.carisma-portal .cw-refer__ladder::before,
.carisma-portal .cw-refer__ladder::after {
  content: "";
  position: absolute;
  left: ${EDGE};
  bottom: 9px;
  height: 6px;
  border-radius: 999px;
}
.carisma-portal .cw-refer__ladder::before { right: ${EDGE}; background: ${A("hair")}; box-shadow: inset 0 1px 1px ${MIX("shadow-color", 12)}; }
.carisma-portal .cw-refer__ladder::after { width: ${RUN}; background: ${A("metal")}; box-shadow: inset 0 1px 0 ${MIX("g0", 50)}; }
.carisma-portal .cw-refer__step { position: relative; min-width: 0; }
.carisma-portal .cw-refer__step::after {
  content: "";
  position: absolute;
  z-index: 1;
  left: 50%;
  bottom: -41px;
  width: 18px;
  height: 18px;
  margin-left: -9px;
  border-radius: 50%;
  background: ${A("metal")};
  box-shadow: 0 0 0 4px ${A("g0")}, inset 0 1px 0 ${MIX("g0", 50)};
}
.carisma-portal .cw-refer__step--way:last-of-type::after,
.carisma-portal .cw-refer__step--way:has(+ :is(.cw-refer__step--next, .cw-refer__step--later))::after { box-shadow: ${NODE_RING}; }
.carisma-portal :is(.cw-refer__step--next, .cw-refer__step--later)::after { background: ${A("g0")}; box-shadow: 0 0 0 4px ${A("g0")}, inset 0 0 0 2px ${A("field")}; }
.carisma-portal .cw-refer__reward {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
  height: 100%;
  min-height: 176px;
  padding: 20px 22px;
  border-radius: 20px;
  background: ${A("g0")};
  box-shadow: inset 0 0 0 1px ${A("hair")};
}
.carisma-portal .cw-refer__step--won .cw-refer__reward {
  background: ${FOIL};
  box-shadow: 0 22px 40px -28px ${MIX("shadow-color", 60)}, inset 0 0 0 1px ${MIX("g0", 90)};
}
.carisma-portal .cw-refer__step--won .cw-refer__reward::before {
  content: "";
  position: absolute;
  inset: 8px;
  border-radius: 13px;
  box-shadow: inset 0 0 0 1px ${A("key")};
  pointer-events: none;
}
.carisma-portal .cw-refer__step--way .cw-refer__reward { box-shadow: inset 0 0 0 1.5px ${A("deep")}; }
.carisma-portal :is(.cw-refer__step--next, .cw-refer__step--later) .cw-refer__reward { background: transparent; box-shadow: none; border: 1.5px dashed ${A("field")}; }
.carisma-portal .cw-refer__rh { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.carisma-portal .cw-refer__rv > * { display: block; }
.carisma-portal .cw-refer__amt { font-size: clamp(2rem, 1.6rem + 0.9vw, 2.625rem); }
.carisma-portal :is(.cw-refer__step--next, .cw-refer__step--later) .cw-refer__amt { color: ${A("muted")}; }
.carisma-portal .cw-refer__rv > .cw-fine { margin-top: 6px; }
.carisma-portal .cw-refer__foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px 28px;
  flex-wrap: wrap;
  margin-top: 24px;
  padding-top: 20px;
  box-shadow: inset 0 1px 0 ${A("hair")};
}
.carisma-portal .cw-refer__tot { display: flex; gap: 28px; }
.carisma-portal .cw-refer__tot > div > * { display: block; }
.carisma-portal .cw-refer__tot .cw-num { margin-top: 6px; font-size: 26px; }
.carisma-portal .cw-refer__terms { margin: 0; max-width: 40ch; text-wrap: pretty; }
.carisma-portal .cw-refer__foot > .cw-refer__terms:only-child { max-width: 62ch; }
.carisma-portal .cw-rec--refer > .cw-refer__terms { max-width: 62ch; }
.carisma-portal .cw-refer__pending { margin: 12px 0 0; font-size: 15px; line-height: 1.5; font-weight: 500; color: ${A("ok")}; }
.carisma-portal .cw-refer__rewards > .cw-refer__gifts { margin-top: 24px; }

/* ── Your friends: rows (initial, name, brand, chip, Remind) ──────────── */
.carisma-portal .cw-refer__friend .cw-row__actions { gap: 10px; }

@media (max-width: 760px) {
  .carisma-portal .cw-refer__invite { width: 100%; transform: none; }
  .carisma-portal .cw-refer__offer { font-size: 44px; }
  .carisma-portal .cw-refer__switch { width: 100%; }
  .carisma-portal .cw-refer__linkrow { flex-wrap: wrap; border-radius: 22px; padding: 14px 14px 10px 18px; }
  .carisma-portal .cw-refer__url { width: 100%; font-size: 15.5px; }
  /* Copy link takes the row's full width: the row is a wrapping row here, so the width is set, never a basis. */
  .carisma-portal .cw-refer__linkrow > .cw-refer__copy { width: 100%; }
  .carisma-portal .cw-refer__ways { grid-template-columns: minmax(0, 1fr); }
  .carisma-portal .cw-refer__typed { justify-content: flex-start; }
  .carisma-portal .cw-refer__paused { align-items: flex-start; }
  /* The ladder runs down the page: the path on the left, one row per step. */
  .carisma-portal .cw-refer__ladder { grid-template-columns: minmax(0, 1fr); grid-auto-rows: 1fr; gap: ${PGAP}; margin-top: 22px; padding: 0 0 0 34px; }
  .carisma-portal .cw-refer__ladder::before,
  .carisma-portal .cw-refer__ladder::after { left: 6px; right: auto; bottom: auto; top: ${PEDGE}; width: 6px; }
  .carisma-portal .cw-refer__ladder::before { bottom: ${PEDGE}; height: auto; }
  .carisma-portal .cw-refer__ladder::after { width: 6px; height: ${PRUN}; }
  .carisma-portal .cw-refer__step::after { left: -34px; bottom: auto; top: 50%; margin: -9px 0 0 0; }
  .carisma-portal .cw-refer__reward { flex-direction: row; align-items: center; min-height: 0; padding: 16px 18px; }
  .carisma-portal .cw-refer__rh { flex-direction: column; align-items: flex-start; gap: 8px; }
  .carisma-portal .cw-refer__rv { text-align: right; }
  .carisma-portal .cw-refer__amt { font-size: 32px; }
  .carisma-portal .cw-refer__tot { gap: 20px; }
}
`;
//# sourceMappingURL=refer.js.map