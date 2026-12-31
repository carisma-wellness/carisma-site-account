/**
 * One booking, and everything the member can do to it.
 *
 * This is the page the whole account area exists for. Until now a brand site
 * could show that a booking existed and nothing else: no balance, no
 * directions, no way to move it, and a cancellation policy the member could
 * only hear by ringing the desk.
 *
 * The rule that shapes every button here: **the server decides.** The
 * appointment DTO carries an `actions` block (backend appointmentActions.ts)
 * computed from the workspace reschedule window, the brand's own cancellation
 * policy, the payment state and a Malta clock. This module renders that block
 * and never re-derives it. If `actions` is missing — an older backend, a
 * partial deploy — every action is treated as unavailable and the page says so,
 * because a button that refuses on the tap is worse than a button that is not
 * there.
 */
import { escapeHtml } from "./html.js";
import { eur, whenRange, untilPhrase, longDate, timeOfDay } from "./money.js";
import { unwrapEnvelope } from "./appointments.js";
import { linkifyPhones, portalShellHTML } from "./portal.js";
import { LATE_WINDOW_SENTENCE, type CancellationPreview } from "./portalActions.js";
import { stripVenuePrefix } from "./ics.js";
import { instantWords } from "./dialogs.js";
import type { PointsCancelLine } from "./circlePointsCancel.js";
import { chipHTML as partChipHTML, heroHTML, iconSVG, pillHTML, pillsHTML, type ChipTone } from "./parts.js";

export const BOOKING_DETAIL_QC = "account-booking-detail-20260922";

/** Mirrors the backend's AppointmentActions. Every field optional on the wire. */
export interface BookingActions {
  canConfirm: boolean;
  canReschedule: boolean;
  rescheduleClosesAt: string | null;
  canCancel: boolean;
  cancelIsFree: boolean;
  freeCancelEndsAt: string | null;
  canPayBalance: boolean;
  balanceDue: number;
  canRebook: boolean;
  /** Inside 24 hours, and a deposit was taken. Both buttons stay. */
  lateWindow: boolean;
  /** "call Carisma Spa on …" — beside the buttons, never instead of them. */
  contact: string | null;
  reason: string | null;
}

/**
 * The server's own word on this visit's money (backend appointmentPayment.ts), the block the Customer App shows.
 * `amountToPay` on the ticket cannot stand in for it: on a deposit booking that is only the deposit, so "nothing left
 * of amountToPay" read "Paid in full" on a visit with €79.20 still to pay.
 */
export interface BookingPayment {
  /** PAID · DEPOSIT_PAID · PART_PAID · UNPAID · NO_PAYMENT_DUE · REFUNDED · PART_REFUNDED · PAID_ON_CANCELLED */
  status: string;
  amountPaid: number;
  amountDue: number;
  refunded: number;
}

export interface BookingServiceLine {
  /** The catalogue id. What /booking/slots qualifies its staff pool by. */
  serviceId: string | null;
  name: string;
  optionName: string | null;
  price: number;
  durationMins: number | null;
  staffName: string | null;
  staffId: string | null;
}

export interface BookingDetailModel {
  id: string;
  found: boolean;
  status: string;
  /** "Booked" / "Confirmed" / "Reserved — payment pending" … */
  statusLabel: string;
  brand: string;
  venue: string;
  address: string;
  mapHref: string | null;
  when: string;
  services: BookingServiceLine[];
  staffName: string | null;
  /** The therapist already on the visit. Null means the member must choose. */
  staffId: string | null;
  total: number;
  paid: number;
  due: number;
  /** What the ticket itself still asks for. It does not know credits, so it can be more than she really owes. */
  stillAsked: number;
  /** Null on an older backend: the page then falls back to the ticket's figures. */
  payment: BookingPayment | null;
  actions: BookingActions;
  /** The brand's own policy sentence, verbatim from CarismaSoft. */
  policyText: string;
  bookingRef: string | null;
  isMedical: boolean;
  /**
   * The three fields a reschedule picker cannot work without: the (brand,
   * venue) pair, the treatment, and how long it takes. Null on an older
   * backend, and `openReschedule` refuses rather than asking for availability
   * it cannot describe.
   */
  brandLocationId: string | null;
  serviceId: string | null;
  durationMins: number | null;
  walletAppleHref: string;
  walletGoogleHref: string;
  /** The booking's start and end, UTC ISO, as the server sent them. */
  startIso: string;
  endIso: string;
  /** Minutes on the clock (end − start), else the ticket's own duration. */
  minutes: number | null;
}

const NO_ACTIONS: BookingActions = {
  canConfirm: false,
  canReschedule: false,
  rescheduleClosesAt: null,
  canCancel: false,
  cancelIsFree: false,
  freeCancelEndsAt: null,
  canPayBalance: false,
  balanceDue: 0,
  canRebook: false,
  lateWindow: false,
  contact: null,
  reason: null,
};

function str(v: unknown): string {
  return typeof v === "string" ? v : "";
}
function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/**
 * The words a member reads for a machine status.
 *
 * PENDING is the one that matters: it is an unpaid hold created by a checkout
 * that never settled, and calling it "Booked" tells someone they have an
 * appointment they do not have.
 */
export function statusLabel(status: string): string {
  switch (status) {
    case "CONFIRMED":
      return "Confirmed";
    case "BOOKED":
      return "Booked";
    case "PENDING":
      return "Reserved — payment pending";
    case "COMPLETED":
      return "Completed";
    case "CANCELLED":
      return "Cancelled";
    case "NO_SHOW":
      return "Missed";
    case "PAYMENT_FAILED":
      return "Payment failed";
    default:
      return status ? status.charAt(0) + status.slice(1).toLowerCase().replace(/_/g, " ") : "";
  }
}

function mapHrefFor(lat: unknown, lng: unknown, address: string): string | null {
  const la = Number(lat);
  const ln = Number(lng);
  if (Number.isFinite(la) && Number.isFinite(ln) && (la !== 0 || ln !== 0)) {
    return `https://www.google.com/maps/search/?api=1&query=${la},${ln}`;
  }
  if (address) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  return null;
}

/** Read the `actions` block, defaulting every capability to OFF when absent. */
export function readActions(raw: unknown): BookingActions {
  if (!raw || typeof raw !== "object") return NO_ACTIONS;
  const a = raw as Record<string, unknown>;
  return {
    canConfirm: a.canConfirm === true,
    canReschedule: a.canReschedule === true,
    rescheduleClosesAt: typeof a.rescheduleClosesAt === "string" ? a.rescheduleClosesAt : null,
    canCancel: a.canCancel === true,
    cancelIsFree: a.cancelIsFree === true,
    freeCancelEndsAt: typeof a.freeCancelEndsAt === "string" ? a.freeCancelEndsAt : null,
    canPayBalance: a.canPayBalance === true,
    balanceDue: num(a.balanceDue),
    canRebook: a.canRebook === true,
    lateWindow: a.lateWindow === true,
    contact: typeof a.contact === "string" && a.contact ? a.contact : null,
    reason: typeof a.reason === "string" && a.reason ? a.reason : null,
  };
}

function clockMinutes(start: string, end: string): number | null {
  const a = Date.parse(start);
  const b = Date.parse(end);
  return Number.isFinite(a) && Number.isFinite(b) && b > a ? Math.round((b - a) / 60_000) : null;
}

function readPayment(raw: unknown): BookingPayment | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;
  if (!str(p.status)) return null;
  const refund = p.refund && typeof p.refund === "object" ? (p.refund as Record<string, unknown>) : {};
  return { status: str(p.status), amountPaid: num(p.amountPaid), amountDue: num(p.amountDue), refunded: num(refund.amount) };
}

export function buildBookingDetailModel(body: unknown, id: string): BookingDetailModel {
  const inner = unwrapEnvelope(body);
  if (!inner || typeof inner !== "object") {
    return {
      id,
      found: false,
      status: "",
      statusLabel: "",
      brand: "",
      venue: "",
      address: "",
      mapHref: null,
      when: "",
      services: [],
      staffName: null,
      staffId: null,
      total: 0,
      paid: 0,
      due: 0,
      stillAsked: 0,
      payment: null,
      actions: NO_ACTIONS,
      policyText: "",
      bookingRef: null,
      isMedical: false,
      brandLocationId: null,
      serviceId: null,
      durationMins: null,
      walletAppleHref: "",
      walletGoogleHref: "",
      startIso: "",
      endIso: "",
      minutes: null,
    };
  }
  const a = inner as Record<string, unknown>;
  const venue = (a.venue && typeof a.venue === "object" ? a.venue : {}) as Record<string, unknown>;
  const brand = str(venue.name);
  const address = str(venue.address);

  // Services arrive either flat (`services`) on a single booking, or nested
  // under `participants` on a group/couples one. Both shapes are live.
  const flat = Array.isArray(a.services) ? (a.services as Array<Record<string, unknown>>) : [];
  const participants = Array.isArray(a.participants)
    ? (a.participants as Array<Record<string, unknown>>)
    : [];
  const nested = participants.flatMap((p) =>
    Array.isArray(p.services) ? (p.services as Array<Record<string, unknown>>) : [],
  );
  const services: BookingServiceLine[] = [...flat, ...nested].map((s) => ({
    serviceId: str(s.serviceId) || null,
    name: str(s.name),
    optionName: str(s.optionName) || null,
    price: num(s.price),
    durationMins: Number.isFinite(Number(s.durationMins)) ? Number(s.durationMins) : null,
    staffName: str(s.staffName) || null,
    staffId: str(s.staffId) || null,
  }));

  const total = num(a.totalAmount);
  const payment = readPayment(a.payment);
  const paid = payment ? payment.amountPaid : num(a.amountPaid);
  const actions = readActions(a.actions);
  // Prefer the ledger's own figure (actions.balanceDue, which came from the
  // balance-chase service) over subtracting two numbers that may not be the
  // two numbers: a completed visit can carry products the ticket total never
  // knew about. Then the server's payment block, which knows a deposit from
  // the whole price. The ticket's own figures only on an unpaid hold (its
  // checkout asked for the deposit) and on an older backend.
  // A session booked from her own package is asked for nothing (`amountToPay`
  // 0), but the block does not know the package and answers UNPAID with the
  // full price: that is not a debt.
  const covered =
    payment?.status === "UNPAID" && a.amountToPay != null && num(a.amountToPay) === 0 && num(a.amountPaid) === 0;
  const stillAsked = Math.max(0, num(a.amountToPay) - paid);
  const due =
    actions.balanceDue > 0
      ? actions.balanceDue
      : payment && a.status !== "PENDING"
        ? covered
          ? 0
          : payment.amountDue
        : stillAsked;

  return {
    id: str(a.id) || id,
    found: true,
    status: str(a.status),
    statusLabel: statusLabel(str(a.status)),
    brand,
    venue: str(venue.locationName) || str((venue as Record<string, unknown>).name),
    address,
    mapHref: mapHrefFor(venue.lat, venue.lng, address),
    when: whenRange(str(a.startTime), str(a.endTime)),
    services,
    staffName: services.find((s) => s.staffName)?.staffName ?? null,
    staffId: services.find((s) => s.staffId)?.staffId ?? null,
    total,
    paid,
    due,
    stillAsked,
    payment,
    actions,
    policyText: str(a.policyText) || str((a.cancellationPolicy as Record<string, unknown> | undefined)?.policyText),
    bookingRef: str(a.bookingRef) || null,
    isMedical: brand.toLowerCase().includes("medical"),
    brandLocationId: str(venue.brandLocationId) || null,
    // The LEAD treatment. A reschedule shifts every line by one delta, so the
    // availability question is about the first service and the whole ticket
    // moves with it.
    serviceId: services.find((s) => s.serviceId)?.serviceId ?? null,
    durationMins: num(a.durationMinutes) || services.find((s) => s.durationMins)?.durationMins || null,
    walletAppleHref: `/api/auth/proxy/client/wallet/appointments/${encodeURIComponent(str(a.id) || id)}/apple`,
    walletGoogleHref: `/api/auth/proxy/client/wallet/appointments/${encodeURIComponent(str(a.id) || id)}/google`,
    startIso: str(a.startTime),
    endIso: str(a.endTime),
    minutes: clockMinutes(str(a.startTime), str(a.endTime)) ?? (num(a.durationMinutes) || services.find((s) => s.durationMins)?.durationMins || null),
  };
}

/* ── Render ─────────────────────────────────────────────────────────────── */

const M = 'data-clarity-mask="True"';

/** Statuses that describe a visit still ahead. The server's status, not the clock. */
const ACTIVE = new Set(["BOOKED", "CONFIRMED", "PENDING"]);

export function isActiveBooking(m: Pick<BookingDetailModel, "status">): boolean {
  return ACTIVE.has(m.status);
}

export interface BookingRenderOptions {
  /** This site's brand; the brand label shows only when the booking is another brand's. */
  siteBrand?: string;
  now?: Date;
  /** `/client/wallet/availability`. Absent = neither wallet is offered. */
  wallet?: { apple: boolean; google: boolean } | null;
  /** The server's cancellation preview, when it was read for the policy line. */
  preview?: CancellationPreview | null;
  /** This brand's booking door, for "Book again". */
  bookHref?: string;
  /**
   * Carisma Circle v2: what cancelling does to the points (or free Spa day) that paid this booking, from the
   * server's `points-bookings` verdict (`pointsCancelLine`). Absent or null = no points on it, or Circle is not
   * live: the money words stand exactly as before.
   */
  points?: PointsCancelLine | null;
}

export type BookingPrimary = "pay" | "reschedule" | "confirm" | "rebook" | null;

function canPay(m: BookingDetailModel): boolean {
  return m.actions.canPayBalance && m.due > 0;
}
function canMove(m: BookingDetailModel): boolean {
  return isActiveBooking(m) && m.actions.canReschedule;
}
function canConfirmIt(m: BookingDetailModel): boolean {
  return m.actions.canConfirm && m.status !== "CONFIRMED";
}

/**
 * The ONE primary: Pay > Reschedule > Confirm > Book again, from the server's
 * capabilities alone. Money owed outranks everything; moving is the CEO's ask.
 */
export function bookingPrimary(m: BookingDetailModel): BookingPrimary {
  if (canPay(m)) return "pay";
  if (canMove(m)) return "reschedule";
  if (canConfirmIt(m)) return "confirm";
  if (m.actions.canRebook) return "rebook";
  return null;
}

function brandKey(s: string): string {
  return s.toLowerCase().replace(/carisma|wellness|club|[^a-z]/g, "");
}

/** "Book again" goes to the treatment when we know it, on this brand's door. */
export function rebookHref(bookHref: string | undefined, serviceId: string | null): string {
  const base = bookHref || "/";
  if (!serviceId) return base;
  return `${base}${base.includes("?") ? "&" : "?"}book=${encodeURIComponent(serviceId)}`;
}

/** What a balance is called, by what the visit became. */
export function dueLabel(status: string): string {
  if (status === "NO_SHOW") return "Missed-visit fee";
  if (status === "COMPLETED") return "Still to pay";
  return "To pay";
}

function chipFor(m: BookingDetailModel): { label: string; tone: string } | null {
  if (m.status === "PENDING") return { label: m.statusLabel, tone: "warn" };
  if (isActiveBooking(m) && canPay(m)) return { label: "Payment due", tone: "warn" };
  switch (m.status) {
    case "BOOKED":
    case "CONFIRMED":
      return { label: m.statusLabel, tone: "ok" };
    case "NO_SHOW":
      return m.due > 0 ? { label: "Fee owed", tone: "warn" } : { label: m.statusLabel, tone: "bad" };
    case "CANCELLED":
    case "PAYMENT_FAILED":
      return { label: m.statusLabel, tone: "bad" };
    default:
      return m.statusLabel ? { label: m.statusLabel, tone: "neutral" } : null;
  }
}

const BACK_ICON =
  '<svg class="cw-icon cw-back__icon" aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M11 6l-6 6 6 6"></path></svg>';
const CLOCK_ICON = iconSVG("clock", 16);

function treatmentOf(m: BookingDetailModel): string {
  const s = m.services.find((x) => x.name);
  return s ? (s.optionName ? `${s.name} · ${s.optionName}` : s.name) : "Your booking";
}

/** The treatment, for page titles and dialog titles. */
export function bookingTreatment(m: BookingDetailModel): string {
  return treatmentOf(m);
}

function btn(action: string, label: string, kind: "primary" | "secondary", id: string, aria?: string): string {
  return (
    `<button type="button" class="cw-btn cw-btn--${kind}" data-cw-action="${action}" data-cw-appt="${escapeHtml(id)}"` +
    (aria ? ` aria-label="${escapeHtml(aria)}"` : "") +
    `>${escapeHtml(label)}</button>`
  );
}

/** "Friday 4 December · 09:00 – 10:00 · 60 min": the hero's line under the treatment. Escaped html. */
function whenLineHTML(m: BookingDetailModel): string {
  const day = longDate(m.startIso);
  if (!day) return m.when ? escapeHtml(m.when) : "";
  const from = timeOfDay(m.startIso);
  const to = m.endIso ? timeOfDay(m.endIso) : "";
  const clock = to ? `${from} – ${to}` : from;
  return [escapeHtml(day), clock ? `<span class="cw-nw">${escapeHtml(clock)}</span>` : "", m.minutes ? escapeHtml(`${m.minutes} min`) : ""]
    .filter(Boolean)
    .join(" · ");
}

/**
 * The page's hero band (slim): back to Bookings (and the brand when it is another brand's), the treatment as the
 * page's h1, the when line, the status chip and the countdown.
 */
function bookingHeroHTML(m: BookingDetailModel, o: BookingRenderOptions, crumbsHTML: string): string {
  const rel = isActiveBooking(m) ? untilPhrase(m.startIso, o.now) : "";
  const chip = chipFor(m);
  const pills = pillsHTML([
    chip ? partChipHTML(chip.label, chip.tone as ChipTone) : "",
    rel ? pillHTML(`${CLOCK_ICON}<span>${escapeHtml(rel.charAt(0).toUpperCase() + rel.slice(1))}</span>`) : "",
  ]);
  return heroHTML({
    variant: "slim",
    title: treatmentOf(m),
    subHTML: whenLineHTML(m),
    extraHTML: `<div class="cw-bk-crumbs">${crumbsHTML}</div>` + pills,
  });
}

/** The fact grid: the parts' `.cw-dl` markup (dlHTML), with the Payment label keeping its id (`cw-bk-money-title`). */
function factsDlHTML(items: Array<{ label: string; valueHTML: string; moreHTML?: string; id?: string }>): string {
  const cols = Math.max(2, Math.min(4, items.length));
  return (
    `<dl class="cw-dl${cols === 3 ? "" : ` cw-dl--${cols}`} cw-bk-facts">` +
    items
      .map(
        (i) =>
          `<div><dt class="cw-label"${i.id ? ` id="${i.id}"` : ""}>${escapeHtml(i.label)}</dt><dd ${M}>${i.valueHTML}</dd>${i.moreHTML ?? ""}</div>`,
      )
      .join("") +
    `</dl>`
  );
}

/** Where: the venue once (the address loses its repeated prefix) and Directions. */
function whereFact(m: BookingDetailModel): { label: string; valueHTML: string; moreHTML?: string } | null {
  const address = stripVenuePrefix(m.address, m.venue);
  if (!m.venue && !address) return null;
  const more =
    (m.venue && address ? `<p class="cw-sub cw-bk-where__addr" ${M}>${escapeHtml(address)}</p>` : "") +
    (m.mapHref
      ? `<a class="cw-tlink cw-bk-where__map" href="${escapeHtml(m.mapHref)}" target="_blank" rel="noreferrer">Directions${iconSVG("ext", 14)}<span class="cw-vh"> (opens Google Maps)</span></a>`
      : "");
  return { label: "Where", valueHTML: escapeHtml(m.venue || address), moreHTML: more };
}

/**
 * Payment: what is owed (named for what the visit became), what was given back, what was kept on a visit that did not
 * happen, paid in full, or nothing to pay. null = no fact, or not certain. The words are the Customer App's.
 */
function paymentFact(m: BookingDetailModel): { label: string; valueHTML: string; moreHTML?: string; id?: string } | null {
  const vat = `<p class="cw-fine cw-bk-money__vat">Prices include VAT</p>`;
  const id = "cw-bk-money-title";
  const row = (label: string, value: string, cls = "") =>
    `<p class="cw-fine cw-bk-money__row${cls}"><span>${escapeHtml(label)}</span> <span ${M}>${escapeHtml(value)}</span></p>`;
  if (m.due > 0) {
    // A missed visit's fee is the whole story; the original ticket price beside it only invites the wrong sum.
    const rows =
      m.status === "NO_SHOW"
        ? ""
        : (m.total > 0 ? row("Treatment", eur(m.total)) : "") + (m.paid > 0 ? row("Paid", `− ${eur(m.paid)}`, " is-muted") : "");
    return {
      label: "Payment",
      id,
      valueHTML: `<span class="cw-bk-money__due-amount">${escapeHtml(eur(m.due))}</span>`,
      moreHTML: `<div class="cw-bk-money__chips">${partChipHTML(dueLabel(m.status), "due")}</div>` + rows + vat,
    };
  }
  const settled = (amount: number, chip: string, tone: ChipTone, rows = "") => ({
    label: "Payment",
    id,
    valueHTML: `<span class="cw-bk-money__paid-amount">${escapeHtml(eur(amount))}</span>`,
    moreHTML: `<div class="cw-bk-money__chips">${partChipHTML(chip, tone)}</div>` + rows + vat,
  });
  const p = m.payment;
  if (p && p.refunded > 0) {
    return p.status === "REFUNDED"
      ? settled(p.refunded, "Refunded", "neutral")
      : settled(p.refunded, "Partly refunded", "neutral", m.paid > 0 ? row("Paid", eur(m.paid), " is-muted") : "");
  }
  // Cancelled or missed with the money kept: what was paid, never the full price. A membership credit paid no money.
  if (p?.status === "PAID_ON_CANCELLED" && m.paid > 0) return settled(m.paid, "Paid", "neutral");
  // Without the server's word (an older backend) the ticket's figures decide, as before.
  if (p ? p.status === "PAID" : m.total > 0 || m.paid > 0) return settled(Math.max(m.paid, m.total), "Paid in full", "ok");
  // Silent on a visit that did not happen: after a missed one a fee can still be raised.
  if (m.status === "CANCELLED" || (p && m.status === "NO_SHOW")) return null;
  // The server counts one membership credit as paying for the whole visit, also for a treatment the desk added later.
  // While the ticket still asks for money, neither "nothing" nor a figure is certain.
  if (m.stillAsked > 0) return null;
  return { label: "Payment", id, valueHTML: `<span class="cw-bk-money__free">Nothing to pay for this visit.</span>` };
}

/** The policy card is drawn (and then holds Cancel booking) only while the visit is ahead and the brand sent one. */
function hasPolicy(m: BookingDetailModel): boolean {
  return Boolean(m.policyText) && isActiveBooking(m);
}

function cancelButton(m: BookingDetailModel, spoken: string, cls: string): string {
  return isActiveBooking(m) && m.actions.canCancel
    ? `<button type="button" class="cw-btn ${cls}" data-cw-action="cancel" data-cw-appt="${escapeHtml(m.id)}" aria-label="${escapeHtml(`Cancel ${spoken}`)}">Cancel booking</button>`
    : "";
}

/**
 * The actions, in two rows: the ONE primary (Pay > Reschedule > Confirm > Book again; pinned to the bottom edge on
 * a phone) with the next outlined, then Add to calendar / the wallets as text links. The server's reasons sit
 * between. Cancel booking lives in the policy card when there is one.
 */
function actionsHTML(m: BookingDetailModel, primary: BookingPrimary, o: BookingRenderOptions): string {
  const a = m.actions;
  const t = treatmentOf(m);
  const spoken = [t, longDate(m.startIso) ? `on ${longDate(m.startIso)}` : ""].filter(Boolean).join(" ");
  const buttons: string[] = [];
  const secondary = (action: string) => {
    if (action === "reschedule") return btn("reschedule", "Reschedule", "secondary", m.id, `Reschedule ${spoken}`);
    if (action === "confirm") return btn("confirm", "Confirm I'm coming", "secondary", m.id, `Confirm you're coming to ${spoken}`);
    return `<a class="cw-btn cw-btn--secondary" href="${escapeHtml(rebookHref(o.bookHref, m.serviceId))}">Book again</a>`;
  };
  let cta = "";
  if (primary === "pay") cta = btn("pay", `Pay ${eur(m.due)}`, "primary", m.id, `Pay ${eur(m.due)} for ${t}`);
  if (primary === "reschedule") cta = btn("reschedule", "Reschedule", "primary", m.id, `Reschedule ${spoken}`);
  if (primary === "confirm") cta = btn("confirm", "Confirm I'm coming", "primary", m.id, `Confirm you're coming to ${spoken}`);
  if (primary === "rebook")
    cta = `<a class="cw-btn cw-btn--primary" href="${escapeHtml(rebookHref(o.bookHref, m.serviceId))}">Book again</a>`;
  if (primary !== "reschedule" && canMove(m)) buttons.push(secondary("reschedule"));
  if (primary !== "confirm" && canConfirmIt(m)) buttons.push(secondary("confirm"));
  // Past visit with money owed: Pay leads, Book again follows.
  if (primary !== "rebook" && a.canRebook && !isActiveBooking(m)) buttons.push(secondary("rebook"));

  // Why it cannot move, in the server's words, with the phone a link.
  const reason =
    isActiveBooking(m) && !a.canReschedule && a.reason
      ? `<p class="cw-reason">${CLOCK_ICON}<span>${linkifyPhones(a.reason)}</span></p>`
      : "";
  const deadline = a.lateWindow
    ? `<p class="cw-reason cw-bk-deadline">${CLOCK_ICON}<span>${escapeHtml(LATE_WINDOW_SENTENCE)}</span></p>` +
      (a.contact ? `<p class="cw-reason"><span>${linkifyPhones(a.contact)}</span></p>` : "")
    : "";

  const links: string[] = [];
  if (isActiveBooking(m) && m.startIso) {
    links.push(
      `<button type="button" class="cw-btn cw-btn--quiet cw-bk-quiet__item" data-cw-action="calendar" data-cw-appt="${escapeHtml(m.id)}">Add to calendar</button>`,
    );
    if (o.wallet?.apple) {
      links.push(
        `<button type="button" class="cw-btn cw-btn--quiet cw-bk-quiet__item" data-cw-action="wallet" data-cw-wallet="apple" data-cw-appt="${escapeHtml(m.id)}">Add to Apple Wallet</button>`,
      );
    }
    if (o.wallet?.google) {
      links.push(
        `<button type="button" class="cw-btn cw-btn--quiet cw-bk-quiet__item" data-cw-action="wallet" data-cw-wallet="google" data-cw-appt="${escapeHtml(m.id)}">Add to Google Wallet</button>`,
      );
    }
  }
  // No policy card to hold it: Cancel booking stays with the links, as the quiet danger link.
  const cancel = hasPolicy(m) ? "" : cancelButton(m, spoken, "cw-btn--danger cw-bk-quiet__item cw-bk-quiet__cancel");

  if (!cta && !buttons.length && !reason && !deadline && !links.length && !cancel) return "";
  return (
    `<div class="cw-bk-actions">` +
    (cta || buttons.length ? `<div class="cw-actions cw-bk-actions__main">${cta ? `<div class="cw-bk-cta">${cta}</div>` : ""}${buttons.join("")}</div>` : "") +
    deadline +
    reason +
    (links.length || cancel ? `<div class="cw-bk-quiet">${links.join("")}${cancel}</div>` : "") +
    `</div>`
  );
}

/**
 * The money part of the policy line. The cancellation preview is what a cancel will really do, so when it is there it
 * decides; `cancelIsFree` alone does not know about an earlier late change. `null` = the read failed: no claim. Left
 * out (a host that draws without a preview) = the flag.
 */
function moneyLead(m: BookingDetailModel, preview?: CancellationPreview | null): string {
  const a = m.actions;
  if (preview === null) return "";
  const kept = preview && (preview.chargeAmount > 0 || preview.forfeitAmount > 0);
  if (!kept && a.cancelIsFree && a.freeCancelEndsAt) return `Free to cancel until ${instantWords(a.freeCancelEndsAt)}.`;
  if (!kept && a.cancelIsFree) return "Free to cancel.";
  if (!preview) return "";
  if (preview.chargeAmount > 0) return `Cancelling now costs ${eur(preview.chargeAmount)}.`;
  if (preview.forfeitAmount > 0) return `Cancelling now keeps ${eur(preview.forfeitAmount)} of what you've paid.`;
  return "Free to cancel.";
}

/**
 * The policy line that leads "Changing this booking" — server figures only.
 *
 * Carisma Circle v2: a booking paid with points (or a free Spa day) is €0 to the money engine, so its money words
 * alone would say "Free to cancel." while a late cancel loses every point on it. With `points` (the server's
 * verdict) the points sentence leads and no "Free to cancel" claim stands beside points that are lost or not
 * known; a fee or a kept deposit on the same booking is still said. In time, the server's own deadline follows.
 */
export function policyLead(m: BookingDetailModel, preview?: CancellationPreview | null, points?: PointsCancelLine | null): string {
  const a = m.actions;
  if (!a.canCancel) return "";
  const money = moneyLead(m, preview);
  if (!points) return money;
  const freeClaim = /^Free to cancel/.test(money);
  const moneyPart = freeClaim ? "" : money;
  if (points.back === true) {
    const until = !moneyPart && points.until ? `Free to cancel until ${instantWords(points.until)}.` : "";
    return [...points.lines, moneyPart || until].filter(Boolean).join(" ");
  }
  return [...points.lines, moneyPart].filter(Boolean).join(" ");
}

function policyHTML(m: BookingDetailModel, o: BookingRenderOptions): string {
  // Only while the visit is ahead: a policy about changing a finished visit
  // is noise at best and reads like a threat at worst.
  if (!hasPolicy(m)) return "";
  const lead = policyLead(m, o.preview, o.points);
  const t = treatmentOf(m);
  const spoken = [t, longDate(m.startIso) ? `on ${longDate(m.startIso)}` : ""].filter(Boolean).join(" ");
  const cancel = cancelButton(m, spoken, "cw-btn--secondary cw-bk-cancel");
  return (
    `<section class="cw-section cw-bk-policy" aria-labelledby="cw-bk-policy-title">` +
    `<h2 class="cw-section__title" id="cw-bk-policy-title">Changing this booking</h2>` +
    `<div class="cw-card cw-bk-policy__card">` +
    (lead ? `<p class="cw-bk-policy__lead">${escapeHtml(lead)}</p>` : "") +
    `<p class="cw-bk-policy__text cw-prose">${escapeHtml(m.policyText)}</p>` +
    (cancel ? `<div class="cw-actions cw-bk-policy__actions">${cancel}</div>` : "") +
    `</div></section>`
  );
}

export interface BookingViewParts {
  title: string;
  lede: string;
  body: string;
}

function backLink(): string {
  return `<a class="cw-back" href="/account/bookings">${BACK_ICON}<span>Bookings</span></a>`;
}

/**
 * The page, in the three pieces the shell takes. account-elevation: the body draws its own hero band, whose h1 IS
 * the treatment (so "focus the h1 after a change" lands on the right words) and which carries the back link; the
 * shell then draws no head. `title` / `lede` keep their meaning for hosts that read them.
 */
export function bookingViewParts(m: BookingDetailModel, o: BookingRenderOptions = {}): BookingViewParts {
  if (!m.found || m.isMedical) {
    const title = "We couldn't find that booking";
    return {
      title,
      lede: backLink(),
      body:
        heroHTML({ variant: "slim", title, titleHTML: escapeHtml(title), extraHTML: `<div class="cw-bk-crumbs">${backLink()}</div>` }) +
        `<section class="cw-empty cw-empty--quiet cw-rise">` +
        `<p class="cw-empty__text">It may have been cancelled, or it belongs to a different account.</p>` +
        `<a class="cw-btn cw-btn--secondary" href="/account/bookings">See all your bookings</a></section>`,
    };
  }
  const primary = bookingPrimary(m);
  const showBrand = Boolean(m.brand) && (!o.siteBrand || brandKey(m.brand) !== brandKey(o.siteBrand));
  const lede =
    backLink() + (showBrand ? `<span class="cw-label cw-bk-brand" ${M}>${escapeHtml(m.brand)}</span>` : "");
  const where = whereFact(m);
  const pay = paymentFact(m);
  const facts = [
    where,
    m.staffName ? { label: "With", valueHTML: escapeHtml(m.staffName) } : null,
    m.minutes ? { label: "Duration", valueHTML: escapeHtml(`${m.minutes} min`) } : null,
    pay,
  ].filter((x): x is { label: string; valueHTML: string; moreHTML?: string; id?: string } => Boolean(x));
  const names = m.services.map((s) => (s.optionName ? `${s.name} · ${s.optionName}` : s.name)).filter(Boolean);
  const treatments =
    names.length > 1
      ? `<p class="cw-sub cw-bk-treats"><span class="cw-label">Treatments</span> <span ${M}>${escapeHtml(names.join(", "))}</span></p>`
      : "";
  const actions = actionsHTML(m, primary, o);
  const body =
    bookingHeroHTML(m, o, lede) +
    `<div class="cw-bk${primary ? " has-cta" : ""}" data-cw-qc="${BOOKING_DETAIL_QC}" data-cw-status="${escapeHtml(m.status)}">` +
    `<section class="cw-card cw-bk-card cw-bk-money" aria-label="This booking">` +
    (facts.length ? factsDlHTML(facts) : "") +
    treatments +
    actions +
    `</section>` +
    policyHTML(m, o) +
    `</div>`;
  return { title: treatmentOf(m), lede, body };
}

/** The skeleton for one booking: the facts card and the policy card, in place (the shell's head says "Your booking"). */
export function bookingSkeletonHTML(): string {
  const line = (w: string, h = 12) => `<span class="cw-skel cw-skel--line" style="width:${w};height:${h}px"></span>`;
  return (
    `<p class="cw-vh">Loading your booking…</p>` +
    `<div class="cw-bk" aria-hidden="true"><div class="cw-card cw-bk-card cw-bk-skel">` +
    `<div class="cw-bk-skel__facts">${line("70%", 18)}${line("55%", 18)}${line("40%", 18)}${line("60%", 18)}</div>` +
    `${line("44%", 44)}</div>` +
    `<span class="cw-skel cw-skel--card" style="height:180px"></span></div>`
  );
}

/** The whole page, in the portal shell. Kept for hosts and tests that render it server-side. */
export function bookingDetailHTML(
  m: BookingDetailModel,
  o: BookingRenderOptions = {},
  shell: { emailMasked?: string; memberName?: string } = {},
): string {
  const parts = bookingViewParts(m, o);
  return portalShellHTML({
    view: "booking",
    title: parts.title,
    lede: parts.lede,
    body: parts.body,
    emailMasked: shell.emailMasked ?? "",
    memberName: shell.memberName,
  });
}
