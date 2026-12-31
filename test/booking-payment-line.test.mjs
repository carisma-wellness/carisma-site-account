/**
 * The booking page's Payment line (bug hunt BH-129).
 *
 * The page worked the money out by itself from `amountToPay`, which on a deposit booking is only the deposit. So a
 * deposit of €19.80 on a €99.00 massage read "€99.00, Paid in full", and so did a visit that was cancelled and
 * refunded, or cancelled without ever being paid. The server sends the right answer in the same reply (`payment`, the
 * block the Customer App shows). These answers were recorded from a real server on 31 December 2026.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { buildBookingDetailModel, bookingDetailHTML, bookingPrimary } from "../dist/ui/index.js";

const NOW = new Date("2027-01-04T10:00:00.000Z");
const ACTIONS = { canConfirm: false, canReschedule: true, canCancel: true, cancelIsFree: true, canPayBalance: false, balanceDue: 0, canRebook: false };
const PAST = { ...ACTIONS, canReschedule: false, canCancel: false, canRebook: true };

const pay = (over = {}) => ({
  status: "PAID", type: "FULL", isSettled: true, isClosed: false, amountPaid: 99, amountDue: 0, totalAmount: 99,
  depositAmount: null, paidAt: "2026-12-31T02:49:09.115Z", method: "SELF_CHECKOUT", methods: [], refund: null, ...over,
});
const visit = (over = {}) => ({
  id: "v1", status: "BOOKED", startTime: "2027-04-05T08:00:00.000Z", endTime: "2027-04-05T09:00:00.000Z",
  totalAmount: 99, amountToPay: 99, amountPaid: 99, venue: { name: "Carisma Spa", locationName: "Hugo's Hotel" },
  services: [{ serviceId: "s1", name: "Hot Stone Massage", durationMins: 60, price: 99 }], actions: ACTIONS, payment: pay(), ...over,
});
const read = (over) => buildBookingDetailModel({ success: true, data: visit(over) }, "v1");
/** The Payment line as a person reads it. */
function line(over) {
  const html = bookingDetailHTML(read(over), { now: NOW });
  const at = html.indexOf('id="cw-bk-money-title"');
  if (at < 0) return "";
  return html.slice(html.indexOf(">", at) + 1, html.indexOf("</div><div><dt", at) > 0 ? html.indexOf("</div><div><dt", at) : html.indexOf("</dl>", at))
    .replace(/<[^>]+>/g, " ").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
}

const DEPOSIT = { amountToPay: 19.8, amountPaid: 19.8, payment: pay({ status: "DEPOSIT_PAID", type: "DEPOSIT", isSettled: false, amountPaid: 19.8, amountDue: 79.2, depositAmount: 19.8 }) };

test("a deposit is not a paid visit: it says what was paid and what is still to pay", () => {
  const said = line(DEPOSIT);
  assert.doesNotMatch(said, /Paid in full/);
  assert.match(said, /€79\.20/);
  assert.match(said, /To pay/);
  assert.match(said, /Treatment €99\.00/);
  assert.match(said, /Paid − €19\.80/);
});

test("what is still to pay never puts up a Pay button the server did not offer", () => {
  assert.equal(bookingPrimary(read(DEPOSIT)), "reschedule");
  assert.doesNotMatch(bookingDetailHTML(read(DEPOSIT), { now: NOW }), /data-cw-action="pay"/);
});

test("a cancelled and refunded visit says Refunded with the amount, never Paid in full", () => {
  const said = line({ status: "CANCELLED", actions: PAST, payment: pay({ status: "REFUNDED", isClosed: true, refund: { amount: 99, at: null, channel: "STRIPE" } }) });
  assert.doesNotMatch(said, /Paid in full/);
  assert.match(said, /€99\.00/);
  assert.match(said, /Refunded/);
});

test("half given back: the amount given back and the amount paid", () => {
  const said = line({ status: "CANCELLED", actions: PAST, payment: pay({ status: "PART_REFUNDED", isClosed: true, refund: { amount: 49.5, at: null, channel: "STRIPE" } }) });
  assert.doesNotMatch(said, /Paid in full/);
  assert.match(said, /€49\.50/);
  assert.match(said, /Partly refunded/);
  assert.match(said, /Paid €99\.00/);
});

test("cancelled and never paid: no payment line at all", () => {
  assert.equal(line({ status: "CANCELLED", amountPaid: 0, amountToPay: 0, actions: PAST, payment: pay({ status: "NO_PAYMENT_DUE", isClosed: true, amountPaid: 0, paidAt: null }) }), "");
});

test("cancelled or missed, the money kept: what was paid, not the full price", () => {
  for (const status of ["CANCELLED", "NO_SHOW"]) {
    const said = line({ status, amountToPay: 19.8, amountPaid: 19.8, actions: PAST, payment: pay({ status: "PAID_ON_CANCELLED", type: "DEPOSIT", isClosed: true, isSettled: false, amountPaid: 19.8, depositAmount: 19.8 }) });
    assert.doesNotMatch(said, /Paid in full|€99\.00/);
    assert.match(said, /€19\.80/);
    assert.match(said, /Paid/);
  }
});

test("covered by a membership credit: nothing to pay", () => {
  const said = line({ amountToPay: 0, amountPaid: 0, payment: pay({ status: "NO_PAYMENT_DUE", amountPaid: 0, method: "MEMBERSHIP_CREDIT" }) });
  assert.match(said, /Nothing to pay for this visit\./);
  assert.doesNotMatch(said, /€/);
});

// One treatment paid with a membership credit, a second one added by the desk afterwards: the server's payment block
// counts the credit as paying for both, while the ticket still asks for money. Two coming visits stood like this.
const ONE_OF_TWO_COVERED = {
  status: "CONFIRMED", totalAmount: 218, amountToPay: 218, amountPaid: 0,
  services: [1, 2].map((n) => ({ serviceId: "s1", name: `Treatment ${n}`, durationMins: 55, price: 109 })),
  payment: pay({ status: "NO_PAYMENT_DUE", amountPaid: 0, totalAmount: 218, method: "MEMBERSHIP_CREDIT", methods: [{ method: "MEMBERSHIP_CREDIT", amount: 218, roomNumber: null, at: "2026-12-31T06:10:08.268Z" }] }),
};

test("one credit, a second treatment added later: never Nothing to pay, never Paid in full, no invented figure", () => {
  assert.equal(line(ONE_OF_TWO_COVERED), "");
  assert.doesNotMatch(bookingDetailHTML(read(ONE_OF_TWO_COVERED), { now: NOW }), /Nothing to pay|Paid in full/);
  assert.equal(line({ ...ONE_OF_TWO_COVERED, status: "COMPLETED", actions: PAST }), "");
});

test("CONTROL: the balance the server reports on that visit is still named, with its Pay button", () => {
  const over = { ...ONE_OF_TWO_COVERED, status: "COMPLETED", actions: { ...PAST, canPayBalance: true, balanceDue: 109 } };
  assert.match(line(over), /€109\.00/);
  assert.equal(bookingPrimary(read(over)), "pay");
});

// A member's own "book a session" on a package she owns: the server asks for nothing (amountToPay 0) but its payment
// block does not know the package and answers the full price as unpaid.
const FROM_PACKAGE = {
  status: "CONFIRMED", totalAmount: 89, amountToPay: 0, amountPaid: 0,
  payment: { status: "UNPAID", type: "FULL", isSettled: false, isClosed: false, amountPaid: 0, amountDue: 89, totalAmount: 89, depositAmount: null, paidAt: null, method: null, methods: [], refund: null },
};

test("a session booked from her own package: nothing to pay, before and after the visit", () => {
  for (const over of [FROM_PACKAGE, { ...FROM_PACKAGE, status: "COMPLETED", actions: PAST }]) {
    const said = line(over);
    assert.match(said, /Nothing to pay for this visit\./);
    assert.doesNotMatch(said, /€|To pay/);
    assert.equal(read(over).due, 0);
  }
});

test("CONTROL: only an explicit zero means covered: an unpaid visit still says To pay", () => {
  assert.match(line({ ...FROM_PACKAGE, amountToPay: 89 }), /€89\.00 To pay/);
  assert.match(line({ ...FROM_PACKAGE, amountToPay: undefined }), /€89\.00 To pay/);
  assert.match(line({ ...FROM_PACKAGE, amountToPay: null }), /€89\.00 To pay/);
});

test("CONTROL: extras rung up on a package visit are still owed", () => {
  const over = { ...FROM_PACKAGE, status: "COMPLETED", actions: { ...PAST, canPayBalance: true, balanceDue: 12 }, payment: { ...FROM_PACKAGE.payment, amountDue: 12 } };
  assert.match(line(over), /€12\.00/);
  assert.equal(bookingPrimary(read(over)), "pay");
});

test("cancelled or missed after a membership credit paid it: no line, never €0.00 Paid", () => {
  for (const status of ["CANCELLED", "NO_SHOW"]) {
    assert.equal(line({ status, amountToPay: 0, amountPaid: 0, actions: PAST, payment: pay({ status: "PAID_ON_CANCELLED", isClosed: true, isSettled: false, amountPaid: 0, method: "MEMBERSHIP_CREDIT" }) }), "");
  }
});

test("missed, never paid, no fee raised: the page stays silent, because a fee can still come", () => {
  const over = { status: "NO_SHOW", amountToPay: 99, amountPaid: 0, actions: PAST, payment: pay({ status: "NO_PAYMENT_DUE", isClosed: true, amountPaid: 0, paidAt: null, method: null }) };
  assert.equal(line(over), "");
  assert.doesNotMatch(bookingDetailHTML(read(over), { now: NOW }), /Fee owed|Missed-visit fee/);
});

test("CONTROL: a missed-visit fee the server did raise is still named", () => {
  const said = line({ status: "NO_SHOW", amountToPay: 99, amountPaid: 0, actions: { ...PAST, canPayBalance: true, balanceDue: 49.5 }, payment: pay({ status: "NO_PAYMENT_DUE", isClosed: true, amountPaid: 0, paidAt: null, method: null }) });
  assert.match(said, /€49\.50 Missed-visit fee/);
});

test("part covered by a package: the three figures add up", () => {
  const said = line({ amountPaid: 19, amountToPay: 19, payment: pay({ status: "PART_PAID", isSettled: false, amountPaid: 69, amountDue: 30 }) });
  assert.match(said, /€30\.00/);
  assert.match(said, /Treatment €99\.00/);
  assert.match(said, /Paid − €69\.00/);
});

test("CONTROL: really paid still reads Paid in full, before and after the visit", () => {
  assert.match(line(), /€99\.00 Paid in full/);
  assert.match(line({ status: "COMPLETED", actions: PAST }), /€99\.00 Paid in full/);
});

test("CONTROL: the server's open balance still wins, and still offers Pay", () => {
  const over = { status: "COMPLETED", amountPaid: 50, actions: { ...PAST, canPayBalance: true, balanceDue: 61 }, payment: pay({ status: "PART_PAID", isSettled: false, amountPaid: 50, amountDue: 61 }) };
  assert.match(line(over), /€61\.00/);
  assert.equal(bookingPrimary(read(over)), "pay");
});

test("CONTROL: an unpaid hold still names what its checkout asked for", () => {
  const said = line({ status: "PENDING", amountToPay: 19.8, amountPaid: 0, payment: pay({ status: "UNPAID", type: "DEPOSIT", isSettled: false, amountPaid: 0, amountDue: 99, paidAt: null }) });
  assert.match(said, /€19\.80 To pay/);
});

test("CONTROL: an older server without the payment block draws exactly what it drew before", () => {
  assert.match(line({ payment: undefined }), /€99\.00 Paid in full/);
  assert.match(line({ payment: undefined, amountPaid: 40 }), /€59\.00/);
  assert.match(line({ payment: undefined, status: "NO_SHOW", amountPaid: 0, actions: PAST }), /€99\.00 Missed-visit fee/);
});
