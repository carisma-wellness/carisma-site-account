/**
 * The portal's foundation: token fallbacks, the scoped type reset, and every
 * primitive a view is built from (buttons, chips, cards, focus, motion,
 * skeleton, toast, error block, empty state).
 *
 * THE CONTRACT. Every rule below reads `var(--cw-account-*)` and nothing else.
 * The only raw colours in the whole portal live in the `:root` block at the
 * top, as neutral AA-safe fallbacks for a site that has not set its brand
 * block yet. A brand sets its values on `.cw-account-page, #carisma-account-panel`
 * and every rule here follows (test/portal-css.test.mjs enforces it).
 *
 * THE SCOPE. Every brand site styles `h1…h6` globally (uppercase, heavy). That
 * leak is what made the old account title shout, so every rule is prefixed
 * `.carisma-portal`: the reset is (0,1,1) and beats a site's bare `h1`, and a
 * component rule is (0,2,0) and beats the reset.
 */
export const PORTAL_TOKENS_CSS = `
:root {
  --cw-account-ground: #ffffff;
  --cw-account-surface: #ffffff;
  --cw-account-surface-2: #f5f5f4;
  --cw-account-ink: #1c1917;
  --cw-account-display-ink: #1c1917;
  --cw-account-muted: #57534e;
  --cw-account-line: rgba(28, 25, 23, 0.12);
  --cw-account-line-strong: #78716c;
  --cw-account-accent: #8a6a1c;
  --cw-account-accent-text: #735914;
  --cw-account-accent-soft: rgba(138, 106, 28, 0.1);
  --cw-account-accent-fill: #292524;
  --cw-account-accent-ink: #ffffff;
  --cw-account-card-bg: #292524;
  --cw-account-card-ink: #fafaf9;
  --cw-account-focus: #1c1917;
  --cw-account-ok-soft: rgba(61, 90, 65, 0.12);
  --cw-account-ok-text: #3d5a41;
  --cw-account-warn-soft: rgba(176, 120, 20, 0.12);
  --cw-account-warn-text: #7a5210;
  --cw-account-bad-soft: rgba(160, 48, 36, 0.1);
  --cw-account-bad-text: #8c2a1f;
  --cw-account-display-font: Georgia, "Times New Roman", serif;
  --cw-account-display-weight: 400;
  --cw-account-display-case: none;
  --cw-account-display-tracking: 0;
  --cw-account-body-font: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --cw-account-label-font: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --cw-account-label-tracking: 0.12em;
  --cw-account-button-weight: 600;
  --cw-account-button-case: none;
  --cw-account-button-tracking: 0.02em;
  --cw-account-radius: 16px;
  --cw-account-radius-control: 12px;
  --cw-account-button-radius: 999px;
  --cw-account-shadow: 0 1px 2px rgba(28, 25, 23, 0.06);
  /* Carisma Circle v2 (carisma-circle-v2-20261117): the Spa ground behind a jewel, the bar's track and gold,
     the ink pill and the Circle link. A site overrides them like every other token. */
  --cw-account-circle-ground-a: #fdf8ef;
  --cw-account-circle-ground-b: #f8e8e0;
  --cw-account-circle-track: #e6ddcc;
  --cw-account-circle-gold-a: #c9a456;
  --cw-account-circle-gold-b: #9a7629;
  --cw-account-circle-btn: #1f1c19;
  --cw-account-circle-btn-ink: #ffffff;
  --cw-account-circle-link: #7a5c14;
}
/* ADDENDUM KIT-6: the Circle's own tokens, declared on every .cc part at zero specificity (rule §28: a part
   portaled out of the site's wrapper keeps them; a site restyles the Circle with \`.cc { --cw-circle-btn: … }\`).
   Each reads the site's account token first, then the Spa's value. The parts read them with the account token as
   their own fallback, so a part outside any .cc draws exactly as before. The jewel's gold is its only literal colour. */
:where(.cc) {
  --cw-circle-ground-a: var(--cw-account-circle-ground-a, #fdf8ef);
  --cw-circle-ground-b: var(--cw-account-circle-ground-b, #f8e8e0);
  --cw-circle-btn: var(--cw-account-circle-btn, #1f1c19);
  --cw-circle-btn-ink: var(--cw-account-circle-btn-ink, #ffffff);
  --cw-circle-link: var(--cw-account-circle-link, #7a5c14);
  --cw-circle-ink: var(--cw-account-ink, #2a2420);
  --cw-circle-ink-soft: var(--cw-account-muted, #6e6459);
  --cw-circle-muted: var(--cw-account-muted, #6e6459);
  --cw-circle-hair: var(--cw-account-line, #e6dbc6);
  --cw-circle-display-font: var(--cw-account-display-font, "Trajan Pro", Georgia, serif);
  --cw-circle-label-font: var(--cw-account-label-font, "Novecento Wide", sans-serif);
}
/* account-elevation D2 (1 Dec 2026): the portal's OWN token set, --cw-acct2-*. A site declares it on
   .cw-account-page only (never on #carisma-account-panel or .cc: the header menu and the checkout Circle blocks
   keep --cw-account-*). These fallbacks sit at ZERO specificity on that same wrapper (and on :root for a mount
   without one), so a site's block always wins, and a site that has not added one yet gets values derived from its
   existing --cw-account-* tokens: plainer, never broken. Literal colours appear here and nowhere else in the portal.
   --cw-acct2-shadow is an "r, g, b" triplet; --cw-acct2-shadow-color is derived from it HERE (never set by a site),
   so every portal rule builds its alpha with color-mix() and stays free of rgb()/rgba(). */
:where(:root, .cw-account-page) {
  --cw-acct2-ink: var(--cw-account-ink);
  --cw-acct2-display: var(--cw-account-display-ink);
  --cw-acct2-body: color-mix(in srgb, var(--cw-account-ink) 72%, var(--cw-account-muted));
  --cw-acct2-muted: var(--cw-account-muted);
  --cw-acct2-brand: var(--cw-account-accent);
  --cw-acct2-deep: var(--cw-account-line-strong);
  --cw-acct2-text: var(--cw-account-accent-text);
  --cw-acct2-hair: var(--cw-account-line);
  --cw-acct2-field: var(--cw-account-line-strong);
  --cw-acct2-ok: var(--cw-account-ok-text);
  --cw-acct2-ok-bg: var(--cw-account-ok-soft);
  --cw-acct2-due: var(--cw-account-warn-text);
  --cw-acct2-due-bg: var(--cw-account-warn-soft);
  --cw-acct2-due-line: color-mix(in srgb, var(--cw-account-warn-text) 22%, transparent);
  --cw-acct2-bad: var(--cw-account-bad-text);
  --cw-acct2-bad-bg: var(--cw-account-bad-soft);
  --cw-acct2-mark: var(--cw-account-line-strong);
  --cw-acct2-jgold: var(--cw-account-circle-gold-b);
  --cw-acct2-g0: #ffffff;
  --cw-acct2-g1: var(--cw-account-ground);
  --cw-acct2-g2: var(--cw-account-surface-2);
  --cw-acct2-tint: var(--cw-account-accent-soft);
  --cw-acct2-tint2: var(--cw-account-surface-2);
  --cw-acct2-key: color-mix(in srgb, var(--cw-account-line-strong) 40%, transparent);
  --cw-acct2-glow: var(--cw-account-accent-soft);
  --cw-acct2-shadow: 28, 25, 23;
  --cw-acct2-metal: var(--cw-account-accent-fill);
  --cw-acct2-metal-hover: var(--cw-account-accent-fill);
  --cw-acct2-on-metal: var(--cw-account-accent-ink);
  --cw-acct2-on-metal-shadow: none;
  --cw-acct2-rose: none;
  --cw-acct2-acc: linear-gradient(var(--cw-account-display-ink), var(--cw-account-display-ink));
  --cw-acct2-case: var(--cw-account-display-case);
  --cw-acct2-track: var(--cw-account-display-tracking);
  --cw-acct2-shadow-color: rgb(var(--cw-acct2-shadow));
}
`;
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
/** The approved canvas's easing for the slower, softer moves (buttons, rows). */
const SOFT = "cubic-bezier(0.22, 1, 0.36, 1)";
/* Shorthands for the token reads every part repeats (CSS text only; the emitted rules still say var(--cw-acct2-*)). */
const A = (name) => `var(--cw-acct2-${name})`;
/** A token colour at an alpha, without a literal (the shadow triplet arrives as --cw-acct2-shadow-color). */
const MIX = (name, pct) => `color-mix(in srgb, var(--cw-acct2-${name}) ${pct}%, transparent)`;
const DISPLAY = "var(--cw-account-display-font)";
const LABEL = "var(--cw-account-label-font)";
const BODY = "var(--cw-account-body-font)";
/** The page's foil ground (gift card, invite, keepsake) and its glass bands. */
const FOIL = `radial-gradient(120% 120% at 100% 0%, ${A("g0")} 0%, ${MIX("g0", 0)} 55%), linear-gradient(140deg, ${A("g0")} 0%, ${A("tint2")} 55%, ${A("tint")} 100%)`;
const BAND = `radial-gradient(90% 130% at 100% 0%, ${A("glow")} 0%, ${MIX("g0", 0)} 58%), linear-gradient(135deg, ${MIX("g0", 96)} 0%, ${MIX("g0", 70)} 100%)`;
const NODE_RING = `0 0 0 4px ${A("g0")}, 0 0 0 9px ${MIX("shadow-color", 14)}, inset 0 1px 0 ${MIX("g0", 50)}`;
/**
 * account-elevation (1 Dec 2026): the frame and ONE vocabulary of parts for every page, drawn from the approved
 * canvas (canvas-src/acct.css). Every rule reads --cw-acct2-* (colour) or --cw-account-*-font (type); the parts and
 * their markup are listed in build/PRIMITIVES.md. Phone rules at 760, the frame at 1024 (as before). No container
 * query: the toast and the booking's phone bar are position:fixed inside the portal (D3).
 */
export const PORTAL_BASE_CSS = `
/* ── Frame + scoped type ─────────────────────────────────────────────── */
.carisma-portal {
  --cw-ease: ${EASE};
  --cw-soft: ${SOFT};
  box-sizing: border-box;
  width: 100%;
  max-width: 1288px;
  margin: 0 auto;
  padding: 28px 24px 110px;
  color: ${A("body")};
  font-family: ${BODY};
  font-size: 16px;
  line-height: 1.6;
  font-weight: 400;
  text-align: left;
  text-wrap: pretty;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  font-variant-numeric: tabular-nums lining-nums;
}
.carisma-portal *, .carisma-portal *::before, .carisma-portal *::after { box-sizing: border-box; }
.carisma-portal :is(h1, h2, h3, h4, h5, h6, p, ul, ol, li, dl, dt, dd, figure, section, article, header, footer, nav, aside) {
  margin: 0;
  padding: 0;
  font: inherit;
  color: inherit;
  text-transform: none;
  letter-spacing: normal;
  text-align: inherit;
  border: 0;
  background: none;
  list-style: none;
  box-shadow: none;
}
.carisma-portal :is(button, a, input) {
  font: inherit;
  color: inherit;
  text-transform: none;
  letter-spacing: normal;
}
.carisma-portal a { text-decoration: none; }
.carisma-portal img { max-width: 100%; }
.carisma-portal svg { flex: none; }

/* Headings, hardened. At least one brand ships \`h2 { font-size: … !important }\`
   on phones, which no ordinary selector can beat. So every portal heading
   takes its type from PRIVATE --cw-h-* properties under !important; the
   heading's own class sets those properties, and no site stylesheet can
   reach a name it has never heard of. */
.carisma-portal :is(h1, h2, h3, h4, h5, h6) {
  font-family: var(--cw-h-font, ${BODY}) !important;
  font-size: var(--cw-h-size, 16px) !important;
  line-height: var(--cw-h-lh, 24px) !important;
  font-weight: var(--cw-h-weight, 500) !important;
  font-style: normal !important;
  text-transform: var(--cw-h-case, none) !important;
  letter-spacing: var(--cw-h-track, normal) !important;
  color: var(--cw-h-color, ${A("ink")}) !important;
}

/* ── Type: page title (one accent word), section title, row title, label, big number, sub, fine ── */
.carisma-portal :is(.cw-title, .carisma-portal__title) {
  --cw-h-font: ${DISPLAY};
  --cw-h-size: clamp(1.8125rem, 0.75rem + 2.2vw, 2.5rem);
  --cw-h-lh: 1.12;
  --cw-h-weight: var(--cw-account-display-weight);
  --cw-h-case: ${A("case")};
  --cw-h-track: ${A("track")};
  --cw-h-color: ${A("display")};
  display: block;
  font-family: ${DISPLAY};
  font-weight: var(--cw-account-display-weight);
  text-transform: ${A("case")};
  letter-spacing: ${A("track")};
  font-size: clamp(1.8125rem, 0.75rem + 2.2vw, 2.5rem);
  line-height: 1.12;
  color: ${A("display")};
  text-wrap: balance;
  outline: none;
}
.carisma-portal :is(.cw-t2, .carisma-portal__subtitle, .cw-section__title) {
  --cw-h-font: ${DISPLAY};
  --cw-h-size: clamp(1.25rem, 1.02rem + 0.5vw, 1.4375rem);
  --cw-h-lh: 1.25;
  --cw-h-weight: var(--cw-account-display-weight);
  --cw-h-case: ${A("case")};
  --cw-h-track: ${A("track")};
  --cw-h-color: ${A("display")};
  font-family: ${DISPLAY};
  font-weight: var(--cw-account-display-weight);
  text-transform: ${A("case")};
  letter-spacing: ${A("track")};
  font-size: clamp(1.25rem, 1.02rem + 0.5vw, 1.4375rem);
  line-height: 1.25;
  color: ${A("display")};
  text-wrap: balance;
}
.carisma-portal :is(.cw-t3, .cw-appt__title) {
  --cw-h-font: ${BODY};
  --cw-h-size: 17px;
  --cw-h-lh: 1.35;
  --cw-h-weight: 500;
  --cw-h-color: ${A("ink")};
  font-family: ${BODY};
  font-size: 17px;
  line-height: 1.35;
  font-weight: 500;
  color: ${A("ink")};
}
.carisma-portal :is(.cw-label, .carisma-portal__eyebrow) {
  --cw-h-font: ${LABEL};
  --cw-h-size: 12px;
  --cw-h-lh: 1.4;
  --cw-h-weight: 700;
  --cw-h-case: uppercase;
  --cw-h-track: 0.2em;
  --cw-h-color: ${A("muted")};
  font-family: ${LABEL};
  font-size: 12px;
  line-height: 1.4;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.2em;
  color: ${A("muted")};
}
.carisma-portal .cw-label--accent { --cw-h-color: ${A("text")}; color: ${A("text")}; }
.carisma-portal .cw-acc {
  background-image: ${A("acc")};
  -webkit-background-clip: text;
  background-clip: text;
  color: ${A("deep")};
  -webkit-text-fill-color: transparent;
}
.carisma-portal .cw-num {
  font-family: ${DISPLAY};
  font-weight: 400;
  letter-spacing: 0.01em;
  line-height: 1;
  color: ${A("ink")};
  font-variant-numeric: lining-nums tabular-nums;
}
.carisma-portal .cw-num--xl { font-size: clamp(3.25rem, 2.2rem + 2.6vw, 4.25rem); }
.carisma-portal .cw-num--lg { font-size: clamp(2.375rem, 1.9rem + 1.2vw, 2.875rem); }
.carisma-portal .cw-num--md { font-size: clamp(1.75rem, 1.45rem + 0.8vw, 2.125rem); }
.carisma-portal .cw-num--sm { font-size: clamp(1.25rem, 1.05rem + 0.5vw, 1.625rem); }
.carisma-portal .cw-sub { font-size: 15px; line-height: 1.55; color: ${A("muted")}; }
.carisma-portal .cw-fine { font-size: 14px; line-height: 1.55; color: ${A("muted")}; }
.carisma-portal :is(.cw-sub, .cw-fine) strong { font-weight: 500; color: ${A("ink")}; }
.carisma-portal :is(.cw-sub, .cw-fine, .cw-note) a:not(.cw-btn) {
  color: ${A("text")};
  text-decoration: underline;
  text-underline-offset: 3px;
  text-decoration-thickness: 1px;
}
.carisma-portal .cw-small { font-size: 14px; line-height: 20px; }
.carisma-portal .cw-muted { color: ${A("muted")}; }
.carisma-portal .cw-ink { color: ${A("ink")}; }
.carisma-portal .cw-nw { white-space: nowrap; }
.carisma-portal .cw-prose { max-width: 65ch; text-wrap: pretty; }
.carisma-portal .cw-vh {
  position: absolute !important;
  width: 1px; height: 1px;
  margin: -1px; padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
.carisma-portal .cw-link {
  color: ${A("text")};
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
  text-decoration-color: color-mix(in srgb, ${A("text")} 45%, transparent);
  transition: text-decoration-color 160ms var(--cw-ease);
}
.carisma-portal .cw-link:hover { text-decoration-color: currentColor; }

/* The diamond rule under a page title: a hairline that fades, then the brand's small diamond. */
.carisma-portal .cw-rule { display: flex; align-items: center; gap: 8px; height: 6px; margin: 14px 0 16px; }
.carisma-portal .cw-rule::before { content: ""; width: 44px; height: 1px; background: linear-gradient(90deg, ${A("deep")}, ${MIX("deep", 0)}); }
.carisma-portal .cw-rule::after { content: ""; width: 6px; height: 6px; background: ${A("mark")}; transform: rotate(45deg); }

/* ── Focus: one ring, on every control ───────────────────────────────── */
.carisma-portal :is(a, button, input, select, textarea, [tabindex]):focus-visible {
  outline: 2px solid var(--cw-account-focus);
  outline-offset: 3px;
}
.carisma-portal .cw-title:focus-visible { outline: none; }
/* WP7: after a re-render the page title (or a section title) takes focus and the browser scrolls it into view; the
   margin keeps it clear of each site's fixed header (desk: the 110 px wrapper padding the sites set to clear it;
   below 1024: Slimming's 158 px phone header, the tallest). */
.carisma-portal :is(.cw-title, .cw-section__title) { scroll-margin-top: 120px; }

/* ── Buttons: ONE filled (metal), ONE outlined, the text link with an arrow, the quiet underlined link ── */
.carisma-portal .cw-btn {
  appearance: none;
  -webkit-appearance: none;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  min-height: 48px;
  padding: 0 24px;
  margin: 0;
  border: 0;
  border-radius: 999px;
  background: ${MIX("g0", 72)};
  box-shadow: inset 0 0 0 1.5px ${A("field")};
  color: ${A("ink")};
  font-family: ${LABEL};
  font-size: 12.5px;
  line-height: 1;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.13em;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: transform 350ms var(--cw-soft), box-shadow 350ms var(--cw-soft), background 350ms var(--cw-soft), color 200ms var(--cw-ease);
}
.carisma-portal .cw-btn:hover { background: ${A("g0")}; box-shadow: inset 0 0 0 1.5px ${A("deep")}; transform: translateY(-1px); }
.carisma-portal .cw-btn:active { transform: scale(0.98); }
.carisma-portal .cw-btn--primary {
  overflow: hidden;
  padding: 0 28px;
  font-size: 13px;
  letter-spacing: 0.14em;
  background: ${A("metal")};
  color: ${A("on-metal")};
  text-shadow: ${A("on-metal-shadow")};
  box-shadow: 0 12px 26px -10px ${MIX("shadow-color", 55)}, 0 2px 5px ${MIX("shadow-color", 20)}, inset 0 1px 0 ${MIX("g0", 45)};
  transition: transform 500ms var(--cw-soft), box-shadow 500ms var(--cw-soft);
}
.carisma-portal .cw-btn--primary::after {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: -60%;
  width: 46%;
  background: linear-gradient(100deg, ${MIX("g0", 0)}, ${MIX("g0", 32)}, ${MIX("g0", 0)});
  transform: skewX(-18deg);
  transition: left 900ms var(--cw-soft);
  pointer-events: none;
}
.carisma-portal .cw-btn--primary:hover {
  background: ${A("metal-hover")};
  box-shadow: 0 12px 26px -10px ${MIX("shadow-color", 55)}, 0 2px 5px ${MIX("shadow-color", 20)}, inset 0 1px 0 ${MIX("g0", 45)};
  transform: translateY(-2px);
}
.carisma-portal .cw-btn--primary:hover::after { left: 120%; }
.carisma-portal .cw-btn--primary:active { transform: scale(0.98); }
.carisma-portal .cw-btn--lg { min-height: 56px; padding: 0 30px; }
.carisma-portal .cw-btn--primary.cw-btn--lg { padding: 0 36px; font-size: 12.5px; }
.carisma-portal .cw-btn--wide { display: flex; width: 100%; }
.carisma-portal .cw-btn--sm { min-height: 44px; padding: 0 20px; font-size: 12px; }
.carisma-portal .cw-btn--quiet,
.carisma-portal .cw-btn--danger {
  min-height: 44px;
  padding: 0 4px;
  border-radius: 4px;
  background: none;
  box-shadow: none;
  font-family: ${BODY};
  font-size: 15px;
  font-weight: 400;
  text-transform: none;
  letter-spacing: 0;
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
  color: ${A("muted")};
}
.carisma-portal .cw-btn--danger { color: ${A("bad")}; }
.carisma-portal :is(.cw-btn--quiet, .cw-btn--danger):hover { background: none; box-shadow: none; transform: none; color: ${A("ink")}; }
.carisma-portal .cw-btn--danger:hover { color: ${A("bad")}; }
.carisma-portal :is(.cw-btn--quiet, .cw-btn--danger):active { transform: none; opacity: 0.7; }
.carisma-portal .cw-tlink {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  font-family: ${BODY};
  font-size: 15px;
  font-weight: 500;
  color: ${A("text")};
  white-space: nowrap;
}
.carisma-portal .cw-tlink .cw-icon { width: 15px; height: 11px; transition: transform 400ms var(--cw-soft); }
.carisma-portal .cw-tlink:hover .cw-icon { transform: translateX(4px); }
.carisma-portal .cw-btn__arrow { transition: transform 220ms var(--cw-ease); }
.carisma-portal .cw-btn:hover .cw-btn__arrow { transform: translateX(3px); }
.carisma-portal .cw-btn .cw-icon { width: 16px; height: auto; }
.carisma-portal .cw-btn[aria-disabled="true"],
.carisma-portal .cw-btn:disabled { opacity: 0.55; cursor: default; pointer-events: none; transform: none; }
.carisma-portal .cw-btn.is-busy::before {
  content: "";
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 1.5px solid currentColor;
  border-right-color: transparent;
  animation: cw-spin 700ms linear infinite;
}
.carisma-portal .cw-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 10px 12px; }

/* ── Chips: always text, never colour alone ──────────────────────────── */
.carisma-portal .cw-chip {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 28px;
  padding: 0 12px;
  border-radius: 999px;
  background: ${A("tint")};
  color: ${A("text")};
  font-family: ${LABEL};
  font-size: 11.5px;
  line-height: 1;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  white-space: nowrap;
}
.carisma-portal .cw-chip::before {
  content: "";
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
  flex: none;
}
.carisma-portal .cw-chip--ok { background: ${A("ok-bg")}; color: ${A("ok")}; }
.carisma-portal :is(.cw-chip--warn, .cw-chip--due) { background: ${A("due-bg")}; color: ${A("due")}; }
.carisma-portal .cw-chip--bad { background: ${A("bad-bg")}; color: ${A("bad")}; }
.carisma-portal :is(.cw-chip--neutral, .cw-chip--quiet) { background: color-mix(in srgb, ${A("ink")} 5%, transparent); color: ${A("muted")}; }
.carisma-portal .cw-chip--next { background: transparent; color: ${A("muted")}; box-shadow: inset 0 0 0 1px ${A("field")}; }
.carisma-portal .cw-chip--next::before { background: transparent; box-shadow: inset 0 0 0 1.5px currentColor; }
.carisma-portal .cw-chip--current { background: ${A("tint2")}; color: ${A("text")}; box-shadow: inset 0 0 0 1px ${A("key")}; }

/* ── Fact pills (a hero's facts: level, member since, to pay) ────────── */
.carisma-portal .cw-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 22px; }
.carisma-portal .cw-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  padding: 0 14px 0 12px;
  border-radius: 999px;
  background: ${MIX("g0", 80)};
  box-shadow: inset 0 0 0 1px ${A("hair")};
  font-size: 14px;
  line-height: 1.3;
  color: ${A("body")};
}
.carisma-portal .cw-pill :is(b, strong) { font-weight: 500; color: ${A("ink")}; }
.carisma-portal a.cw-pill { transition: box-shadow 300ms var(--cw-soft); }
.carisma-portal a.cw-pill:hover { box-shadow: inset 0 0 0 1px ${A("field")}; }
.carisma-portal .cw-pill--due { background: ${A("due-bg")}; box-shadow: inset 0 0 0 1px ${A("due-line")}; color: ${A("due")}; }
.carisma-portal .cw-pill--due :is(b, strong) { color: ${A("due")}; }

/* ── Big number (row and column) ─────────────────────────────────────── */
.carisma-portal .cw-big { display: flex; align-items: baseline; gap: 14px; margin-top: 6px; }
.carisma-portal .cw-big > .cw-num { font-size: clamp(3.25rem, 2.2rem + 2.6vw, 4.25rem); }
.carisma-portal .cw-big > .cw-sub { font-size: 15px; }
.carisma-portal .cw-big--col { flex-direction: column; align-items: flex-start; gap: 10px; }
.carisma-portal .cw-big--col > .cw-sub { font-size: 16px; color: ${A("body")}; }

/* ── Hero band: one per page (the shell's own page head wears the same band) ── */
.carisma-portal :is(.cw-hero, .cw-head) {
  position: relative;
  overflow: hidden;
  border-radius: 30px;
  background: ${BAND};
  box-shadow: 0 34px 70px -40px ${MIX("shadow-color", 50)}, inset 0 0 0 1px ${MIX("g0", 95)};
}
/* The brand's rose, as a faint watermark: the site hands its own file through --cw-acct2-rose (none = no mark). */
.carisma-portal :is(.cw-hero, .cw-head) { isolation: isolate; }
.carisma-portal :is(.cw-hero, .cw-head)::after {
  content: "";
  position: absolute;
  z-index: -1;
  right: -70px;
  bottom: -110px;
  width: 320px;
  height: 320px;
  background: ${A("rose")} no-repeat center / contain;
  opacity: 0.06;
  pointer-events: none;
}
.carisma-portal .cw-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 40px;
  align-items: center;
  padding: 44px;
}
.carisma-portal .cw-hero--slim { padding: 34px 44px; }
.carisma-portal .cw-hero--jewel { grid-template-columns: auto minmax(0, 1fr); gap: 48px; }
.carisma-portal .cw-hero__text { position: relative; min-width: 0; }
.carisma-portal .cw-hero__text > .cw-title { margin-top: 12px; }
.carisma-portal .cw-hero__text > :is(.cw-sub, .cw-lede) { margin-top: 2px; font-size: 16px; line-height: 1.55; color: ${A("body")}; }
.carisma-portal .cw-hero__text > :is(.cw-sub, .cw-lede) :is(b, strong) { font-weight: 500; color: ${A("ink")}; }
.carisma-portal .cw-hero__side { position: relative; min-width: 0; }

/* ── Cards: glass, tinted, flush ─────────────────────────────────────── */
.carisma-portal .cw-card {
  position: relative;
  padding: 32px;
  border-radius: 24px;
  background: ${MIX("g0", 78)};
  box-shadow: 0 24px 50px -30px ${MIX("shadow-color", 42)}, inset 0 0 0 1px ${MIX("g0", 92)};
}
.carisma-portal .cw-card--raised { box-shadow: 0 24px 50px -30px ${MIX("shadow-color", 42)}, inset 0 0 0 1px ${MIX("g0", 92)}; }
.carisma-portal .cw-card--tint { background: linear-gradient(160deg, ${MIX("g0", 90)} 0%, ${A("tint")} 100%); }
.carisma-portal .cw-card--flush { padding: 0; overflow: hidden; }
.carisma-portal .cw-two { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 24px; align-items: stretch; }
.carisma-portal .cw-half { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; }

/* ── Keepsake: foil ground + keyline (gift card, invite, reward won) ─── */
.carisma-portal .cw-keepsake {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 16px;
  padding: 26px 28px;
  border-radius: 22px;
  background: ${FOIL};
  box-shadow: 0 30px 54px -32px ${MIX("shadow-color", 60)}, inset 0 0 0 1px ${MIX("g0", 90)};
}
.carisma-portal .cw-keepsake::before {
  content: "";
  position: absolute;
  inset: 10px;
  border-radius: 14px;
  box-shadow: inset 0 0 0 1px ${A("key")};
  pointer-events: none;
}
.carisma-portal .cw-keepsake > * { position: relative; }
.carisma-portal .cw-keepsake::after {
  content: "";
  position: absolute;
  right: -36px;
  bottom: -46px;
  width: 210px;
  height: 210px;
  background: ${A("rose")} no-repeat center / contain;
  opacity: 0.1;
  pointer-events: none;
}
.carisma-portal .cw-keepsake--card { aspect-ratio: 1.586; }

/* ── Ledger rows ─────────────────────────────────────────────────────── */
.carisma-portal .cw-rows { display: flex; flex-direction: column; gap: 10px; }
.carisma-portal .cw-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 18px;
  min-height: 76px;
  padding: 14px 22px;
  border-radius: 20px;
  background: ${A("g0")};
  box-shadow: inset 0 0 0 1px ${A("hair")};
  transition: box-shadow 350ms var(--cw-soft), transform 350ms var(--cw-soft);
}
.carisma-portal :is(a.cw-row, .cw-row--hover):hover {
  box-shadow: inset 0 0 0 1px ${A("field")}, 0 16px 30px -22px ${MIX("shadow-color", 50)};
  transform: translateY(-1px);
}
.carisma-portal .cw-row__body { flex: 1; min-width: 0; }
.carisma-portal .cw-row__body > :is(.cw-row__title, .cw-t3) { display: block; overflow-wrap: anywhere; }
.carisma-portal .cw-row__body > .cw-label { display: block; margin-bottom: 2px; }
.carisma-portal .cw-row__sub { display: block; margin-top: 2px; font-size: 15px; line-height: 1.5; color: ${A("muted")}; }
.carisma-portal .cw-row__actions { display: flex; align-items: center; gap: 10px; flex: none; }
.carisma-portal .cw-amount {
  font-weight: 500;
  font-size: 16.5px;
  line-height: 1.3;
  color: ${A("ink")};
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  text-align: right;
}
.carisma-portal .cw-amount--pos { color: ${A("ok")}; }
.carisma-portal .cw-amount small { display: block; font-weight: 400; font-size: 14px; color: ${A("muted")}; text-align: right; }

/* Wallet / ways-to-earn line: icon, words, the figure on the right. */
.carisma-portal .cw-line { display: flex; align-items: center; gap: 16px; padding: 16px 0; }
.carisma-portal .cw-line + .cw-line { box-shadow: inset 0 1px 0 ${A("hair")}; }
.carisma-portal .cw-line__end { margin-left: auto; }

/* ── "Needs you": the due card that holds rows ───────────────────────── */
.carisma-portal .cw-needcard {
  padding: 8px;
  border-radius: 24px;
  background: linear-gradient(160deg, ${A("g0")} 0%, ${A("due-bg")} 140%);
  box-shadow: 0 22px 46px -30px ${MIX("due", 35)}, inset 0 0 0 1px ${A("due-line")};
}
.carisma-portal .cw-needcard .cw-row { background: transparent; box-shadow: none; border-radius: 16px; }
.carisma-portal .cw-needcard .cw-row + .cw-row { box-shadow: inset 0 1px 0 ${A("due-line")}; border-radius: 0; }

/* ── Icon tile, avatar, date tile ────────────────────────────────────── */
.carisma-portal .cw-ico {
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: 14px;
  background: ${A("tint")};
  color: ${A("text")};
}
.carisma-portal .cw-ico .cw-icon { width: 20px; height: 20px; }
.carisma-portal .cw-ico--due { background: ${A("due-bg")}; color: ${A("due")}; }
.carisma-portal .cw-ico--round { width: 60px; height: 60px; border-radius: 50%; }
.carisma-portal .cw-ava {
  display: grid;
  place-items: center;
  flex: none;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: linear-gradient(160deg, ${A("g0")}, ${A("tint")});
  box-shadow: inset 0 0 0 1px ${A("hair")};
  font-family: ${DISPLAY};
  font-size: 18px;
  line-height: 1;
  color: ${A("text")};
}
.carisma-portal .cw-date {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 64px;
  height: 72px;
  border-radius: 16px;
  background: linear-gradient(160deg, ${A("g0")}, ${A("tint")});
  box-shadow: inset 0 0 0 1px ${A("hair")};
  color: ${A("text")};
  text-align: center;
}
.carisma-portal .cw-date__wk,
.carisma-portal .cw-date__mon {
  font-family: ${LABEL};
  font-size: 11.5px;
  line-height: 1.2;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.18em;
  color: ${A("text")};
}
.carisma-portal .cw-date__day {
  margin: 2px 0 1px;
  font-family: ${DISPLAY};
  font-weight: 400;
  font-size: 26px;
  line-height: 1;
  color: ${A("ink")};
  font-variant-numeric: lining-nums tabular-nums;
}
.carisma-portal .cw-date--lg { width: 72px; height: 84px; }
.carisma-portal .cw-date--lg .cw-date__day { font-size: 34px; }
.carisma-portal .cw-date--past { background: ${A("g0")}; }
.carisma-portal .cw-date--past :is(.cw-date__day, .cw-date__wk, .cw-date__mon) { color: ${A("muted")}; }

/* ── One progress language: the bead path (track + fill + node), beads, the mini bar ── */
.carisma-portal .cw-path { position: relative; height: 28px; }
.carisma-portal .cw-path::before {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  top: 11px;
  height: 6px;
  border-radius: 999px;
  background: ${A("hair")};
  box-shadow: inset 0 1px 1px ${MIX("shadow-color", 12)};
}
.carisma-portal .cw-path__fill {
  position: absolute;
  left: 0;
  top: 11px;
  height: 6px;
  border-radius: 999px;
  background: ${A("metal")};
  box-shadow: inset 0 1px 0 ${MIX("g0", 50)};
}
.carisma-portal .cw-path__fill::after {
  content: "";
  position: absolute;
  right: -9px;
  top: -6px;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: ${A("metal")};
  box-shadow: ${NODE_RING};
}
.carisma-portal .cw-node {
  display: inline-block;
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: ${A("metal")};
  box-shadow: 0 0 0 4px ${A("g0")}, inset 0 1px 0 ${MIX("g0", 50)};
}
.carisma-portal .cw-node--current { box-shadow: ${NODE_RING}; }
.carisma-portal .cw-node--open { background: ${A("g0")}; box-shadow: 0 0 0 4px ${A("g0")}, inset 0 0 0 2px ${A("field")}; }
.carisma-portal .cw-track { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 16px; }
.carisma-portal .cw-track__legend { display: flex; justify-content: space-between; gap: 12px; margin-top: 6px; font-size: 14px; color: ${A("body")}; }
.carisma-portal .cw-beads { display: flex; flex-wrap: wrap; gap: 7px; }
.carisma-portal .cw-bead {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: ${A("metal")};
  box-shadow: inset 0 1px 0 ${MIX("g0", 55)}, 0 3px 6px -3px ${MIX("shadow-color", 60)};
}
.carisma-portal .cw-bead--open { background: transparent; box-shadow: inset 0 0 0 1.5px ${A("field")}; }
.carisma-portal .cw-beads__more { align-self: center; font-size: 14px; color: ${A("muted")}; }
.carisma-portal .cw-mini { position: relative; height: 6px; margin-top: 14px; border-radius: 999px; background: ${A("hair")}; overflow: hidden; }
.carisma-portal .cw-mini__fill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 999px; background: ${A("metal")}; }

/* ── Stat tiles ──────────────────────────────────────────────────────── */
.carisma-portal .cw-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 148px)); gap: 12px; }
.carisma-portal .cw-stat {
  position: relative;
  padding: 18px 18px 16px;
  border-radius: 20px;
  background: ${A("g0")};
  box-shadow: 0 14px 28px -20px ${MIX("shadow-color", 50)}, inset 0 0 0 1px ${A("hair")};
}
.carisma-portal .cw-stat__label { display: block; font-size: 14.5px; line-height: 1.3; color: ${A("body")}; white-space: nowrap; }
.carisma-portal .cw-stat > .cw-num { display: block; margin-top: 12px; font-size: 26px; }
.carisma-portal .cw-stat > .cw-fine { display: block; margin-top: 6px; }

/* ── Note: one quiet line with an icon ───────────────────────────────── */
.carisma-portal .cw-note {
  display: flex;
  gap: 10px;
  margin-top: 18px;
  padding: 12px 14px;
  border-radius: 14px;
  background: ${A("g1")};
  font-size: 14px;
  line-height: 1.5;
  color: ${A("body")};
}
.carisma-portal .cw-note > .cw-icon { width: 16px; height: 16px; margin-top: 2px; color: ${A("muted")}; }

/* ── Definition grid (booking facts, membership facts, details) ──────── */
.carisma-portal .cw-dl { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.carisma-portal .cw-dl--2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.carisma-portal .cw-dl--4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.carisma-portal .cw-dl > div { min-width: 0; padding: 4px 28px; }
.carisma-portal .cw-dl--4 > div { padding: 4px 22px; }
.carisma-portal .cw-dl > div:first-child { padding-left: 0; }
.carisma-portal .cw-dl > div + div { box-shadow: inset 1px 0 0 ${A("hair")}; }
.carisma-portal .cw-dl dd { margin-top: 8px; font-weight: 500; font-size: 19px; line-height: 1.35; color: ${A("ink")}; overflow-wrap: anywhere; }
/* Details: name and mobile take what they need, the email takes the rest (a long address broke mid-word in a third). */
.carisma-portal .cw-details .cw-dl { grid-template-columns: auto auto minmax(0, 1fr); }

/* ── Segmented switch ────────────────────────────────────────────────── */
.carisma-portal .cw-seg { display: inline-flex; gap: 4px; max-width: 100%; padding: 4px; border-radius: 999px; background: ${A("g1")}; box-shadow: inset 0 0 0 1px ${A("hair")}; }
.carisma-portal .cw-seg > :is(button, a) {
  min-height: 44px;
  padding: 0 20px;
  border: 0;
  border-radius: 999px;
  background: none;
  font-size: 14.5px;
  color: ${A("body")};
  cursor: pointer;
}
.carisma-portal .cw-seg > :is([aria-selected="true"], [aria-pressed="true"], [aria-current], .is-on) {
  background: ${A("g0")};
  color: ${A("ink")};
  font-weight: 500;
  box-shadow: 0 6px 14px -8px ${MIX("shadow-color", 60)}, inset 0 0 0 1px ${A("hair")};
}

/* ── Sections ────────────────────────────────────────────────────────── */
.carisma-portal .cw-body { display: flex; flex-direction: column; gap: 44px; }
.carisma-portal .cw-section { display: flex; flex-direction: column; gap: 18px; }
.carisma-portal .cw-section__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
}
.carisma-portal .cw-section__count { margin-left: 10px; color: ${A("muted")}; font-family: ${BODY}; font-size: 15px; letter-spacing: 0; text-transform: none; }
.carisma-portal .cw-section__more {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  font-family: ${BODY};
  font-size: 15px;
  font-weight: 500;
  color: ${A("text")};
  white-space: nowrap;
}
.carisma-portal .cw-section__more :is(.cw-icon, .cw-btn__arrow) { transition: transform 400ms var(--cw-soft); }
.carisma-portal .cw-section__more:hover :is(.cw-icon, .cw-btn__arrow) { transform: translateX(4px); }

/* ── Facts list (Details, and anything label/value) ──────────────────── */
.carisma-portal .cw-facts { display: grid; }
.carisma-portal .cw-fact {
  display: grid;
  grid-template-columns: 120px minmax(0, 1fr);
  gap: 6px 24px;
  align-items: baseline;
  padding: 18px 0;
}
.carisma-portal .cw-fact + .cw-fact { border-top: 1px solid ${A("hair")}; }
.carisma-portal .cw-fact__value { font-size: 16px; color: ${A("ink")}; overflow-wrap: anywhere; }
.carisma-portal .cw-details__note { margin-top: 12px; padding-top: 16px; border-top: 1px solid ${A("hair")}; }

/* ── Toast / status region ───────────────────────────────────────────── */
.carisma-portal .cw-status {
  position: fixed;
  left: 50%;
  bottom: calc(24px + env(safe-area-inset-bottom, 0px));
  z-index: 70;
  width: min(480px, calc(100vw - 32px));
  transform: translateX(-50%);
  pointer-events: none;
}
.carisma-portal .cw-toast {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 18px;
  border-radius: 16px;
  background: ${A("ink")};
  color: ${A("g0")};
  font-size: 14px;
  line-height: 20px;
  box-shadow: 0 18px 40px -16px ${MIX("shadow-color", 60)};
  pointer-events: auto;
  animation: cw-rise 420ms var(--cw-ease) both;
}
.carisma-portal .cw-toast a { color: inherit; text-decoration: underline; text-underline-offset: 3px; }

/* ── Error block: failed is not empty ────────────────────────────────── */
.carisma-portal .cw-error {
  display: grid;
  align-content: start;
  gap: 8px;
  padding: 28px 32px;
  border-radius: 24px;
  background: ${MIX("g0", 78)};
  box-shadow: 0 24px 50px -30px ${MIX("shadow-color", 42)}, inset 0 0 0 1px ${A("hair")};
}
.carisma-portal .cw-error__title { font-size: 17px; line-height: 1.35; font-weight: 500; color: ${A("ink")}; }
.carisma-portal .cw-error__text { font-size: 15px; line-height: 1.55; color: ${A("muted")}; max-width: 52ch; }
.carisma-portal .cw-error .cw-actions { margin-top: 8px; }

/* ── Empty state: an invitation, not an apology ──────────────────────── */
.carisma-portal .cw-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 54px 32px;
  border-radius: 24px;
  background: ${MIX("g0", 78)};
  box-shadow: 0 24px 50px -30px ${MIX("shadow-color", 42)}, inset 0 0 0 1px ${MIX("g0", 92)};
}
.carisma-portal .cw-empty__icon {
  display: grid;
  place-items: center;
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background: ${A("tint")};
  color: ${A("text")};
}
.carisma-portal .cw-empty > .cw-t2 { margin-top: 20px; }
.carisma-portal .cw-empty__text { max-width: 420px; margin-top: 8px; color: ${A("muted")}; font-size: 15.5px; line-height: 1.55; }
.carisma-portal .cw-empty > .cw-btn { margin-top: 24px; }
.carisma-portal .cw-empty--quiet { padding: 40px 24px; }

/* ── Skeleton ────────────────────────────────────────────────────────── */
.carisma-portal .cw-skel {
  display: block;
  border-radius: 14px;
  /* WP7: a touch of the brand's deep tone and a hairline, so the shapes read on every ground (tint2 alone was
     nearly invisible on the Spa and Slimming grounds: the page looked empty while it loaded). */
  background: linear-gradient(90deg, color-mix(in srgb, ${A("deep")} 13%, ${A("tint2")}) 0%, color-mix(in srgb, ${A("deep")} 4%, ${A("g0")}) 50%, color-mix(in srgb, ${A("deep")} 13%, ${A("tint2")}) 100%);
  background-size: 200% 100%;
  box-shadow: inset 0 0 0 1px ${MIX("deep", 10)};
  animation: cw-shimmer 1.4s ease-in-out infinite;
}
.carisma-portal .cw-skel--line { height: 12px; border-radius: 6px; }
.carisma-portal .cw-skel--card { border-radius: 24px; }

/* ── Motion ──────────────────────────────────────────────────────────── */
@keyframes cw-rise { from { opacity: 0.001; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes cw-shimmer { from { background-position: 100% 0; } to { background-position: -100% 0; } }
@keyframes cw-spin { to { transform: rotate(360deg); } }
.carisma-portal .cw-rise { animation: cw-rise 480ms var(--cw-ease) both; }
.carisma-portal .cw-body > .cw-rise:nth-child(2) { animation-delay: 40ms; }
.carisma-portal .cw-body > .cw-rise:nth-child(3) { animation-delay: 80ms; }
.carisma-portal .cw-body > .cw-rise:nth-child(4) { animation-delay: 120ms; }
.carisma-portal .cw-body > .cw-rise:nth-child(5) { animation-delay: 160ms; }
.carisma-portal .cw-body > .cw-rise:nth-child(n + 6) { animation-delay: 200ms; }
@media (prefers-reduced-motion: reduce) {
  .carisma-portal *, .carisma-portal *::before, .carisma-portal *::after {
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    animation-delay: 0ms !important;
    transition-duration: 1ms !important;
  }
  .carisma-portal .cw-skel { animation: none !important; }
  .carisma-portal :is(.cw-btn, .cw-row, .cw-tlink .cw-icon):is(:hover, :active) { transform: none; }
}
/* ── Legacy classes (detail + records pages until wave 2 rewrites them) ─
   Same tokens, same button system, so those pages sit in the new shell
   without a single hard-coded colour. */
.carisma-portal .carisma-portal__eyebrow {
  font-family: var(--cw-account-label-font);
  font-size: 12px;
  line-height: 16px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: var(--cw-account-label-tracking);
  color: var(--cw-account-muted);
  margin: 0 0 10px;
}
.carisma-portal .carisma-portal__eyebrow a { color: var(--cw-account-accent-text); }
.carisma-portal .carisma-portal__title {
  font-family: var(--cw-account-display-font);
  font-weight: var(--cw-account-display-weight);
  text-transform: var(--cw-account-display-case);
  letter-spacing: var(--cw-account-display-tracking);
  font-size: clamp(1.75rem, 1.1rem + 2.2vw, 2.5rem);
  line-height: 1.15;
  color: var(--cw-account-display-ink);
  margin: 0 0 12px;
  text-wrap: balance;
}
.carisma-portal .carisma-portal__subtitle {
  font-family: var(--cw-account-display-font);
  text-transform: var(--cw-account-display-case);
  letter-spacing: var(--cw-account-display-tracking);
  font-size: 22px;
  line-height: 28px;
  color: var(--cw-account-display-ink);
  margin: 0 0 8px;
}
.carisma-portal .carisma-portal__lede { font-size: 15px; line-height: 22px; color: var(--cw-account-muted); margin: 0 0 8px; }
.carisma-portal .carisma-portal__lede a,
.carisma-portal .carisma-portal__empty a,
.carisma-portal .carisma-portal__note a { color: var(--cw-account-accent-text); text-decoration: underline; text-underline-offset: 3px; }
.carisma-portal .carisma-portal__status {
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 10px;
  margin: 4px 0 16px;
  border-radius: 999px;
  background: var(--cw-account-surface-2);
  color: var(--cw-account-muted);
  font-family: var(--cw-account-label-font);
  font-size: 11.5px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.carisma-portal .carisma-portal__block {
  margin-top: 32px;
  padding: 24px;
  border-radius: var(--cw-account-radius);
  border: 1px solid var(--cw-account-line);
  background: var(--cw-account-surface);
}
.carisma-portal .carisma-portal__row {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 6px 0;
  font-size: 15px;
}
.carisma-portal .carisma-portal__row.is-strong { font-weight: 600; }
.carisma-portal .carisma-portal__fine { font-size: 14px; line-height: 18px; color: var(--cw-account-muted); margin: 6px 0 12px; }
.carisma-portal .carisma-portal__note { font-size: 14px; line-height: 20px; color: var(--cw-account-muted); margin: 12px 0 0; max-width: 65ch; }
.carisma-portal .carisma-portal__actions { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
.carisma-portal .carisma-portal__actions .carisma-portal__note { flex-basis: 100%; }
.carisma-portal .carisma-portal__card {
  display: grid;
  gap: 4px;
  padding: 18px 0;
  border-top: 1px solid var(--cw-account-line);
}
.carisma-portal .carisma-portal__label {
  font-family: var(--cw-account-label-font);
  font-size: 11.5px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: var(--cw-account-label-tracking);
  color: var(--cw-account-muted);
}
.carisma-portal .carisma-portal__value { font-size: 16px; color: var(--cw-account-ink); }
.carisma-portal .carisma-portal__empty { font-size: 15px; line-height: 22px; color: var(--cw-account-muted); }
.carisma-portal .carisma-portal__cardlink { display: block; color: inherit; border-radius: var(--cw-account-radius-control); }
.carisma-portal .carisma-portal__cardlink:hover { background: var(--cw-account-accent-soft); }
.carisma-portal .carisma-portal__btn {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 0 24px;
  border-radius: var(--cw-account-button-radius);
  border: 1px solid var(--cw-account-line-strong);
  background: transparent;
  color: var(--cw-account-ink);
  font-family: var(--cw-account-label-font);
  font-size: 12.5px;
  font-weight: var(--cw-account-button-weight);
  text-transform: var(--cw-account-button-case);
  letter-spacing: var(--cw-account-button-tracking);
  text-decoration: none;
  cursor: pointer;
  transition: transform 220ms var(--cw-ease), background-color 180ms var(--cw-ease);
}
.carisma-portal .carisma-portal__btn:hover { background: var(--cw-account-accent-soft); }
.carisma-portal .carisma-portal__btn:active { transform: scale(0.98); }
.carisma-portal .carisma-portal__btn.is-primary {
  background: var(--cw-account-accent-fill);
  color: var(--cw-account-accent-ink);
  border-color: transparent;
}
.carisma-portal .carisma-portal__btn.is-quiet {
  min-height: 44px;
  padding: 0 4px;
  border: 0;
  background: none;
  font-family: var(--cw-account-body-font);
  font-size: 15px;
  font-weight: 500;
  text-transform: none;
  letter-spacing: 0;
  color: var(--cw-account-accent-text);
}
.carisma-portal .carisma-portal__flash {
  border-radius: var(--cw-account-radius-control);
  padding: 12px 16px;
  margin: 0 0 16px;
  font-size: 14px;
  line-height: 20px;
}
.carisma-portal .carisma-portal__flash.is-bad { background: var(--cw-account-bad-soft); color: var(--cw-account-bad-text); }
.carisma-portal .carisma-portal__flash.is-ok { background: var(--cw-account-ok-soft); color: var(--cw-account-ok-text); }
.carisma-portal .carisma-reschedule { flex-basis: 100%; margin-top: 16px; }
.carisma-portal .carisma-reschedule__day { display: flex; flex-direction: column; gap: 6px; font-size: 13px; color: var(--cw-account-muted); margin-bottom: 14px; max-width: 240px; }
.carisma-portal .carisma-reschedule__day input {
  min-height: 44px;
  padding: 0 12px;
  border-radius: var(--cw-account-radius-control);
  border: 1px solid var(--cw-account-line-strong);
  background: var(--cw-account-surface);
  color: var(--cw-account-ink);
}
.carisma-portal .carisma-reschedule__times { display: grid; grid-template-columns: repeat(auto-fill, minmax(88px, 1fr)); gap: 8px; }
.carisma-portal .carisma-reschedule__time,
.carisma-portal .carisma-reschedule__jump {
  min-height: 48px;
  border-radius: var(--cw-account-radius-control);
  border: 1px solid var(--cw-account-line);
  background: var(--cw-account-surface);
  color: var(--cw-account-ink);
  font-size: 15px;
  cursor: pointer;
}
.carisma-portal .carisma-reschedule__time:hover,
.carisma-portal .carisma-reschedule__jump:hover { border-color: var(--cw-account-line-strong); background: var(--cw-account-accent-soft); }
.carisma-portal .carisma-reschedule__jump { min-height: 44px; padding: 0 14px; font-size: 14px; }

/* ── The frame below a desk, and the phone (760) ─────────────────────── */
@media (max-width: 1023.98px) {
  .carisma-portal :is(.cw-title, .cw-section__title) { scroll-margin-top: 172px; }
  .carisma-portal { padding: 20px 16px 56px; }
}
@media (max-width: 760px) {
  .carisma-portal .cw-body { gap: 32px; }
  /* WP7: a 44 px tap box on a phone without changing the look: a linked pill (36 px) reaches 4 px above and below. */
  /* WP7: a long brand label ("Book your free body analysis") wraps inside its button instead of running past its card. */
  .carisma-portal .cw-btn { max-width: 100%; white-space: normal; line-height: 1.35; text-align: center; padding-block: 10px; }
  .carisma-portal a.cw-pill { position: relative; }
  .carisma-portal a.cw-pill::after { content: ""; position: absolute; inset: -4px 0; }
  .carisma-portal .cw-hero { grid-template-columns: minmax(0, 1fr); gap: 24px; padding: 28px 22px; border-radius: 26px; }
  .carisma-portal .cw-hero--slim { padding: 26px 22px; }
  .carisma-portal .cw-hero--jewel { grid-template-columns: minmax(0, 1fr); gap: 8px; justify-items: center; }
  .carisma-portal .cw-hero--jewel .cw-hero__text { width: 100%; }
  .carisma-portal .cw-big { flex-direction: column; align-items: flex-start; gap: 6px; }
  .carisma-portal .cw-card { padding: 22px 20px; border-radius: 22px; }
  .carisma-portal :is(.cw-two, .cw-half) { grid-template-columns: minmax(0, 1fr); }
  /* Full-width buttons on a phone. width, not flex-basis: some action rows are columns, where a 100% basis is a height. */
  .carisma-portal .cw-actions > .cw-btn:not(.cw-btn--quiet):not(.cw-btn--danger) { flex: 1 1 auto; width: 100%; }
  .carisma-portal .cw-row { flex-wrap: wrap; gap: 12px 14px; padding: 16px 18px; }
  .carisma-portal .cw-row__actions { flex: 1 1 100%; flex-wrap: wrap; }
  .carisma-portal .cw-row__actions > .cw-btn:not(.cw-btn--quiet):not(.cw-btn--danger) { flex: 1; }
  .carisma-portal .cw-row--keep { flex-wrap: nowrap; }
  .carisma-portal .cw-row--keep .cw-row__actions { flex: none; }
  .carisma-portal .cw-line { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 4px 14px; align-items: start; }
  .carisma-portal .cw-line > .cw-line__end { grid-column: 2; margin-left: 0; text-align: left; }
  .carisma-portal .cw-line > .cw-line__end small { text-align: left; }
  .carisma-portal .cw-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .carisma-portal .cw-stat { padding: 14px 12px; }
  .carisma-portal .cw-stat__label { white-space: normal; font-size: 14px; min-height: 36px; }
  .carisma-portal .cw-stat > .cw-num { font-size: 20px; }
  .carisma-portal :is(.cw-dl, .cw-dl--2, .cw-dl--4) { grid-template-columns: minmax(0, 1fr); }
  .carisma-portal .cw-details .cw-dl { grid-template-columns: minmax(0, 1fr); }
  .carisma-portal :is(.cw-dl, .cw-dl--4) > div { padding: 14px 0; }
  .carisma-portal .cw-dl > div + div { box-shadow: inset 0 1px 0 ${A("hair")}; }
  .carisma-portal .cw-section__head { flex-wrap: wrap; }
  .carisma-portal .cw-fact { grid-template-columns: minmax(0, 1fr); padding: 14px 0; }
  .carisma-portal .cw-error { padding: 22px 20px; }
  .carisma-portal .cw-empty { padding: 40px 22px; }
  .carisma-portal .cw-seg { display: flex; width: 100%; }
  .carisma-portal .cw-seg > :is(button, a) { flex: 1 1 0; padding: 0 8px; }
  .carisma-portal .cw-keepsake { padding: 22px 24px; }
}
`;
//# sourceMappingURL=base.js.map