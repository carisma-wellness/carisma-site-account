/**
 * account-elevation WP4 (1 Dec 2026): the Circle on the rebuilt member account. Unit tests for the two new
 * derivations (a reward card's mini bar, the journey's fill) and for what the new blocks must and must not carry:
 * the kit's words, every hook, the shared surfaces left alone, the site guards' selectors.
 */
import { test } from "node:test";
import assert from "./fixtures/plain-assert.mjs";
import {
  circleHeroHTML,
  circleJourneyHTML,
  circleMemberLineHTML,
  circleOverviewHTML,
  circleRewardCardsHTML,
  circleRewardsHTML,
  circleViewHTML,
  circleWalletLineHTML,
  journeyFillPct,
  readCircle,
  readCirclePerks,
  readCircleRewards,
  readingText,
  rewardMinutesText,
  rewardNameText,
  rewardProgressPct,
} from "../dist/ui/circle.js";
import { MARIA, MARIA_LIVE, PERKS, REWARDS } from "./fixtures/circle-v2.mjs";

const NOV15 = Date.parse("2026-11-15T10:00:00Z");
const POSTER = (gem, kind) => `/circle/jewel/v1/${gem}-${kind}.webp`;

/* ── The two derivations ───────────────────────────────────────────────── */

test("rewardProgressPct: 100 only when the server says she can pay it; else balance over price, held below 100", () => {
  assert.equal(rewardProgressPct({ fromPoints: 1300, affordable: true }, 1448), 100);
  assert.equal(rewardProgressPct({ fromPoints: 1780, affordable: false }, 1448), 81.3, "1,448 of 1,780 points, floored to one decimal");
  assert.equal(rewardProgressPct({ fromPoints: 2980, affordable: false }, 1448), 48.5);
  assert.equal(rewardProgressPct({ fromPoints: 1300, affordable: false }, 1448), 99, "enough points but not payable (a hold): never a full bar");
  assert.equal(rewardProgressPct({ fromPoints: 1300, affordable: false }, 0), 0);
  assert.equal(rewardProgressPct({ fromPoints: 1300, affordable: false }, -70), 0, "below zero: an empty bar");
  assert.equal(rewardProgressPct({ fromPoints: 0, affordable: false }, 500), 0, "no price: no bar");
  assert.equal(rewardProgressPct({ fromPoints: 1300, affordable: null }, null), 0, "a visitor (no balance): empty");
});

test("journeyFillPct: her stone's place plus her progress to the next, over the path; full at the top", () => {
  assert.equal(journeyFillPct(5, 2, 4200, false), 60.5, "Level 3 at 42% → (2 + 0.42) / 4");
  assert.equal(journeyFillPct(5, 0, 0, false), 0, "a new member stands on the first stone");
  assert.equal(journeyFillPct(5, 0, 10000, false), 25);
  assert.equal(journeyFillPct(5, 4, 0, true), 100, "Level 5: the journey complete");
  assert.equal(journeyFillPct(5, 9, 5000, false), 100, "an index past the table is held to the last stone");
  assert.equal(journeyFillPct(1, 0, 5000, false), 100, "one level: nothing to travel");
  assert.equal(journeyFillPct(5, 1, Number.NaN, false), 25, "garbage progress counts as none");
});

test("the card's name and minutes say exactly what rewardTitle says, on two lines", () => {
  const [, japanese, anti] = readCircleRewards(REWARDS);
  assert.equal(rewardNameText(japanese), "Japanese Short & Sweet");
  assert.equal(rewardMinutesText(japanese), "30 min");
  assert.equal(rewardMinutesText({ ...anti, name: "Massage 30 min" }), "", "a name that says its minutes gets no second line");
  assert.equal(rewardMinutesText({ ...anti, durationMinutes: 0 }), "");
});

/* ── What your credit buys ─────────────────────────────────────────────── */

test("reward cards: Yours now / Next up / One day with photo or the designed no-photo card, the bar, the kit's lines", () => {
  const items = readCircleRewards(REWARDS);
  const html = circleRewardCardsHTML(items, 1448, { pointsPerEuro: 20, photo: (r) => (r.name === "Anti-Stress Massage" ? { src: "/img/anti.webp", alt: "" } : null) });
  assert.match(html, /data-cw-circle="rewards"[^>]*>|aria-labelledby="cw-circle-rewards-title" data-cw-circle="rewards"/);
  assert.match(html, /<h2 class="cw-section__title" id="cw-circle-rewards-title">What your credit buys<\/h2>/);
  const cards = html.split('<li class="cw-cc-buy').slice(1);
  assert.equal(cards.length, 3);
  assert.match(cards[0], />Yours now<[\s\S]*Japanese Short.&amp;.Sweet[\s\S]*width:100%[\s\S]*€65\.00.·.1,300.points/);
  assert.match(cards[1], /^ has-photo[\s\S]*<img src="\/img\/anti\.webp"[\s\S]*>Next up<[\s\S]*width:81\.3%[\s\S]*€16\.60 more credit/);
  assert.match(cards[2], /^ cw-cc-buy--far no-photo[\s\S]*cw-cc-buy__fig--none[\s\S]*Carisma Spa<\/span>[\s\S]*>One day<[\s\S]*width:48\.5%[\s\S]*€76\.60 more credit/);
  assert.match(html, /Rewards are paid in full with credit: show your card in the Carisma app at the desk\. Prices include VAT\./);
  assert.equal(circleRewardCardsHTML([], 1448), "");
  assert.equal(circleRewardCardsHTML(null, 1448), "");
  // The shared builder (Spa's join page, Spa's site test) is untouched.
  assert.match(circleRewardsHTML(items, 1448, { pointsPerEuro: 20 }), /<ul class="cc cc-rewards" role="list">/);
});

/* ── Credit & rewards ──────────────────────────────────────────────────── */

test("Credit & rewards hero: its own h1, the jewel first, the balance, the kit's lines as pills, ONE action, the Wallet link, Terms", () => {
  const m = readCircle({ ...MARIA, pointsExpireKind: "birthday", datedEnds: { at: "2026-12-07", points: 400 } });
  const view = circleViewHTML({ me: m, activity: null, rewards: readCircleRewards(REWARDS), now: NOV15, poster: POSTER });
  assert.match(view, /<section class="cw-hero cw-hero--jewel" data-cw-hero><div class="cw-hero__side"><span class="cw-cc-jewel cw-cc-jewel--hero"><span class="cc-jw" data-cw-jewel data-gem="ruby"[^>]*data-k="full"/);
  assert.match(view, /<p class="cw-label cw-label--accent">Carisma Circle · Level 3 · Ruby<\/p><h1 class="cw-title" tabindex="-1"[^>]*>Credit &amp; <span class="cw-acc">rewards<\/span><\/h1>/);
  assert.match(view, /<span class="cw-num cw-num--xl cw-cc-bal">€72\.40<\/span><span class="cw-sub cw-cc-read">already in your account<span class="cw-cc-dot"> · <\/span>1,448 points<\/span>/, "the kit's reading, its dot set as the line break");
  assert.match(view, /<span class="cw-pill cw-cc-fact"[^>]*><b>€20\.00<\/b> of it until Mon 7 Dec<\/span>/);
  assert.match(view, /<b>€6\.00<\/b> · 120 points on the way when you pay<\/span>/);
  assert.match(view, /<a class="cw-btn cw-btn--primary cw-btn--lg" href="\/account\/rewards#rewards">See my Carisma credit<\/a><a class="cw-tlink" href="\/account\/wallet">Gift cards and packages are in your Wallet/);
  assert.match(view, /For one whole treatment that earns points at Carisma Spa · <a class="cw-link cc-link" href="\/carisma-circle\/terms" data-cw-circle-terms>Terms<\/a>/);
  assert.equal((view.match(/data-cw-hero/g) || []).length, 1, "one hero, one h1");
  // Inside the last window the ending-soon sentence takes the dated line's place, as on the Hero.
  const ending = circleViewHTML({ me: m, activity: null, rewards: null, now: Date.parse("2026-11-30T10:00:00Z") });
  assert.match(ending, /cw-cc-fact--ending"[^>]*><b>Your €20\.00 birthday credit ends Mon 7 Dec\. Use it on a treatment before then\.|cw-cc-fact--ending"[^>]*>Your €20\.00 birthday credit ends Mon 7 Dec\. Use it on a treatment before then\./);
  // Below zero: never "See my Carisma credit"; a host's book link takes the action.
  const below = readCircle({ ...MARIA, credit: { points: -70, cents: -350, display: "" }, affordable: true });
  const bv = circleViewHTML({ me: below, activity: null, rewards: null, bookHref: "/book" });
  assert.doesNotMatch(bv, /See my Carisma credit|already in your account/);
  assert.match(bv, /<a class="cw-btn cw-btn--primary cw-btn--lg" href="\/book">Book a visit<\/a>/);
  // The shared Hero (Slimming's thank-you page) is not this one.
  assert.match(circleHeroHTML(m, { now: NOV15 }), /^<div class="cc cc-hero" data-cw-circle="hero">/);
});

test("the level journey: five stones on one path, hers 'You are here', the next 'Next', perks merged into her benefits", () => {
  const m = readCircle(MARIA_LIVE);
  const html = circleJourneyHTML(m, { perks: readCirclePerks(PERKS), spaDayHref: "/spa-day", poster: POSTER });
  assert.match(html, /^<section class="cw-card cw-cc-journey cw-rise" id="levels" aria-labelledby="cw-circle-levels-title" data-cw-circle="levels"><div class="cw-cc-journey__in" data-cw-circle="your-level">/);
  assert.match(html, /<p class="cw-t3 cw-cc-journey__next"[^>]*>€290 more this year to reach Level 4 · Diamond<\/p>/);
  assert.match(html, /<b>€710 of €1,000<\/b> paid this year<\/p>/);
  assert.match(html, /--cw-cc-fill:60\.5%/);
  assert.equal((html.match(/<li class="cw-cc-stone/g) || []).length, 5);
  assert.equal((html.match(/data-cw-jewel /g) || []).length, 5, "a jewel per stone, every one a kit slot");
  assert.match(html, /cw-cc-stone--you" aria-current="step"><span class="cw-cc-stone__jewel"><span class="cc-jw" data-cw-jewel data-gem="ruby" data-p="0\.420" data-k="small"/);
  assert.match(html, /<b>Level 3 · Ruby<\/b><span>€500 paid in a calendar year<\/span><span>7\.5%.back<\/span><span class="cw-chip cw-chip--current cw-cc-stone__chip">You are here<\/span>/);
  assert.match(html, /<li class="cw-cc-stone cw-cc-stone--next">[\s\S]*?<span class="cw-chip cw-chip--next cw-cc-stone__chip">Next<\/span>/);
  assert.match(html, /<b>Level 1 · Pearl<\/b><span>When you join<\/span>/);
  // The path is drawn BEFORE (under) the stones and never inside a jewel.
  assert.ok(html.indexOf("cw-cc-journey__path") < html.indexOf("cw-cc-stones"));
  assert.doesNotMatch(html, /cc-jw[^>]*>[^<]*<span class="cw-cc-journey/);
  // Her benefits: the perks read's own Spa-day line + Book it replaces the benefit's; no deposit once.
  assert.match(html, /<li class="cw-cc-perk"><span[^>]*>1 free Spa day this year · 1 left<\/span><a class="cw-link cc-link" href="\/spa-day">Book it<\/a><\/li>/);
  assert.doesNotMatch(html, /<li>A free Spa day every year<\/li>/);
  assert.equal(html.split("No deposit on treatments that earn points").length - 1, 1, "no deposit once");
  assert.match(html, /class="cc-gives cw-cc-col cw-cc-col--own" data-cw-circle="perks"><p class="cc-eyebrow" id="cw-circle-perks-title">/);
  assert.match(html, /Your level counts what you pay in a calendar year\. It lasts the rest of the year you reach it and all of the next\./);
  // Not live (BE-1's real answers): no Spa day, no perks hook.
  const plain = circleJourneyHTML(readCircle(MARIA), { perks: readCirclePerks(PERKS), spaDayHref: "/spa-day" });
  assert.doesNotMatch(plain, /Spa day|data-cw-circle="perks"/);
  // Level 5: complete, no "Next", nothing to unlock.
  const top = readCircle({ ...MARIA, level: { key: "diamond", number: 5, name: "Platinum", label: "Level 5 · Platinum", heldUntil: "2027-12-31" }, nextLevel: null, nextLevelPerks: null, levelSentence: "" });
  const th = circleJourneyHTML(top);
  assert.match(th, /--cw-cc-fill:100%/);
  assert.doesNotMatch(th, />Next<|unlocks<\/p>|cw-cc-stone--next/);
  assert.equal(circleJourneyHTML({ ...readCircle(MARIA), levels: [] }), "", "no level table: no journey");
});

test("Credit & rewards keeps every block and hook: #rewards, #levels, your card, rw-earn, activity, member, prefs, leave", () => {
  const view = circleViewHTML({ me: readCircle(MARIA), activity: { items: [], nextCursor: null }, rewards: readCircleRewards(REWARDS), prefs: null });
  for (const hook of [
    'id="rewards"',
    'id="levels"',
    'data-cw-circle-slot="your-card" hidden',
    'data-cw-circle-slot="rw-earn"',
    'data-cw-circle="earn-cards"',
    "data-cw-circle-copy-msg",
    'data-cw-circle="activity"',
    'data-cw-circle="member"',
    'data-cw-circle-slot="prefs"',
    'data-cw-circle="leave"',
    "data-cw-circle-leave>",
    'id="cw-circle-leave-title"',
    'data-cw-circle="balance"',
    'data-cw-circle="hero"',
    'data-cw-circle="your-level"',
    "data-cw-jewel-hover",
  ])
    assert.ok(view.includes(hook), hook);
  assert.match(view, /Terms of Carisma Circle<\/a>/);
  assert.match(view, /Your credit activity will show here after your first paid visit\./);
  assert.doesNotMatch(view, /class="cc cc-ladder"|All five levels|Your perks this year/, "the ladder and the perks block live inside the journey now");
});

/* ── Overview, Wallet, the hero's pills ────────────────────────────────── */

test("Overview card: jewel, level, balance, reading, track, unlocks, conditions + See all five levels; no long lists", () => {
  const m = readCircle(MARIA);
  const html = circleOverviewHTML(m, { poster: POSTER, now: NOV15 });
  assert.match(html, /^<section class="cw-card cw-card--tint cw-cc-ov cw-rise" aria-labelledby="cw-circle-ov-title" data-cw-qc="carisma-circle-v2-20261117" data-cw-circle="overview" data-cw-jewel-hover>/);
  assert.match(html, /<h2 class="cw-section__title" id="cw-circle-ov-title">Carisma Circle<\/h2><a class="cw-tlink" href="\/account\/rewards">Credit &amp; rewards/);
  assert.match(html, /<p class="cw-cc-lvl"[^>]*>Level 3 · Ruby<\/p><p class="cw-num cw-num--lg cw-cc-bal"[^>]*>€72\.40<\/p><p class="cw-sub cw-cc-read"[^>]*>already in your account · 1,448 points/);
  assert.match(html, /data-cw-circle="track"><div class="cw-track"><span class="cw-cc-track__stone"><span class="cc-jw"[^>]*data-gem="ruby"/);
  assert.match(html, /role="progressbar"[^>]*aria-valuenow="42" aria-label="€710 of €1,000 paid this year"><span class="cw-path__fill" style="width:42%">/);
  assert.match(html, /class="cc-gives cw-cc-unlocks"><p class="cc-eyebrow">Level 4 · Diamond unlocks<\/p>/, "Slimming's rate-note guard finds .cc-gives");
  assert.match(html, /For one whole treatment that earns points at Carisma Spa · <a class="cw-link cc-link" href="\/carisma-circle\/terms" data-cw-circle-terms>Terms<\/a>.· <a class="cw-link" href="\/account\/rewards#levels">See all five levels<\/a>/);
  assert.doesNotMatch(html, /ov-rewards|ov-earn|ov-activity|What your credit buys|More ways to earn|>Activity<|cc-btn|cw-btn--primary/);
  assert.equal(circleOverviewHTML(null), "");
});

test("Wallet credit card: small jewel, label, balance, reading, conditions with Terms, the hooked link to Credit & rewards", () => {
  const m = readCircle(MARIA);
  const html = circleWalletLineHTML(m);
  assert.match(html, /<span class="cc-jw" data-cw-jewel data-gem="ruby"[^>]*data-k="small"/);
  assert.match(html, /<p class="cw-label">Carisma credit<\/p><p class="cw-num cw-num--md cw-cc-bal"[^>]*>€72\.40<\/p>/);
  // The kit's reading (its dot becomes the line break on a phone).
  assert.equal(readingText(m, ""), "already in your account · 1,448 points");
  assert.match(html, /<p class="cw-sub cw-cc-read"[^>]*>already in your account<span class="cw-cc-dot"> · <\/span>1,448 points<\/p>/);
  assert.match(html, /data-cw-circle-terms>Terms<\/a>/);
  assert.match(html, /<a class="cw-tlink cw-cc-wallet__link" href="\/account\/rewards" data-cw-qc="carisma-circle-v2-20261117" data-cw-circle="wallet">Credit &amp; rewards/);
  assert.doesNotMatch(html, /Available to spend/, "never added to the wallet's money");
  assert.equal(circleWalletLineHTML(null), "");
});

test("the hero's level pills: still jewel + level, member since, the number linking to Credit & rewards", () => {
  const m = readCircle({ ...MARIA, member: { number: "CC 0042 1187", emailVerified: true, spendPausedUntil: null, since: "2024-03-12" } });
  const html = circleMemberLineHTML(m, POSTER);
  assert.match(html, /^<div class="cw-pills cw-cc-facts"[^>]*data-cw-circle="member-line"><span class="cw-pill"><span class="cw-cc-pilljewel"><span class="cc-jw cc-jw--still"[^>]*><img class="cc-jw__poster" src="\/circle\/jewel\/v1\/ruby-icon\.webp"/);
  assert.match(html, /<b>Level 3 · Ruby<\/b><\/span><span class="cw-pill">Member.since.2024<\/span><a class="cw-pill" href="\/account\/rewards">CC.0042.1187<\/a><\/div>$/);
  assert.doesNotMatch(circleMemberLineHTML({ ...m, member: { ...m.member, number: null, since: "" } }), /Member since|cw-pill" href/);
  assert.equal(circleMemberLineHTML(null), "");
});
