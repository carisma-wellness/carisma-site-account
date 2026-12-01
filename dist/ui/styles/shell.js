/**
 * The shell (account-elevation, 1 Dec 2026; canvas `shell()`): a 1,240 content column, the rail a glass panel
 * (268) beside the main column (gap 52) on a desk; below 1024 the SAME <nav> becomes one row of pill tabs over the
 * page (its groups flatten with `display: contents`), so there is one landmark, one set of links, nothing to drift.
 *
 * Sign-out sits at the rail's foot on a desk and at the page's foot below 1024; it is never in the content column.
 * The rail does not stick: it is taller than a laptop's window, and a sticky rail would hide sign-out.
 * Every colour is a --cw-acct2-* token (styles/base.ts holds the fallbacks).
 */
const A = (name) => `var(--cw-acct2-${name})`;
const MIX = (name, pct) => `color-mix(in srgb, var(--cw-acct2-${name}) ${pct}%, transparent)`;
const DISPLAY = "var(--cw-account-display-font)";
export const PORTAL_SHELL_CSS = `
.carisma-portal .cw-shell { display: block; }
.carisma-portal .cw-main { min-width: 0; }

/* The page head a page without its own hero band gets (the band look is in base.ts, shared with .cw-hero). */
.carisma-portal .cw-head { display: grid; gap: 0; margin: 0 0 44px; padding: 34px 44px; }
.carisma-portal .cw-head > .cw-rule { margin: 14px 0 12px; }
.carisma-portal .cw-lede { font-size: 16px; line-height: 1.55; color: ${A("body")}; }
.carisma-portal .cw-lede :is(strong, b) { font-weight: 500; color: ${A("ink")}; }
.carisma-portal .cw-head > .cw-circle-slot:not([hidden]) { margin-top: 10px; }

/* ── Rail ────────────────────────────────────────────────────────────── */
.carisma-portal .cw-rail { display: flex; flex-direction: column; }
.carisma-portal .cw-member {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-areas: "jewel name" "jewel level" "jewel email";
  align-items: center;
  align-content: start;
  min-height: 48px;
  padding: 0 12px 20px;
}
.carisma-portal .cw-member__name {
  grid-area: name;
  font-family: ${DISPLAY};
  font-weight: var(--cw-account-display-weight);
  text-transform: ${A("case")};
  letter-spacing: 0.06em;
  font-size: 19px;
  line-height: 1.15;
  color: ${A("display")};
  overflow-wrap: anywhere;
}
.carisma-portal .cw-member__email { grid-area: email; margin-top: 4px; font-size: 14px; line-height: 1.3; color: ${A("muted")}; overflow-wrap: anywhere; }
.carisma-portal .cw-member > .cw-skel { grid-area: name; }
/* Filled by browser.ts only when the Circle read says live: her still jewel beside the block, her level under her name. */
.carisma-portal .cw-member__circle:not([hidden]) { display: contents; }
.carisma-portal .cw-member__jewel { grid-area: jewel; display: grid; place-items: center; margin-right: 14px; }
.carisma-portal .cw-member__level { grid-area: level; margin-top: 4px; font-size: 14px; line-height: 1.3; color: ${A("muted")}; }

.carisma-portal .cw-nav { display: flex; flex-direction: column; }
.carisma-portal .cw-nav__group { display: flex; flex-direction: column; }
/* A group whose every row is hidden (Rewards before the Circle read answers) draws no orphan label. */
.carisma-portal .cw-nav__group:not(:has(.cw-nav__item:not([hidden]) > .cw-nav__link:not([hidden]))) { display: none; }
.carisma-portal .cw-nav__list { display: flex; flex-direction: column; margin: 0; padding: 0; list-style: none; }
.carisma-portal .cw-nav__item { display: block; margin: 0; padding: 0; }
.carisma-portal .cw-nav__item[hidden] { display: none; }
.carisma-portal .cw-nav__label {
  display: block;
  padding: 16px 14px 8px;
  font-size: 11.5px;
  box-shadow: inset 0 1px 0 ${A("hair")};
}
.carisma-portal .cw-nav__link {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 44px;
  padding: 0 14px;
  border-radius: 14px;
  color: ${A("body")};
  font-size: 15.5px;
  line-height: 1.3;
  /* !important: a brand stylesheet underlines nav/list links with a selector no class can outrank. */
  text-decoration: none !important;
  transition: background-color 300ms var(--cw-ease), color 300ms var(--cw-ease), box-shadow 300ms var(--cw-ease);
}
.carisma-portal .cw-nav__link > .cw-icon { width: 18px; height: 18px; color: ${A("muted")}; }
.carisma-portal .cw-nav__link:hover { background: ${MIX("g0", 80)}; color: ${A("ink")}; }
.carisma-portal .cw-nav__link[aria-current="page"] {
  background: ${A("g0")};
  color: ${A("ink")};
  font-weight: 500;
  box-shadow: 0 10px 22px -14px ${MIX("shadow-color", 50)}, inset 0 0 0 1px ${A("hair")};
}
.carisma-portal .cw-nav__link[aria-current="page"] > .cw-icon { color: ${A("text")}; }
.carisma-portal .cw-nav__link[aria-current="page"]::after {
  content: "";
  flex: none;
  margin-left: auto;
  width: 6px;
  height: 6px;
  background: ${A("mark")};
  transform: rotate(45deg);
}
/* D5: "{n} to pay" on Payments, filled by browser.ts from one cached statement read; never on the current page. */
.carisma-portal .cw-nav__badge {
  margin-left: auto;
  padding: 2px 9px;
  border-radius: 999px;
  background: ${A("due-bg")};
  color: ${A("due")};
  font-family: var(--cw-account-body-font);
  font-size: 14px;
  line-height: 1.4;
  font-weight: 500;
  white-space: nowrap;
}
.carisma-portal .cw-nav__link[aria-current="page"] > .cw-nav__badge { display: none; }

.carisma-portal .cw-signout { display: flex; flex-direction: column; align-items: flex-start; gap: 0; }
.carisma-portal .cw-signout .cw-btn--quiet { padding: 0; font-size: 14px; text-decoration: none; color: ${A("muted")}; }
.carisma-portal .cw-signout .cw-btn--quiet:hover { color: ${A("ink")}; }
.carisma-portal .cw-rail__foot { margin-top: 14px; padding: 8px 14px 0; box-shadow: inset 0 1px 0 ${A("hair")}; }
.carisma-portal .cw-foot { margin-top: 32px; padding-top: 10px; box-shadow: inset 0 1px 0 ${A("hair")}; }

@media (min-width: 1024px) {
  .carisma-portal .cw-shell {
    display: grid;
    grid-template-columns: clamp(232px, 20vw, 268px) minmax(0, 1fr);
    gap: clamp(32px, 3.6vw, 52px);
    align-items: start;
  }
  .carisma-portal .cw-rail {
    padding: 26px 14px 16px;
    border-radius: 26px;
    background: ${MIX("g0", 66)};
    box-shadow: 0 26px 54px -30px ${MIX("shadow-color", 45)}, inset 0 0 0 1px ${MIX("g0", 90)};
  }
  .carisma-portal .cw-foot { display: none; }
}

/* Below a desk: the rail is one row of pill tabs above the page; the current tab is filled. */
@media (max-width: 1023.98px) {
  .carisma-portal .cw-rail { position: relative; margin: 0 -16px 18px; }
  .carisma-portal .cw-member,
  .carisma-portal .cw-nav__label,
  .carisma-portal .cw-rail__foot { display: none; }
  .carisma-portal .cw-nav {
    flex-direction: row;
    gap: 8px;
    padding: 0 40px 4px 16px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scroll-snap-type: x proximity;
    scroll-padding: 0 16px;
    scrollbar-width: none;
    -webkit-mask-image: linear-gradient(to right, black calc(100% - 40px), transparent);
    mask-image: linear-gradient(to right, black calc(100% - 40px), transparent);
  }
  /* UX-15: a row with tabs off an edge fades that edge and shows a chevron there (browser.ts markTabScroll). */
  .carisma-portal .cw-rail[data-cw-more-end] .cw-nav {
    -webkit-mask-image: linear-gradient(to right, black calc(100% - 72px), transparent calc(100% - 20px));
    mask-image: linear-gradient(to right, black calc(100% - 72px), transparent calc(100% - 20px));
  }
  .carisma-portal .cw-rail[data-cw-more-start] .cw-nav {
    -webkit-mask-image: linear-gradient(to right, transparent 20px, black 72px);
    mask-image: linear-gradient(to right, transparent 20px, black 72px);
  }
  .carisma-portal .cw-rail[data-cw-more-start][data-cw-more-end] .cw-nav {
    -webkit-mask-image: linear-gradient(to right, transparent 20px, black 72px, black calc(100% - 72px), transparent calc(100% - 20px));
    mask-image: linear-gradient(to right, transparent 20px, black 72px, black calc(100% - 72px), transparent calc(100% - 20px));
  }
  .carisma-portal .cw-rail[data-cw-more-end]::after,
  .carisma-portal .cw-rail[data-cw-more-start]::before {
    content: "";
    position: absolute;
    top: 22px;
    width: 7px;
    height: 7px;
    margin-top: -4px;
    border: solid ${A("ink")};
    border-width: 0 1.5px 1.5px 0;
    pointer-events: none;
  }
  .carisma-portal .cw-rail[data-cw-more-end]::after { right: 10px; transform: rotate(-45deg); }
  .carisma-portal .cw-rail[data-cw-more-start]::before { left: 10px; transform: rotate(135deg); }
  .carisma-portal .cw-nav { scroll-padding: 0 48px; }
  .carisma-portal .cw-nav::-webkit-scrollbar { display: none; }
  .carisma-portal :is(.cw-nav__group, .cw-nav__list, .cw-nav__item:not([hidden])) { display: contents; }
  .carisma-portal .cw-nav__link {
    flex: none;
    min-height: 44px;
    padding: 0 18px;
    border-radius: 999px;
    scroll-snap-align: start;
    background: ${MIX("g0", 75)};
    box-shadow: inset 0 0 0 1px ${A("hair")};
    font-size: 15px;
    white-space: nowrap;
  }
  .carisma-portal .cw-nav__link > .cw-icon,
  .carisma-portal .cw-nav__link > .cw-nav__badge { display: none; }
  .carisma-portal .cw-nav__link:hover { background: ${A("g0")}; }
  .carisma-portal .cw-nav__link[aria-current="page"] {
    background: ${A("metal")};
    color: ${A("on-metal")};
    text-shadow: ${A("on-metal-shadow")};
    box-shadow: 0 10px 18px -10px ${MIX("shadow-color", 70)};
  }
  .carisma-portal .cw-nav__link[aria-current="page"]::after { display: none; }
  .carisma-portal .cw-head { margin-bottom: 32px; }
}
@media (max-width: 760px) {
  .carisma-portal .cw-head { padding: 28px 22px; border-radius: 26px; }
  .carisma-portal .cw-foot { margin: 8px 0 0; }
  .carisma-portal .cw-foot .cw-btn--quiet { font-size: 14.5px; }
}
`;
//# sourceMappingURL=shell.js.map