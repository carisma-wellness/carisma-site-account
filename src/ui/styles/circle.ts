/**
 * Carisma Circle on the member account (account-elevation WP4, 1 Dec 2026): the Credit & rewards page (hero, level
 * journey, reward cards, ways to earn, activity, member number, offers, leave), the Overview card, the Wallet's credit
 * card, the hero's level pills and the Circle blocks in Details. Same contract as every portal sheet: each rule starts
 * `.carisma-portal`, colours are `--cw-acct2-*` tokens only (alpha through color-mix; test/portal-wave1.test.mjs
 * reads PORTAL_RULES_CSS for hex and rgba), media queries at 760 only.
 *
 * The Circle PARTS (`.cc-*`: the jewel slot, the lists of what a level unlocks / gives) keep their own shared sheet
 * (`circlePartsCSS`, appended unchanged at the end); this sheet only places them.
 *
 * A Circle slot is drawn `hidden` and stays out of the layout until browser.ts fills it, so a site whose member read
 * answers enabled:false renders pixel-for-pixel what it rendered before.
 */
const A = (name: string) => `var(--cw-acct2-${name})`;
const MIX = (name: string, pct: number) => `color-mix(in srgb, var(--cw-acct2-${name}) ${pct}%, transparent)`;
const LABEL = "var(--cw-account-label-font)";
const HAIR = `inset 0 1px 0 ${A("hair")}`;

export const PORTAL_CIRCLE_CSS = `
/* ── Carisma Circle on the member account (account-elevation WP4) ──── */
/* ── Slots: nothing until filled ─────────────────────────────────────── */
.carisma-portal .cw-circle-slot[hidden], .carisma-portal [data-cw-circle-rail][hidden] { display: none !important; }
.carisma-portal .cw-circle-slot { display: contents; }

/* ── The jewel on its soft glow (words beside or under it, never on it) ── */
.carisma-portal .cw-cc-jewel { position: relative; display: grid; place-items: center; flex: none; }
.carisma-portal .cw-cc-jewel::before {
  content: ""; position: absolute; inset: 6% 2% 14%; border-radius: 50%;
  background: radial-gradient(closest-side, ${A("g0")} 0%, ${A("glow")} 55%, transparent 100%);
}
.carisma-portal .cw-cc-jewel > * { position: relative; filter: drop-shadow(0 22px 22px ${MIX("shadow-color", 28)}); }
.carisma-portal .cw-cc-jewel--hero { padding: 8px 4px; }
.carisma-portal .cw-cc-pilljewel { display: inline-grid; place-items: center; flex: none; }
.carisma-portal .cw-cc-lvl { font-size: 15px; line-height: 1.4; font-weight: 500; color: ${A("ink")}; }
.carisma-portal .cw-cc-read { color: ${A("body")}; }
.carisma-portal .cw-cc-hold { margin-top: 14px; }

/* ── Credit & rewards: the hero band ─────────────────────────────────── */
.carisma-portal .cw-cc-top { display: grid; min-width: 0; }
.carisma-portal .cw-cc-herofig { margin-top: 4px; }
.carisma-portal .cw-cc-big { align-items: flex-end; flex-wrap: wrap; gap: 6px 18px; }
.carisma-portal .cw-cc-big > .cw-cc-read { padding-bottom: 10px; font-size: 15px; line-height: 1.5; }
.carisma-portal .cw-cc-big .cw-cc-dot { display: block; width: 0; height: 0; overflow: hidden; }
.carisma-portal .cw-cc-facts { margin-top: 18px; }
.carisma-portal .cw-cc-fact { white-space: normal; line-height: 1.35; padding-top: 7px; padding-bottom: 7px; }
.carisma-portal .cw-cc-fact--ending { background: ${A("due-bg")}; box-shadow: inset 0 0 0 1px ${A("due-line")}; color: ${A("due")}; }
.carisma-portal .cw-cc-fact--ending b { color: ${A("due")}; }
.carisma-portal .cw-cc-heroacts { margin-top: 24px; }
.carisma-portal .cw-cc-herofig > .cw-cc-cond { margin-top: 16px; max-width: 62ch; }

/* ── The level journey: five stones stand above one path; nothing crosses a stone ── */
.carisma-portal .cw-cc-journey__cap { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px 20px; }
.carisma-portal .cw-cc-journey__next { margin-top: 8px; font-size: 19px; }
.carisma-portal .cw-cc-journey__paid { font-size: 15px; color: ${A("body")}; }
.carisma-portal .cw-cc-journey__paid b { font-weight: 600; color: ${A("ink")}; }
.carisma-portal .cw-cc-journey__track { position: relative; margin-top: 28px; }
.carisma-portal .cw-cc-journey__path {
  position: absolute; left: calc(50% / var(--cw-cc-n, 5)); right: calc(50% / var(--cw-cc-n, 5)); top: 136px; height: 6px;
  border-radius: 999px; background: ${A("hair")}; box-shadow: inset 0 1px 1px ${MIX("shadow-color", 12)};
}
.carisma-portal .cw-cc-journey__fill {
  position: absolute; left: 0; top: 0; bottom: 0; width: var(--cw-cc-fill, 0%); border-radius: 999px;
  background: ${A("metal")}; box-shadow: inset 0 1px 0 ${MIX("g0", 50)};
}
.carisma-portal .cw-cc-stones { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(var(--cw-cc-n, 5), minmax(0, 1fr)); }
.carisma-portal .cw-cc-stone { position: relative; display: flex; flex-direction: column; align-items: center; text-align: center; padding: 0 6px; min-width: 0; }
.carisma-portal .cw-cc-stone__jewel { display: grid; place-items: end center; height: 116px; }
.carisma-portal .cw-cc-stone__node { position: relative; z-index: 1; margin-top: 14px; flex: none; }
.carisma-portal .cw-cc-stone__text { display: grid; justify-items: center; gap: 2px; margin-top: 18px; min-width: 0; }
.carisma-portal .cw-cc-stone__text > b { font-size: 15.5px; line-height: 1.4; font-weight: 500; color: ${A("ink")}; }
.carisma-portal .cw-cc-stone__text > span:not(.cw-chip) { font-size: 14px; line-height: 1.45; color: ${A("muted")}; }
.carisma-portal .cw-cc-stone__chip { margin-top: 10px; justify-self: center; }
.carisma-portal .cw-cc-stone--far .cw-cc-stone__jewel { opacity: 0.55; filter: grayscale(0.3); }
.carisma-portal .cw-cc-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px; margin-top: 30px; padding-top: 28px; box-shadow: ${HAIR}; }
.carisma-portal .cw-cc-cols > .cw-cc-col { margin-top: 0; align-content: start; }
.carisma-portal .cw-cc-col--own:only-child { grid-column: 1 / -1; }
.carisma-portal .cw-cc-perk .cw-link { margin-left: 0.4em; white-space: nowrap; }
.carisma-portal .cw-cc-col .cc-gives__until { display: block; width: 100%; margin-top: 2px; font-family: var(--cw-account-body-font); font-size: 14px; line-height: 1.45; font-weight: 400; letter-spacing: 0; text-transform: none; color: ${A("muted")}; }
.carisma-portal .cw-cc-soon { display: block; margin-top: 4px; font-size: 14px; line-height: 1.45; color: ${A("muted")}; }
.carisma-portal .cw-cc-journey__foot { margin-top: 26px; padding-top: 18px; box-shadow: ${HAIR}; }

/* ── What your credit buys: photo cards (or the designed no-photo card, D8) ── */
.carisma-portal .cw-cc-buys { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
.carisma-portal .cw-cc-buy { min-width: 0; }
.carisma-portal .cw-cc-buy__in {
  display: flex; flex-direction: column; height: 100%; overflow: hidden; border-radius: 22px; background: ${A("g0")};
  box-shadow: 0 22px 44px -30px ${MIX("shadow-color", 50)}, inset 0 0 0 1px ${A("hair")}; color: inherit; text-decoration: none;
  transition: box-shadow 300ms var(--cw-soft), transform 300ms var(--cw-soft);
}
.carisma-portal a.cw-cc-buy__in:hover { transform: translateY(-2px); box-shadow: 0 26px 48px -28px ${MIX("shadow-color", 55)}, inset 0 0 0 1px ${A("field")}; }
.carisma-portal .cw-cc-buy__fig { position: relative; margin: 0; height: 190px; overflow: hidden; background: ${A("tint")}; }
.carisma-portal .cw-cc-buy__fig > img { display: block; width: 100%; height: 100%; object-fit: cover; }
.carisma-portal .cw-cc-buy--far .cw-cc-buy__fig > img { filter: saturate(0.75); }
.carisma-portal .cw-cc-buy__fig--none {
  display: grid; place-items: center; align-content: center; gap: 12px; color: ${A("text")};
  background: linear-gradient(150deg, ${A("g0")} 0%, ${A("tint")} 58%, ${A("tint2")} 100%);
}
.carisma-portal .cw-cc-buy__mark {
  display: grid; place-items: center; width: 60px; height: 60px; border-radius: 50%; color: ${A("jgold")};
  background: ${MIX("g0", 80)}; box-shadow: inset 0 0 0 1px ${A("key")}, 0 12px 24px -16px ${MIX("shadow-color", 50)};
}
.carisma-portal .cw-cc-buy__brand { font-family: ${LABEL}; font-size: 12px; line-height: 1.4; font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase; color: ${A("text")}; }
.carisma-portal .cw-cc-buy__fig .cw-cc-buy__tag { position: absolute; left: 14px; top: 14px; }
.carisma-portal .cw-cc-buy__fig .cw-cc-buy__tag:not(.cw-chip--ok) { background: ${MIX("g0", 92)}; }
.carisma-portal .cw-cc-buy__body { display: flex; flex: 1; flex-direction: column; gap: 4px; padding: 18px 20px 20px; }
.carisma-portal .cw-cc-buy__mins { font-size: 15px; line-height: 1.45; color: ${A("body")}; }
.carisma-portal .cw-cc-buy__body > .cw-mini { display: block; flex: none; margin-top: auto; }
.carisma-portal .cw-cc-buy__body > :nth-last-child(3) { margin-bottom: 14px; }
.carisma-portal .cw-cc-buy__line { margin-top: 10px; font-size: 15px; line-height: 1.45; color: ${A("ink")}; }

/* ── More ways to earn: one card of rows ─────────────────────────────── */
.carisma-portal .cw-cc-earn__list { list-style: none; margin: 0; padding: 0; }
.carisma-portal .cw-cc-earn__list > .cw-line:first-child { padding-top: 0; }
.carisma-portal .cw-cc-earn__text { display: grid; gap: 2px; min-width: 0; }
.carisma-portal .cw-cc-earn__end { display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 10px 18px; }
.carisma-portal .cw-cc-earn__acts { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px 18px; }
.carisma-portal .cw-cc-earn__foot { margin-top: 4px; padding-top: 16px; box-shadow: ${HAIR}; }
.carisma-portal .cw-cc-earn__card > .cw-circle-prefs__msg { margin-top: 10px; }

/* ── Activity: ledger rows, state chip, amount over points ───────────── */
.carisma-portal .cw-cc-act > .cw-section__head { align-items: baseline; }
.carisma-portal .cw-cc-saved { font-size: 15px; color: ${A("body")}; }
.carisma-portal .cw-cc-saved > b { font-weight: 600; color: ${A("ink")}; white-space: nowrap; font-variant-numeric: tabular-nums lining-nums; }
.carisma-portal .cw-circle-act { list-style: none; margin: 0; padding: 0; }
.carisma-portal .cw-circle-act__row { min-height: 68px; }
.carisma-portal .cw-circle-act__label { overflow-wrap: anywhere; }
.carisma-portal .cw-circle-act__amt { min-width: 86px; text-align: right; white-space: nowrap; }
.carisma-portal .cw-circle-act__amt--out { color: ${A("ink")}; }
.carisma-portal .cw-cc-act > .cw-circle-act__more, .carisma-portal .cw-cc-act > .cw-tlink { margin-top: 16px; justify-self: start; }

/* ── Overview: the Circle card ───────────────────────────────────────── */
.carisma-portal .cw-cc-ov { display: grid; align-content: start; min-width: 0; }
.carisma-portal .cw-cc-ov__head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; margin-bottom: 18px; }
.carisma-portal .cw-cc-ov__top { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 26px; align-items: center; }
.carisma-portal .cw-cc-ov__fig > .cw-cc-bal { margin-top: 8px; }
.carisma-portal .cw-cc-ov__fig > .cw-cc-read { margin-top: 8px; font-size: 15px; line-height: 1.55; }
.carisma-portal .cw-cc-ov__fig > .cw-cc-line { margin-top: 6px; }
.carisma-portal .cw-cc-next { margin-top: 22px; }
.carisma-portal .cw-cc-track { margin-top: 22px; }
.carisma-portal .cw-cc-track > .cw-track { gap: 14px; }
.carisma-portal .cw-cc-track__stone { display: grid; place-items: center; }
.carisma-portal .cw-cc-track .cw-path { min-width: 0; }
.carisma-portal .cw-cc-track__legend b, .carisma-portal .cw-cc-track .cw-track__legend b { font-weight: 600; color: ${A("ink")}; }
.carisma-portal .cw-cc-lift {
  position: absolute; top: 11px; height: 6px; border-radius: 999px; opacity: 0.55;
  background: repeating-linear-gradient(135deg, ${A("jgold")} 0 3px, transparent 3px 6px);
}
.carisma-portal .cw-cc-ov > .cw-cc-unlocks { margin-top: 22px; }
.carisma-portal .cw-cc-ov > .cw-cc-cond { margin-top: 20px; padding-top: 16px; box-shadow: ${HAIR}; }

/* ── A member who left (W3), then the tail: member number, offers and reminders, leave ── */
.carisma-portal .cw-circle-left { display: grid; gap: 8px; justify-items: start; align-content: start; }
.carisma-portal .cw-circle-left .cw-actions { margin-top: 8px; }

.carisma-portal .cw-cc-tail { align-items: stretch; }
.carisma-portal .cw-cc-tail:not(:has(.cw-circle-prefs)) { grid-template-columns: minmax(0, 1fr); }
.carisma-portal .cw-cc-member__n { margin-top: 12px; letter-spacing: 0.08em; color: ${A("display")}; }
.carisma-portal .cw-cc-member > .cw-fine { margin-top: 12px; }
.carisma-portal .cw-cc-member + .cw-cc-fineprint { margin-top: 18px; padding-top: 18px; box-shadow: ${HAIR}; }
.carisma-portal .cw-circle-prefs__card { display: grid; margin-top: 6px; }
.carisma-portal .cw-circle-prefs__row { display: grid; grid-template-columns: 24px minmax(0, 1fr); align-items: start; gap: 14px; padding: 14px 0; }
.carisma-portal .cw-circle-prefs__row ~ .cw-circle-prefs__row { box-shadow: ${HAIR}; }
.carisma-portal .cw-circle-prefs__box { width: 22px; height: 22px; margin: 1px 0 0; accent-color: ${A("text")}; cursor: pointer; }
.carisma-portal .cw-circle-prefs__box:focus-visible { outline: 2px solid ${A("brand")}; outline-offset: 2px; }
.carisma-portal .cw-circle-prefs__box[disabled] { cursor: progress; opacity: 0.6; }
.carisma-portal .cw-circle-prefs__label { font-size: 15.5px; line-height: 1.5; color: ${A("ink")}; cursor: pointer; }
.carisma-portal .cw-circle-prefs__note { margin: -6px 0 8px 38px; font-size: 14px; line-height: 1.45; color: ${A("body")}; }
.carisma-portal .cw-circle-prefs__fine { margin-top: 6px; padding-top: 16px; box-shadow: ${HAIR}; }
.carisma-portal .cw-circle-prefs__msg { font-size: 14px; line-height: 1.45; }
.carisma-portal .cw-circle-prefs__msg:empty { display: none; }
.carisma-portal .cw-circle-prefs__card > .cw-circle-prefs__msg:not(:empty) { margin-top: 10px; }
.carisma-portal .cw-circle-prefs__msg--ok { color: ${A("ok")}; }
.carisma-portal .cw-circle-prefs__msg--bad { color: ${A("bad")}; }
.carisma-portal .cw-circle-leave { text-align: center; }
.carisma-portal .cw-circle-leave__btn { padding: 0; border: 0; background: none; font: inherit; color: ${A("ink")}; cursor: pointer; }

/* ── Circle profile in Details (W4): comfort, birthday, WhatsApp updates ── */
.carisma-portal .cw-circle-profile { display: grid; gap: 44px; margin-top: 44px; }
.carisma-portal .cw-circle-profile__card { display: grid; gap: 18px; }
.carisma-portal .cw-comfort__group { display: grid; gap: 10px; border: 0; margin: 0; padding: 0; min-width: 0; }
.carisma-portal .cw-comfort__opts { display: flex; flex-wrap: wrap; gap: 8px; }
.carisma-portal .cw-comfort__opt { position: relative; display: inline-flex; }
.carisma-portal .cw-comfort__radio { position: absolute; opacity: 0; width: 1px; height: 1px; margin: 0; }
.carisma-portal .cw-comfort__chip {
  display: inline-flex; align-items: center; min-height: 44px; padding: 0 18px; border-radius: 999px;
  box-shadow: inset 0 0 0 1.5px ${A("field")}; background: ${MIX("g0", 78)};
  font-size: 15px; line-height: 1.3; color: ${A("ink")}; cursor: pointer; transition: box-shadow 300ms var(--cw-soft);
}
.carisma-portal .cw-comfort__chip:hover { box-shadow: inset 0 0 0 1.5px ${A("deep")}; }
.carisma-portal .cw-comfort__radio:checked + .cw-comfort__chip { background: ${A("metal")}; color: ${A("on-metal")}; box-shadow: 0 10px 20px -14px ${MIX("shadow-color", 60)}; }
.carisma-portal .cw-comfort__radio:focus-visible + .cw-comfort__chip { outline: 2px solid ${A("brand")}; outline-offset: 2px; }
.carisma-portal .cw-comfort__radio[disabled] + .cw-comfort__chip { cursor: progress; opacity: 0.6; }
.carisma-portal .cw-circle-bday .cw-circle__level { font-size: 17px; line-height: 1.35; font-weight: 500; color: ${A("ink")}; }
.carisma-portal .cw-circle-bday .cw-circle__rule { font-size: 15px; line-height: 1.5; color: ${A("body")}; }
.carisma-portal .cw-bday__row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.carisma-portal .cw-bday__select {
  min-height: 48px; padding: 0 14px; border: 0; border-radius: 14px; box-shadow: inset 0 0 0 1.5px ${A("field")};
  background: ${A("g0")}; color: ${A("ink")}; font: inherit; font-size: 15px;
}
.carisma-portal .cw-bday__select:focus-visible { outline: 2px solid ${A("brand")}; outline-offset: 2px; }
.carisma-portal .cw-circle-earn__missing { display: block; margin-top: 2px; font-size: 14px; line-height: 1.45; color: ${A("muted")}; }

/* ── Wallet line: the Carisma credit card ────────────────────────────── */
.carisma-portal .cw-cc-wallet { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; gap: 26px; align-items: center; }
.carisma-portal .cw-cc-wallet__fig > .cw-cc-bal { margin-top: 10px; }
.carisma-portal .cw-cc-wallet__fig > .cw-cc-read { margin-top: 6px; font-size: 15px; }
.carisma-portal .cw-cc-wallet__fig > .cw-cc-cond { margin-top: 6px; }

/* ── Phone (≤ 760): the journey runs down the page, the cards stand alone ── */
@media (max-width: 760px) {
  .carisma-portal .cw-cc-jewel--hero { padding: 0; }
  .carisma-portal .cw-cc-big { align-items: flex-start; }
  .carisma-portal .cw-cc-big > .cw-cc-read { padding-bottom: 0; }
  .carisma-portal .cw-cc-heroacts > .cw-tlink { width: 100%; }
  .carisma-portal .cw-cc-journey__next { font-size: 18px; }
  .carisma-portal .cw-cc-journey__track { margin-top: 20px; }
  .carisma-portal .cw-cc-journey__path { left: 6px; right: auto; top: 52px; bottom: 52px; width: 6px; height: auto; }
  .carisma-portal .cw-cc-journey__fill { width: 6px; right: 0; bottom: auto; height: var(--cw-cc-fill, 0%); }
  .carisma-portal .cw-cc-stones { grid-template-columns: minmax(0, 1fr); }
  .carisma-portal .cw-cc-stone { flex-direction: row; align-items: center; text-align: left; gap: 14px; padding: 10px 0; min-height: 96px; }
  .carisma-portal .cw-cc-stone__node { order: -1; margin: 0; }
  .carisma-portal .cw-cc-stone__jewel { width: 92px; height: auto; place-items: center; flex: none; }
  .carisma-portal .cw-cc-stone__text { justify-items: start; margin-top: 0; }
  .carisma-portal .cw-cc-stone__chip { justify-self: start; }
  .carisma-portal .cw-cc-cols { grid-template-columns: minmax(0, 1fr); gap: 24px; margin-top: 24px; padding-top: 24px; }
  .carisma-portal .cw-cc-buys { display: flex; overflow-x: auto; gap: 14px; padding: 0 0 18px; scroll-snap-type: x mandatory; scrollbar-width: none; }
  .carisma-portal .cw-cc-buys::-webkit-scrollbar { display: none; }
  .carisma-portal .cw-cc-buy { flex: none; width: 78%; scroll-snap-align: start; }
  .carisma-portal .cw-cc-buy__in { box-shadow: 0 14px 22px -18px ${MIX("shadow-color", 45)}, inset 0 0 0 1px ${A("hair")}; }
  .carisma-portal .cw-cc-buy__fig { height: 170px; }
  .carisma-portal .cw-cc-earn__end { justify-content: flex-start; }
  .carisma-portal .cw-cc-earn__fig, .carisma-portal .cw-cc-earn__fig small { text-align: left; }
  .carisma-portal .cw-circle-act__row .cw-row__actions { justify-content: space-between; }
  .carisma-portal .cw-cc-ov__top { grid-template-columns: minmax(0, 1fr); justify-items: center; text-align: center; gap: 12px; }
  /* WP7: the approved phone Wallet stacks the credit card centred (jewel, label, figure, reading, terms, link). */
  .carisma-portal .cw-cc-wallet { grid-template-columns: minmax(0, 1fr); justify-items: center; text-align: center; gap: 12px; }
  .carisma-portal .cw-cc-wallet > .cw-cc-wallet__link { justify-self: center; }
  .carisma-portal .cw-circle-leave { text-align: left; }
}
${circlePartsCSS(".carisma-portal")}`;

/**
 * The header-panel row. The panel sheet (chromeCss.ts) is not under
 * `.carisma-portal`, so these rules are scoped to `.carisma-panel__circle`.
 */
/**
 * Circle v2 parts (carisma-circle-v2-20261117): the jewel slot, the level, the
 * balance, the reading, the track, the Hero, the ink pill, the reward photo
 * cards, the ladder, ways to earn, perks. One generator, every rule under the
 * caller's scope and token-only, so the portal, the header panel and a site's
 * own wrapper (the Spa's pay step, thank-you page, programme page) draw the
 * same parts from the same source.
 */
export function circlePartsCSS(scope: string): string {
  const S = scope.trim();
  return `
/* the jewel slot: a fixed box (width 0.84 × height); the flat mark or poster shows until the first 3D frame */
${S} .cc-jw { position: relative; display: inline-grid; place-items: center; flex: none; vertical-align: middle; }
${S} .cc-jw > .cc-jw__mark, ${S} .cc-jw > .cc-jw__poster { grid-area: 1 / 1; display: grid; place-items: center; width: 100%; height: 100%; transition: opacity 240ms ease; }
${S} .cc-jw > .cc-jw__poster { object-fit: contain; }
${S} .cc-jw > .cc-jw__canvas { grid-area: 1 / 1; display: block; width: 100%; height: 100%; opacity: 0; transition: opacity 240ms ease; }
${S} .cc-jw[data-cw-jewel-live] > .cc-jw__canvas { opacity: 1; }
${S} .cc-jw[data-cw-jewel-live] > .cc-jw__mark, ${S} .cc-jw[data-cw-jewel-live] > .cc-jw__poster { opacity: 0; }
@media (prefers-reduced-motion: reduce) { ${S} .cc-jw > * { transition: none; } }
${S} .cc-mark { display: block; flex: none; }

/* words under the jewel, never on it */
${S} .cc-eyebrow { font-family: var(--cw-circle-label-font, var(--cw-account-label-font)); font-size: 12px; line-height: 16px; font-weight: 600; letter-spacing: var(--cw-account-label-tracking); text-transform: uppercase; color: var(--cw-circle-muted, var(--cw-account-muted)); font-style: normal; }
${S} .cc-level { font-size: 16px; line-height: 22px; font-weight: 600; color: var(--cw-circle-ink-soft, var(--cw-account-muted)); }
${S} .cc-bal { font-family: var(--cw-circle-display-font, var(--cw-account-display-font)); font-weight: var(--cw-account-display-weight); color: var(--cw-circle-ink, var(--cw-account-display-ink)); font-variant-numeric: lining-nums tabular-nums; white-space: nowrap; letter-spacing: 0.01em; }
${S} .cc-read { font-size: 15px; line-height: 22px; color: var(--cw-circle-ink-soft, var(--cw-account-muted)); }
${S} .cc-next { font-size: 16px; line-height: 24px; color: var(--cw-circle-ink, var(--cw-account-ink)); }
${S} .cc-note { font-size: 14px; line-height: 20px; color: var(--cw-circle-ink, var(--cw-account-ink)); }
/* ADDENDUM X4: the dated part of the balance, directly under it ("€20.00 of it until Mon 7 Dec"). */
${S} .cc-dated { font-size: 14px; line-height: 20px; color: var(--cw-circle-ink, var(--cw-account-ink)); font-variant-numeric: lining-nums tabular-nums; }
${S} .cc-cond { font-size: 13px; line-height: 18px; color: var(--cw-circle-ink-soft, var(--cw-account-muted)); max-width: 44ch; }
${S} .cc-link, ${S} .cc-cond a, ${S} .cc-read a { color: var(--cw-circle-link, var(--cw-account-circle-link)); text-decoration: underline; text-underline-offset: 2px; }
/* the ONE action: the ink pill (gold is a material, never a Circle button) */
${S} .cc-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 0 28px; border-radius: 999px; border: 0;
  background: var(--cw-circle-btn, var(--cw-account-circle-btn)); color: var(--cw-circle-btn-ink, var(--cw-account-circle-btn-ink)); font-family: var(--cw-circle-label-font, var(--cw-account-label-font)); font-weight: 700;
  font-size: 13px; line-height: 1; letter-spacing: var(--cw-account-label-tracking); text-transform: uppercase; text-decoration: none; cursor: pointer; white-space: nowrap; }
${S} .cc-btn:hover { filter: brightness(1.18); }
${S} .cc-btn:focus-visible { outline: 2px solid var(--cw-account-focus); outline-offset: 3px; }
${S} .cc-plate { display: grid; place-items: center; background: linear-gradient(170deg, var(--cw-circle-ground-a, var(--cw-account-circle-ground-a)), var(--cw-circle-ground-b, var(--cw-account-circle-ground-b))); }

/* the Hero: jewel 240, then the words in their fixed order */
${S} .cc-hero { display: grid; justify-items: center; text-align: center; padding: 24px 24px 28px; border-radius: var(--cw-account-radius);
  background: linear-gradient(170deg, var(--cw-circle-ground-a, var(--cw-account-circle-ground-a)), var(--cw-circle-ground-b, var(--cw-account-circle-ground-b))); box-shadow: inset 0 0 0 1px var(--cw-circle-hair, var(--cw-account-line)); }
${S} .cc-hero > .cc-level { margin-top: 20px; }
${S} .cc-hero > .cc-bal { font-size: 48px; line-height: 52px; margin-top: 4px; }
${S} .cc-hero > .cc-read { margin-top: 4px; }
${S} .cc-hero > .cc-note { margin-top: 4px; }
${S} .cc-hero > .cc-dated { margin-top: 2px; }
${S} .cc-hero > .cc-next { margin-top: 16px; max-width: 36ch; }
${S} .cc-hero > .cc-btn { margin-top: 24px; width: 100%; max-width: 320px; }
${S} .cc-hero > .cc-cond { margin-top: 12px; }

/* the level track: her jewel, the bar, the next stone */
${S} .cc-track { display: grid; row-gap: 10px; width: 100%; text-align: left; }
${S} .cc-track-h { font-size: 16px; line-height: 24px; font-weight: 600; color: var(--cw-circle-ink, var(--cw-account-ink)); }
${S} .cc-track-row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; column-gap: 12px; align-items: center; }
${S} .cc-track-row.top { grid-template-columns: auto minmax(0, 1fr); }
${S} .cc-bar { position: relative; top: -5px; height: 8px; border-radius: 4px; background: var(--cw-account-circle-track); overflow: hidden; }
${S} .cc-bar > i { position: absolute; left: 0; top: 0; bottom: 0; min-width: 8px; border-radius: 4px; background: linear-gradient(90deg, var(--cw-account-circle-gold-a), var(--cw-account-circle-gold-b)); }
/* W-4 / X2: the hatched "booked, not yet paid" end, from her progress onward (only when the API sends the lift) */
${S} .cc-bar > u { position: absolute; top: 0; bottom: 0; opacity: 0.55; text-decoration: none;
  background: repeating-linear-gradient(135deg, var(--cw-account-circle-gold-a) 0 3px, transparent 3px 6px); }
${S} .cc-track-cap { display: flex; justify-content: space-between; gap: 12px; font-size: 13px; line-height: 18px; color: var(--cw-circle-ink-soft, var(--cw-account-muted)); }
${S} .cc-track-cap > span:last-child { text-align: right; white-space: nowrap; }
${S} .cc-track-line { font-size: 14px; line-height: 20px; color: var(--cw-circle-ink-soft, var(--cw-account-muted)); }
${S} .cc-track.compact { row-gap: 8px; }
${S} .cc-track.compact .cc-track-h { font-size: 15px; line-height: 22px; }
${S} .cc-unlocks, ${S} .cc-gives { display: grid; row-gap: 8px; margin-top: 6px; }
${S} .cc-unlocks ul, ${S} .cc-gives ul { list-style: none; margin: 0; padding: 0; display: grid; row-gap: 6px; }
${S} .cc-unlocks li, ${S} .cc-gives li { position: relative; padding-left: 22px; font-size: 15px; line-height: 22px; color: var(--cw-circle-ink, var(--cw-account-ink)); }
${S} .cc-unlocks li::before, ${S} .cc-gives li::before { content: ""; position: absolute; left: 3px; top: 7px; width: 8px; height: 8px; transform: rotate(45deg);
  background: linear-gradient(135deg, var(--cw-account-circle-gold-a), var(--cw-account-circle-gold-b)); }

/* what her points buy: photo cards */
${S} .cc-rewards { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; list-style: none; margin: 0; padding: 0; }
${S} .cc-reward { border: 1px solid var(--cw-circle-hair, var(--cw-account-line)); border-radius: var(--cw-account-radius); overflow: hidden; background: var(--cw-account-surface); }
${S} .cc-reward__in { display: grid; align-content: start; height: 100%; color: inherit; text-decoration: none; }
${S} .cc-reward__in > img { display: block; width: 100%; aspect-ratio: 4 / 3; object-fit: cover; }
${S} .cc-reward__t { display: grid; row-gap: 4px; padding: 14px 16px 16px; text-align: left; }
${S} .cc-reward__t b { font-size: 16px; line-height: 22px; font-weight: 600; color: var(--cw-circle-ink, var(--cw-account-ink)); }
${S} .cc-reward__t > span:last-child { font-size: 13px; line-height: 18px; color: var(--cw-circle-ink-soft, var(--cw-account-muted)); }
${S} .cc-reward.on .cc-eyebrow { color: var(--cw-circle-link, var(--cw-account-circle-link)); }
${S} .cc-rewards.scroll { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: 240px; overflow-x: auto; scroll-snap-type: x mandatory; }
/* ADDENDUM X3 / board 10: on a phone what her credit buys is ONE swipe row (never three tall photo cards stacked). */
@media (max-width: 760px) {
  ${S} .cc-rewards { grid-template-columns: none; grid-auto-flow: column; grid-auto-columns: minmax(220px, 72%); overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: 6px; }
  ${S} .cc-rewards > .cc-reward { scroll-snap-align: start; }
}
${S} .cc-now { display: grid; grid-template-columns: 56px minmax(0, 1fr); column-gap: 14px; align-items: center; padding: 10px 12px 10px 10px;
  border: 1px solid var(--cw-circle-hair, var(--cw-account-line)); border-radius: 14px; color: var(--cw-circle-ink, var(--cw-account-ink)); text-decoration: none; text-align: left; }
${S} .cc-now > img { width: 56px; height: 56px; border-radius: 10px; object-fit: cover; }
${S} .cc-now > span { display: grid; grid-column: 2; }
${S} .cc-now b { font-size: 15px; line-height: 20px; font-weight: 600; }
${S} .cc-now small { font-size: 13px; line-height: 18px; color: var(--cw-circle-ink-soft, var(--cw-account-muted)); }

/* the ladder: all five levels */
${S} .cc-ladder { list-style: none; margin: 0; padding: 0; display: grid; }
${S} .cc-rung { display: grid; grid-template-columns: 48px minmax(0, 1fr) auto; column-gap: 16px; align-items: center; min-height: 72px; padding: 0 12px; border-bottom: 1px solid var(--cw-circle-hair, var(--cw-account-line)); }
${S} .cc-rung:last-child { border-bottom: 0; }
${S} .cc-rung__t b { display: block; font-size: 16px; line-height: 22px; font-weight: 600; color: var(--cw-circle-ink, var(--cw-account-ink)); }
${S} .cc-rung__t span { display: block; font-size: 13px; line-height: 18px; color: var(--cw-circle-ink-soft, var(--cw-account-muted)); }
${S} .cc-rung.todo .cc-rung__t b { color: var(--cw-circle-ink-soft, var(--cw-account-muted)); }
${S} .cc-rung.you { background: var(--cw-circle-ground-a, var(--cw-account-circle-ground-a)); border-radius: 14px; border-bottom-color: transparent; }
${S} .cc-you { font-size: 12px; line-height: 16px; font-weight: 600; color: var(--cw-circle-link, var(--cw-account-circle-link)); }

/* ways to earn, earn cards, perks, member number */
${S} .cc-ways__list, ${S} .cc-perks__list { list-style: none; margin: 0; padding: 0; display: grid; }
${S} .cc-way, ${S} .cc-perk { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 56px; padding: 10px 0; border-bottom: 1px solid var(--cw-circle-hair, var(--cw-account-line)); }
${S} .cc-way__text { display: grid; row-gap: 2px; }
${S} .cc-way__text b { font-size: 15px; line-height: 21px; font-weight: 600; color: var(--cw-circle-ink, var(--cw-account-ink)); }
${S} .cc-way__text span { font-size: 13px; line-height: 18px; color: var(--cw-circle-ink-soft, var(--cw-account-muted)); }
${S} .cc-way.is-done .cc-way__text b { color: var(--cw-circle-ink-soft, var(--cw-account-muted)); }
${S} .cc-way__done { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; font-weight: 600; color: var(--cw-account-ok-text); white-space: nowrap; }
${S} .cc-ig { display: inline-flex; align-items: center; min-height: 36px; padding: 0 16px; border-radius: 999px; border: 1px solid var(--cw-account-line-strong);
  color: var(--cw-circle-ink, var(--cw-account-ink)); font-size: 13px; font-weight: 600; text-decoration: none; white-space: nowrap; }
${S} .cc-ig:focus-visible { outline: 2px solid var(--cw-account-focus); outline-offset: 2px; }
${S} .cc-perk { flex-wrap: wrap; font-size: 15px; line-height: 22px; color: var(--cw-circle-ink, var(--cw-account-ink)); }
${S} .cc-perk__soon { flex-basis: 100%; margin: 4px 0 0; padding-left: 18px; font-size: 13px; line-height: 18px; color: var(--cw-circle-ink-soft, var(--cw-account-muted)); }
/* More ways to earn (ADDENDUM KIT-2, board 10): a 6-column grid, three cards then two wide; a line icon, the title,
   ONE figure (its euro lead in bold), the line under it. One column on a phone. */
${S} .cc-earn__grid { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); grid-auto-flow: row dense; gap: 16px; }
${S} .cc-earn-card { grid-column: span 2; display: grid; grid-template-columns: 40px minmax(0, 1fr) auto; grid-template-rows: minmax(44px, auto) auto auto;
  column-gap: 12px; align-content: start; padding: 20px 20px 18px; border: 1px solid var(--cw-circle-hair, var(--cw-account-line)); border-radius: var(--cw-account-radius); background: var(--cw-account-surface); }
${S} .cc-earn-card.wide { grid-column: span 3; }
${S} .cc-earn-card__ic { grid-column: 1; grid-row: 1; align-self: center; display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%;
  background: var(--cw-account-accent-soft); color: var(--cw-circle-link, var(--cw-account-circle-link)); font-style: normal; }
${S} .cc-earn-card__t { grid-column: 2; grid-row: 1; align-self: center; font-size: 16px; line-height: 22px; font-weight: 600; color: var(--cw-circle-ink, var(--cw-account-ink)); }
${S} .cc-earn-card__act { grid-column: 3; grid-row: 1; align-self: center; }
${S} .cc-earn-card__fig { grid-column: 1 / -1; grid-row: 2; margin-top: 14px; font-size: 16px; line-height: 24px; color: var(--cw-circle-ink, var(--cw-account-ink)); font-variant-numeric: lining-nums; }
${S} .cc-earn-card__fig > b { font-weight: 600; }
${S} .cc-earn-card__s { grid-column: 1 / -1; grid-row: 3; font-size: 13px; line-height: 18px; color: var(--cw-circle-ink-soft, var(--cw-account-muted)); }
${S} button.cc-earn-card__act { font-family: inherit; background: none; cursor: pointer; }
${S} .cc-earn-card__acts { display: inline-flex; align-items: center; gap: 14px; white-space: nowrap; }
${S} button.cc-earn-card__btn { font: inherit; color: inherit; background: none; border: 0; padding: 0; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
${S} a.cc-earn-card__btn { font-weight: 600; }
@media (max-width: 760px) {
  ${S} .cc-earn__grid { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  ${S} .cc-earn-card, ${S} .cc-earn-card.wide { grid-column: auto; grid-template-columns: 40px minmax(0, 1fr) auto; padding: 16px; }
}
${S} .cc-member__n { font-family: var(--cw-circle-display-font, var(--cw-account-display-font)); font-size: 22px; line-height: 28px; letter-spacing: 0.06em; color: var(--cw-circle-ink, var(--cw-account-display-ink)); }

/* the header chip: the flat mark and the balance */
${S} .cc-chip { display: inline-flex; align-items: center; gap: 6px; font-size: 15px; line-height: 1; font-weight: 500; color: var(--cw-circle-ink, var(--cw-account-ink)); white-space: nowrap; font-variant-numeric: tabular-nums; }

/* ADDENDUM KIT-2 (board 10): "Your next level" eyebrow, the benefits box's "until …", the wide earn cards, the saved line */
${S} .cc-dash__level > .cc-eyebrow { margin-bottom: -4px; }
${S} .cc-gives > .cc-eyebrow { display: flex; flex-wrap: wrap; justify-content: space-between; column-gap: 12px; }
${S} .cc-gives__until { text-transform: none; letter-spacing: 0; font-weight: 400; }
${S} .cc-saved { display: flex; justify-content: space-between; align-items: center; column-gap: 20px; min-height: 52px; border-bottom: 1px solid var(--cw-circle-hair, var(--cw-account-line));
  font-size: 14px; line-height: 20px; color: var(--cw-circle-ink-soft, var(--cw-account-muted)); }
${S} .cc-saved > b { font-size: 16px; line-height: 24px; font-weight: 600; color: var(--cw-circle-ink, var(--cw-account-ink)); white-space: nowrap; font-variant-numeric: tabular-nums lining-nums; }
`;
}

export const PANEL_CIRCLE_CSS = `
.carisma-panel__circle {
  display: grid;
  gap: 6px;
  margin: 0 0 12px;
  padding: 14px 16px;
  border: 1px solid var(--cw-account-line);
  border-radius: 16px;
  background: var(--cw-account-accent-soft);
  color: var(--cw-account-ink);
  text-decoration: none;
}
.carisma-panel__circle:hover { border-color: var(--cw-account-line-strong); }
.carisma-panel__circle-label { font-size: 11px; letter-spacing: 0.14em; text-transform: uppercase; color: var(--cw-account-accent-text); font-weight: 600; }
.carisma-panel__circle-value { font-size: 20px; line-height: 26px; font-weight: 600; font-variant-numeric: tabular-nums; }
.carisma-panel__circle-sub, .carisma-panel__circle-gap { font-size: 13px; line-height: 18px; color: var(--cw-account-muted); }
.carisma-panel__circle-level { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 10px; }
.carisma-panel__circle-chip { font-size: 13px; font-weight: 600; color: var(--cw-account-accent-text); white-space: nowrap; }
.carisma-panel__ladder { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 3px; list-style: none; margin: 0; padding: 0; }
.carisma-panel__ladder__step { height: 6px; border-radius: 999px; background: var(--cw-account-line); }
.carisma-panel__ladder__step.is-past, .carisma-panel__ladder__step.is-on { background: var(--cw-account-accent); }
.carisma-panel__ladder__num { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.carisma-panel__circle-more { font-size: 14px; font-weight: 600; color: var(--cw-account-accent); }
.carisma-panel__circle--left { background: var(--cw-account-surface); }
.carisma-panel__circle-left { font-size: 15px; line-height: 21px; font-weight: 600; }
.carisma-panel__circle-rejoin {
  justify-self: start;
  margin-top: 2px;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  color: var(--cw-account-accent);
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}
.carisma-panel__circle-rejoin[aria-disabled="true"] { cursor: progress; opacity: 0.7; }

/* ── Circle v2: the account menu block (board 11) ─────────────────────── */
.carisma-panel .cc-menu { display: grid; gap: 0; padding: 0; overflow: hidden; background: var(--cw-account-surface); border-radius: 16px; }
.carisma-panel .cc-menu__top { display: grid; grid-template-columns: 112px minmax(0, 1fr); align-items: stretch; border-bottom: 1px solid var(--cw-account-line); }
.carisma-panel .cc-menu__top > .cc-plate { padding: 12px 0; }
.carisma-panel .cc-menu__fig { display: grid; align-content: center; padding: 8px 16px; text-align: left; }
.carisma-panel .cc-menu__fig > .cc-bal { font-size: 28px; line-height: 32px; margin-top: 2px; }
.carisma-panel .cc-menu__fig > .cc-read { font-size: 14px; line-height: 20px; margin-top: 2px; }
.carisma-panel .cc-menu__fig > .cc-dated { font-size: 13px; line-height: 18px; margin-top: 2px; }
.carisma-panel .cc-menu__sec { padding: 14px 16px 0; }
.carisma-panel .carisma-panel__circle-slot .cw-circle-slot { display: block; padding: 12px 16px 0; }
.carisma-panel .carisma-panel__circle-slot .cw-circle-slot:empty { display: none; }
.carisma-panel .cc-menu__act { display: grid; justify-items: center; padding: 14px 16px 16px; }
.carisma-panel .cc-menu__act > .cc-btn { width: 100%; }
.carisma-panel .carisma-panel__circle-slot { margin: 0 0 12px; }

/* ── ADDENDUM KIT-1 (board 11): the account rows with their subtitles, under her Circle Card ── */
.carisma-panel .carisma-panel__rows { list-style: none; margin: 0 0 4px; padding: 0; }
.carisma-panel .carisma-panel__rows > li { border-top: 1px solid var(--cw-account-line); }
.carisma-panel .carisma-panel__rows a { display: grid; grid-template-columns: minmax(0, 1fr) 16px; column-gap: 12px; align-items: center; min-height: 44px; padding: 6px 0;
  color: var(--cw-account-ink); text-decoration: none; }
.carisma-panel .carisma-panel__rows b { grid-column: 1; font-size: 15px; line-height: 20px; font-weight: 600; }
.carisma-panel .carisma-panel__rows small { grid-column: 1; font-size: 13px; line-height: 18px; color: var(--cw-account-muted); }
.carisma-panel .carisma-panel__rows small[hidden] { display: none; }
.carisma-panel .carisma-panel__rows svg { grid-column: 2; grid-row: 1 / span 2; color: var(--cw-account-muted); }
.carisma-panel .carisma-panel__rows a:focus-visible { outline: 2px solid var(--cw-account-focus); outline-offset: 2px; }
${circlePartsCSS(".carisma-panel")}`;
