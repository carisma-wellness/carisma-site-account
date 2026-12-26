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
export type PortalActionName = "confirm" | "cancel" | "reschedule" | "pay" | "rebook" | "membership-pause" | "membership-resume";
export interface ProxyCall {
    path: string;
    method: "GET" | "POST" | "PATCH" | "DELETE" | "PUT";
    body?: unknown;
}
export declare const confirmCall: (id: string) => ProxyCall;
export declare const cancellationPreviewCall: (id: string) => ProxyCall;
/**
 * `acceptFee` is the member's answer to the preview, not a default.
 *
 * The server refuses a fee-bearing cancel with 409 FEE_CONSENT_REQUIRED unless
 * it is set, which is the behaviour we want: if this flag were ever sent
 * without asking, the refusal that protects the member would be gone and the
 * card would be charged on a single tap.
 */
export declare const cancelCall: (id: string, acceptFee: boolean) => ProxyCall;
export declare const rescheduleCall: (id: string, startTimeIso: string, opts?: {
    staffId?: string | null;
    acceptLateFee?: boolean;
}) => ProxyCall;
/**
 * Settle an outstanding balance.
 *
 * `returnOrigin` is this brand site, so Stripe sends the member back to the
 * booking they paid for rather than to the CarismaSoft app host. The server
 * looks it up in its registered-origin map and takes the host from THAT, so
 * this is a request for a destination, never an instruction — and a site that
 * is not registered simply lands on the old default.
 */
export declare const payBalanceCall: (id: string, returnOrigin?: string | null) => ProxyCall;
/**
 * Pay what is still owed on a package. The server mints the amount from the
 * package itself; the body names only where Stripe should send the member back
 * (checked against the server's registered-origin map, like `payBalanceCall`).
 */
export declare const packagePayCall: (id: string, origin?: string | null) => ProxyCall;
/** The return page's settle-now read of the package Checkout Stripe sent the member back from. */
export declare const packagePayConfirmCall: (id: string, sessionId: string) => ProxyCall;
/**
 * Pay an open membership invoice (hosted Stripe Checkout). Like a package, the
 * server mints the amount from the invoice; the body only names where Stripe
 * should send the member back, checked against the registered-origin map.
 */
export declare const invoicePayCall: (id: string, origin?: string | null) => ProxyCall;
/** The Payments page's settle-now read of the invoice Checkout Stripe sent the member back from. */
export declare const invoicePayConfirmCall: (id: string, sessionId: string) => ProxyCall;
/** `?invoice_paid=<id>&session_id=cs_...` -> what to confirm, or null. Shape-checked: anyone can type a URL. */
export declare function invoiceReturnFrom(search: string): {
    invoiceId: string;
    sessionId: string;
} | null;
/**
 * Why a statement Pay now could not open Stripe, in the member's words. The
 * server's own sentence wins; a bare code never reaches the page, and a 409
 * here is never "that time was taken" (nothing is being booked).
 */
export declare function statementPayFailureMessage(body: unknown, status: number): string;
/**
 * `?paid=package&pkg=<id>&session_id=cs_…` → what to confirm, or null. Both
 * are shape-checked: they came in on a URL anyone can type.
 */
export declare function packageReturnFrom(search: string): {
    packageId: string;
    sessionId: string;
} | null;
/**
 * Book one session against a package the member owns.
 *
 * `paymentType: "PACKAGE"` + `clientPackageId`: the server turns the line into
 * a reservation on the package and takes no card. It refuses (409) a session
 * that is not paid for yet, a time someone else just took, or a treatment the
 * package does not cover — the member is never charged here.
 */
export declare const packageBookCall: (opts: {
    brandId: string;
    clientPackageId: string;
    serviceId: string;
    serviceOptionId: string | null;
    brandLocationId: string;
    startTime: string;
    origin?: string | null;
}) => ProxyCall;
export declare const slotsCall: (opts: {
    brandLocationId: string;
    date: string;
    serviceId?: string | null;
    durationMins?: number | null;
    /** The therapist already on the visit. Absent asks the whole qualified pool. */
    staffId?: string | null;
    /** This visit, so its own hour is not treated as taken. */
    excludeAppointmentId?: string | null;
}) => ProxyCall;
export declare function readStaffList(body: unknown): Array<{
    id: string;
    name: string;
}>;
/** People who can perform this treatment at this hotel. The member picks. */
export declare const staffCall: (opts: {
    brandLocationId: string;
    serviceId: string;
}) => ProxyCall;
export declare const circleComfortReadCall: () => ProxyCall;
export declare const circleBirthdayReadCall: () => ProxyCall;
export declare const circleWhatsappReadCall: () => ProxyCall;
/** The changed comfort choices only (a key left out is unchanged on the server). */
export declare const circleComfortCall: (changes: Partial<Record<"pressure" | "oils" | "music" | "roomTemperature", string>>) => ProxyCall;
/** Day + month only: a year is never sent (the server refuses one). */
export declare const circleBirthdayCall: (day: number, month: number) => ProxyCall;
/** The WhatsApp booking-updates SERVICE opt-in (never marketing consent). */
export declare const circleWhatsappCall: (optedIn: boolean) => ProxyCall;
/** What leaving would forfeit, for the confirm sheet (read before any leave is offered). */
export declare const circleLeavePreviewCall: () => ProxyCall;
/** Leave Carisma Circle. Only ever sent from the sheet's explicit confirm. */
export declare const circleLeaveCall: () => ProxyCall;
/** Rejoin: a fresh start at the first level (nothing forfeited comes back). */
export declare const circleRejoinCall: () => ProxyCall;
/** Circle v2: the Instagram follow award, fired on the tap that opens the brand's profile (BE-1 §9.7). */
export declare const circleInstagramCall: (brandId: string) => ProxyCall;
/** Circle v2: the points (or free Spa day) that paid these bookings and the server's cancel verdict (BE-2 §6). */
export declare const circlePointsBookingsCall: (appointmentIds: readonly string[]) => ProxyCall;
/**
 * One "Offers and reminders" box = all three brands: `brandId` is left out on
 * purpose (B3b: omitted = Carisma Spa, Aesthetics and Slimming together).
 */
export declare const circleOffersCall: (channel: "email" | "whatsapp", on: boolean) => ProxyCall;
export declare const membershipCall: (id: string, verb: "pause" | "resume") => ProxyCall;
export interface CancellationPreview {
    kind: string;
    feeAmount: number;
    forfeitAmount: number;
    chargeAmount: number;
    cardLast4: string | null;
    policyText: string;
    refundAmount: number;
}
export declare function readCancellationPreview(body: unknown): CancellationPreview;
/**
 * Appointment cancellation policy (Mert, 26 Dec 2026): more than 24 hours before, everything back; within 24 hours,
 * half of what they PAID (deposit or full price alike); a no-show, nothing. Never a charge on top. The server's own
 * policy sentence (`policyText`) says the same.
 */
export declare const LATE_CANCEL_SENTENCE = "Cancel within 24 hours of your appointment and we refund half of what you paid.";
/** Beside the buttons inside 24 hours: the cancel rule, and that a move is not a cancel. */
export declare const LATE_WINDOW_SENTENCE = "Cancel within 24 hours of your appointment and we refund half of what you paid. If you move it instead, what you paid moves with it.";
/**
 * In the move sheet inside 24 hours, before they confirm. The move itself keeps nothing. The server then counts a later
 * cancel as "within 24 hours" (`k22.ts`), a rule Mert has not confirmed and Slimming's terms 18.9 word differently: so
 * this warns, promises no rule, and the cancel sheet shows the server's exact figures.
 */
export declare const LATE_MOVE_NOTE = "What you paid moves with your appointment. If you cancel it later, you may get back only half of what you paid. We'll show you the exact amount before you decide.";
/** Money is kept although the visit is more than 24 hours away: only an earlier late change does that. */
export declare const CHANGED_LATE_SENTENCE = "This booking was changed less than 24 hours before its earlier time, so part of what you paid is kept.";
/**
 * The question put to the member before a cancellation.
 *
 * Every figure comes from the server's preview. Nothing here computes a fee,
 * a percentage or a deposit — the till's arithmetic and this sentence must be
 * the same arithmetic, and the only way to guarantee that is not to do it
 * twice. `autoCharge` is true on every Carisma brand, so when a card is on
 * file the money really does move: the sentence says so in those words.
 */
export declare function cancelQuestion(p: CancellationPreview): string;
/**
 * What the booking's own `cancelIsFree` flag says. A hint only: it is as old as the page and does not know about an
 * earlier late change, so the account's own pages and cancel sheet always go by the cancellation preview.
 */
export declare function needsPreview(actions: Pick<BookingActions, "cancelIsFree"> | null | undefined): boolean;
/**
 * The server's own sentence, or a safe one.
 *
 * CarismaSoft's client errors are written for customers — "This appointment
 * can only be rescheduled online at least 24 hours in advance. Please contact
 * us directly." — so showing them beats inventing a generic apology. What we
 * never show is a status code, a field path or a Joi message.
 */
export declare function messageFromError(body: unknown, status: number, fallback: string): string;
/** The cancel was refused because money would be kept: the sheet has just been redrawn with the figures as of now. */
export declare const KEEPS_NOW_ALERT = "Cancelling now keeps part of what you paid. Please check the amount, then decide.";
/** The same refusal, and the figures could not be read either. */
export declare const KEEPS_UNREAD_ALERT = "Cancelling now keeps part of what you paid, and we couldn't read how much. Nothing has been cancelled. Try again in a moment, or call us.";
/** Any other refusal of a cancel, in the server's words. Never the "that time has just been taken" line. */
export declare const cancelRefusalText: (body: unknown, status: number, fallback: string) => string;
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
export declare function cancelSummary(preview: CancellationPreview | null, free: boolean, fallbackPolicy?: string, points?: PointsCancelLine | null, startIso?: string): CancelSummary;
/** A points booking whose verdict the server did not send. */
export declare const POINTS_NOT_CHECKED = "We couldn't check what happens to the points on this booking just now.";
/** Circle is live, but the points read gave no answer (we do not know whether points paid this booking). */
export declare const POINTS_NOT_READ = "We couldn't check your Carisma credit just now, so we can't say whether cancelling affects it.";
export declare const walletAvailabilityCall: () => ProxyCall;
/** Answers `{ url }` — a signed pass download (Apple) or a save link (Google). */
export declare const walletPassCall: (id: string, which: "apple" | "google") => ProxyCall;
/** Circle v2 (ADDENDUM KIT-4): the member's own Circle card. Answers `{ url }` like the other passes. */
export declare const circleWalletCardCall: (which: "apple" | "google") => ProxyCall;
/** `{ apple, google }` from the availability read; anything else is "no". */
export declare function readWalletAvailability(body: unknown): {
    apple: boolean;
    google: boolean;
};
/** The Stripe Checkout URL out of a pay-balance answer, or "" (https only). */
export declare function readCheckoutUrl(body: unknown): string;
/**
 * The appointment a package booking made, from the checkout answer. The
 * member checkout has answered in more than one shape over time, so every one
 * it has used is read; "" when none carries an id (the booking still stands —
 * the page re-reads and the bookings list shows it).
 */
export declare function readBookedAppointmentId(body: unknown): string;
/** The error code on a refusal ("PACKAGE_SESSION_LOCKED"), or "". */
export declare function errorCodeOf(body: unknown): string;
/** What to say when a package booking is refused. */
export declare function packageBookFailureMessage(body: unknown, status: number, fallback: string): string;
/**
 * A 409 that is about the TIME (someone took it), not about the package or the
 * member. Only a refusal that names no code, or a slot/availability code, reads
 * as "someone just took it"; anything else (the member's own overlapping
 * booking, a package refusal) is said in the server's own words.
 */
export declare function isTakenTimeRefusal(body: unknown, status: number): boolean;
//# sourceMappingURL=portalActions.d.ts.map