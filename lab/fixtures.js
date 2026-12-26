/**
 * Realistic member data for the design lab, shaped exactly like the live
 * CarismaSoft DTOs (booking.service formatAppointmentCard / formatAppointmentDetail,
 * client-account statement/documents, gift cards, packages, membership).
 *
 * Every time is relative to NOW so the 24-hour window lands where the scenario
 * says it does: a booking "3 days out" is reschedulable, one "tomorrow 09:00"
 * may or may not be, one "in 5 hours" never is.
 */
import { loyaltyMe, loyaltySummary, loyaltyRewards, loyaltyActivity, loyaltyPerks, loyaltyPreferences, referralsMe, loyaltyLeavePreview, loyaltyLeft, pointsBookingsFor } from "./circle-fixtures.js";

/** The recorded staging Circle answers (read-only, test/fixtures), the base every Circle world is built on. */
const STAGING = await fetch("/test/fixtures/circle-staging-2026-11-19.json").then((r) => (r.ok ? r.json() : null), () => null);

const H = 3600_000;
const now = Date.now();
/** Round to the next half hour, so the lab never shows a 00:35 appointment. */
const half = (ms) => Math.ceil(ms / (30 * 60_000)) * 30 * 60_000;
const at = (hours) => new Date(half(now + hours * H)).toISOString();
/** N days from today at HH:MM Malta (CEST, +02:00 — the lab is a September world). */
const maltaDay = (days, hhmm) => {
  const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Malta", year: "numeric", month: "2-digit", day: "2-digit" })
    .format(new Date(now + days * 24 * H));
  return new Date(`${d}T${hhmm}:00+02:00`).toISOString();
};
const plus = (iso, mins) => new Date(Date.parse(iso) + mins * 60_000).toISOString();

const ACTIONS = {
  open: (over = {}) => ({ canConfirm: true, canReschedule: true, rescheduleClosesAt: null, canCancel: true, cancelIsFree: true, freeCancelEndsAt: null, canPayBalance: false, balanceDue: 0, canRebook: false, reason: null, ...over }),
};

function card(o) {
  const start = o.start;
  return {
    id: o.id,
    status: o.status || "BOOKED",
    startTime: start,
    endTime: plus(start, o.mins || 60),
    totalAmount: o.total ?? 0,
    amountPaid: o.paid ?? 0,
    brandId: o.brandId || "b",
    brandName: o.brand,
    locationName: o.venue,
    primaryServiceName: o.service,
    staffName: o.staff || null,
    serviceCount: 1,
    venuePhone: "+35627802062",
    balance: o.balanceDue ? { amount: o.balanceDue, since: at(-48) } : null,
    actions: o.actions,
    // BE-g: every visit in the lab earns (the clinics' strict listing draws the Overview's Circle block only then).
    circleEligible: true,
  };
}

export const UPCOMING = [
  card({ id: "u1", start: maltaDay(3, "10:00"), mins: 60, brand: "Carisma Spa", venue: "Hugo's Hotel", service: "Couples Full Body Massage", staff: "Maria Borg", total: 160, paid: 160,
    actions: ACTIONS.open({ rescheduleClosesAt: at(48), freeCancelEndsAt: at(48) }) }),
  card({ id: "u2", start: at(28), mins: 45, brand: "Carisma Slimming", venue: "Grand Hotel Excelsior", service: "Lipocavitation", staff: "Katya", total: 120, paid: 80, balanceDue: 40,
    actions: ACTIONS.open({ rescheduleClosesAt: at(4), freeCancelEndsAt: at(4), canPayBalance: true, balanceDue: 40 }) }),
  card({ id: "u3", start: at(5), mins: 20, brand: "Pulse", venue: "Grand Hotel Excelsior", service: "Club Tour", staff: "David Jangelovski", total: 0, paid: 0,
    actions: ACTIONS.open({ canReschedule: false, cancelIsFree: false, reason: "Online changes close 24 hours before your appointment. To move this one, call Pulse on +35627802062." }) }),
  card({ id: "u4", start: maltaDay(5, "16:30"), mins: 30, brand: "Carisma Aesthetics", venue: "InterContinental Malta", service: "Free Skin Consultation", staff: "Dr Elena", total: 0, paid: 0,
    actions: ACTIONS.open({ rescheduleClosesAt: at(96), freeCancelEndsAt: at(96) }) }),
];

export const PAST = [
  card({ id: "p1", status: "COMPLETED", start: maltaDay(-10, "11:00"), brand: "Carisma Spa", venue: "Hyatt Regency", service: "Hydrafacial", staff: "Anna", total: 95, paid: 95,
    actions: ACTIONS.open({ canConfirm: false, canReschedule: false, canCancel: false, canRebook: true }) }),
  card({ id: "p2", status: "CANCELLED", start: maltaDay(-20, "14:00"), brand: "Carisma Slimming", venue: "Grand Hotel Excelsior", service: "EMSculpt Neo · 30 min", total: 150, paid: 0,
    actions: ACTIONS.open({ canConfirm: false, canReschedule: false, canCancel: false, canRebook: true }) }),
  card({ id: "p3", status: "NO_SHOW", start: maltaDay(-30, "09:30"), brand: "Carisma Spa", venue: "Novotel", service: "Hammam Ritual", total: 70, paid: 0, balanceDue: 35,
    actions: ACTIONS.open({ canConfirm: false, canReschedule: false, canCancel: false, canRebook: true, canPayBalance: true, balanceDue: 35 }) }),
];

function detail(c, extra = {}) {
  return {
    ...c,
    durationMinutes: Math.round((Date.parse(c.endTime) - Date.parse(c.startTime)) / 60000),
    amountToPay: c.totalAmount,
    bookingRef: "CW-" + c.id.toUpperCase(),
    venue: {
      brandLocationId: "bl-" + c.id,
      name: c.brandName,
      locationName: c.locationName,
      address: c.locationName + ", Great Siege Road, Floriana FRN 1810, Malta",
      lat: 35.8936, lng: 14.5064,
    },
    services: [{ serviceId: "svc-" + c.id, name: c.primaryServiceName, optionName: null, price: c.totalAmount, durationMins: 45, staffName: c.staffName }],
    policyText: "Cancel free of charge up to 24 hours before your appointment. Later cancellations are charged 50% and no-shows 100% of the booked services.",
    ...extra,
  };
}

/** World "new" (what the CEO saw live): nothing booked, one past visit with €127.49 still to pay. */
export const PAST_NEW = [
  card({ id: "n1", status: "COMPLETED", start: new Date("2026-08-26T15:00:00+02:00").toISOString(), mins: 60, brand: "Carisma Spa", venue: "Hugo's Hotel", service: "Hawaiian Lomi Lomi", staff: "Maria Borg", total: 127.49, paid: 0, balanceDue: 127.49,
    actions: ACTIONS.open({ canConfirm: false, canReschedule: false, canCancel: false, canRebook: true, canPayBalance: true, balanceDue: 127.49 }) }),
];
export const STATEMENT_NEW = {
  totalDue: 127.49,
  due: [{ kind: "appointment_balance", description: "Hawaiian Lomi Lomi", amountDue: 127.49, amountPaid: 0, total: 127.49, dueAt: null, occurredAt: PAST_NEW[0].startTime, appointmentId: "n1" }],
  history: [],
};

export const DETAIL = Object.fromEntries([...UPCOMING, ...PAST, ...PAST_NEW].map((c) => [c.id, detail(c)]));

export const SESSION = {
  signedIn: true,
  initials: "MG",
  profile: { firstName: "Mert", lastName: "Gulen", emailMasked: "m***@gmail.com", countryCode: "+356", phone: "79123456", initials: "MG" },
  upcoming: UPCOMING,
};

const EMPTY_SESSION = { ...SESSION, upcoming: [] };

export const GIFT_CARDS = [
  { code: "GC-4K7Q-19", balance: 50, originalValue: 100, expiresAt: at(24 * 120), purchaserName: "Sarah" },
  { code: "GC-9P2M-44", balance: 150, originalValue: 150, expiresAt: at(24 * 300), purchaserName: null },
];
// The live GET /client/packages wire (ClientPackageWalletDTO): counts per item,
// venues + brandId for Book now. One part-paid, one paid in full.
export const PACKAGES = [
  {
    id: "4b8c2a1e-1111-4222-8333-444455556666", planName: "12 Lipocavitation", status: "ACTIVE",
    amountPaid: 150.76, amountDue: 449.24, availableSessions: 3, sessionUnitPrice: 49.92, expiresAt: at(24 * 180),
    brandId: "9f0e1d2c-aaaa-4bbb-8ccc-ddddeeeeffff",
    venues: [{ brandLocationId: "0f1e2d3c-4b5a-4968-8776-655443322110", name: "Carisma Slimming St Julian's", serviceIds: ["1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d"] }],
    items: [{ serviceName: "Lipocavitation", remaining: 12, total: 12, serviceId: "1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d", serviceOptionId: null }],
  },
  {
    id: "5c9d3b2f-2222-4333-8444-555566667777", planName: "Coolsculpting - Fat Freezing x3", status: "ACTIVE",
    amountPaid: 900, amountDue: 0, availableSessions: 3, expiresAt: null,
    brandId: "9f0e1d2c-aaaa-4bbb-8ccc-ddddeeeeffff",
    venues: [
      { brandLocationId: "0f1e2d3c-4b5a-4968-8776-655443322110", name: "Carisma Slimming St Julian's", serviceIds: ["2b3c4d5e-5e6f-4a7b-8c9d-0e1f2a3b4c5e", "3c4d5e6f-5e6f-4a7b-8c9d-0e1f2a3b4c5f"] },
      { brandLocationId: "1a2b3c4d-4b5a-4968-8776-655443322111", name: "Carisma Slimming Mosta", serviceIds: ["2b3c4d5e-5e6f-4a7b-8c9d-0e1f2a3b4c5e"] },
    ],
    items: [
      { serviceName: "Coolsculpting", remaining: 3, total: 3, serviceId: "2b3c4d5e-5e6f-4a7b-8c9d-0e1f2a3b4c5e", serviceOptionId: null },
      { serviceName: "Body consultation", remaining: 1, total: 1, serviceId: "3c4d5e6f-5e6f-4a7b-8c9d-0e1f2a3b4c5f", serviceOptionId: null },
    ],
  },
];
export const STATEMENT = {
  totalDue: 75,
  due: [
    { kind: "appointment_balance", description: "Lipocavitation", amountDue: 40, amountPaid: 80, total: 120, dueAt: at(28), occurredAt: at(-48), appointmentId: "u2" },
    { kind: "cancellation_fee", description: "Missed appointment — Hammam Ritual", amountDue: 35, amountPaid: 0, total: 35, dueAt: at(-700), occurredAt: at(-720), appointmentId: "p3" },
  ],
  history: [
    { kind: "appointment_balance", description: "Hydrafacial", amountDue: 0, amountPaid: 95, total: 95, dueAt: null, occurredAt: at(-240), appointmentId: "p1" },
    { kind: "membership_invoice", description: "Gold Membership · INV-2026-0931", amountDue: 0, amountPaid: 49, total: 49, dueAt: null, occurredAt: at(-600) },
  ],
};
export const DOCUMENTS = [
  { id: "d1", category: "consent", name: "Laser consent form.pdf", mimeType: "application/pdf", sizeBytes: 182000, url: "#signed", isImage: false, uploadedAt: at(-240) },
  { id: "d2", category: "other", name: "Aftercare guide — Lipocavitation.pdf", mimeType: "application/pdf", sizeBytes: 94000, url: "#signed", isImage: false, uploadedAt: at(-48) },
];
export const MEMBERSHIP_ACTIVE = [{ id: "m1", status: "ACTIVE", price: 49, membership: { name: "Gold Membership" }, nextBillingAt: at(24 * 8), storedValue: 30 }];
export const MEMBERSHIP_PAUSED = [{ id: "m1", status: "PAUSED", price: 49, membership: { name: "Gold Membership" }, nextBillingAt: null, storedValue: 30 }];

/** The venue's day: Sundays are closed (nothing free, the server names Monday). */
const addDay = (date, n) => new Date(Date.parse(`${date}T12:00:00Z`) + n * 24 * H).toISOString().slice(0, 10);
const SLOTS = (date) => {
  const sunday = new Date(`${date}T12:00:00Z`).getUTCDay() === 0;
  const times = ["09:00", "09:30", "10:00", "10:30", "11:30", "12:00", "13:00", "14:30", "15:00", "16:30", "17:00", "18:30"];
  return {
    date, timeZone: "Europe/Malta", serviceOfferedHere: true,
    nextAvailableDate: sunday ? addDay(date, 1) : null,
    slots: times.map((t, i) => ({ time: t, available: !sunday && i % 4 !== 1 })),
  };
};

/** Two therapists for the reschedule picker's "Who would you like to see?" (fx "staff"). Lab names only. */
export const STAFF = [{ id: "st-maria", firstName: "Maria", lastName: "Borg" }, { id: "st-anna", firstName: "Anna", lastName: "Vella" }];

/** Which wallets this lab brand "has configured" — Spa has both, the rest none. */
const labBrand = () => (typeof document !== "undefined" && document.body && document.body.dataset.labBrand) || "";

/**
 * state = "full" | "empty" | "error" | "slow" | "paused" | "taken" — the lab's original states.
 * world = "full" | "new" — the Circle-era worlds (account-elevation 2026-12-01); "new" = Level 1, nothing booked.
 * status = the brand's LIVE public Circle status (levels, referral ladder), handed in by the server.
 * fx = the sheets' switches (account-elevation WP6), each off by default so every other page reads as before:
 *   "taken"        a reschedule is refused 409 (someone else took the time; same as state "taken")
 *   "leave"        GET /client/loyalty/leave answers what leaving gives up; POST leaves, and later reads say "left"
 *   "points-back"  booking u1 was paid with points that come back if cancelled now
 *   "points-lost"  booking u1 was paid with points that are lost if cancelled now
 *   "write-fails"  every write (POST / PATCH) answers 503: the failure toast
 *   "staff"        GET /client/booking/staff lists two therapists (the lab's bookings carry no staffId, so the
 *                  reschedule picker asks "Who would you like to see?" first; without it the list is empty)
 * fx for the page states (account-elevation WP7; the same answers test/fixtures/account-render.mjs STATES give):
 *   "circle-left"  she left Carisma Circle          "circle-minor"  under the minimum age
 *   "under5"       credit €1.50 · 30 points         "on-hold"       spending points paused until 15 Dec
 *   "membership-none"  no membership                "refer-blocked" every brand's programme refuses a share
 *   "refer-paused" no programme open (the kit's paused card)   "refer-rewards" two referral vouchers + €30 on its way
 */
export function fixtureFetch(state = "full", { world = "full", status = null, brand = "", fx = [] } = {}) {
  const isNew = world === "new";
  const FX = new Set(fx);
  let left = false;
  const me = loyaltyMe(world, status, STAGING);
  const empty = state === "empty";
  const failing = state === "error";
  const slow = state === "slow";
  const fail = () => Promise.resolve(new Response(JSON.stringify({ message: "Service unavailable" }), { status: 503 }));
  const ok = (data) => Promise.resolve(new Response(JSON.stringify({ success: true, data }), { status: 200, headers: { "content-type": "application/json" } }));
  return (url, init = {}) => {
    const u = new URL(url, location.origin);
    const p = u.pathname.replace("/api/auth/proxy", "");
    const method = (init.method || "GET").toUpperCase();
    console.log("[lab fetch]", method, u.pathname + u.search);
    if (u.pathname === "/api/auth/session") {
      const sess = empty || isNew ? EMPTY_SESSION : SESSION;
      return Promise.resolve(new Response(JSON.stringify({ ...sess, loyalty: loyaltySummary(me) }), { status: 200 }));
    }
    // A reschedule moves the fixture, so the re-render shows the new time —
    // unless the lab asked for the race ("taken"), where someone else won.
    if (FX.has("write-fails") && method !== "GET") return fail();
    if (FX.has("leave") && p === "/client/loyalty/leave") {
      if (method === "POST") left = true;
      return ok(method === "POST" || left ? loyaltyLeft() : loyaltyLeavePreview(me));
    }
    if (left && (p === "/client/loyalty/me" || p === "/client/loyalty/summary")) return ok(loyaltyLeft());
    const rs = /^\/client\/booking\/appointments\/([^/]+)\/reschedule$/.exec(p);
    if (rs && method === "PATCH") {
      if (state === "taken" || FX.has("taken")) return Promise.resolve(new Response(JSON.stringify({ success: false, message: "SLOT_TAKEN" }), { status: 409 }));
      const body = JSON.parse(init.body || "{}");
      const d = DETAIL[rs[1]];
      if (d && body.startTime) {
        const len = Date.parse(d.endTime) - Date.parse(d.startTime);
        d.startTime = body.startTime;
        d.endTime = new Date(Date.parse(body.startTime) + len).toISOString();
        const c = UPCOMING.find((x) => x.id === rs[1]);
        if (c) { c.startTime = d.startTime; c.endTime = d.endTime; }
      }
      return ok({ id: rs[1], startTime: body.startTime });
    }
    const reqBody = (() => { try { return JSON.parse(init.body || "{}"); } catch { return {}; } })();
    if (p === "/client/booking/checkout" && reqBody.paymentType === "PACKAGE") {
      globalThis.__labLastCheckout = reqBody;
      return Promise.resolve(new Response(JSON.stringify({ success: true, data: { appointmentIds: ["u1"], isFreeBooking: true } }), { status: 201, headers: { "content-type": "application/json" } }));
    }
    if (method !== "GET") return ok({ ok: true, checkoutUrl: "https://checkout.stripe.com/c/lab" });
    // "error": every member read fails (503) while the session is fine — the
    // state a member must never read as "you have no bookings".
    if (failing && p.startsWith("/client/")) return fail();
    // "slow": reads never answer, so the skeleton stays on screen.
    if (slow && p.startsWith("/client/")) return new Promise(() => {});
    // Carisma Circle (shapes: the staging recording) and Refer a friend.
    if (p === "/client/loyalty/me" || p === "/client/loyalty/summary") {
      const asIs = (x) => ok(p === "/client/loyalty/summary" && !x.left && !x.minor ? loyaltySummary(x) : x);
      if (FX.has("circle-left")) return ok({ enabled: true, left: true, leftAt: "2026-11-14T10:30:00.000Z", rejoinedAt: null });
      if (FX.has("circle-minor")) return ok({ enabled: true, minor: true, minAge: 18 });
      if (FX.has("under5")) return asIs({ ...me, credit: { points: 30, cents: 150, display: "€1.50 · 30 points" }, affordable: false });
      if (FX.has("on-hold")) return asIs({ ...me, member: { ...me.member, spendPausedUntil: "2026-12-15" } });
    }
    if (p === "/client/loyalty/me") return ok(me);
    if (p === "/client/loyalty/summary") return ok(loyaltySummary(me));
    if (p === "/client/loyalty/rewards") return ok(loyaltyRewards(brand, world, STAGING));
    if (p === "/client/loyalty/activity") return ok(loyaltyActivity(world));
    if (p === "/client/loyalty/perks") return ok(loyaltyPerks(me, STAGING));
    if (p === "/client/loyalty/preferences") return ok(loyaltyPreferences(status));
    if (p === "/client/loyalty/points-bookings") {
      if (FX.has("points-back")) return ok(pointsBookingsFor("u1", "RETURN"));
      if (FX.has("points-lost")) return ok(pointsBookingsFor("u1", "LOSE"));
      return ok({ enabled: true, items: [] });
    }
    if (p === "/client/referrals/me") {
      const r = referralsMe(world, status);
      if (FX.has("refer-blocked")) return ok({ ...r, programmes: r.programmes.map((x) => ({ ...x, canRefer: false, shareUrl: null })) });
      if (FX.has("refer-paused")) return ok({ ...r, programmes: [] });
      if (FX.has("refer-rewards"))
        return ok({
          ...r,
          rewards: [
            { giftCardId: "lab-r1", code: "RWD-LAB1", brandName: "Carisma Spa", amountCents: 2000, balanceCents: 2000, expiresOn: "2027-05-30", status: "active" },
            { giftCardId: "lab-r2", code: "RWD-LAB2", brandName: "Carisma Spa", amountCents: 3000, balanceCents: 1500, expiresOn: "2027-04-12", status: "active" },
          ],
        });
      return ok(r);
    }
    if (p === "/client/booking/appointments") {
      const f = u.searchParams.get("filter");
      if (isNew) return ok(f === "past" ? PAST_NEW : []);
      if (empty) return ok([]);
      return ok(f === "past" ? PAST : UPCOMING);
    }
    const m = /^\/client\/booking\/appointments\/([^/]+)$/.exec(p);
    if (m) return DETAIL[m[1]] ? ok(DETAIL[m[1]]) : Promise.resolve(new Response(JSON.stringify({ error: "Appointment not found" }), { status: 404 }));
    // The preview and the booking's own `cancelIsFree` agree, as on the server: a free booking previews free.
    const pv = /^\/client\/booking\/appointments\/([^/]+)\/cancellation-preview$/.exec(p);
    if (pv && DETAIL[pv[1]]?.actions?.cancelIsFree) return ok({ kind: "FREE", feeAmount: 0, forfeitAmount: 0, refundAmount: 0, chargeAmount: 0, cardLast4: null, policyText: "" });
    if (/cancellation-preview$/.test(p)) return ok({ kind: "LATE_CANCEL", feeAmount: 60, forfeitAmount: 0, chargeAmount: 60, cardLast4: "4242", policyText: "Later cancellations are charged 50%." });
    if (p === "/client/booking/slots") return ok(SLOTS(u.searchParams.get("date")));
    if (FX.has("staff") && p === "/client/booking/staff") return ok(STAFF);
    if (p === "/client/gift-cards") return ok(empty || isNew ? [] : GIFT_CARDS);
    if (p === "/client/packages") return ok(empty || isNew ? [] : PACKAGES);
    if (p === "/client/credit-balance") return ok({ balance: empty || isNew ? 0 : 85 });
    if (p === "/client/account/statement") return ok(empty ? { totalDue: 0, due: [], history: [] } : isNew ? STATEMENT_NEW : STATEMENT);
    if (p === "/client/account/documents") return ok(empty || isNew ? [] : DOCUMENTS);
    if (p === "/client/membership") return ok(empty || isNew || FX.has("membership-none") ? [] : state === "paused" ? MEMBERSHIP_PAUSED : MEMBERSHIP_ACTIVE);
    if (p === "/client/wallet/availability") return ok(labBrand() === "spa" ? { apple: true, google: true } : { apple: false, google: false });
    if (/^\/client\/wallet\/appointments\/[^/]+\/(apple|google)$/.test(p)) return ok({ url: "https://pay.google.com/gp/v/save/lab" });
    return Promise.resolve(new Response("{}", { status: 404 }));
  };
}
