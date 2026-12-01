/**
 * account-elevation WP2 (Visits, 1 Dec 2026): the derivations the new Overview, Bookings and Details draw.
 * D6 (sessions summed across ALL packages), the hero's "to pay" pill, the wallet card's figures, the Refer row's
 * headline, one Pay per bill per page (D10), and the hero bands. Each with a negative control.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildPortalModel,
  accountPortalHTML,
  overviewBodyHTML,
  bookingsBodyHTML,
  detailsBodyHTML,
  overviewDue,
  walletFigures,
  walletSummary,
  referHeadline,
} from "../dist/ui/portal.js";
import { buildWalletModel } from "../dist/ui/records.js";

const H = 3_600_000;
const NOW = new Date("2026-09-23T10:00:00.000Z");
const iso = (hours) => new Date(NOW.getTime() + hours * H).toISOString();
const OPEN = {
  canConfirm: true,
  canReschedule: true,
  canCancel: true,
  cancelIsFree: true,
  canPayBalance: false,
  balanceDue: 0,
  canRebook: false,
  reason: null,
};
const row = (id, hours, over = {}) => ({
  id,
  status: "BOOKED",
  startTime: iso(hours),
  endTime: iso(hours + 1),
  brandName: "Carisma Spa",
  locationName: "Hugo's Hotel",
  primaryServiceName: `Treatment ${id}`,
  actions: OPEN,
  ...over,
});
const session = { signedIn: true, profile: { firstName: "Jane", emailMasked: "j***@gmail.com", phone: "79123456", countryCode: "+356" } };
const count = (html, re) => (html.match(re) || []).length;

/* ── D6: sessions across every package ─────────────────────────────────── */

test("D6: the wallet sums sessions left across ALL packages, not the first one", () => {
  const w = buildWalletModel({
    packages: {
      data: [
        { name: "Facials", sessionsRemaining: 4, sessionsTotal: 6 },
        { name: "Lipo", sessionsRemaining: 9, sessionsTotal: 10 },
        { name: "Old", status: "EXPIRED", sessionsRemaining: 3, sessionsTotal: 3 },
        { name: "Used", sessionsRemaining: 0, sessionsTotal: 5 },
      ],
    },
  });
  const f = walletFigures(w);
  assert.deepEqual(f.packages, { count: 2, left: 13, total: 16 });
  assert.equal(walletSummary(w), "13 of 16 sessions left");
  // Negative control: the first package alone (the old rule) would say 4.
  assert.notEqual(f.packages.left, 4);
  // A package with no total known says the sum without "of".
  const loose = buildWalletModel({ packages: { data: [{ name: "A", sessionsRemaining: 2, sessionsTotal: 2 }, { name: "B", sessionsRemaining: 3 }] } });
  assert.deepEqual(walletFigures(loose).packages, { count: 2, left: 5, total: null });
  assert.equal(walletSummary(loose), "5 sessions left");
});

test("the wallet card counts this site's live gift cards, and names the one that ends first", () => {
  const w = buildWalletModel({
    credit: { data: { balance: 85 } },
    giftCards: {
      data: [
        { code: "A", balance: 50, brandName: "Carisma Spa", expiresAt: "2027-03-31T00:00:00.000Z" },
        { code: "B", balance: 150, brandName: "Carisma Spa", expiresAt: "2027-09-30T00:00:00.000Z" },
        { code: "C", balance: 0, brandName: "Carisma Spa", expiresAt: "2026-10-01T00:00:00.000Z" },
        { code: "D", balance: 70, brandName: "Carisma Slimming", expiresAt: "2026-12-01T00:00:00.000Z" },
        { code: "E", balance: 20, brandName: "Carisma Spa", expiresAt: "2026-01-01T00:00:00.000Z" },
      ],
    },
  });
  const f = walletFigures(w, "Carisma Spa", NOW);
  // A, B and E (E's expiry is past but the server still sends a balance; it counts as money, never as "soonest").
  assert.deepEqual(f.cards, { count: 3, total: 220 });
  assert.equal(f.credit, 85);
  assert.equal(f.total, 305);
  assert.deepEqual(f.soonest, { amount: 50, until: "31 Mar 2027" });
  // Negative control: without a site brand the Slimming card counts too, and it ends first.
  const all = walletFigures(w, "", NOW);
  assert.equal(all.cards.count, 4);
  assert.equal(all.soonest.amount, 70);
});

test("Overview's wallet card: figures from the read, the kit's empty words, and no card without a read", () => {
  const w = buildWalletModel({
    credit: { data: { balance: 85 } },
    giftCards: { data: [{ code: "A", balance: 50, brandName: "Carisma Spa" }] },
    packages: { data: [{ name: "Facials", sessionsRemaining: 4, sessionsTotal: 6 }] },
  });
  const m = buildPortalModel(session, "home", { upcomingOverride: { data: [row("a", 30)] }, wallet: w, siteBrand: "Carisma Spa", now: NOW });
  const html = overviewBodyHTML(m);
  assert.match(html, /class="cw-ov-pair"><section class="cw-card cw-ov-wallet/);
  assert.match(html, /€135\.00<\/span><span class="cw-sub">in balance and gift cards/);
  assert.match(html, /Spa balance/);
  assert.match(html, /1 gift card<\/span>/);
  assert.match(html, /4 sessions left/);
  assert.match(html, /href="\/account\/wallet">Wallet/);
  const empty = overviewBodyHTML(buildPortalModel(session, "home", { upcomingOverride: { data: [] }, wallet: buildWalletModel({}), now: NOW }));
  assert.match(empty, /No credit or gift cards yet/);
  assert.match(empty, /href="\/gifts">Buy a gift card/);
  // Negative control: no wallet read (null) draws no card at all, never an empty one.
  const none = overviewBodyHTML(buildPortalModel(session, "home", { upcomingOverride: { data: [] }, now: NOW }));
  assert.doesNotMatch(none, /cw-ov-wallet/);
});

/* ── The hero's "to pay" pill, and one Pay per bill (D10) ──────────────── */

test("the hero's 'to pay' pill sums every bill the server made payable, and links to Payments", () => {
  const m = buildPortalModel(session, "home", {
    upcomingOverride: { data: [row("next", 5), row("owe", 30, { actions: { ...OPEN, canPayBalance: true, balanceDue: 40 } })] },
    past: { data: [row("miss", -300, { status: "NO_SHOW", actions: { ...OPEN, canPayBalance: true, balanceDue: 35 } })] },
    now: NOW,
  });
  assert.deepEqual(overviewDue(m), { total: 75, count: 2 });
  const html = overviewBodyHTML(m);
  assert.match(html, /<a class="cw-pill cw-pill--due" href="\/account\/payments"><b>€75\.00 to pay<\/b> · 2 items<\/a>/);
  // Negative control: a balance with no actions block is not a bill (the server never offered Pay).
  const bare = row("bare", 30, { balance: { amount: 90 } });
  delete bare.actions;
  const none = buildPortalModel(session, "home", { upcomingOverride: { data: [row("h", 2), bare] }, now: NOW });
  assert.deepEqual(overviewDue(none), { total: 0, count: 0 });
  assert.doesNotMatch(overviewBodyHTML(none), /cw-pill--due/);
});

test("D10: 'Also coming up' keeps Reschedule and Cancel as quiet links; each bill's Pay is on the page once", () => {
  const m = buildPortalModel(session, "home", {
    upcomingOverride: { data: [row("next", 5), row("owe", 30, { actions: { ...OPEN, canPayBalance: true, balanceDue: 40 } }), row("c", 60)] },
    now: NOW,
  });
  const html = overviewBodyHTML(m);
  const also = html.slice(html.indexOf('id="cw-also-title"'));
  assert.match(also, /class="cw-btn cw-btn--quiet" data-cw-action="reschedule" data-cw-appt="owe"/);
  assert.match(also, /class="cw-btn cw-btn--quiet" data-cw-action="cancel" data-cw-appt="owe"/);
  assert.doesNotMatch(also, /data-cw-action="pay"/);
  assert.equal(count(html, /data-cw-action="pay" data-cw-appt="owe"/g), 1);
  assert.match(html, /id="cw-needs-title"[\s\S]*data-cw-action="pay" data-cw-appt="owe"/);
  // Control: on Bookings the same bill's Pay sits on its row (outlined), with the quiet links.
  const list = bookingsBodyHTML(buildPortalModel(session, "bookings", { upcomingOverride: { data: [row("owe", 30, { actions: { ...OPEN, canPayBalance: true, balanceDue: 40 } })] }, now: NOW }));
  assert.match(list, /class="cw-btn cw-btn--secondary cw-btn--sm" data-cw-action="pay" data-cw-appt="owe"/);
});

/* ── Refer a friend row ────────────────────────────────────────────────── */

test("the Refer row words its headline from the mount's figures, and is drawn only where the rail lists Refer", () => {
  const offer = { type: "AMOUNT_OFF", valueCents: 2000 };
  const ladder = [{ friend: 1, cents: 2000 }, { friend: 2, cents: 3000 }, { friend: 3, cents: 5000 }];
  assert.equal(referHeadline({ referLadder: ladder, referFriendOffer: offer }), "Give €20. Get up to €100.");
  assert.equal(referHeadline({ referLadder: null, referFriendOffer: offer }), "Give €20.");
  assert.equal(referHeadline({ referLadder: null, referFriendOffer: null }), "");
  const on = overviewBodyHTML(
    buildPortalModel(session, "home", { upcomingOverride: { data: [] }, referRail: true, siteBrand: "Carisma Spa", referLadder: ladder, referFriendOffer: offer, now: NOW }),
  );
  assert.match(on, /<a class="cw-row cw-row--keep cw-ov-refer cw-rise" href="\/account\/refer"|<a class="cw-row cw-ov-refer cw-rise" href="\/account\/refer"/);
  assert.match(on, /Give €20\. Get up to €100\./);
  const plain = overviewBodyHTML(buildPortalModel(session, "home", { upcomingOverride: { data: [] }, referRail: true, siteBrand: "Carisma Spa", now: NOW }));
  assert.match(plain, /href="\/account\/refer"[^>]*>[\s\S]*?Refer a friend/);
  assert.doesNotMatch(plain, /Give /);
  // Negative control: a site that does not list Refer a friend on its rail gets no row.
  const off = overviewBodyHTML(buildPortalModel(session, "home", { upcomingOverride: { data: [] }, referRail: false, siteBrand: "Carisma Spa", now: NOW }));
  assert.doesNotMatch(off, /\/account\/refer/);
});

/* ── Hero bands ────────────────────────────────────────────────────────── */

test("each Visits page draws ONE hero band carrying the page's only h1; Overview keeps the greet slot", () => {
  const circle = { circleRail: true, siteBrand: "Carisma Spa", now: NOW };
  for (const view of ["home", "bookings", "details"]) {
    const html = accountPortalHTML(buildPortalModel(session, view, { upcomingOverride: { data: [row("a", 30)] }, ...circle }));
    assert.equal(count(html, /<h1 /g), 1, view);
    assert.match(html, /<section class="cw-hero[^"]*" data-cw-hero>/, view);
    assert.doesNotMatch(html, /<header class="cw-head">/, view);
  }
  const home = accountPortalHTML(buildPortalModel(session, "home", { upcomingOverride: { data: [row("a", 30)] }, ...circle }));
  assert.match(home, /cw-hero__text">[\s\S]*data-cw-circle-slot="greet" hidden/);
  assert.match(home, /<section class="cw-next" aria-labelledby="cw-next-title">/);
  // Negative control: off, no greet slot.
  assert.doesNotMatch(accountPortalHTML(buildPortalModel(session, "home", { now: NOW })), /data-cw-circle-slot="greet"/);
});

test("Bookings' hero carries the brand's Book button only when the host gave a booking door", () => {
  const up = { data: [row("a", 30)] };
  const withDoor = bookingsBodyHTML(buildPortalModel(session, "bookings", { upcomingOverride: up, siteBrand: "Carisma Spa", bookHref: "/book", now: NOW }));
  assert.match(withDoor, /cw-hero__side"><a class="cw-btn cw-btn--primary cw-btn--lg" href="\/book">Book a spa day</);
  assert.doesNotMatch(bookingsBodyHTML(buildPortalModel(session, "bookings", { upcomingOverride: up, siteBrand: "Carisma Spa", now: NOW })), /cw-hero__side/);
});

test("Details: the record as a fact grid, masked, with the kit's note", () => {
  const html = detailsBodyHTML(buildPortalModel(session, "details", { now: NOW }));
  assert.match(html, /<dt class="cw-label">Mobile<\/dt><dd data-clarity-mask="True">\+356 79123456<\/dd>/);
  assert.match(html, /<dt class="cw-label">Email<\/dt><dd data-clarity-mask="True">j\*\*\*@gmail\.com<\/dd>/);
  assert.match(html, /To change these, ask the team at the desk — this page is your record, not a form\./);
});

test("gate B: a wallet holding only ANOTHER brand's gift card draws the Wallet page's pair, never a bare title", () => {
  const w = buildWalletModel({ giftCards: { data: [{ code: "S", balance: 168, brandName: "Carisma Spa", expiresAt: "2027-03-31T00:00:00.000Z" }] } });
  const m = buildPortalModel(session, "home", { upcomingOverride: { data: [] }, wallet: w, siteBrand: "Carisma Aesthetics", now: NOW });
  const html = overviewBodyHTML(m);
  const card = html.slice(html.indexOf('class="cw-card cw-ov-wallet'));
  assert.match(card, /€0\.00/);
  assert.match(card, /in balance and gift cards/);
  assert.match(card, /€168\.00 more on gift cards for other Carisma brands/);
  // Negative control: on the Spa site the same card is this site's money, so no "elsewhere" line.
  const spa = overviewBodyHTML(buildPortalModel(session, "home", { upcomingOverride: { data: [] }, wallet: w, siteBrand: "Carisma Spa", now: NOW }));
  assert.doesNotMatch(spa, /more on gift cards for other Carisma brands/);
  assert.match(spa, /€168\.00/);
});

test("gate B: Details gives the email the room left by name and mobile (a long address broke mid-word in a third)", async () => {
  const { PORTAL_RULES_CSS } = await import("../dist/ui/styles/index.js");
  assert.match(PORTAL_RULES_CSS, /\.carisma-portal \.cw-details \.cw-dl \{ grid-template-columns: auto auto minmax\(0, 1fr\); \}/);
  // and on a phone it is one column again (the rule must outrank the desktop one)
  assert.match(PORTAL_RULES_CSS, /\.carisma-portal \.cw-details \.cw-dl \{ grid-template-columns: minmax\(0, 1fr\); \}/);
});
