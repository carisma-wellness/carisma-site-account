import { type CancellationPreview } from "./portalActions.js";
import type { PointsCancelLine } from "./circlePointsCancel.js";
export declare const BOOKING_DETAIL_QC = "account-booking-detail-20260922";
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
/**
 * The words a member reads for a machine status.
 *
 * PENDING is the one that matters: it is an unpaid hold created by a checkout
 * that never settled, and calling it "Booked" tells someone they have an
 * appointment they do not have.
 */
export declare function statusLabel(status: string): string;
/** Read the `actions` block, defaulting every capability to OFF when absent. */
export declare function readActions(raw: unknown): BookingActions;
export declare function buildBookingDetailModel(body: unknown, id: string): BookingDetailModel;
export declare function isActiveBooking(m: Pick<BookingDetailModel, "status">): boolean;
export interface BookingRenderOptions {
    /** This site's brand; the brand label shows only when the booking is another brand's. */
    siteBrand?: string;
    now?: Date;
    /** `/client/wallet/availability`. Absent = neither wallet is offered. */
    wallet?: {
        apple: boolean;
        google: boolean;
    } | null;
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
/**
 * The ONE primary: Pay > Reschedule > Confirm > Book again, from the server's
 * capabilities alone. Money owed outranks everything; moving is the CEO's ask.
 */
export declare function bookingPrimary(m: BookingDetailModel): BookingPrimary;
/** "Book again" goes to the treatment when we know it, on this brand's door. */
export declare function rebookHref(bookHref: string | undefined, serviceId: string | null): string;
/** What a balance is called, by what the visit became. */
export declare function dueLabel(status: string): string;
/** The treatment, for page titles and dialog titles. */
export declare function bookingTreatment(m: BookingDetailModel): string;
/**
 * The policy line that leads "Changing this booking" — server figures only.
 *
 * Carisma Circle v2: a booking paid with points (or a free Spa day) is €0 to the money engine, so its money words
 * alone would say "Free to cancel." while a late cancel loses every point on it. With `points` (the server's
 * verdict) the points sentence leads and no "Free to cancel" claim stands beside points that are lost or not
 * known; a fee or a kept deposit on the same booking is still said. In time, the server's own deadline follows.
 */
export declare function policyLead(m: BookingDetailModel, preview?: CancellationPreview | null, points?: PointsCancelLine | null): string;
export interface BookingViewParts {
    title: string;
    lede: string;
    body: string;
}
/**
 * The page, in the three pieces the shell takes. account-elevation: the body draws its own hero band, whose h1 IS
 * the treatment (so "focus the h1 after a change" lands on the right words) and which carries the back link; the
 * shell then draws no head. `title` / `lede` keep their meaning for hosts that read them.
 */
export declare function bookingViewParts(m: BookingDetailModel, o?: BookingRenderOptions): BookingViewParts;
/** The skeleton for one booking: the facts card and the policy card, in place (the shell's head says "Your booking"). */
export declare function bookingSkeletonHTML(): string;
/** The whole page, in the portal shell. Kept for hosts and tests that render it server-side. */
export declare function bookingDetailHTML(m: BookingDetailModel, o?: BookingRenderOptions, shell?: {
    emailMasked?: string;
    memberName?: string;
}): string;
//# sourceMappingURL=bookingDetail.d.ts.map