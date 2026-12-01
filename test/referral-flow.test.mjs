/**
 * Refer a friend, the 24 Nov 2026 flow (12-Tech/Docs/refer-a-friend-flow-2026-11-24): the share message with the
 * link at the END (Mert 24 Nov: never a bare link), /r/ links, the brand switch, the ladder, claimed friends with
 * Remind, the claim door, friendGift. Every positive assertion has a negative control beside it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildReferModel,
  referHTML,
  referralShareMessage,
  referralEmailSubject,
  referralEmailBody,
  referralRemindMessage,
  referralBrandKey,
  referralLinkCode,
  referralLink,
  readFriendOffer,
  readClaimAnswer,
  claimReferral,
  friendGiftFrom,
  ownCodeFrom,
  claimStateText,
  referralLadderTotals,
  referralGiftSavedLine,
  REFERRAL_FLOW_MARKER,
} from "../dist/ui/index.js";
import { PORTAL_RECORDS_CSS as RECORDS_ONLY_CSS, PORTAL_REFER_CSS } from "../dist/ui/styles/index.js";
// WP1 (account-elevation): the Refer rules are their own sheet now, emitted right after the records sheet.
const PORTAL_RECORDS_CSS = RECORDS_ONLY_CSS + "\n" + PORTAL_REFER_CSS;
import { isAllowed } from "../dist/index.js";

const decode = (s) =>
  s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const text = (html) => decode(html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());

const FRIEND = { type: "AMOUNT_OFF", valueCents: 2000, minSpendCents: 5000 };
const prog = (brandKey, brandName, extra = {}) => ({
  brandId: `b-${brandKey}`,
  brandName,
  brandSlug: `carisma-${brandKey}`,
  brandKey,
  offerText: "€20 off your first visit (minimum spend €50)",
  rewardText: "€20 voucher for you",
  releaseText: "After your friend's visit",
  voucherValidityDays: 180,
  termsUrl: `https://www.carisma${brandKey}.com/referral-terms`,
  shareUrl: `https://www.carisma${brandKey}.com/r/NPAAD04J`,
  canRefer: true,
  friend: FRIEND,
  ...extra,
});
const ME = {
  success: true,
  data: {
    code: "NPAAD04J",
    links: {
      spa: "https://www.carismaspa.com/r/NPAAD04J",
      aesthetics: "https://www.carismaaesthetics.com/r/NPAAD04J",
      slimming: "https://www.carismaslimming.com/r/NPAAD04J",
    },
    programmes: [prog("aesthetics", "Carisma Aesthetics"), prog("spa", "Carisma Spa"), prog("slimming", "Carisma Slimming")],
    friends: [
      { id: "f1", friendInitial: "S.", friendFirstName: null, brandName: "Carisma Spa", brandKey: "spa", status: "rewarded" },
      { id: "f2", friendInitial: "N.", friendFirstName: "Nina", brandName: "Carisma Spa", brandKey: "spa", status: "claimed" },
      { id: "f3", friendInitial: "L.", friendFirstName: "Luca", brandName: "Carisma Spa", brandKey: "spa", status: "joined" },
    ],
    rewards: [],
    pendingRewardsCents: 0,
    friendGift: { spa: { code: "ANNA7K2Q", referrerFirstName: "Anna", type: "AMOUNT_OFF", valueCents: 2000, minSpendCents: 5000, expiresAt: "2099-01-01T00:00:00.000Z" } },
  },
};
const LADDER = [
  { friend: 1, cents: 2000 },
  { friend: 2, cents: 3000 },
  { friend: 3, cents: 5000 },
];
const SPA = { siteBrand: "Carisma Spa", siteOrigin: "https://www.carismaspa.com", referLadder: LADDER };

test("the marker ships", () => assert.equal(REFERRAL_FLOW_MARKER, "referral-flow-20261124"));

test("the share message is warm, carries the API's amounts, and ends with the link — never a bare link", () => {
  const msg = referralShareMessage({ brand: "spa", link: "https://www.carismaspa.com/r/NPAAD04J", offer: readFriendOffer(FRIEND) });
  assert.equal(
    msg,
    "I've been going to Carisma Spa and I think you'd love it. Here's €20 off your first visit (anything from €50) with my link: https://www.carismaspa.com/r/NPAAD04J",
  );
  assert.ok(msg.endsWith("https://www.carismaspa.com/r/NPAAD04J"));
  // NEGATIVE CONTROL: no offer from the API → no typed amount, still a sentence with the link last.
  const none = referralShareMessage({ brand: "slimming", link: "https://www.carismaslimming.com/r/X", offer: null });
  assert.doesNotMatch(none, /€/);
  assert.match(none, /^I've been going to Carisma Slimming .* with my link: https:\/\/www\.carismaslimming\.com\/r\/X$/);
  // A different amount from the API is said as sent.
  assert.match(referralShareMessage({ brand: "aesthetics", link: "L", offer: readFriendOffer({ type: "AMOUNT_OFF", valueCents: 2550, minSpendCents: null }) }), /Here's €25\.50 off your first visit with my link: L$/);
});

test("email: the subject names the gift and the brand; the body carries the message", () => {
  const i = { brand: "spa", link: "https://www.carismaspa.com/r/NPAAD04J", offer: readFriendOffer(FRIEND) };
  assert.equal(referralEmailSubject(i), "€20 off your first visit at Carisma Spa");
  assert.ok(referralEmailBody(i).includes(referralShareMessage(i)));
  assert.equal(referralEmailSubject({ ...i, offer: null }), "A gift for your first visit at Carisma Spa");
});

test("brand keys: spa, aesthetics, slimming only — Medical, Hair Clinic and Pulse never", () => {
  assert.equal(referralBrandKey("Carisma Spa"), "spa");
  assert.equal(referralBrandKey("carisma-aesthetics"), "aesthetics");
  assert.equal(referralBrandKey("www.carismaslimming.com"), "slimming");
  for (const no of ["Carisma Medical", "Carisma Hair Clinic", "Pulse", "", "carisma-medical"]) assert.equal(referralBrandKey(no), null, no);
});

test("codes: the forgiving reading for a link, null for words; links are /r/", () => {
  assert.equal(referralLinkCode("npaad-04j"), "NPAAD04J");
  assert.equal(referralLinkCode("NPAADO4J"), "NPAAD04J");
  assert.equal(referralLinkCode("hello"), null);
  assert.equal(referralLinkCode("NPAAD04JX"), null);
  assert.equal(referralLink("aesthetics", "NPAAD04J"), "https://www.carismaaesthetics.com/r/NPAAD04J");
  assert.equal(referralLink("spa", "NPAAD04J", "http://localhost:3000"), "https://www.carismaspa.com/r/NPAAD04J");
});

test("the hub: this site's brand first, a panel per brand, every way to share sends the message with the link", () => {
  const m = buildReferModel(ME, SPA);
  assert.deepEqual(m.brands.map((b) => b.key), ["spa", "aesthetics", "slimming"]);
  const html = referHTML(m);
  const t = text(html);
  assert.match(t, /Give €20\. Get up to €100\./);
  // Running totals that never read as a sum (QC 24 Nov 2026: "€20, then €50, then €100" read as €170).
  assert.match(t, /Once they've been, you get Carisma credit: €20 for your first friend, €50 in total for two, €100 in total for three\./);
  assert.doesNotMatch(t, /€50 for two/);
  assert.match(t, /carismaspa\.com\/r\/NPAAD04J/);
  // Only the first panel is visible; the switch names each brand.
  assert.equal((html.match(/data-cw-refer-panel="[a-z]+"[^>]*hidden/g) || []).length, 2);
  assert.match(html, /data-cw-refer-tab="aesthetics"/);
  // Share on WhatsApp carries the warm message ending in the link, and is the panel's one filled button.
  const spaPanel = html.slice(html.indexOf('data-cw-refer-panel="spa"'), html.indexOf('data-cw-refer-panel="aesthetics"'));
  const wa = decodeURIComponent(decode(/href="https:\/\/wa\.me\/\?text=([^"]+)"/.exec(spaPanel)[1]));
  assert.match(wa, /^I've been going to Carisma Spa.*with my link: https:\/\/www\.carismaspa\.com\/r\/NPAAD04J$/);
  assert.equal((spaPanel.match(/cw-btn--primary/g) || []).length, 1);
  assert.match(spaPanel, /class="cw-btn cw-btn--primary[^"]*"[^>]*data-cw-refer-way="whatsapp"/);
  // CEO 1 Dec 2026: email, text message and "More ways to share" are gone; WhatsApp and the two copies stay.
  assert.doesNotMatch(html, /sms:|mailto:|data-cw-refer-share|Send by email|Text message|More ways to share/);
  // The message as the friend reads it, and the typed code.
  assert.match(text(spaPanel), /What they'll get I've been going to Carisma Spa.*\/r\/NPAAD04J Or they type your code when they pay NPAAD04J/);
  // Copy link copies the BARE url (the one place a bare link is right); Copy message copies the sentence.
  assert.match(spaPanel, /data-cw-refer-copy="https:\/\/www\.carismaspa\.com\/r\/NPAAD04J"/);
  assert.match(decode(spaPanel), /data-cw-refer-copy="I've been going to Carisma Spa/);
  // NEGATIVE CONTROL: no ?ref= link anywhere.
  assert.doesNotMatch(html, /\?ref=/);
});

test("ladder: qualified friends count, the earned sum is the API's ladder; no ladder → reward words, no typed numbers", () => {
  const m = buildReferModel(ME, SPA);
  assert.equal(m.qualified, 1);
  assert.equal(m.rewarded, 1);
  const t0 = text(referHTML(m));
  // One reward card per step, the running total large with the kit's totals wording, and its state.
  assert.match(t0, /Your rewards 1 of 3 friends One more friend takes you to €50 in total/);
  assert.match(t0, /1st friend Yours €20 for your first friend 2nd friend Next €50 in total for two 3rd friend €100 in total for three/);
  const bare = buildReferModel(ME, { siteBrand: "Carisma Spa", siteOrigin: "https://www.carismaspa.com" });
  const t = text(referHTML(bare));
  assert.doesNotMatch(t, /Get up to|of 3 friends/);
  assert.match(t, /you get €20 voucher for you/);
});

test("friends: a claimed friend shows her first name, 'Joined, not booked' and Remind (a WhatsApp the member sends)", () => {
  const html = referHTML(buildReferModel(ME, SPA));
  const t = text(html);
  // The row reads name, brand, state (the brand line sits under the name since the 1 Dec rebuild).
  assert.match(t, /Nina N\. Carisma Spa Joined, not booked/);
  const remind = /data-cw-refer-remind href="([^"]+)"/.exec(html);
  assert.ok(remind, "Remind is there");
  const msg = decodeURIComponent(decode(remind[1]).replace("https://wa.me/?text=", ""));
  assert.match(msg, /^Hi Nina, just a reminder: your €20 off your first visit at Carisma Spa is waiting in your account\..*https:\/\/www\.carismaspa\.com\/r\/NPAAD04J$/);
  // NEGATIVE CONTROL: a booked friend shows an initial only, and no Remind; a first name on a booked row is ignored.
  assert.doesNotMatch(t, /Luca/);
  assert.equal((html.match(/data-cw-refer-remind/g) || []).length, 1);
});

test("canRefer false: that brand's panel says why and offers nothing to send", () => {
  const body = structuredClone(ME);
  body.data.programmes[1] = prog("spa", "Carisma Spa", { canRefer: false, referBlockedText: "Your code starts working after your first paid visit with us." });
  const html = referHTML(buildReferModel(body, SPA));
  const spaPanel = html.slice(html.indexOf('data-cw-refer-panel="spa"'), html.indexOf('data-cw-refer-panel="aesthetics"'));
  assert.match(text(spaPanel), /Your code starts working after your first paid visit/);
  assert.doesNotMatch(spaPanel, /wa\.me|data-cw-refer-copy/);
  // Another brand keeps its share row.
  assert.match(html.slice(html.indexOf('data-cw-refer-panel="aesthetics"')), /wa\.me/);
});

test("an older API (no links, no brandKey, no friend numbers): /r/ links are built, this site's offer comes from its public status", () => {
  const body = { success: true, data: { code: "NPAAD04J", programmes: [{ ...prog("spa", "Carisma Spa"), brandKey: undefined, friend: undefined, shareUrl: "https://www.carismaspa.com/?ref=NPAAD04J" }], friends: [] } };
  const m = buildReferModel(body, { ...SPA, referFriendOffer: FRIEND });
  assert.equal(m.brands[0].link, "https://www.carismaspa.com/r/NPAAD04J");
  assert.match(text(referHTML(m)), /Here's €20 off your first visit \(anything from €50\)/);
  // NEGATIVE CONTROL: without the public status either, no amount is invented.
  const m2 = buildReferModel(body, { siteBrand: "Carisma Spa", siteOrigin: "https://www.carismaspa.com" });
  assert.doesNotMatch(text(referHTML(m2)), /Here's €/);
});

test("the claim door is on the proxy allowlist (POST only); /me stays GET only", () => {
  assert.equal(isAllowed("POST", "/client/referrals/claim"), true);
  assert.equal(isAllowed("GET", "/client/referrals/claim"), false);
  assert.equal(isAllowed("POST", "/client/referrals/claim/x"), false);
});

test("claim answers: READY with a gift, the three refusals, and anything else is silence", async () => {
  const ready = readClaimAnswer({ success: true, data: { state: "READY", gift: { code: "NPAAD04J", brand: "spa", referrerFirstName: "Maria", type: "AMOUNT_OFF", valueCents: 2000, minSpendCents: 5000, expiresAt: "2099-01-01T00:00:00Z" } } }, "spa");
  assert.equal(ready.state, "READY");
  assert.equal(ready.gift.referrerFirstName, "Maria");
  assert.equal(claimStateText(ready, "Carisma Spa").title, "Maria's €20 gift is saved to your account");
  for (const s of ["OWN_LINK", "NOT_NEW", "NOT_FOUND"]) assert.equal(readClaimAnswer({ data: { state: s } }, "spa").state, s);
  assert.equal(readClaimAnswer({ data: { state: "WHAT" } }, "spa"), null);
  // The fetch: a 404 (API not deployed) and a throw both answer null.
  assert.equal(await claimReferral(async () => ({ ok: false, status: 404, json: async () => ({}) }), "NPAAD04J", "spa"), null);
  assert.equal(await claimReferral(async () => { throw new Error("net"); }, "NPAAD04J", "spa"), null);
  let sent = null;
  const ok = await claimReferral(async (url, init) => { sent = { url, init }; return { ok: true, status: 200, json: async () => ({ success: true, data: { state: "NOT_NEW" } }) }; }, "NPAAD04J", "spa");
  assert.equal(ok.state, "NOT_NEW");
  assert.equal(sent.url, "/api/auth/proxy/client/referrals/claim");
  assert.deepEqual(JSON.parse(sent.init.body), { code: "NPAAD04J", brand: "spa" });
});

test("friendGift: the brand's open gift, never another brand's, never an expired one; own code read", () => {
  const g = friendGiftFrom(ME, "spa");
  assert.equal(g.code, "ANNA7K2Q");
  assert.equal(friendGiftFrom(ME, "aesthetics"), null);
  const old = structuredClone(ME);
  old.data.friendGift.spa.expiresAt = "2001-01-01T00:00:00Z";
  assert.equal(friendGiftFrom(old, "spa"), null);
  assert.equal(ownCodeFrom(ME), "NPAAD04J");
});

test("the stylesheet carries the hub rules in tokens only", () => {
  const css = PORTAL_RECORDS_CSS;
  assert.match(css, /\.cw-refer__ways/);
  assert.match(css, /\.cw-refer__switch/);
  const block = css.slice(css.indexOf("referral-flow-20261124"), css.indexOf(".cw-refer__remind"));
  assert.doesNotMatch(block, /#[0-9a-f]{3,8}\b|rgba?\(/i);
});

test("an API still on /?ref= links (before REFERRAL_SHORT_LINKS): the hub shares the same code as /r/", () => {
  const body = structuredClone(ME);
  body.data.links = { spa: "https://www.carismaspa.com/?ref=NPAAD04J" };
  body.data.programmes = [prog("spa", "Carisma Spa", { shareUrl: "https://www.carismaspa.com/?ref=NPAAD04J" }), prog("aesthetics", "Carisma Aesthetics", { shareUrl: "https://www.carismaaesthetics.com/?ref=NPAAD04J" })];
  const m = buildReferModel(body, SPA);
  assert.deepEqual(m.brands.map((b) => b.link), ["https://www.carismaspa.com/r/NPAAD04J", "https://www.carismaaesthetics.com/r/NPAAD04J"]);
  assert.doesNotMatch(referHTML(m), /\?ref=/);
});

/* ── QC 24 Nov 2026: the ladder as totals, the gift line, the gift hint on the account door ── */

test("the ladder words running totals from the per-friend steps, never a list that adds up", () => {
  assert.equal(referralLadderTotals([2000, 3000, 5000]), "€20 for your first friend, €50 in total for two, €100 in total for three");
  // The amounts come from the steps: other figures, other words (nothing typed).
  assert.equal(referralLadderTotals([1500, 1500]), "€15 for your first friend, €30 in total for two");
  assert.equal(referralLadderTotals([2000]), "€20 for your first friend");
  assert.equal(referralLadderTotals([]), null);
  assert.equal(referralLadderTotals(null), null);
  // Negative control: the old wording is gone.
  assert.doesNotMatch(referralLadderTotals([2000, 3000, 5000]), /then/);
});

test("the gift line says the amount when it is known, and never invents one", () => {
  assert.equal(referralGiftSavedLine(2000), "Your €20 gift will be saved to your account.");
  assert.equal(referralGiftSavedLine(2050), "Your €20.50 gift will be saved to your account.");
  assert.equal(referralGiftSavedLine(null), "Your gift will be saved to your account.");
  assert.equal(referralGiftSavedLine(0), "Your gift will be saved to your account.");
  assert.equal(referralGiftSavedLine(-500), "Your gift will be saved to your account.");
});

/* ── Account elevation (WP5, 1 Dec 2026): the new page ─────────────────── */

const withFriends = (statuses, extra = {}) => {
  const body = structuredClone(ME);
  body.data.friends = statuses.map((status, i) => ({ id: `x${i}`, friendInitial: `${"ABCDEFG"[i]}.`, friendFirstName: null, brandName: "Carisma Spa", brandKey: "spa", status }));
  Object.assign(body.data, extra);
  return body;
};

test("the ladder: Yours, On its way, Next from the friends read; the path runs to the last step reached", () => {
  const html = referHTML(buildReferModel(withFriends(["rewarded", "on_its_way"]), SPA));
  const steps = [...html.matchAll(/cw-refer__step cw-refer__step--([a-z]+)/g)].map((x) => x[1]);
  assert.deepEqual(steps, ["won", "way", "next"]);
  assert.match(html, /style="--cw-refer-n:3;--cw-refer-d:2"/);
  assert.match(text(html), /2 of 3 friends One more friend takes you to €100 in total/);
  // All three reached: no "one more" line, no Next.
  const full = referHTML(buildReferModel(withFriends(["rewarded", "rewarded", "on_its_way"]), SPA));
  assert.doesNotMatch(text(full), /One more friend/);
  assert.deepEqual([...full.matchAll(/cw-refer__step--([a-z]+)/g)].map((x) => x[1]), ["won", "won", "way"]);
  // NEGATIVE CONTROL: no friend yet → the first step is Next, the rest have no chip, the path is empty.
  const none = referHTML(buildReferModel(withFriends([]), SPA));
  assert.deepEqual([...none.matchAll(/cw-refer__step--([a-z]+)/g)].map((x) => x[1]), ["next", "later", "later"]);
  assert.match(text(none), /0 of 3 friends/);
  // WP7: before the first friend counts, the "one more friend" caption is left out (it read odd at €20 "in total").
  assert.doesNotMatch(text(none), /One more friend/);
  // A joined (booked, not yet qualified) friend does not move the ladder.
  assert.match(referHTML(buildReferModel(withFriends(["joined"]), SPA)), /--cw-refer-d:0/);
});

test("the ladder footer: Yours = vouchers still to spend, On its way = the pending sum, both from the rewards read", () => {
  const body = withFriends(["rewarded", "on_its_way"], {
    rewards: [{ giftCardId: "g1", code: "RWD1", brandName: "Carisma Spa", amountCents: 2000, balanceCents: 1500, expiresOn: "2099-03-23", status: "active" }],
    pendingRewardsCents: 3000,
  });
  const html = referHTML(buildReferModel(body, SPA));
  assert.match(text(html), /Yours €15\.00 On its way €30\.00 For friends new to Carisma Spa, 18 or over\. You're rewarded after their first paid visit\. Terms/);
  assert.match(html, /href="https:\/\/www\.carismaspa\.com\/referral-terms">Terms</);
  assert.match(html, /RWD1/, "the referral-reward card is listed with the ladder");
  assert.equal((html.match(/For friends new to/g) || []).length, 1, "the terms line once, in the footer");
  // NEGATIVE CONTROL: nothing earned and nothing pending → no €0.00 figures, the terms stay.
  const zero = text(referHTML(buildReferModel(withFriends([]), SPA)));
  assert.doesNotMatch(zero, /€0\.00/);
  assert.match(zero, /For friends new to Carisma Spa/);
});

test("no ladder from the mount: the kit's reward sentence and its 'on its way' line, the terms at the foot", () => {
  const body = withFriends(["on_its_way"], { pendingRewardsCents: 2000 });
  const html = referHTML(buildReferModel(body, { siteBrand: "Carisma Spa", siteOrigin: "https://www.carismaspa.com" }));
  const t = text(html);
  assert.doesNotMatch(html, /cw-refer__ladder|cw-refer__step/);
  assert.match(t, /you get €20 voucher for you\./);
  assert.match(t, /€20\.00 on its way/);
  assert.match(t, /For friends new to Carisma Spa/);
});

test("the hero: one h1 with the headline, the invitation keepsake from the member's own name and the API's offer", () => {
  const html = referHTML(buildReferModel(ME, { ...SPA, memberName: "Mert Gulen" }));
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.match(html, /data-cw-hero/);
  assert.match(text(html), /Give €20\. Get up to €100\./);
  const invite = html.slice(html.indexOf("cw-refer__invite"), html.indexOf("data-cw-refer=\"hub\""));
  assert.match(text(invite), /A gift from Mert €20 off your first visit of €50 or more at Carisma Spa Your code NPAAD04J/);
  // NEGATIVE CONTROLS: no name → no invented one; the lead brand blocked → no invitation at all.
  assert.match(text(referHTML(buildReferModel(ME, SPA))), /A gift for your friend/);
  assert.doesNotMatch(referHTML(buildReferModel(ME, SPA)), /A gift from/);
  const blocked = structuredClone(ME);
  blocked.data.programmes[1] = prog("spa", "Carisma Spa", { canRefer: false, referBlockedText: "Not yet." });
  assert.doesNotMatch(referHTML(buildReferModel(blocked, SPA)), /cw-refer__invite/);
});

test("friends are ledger rows: initial disc, name, brand, chip; Remind outlined; no old document classes", () => {
  const html = referHTML(buildReferModel(ME, SPA));
  assert.equal((html.match(/class="cw-row cw-refer__friend"/g) || []).length, 3);
  assert.match(html, /<span class="cw-ava" aria-hidden="true">N<\/span>/);
  assert.match(html, /class="cw-btn cw-btn--secondary cw-btn--sm cw-refer__remind"/);
  assert.match(text(html), /S\. Carisma Spa Yours/);
  assert.doesNotMatch(html, /cw-doc\b|cw-docs|cw-doc__|cw-settled|cw-mnote/);
  // The paused page uses the parts too.
  const paused = structuredClone(ME);
  paused.data.programmes = [];
  assert.match(referHTML(buildReferModel(paused, SPA)), /cw-card cw-refer__paused/);
});

test("the stylesheet: no flex-basis on the phone's Copy link, the ladder in tokens only, no old document rules left", () => {
  const css = PORTAL_REFER_CSS;
  assert.doesNotMatch(css, /cw-refer__share|flex:\s*1 1 100%/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|rgba?\(/i);
  assert.doesNotMatch(RECORDS_ONLY_CSS, /\.cw-docs\b|\.cw-doc\s*\{|\.cw-doc__main|\.cw-doc__meta|\.cw-settled(?![-\w])|\.cw-settled__/);
  for (const at of css.match(/@media[^{]+/g) || []) assert.match(at, /max-width: 760px|1024px|1023\.98px/, at);
});
