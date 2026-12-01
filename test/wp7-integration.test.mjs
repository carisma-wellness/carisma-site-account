/**
 * account-elevation WP7 (1 Dec 2026): the integration list, proven through the real mount (test/fixtures/account-render.mjs).
 * - Overview's Refer a friend row reads the mount's own figures (referLadder / referFriendOffer).
 * - Overview makes no Circle reads for slots it no longer draws (/loyalty/rewards, /loyalty/activity).
 * - The hero's level pill and the Wallet's credit card carry the brand's jewel poster (not the flat mark).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as H from "./fixtures/account-render.mjs";

test("WP7: Overview's Refer a friend row says the mount's offer (Spa, Aesthetics); without figures it stays 'Refer a friend'", async () => {
  for (const brand of ["spa", "aesthetics"]) {
    const { mount } = await H.render({ brand, view: "home" });
    const html = H.decode(mount.innerHTML);
    const offer = H.STATUS[brand]?.earning?.referral;
    assert.ok(offer && Array.isArray(offer.ladder) && offer.ladder.length, `precondition: ${brand}'s status carries a ladder`);
    assert.match(html, /Give €\d+\. Get up to €\d+\./, `${brand}: the Overview's refer row reads its real headline`);
  }
  // Negative control: Slimming's Overview mount passes no ladder (referLadder: null), so the row keeps the fallback words.
  const slim = H.decode((await H.render({ brand: "slimming", view: "home" })).mount.innerHTML);
  assert.doesNotMatch(slim, /Give €\d+\. Get up to €\d+\./);
});

test("WP7: Overview reads no Circle rewards or activity (those blocks live on Credit & rewards); Credit & rewards still does", async () => {
  for (const brand of Object.keys(H.BRANDS)) {
    const home = await H.render({ brand, view: "home" });
    assert.ok(home.reads.some((r) => r.includes("/client/loyalty/me")), `precondition: ${brand} Overview reads the member`);
    assert.ok(!home.reads.some((r) => /\/loyalty\/rewards|\/loyalty\/activity/.test(r)), `${brand}: ${home.reads.join(", ")}`);
    assert.doesNotMatch(home.mount.innerHTML, /data-cw-circle-slot="ov-(earn|rewards|activity)"/);
  }
  const rewards = await H.render({ brand: "spa", view: "rewards" });
  assert.ok(rewards.reads.some((r) => /\/loyalty\/rewards/.test(r)), "negative control: Credit & rewards still reads the rewards");
});

test("WP7: the hero's level pill and the Wallet's credit card carry the jewel poster", async () => {
  for (const brand of ["spa", "aesthetics"]) {
    const home = (await H.render({ brand, view: "home" })).mount;
    const pills = home.querySelector('[data-cw-circle="member-line"]');
    assert.ok(pills, `precondition: ${brand} draws her level pills`);
    assert.match(pills.innerHTML, /\/circle\/jewel\/v1\/[a-z]+-icon\.webp/, `${brand}: the pill's still jewel uses the icon poster`);
    const wallet = (await H.render({ brand, view: "wallet" })).mount;
    const slot = wallet.querySelector('[data-cw-circle-slot="wallet"]');
    assert.ok(slot && !slot.attrs.hidden && slot.innerHTML, `precondition: ${brand} fills the wallet's Circle slot`);
    assert.match(slot.innerHTML, /\/circle\/jewel\/v1\/[a-z]+-small\.webp/, `${brand}: the wallet card's jewel slot carries the small poster`);
    assert.match(slot.innerHTML, /data-cw-jewel/, `${brand}: the wallet card keeps its jewel slot for the live jewel`);
  }
});

test("WP7: the package root exports the account's new Circle builders and the Money / Overview helpers", () => {
  const names = ["circleRewardsHeroHTML", "circleJourneyHTML", "circleAccountTrackHTML", "journeyFillPct", "rewardProgressPct", "rewardNameText", "rewardMinutesText", "circleRewardCardsHTML", "walletFigures", "walletSummary", "referHeadline", "walletSessionsLeft", "walletGiftCardsHere", "giftRemainingShare", "dateTileParts"];
  for (const n of names) assert.equal(typeof H.kit[n], "function", n);
});

test("WP7: Bookings with failed reads keeps both section heads (Upcoming and Past), each over its own Try again", async () => {
  const { mount } = await H.render({ brand: "spa", view: "bookings", state: "error" });
  const html = mount.innerHTML;
  assert.match(html, /id="cw-upcoming-title">Upcoming</);
  assert.match(html, /id="cw-past-title">Past</);
  assert.equal((html.match(/data-cw-retry/g) || []).length >= 2, true, "precondition: both blocks offer Try again");
});

test("WP7: the reschedule picker's therapist names sit in their own row box (no :has() needed), hooks unchanged", async () => {
  const D = await import("./fixtures/account-dialog-states.mjs");
  const r = await D.renderDialogCell({ brand: "spa", view: "booking:u1", world: "full", state: "dialog-reschedule-staff" });
  const box = r.mount.querySelector(".cw-rs-staff");
  assert.ok(box, "the names' row box");
  assert.match(box.innerHTML, /data-cw-rs-staff="st-maria"[\s\S]*data-cw-rs-staff="st-anna"/);
  const { PORTAL_DIALOGS_CSS } = await import(new URL("../dist/ui/styles/dialogs.js", import.meta.url).href);
  assert.ok(PORTAL_DIALOGS_CSS.includes(".cw-rs-staff"), "precondition: the sheet styles the row box");
  assert.doesNotMatch(PORTAL_DIALOGS_CSS, /:has\(> \[data-cw-rs-staff\]\)/);
});
