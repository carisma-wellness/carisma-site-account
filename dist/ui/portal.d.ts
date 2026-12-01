import { type PanelModel, type PanelVisit } from "./panel.js";
import { type BookingActions } from "./bookingDetail.js";
import { type WalletModel } from "./records.js";
export { PORTAL_QC, PORTAL_SECTIONS, sectionsFor, portalShellHTML } from "./shell.js";
export type PortalView = "home" | "bookings"
/** One booking, with its actions. The id comes from the URL, not the view. */
 | "booking" | "wallet" | "payments" | "documents" | "membership" | "refer"
/** Carisma Circle: credit, level, ways to earn, activity, rewards (circleRail sites only). */
 | "rewards" | "details";
/** What a read came back as. `failed` is never shown as `empty`. */
export type LoadState = "ok" | "empty" | "failed";
export type ChipTone = "ok" | "warn" | "bad" | "neutral";
export interface ApptCard {
    id: string;
    href: string;
    service: string;
    brand: string;
    /**
     * True only when the booking belongs to a different brand than this site. account-elevation D7: a booking ROW and
     * the next-visit card name the brand always; this flag still decides the booking page's brand label.
     */
    showBrand: boolean;
    venue: string;
    startIso: string;
    /** NaN when the start is not a parseable instant (an older fixture). */
    startMs: number;
    tile: {
        wk: string;
        day: string;
        mon: string;
    } | null;
    /** "10:00" or "10:00 – 11:00"; the raw start string when unparseable. */
    clock: string;
    /** "Thursday 24 September" */
    longDay: string;
    /** "Thu 24 Sept" */
    shortDay: string;
    status: string;
    chip: {
        label: string;
        tone: ChipTone;
    } | null;
    upcoming: boolean;
    /** The server's block, all-false when the row carried none. */
    actions: BookingActions;
    due: number;
    /** ADDENDUM BE-g / KIT-6 strict listing: the server marked every line of this booking as earning (missing = false). */
    circleEligible: boolean;
}
/** "+35627802062" → "+356 2780 2062"; anything else unchanged. */
export declare function formatPhone(raw: string): string;
/** The server's sentence, escaped, with every phone number made a tel: link. */
export declare function linkifyPhones(text: string): string;
/** One wire row → one card. Service/brand/venue come through the panel mapper, which knows every live shape. */
export declare function buildApptCard(row: Record<string, unknown>, bucket: "upcoming" | "past", siteBrand?: string): ApptCard;
/**
 * Upcoming soonest-first, past latest-first. An unparseable start sorts last
 * in both, so a malformed row never displaces a real next visit.
 */
export declare function buildApptCards(body: unknown, bucket: "upcoming" | "past", siteBrand?: string): ApptCard[];
/**
 * One booking as a ledger row (Bookings, Overview's "Also coming up"): date tile · brand (always, D7) · the
 * treatment as a link to its page (stretched over the row; the buttons sit above it) · time and place · status
 * chip and the server's actions. `pay: false` leaves Pay to "Needs you".
 */
export declare function apptCardHTML(c: ApptCard, o?: {
    pay?: boolean;
}): string;
export interface PortalModel extends PanelModel {
    view: PortalView;
    phone: string;
    past: PanelVisit[];
    firstName: string;
    /** This site's brand name, when the host said so. Decides the brand label on a card. */
    siteBrand: string;
    /** Where "book" goes on this brand. */
    bookHref: string;
    /** The host gave a booking door (`bookHref`): Bookings' hero carries the brand's Book button only then. */
    bookHrefGiven: boolean;
    /**
     * The mount's Refer a friend figures (`referLadder` per friend in cents, `referFriendOffer` the friend's offer):
     * Overview's Refer row words its headline from them through the referral.ts helpers. Absent = "Refer a friend".
     */
    referLadder: Array<{
        friend: number;
        cents: number;
    }> | null;
    referFriendOffer: unknown;
    /** A phone for the error block, when the host gave one. */
    contactPhone: string;
    upcomingCards: ApptCard[];
    pastCards: ApptCard[];
    upcomingState: LoadState;
    pastState: LoadState;
    wallet: WalletModel | null;
    now: Date;
    /** The rail lists Refer a friend (the site opted in). */
    referRail: boolean;
    /**
     * The site opted in to Carisma Circle. The rail row and the Overview slot
     * are drawn HIDDEN; browser.ts reveals them only when /client/loyalty/me
     * answers enabled:true. Off (the default) draws nothing at all.
     */
    circleRail: boolean;
    /** ADDENDUM KIT-6 `circlePlaces.overview` (default true): Overview's Circle slot. */
    circleOverview?: boolean;
    /** ADDENDUM KIT-6 `circlePlaces.rewards` (default true): Credit & rewards on the rail. */
    circleRewardsRail?: boolean;
}
/** `/account/bookings/<id>` — the local detail page, when the row has an id. */
export declare function bookingDetailHref(row: Record<string, unknown>): string;
export interface PortalExtra {
    past?: unknown;
    upcomingOverride?: unknown;
    upcomingState?: LoadState;
    pastState?: LoadState;
    wallet?: WalletModel | null;
    siteBrand?: string;
    bookHref?: string;
    contactPhone?: string;
    now?: Date;
    referRail?: boolean;
    /** The mount's `referLadder` / `referFriendOffer` (Overview's Refer row headline). */
    referLadder?: Array<{
        friend: number;
        cents: number;
    }> | null;
    referFriendOffer?: unknown;
    circleRail?: boolean;
    /** ADDENDUM KIT-6: the Overview place (default true). */
    circleOverview?: boolean;
    /** ADDENDUM KIT-6: the Credit & rewards place (default true). */
    circleRewardsRail?: boolean;
}
export declare function buildPortalModel(session: unknown, view: PortalView, extra?: PortalExtra): PortalModel;
/** The failed-read block. Never the empty state: "you have no bookings" is a lie when we could not ask. */
export declare function errorBlockHTML(what: string, phone?: string): string;
/** The skeleton for a view, painted before any read returns. */
export declare function skeletonHTML(view: PortalView): string;
/** The door to this brand's own booking, worded for the brand. */
export declare function bookCtaLabel(siteBrand: string): string;
/** "Good evening" on the Malta clock, never the handset's. */
export declare function greetingFor(now?: Date): string;
interface NeedRow {
    card: ApptCard;
    title: string;
    sub: string;
    action: string;
    label: string;
    calm: boolean;
}
/**
 * "Needs you": things the member can settle right now, one action each, at
 * most three. Every row exists because the SERVER put a capability on the
 * booking; the clock only decides whether a deadline is near enough to mention.
 */
export declare function needsYou(m: PortalModel, excludeId?: string): NeedRow[];
/**
 * What the appointment reads say is owed: every bill "Needs you" would offer (upcoming and past, the server's
 * `canPayBalance` with a balance), summed. Feeds the hero's "to pay" pill. Can differ from Payments, which also
 * reads invoices (ARCHITECTURE §5).
 */
export declare function overviewDue(m: Pick<PortalModel, "upcomingCards" | "pastCards">): {
    total: number;
    count: number;
};
export interface WalletFigures {
    /** "in balance and gift cards": account credit + this site's gift cards (walletTotal). */
    total: number;
    credit: number;
    /** Gift cards with something left that this site can take. */
    cards: {
        count: number;
        total: number;
    };
    /** Packages with sessions left, summed across ALL of them (D6; the old line read the first package only). */
    packages: {
        count: number;
        left: number;
        total: number | null;
    };
    /** The live gift card that ends first. */
    soonest: {
        amount: number;
        until: string;
    } | null;
}
/** The figures of Overview's wallet card, all from the wallet reads the page already makes. */
export declare function walletFigures(w: WalletModel, siteBrand?: string, now?: Date): WalletFigures;
/**
 * "€85.00 credit · 2 gift cards · 13 of 16 sessions left" — or "" when there is no value. Sessions are summed
 * across every package that still has some (D6).
 */
export declare function walletSummary(w: WalletModel | null): string;
/**
 * Where the Carisma Circle card set lands on Overview: an EMPTY, hidden slot
 * that browser.ts fills only when the member read says enabled:true. Absent
 * altogether unless the site opted in.
 */
export declare function circleSlotHTML(m: {
    circleRail: boolean;
    circleOverview?: boolean;
}, where: "home" | "wallet" | "details"): string;
/** "Give €20. Get up to €100." from the mount's figures (referral.ts helpers, refer.ts's wording); else "". */
export declare function referHeadline(m: Pick<PortalModel, "referLadder" | "referFriendOffer">): string;
export declare function overviewBodyHTML(m: PortalModel): string;
export declare function bookingsBodyHTML(m: PortalModel): string;
export declare function detailsBodyHTML(m: PortalModel): string;
export declare function portalTitle(m: PortalModel): string;
/**
 * The page in the shell. account-elevation: every body here draws its own hero band (`heroHTML`, which carries
 * the h1 and the lede), so the shell draws no page head; `title` / `lede` stay for a body without one.
 */
export declare function accountPortalHTML(model: PortalModel): string;
//# sourceMappingURL=portal.d.ts.map