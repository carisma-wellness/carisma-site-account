/**
 * account-elevation WP3 (1 Dec 2026): every figure the rebuilt Money pages show that the kit did not show before.
 * Wallet: the hero tiles ("{Brand} balance", "{n} gift cards" + total, "Sessions left" summed across ALL packages,
 * BUILD-PLAN D6), a gift card's remaining bar. Payments: the date tile's parts on the Malta clock.
 * Each sum has a negative control beside it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildWalletModel,
  walletTotal,
  walletGiftCardsHere,
  walletSessionsLeft,
  giftRemainingShare,
  brandShort,
  dateTileParts,
  walletHTML,
  membershipHTML,
  buildMembershipModel,
  statementHTML,
  buildStatementModel,
  documentsHTML,
} from "../dist/ui/records.js";

const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const card = (code, balance, brandKey, extra = {}) => ({ code, balance, brandKey, brandName: brandKey ? `Carisma ${brandKey[0].toUpperCase()}${brandKey.slice(1)}` : undefined, ...extra });

test("gift-card tile: this site's cards that still hold money, and balance + tile = the hero figure", () => {
  const m = buildWalletModel({
    giftCards: [card("A1", 30, "aesthetics"), card("A2", 0, "aesthetics"), card("S1", 40, "spa"), card("N1", 10)],
    credit: { data: { balance: 5 } },
  });
  const here = walletGiftCardsHere(m, "Carisma Aesthetics");
  assert.deepEqual(here, { count: 2, total: 40 }, "A1 + the unbranded card; the spent A2 and the Spa card are not counted");
  assert.equal(Math.round((m.credit + here.total) * 100) / 100, walletTotal(m, "Carisma Aesthetics"));
  // NEGATIVE CONTROL: on the Spa site the Spa card counts and the Aesthetics one does not.
  assert.deepEqual(walletGiftCardsHere(m, "Carisma Spa"), { count: 2, total: 50 });
  // No site brand: every live card counts (as walletTotal does).
  assert.deepEqual(walletGiftCardsHere(m), { count: 3, total: 80 });
  // Cents survive the sum.
  assert.deepEqual(walletGiftCardsHere(buildWalletModel({ giftCards: [card("X", 0.1), card("Y", 0.2)] })), { count: 2, total: 0.3 });
});

test("sessions left are summed across EVERY live package (D6), never the first one only", () => {
  const m = buildWalletModel({
    packages: [
      { id: "p1", status: "ACTIVE", items: [{ serviceName: "Lipo", remaining: 9, total: 12 }] },
      { id: "p2", status: "ACTIVE", sessionsRemaining: 4, sessionsTotal: 4 },
      { id: "p3", sessionsRemaining: 2, sessionsTotal: 6 },
    ],
  });
  assert.equal(walletSessionsLeft(m), 15);
  // NEGATIVE CONTROL: expired and cancelled packages add nothing (their sessions cannot be booked).
  const dead = buildWalletModel({
    packages: [
      { id: "p1", status: "ACTIVE", sessionsRemaining: 3, sessionsTotal: 6 },
      { id: "p2", status: "EXPIRED", sessionsRemaining: 5, sessionsTotal: 6 },
      { id: "p3", status: "CANCELLED", sessionsRemaining: 7, sessionsTotal: 8 },
    ],
  });
  assert.equal(walletSessionsLeft(dead), 3);
  // A negative count from a bad row never subtracts; no packages is 0.
  assert.equal(walletSessionsLeft(buildWalletModel({ packages: [{ sessionsRemaining: -4, sessionsTotal: 4 }, { sessionsRemaining: 2 }] })), 2);
  assert.equal(walletSessionsLeft(buildWalletModel({})), 0);
  // The tile shows the sum.
  assert.match(text(walletHTML(m)), /Sessions left 15/);
});

test("a gift card's remaining bar is its balance as a share of what it was worth", () => {
  const one = (g) => buildWalletModel({ giftCards: [g] }).giftCards[0];
  assert.equal(giftRemainingShare(one({ balance: 50, originalValue: 100 })), 50);
  assert.equal(giftRemainingShare(one({ balance: 150, originalValue: 150 })), 100);
  assert.equal(giftRemainingShare(one({ balance: 1, originalValue: 3 })), 33.3);
  // Clamped: a balance above the original (a top-up) is a full bar; a negative balance an empty one.
  assert.equal(giftRemainingShare(one({ balance: 120, originalValue: 100 })), 100);
  assert.equal(giftRemainingShare(one({ balance: -5, originalValue: 100 })), 0);
  // NEGATIVE CONTROL: no original value, no bar (a bar would invent a figure).
  assert.equal(giftRemainingShare(one({ balance: 40 })), null);
  const html = walletHTML(buildWalletModel({ giftCards: [{ code: "A", balance: 50, originalValue: 100 }, { code: "B", balance: 40 }] }));
  assert.equal((html.match(/class="cw-mini"/g) || []).length, 1);
  assert.match(html, /cw-mini__fill" style="width:50%"/);
});

test("the tiles leave out what she does not have, and the balance tile names the site's brand", () => {
  assert.equal(brandShort("Carisma Aesthetics"), "Aesthetics");
  assert.equal(brandShort("Carisma Spa"), "Spa");
  assert.equal(brandShort(""), "");
  const credit = walletHTML(buildWalletModel({ credit: 85 }), { siteBrand: "Carisma Spa" });
  assert.match(text(credit), /Spa balance €85\.00/);
  assert.doesNotMatch(credit, /cw-stat__label">\d+ gift card/);
  assert.equal((credit.match(/class="cw-stat"/g) || []).length, 1);
  assert.doesNotMatch(credit, /Sessions left/);
  // Without a site brand the kit's own word.
  assert.match(text(walletHTML(buildWalletModel({ credit: 85 }))), /Credit €85\.00/);
  // One card: singular.
  assert.match(text(walletHTML(buildWalletModel({ giftCards: [{ balance: 20 }] }))), /1 gift card €20\.00/);
});

test("the payments date tile reads the Malta clock; an unreadable date draws the dot tile", () => {
  // 23:30 UTC on Sun 1 Nov is 00:30 on Mon 2 Nov in Malta.
  assert.deepEqual(dateTileParts("2026-11-01T23:30:00.000Z"), { wk: "Mon", day: "2", mon: "Nov" });
  assert.equal(dateTileParts(""), null);
  assert.equal(dateTileParts("not a date"), null);
  const html = statementHTML(buildStatementModel({ data: { totalDue: 5, due: [{ description: "X", amountDue: 5 }], history: [] } }));
  assert.match(html, /class="cw-date" aria-hidden="true"><span class="cw-date__day">·<\/span>/);
});

test("every rebuilt page carries its own hero (one h1), and the empty forms keep the kit's words and doors", () => {
  const pages = {
    wallet: walletHTML(buildWalletModel({})),
    payments: statementHTML(buildStatementModel({ data: { totalDue: 0, due: [], history: [] } })),
    membership: membershipHTML(buildMembershipModel({ data: [] })),
    documents: documentsHTML([]),
  };
  for (const [view, html] of Object.entries(pages)) {
    assert.equal((html.match(/<h1 /g) || []).length, 1, view);
    assert.match(html, /data-cw-hero/, view);
  }
  assert.match(text(pages.wallet), /Your wallet .*No credit or gift cards yet/);
  assert.match(pages.wallet, /href="\/gifts">Buy a gift card <span aria-hidden="true">→<\/span>/);
  assert.match(text(pages.payments), /You're all settled\. Nothing to pay\. Receipts collect here after your visits\./);
  assert.match(pages.membership, /href="\/membership">See membership</);
  assert.match(text(pages.documents), /No documents yet/);
});

test("the membership card names the brand, its state, the plan, the member and the price; the hero says plan · state", () => {
  const html = membershipHTML(
    buildMembershipModel({ data: [{ id: "m1", status: "PAUSED", price: 49, membership: { name: "Gold Membership" } }] }),
    { memberName: "Mert", siteBrand: "Carisma Spa" },
  );
  assert.match(html, /cw-mcard__brand">Carisma Spa</);
  assert.match(html, /cw-mcard__chip--neutral">Paused</);
  assert.match(text(html), /Gold Membership · paused/);
  assert.match(text(html), /€49\.00 a month/);
  // The pause / resume buttons stay off (the server refuses members): only the sentence and the phone.
  assert.doesNotMatch(html, /data-cw-action="membership-/);
});
