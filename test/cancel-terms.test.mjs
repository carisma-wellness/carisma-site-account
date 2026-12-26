/**
 * Appointment cancellation words in the account (Mert, 26 Dec 2026): within 24 hours, half of what they PAID comes
 * back. Moving is not cancelling: the server keeps nothing for the move itself, and a booking moved inside 24 hours
 * counts as "within 24 hours" on a later cancel. The page must say that and no more, and must never agree to a kept
 * amount the member has not read.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as H from "./fixtures/account-render.mjs";
import * as ui from "../dist/ui/index.js";
import { LATE_CANCEL_SENTENCE, LATE_WINDOW_SENTENCE, LATE_MOVE_NOTE } from "../dist/ui/portalActions.js";

const lab = await import("../lab/fixtures.js");
const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const tick = () => new Promise((r) => setTimeout(r, 5));
const until = async (f, what) => {
  for (let i = 0; i < 400; i++) {
    const v = f();
    if (v) return v;
    await tick();
  }
  throw new Error(`never saw ${what}`);
};

test("the late sentences say half of what was PAID, and no deposit, fee or charge", () => {
  assert.equal(LATE_CANCEL_SENTENCE, "Cancel within 24 hours of your appointment and we refund half of what you paid.");
  assert.ok(LATE_WINDOW_SENTENCE.startsWith(LATE_CANCEL_SENTENCE));
  for (const s of [LATE_WINDOW_SENTENCE, LATE_MOVE_NOTE]) assert.doesNotMatch(s, /deposit|fee|charge|inside 24/i);
});

test("the cancel sheet: the rule, then the server's two figures", () => {
  const p = ui.readCancellationPreview({ data: { kind: "LATE_CANCEL", feeAmount: 40, forfeitAmount: 40, refundAmount: 40, chargeAmount: 0, policyText: "P" } });
  const s = ui.cancelSummary(p, false);
  assert.deepEqual(s.lines, [LATE_CANCEL_SENTENCE, "€40.00 comes back. €40.00 is kept."]);
  assert.equal(s.headline, "Kept from what you've paid");
  assert.equal(s.confirmLabel, "Cancel booking");
  assert.equal(s.acceptFee, true);
});

test("paid with wallet credit or a membership balance: half of it is kept, so it never reads 'Free to cancel'", () => {
  const p = ui.readCancellationPreview({
    data: { kind: "LATE_CANCEL", feeAmount: 0, forfeitAmount: 0, refundAmount: 0, chargeAmount: 0, creditKeep: 20, creditRefund: 20, storedValueKeep: 5.05, storedValueRefund: 5.05 },
  });
  const s = ui.cancelSummary(p, false);
  assert.equal(s.amount, "€25.05");
  assert.deepEqual(s.lines, [LATE_CANCEL_SENTENCE, "€25.05 comes back. €25.05 is kept."]);
  assert.equal(s.acceptFee, true, "the server refuses this cancel without it");
  // Control: nothing kept anywhere is still free.
  assert.equal(ui.cancelSummary(ui.readCancellationPreview({ data: { forfeitAmount: 0, refundAmount: 30, creditKeep: 0, creditRefund: 5 } }), false).headline, "Free to cancel");
});

/** Open the move sheet on u1, choose a therapist and a time, press Move once per answer in `answers`. */
async function move({ late = false, answers }) {
  const sent = [];
  const previews = [];
  const notes = [];
  let inSheet = 0;
  const r = await H.render({
    brand: "spa",
    view: "booking:u1",
    world: "full",
    state: "full",
    override: (p, init) => {
      const method = String((init && init.method) || "GET").toUpperCase();
      if (p === "/client/booking/staff") return json(200, { success: true, data: lab.STAFF });
      if (/\/cancellation-preview$/.test(p)) previews.push(p);
      if (late && method === "GET" && p === "/client/booking/appointments/u1") {
        const d = lab.DETAIL.u1;
        return json(200, { success: true, data: { ...d, actions: { ...d.actions, lateWindow: true, cancelIsFree: false } } });
      }
      if (/\/reschedule$/.test(p) && method === "PATCH") {
        sent.push(JSON.parse(init.body));
        return answers[sent.length - 1]();
      }
      return undefined;
    },
    act: async (h) => {
      const see = (sel) => until(() => h.mount.querySelector(sel), sel);
      const before = previews.length;
      h.click(await see('[data-cw-action="reschedule"]'));
      h.click(await see("[data-cw-rs-staff]"));
      h.click(await see("[data-cw-rs-time]"));
      for (let i = 0; i < answers.length; i++) {
        const btn = await see("[data-cw-rs-commit]");
        const note = h.mount.querySelector(".cw-rs-review .cw-rs-note");
        notes.push(note ? H.decode(note.innerHTML) : "");
        inSheet = previews.length - before;
        h.click(btn);
        await until(() => sent.length === i + 1, "the PATCH");
        for (let k = 0; k < 10; k++) await tick();
      }
    },
  });
  assert.deepEqual(r.errors ?? [], []);
  return { sent, notes, inSheet };
}
const ok = () => json(200, { success: true, data: { id: "u1", rescheduled: true } });

test("moving outside 24 hours: no note, no consent sent", async () => {
  const r = await move({ answers: [ok] });
  assert.deepEqual(r.notes, [""]);
  assert.equal("acceptLateFee" in r.sent[0], false);
});

test("moving inside 24 hours: what a move really does, no cancel figures, and no consent sent", async () => {
  const r = await move({ late: true, answers: [ok] });
  assert.deepEqual(r.notes, [LATE_MOVE_NOTE]);
  assert.equal("acceptLateFee" in r.sent[0], false, "never agree to a kept amount the member has not read");
  assert.equal(r.inSheet, 0, "the move sheet never reads the CANCEL preview: those figures are not a move's");
});

test("the server says this move keeps money: its own words, the same time still chosen, and only the second press agrees", async () => {
  const said = "Moving this visit keeps half the deposit already paid. Confirm to continue.";
  const refuse = () => json(409, { success: false, code: "FEE_CONSENT_REQUIRED", message: said });
  const r = await move({ late: true, answers: [refuse, ok] });
  assert.deepEqual(r.notes, [LATE_MOVE_NOTE, said]);
  assert.equal("acceptLateFee" in r.sent[0], false);
  assert.equal(r.sent[1].acceptLateFee, true);
  assert.equal(r.sent[1].startTime, r.sent[0].startTime);
});
