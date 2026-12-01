import { test } from "node:test";
import assert from "./fixtures/plain-assert.mjs";
import {
  accountPanelHTML,
  buildPanelModel,
  circleHeroHTML,
  circleMemberLineText,
  circleOverviewHTML,
  circlePanelRowHTML,
  circleSummaryOf,
  circleTrackHTML,
  circleViewHTML,
  circleWaysCardsHTML,
  circleActivityHTML,
  levelOnItsWayFrom,
  mountAccountPanel,
  mountAccountPortal,
  nbWords,
  panelRewardsSubText,
  readCircle,
  readCircleSummary,
  referralFrom,
  rebookNextFrom,
} from "../dist/index.js";
import { PORTAL_TOKENS_CSS, PORTAL_RULES_CSS } from "../dist/ui/styles/index.js";
import { MARIA, SUMMARY, STATUS, LEFT, THREE_BRANDS } from "./fixtures/circle-v2.mjs";
import { El, miniDocument } from "./fixtures/mini-dom.mjs";

/**
 * The WEB addendum pass (carisma-circle-v2-20261117, 18 Nov): the round-2 parts the WEB log left — KIT-1's account
 * rows, KIT-2's member line / saved line / money cards, X2's level on its way, KIT-6's shoulds (strict listing, the
 * --cw-circle-* tokens, jewelHost). Every figure is the API's: a field the backend does not send draws nothing.
 */
const settle = (ms = 30) => new Promise((r) => setTimeout(r, ms));
const json = (status, data) => Promise.resolve({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(data) });
const FRIDAY = "2026-11-20T14:00:00.000Z"; // Fri 20 Nov, 15:00 in Malta
const ON_ITS_WAY = {
  level: { key: "sapphire", number: 4, name: "Diamond", label: "Level 4 · Diamond" },
  appointmentId: "appt-fri",
  startAt: FRIDAY,
  sentence: "Your visit on Fri 20 Nov takes you to Level 4 · Diamond",
};
const REFERRAL = {
  payInPoints: true,
  ladder: [
    { friend: 1, points: 400, cents: 2000 },
    { friend: 2, points: 600, cents: 3000 },
    { friend: 3, points: 1000, cents: 5000 },
  ],
  afterPoints: 400,
  upToPoints: 2000,
  upToCents: 10000,
  link: "https://www.carismaspa.com/r/MARIA42",
  brandId: "11111111-1111-4111-8111-111111111111",
};
const REBOOK = { appointmentId: "appt-fri", startAt: FRIDAY, points: 119, cents: 595 };

/* ── KIT-1 · the menu's rows (board 11) ─────────────────────────────────── */

const SESSION = (loyalty, upcoming = []) => ({ signedIn: true, initials: "MB", profile: { firstName: "Maria", lastName: "Borg", emailMasked: "m***@carisma.test" }, upcoming, loyalty });
const FRI_ROW = { id: "appt-fri", startTime: FRIDAY, brandName: "Carisma Spa", locationName: "Hyatt Regency", primaryServiceName: "Carisma Signature Massage" };

test("KIT-1: under her live Card the menu is board 11's — Overview, Bookings with her next visit, Credit and rewards, Details, Sign out", () => {
  const html = accountPanelHTML(buildPanelModel(SESSION(SUMMARY, [FRI_ROW])));
  assert.match(html, /data-cw-circle="panel"/, "precondition: her Card");
  assert.match(html, /data-cw-circle="menu-rows"/);
  const rows = [...html.matchAll(/<li><a href="([^"]+)"><b>([^<]+)<\/b>(?:<small[^>]*>([^<]*)<\/small>)?/g)].map((m) => [m[1], m[2], m[3] ?? ""]);
  assert.deepEqual(rows, [
    ["/account", "Overview", ""],
    ["/account/bookings", "Bookings", "Fri 20 Nov, 15:00"],
    ["/account/rewards", "Credit and rewards", ""],
    ["/account/details", "Details", ""],
  ]);
  assert.match(html, /<small data-cw-circle-levels-sub hidden><\/small>/, "the level count waits for the API (never a typed 'five')");
  assert.doesNotMatch(html, /carisma-panel__visits|View booking|My bookings/, "the next visit lives in the Bookings row (board 11)");
  assert.match(html, /data-carisma-signout>Sign out<\/button><button type="button" data-carisma-signout-all>Sign out of every Carisma site/);
  assert.equal(panelRewardsSubText(5), "Activity, ways to earn, all five levels");
  assert.equal(panelRewardsSubText(0), "");
});

test("KIT-1: off, left, under 18, or the Card kept out of the menu → today's panel, byte for byte", () => {
  const off = buildPanelModel(SESSION({ enabled: false }, [FRI_ROW]));
  const none = buildPanelModel(SESSION(undefined, [FRI_ROW]));
  assert.equal(accountPanelHTML(off), accountPanelHTML(none), "a clean enabled:false is the panel without Circle");
  assert.match(accountPanelHTML(none), /carisma-panel__visits[\s\S]*View booking[\s\S]*My account[\s\S]*My bookings[\s\S]*My details/);
  assert.doesNotMatch(accountPanelHTML(none), /menu-rows|Credit and rewards/);
  const left = accountPanelHTML(buildPanelModel(SESSION(LEFT, [FRI_ROW])));
  assert.match(left, /data-cw-circle="panel-left"[\s\S]*carisma-panel__visits/, "left: the existing rows + Rejoin");
  assert.doesNotMatch(left, /menu-rows/);
  const noMenu = accountPanelHTML(buildPanelModel(SESSION(SUMMARY, [FRI_ROW])), {}, { menu: false });
  assert.doesNotMatch(noMenu, /menu-rows|data-cw-circle="panel"/);
  assert.match(noMenu, /View booking/);
  const noRewards = accountPanelHTML(buildPanelModel(SESSION(SUMMARY, [FRI_ROW])), {}, { rewards: false });
  assert.doesNotMatch(noRewards, /Credit and rewards/, "rewards place off: no row for it");
});

function panelHarness({ loyalty = SUMMARY, upcoming = [FRI_ROW], status = STATUS } = {}) {
  const doc = miniDocument({ host: "www.carismaspa.com" });
  const mark = new El("a", { "data-carisma-account-mark": null, "data-cw-session": "in", href: "/account" });
  doc.body.appendChild(mark);
  const reads = [];
  const fetchImpl = (url) => {
    reads.push(url);
    if (url.startsWith("/api/auth/session")) return json(200, SESSION(loyalty, upcoming));
    if (url === "/api/auth/proxy/client/loyalty/me") return json(200, MARIA);
    return json(200, { enabled: true, items: [] });
  };
  let statusAsks = 0;
  const circleStatus = () => {
    statusAsks += 1;
    return Promise.resolve(status);
  };
  return { doc, mark, reads, fetchImpl, circleStatus, asks: () => statusAsks };
}
const panelOf = (h) => h.doc.getElementById("carisma-account-panel").innerHTML;

test("KIT-1: the Credit and rewards subtitle names the API's level count once the public status answers", async () => {
  const h = panelHarness();
  mountAccountPanel(h.doc, { fetchImpl: h.fetchImpl, circle: true, circleStatus: h.circleStatus });
  h.doc.click(h.mark);
  await settle(40);
  assert.match(panelOf(h), /<b>Credit and rewards<\/b><small data-cw-circle-levels-sub>Activity, ways to earn, all five levels<\/small>/);
  const three = panelHarness({ status: { ...STATUS, levels: STATUS.levels.slice(0, 3) } });
  mountAccountPanel(three.doc, { fetchImpl: three.fetchImpl, circle: true, circleStatus: three.circleStatus });
  three.doc.click(three.mark);
  await settle(40);
  assert.match(panelOf(three), /all three levels/, "the count is the API's, never typed");
  const none = panelHarness();
  mountAccountPanel(none.doc, { fetchImpl: none.fetchImpl, circle: true });
  none.doc.click(none.mark);
  await settle(40);
  assert.match(panelOf(none), /<small data-cw-circle-levels-sub hidden><\/small>/, "no status hook: no subtitle, no typed count");
  const off = panelHarness({ loyalty: { enabled: false } });
  mountAccountPanel(off.doc, { fetchImpl: off.fetchImpl, circle: true, circleStatus: off.circleStatus });
  off.doc.click(off.mark);
  await settle(40);
  assert.equal(off.asks(), 0, "Circle off for her: the status is never asked");
});

/* ── KIT-6 · strict listing (BE-g) ─────────────────────────────────────── */

test("KIT-6 circleListing 'strict': the menu Card only when every listed visit carries circleEligible === true", async () => {
  const mixed = panelHarness({ upcoming: [{ ...FRI_ROW, circleEligible: true }, { ...FRI_ROW, id: "botox", circleEligible: false }] });
  mountAccountPanel(mixed.doc, { fetchImpl: mixed.fetchImpl, circle: true, circleListing: "strict" });
  mixed.doc.click(mixed.mark);
  await settle(40);
  assert.doesNotMatch(panelOf(mixed), /data-cw-circle|data-cw-jewel/, "one visit not eligible: no Card, today's panel");
  assert.match(panelOf(mixed), /View booking/);
  const missing = panelHarness({ upcoming: [FRI_ROW] });
  mountAccountPanel(missing.doc, { fetchImpl: missing.fetchImpl, circle: true, circleListing: "strict" });
  missing.doc.click(missing.mark);
  await settle(40);
  assert.doesNotMatch(panelOf(missing), /data-cw-circle="panel"/, "a missing flag is not eligible");
  const ok = panelHarness({ upcoming: [{ ...FRI_ROW, circleEligible: true }] });
  mountAccountPanel(ok.doc, { fetchImpl: ok.fetchImpl, circle: true, circleListing: "strict" });
  ok.doc.click(ok.mark);
  await settle(40);
  assert.match(panelOf(ok), /data-cw-circle="panel"/, "every visit eligible: the Card");
  const any = panelHarness({ upcoming: [FRI_ROW] });
  mountAccountPanel(any.doc, { fetchImpl: any.fetchImpl, circle: true });
  any.doc.click(any.mark);
  await settle(40);
  assert.match(panelOf(any), /data-cw-circle="panel"/, "the default ('any') is today's rule: the Card");
});

function portalHarness({ me = MARIA, upcoming = [], status = STATUS } = {}) {
  const doc = miniDocument({ pathname: "/account" });
  const mount = new El("div", { id: "carisma-account-portal" });
  doc.body.appendChild(mount);
  const reads = [];
  const fetchImpl = (url) => {
    reads.push(url);
    if (url.startsWith("/api/auth/session")) return json(200, { signedIn: true, profile: { firstName: "Maria" } });
    if (url === "/api/auth/proxy/client/loyalty/me") return json(200, me);
    if (url.includes("/client/booking/appointments?filter=upcoming")) return json(200, { success: true, data: upcoming });
    if (url.startsWith("/api/auth/proxy/client/loyalty/")) return json(200, { enabled: true, items: [], nextCursor: null });
    return json(200, { success: true, data: [] });
  };
  return { doc, mount, reads, fetchImpl, circleStatus: () => Promise.resolve(status) };
}

test("KIT-6 strict on the Overview: no Circle block (and no member line) beside a booking the server did not mark eligible", async () => {
  const strict = portalHarness({ upcoming: [{ ...FRI_ROW, startTime: "2099-01-08T10:00:00Z", endTime: "2099-01-08T11:00:00Z" }] });
  mountAccountPortal(strict.doc, { view: "home", fetchImpl: strict.fetchImpl, navigate: () => {}, circle: true, circleListing: "strict" });
  await settle(80);
  assert.doesNotMatch(strict.mount.innerHTML, /data-cw-circle="overview"|data-cw-circle="member-line"/);
  const ok = portalHarness({ upcoming: [{ ...FRI_ROW, startTime: "2099-01-08T10:00:00Z", endTime: "2099-01-08T11:00:00Z", circleEligible: true }] });
  mountAccountPortal(ok.doc, { view: "home", fetchImpl: ok.fetchImpl, navigate: () => {}, circle: true, circleListing: "strict" });
  await settle(80);
  assert.match(ok.mount.innerHTML, /data-cw-circle="overview"/);
});

/* ── KIT-2 · the member dashboard (board 10) ───────────────────────────── */

test("KIT-2: her line under the greeting — the level, 'Member since' only from the API, her number", () => {
  const m = readCircle({ ...MARIA, member: { number: "CC 0042 1187", emailVerified: true, spendPausedUntil: null, since: "2024-03-02" } });
  assert.equal(circleMemberLineText(m), "Level 3 · Ruby · Member since 2024 · CC 0042 1187");
  const noSince = readCircle({ ...MARIA, member: { number: "CC 0042 1187", emailVerified: true, spendPausedUntil: null } });
  assert.equal(circleMemberLineText(noSince), "Level 3 · Ruby · CC 0042 1187", "BE-e absent: no 'Member since'");
  const year = readCircle({ ...MARIA, member: { number: "CC 0042 1187", emailVerified: true, spendPausedUntil: null, since: "2024" } });
  assert.equal(circleMemberLineText(year), "Level 3 · Ruby · Member since 2024 · CC 0042 1187", "a bare year reads too");
  const bare = readCircle({ ...MARIA, card: undefined, member: { number: null, emailVerified: false, spendPausedUntil: null, since: "garbage" } });
  assert.equal(circleMemberLineText(bare), "Level 3 · Ruby");
  assert.equal(circleMemberLineText(null), "");
  // The Hero's level line is the level alone (the number moved to the greeting, board 10).
  assert.match(circleHeroHTML(m), /<p class="cc-level"[^>]*>Level 3 · Ruby<\/p>/);
  assert.doesNotMatch(circleHeroHTML(m), /CC 0042 1187/);
});

test("KIT-2: the Overview fills her line under the greeting when live, and nothing while off", async () => {
  const live = portalHarness({ me: { ...MARIA, member: { number: "CC 0042 1187", emailVerified: true, spendPausedUntil: null, since: "2024-03-02" } } });
  mountAccountPortal(live.doc, { view: "home", fetchImpl: live.fetchImpl, navigate: () => {}, circle: true });
  await settle(80);
  // account-elevation WP4: her line is the hero's fact pills — her still jewel + "Level 3 · Ruby", "Member since 2024",
  // and her number linking to Credit & rewards (the same words as circleMemberLineText, one pill each).
  assert.match(
    live.mount.innerHTML,
    /data-cw-circle-slot="greet"><div class="cw-pills cw-cc-facts"[^>]*data-cw-circle="member-line"><span class="cw-pill"><span class="cw-cc-pilljewel"><svg class="cc-mark"[^]*?<\/svg><\/span><b>Level 3 · Ruby<\/b><\/span><span class="cw-pill">Member.since.2024<\/span><a class="cw-pill" href="\/account\/rewards">CC.0042.1187<\/a><\/div>/,
  );
  const off = portalHarness({ me: { enabled: false } });
  mountAccountPortal(off.doc, { view: "home", fetchImpl: off.fetchImpl, navigate: () => {}, circle: true });
  await settle(80);
  assert.match(off.mount.innerHTML, /data-cw-circle-slot="greet" hidden><\/div>/, "off: the slot stays empty and hidden");
  const site = portalHarness();
  mountAccountPortal(site.doc, { view: "home", fetchImpl: site.fetchImpl, navigate: () => {}, circle: false });
  await settle(80);
  assert.doesNotMatch(site.mount.innerHTML, /data-cw-circle-slot/, "a site with Circle off draws no slot at all");
});

test("KIT-2: 'Saved with Carisma Circle this year' only from the server's figure", () => {
  const act = { items: [{ id: "a1", at: "2026-11-15T10:00:00Z", day: "2026-11-15", type: "spent", brand: "Carisma Spa", label: "Japanese Short & Sweet", points: -1300, cents: -6500, status: "spent", expiresAt: null }], nextCursor: null };
  const saved = readCircle({ ...MARIA, savedThisYearCents: 6500 });
  // account-elevation WP4: the line sits in the Activity head, on the right.
  assert.match(circleActivityHTML(saved, act), /<h2 class="cw-section__title" id="cw-circle-act-title">Activity<\/h2><p class="cw-sub cw-cc-saved"[^>]*data-cw-circle="saved"><span>Saved with Carisma Circle this year<\/span>.·.<b>€65\.00<\/b><\/p>/);
  assert.doesNotMatch(circleActivityHTML(readCircle(MARIA), act), /data-cw-circle="saved"/, "BE-e absent: no saved line");
  assert.doesNotMatch(circleActivityHTML(readCircle({ ...MARIA, savedThisYearCents: 0 }), act), /data-cw-circle="saved"/, "nothing saved yet: no line");
});

test("KIT-2: the money cards — rebook from /me.rebookNext, Refer a friend only while it pays points, Spa products from the status", () => {
  const all = readCircle({ ...MARIA, brands: THREE_BRANDS, rebookNext: REBOOK, referral: REFERRAL });
  const html = circleWaysCardsHTML(all, { retailBoostPct: 50 });
  const titles = [...html.matchAll(/<div class="cw-cc-earn__text"><span class="cw-t3">([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepEqual(titles.slice(0, 3), ["Book your next visit before you leave", "Spa products", MARIA.actions.find((a) => a.key === "full_circle").label]);
  assert.ok(titles.indexOf("Refer a friend") > titles.indexOf("Spa products"));
  // account-elevation WP4: rows of one card; each row's ONE figure is the euro lead over its points (same figures).
  const row = (id) => (html.split(`data-cw-circle-way="${id}"`)[1] || "").split("</li>")[0];
  assert.match(row("rebook"), /<span class="cw-t3">Book your next visit before you leave<\/span><span class="cw-sub"[^>]*>on Friday[’']s visit<\/span>[\s\S]*>\+€5\.95<small>119 points<\/small>/);
  assert.match(row("retail"), /<span class="cw-t3">Spa products<\/span><span class="cw-sub"[^>]*>on the products you buy at Carisma Spa<\/span>[\s\S]*>50% more points<\/span>/);
  assert.match(
    row("referral"),
    /<span class="cw-t3">Refer a friend<\/span><span class="cw-sub"[^>]*>for your first three friends<\/span><\/div><div class="cw-line__end cw-cc-earn__end"><span class="cw-amount cw-amount--pos cw-cc-earn__fig"[^>]*>Up to €100\.00<small>2,000 points<\/small><\/span><span class="cw-cc-earn__acts"><a class="cw-tlink" href="\/refer" data-cw-circle-share>Share<svg[^]*?<\/svg><\/a><button type="button" class="cw-btn cw-btn--quiet" data-cw-circle-copy="https:\/\/www\.carismaspa\.com\/r\/MARIA42">Copy my link<\/button><\/span>/,
  );
  assert.match(row("instagram:spa"), /when you tap Follow, once for each Carisma brand[\s\S]*data-cw-circle-ig=/);
  assert.match(html, /<span class="cw-sub"[^>]*>Full Circle: 2 of 3 Carisma brands<\/span>/, "the brand bonus row counts her brands (X10: two or more on)");
  // Not sent → not drawn.
  const none = circleWaysCardsHTML(readCircle(MARIA));
  assert.doesNotMatch(none, /Book your next visit|Spa products|Refer a friend/);
  assert.equal(referralFrom({ payInPoints: false }), null, "BE-3 default: the voucher, so no Circle friends row (X8)");
  assert.equal(referralFrom({ ...REFERRAL, upToPoints: 0 }), null);
  assert.equal(rebookNextFrom({ ...REBOOK, points: 0 }), null);
  assert.equal(rebookNextFrom(null), null);
  // Spa products needs Carisma Spa switched on.
  const clinic = readCircle({ ...MARIA, brands: THREE_BRANDS.slice(1) });
  assert.doesNotMatch(circleWaysCardsHTML(clinic, { retailBoostPct: 50 }), /Spa products/);
});

test("KIT-2 → account-elevation: the Spa products row arrives on Credit & rewards with the public status's boost; the Overview card per the canvas", async () => {
  // The ways to earn left the Overview for Credit & rewards (account-elevation WP4); the boost still arrives from the
  // public status, never typed.
  const h = portalHarness();
  mountAccountPortal(h.doc, { view: "rewards", fetchImpl: h.fetchImpl, navigate: () => {}, circle: true, circleStatus: h.circleStatus });
  await settle(80);
  assert.match(h.mount.innerHTML, /data-cw-circle-slot="rw-earn">[\s\S]*Spa products[\s\S]*50% more points/);
  const home = portalHarness();
  mountAccountPortal(home.doc, { view: "home", fetchImpl: home.fetchImpl, navigate: () => {}, circle: true, circleStatus: home.circleStatus });
  await settle(80);
  assert.doesNotMatch(home.mount.innerHTML, /data-cw-circle-slot="ov-earn"|Spa products/, "the Overview card carries no ways to earn");
  const html = circleOverviewHTML(readCircle(MARIA));
  // The card: her level, the next step, the track to the next stone, what the next level unlocks, the conditions.
  assert.match(html, /<p class="cw-t3 cw-cc-next"[^>]*>€290 more this year to reach Level 4 · Diamond<\/p><div class="cw-cc-track" data-cw-circle="track">/);
  assert.match(html, /<div class="cc-gives cw-cc-unlocks"><p class="cc-eyebrow">Level 4 · Diamond unlocks<\/p><ul><li>/);
  assert.match(html, /<a class="cw-link" href="\/account\/rewards#levels">See all five levels<\/a>/);
  const top = circleOverviewHTML(readCircle({ ...MARIA, level: { ...MARIA.level, key: "diamond", number: 5, name: "Platinum", label: "Level 5 · Platinum" }, nextLevel: null }));
  assert.doesNotMatch(top, /unlocks<\/p>|cw-path__fill" style="width:(?!100%)/, "the top level: nothing to unlock, the path full");
  const noBoost = portalHarness();
  mountAccountPortal(noBoost.doc, { view: "rewards", fetchImpl: noBoost.fetchImpl, navigate: () => {}, circle: true });
  await settle(80);
  assert.doesNotMatch(noBoost.mount.innerHTML, /Spa products/, "no status hook: no row (never a typed 50%)");
});

/* ── X2 · a level on its way (BE-c) ────────────────────────────────────── */

test("X2: the account's track says the server's 'takes you to' sentence and '€290 to go'; a wrong level is ignored", () => {
  const m = readCircle({ ...MARIA, levelOnItsWay: ON_ITS_WAY });
  assert.equal(m.levelOnItsWay.sentence, "Your visit on Fri 20 Nov takes you to Level 4 · Diamond");
  // account-elevation WP4: the Overview card says it above its track, the journey in its head; the track's end says what is left.
  assert.match(circleOverviewHTML(m), /<p class="cw-t3 cw-cc-next"[^>]*>Your visit on Fri 20 Nov takes you to Level 4 · Diamond<\/p>/);
  assert.match(circleOverviewHTML(m), /<span><b>€710 of €1,000<\/b> paid this year<\/span><span>€290 to go<\/span>/, "the right end says what is left");
  const view = circleViewHTML({ me: m, activity: null, rewards: null });
  assert.match(view, /<p class="cw-t3 cw-cc-journey__next"[^>]*>Your visit on Fri 20 Nov takes you to Level 4 · Diamond<\/p>/);
  assert.match(view, /<b>€710 of €1,000<\/b> paid this year.· €290 to go<\/p>/, "the journey's head says what is left");
  assert.match(circleHeroHTML(m), /<p class="cc-next"[^>]*>Your visit on Fri 20 Nov takes you to Level 4 · Diamond<\/p>/);
  // One block, one next step: the Overview panel and Credit and rewards' top say it in the track head only.
  for (const html of [circleOverviewHTML(m), circleViewHTML({ me: m, activity: null, rewards: null })]) {
    assert.doesNotMatch(html, /class="cc-next"/, "no Hero next step beside a track");
    assert.equal(html.split("takes you to Level").length - 1, 1, "the sentence once");
  }
  assert.doesNotMatch(circleOverviewHTML(readCircle(MARIA)), /class="cc-next"/, "the gap only above the track");
  // Absent (BE-2 sends nothing on the summary): the gap and the next level's name.
  const gap = circleOverviewHTML(readCircle(MARIA));
  assert.match(gap, /<p class="cw-t3 cw-cc-next"[^>]*>€290 more this year to reach Level 4 · Diamond<\/p>/);
  assert.match(gap, /<span><b>€710 of €1,000<\/b> paid this year<\/span><span>Level 4 · Diamond<\/span>/);
  // A level on its way that is not her NEXT level, or without the server's sentence, never draws.
  assert.equal(readCircle({ ...MARIA, levelOnItsWay: { ...ON_ITS_WAY, level: { key: "diamond", number: 5, name: "Platinum", label: "Level 5 · Platinum" } } }).levelOnItsWay, null);
  assert.equal(levelOnItsWayFrom({ ...ON_ITS_WAY, sentence: "" }), null);
  assert.equal(readCircle({ ...MARIA, nextLevel: null, levelOnItsWay: ON_ITS_WAY }).levelOnItsWay, null, "at the top: nothing on its way");
  // The menu reads the summary: on its way only when the summary itself sends it.
  const menuGap = circlePanelRowHTML(readCircleSummary(SUMMARY));
  assert.doesNotMatch(menuGap, /takes you to/);
  const menuOn = circlePanelRowHTML(readCircleSummary({ ...SUMMARY, levelOnItsWay: ON_ITS_WAY }));
  assert.match(menuOn, /takes you to Level 4 · Diamond/);
  // The pay step passes its own (this visit's) answer: the track draws what it is given, nothing else.
  assert.match(circleTrackHTML({ ...readCircle(MARIA), onItsWay: { sentence: "This visit takes you to Level 4 · Diamond" } }, { compact: true }), /This visit takes you to/);
  assert.doesNotMatch(circleTrackHTML({ ...readCircle(MARIA), onItsWay: null }, { compact: true }), /takes you to/);
});

test("words: the API's plain spaces become the design's no-break spaces (idempotent)", () => {
  const once = nbWords("€290 more this year to reach Level 4 · Diamond");
  assert.equal(once, "€290 more this year to reach Level 4 · Diamond".replace(/ /g, " "));
  assert.equal(nbWords(once), once);
  assert.equal(nbWords("Our highest level, kept until 31 Dec 2027"), "Our highest level, kept until 31 Dec 2027");
  assert.equal(nbWords("1,448 points"), "1,448 points");
  assert.equal(readCircle(MARIA).level.label, "Level 3 · Ruby");
  assert.equal(circleSummaryOf(readCircle(MARIA)).level.label, "Level 3 · Ruby");
});

/* ── KIT-6 · the --cw-circle-* tokens and jewelHost ─────────────────────── */

test("KIT-6 tokens: every cc- colour and font is a --cw-circle-* token, declared on .cc with the Spa value as fallback", () => {
  const names = ["ground-a", "ground-b", "btn", "btn-ink", "link", "ink", "ink-soft", "muted", "hair", "display-font", "label-font"];
  const block = /:where\(\.cc\) \{([\s\S]*?)\}/.exec(PORTAL_TOKENS_CSS)?.[1] ?? "";
  for (const n of names) assert.match(block, new RegExp(`--cw-circle-${n}: var\\(--cw-account-[a-z-]+, [^;]+\\);`), n);
  assert.match(block, /--cw-circle-btn: var\(--cw-account-circle-btn, #1f1c19\)/);
  assert.match(block, /--cw-circle-display-font: var\(--cw-account-display-font, "Trajan Pro", Georgia, serif\)/);
  // The parts read them, with the account token as their own fallback (a part outside any .cc draws as before).
  assert.match(PORTAL_RULES_CSS, /\.cc-btn \{[^}]*background: var\(--cw-circle-btn, var\(--cw-account-circle-btn\)\)/);
  assert.match(PORTAL_RULES_CSS, /\.cc-bal \{[^}]*font-family: var\(--cw-circle-display-font, var\(--cw-account-display-font\)\)/);
  assert.match(PORTAL_RULES_CSS, /\.cc-eyebrow \{[^}]*color: var\(--cw-circle-muted, var\(--cw-account-muted\)\)/);
  assert.doesNotMatch(PORTAL_RULES_CSS.replace(/\/\*[\s\S]*?\*\//g, ""), /var\(--cw-account-circle-btn\)\s*;/, "no part reads the account token alone any more");
});

test("KIT-6 jewelHost: the kit hydrates its slots through the host and releases them before it redraws", async () => {
  const calls = [];
  const jewelHost = { hydrate: (root) => calls.push(["hydrate", root]), release: (root) => calls.push(["release", root]) };
  const h = panelHarness();
  mountAccountPanel(h.doc, { fetchImpl: h.fetchImpl, circle: true, jewelHost });
  h.doc.click(h.mark);
  await settle(40);
  assert.equal(calls.filter((c) => c[0] === "hydrate").length, 1, "her Card's slots were handed to the host");
  // Close and open again: the first set is released before the panel's HTML is replaced.
  h.doc.click(h.mark);
  h.doc.click(h.mark);
  await settle(40);
  assert.ok(calls.some((c) => c[0] === "release"), "released before the redraw");
  // Without a host or a loader nothing is called (the flat marks stay).
  const plain = panelHarness();
  mountAccountPanel(plain.doc, { fetchImpl: plain.fetchImpl, circle: true });
  plain.doc.click(plain.mark);
  await settle(40);
  const { jewelHost: real } = await import("../dist/jewel/index.js");
  assert.equal(typeof real.hydrate, "function");
  assert.equal(typeof real.release, "function");
  const root = {};
  real.hydrate(root); // no DOM here: hydrates nothing, never throws
  real.release(root);
  real.release(root);
});
