/**
 * What happens when a member presses one of the buttons on their booking.
 *
 * Split in two on purpose. The decisions — which request, what to say before
 * it, what to say after — are pure functions here, exercised by node --test
 * with no DOM. browser.ts owns only the listener and the innerHTML.
 *
 * The rule the whole file turns on: **a member is never charged, and never
 * loses a booking, without being told first.** `cancelIsFree` decides whether
 * we read the preview before asking, and the preview's own numbers go in the
 * question — never a bare "Are you sure?", and never our guess at the fee.
 */
import type { BookingActions } from "./bookingDetail.js";
import type { PointsCancelLine } from "./circlePointsCancel.js";

const PROXY = "/api/auth/proxy";

export type PortalActionName =
  | "confirm"
  | "cancel"
  | "reschedule"
  | "pay"
  | "rebook"
  | "membership-pause"
  | "membership-resume";

export interface ProxyCall {
  path: string;
  method: "GET" | "POST" | "PATCH" | "DELETE" | "PUT";
  body?: unknown;
}

/* ── The requests ──────────────────────────────────────────────────────── */

export const confirmCall = (id: string): ProxyCall => ({
  path: `${PROXY}/client/booking/appointments/${encodeURIComponent(id)}/confirm`,
  method: "POST",
});

export const cancellationPreviewCall = (id: string): ProxyCall => ({
  path: `${PROXY}/client/booking/appointments/${encodeURIComponent(id)}/cancellation-preview`,
  method: "GET",
});

/**
 * `acceptFee` is the member's answer to the preview, not a default.
 *
 * The server refuses a fee-bearing cancel with 409 FEE_CONSENT_REQUIRED unless
 * it is set, which is the behaviour we want: if this flag were ever sent
 * without asking, the refusal that protects the member would be gone and the
 * card would be charged on a single tap.
 */
export const cancelCall = (id: string, acceptFee: boolean): ProxyCall => ({
  path: `${PROXY}/client/booking/appointments/${encodeURIComponent(id)}`,
  method: "DELETE",
  body: { acceptFee },
});

export const rescheduleCall = (
  id: string,
  startTimeIso: string,
  opts: { staffId?: string | null; acceptLateFee?: boolean } = {},
): ProxyCall => ({
  path: `${PROXY}/client/booking/appointments/${encodeURIComponent(id)}/reschedule`,
  method: "PATCH",
  body: {
    startTime: startTimeIso,
    ...(opts.staffId ? { staffIds: [opts.staffId] } : {}),
    ...(opts.acceptLateFee ? { acceptLateFee: true } : {}),
    freeTimesOnly: true,
  },
});

/**
 * Settle an outstanding balance.
 *
 * `returnOrigin` is this brand site, so Stripe sends the member back to the
 * booking they paid for rather than to the CarismaSoft app host. The server
 * looks it up in its registered-origin map and takes the host from THAT, so
 * this is a request for a destination, never an instruction — and a site that
 * is not registered simply lands on the old default.
 */
export const payBalanceCall = (id: string, returnOrigin?: string | null): ProxyCall => ({
  path: `${PROXY}/client/booking/appointments/${encodeURIComponent(id)}/pay-balance`,
  method: "POST",
  body: returnOrigin ? { returnOrigin } : {},
});

/**
 * Pay what is still owed on a package. The server mints the amount from the
 * package itself; the body names only where Stripe should send the member back
 * (checked against the server's registered-origin map, like `payBalanceCall`).
 */
export const packagePayCall = (id: string, origin?: string | null): ProxyCall => ({
  path: `${PROXY}/client/packages/${encodeURIComponent(id)}/pay-balance`,
  method: "POST",
  body: origin ? { origin } : {},
});

/** The return page's settle-now read of the package Checkout Stripe sent the member back from. */
export const packagePayConfirmCall = (id: string, sessionId: string): ProxyCall => ({
  path: `${PROXY}/client/packages/${encodeURIComponent(id)}/pay-balance/confirm`,
  method: "POST",
  body: { sessionId },
});

/**
 * Pay an open membership invoice (hosted Stripe Checkout). Like a package, the
 * server mints the amount from the invoice; the body only names where Stripe
 * should send the member back, checked against the registered-origin map.
 */
export const invoicePayCall = (id: string, origin?: string | null): ProxyCall => ({
  path: `${PROXY}/client/membership/invoices/${encodeURIComponent(id)}/pay`,
  method: "POST",
  body: origin ? { origin } : {},
});

/** The Payments page's settle-now read of the invoice Checkout Stripe sent the member back from. */
export const invoicePayConfirmCall = (id: string, sessionId: string): ProxyCall => ({
  path: `${PROXY}/client/membership/invoices/${encodeURIComponent(id)}/pay/confirm`,
  method: "POST",
  body: { sessionId },
});

/** `?invoice_paid=<id>&session_id=cs_...` -> what to confirm, or null. Shape-checked: anyone can type a URL. */
export function invoiceReturnFrom(search: string): { invoiceId: string; sessionId: string } | null {
  let q: URLSearchParams;
  try {
    q = new URLSearchParams(search || "");
  } catch {
    return null;
  }
  const invoiceId = q.get("invoice_paid") || "";
  const sessionId = q.get("session_id") || "";
  if (!/^[0-9a-fA-F-]{36}$/.test(invoiceId) || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) return null;
  return { invoiceId, sessionId };
}

/**
 * The customer-facing sentence in a CarismaSoft error body, or null.
 *
 * The error middleware sends `{ error: "<sentence>", code }` — the sentence is
 * a plain string under `error`; older and success-envelope shapes carry
 * `message` or `error.message`. Codes (`MEMBER_PAUSE_CLOSED`) and Joi messages
 * (they quote a field path) are never a sentence and read as null.
 */
function serverSentence(body: unknown): string | null {
  const envelope = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const err = envelope.error;
  const msg =
    envelope.message ??
    (typeof err === "string" ? err : (err as Record<string, unknown> | undefined)?.message);
  return typeof msg === "string" && msg && !/^[A-Z_]+$/.test(msg) && !msg.includes('"') ? msg : null;
}

/**
 * Why a statement Pay now could not open Stripe, in the member's words. The
 * server's own sentence wins; a bare code never reaches the page, and a 409
 * here is never "that time was taken" (nothing is being booked).
 */
export function statementPayFailureMessage(body: unknown, status: number): string {
  const msg = serverSentence(body);
  if (msg) return msg;
  if (status === 409) return "This one can't be paid online yet. The team can take it at your next visit.";
  if (status === 401) return "Please sign in again to pay.";
  return "We couldn't open the payment just now. Please try again in a moment.";
}

/**
 * `?paid=package&pkg=<id>&session_id=cs_…` → what to confirm, or null. Both
 * are shape-checked: they came in on a URL anyone can type.
 */
export function packageReturnFrom(search: string): { packageId: string; sessionId: string } | null {
  let q: URLSearchParams;
  try {
    q = new URLSearchParams(search || "");
  } catch {
    return null;
  }
  if (q.get("paid") !== "package") return null;
  const packageId = q.get("pkg") || "";
  const sessionId = q.get("session_id") || "";
  if (!/^[0-9a-fA-F-]{36}$/.test(packageId) || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(sessionId)) return null;
  return { packageId, sessionId };
}

/**
 * Book one session against a package the member owns.
 *
 * `paymentType: "PACKAGE"` + `clientPackageId`: the server turns the line into
 * a reservation on the package and takes no card. It refuses (409) a session
 * that is not paid for yet, a time someone else just took, or a treatment the
 * package does not cover — the member is never charged here.
 */
export const packageBookCall = (opts: {
  brandId: string;
  clientPackageId: string;
  serviceId: string;
  serviceOptionId: string | null;
  brandLocationId: string;
  startTime: string;
  origin?: string | null;
}): ProxyCall => ({
  path: `${PROXY}/client/booking/checkout`,
  method: "POST",
  body: {
    brandId: opts.brandId,
    paymentType: "PACKAGE",
    clientPackageId: opts.clientPackageId,
    participants: [
      {
        isPrimary: true,
        services: [
          {
            serviceId: opts.serviceId,
            ...(opts.serviceOptionId ? { serviceOptionId: opts.serviceOptionId } : {}),
            brandLocationId: opts.brandLocationId,
            startTime: opts.startTime,
          },
        ],
      },
    ],
    ...(opts.origin ? { origin: opts.origin } : {}),
  },
});

export const slotsCall = (opts: {
  brandLocationId: string;
  date: string;
  serviceId?: string | null;
  durationMins?: number | null;
  /** The therapist already on the visit. Absent asks the whole qualified pool. */
  staffId?: string | null;
  /** This visit, so its own hour is not treated as taken. */
  excludeAppointmentId?: string | null;
}): ProxyCall => {
  const q = new URLSearchParams();
  q.set("brandLocationId", opts.brandLocationId);
  q.set("date", opts.date);
  if (opts.serviceId) q.set("serviceId", opts.serviceId);
  if (opts.durationMins) q.set("durationMinutes", String(opts.durationMins));
  if (opts.staffId) q.set("staffIds", opts.staffId);
  if (opts.excludeAppointmentId) q.set("excludeAppointmentId", opts.excludeAppointmentId);
  return { path: `${PROXY}/client/booking/slots?${q.toString()}`, method: "GET" };
};

export function readStaffList(body: unknown): Array<{ id: string; name: string }> {
  const envelope = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const inner = envelope.data && typeof envelope.data === "object" ? (envelope.data as Record<string, unknown>) : envelope;
  const list = Array.isArray(inner.staff) ? inner.staff : Array.isArray(inner) ? inner : [];
  return list.flatMap((row) => {
    if (!row || typeof row !== "object") return [];
    const o = row as Record<string, unknown>;
    const id = typeof o.id === "string" ? o.id : "";
    const name = [o.firstName, o.lastName].filter((p) => typeof p === "string" && p).join(" ");
    return id && name ? [{ id, name }] : [];
  });
}

/** People who can perform this treatment at this hotel. The member picks. */
export const staffCall = (opts: { brandLocationId: string; serviceId: string }): ProxyCall => {
  const q = new URLSearchParams();
  q.set("brandLocationId", opts.brandLocationId);
  q.set("serviceId", opts.serviceId);
  return { path: `${PROXY}/client/booking/staff?${q.toString()}`, method: "GET" };
};

/* ── Carisma Circle profile (W4, backend B4) ───────────────────────────── */

export const circleComfortReadCall = (): ProxyCall => ({ path: `${PROXY}/client/loyalty/comfort`, method: "GET" });
export const circleBirthdayReadCall = (): ProxyCall => ({ path: `${PROXY}/client/loyalty/birthday`, method: "GET" });
export const circleWhatsappReadCall = (): ProxyCall => ({ path: `${PROXY}/client/loyalty/whatsapp-updates`, method: "GET" });
/** The changed comfort choices only (a key left out is unchanged on the server). */
export const circleComfortCall = (changes: Partial<Record<"pressure" | "oils" | "music" | "roomTemperature", string>>): ProxyCall => ({
  path: `${PROXY}/client/loyalty/comfort`,
  method: "PUT",
  body: { ...changes },
});
/** Day + month only: a year is never sent (the server refuses one). */
export const circleBirthdayCall = (day: number, month: number): ProxyCall => ({
  path: `${PROXY}/client/loyalty/birthday`,
  method: "PUT",
  body: { day, month },
});
/** The WhatsApp booking-updates SERVICE opt-in (never marketing consent). */
export const circleWhatsappCall = (optedIn: boolean): ProxyCall => ({
  path: `${PROXY}/client/loyalty/whatsapp-updates`,
  method: "PUT",
  body: { optedIn },
});

/* ── Carisma Circle membership + offers (W3, backend B3b) ──────────────── */

/** What leaving would forfeit, for the confirm sheet (read before any leave is offered). */
export const circleLeavePreviewCall = (): ProxyCall => ({ path: `${PROXY}/client/loyalty/leave`, method: "GET" });
/** Leave Carisma Circle. Only ever sent from the sheet's explicit confirm. */
export const circleLeaveCall = (): ProxyCall => ({ path: `${PROXY}/client/loyalty/leave`, method: "POST", body: { confirm: true } });
/** Rejoin: a fresh start at the first level (nothing forfeited comes back). */
export const circleRejoinCall = (): ProxyCall => ({ path: `${PROXY}/client/loyalty/rejoin`, method: "POST", body: {} });
/** Circle v2: the Instagram follow award, fired on the tap that opens the brand's profile (BE-1 §9.7). */
export const circleInstagramCall = (brandId: string): ProxyCall => ({ path: `${PROXY}/client/loyalty/actions/instagram`, method: "POST", body: { brandId } });
/** Circle v2: the points (or free Spa day) that paid these bookings and the server's cancel verdict (BE-2 §6). */
export const circlePointsBookingsCall = (appointmentIds: readonly string[]): ProxyCall => ({
  path: `${PROXY}/client/loyalty/points-bookings?appointmentIds=${appointmentIds.map((id) => encodeURIComponent(id)).join(",")}`,
  method: "GET",
});
/**
 * One "Offers and reminders" box = all three brands: `brandId` is left out on
 * purpose (B3b: omitted = Carisma Spa, Aesthetics and Slimming together).
 */
export const circleOffersCall = (channel: "email" | "whatsapp", on: boolean): ProxyCall => ({
  path: `${PROXY}/client/loyalty/preferences`,
  method: "PATCH",
  body: channel === "email" ? { offersEmail: on } : { offersWhatsapp: on },
});

export const membershipCall = (id: string, verb: "pause" | "resume"): ProxyCall => ({
  path: `${PROXY}/client/membership/${encodeURIComponent(id)}/${verb}`,
  method: "POST",
});

/* ── What we say before doing it ───────────────────────────────────────── */

export interface CancellationPreview {
  kind: string;
  feeAmount: number;
  forfeitAmount: number;
  chargeAmount: number;
  cardLast4: string | null;
  policyText: string;
  refundAmount: number;
}

export function readCancellationPreview(body: unknown): CancellationPreview {
  const envelope = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const inner = (
    "data" in envelope && envelope.data !== null && typeof envelope.data === "object"
      ? envelope.data
      : envelope
  ) as Record<string, unknown>;
  const o = inner && typeof inner === "object" ? inner : {};
  const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const sum = (...v: unknown[]) => Math.round(v.reduce((t: number, x) => t + n(x), 0) * 100) / 100;
  return {
    kind: typeof o.kind === "string" ? o.kind : "",
    feeAmount: n(o.feeAmount),
    // "Half of what you paid" covers every way of paying: the server splits the kept and returned shares by card,
    // wallet credit and membership balance, so all three are read. Absent on an older answer = 0.
    forfeitAmount: sum(o.forfeitAmount, o.creditKeep, o.storedValueKeep),
    chargeAmount: n(o.chargeAmount),
    cardLast4: typeof o.cardLast4 === "string" ? o.cardLast4 : null,
    policyText: typeof o.policyText === "string" ? o.policyText : "",
    refundAmount: sum(o.refundAmount, o.creditRefund, o.storedValueRefund),
  };
}

/**
 * Appointment cancellation policy (Mert, 26 Dec 2026): more than 24 hours before, everything back; within 24 hours,
 * half of what they PAID (deposit or full price alike); a no-show, nothing. Never a charge on top. The server's own
 * policy sentence (`policyText`) says the same.
 */
export const LATE_CANCEL_SENTENCE = "Cancel within 24 hours of your appointment and we refund half of what you paid.";

/** Beside the buttons inside 24 hours: the cancel rule, and that a move is not a cancel. */
export const LATE_WINDOW_SENTENCE = `${LATE_CANCEL_SENTENCE} If you move it instead, what you paid moves with it.`;

/**
 * In the move sheet inside 24 hours, before they confirm. The move itself keeps nothing. The server then counts a later
 * cancel as "within 24 hours" (`k22.ts`), a rule Mert has not confirmed and Slimming's terms 18.9 word differently: so
 * this warns, promises no rule, and the cancel sheet shows the server's exact figures.
 */
export const LATE_MOVE_NOTE =
  "What you paid moves with your appointment. If you cancel it later, you may get back only half of what you paid. We'll show you the exact amount before you decide.";

/** Money is kept although the visit is more than 24 hours away: only an earlier late change does that. */
export const CHANGED_LATE_SENTENCE =
  "This booking was changed less than 24 hours before its earlier time, so part of what you paid is kept.";

/** Why the server keeps money on a cancel now, by the visit's own clock. */
function keptBecause(startIso: string, now: number): string {
  const ms = Date.parse(startIso) - now;
  return Number.isFinite(ms) && ms >= 24 * 3_600_000 ? CHANGED_LATE_SENTENCE : LATE_CANCEL_SENTENCE;
}

const money = (n: number): string => {
  try {
    return new Intl.NumberFormat("en-MT", { style: "currency", currency: "EUR" }).format(n);
  } catch {
    return `€${n.toFixed(2)}`;
  }
};

/**
 * The question put to the member before a cancellation.
 *
 * Every figure comes from the server's preview. Nothing here computes a fee,
 * a percentage or a deposit — the till's arithmetic and this sentence must be
 * the same arithmetic, and the only way to guarantee that is not to do it
 * twice. `autoCharge` is true on every Carisma brand, so when a card is on
 * file the money really does move: the sentence says so in those words.
 */
export function cancelQuestion(p: CancellationPreview): string {
  const lines = ["Cancel this booking?"];
  if (p.chargeAmount > 0) {
    lines.push(
      p.cardLast4
        ? `We'll charge ${money(p.chargeAmount)} to the card ending ${p.cardLast4}.`
        : `A charge of ${money(p.chargeAmount)} applies.`,
    );
  }
  if (p.forfeitAmount > 0) {
    lines.push(
      p.refundAmount > 0
        ? `${money(p.refundAmount)} comes back. ${money(p.forfeitAmount)} is kept.`
        : `${money(p.forfeitAmount)} is kept.`,
    );
  }
  if (p.chargeAmount <= 0 && p.forfeitAmount <= 0) {
    lines.push("There's nothing to pay.");
  }
  if (p.policyText) lines.push(p.policyText);
  return lines.join("\n\n");
}

/**
 * What the booking's own `cancelIsFree` flag says. A hint only: it is as old as the page and does not know about an
 * earlier late change, so the account's own pages and cancel sheet always go by the cancellation preview.
 */
export function needsPreview(actions: Pick<BookingActions, "cancelIsFree"> | null | undefined): boolean {
  return actions?.cancelIsFree !== true;
}

/* ── What we say when it fails ─────────────────────────────────────────── */

/**
 * The server's own sentence, or a safe one.
 *
 * CarismaSoft's client errors are written for customers — "This appointment
 * can only be rescheduled online at least 24 hours in advance. Please contact
 * us directly." — so showing them beats inventing a generic apology. What we
 * never show is a status code, a field path or a Joi message.
 */
export function messageFromError(body: unknown, status: number, fallback: string): string {
  const msg = serverSentence(body);
  if (msg) return msg;
  if (status === 409) return "That time has just been taken. Please pick another.";
  // Only a 401 means the session is gone. A 403 is the server saying no to a
  // signed-in member; telling them to sign in again sends them round in a loop.
  if (status === 401) return "Please sign in again to change this booking.";
  return fallback;
}

/** The cancel was refused because money would be kept: the sheet has just been redrawn with the figures as of now. */
export const KEEPS_NOW_ALERT = "Cancelling now keeps part of what you paid. Please check the amount, then decide.";
/** The same refusal, and the figures could not be read either. */
export const KEEPS_UNREAD_ALERT =
  "Cancelling now keeps part of what you paid, and we couldn't read how much. Nothing has been cancelled. Try again in a moment, or call us.";

/** Any other refusal of a cancel, in the server's words. Never the "that time has just been taken" line. */
export const cancelRefusalText = (body: unknown, status: number, fallback: string): string =>
  messageFromError(body, status === 409 ? 400 : status, fallback);

/* ── The cancel sheet, from the server's own figures ───────────────────── */

export interface CancelSummary {
  /** The label over the figure — "Cancellation fee", "Free to cancel" — or null when unknown. */
  headline: string | null;
  /** The figure itself, formatted; null when there is none to show. */
  amount: string | null;
  tone: "ok" | "warn" | "neutral";
  /** Plain sentences, in reading order. */
  lines: string[];
  policyText: string;
  /** The destructive button's words: "Cancel booking" or "Cancel booking and pay €60.00". */
  confirmLabel: string;
  /**
   * Sent as `acceptFee`. True ONLY when the sheet showed the member a figure
   * they are agreeing to lose. Unknown is false: the server then refuses a
   * fee-bearing cancel (409) rather than charging on a guess.
   */
  acceptFee: boolean;
}

/**
 * What the cancel sheet says. `preview` is the server's `cancellation-preview`. When it could not be read we say so
 * instead of implying it is free (`free` is for a caller that has no preview to read; the account's sheet has one).
 * `startIso` picks the reason shown when money is kept.
 */
export function cancelSummary(
  preview: CancellationPreview | null,
  free: boolean,
  fallbackPolicy = "",
  points?: PointsCancelLine | null,
  startIso = "",
): CancelSummary {
  const money = moneyCancelSummary(preview, free, fallbackPolicy, startIso);
  return points ? withPointsLine(money, points) : money;
}

/**
 * Carisma Circle v2: the points (or free Spa day) that paid this booking, on the sheet. Points that come back are
 * said beside the money summary; points that are lost — or a verdict we do not have — never sit under a "Free to
 * cancel" headline. A money fee keeps its own headline, figure and `acceptFee` (the points need no consent flag:
 * the server applies its own verdict).
 */
function withPointsLine(s: CancelSummary, p: PointsCancelLine): CancelSummary {
  const freeHead = s.headline === "Free to cancel";
  const moneyLines = s.lines.filter((l) => l !== NOTHING_TO_PAY);
  if (p.back === true) {
    return { ...s, lines: [...p.lines, ...s.lines] };
  }
  if (p.back === false) {
    if (!freeHead && s.headline) return { ...s, lines: [...s.lines, ...p.lines] };
    return {
      ...s,
      headline: "Points lost if you cancel now",
      amount: p.lostPoints !== null ? pointsCountText(p.lostPoints) : null,
      tone: "warn",
      lines: [...p.lines, ...moneyLines],
    };
  }
  // Not known: say so, and never "Free to cancel".
  return {
    ...s,
    headline: freeHead ? null : s.headline,
    amount: freeHead ? null : s.amount,
    tone: freeHead ? "neutral" : s.tone,
    lines: [...s.lines, p.failed ? POINTS_NOT_READ : POINTS_NOT_CHECKED],
  };
}

/** "There's nothing to pay." — about money only. */
const NOTHING_TO_PAY = "There's nothing to pay.";
/** A points booking whose verdict the server did not send. */
export const POINTS_NOT_CHECKED = "We couldn't check what happens to the points on this booking just now.";
/** Circle is live, but the points read gave no answer (we do not know whether points paid this booking). */
export const POINTS_NOT_READ = "We couldn't check your Carisma credit just now, so we can't say whether cancelling affects it.";

function pointsCountText(n: number): string {
  const v = Math.max(0, Math.round(n));
  return `${v.toLocaleString("en-GB")} point${v === 1 ? "" : "s"}`;
}

function moneyCancelSummary(preview: CancellationPreview | null, free: boolean, fallbackPolicy = "", startIso = ""): CancelSummary {
  const policyText = (preview && preview.policyText) || fallbackPolicy || "";
  if (free && !preview) {
    return {
      headline: "Free to cancel",
      amount: null,
      tone: "ok",
      lines: ["There's nothing to pay."],
      policyText,
      confirmLabel: "Cancel booking",
      acceptFee: false,
    };
  }
  if (!preview) {
    return {
      headline: null,
      amount: null,
      tone: "neutral",
      lines: ["We couldn't check how much you'd get back just now. If we'd keep part of what you paid, we'll tell you before anything is cancelled."],
      policyText,
      confirmLabel: "Cancel booking",
      acceptFee: false,
    };
  }
  const lines: string[] = [];
  if (preview.chargeAmount > 0) {
    lines.push(
      preview.cardLast4
        ? `We'll charge ${money(preview.chargeAmount)} to the card ending ${preview.cardLast4}.`
        : `A charge of ${money(preview.chargeAmount)} applies.`,
    );
  }
  if (preview.forfeitAmount > 0) {
    lines.unshift(keptBecause(startIso, Date.now()));
    lines.push(
      preview.refundAmount > 0
        ? `${money(preview.refundAmount)} comes back. ${money(preview.forfeitAmount)} is kept.`
        : `${money(preview.forfeitAmount)} is kept.`,
    );
  }
  if (preview.chargeAmount <= 0 && preview.forfeitAmount <= 0) {
    return {
      headline: "Free to cancel",
      amount: null,
      tone: "ok",
      lines: ["There's nothing to pay."],
      policyText,
      confirmLabel: "Cancel booking",
      acceptFee: false,
    };
  }
  return {
    headline: preview.chargeAmount > 0 ? "Cancellation fee" : "Kept from what you've paid",
    amount: money(preview.chargeAmount > 0 ? preview.chargeAmount : preview.forfeitAmount),
    tone: "warn",
    lines,
    policyText,
    confirmLabel: preview.chargeAmount > 0 ? `Cancel booking and pay ${money(preview.chargeAmount)}` : "Cancel booking",
    acceptFee: true,
  };
}

/* ── Wallet passes ─────────────────────────────────────────────────────── */

export const walletAvailabilityCall = (): ProxyCall => ({
  path: `${PROXY}/client/wallet/availability`,
  method: "GET",
});

/** Answers `{ url }` — a signed pass download (Apple) or a save link (Google). */
export const walletPassCall = (id: string, which: "apple" | "google"): ProxyCall => ({
  path: `${PROXY}/client/wallet/appointments/${encodeURIComponent(id)}/${which}`,
  method: "GET",
});

/** Circle v2 (ADDENDUM KIT-4): the member's own Circle card. Answers `{ url }` like the other passes. */
export const circleWalletCardCall = (which: "apple" | "google"): ProxyCall => ({
  path: `${PROXY}/client/wallet/circle/${which}`,
  method: "GET",
});

/** `{ apple, google }` from the availability read; anything else is "no". */
export function readWalletAvailability(body: unknown): { apple: boolean; google: boolean } {
  const envelope = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const inner = (
    "data" in envelope && envelope.data !== null && typeof envelope.data === "object" ? envelope.data : envelope
  ) as Record<string, unknown>;
  return { apple: inner?.apple === true, google: inner?.google === true };
}

/* ── Package: pay now / book now ───────────────────────────────────────── */

/** The Stripe Checkout URL out of a pay-balance answer, or "" (https only). */
export function readCheckoutUrl(body: unknown): string {
  const data = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const inner = (data.data && typeof data.data === "object" ? data.data : data) as Record<string, unknown>;
  const url = typeof inner.checkoutUrl === "string" ? inner.checkoutUrl : "";
  return /^https:\/\//.test(url) ? url : "";
}

/**
 * The appointment a package booking made, from the checkout answer. The
 * member checkout has answered in more than one shape over time, so every one
 * it has used is read; "" when none carries an id (the booking still stands —
 * the page re-reads and the bookings list shows it).
 */
export function readBookedAppointmentId(body: unknown): string {
  const data = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const inner = (data.data && typeof data.data === "object" ? data.data : data) as Record<string, unknown>;
  const direct = inner.appointmentId ?? (inner.appointment as Record<string, unknown> | undefined)?.id;
  if (typeof direct === "string" && direct) return direct;
  const list = Array.isArray(inner.appointments)
    ? inner.appointments
    : Array.isArray(inner.appointmentIds)
      ? inner.appointmentIds
      : [];
  const first = list[0];
  if (typeof first === "string") return first;
  if (first && typeof first === "object" && typeof (first as Record<string, unknown>).id === "string") {
    return (first as Record<string, unknown>).id as string;
  }
  return "";
}

/** The error code on a refusal ("PACKAGE_SESSION_LOCKED"), or "". */
export function errorCodeOf(body: unknown): string {
  const envelope = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const code = envelope.code ?? (envelope.error as Record<string, unknown> | undefined)?.code;
  return typeof code === "string" ? code : "";
}

/** What to say when a package booking is refused. */
export function packageBookFailureMessage(body: unknown, status: number, fallback: string): string {
  const code = errorCodeOf(body);
  if (code === "PACKAGE_SESSION_LOCKED") return "Your next session unlocks once it's paid. Pay now, then book.";
  if (code === "PACKAGE_EXHAUSTED" || code === "PACKAGE_NO_SESSIONS") return "There are no sessions left on this package.";
  if (code === "PACKAGE_EXPIRED" || code === "PACKAGE_NOT_ACTIVE") return "This package can't be used any more. Please call us.";
  return messageFromError(body, status, fallback);
}

/**
 * A 409 that is about the TIME (someone took it), not about the package or the
 * member. Only a refusal that names no code, or a slot/availability code, reads
 * as "someone just took it"; anything else (the member's own overlapping
 * booking, a package refusal) is said in the server's own words.
 */
export function isTakenTimeRefusal(body: unknown, status: number): boolean {
  if (status !== 409) return false;
  const code = errorCodeOf(body);
  return !code || /SLOT|TAKEN|UNAVAILABLE|NOT_AVAILABLE|STAFF_BUSY|NO_STAFF/.test(code);
}
