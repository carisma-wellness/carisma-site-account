/**
 * The cancel sheet and the booking page go by the server's cancellation preview, never by the booking's own
 * `cancelIsFree` flag (26 Dec 2026). The flag is as old as the page and does not know about an earlier late change:
 * a booking moved inside 24 hours to a later date read "Free to cancel until …", was refused, and reopening the sheet
 * said "Free to cancel" again. Same file on every release line of the package.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { El, miniDocument } from "./fixtures/mini-dom.mjs";
import { mountAccountPortal } from "../dist/ui/index.js";
import { CHANGED_LATE_SENTENCE, KEEPS_NOW_ALERT, KEEPS_UNREAD_ALERT, LATE_CANCEL_SENTENCE, LATE_MOVE_NOTE } from "../dist/ui/portalActions.js";

const ID = "appt-1";
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const settle = async () => {
  for (let i = 0; i < 30; i++) await new Promise((r) => setTimeout(r, 2));
};
const text = (h) => h.replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<[^>]*>/g, " ").replace(/&#39;|&#x27;|&apos;/g, "'").replace(/\s+/g, " ").trim();
const FAR = "2099-06-02T14:00:00.000Z";
const preview = (over) => ({ kind: "FREE", feeAmount: 0, forfeitAmount: 0, refundAmount: 80, chargeAmount: 0, cardLast4: null, policyText: "", creditKeep: 0, creditRefund: 0, storedValueKeep: 0, storedValueRefund: 0, ...over });
const HALF = preview({ kind: "LATE_CANCEL", feeAmount: 40, forfeitAmount: 40, refundAmount: 40 });

/** One booking page. `previews`: the answers of cancellation-preview, in order (the last one repeats). */
async function page({ start = FAR, actions = {}, previews, cancels = [] }) {
  const doc = miniDocument({ cookie: "cw-signed-in=1", host: "www.carismaspa.com", pathname: `/account/bookings/${ID}` });
  const mount = new El("div", { id: "carisma-account-portal" });
  doc.body.appendChild(mount);
  const sent = [];
  const navs = [];
  let n = 0;
  const booking = {
    id: ID,
    status: "BOOKED",
    startTime: start,
    endTime: new Date(Date.parse(start) + 55 * 60_000).toISOString(),
    venue: { brandLocationId: "bl-1", name: "Carisma", locationName: "Carisma, St Julian's", address: "St Julian's" },
    services: [{ serviceId: "svc-1", name: "Hydrafacial", price: 80, durationMins: 55 }],
    totalAmount: 80,
    amountPaid: 80,
    policyText: "The brand's policy.",
    actions: { canCancel: true, canReschedule: true, cancelIsFree: true, freeCancelEndsAt: new Date(Date.parse(start) - 24 * 3_600_000).toISOString(), lateWindow: false, ...actions },
  };
  const fetchImpl = async (url, init = {}) => {
    const p = String(url);
    const method = String(init.method || "GET").toUpperCase();
    if (p.startsWith("/api/auth/session")) return json(200, { signedIn: true, profile: { firstName: "Maria" } });
    if (p.endsWith("/cancellation-preview")) {
      const a = previews[Math.min(n++, previews.length - 1)];
      return a === null ? json(503, {}) : json(200, { success: true, data: a });
    }
    if (p.includes("/client/booking/staff")) return json(200, { success: true, data: { staff: [{ id: "st-1", firstName: "Ana", lastName: "Test" }] } });
    if (p.includes("/client/booking/slots")) {
      const date = new URL(p, "https://x.test").searchParams.get("date");
      return json(200, { success: true, data: { date, timeZone: "Europe/Malta", slots: [{ time: "10:00", available: true }, { time: "15:00", available: true }] } });
    }
    if (p.endsWith(`/client/booking/appointments/${ID}`) && method === "GET") return json(200, { success: true, data: booking });
    if (p.includes(`/client/booking/appointments/${ID}`)) {
      sent.push({ method, url: p, body: init.body ? JSON.parse(init.body) : {} });
      return (cancels[sent.length - 1] ?? (() => json(200, { success: true, data: {} })))();
    }
    return json(404, {});
  };
  mountAccountPortal(doc, { path: `/account/bookings/${ID}`, view: "bookings", fetchImpl, navigate: (u) => navs.push(u) });
  await settle();
  const click = async (sel) => {
    const el = mount.querySelector(sel);
    assert.ok(el, `precondition: ${sel} is on the page`);
    const ev = { target: el, button: 0, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {} };
    for (let e = el; e; e = e.parent) e.dispatch?.("click", ev);
    await settle();
  };
  return { mount, sent, navs, click, reads: () => n, sheet: () => text(mount.querySelector("dialog.cw-dialog").innerHTML), page: () => text(mount.innerHTML) };
}
const fee = (over = {}) => () => json(409, { success: false, code: "FEE_CONSENT_REQUIRED", message: "Cancelling within 24 hours refunds only part of what was paid. Confirm to continue.", ...over });

test("moved late to a date weeks away: page and sheet say what is kept and why, never 'Free to cancel', and one press cancels", async () => {
  const h = await page({ previews: [HALF] });
  assert.match(h.page(), /Cancelling now keeps €40\.00 of what you've paid\./);
  assert.doesNotMatch(h.page(), /Free to cancel/);
  await h.click('[data-cw-action="cancel"]');
  assert.ok(h.sheet().includes(CHANGED_LATE_SENTENCE), h.sheet());
  assert.ok(h.sheet().includes("€40.00 comes back. €40.00 is kept."));
  assert.doesNotMatch(h.sheet(), /Free to cancel|nothing to pay/i);
  assert.ok(!h.sheet().includes(LATE_CANCEL_SENTENCE), "the visit is not within 24 hours");
  await h.click("[data-cw-cx-commit]");
  assert.equal(h.sent.length, 1);
  assert.equal(h.sent[0].body.acceptFee, true);
  assert.equal(h.navs.length, 1);
});

test("CONTROL: a really free cancel still says so, with its deadline, and agrees to nothing", async () => {
  const h = await page({ previews: [preview()] });
  assert.match(h.page(), /Free to cancel until /);
  await h.click('[data-cw-action="cancel"]');
  assert.match(h.sheet(), /Free to cancel There's nothing to pay\./);
  await h.click("[data-cw-cx-commit]");
  assert.notEqual(h.sent[0].body.acceptFee, true);
});

test("a page left open past the 24-hour mark: the sheet reads the figures as of now", async () => {
  const h = await page({ start: new Date(Date.now() + 23 * 3_600_000).toISOString(), previews: [preview(), HALF] });
  await h.click('[data-cw-action="cancel"]');
  assert.ok(h.sheet().includes(LATE_CANCEL_SENTENCE));
  assert.ok(h.sheet().includes("€40.00 comes back. €40.00 is kept."));
  assert.doesNotMatch(h.sheet(), /Free to cancel/);
});

test("the sheet itself left open past the mark: the refusal brings the figures, and only the second press agrees", async () => {
  const h = await page({ start: new Date(Date.now() + 23 * 3_600_000).toISOString(), previews: [preview(), preview(), HALF], cancels: [fee()] });
  await h.click('[data-cw-action="cancel"]');
  assert.match(h.sheet(), /Free to cancel/, "precondition: it was free when the sheet opened");
  await h.click("[data-cw-cx-commit]");
  assert.ok(h.sheet().includes(KEEPS_NOW_ALERT), h.sheet());
  assert.ok(h.sheet().includes("€40.00 comes back. €40.00 is kept."));
  assert.doesNotMatch(h.sheet(), /Free to cancel|Close this and open it again/);
  assert.equal(h.navs.length, 0, "nothing is cancelled yet");
  await h.click("[data-cw-cx-commit]");
  assert.deepEqual(h.sent.map((s) => s.body.acceptFee === true), [false, true]);
  assert.equal(h.navs.length, 1);
});

test("refused and the figures cannot be read: it says nothing was cancelled, and the next press still agrees to nothing", async () => {
  const h = await page({ previews: [preview(), preview(), null], cancels: [fee(), fee()] });
  await h.click('[data-cw-action="cancel"]');
  await h.click("[data-cw-cx-commit]");
  assert.ok(h.sheet().includes(KEEPS_UNREAD_ALERT), h.sheet());
  await h.click("[data-cw-cx-commit]");
  assert.deepEqual(h.sent.map((s) => s.body.acceptFee === true), [false, false]);
});

test("another refusal is said in the server's words, never as money kept or a taken time", async () => {
  const said = "A payment on this booking is still going through, so it can't be cancelled online right now. Please contact the venue.";
  const h = await page({ previews: [preview()], cancels: [() => json(409, { success: false, code: "PAYMENT_IN_FLIGHT", message: said }), () => json(409, {})] });
  await h.click('[data-cw-action="cancel"]');
  await h.click("[data-cw-cx-commit]");
  assert.ok(h.sheet().includes(said), h.sheet());
  assert.doesNotMatch(h.sheet(), /keeps part of what you paid/);
  await h.click("[data-cw-cx-commit]");
  assert.doesNotMatch(h.sheet(), /time has just been taken|keeps part/);
});

test("paid with wallet credit or a membership balance: half is kept, and the sheet says so", async () => {
  const h = await page({
    start: new Date(Date.now() + 5 * 3_600_000).toISOString(),
    actions: { cancelIsFree: false, lateWindow: true },
    previews: [preview({ kind: "LATE_CANCEL", refundAmount: 0, creditKeep: 30, creditRefund: 30, storedValueKeep: 10, storedValueRefund: 10 })],
  });
  assert.match(h.page(), /Cancelling now keeps €40\.00 of what you've paid\./);
  await h.click('[data-cw-action="cancel"]');
  assert.ok(h.sheet().includes("€40.00 comes back. €40.00 is kept."));
  assert.doesNotMatch(h.sheet(), /Free to cancel/);
  await h.click("[data-cw-cx-commit]");
  assert.equal(h.sent[0].body.acceptFee, true);
});

test("the figures cannot be read at all: no 'Free to cancel' claim, no fee or charge words", async () => {
  const h = await page({ previews: [null] });
  assert.doesNotMatch(h.page(), /Free to cancel/);
  await h.click('[data-cw-action="cancel"]');
  assert.match(h.sheet(), /We couldn't check how much you'd get back just now\./);
  assert.doesNotMatch(h.sheet(), /Free to cancel|\bfee\b|charged/i);
});

test("the move note warns without promising a rule, and shows only inside 24 hours", async () => {
  assert.doesNotMatch(LATE_MOVE_NOTE, /whatever the new time|\bfee\b|charge/i);
  for (const late of [true, false]) {
    const h = await page({
      start: late ? new Date(Date.now() + 23 * 3_600_000).toISOString() : FAR,
      actions: late ? { cancelIsFree: false, lateWindow: true } : {},
      previews: [late ? HALF : preview()],
    });
    await h.click('[data-cw-action="reschedule"]');
    if (h.mount.querySelector("[data-cw-rs-staff]")) await h.click("[data-cw-rs-staff]");
    const days = h.mount.querySelectorAll("[data-cw-rs-day]");
    if (!h.mount.querySelector("[data-cw-rs-time]") && days.length > 1) await h.click(`[data-cw-rs-day="${days[2].getAttribute("data-cw-rs-day")}"]`);
    await h.click("[data-cw-rs-time]");
    assert.ok(h.mount.querySelector("[data-cw-rs-commit]"), "precondition: the review bar is open");
    assert.equal(h.sheet().includes(LATE_MOVE_NOTE), late);
  }
});
