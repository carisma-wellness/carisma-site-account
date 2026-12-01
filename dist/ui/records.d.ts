export declare const MEMBER_RECORDS_QC = "account-records-20260922";
/**
 * Step inside the house envelope.
 *
 * Keyed on `data` being PRESENT, not on `success === true`. The live routes all
 * send `{success:true,data}`, but a cached body, a proxy that replays only the
 * payload, or a route written before the helper existed sends the bare object —
 * and a strict check turns each of those into a silently empty section rather
 * than an error anyone would see.
 */
export declare function unwrap(body: unknown): unknown;
/** Rows out of any of the house shapes: `[]`, `{data:[]}`, `{items:[]}`. */
export declare function rows(body: unknown): Array<Record<string, unknown>>;
export declare function str(v: unknown): string;
export declare function num(v: unknown): number;
/** The first of several possible field names, for DTOs written years apart. */
export declare function firstOf(o: Record<string, unknown>, keys: string[]): unknown;
/**
 * What a record view may know about the page around it. Optional: bodyFor is
 * called with answers alone today, and every view renders correctly without
 * it — the name label and the tel link simply do not appear.
 */
export interface RecordsContext {
    /** The member's first name, for the membership card. */
    memberName?: string;
    /** The brand's phone ("+35627802062"), offered beside "speak to the team". */
    contactPhone?: string;
    /**
     * This site's brand ("Carisma Aesthetics"), so Refer a friend leads with this
     * site's programme and the wallet's "Available to spend" counts this site's
     * gift cards.
     */
    siteBrand?: string;
    /** This site's origin, so the shared link is this site's own (https only). */
    siteOrigin?: string;
    /**
     * Refer a friend (referral-flow-20261124): the sharer's ladder as the brand's public Circle status sends it
     * (`earning.referral.ladder`, cents per friend). Absent: the view words the reward from `rewardText`.
     */
    referLadder?: Array<{
        friend: number;
        cents: number;
    }> | null;
    /** This site's friend offer from the same public status (`earning.referral.friend`), raw. */
    referFriendOffer?: unknown;
    /** The clock, for a voucher's expiry (tests pass one). Defaults to now. */
    now?: Date;
    /**
     * Offer Pay now on open membership invoices (default false). Off until the
     * invoice pay door is live on the API the site calls, so no member meets a
     * Pay now that 404s; those lines read "Pay at the desk" meanwhile.
     */
    invoicePay?: boolean;
    /**
     * The site opted in to Carisma Circle: the wallet carries an empty, hidden
     * slot for the Carisma credit line, filled by browser.ts only when the
     * member read says the programme is live. Off (default) adds nothing.
     */
    circleSlot?: boolean;
    /** Where "book" goes on this brand (the Credit & rewards page's one button). */
    bookHref?: string;
    /**
     * Circle v2: photos and booking links per featured service id, the jewel
     * posters, and where "Book it" goes for a free Spa day (all optional; the
     * Circle page draws words only without them).
     */
    circleArt?: Record<string, {
        img?: string;
        href?: string;
    } | undefined>;
    circlePoster?: ((gem: string, kind: "small" | "full" | "icon") => string) | null;
    spaDayHref?: string | null;
    /** Circle v2 (ADDENDUM X3/KIT-3): the site's own photo for a featured service. */
    circlePhoto?: (item: import("./circleFeatured.js").CircleReward) => {
        src: string;
        alt?: string;
    } | null | undefined;
    /** ADDENDUM KIT-6: the WhatsApp box of "Offers and reminders" on Credit & rewards (default true). */
    circleWhatsappPref?: boolean;
}
/** "September 2026" + a sortable "2026-09" key, on the Malta clock. */
export declare function monthOf(raw: string): {
    key: string;
    label: string;
};
/**
 * The date tile's three parts on the Malta clock ("Mon" "2" "Nov"), or null when the date is unreadable
 * (the tile then draws its dot).
 */
export declare function dateTileParts(raw: string): {
    wk: string;
    day: string;
    mon: string;
} | null;
/** "Carisma Aesthetics" → "Aesthetics" (the wallet's "{Brand} balance" tile). "" with no brand. */
export declare function brandShort(siteBrand?: string): string;
export declare const GIFT_ICON: string;
export declare function emptyHTML(glyph: string, title: string, text: string, action?: string): string;
export declare function sectionHead(title: string, count?: number): string;
/** Every record view's root. The class lets the stylesheet retire the legacy wrapper around it. */
export declare function recordRoot(view: string, inner: string): string;
export interface GiftCardView {
    code: string;
    balance: number;
    originalValue: number;
    expiresAt: string | null;
    from: string | null;
    brand: string | null;
    /** The wire's brand key ("aesthetics", "spa"), when it sent one. */
    brandKey?: string | null;
    /** A free referral voucher (`origin: "REFERRAL_REWARD"`): treatments only, no cash value. */
    referralReward: boolean;
}
export interface PackageVenueView {
    brandLocationId: string;
    name: string;
    /**
     * Which of the package's treatments this venue sells. Empty from a server
     * that did not say — read as "every treatment", and the slots read answers
     * "not offered here" if that is wrong.
     */
    serviceIds: string[];
}
/** The venues that sell this treatment (all of them when the server named no services). */
export declare function venuesFor(p: PackageView, serviceId: string): PackageVenueView[];
/** The treatments that still have sessions AND a venue that sells them. */
export declare function bookableTreatments(p: PackageView): PackageTreatmentView[];
/** One treatment a package can be booked for. */
export interface PackageTreatmentView {
    serviceId: string;
    serviceOptionId: string | null;
    name: string;
    /** Sessions of THIS treatment still on the package. */
    remaining: number;
}
export interface PackageView {
    /** The ClientPackage id. "" from a server that sends none — then no buttons. */
    id: string;
    name: string;
    /** ACTIVE / EXPIRED / CANCELLED / … — "" when the server sent none (treated as active). */
    status: string;
    sessionsLeft: number | null;
    sessionsTotal: number | null;
    expiresAt: string | null;
    amountDue: number;
    /**
     * Sessions the member may book right now (`availableSessions`). A package
     * sold per session unlocks a session as it is paid for, so this can be 0
     * while sessions are left. null from a server that does not send it.
     */
    bookableNow: number | null;
    /** The plan's brand, for the member checkout. "" when not sent. */
    brandId: string;
    /** Where the package can be used. Empty from an older server. */
    venues: PackageVenueView[];
    /** What the package can be booked for, with sessions still on it. */
    treatments: PackageTreatmentView[];
    /**
     * The server can take this balance online: it sent the wallet's `venues`
     * field (only a server with the pay-balance door does) AND the package is
     * sold per session (`sessionUnitPrice` set) — a package sold whole settles
     * at the desk. Without this an older API would show a Pay now that 404s.
     */
    payOnline: boolean;
}
/**
 * What a package card offers.
 *
 * The rule the desk asked for (2026-09-25): a package with money still owed
 * offers Pay now AND Book now; a package paid in full offers Book now only.
 * Both are withheld from a package that is not live (expired, cancelled, used
 * up), and Book now is withheld when the server has not told us enough to
 * book it without charging again (no brand, no venue, no treatment) — the
 * site's ordinary booking pop-up is NOT a fallback, because it would take the
 * member's card for a session they have already bought.
 */
export interface PackageActions {
    pay: boolean;
    book: boolean;
    /** Sessions are left but none is unlocked until the next one is paid. */
    lockedUntilPaid: boolean;
}
export declare function packageActions(p: PackageView): PackageActions;
export interface WalletModel {
    giftCards: GiftCardView[];
    packages: PackageView[];
    credit: number;
    isEmpty: boolean;
}
export declare function buildWalletModel(input: {
    giftCards?: unknown;
    packages?: unknown;
    credit?: unknown;
}): WalletModel;
/**
 * "Available to spend": account credit plus what is left on this site's gift
 * cards. A Spa card cannot pay for an Aesthetics treatment, so on the
 * Aesthetics site it is listed but not counted (walletElsewhere names it).
 * Without `siteBrand` (a test, an unknown host) every card counts, as before.
 * Packages are NOT money — they are sessions — so they never add to it, and a
 * spent card (or a negative figure from a bad row) never subtracts from it.
 */
export declare function walletTotal(m: WalletModel, siteBrand?: string): number;
/** What is left on gift cards for OTHER Carisma brands than this site's. 0 without `siteBrand`. */
export declare function walletElsewhere(m: WalletModel, siteBrand?: string): number;
/** "Credit €85.00 · 2 gift cards · 1 package" — only the parts that exist. */
export declare function walletSources(m: WalletModel): string;
/**
 * What is left on a gift card, as a share of what it was worth (0–100), for its remaining bar. null when the
 * read did not say what it was worth (then no bar is drawn: a bar with no "of" would invent a figure).
 */
export declare function giftRemainingShare(g: GiftCardView): number | null;
/**
 * The gift cards the hero's figure counts (account-elevation, the "{n} gift cards" tile): this site's cards
 * (spendableHere, the same rule as walletTotal) that still hold money. Their total is exactly the gift-card part
 * of walletTotal, so the brand balance tile plus this tile add up to the big number.
 */
export declare function walletGiftCardsHere(m: WalletModel, siteBrand?: string): {
    count: number;
    total: number;
};
/**
 * Sessions left, summed across EVERY live package (BUILD-PLAN D6; Overview's strip used to count the first
 * package only). A package's own count comes first; a package that sent none counts its treatments' remaining
 * sessions. Expired or cancelled packages add nothing: their sessions cannot be booked.
 */
export declare function walletSessionsLeft(m: WalletModel): number;
/**
 * One gift card as a keepsake (account-elevation): its brand (or "Gift card"), who it is from, the amount left
 * large, "of {original} · valid until {date}" in the kit's words, a remaining bar, the code. A referral reward
 * keeps its "Referral reward" tag; a spent card its "Spent" tag. Refer a friend lists its rewards with this too.
 */
export declare function giftCardHTML(g: GiftCardView): string;
export declare function walletHTML(m: WalletModel, ctx?: RecordsContext): string;
export interface StatementLineView {
    description: string;
    kind: string;
    amountDue: number;
    amountPaid: number;
    total: number;
    when: string;
    appointmentId: string | null;
    receiptUrl: string | null;
    /** The line's own id: the ClientPackage id on a package, the invoice id on a membership invoice. */
    id: string;
    /** The server's status for the line (OPEN, DUE, PAID, ...), upper-cased; "" when not sent. */
    status: string;
}
export interface StatementModel {
    totalDue: number;
    due: StatementLineView[];
    history: StatementLineView[];
}
export declare function buildStatementModel(body: unknown): StatementModel;
/**
 * What online payment a due line can take, or null for "Pay at the desk".
 *
 * A booking settles through its own pay-balance door. A package balance and a
 * membership invoice each have a member door of their own (hosted Stripe
 * Checkout, amount minted by the server from the record), so they offer
 * Pay now too. The server stays the judge: a package sold whole, or an invoice
 * parked on a card challenge, is refused there with a sentence the page shows.
 */
export declare function statementPayTarget(l: StatementLineView, opts?: {
    invoicePay?: boolean;
}): {
    kind: "appointment" | "package" | "invoice";
    id: string;
} | null;
export declare function statementHTML(m: StatementModel, ctx?: RecordsContext): string;
export interface DocumentView {
    id: string;
    name: string;
    caption: string | null;
    url: string | null;
    uploadedAt: string;
    category: string;
    mimeType: string;
    isImage: boolean;
}
export declare function buildDocumentsModel(body: unknown): DocumentView[];
/** "Laser consent form.pdf" → "Laser consent form". A name that is only an extension keeps it. */
export declare function documentTitle(name: string): string;
export declare function documentsHTML(docs: DocumentView[]): string;
export interface MembershipModel {
    hasMembership: boolean;
    planName: string;
    status: string;
    price: number;
    nextChargeAt: string | null;
    storedValue: number;
    id: string | null;
    canPause: boolean;
    canResume: boolean;
}
export declare function buildMembershipModel(body: unknown): MembershipModel;
export declare function membershipHTML(m: MembershipModel, ctx?: RecordsContext): string;
export { buildReferModel, referFamily, referHTML, referShareText } from "./refer.js";
export type { ReferBrandPanel, ReferFriendStatus, ReferFriendView, ReferModel, ReferProgrammeView } from "./refer.js";
//# sourceMappingURL=records.d.ts.map