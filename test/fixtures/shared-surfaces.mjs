/**
 * The surfaces OUTSIDE the member account that the account rebuild must not change (ARCHITECTURE.md §1 "Shared with
 * surfaces outside the account"; COMMON.md "Never touch shared surfaces"): the Circle parts CSS the checkout, the
 * thank-you page and the programme page use, the header menu's CSS and markup, the account mark, the level track and
 * the jewel slot / still. test/shared-surfaces-frozen.test.mjs pins each by sha256 and length.
 *
 *   node test/fixtures/shared-surfaces.mjs --write   re-freeze (the LEAD's call, only for a reviewed shared change)
 *
 * Fixed inputs only (the Circle v2 contract fixtures, a pinned clock via account-render.mjs). Not a test file.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DIST, FIXED_NOW, kit } from "./account-render.mjs";
import { MARIA, SUMMARY, SUMMARY_ASKED, LEFT, MINOR } from "./circle-v2.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
export const FROZEN_FILE = join(HERE, "shared-surfaces-frozen.json");

const { ACCOUNT_PANEL_CSS, ACCOUNT_CHROME_CSS } = await import(pathToFileURL(join(DIST, "ui", "chromeCss.js")).href);
const { PANEL_CIRCLE_CSS } = await import(pathToFileURL(join(DIST, "ui", "styles", "circle.js")).href);

const POSTER = (gem, kind) => `/circle/jewel/v1/${gem}-${kind}.webp`;
const SESSION = {
  signedIn: true,
  initials: "MB",
  profile: { firstName: "Maria", lastName: "Borg", emailMasked: "m•••@gmail.com" },
  upcoming: [
    {
      id: "a1",
      status: "BOOKED",
      brandName: "Carisma Spa",
      locationName: "InterContinental",
      primaryServiceName: "Hammam Ritual",
      startTime: "2026-12-04T14:00:00.000Z",
      endTime: "2026-12-04T15:00:00.000Z",
      circleEligible: true,
    },
  ],
};

/** The `:where(.cc)` token block inside the chrome stylesheet (styles/base.ts), the Circle parts' own tokens. */
function ccTokenBlock(css) {
  const at = css.indexOf(":where(.cc) {");
  if (at < 0) return "";
  return css.slice(at, css.indexOf("}", at) + 1);
}

/** name → the exact string the kit produces today. */
export function surfaces() {
  const {
    circlePartsCSS,
    buildPanelModel,
    accountPanelHTML,
    circlePanelRowHTML,
    readCircleSummary,
    readCircle,
    accountMarkServerHTML,
    accountMarkSignedInHTML,
    circleMarkSVG,
    circleTrackHTML,
    jewelSlotHTML,
    jewelStillHTML,
  } = kit;
  const me = readCircle(MARIA);
  return {
    'circlePartsCSS(".x")': circlePartsCSS(".x"),
    ACCOUNT_PANEL_CSS,
    PANEL_CIRCLE_CSS,
    ":where(.cc) token block": ccTokenBlock(ACCOUNT_CHROME_CSS),
    "accountPanelHTML · signed in, no Circle": accountPanelHTML(buildPanelModel(SESSION)),
    "accountPanelHTML · signed in, nothing booked": accountPanelHTML(buildPanelModel({ ...SESSION, upcoming: [] })),
    "accountPanelHTML · signed in, Circle (summary)": accountPanelHTML(buildPanelModel({ ...SESSION, loyalty: SUMMARY })),
    "accountPanelHTML · signed in, Circle (summary with perks), posters": accountPanelHTML(buildPanelModel({ ...SESSION, loyalty: SUMMARY_ASKED }), { poster: POSTER }),
    "accountPanelHTML · signed in, Circle, strict listing": accountPanelHTML(buildPanelModel({ ...SESSION, loyalty: SUMMARY_ASKED }), {}, { listing: "strict" }),
    "accountPanelHTML · signed in, left the Circle": accountPanelHTML(buildPanelModel({ ...SESSION, loyalty: LEFT })),
    "accountPanelHTML · signed in, under the minimum age": accountPanelHTML(buildPanelModel({ ...SESSION, loyalty: MINOR })),
    "circlePanelRowHTML · summary": circlePanelRowHTML(readCircleSummary(SUMMARY), { now: FIXED_NOW }),
    "circlePanelRowHTML · summary with perks, posters": circlePanelRowHTML(readCircleSummary(SUMMARY_ASKED), { now: FIXED_NOW, poster: POSTER }),
    "account mark · server (guest)": accountMarkServerHTML(),
    "account mark · server, labelled": accountMarkServerHTML({ label: "Account", className: "site-mark" }),
    "account mark · signed in, initials": accountMarkSignedInHTML("MB"),
    "account mark · signed in, no initials": accountMarkSignedInHTML(""),
    "account mark · Circle mark (Level 3, 42%)": circleMarkSVG("ruby", 0.42, 24, "Level 3 · Ruby"),
    "circleTrackHTML · Maria (account)": circleTrackHTML(me, { poster: POSTER }),
    "circleTrackHTML · Maria (menu, compact)": circleTrackHTML(me, { compact: true, unlockLine: "Level 4 · Diamond unlocks more", poster: POSTER }),
    "jewelSlotHTML · ruby 56px": jewelSlotHTML({ gem: "ruby", progress: 0.42, height: 56, poster: POSTER("ruby", "small") }),
    "jewelSlotHTML · ruby 240px full": jewelSlotHTML({ gem: "ruby", progress: 0.42, height: 240, poster: POSTER("ruby", "full") }),
    "jewelStillHTML · ruby 24px": jewelStillHTML({ gem: "ruby", height: 24, poster: POSTER("ruby", "small") }),
  };
}

export const fingerprint = (s) => ({ sha256: createHash("sha256").update(String(s), "utf8").digest("hex"), length: String(s).length });

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1] && process.argv.includes("--write")) {
  const out = {
    about:
      "sha256 + length of every surface outside the member account that the account rebuild must not change " +
      "(test/fixtures/shared-surfaces.mjs). Re-freeze only for a reviewed change to a shared surface (lead's call).",
    frozen: Object.fromEntries(Object.entries(surfaces()).map(([k, v]) => [k, fingerprint(v)])),
  };
  writeFileSync(FROZEN_FILE, JSON.stringify(out, null, 1) + "\n");
  console.log(`wrote ${FROZEN_FILE}`);
} else if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  console.log(JSON.stringify(JSON.parse(readFileSync(FROZEN_FILE, "utf8")), null, 1));
}
