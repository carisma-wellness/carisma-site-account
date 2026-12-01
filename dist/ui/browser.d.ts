import { type CircleRewardPhoto, type CircleStatus } from "./circle.js";
import { type LoadState, type PortalView } from "./portal.js";
import type { MinimalDocument, MinimalElement } from "./dom.js";
/** The photo the marks are currently painted with (exported for tests/hosts). */
export declare function accountMarkPhotoUrl(): string | null;
/** Upgrade one guest chip to its signed-in appearance from the host cookie. */
export declare function hydrateAccountMark(el: MinimalElement, cookie: string): void;
/** Hydrate every account mark in the document from the current cookie. */
export declare function hydrateAccountMarks(doc: MinimalDocument): void;
/** The tiny slice of sessionStorage this uses; a host passes the real one. */
export interface StorageLike {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}
/**
 * Put the member's own photo on the mark (CEO 2026-09-16).
 *
 * Only for a browser the hint cookie already calls signed in — a guest makes no
 * request, so the CloudFront-cached document stays free of member traffic (W-1). The
 * URL is read from the site's own `/api/auth/session`, cached per tab for
 * AVATAR_CACHE_TTL_MS so one photo costs one request however many pages are walked,
 * and every failure is silent: no photo simply means the initials chip, and nothing
 * here can sign anybody out (W-9).
 */
export declare function loadAccountMarkPhoto(doc: MinimalDocument, fetchImpl?: FetchLike, storage?: StorageLike | null): Promise<void>;
export interface FetchLike {
    (url: string, init?: {
        credentials?: string;
        method?: string;
        headers?: Record<string, string> | {
            get?(name: string): string | null;
        };
        body?: string;
        redirect?: string;
        keepalive?: boolean;
    }): Promise<{
        ok: boolean;
        status: number;
        json(): Promise<unknown>;
        headers?: {
            get(name: string): string | null;
        };
    }>;
}
export interface HydrateOptions {
    /** how the interceptor navigates (default: no-op; the bootstrap passes location) */
    navigate?: (url: string) => void;
    /** how the panel reads its one authenticated session (the bootstrap passes fetch) */
    fetchImpl?: FetchLike;
    /** id of the element the settled panel HTML is written into (default carisma-account-panel) */
    panelMountId?: string;
    /** where the member's photo URL is cached for the tab (the bootstrap passes sessionStorage) */
    storage?: StorageLike | null;
    /**
     * Carisma Circle (default false). On, the panel asks the session route to
     * fold the member's loyalty answer into its ONE read, and the account pages
     * read /client/loyalty/me beside their own reads. Nothing new is drawn
     * unless that answer says enabled:true; off, not one extra request is made.
     * Never on Carisma Medical (the site brand decides).
     */
    circle?: boolean;
    /**
     * Circle v2 (carisma-circle-v2-20261117): the live jewel's loader, e.g.
     * `() => import("@carisma/site-account/jewel")`. The kit never imports the
     * jewel itself (three.js stays out of every page that does not show one);
     * without a loader every jewel slot keeps its flat mark.
     */
    circleJewel?: () => Promise<{
        hydrateJewels(root: unknown): () => void;
    }>;
    /** Circle v2: photos and booking links per featured service id (the menu's "Yours now", the reward cards). */
    circleArt?: Record<string, {
        img?: string;
        href?: string;
    } | undefined>;
    /** Circle v2: poster stills for jewel slots, by gem and kind. */
    circlePoster?: (gem: string, kind: "small" | "full" | "icon") => string;
    /** Where the menu's "Book a visit" goes on this brand (ADDENDUM KIT-1). Default: Credit & rewards. */
    bookHref?: string;
    /** Circle v2: the site's own photo for a featured service (ADDENDUM X3/KIT-3), before the API's imageUrl. */
    circleRewardPhoto?: CircleRewardPhoto;
    /** Circle v2: the API's first-level label ("Level 1 · Pearl", the public status) for the rejoin sentence. */
    circleFirstLevel?: () => Promise<string | null | undefined>;
    /** Circle v2: where a free Spa day's "Book it" goes (the Spa-day service's page). */
    circleSpaDayHref?: string;
    /** Circle v2: the "Your card" Wallet row on Credit & rewards (ADDENDUM KIT-4). Off unless true. */
    circleWallet?: boolean;
    /**
     * This site's brand name ("Carisma Spa"). Honoured BEFORE host inference (ADDENDUM KIT-6: inference answers ""
     * on localhost and App Runner hosts, and the Circle allow-list then says no).
     */
    siteBrand?: string;
    /**
     * ADDENDUM KIT-6: the Circle switch, read again at every panel open and portal mount. Given, it decides (a
     * clinic site passes its per-page rule, e.g. `() => circleOn("menu", location.pathname)`); absent, `circle`
     * decides as before. Either way the site must be on the allow-list (`circleAllowedOn`).
     */
    circleV2?: boolean | (() => boolean);
    /**
     * ADDENDUM KIT-6: where the Circle may show (each default true). `menu` = the account menu's Circle Card;
     * `overview` = the account Overview's Circle block and the Wallet line; `rewards` = Credit & rewards (its page,
     * its rail and menu links). A clinic keeps Credit & rewards only: `{menu: false, overview: false, rewards: true}`.
     */
    circlePlaces?: {
        menu?: boolean;
        overview?: boolean;
        rewards?: boolean;
    };
    /**
     * ADDENDUM KIT-6: the WhatsApp box of "Offers and reminders" on Credit & rewards (default true). Carisma
     * Slimming passes false: its WhatsApp number is locked by Meta.
     */
    circleWhatsappPref?: boolean;
    /**
     * ADDENDUM KIT-6 (should): `"any"` (default, today's rule) or `"strict"`: the menu's Circle Card and the Overview's
     * Circle block show only when EVERY visit listed there carries the server's `circleEligible === true` (BE-g; a
     * missing flag is not eligible), so a clinic never shows the Circle beside a booking that never earns.
     */
    circleListing?: "any" | "strict";
    /**
     * ADDENDUM KIT-6 (should): the jewel's host interface (`@carisma/site-account/jewel`'s `jewelHost`): the kit calls
     * `hydrate(root)` for the slots it drew and `release(root)` before it replaces them. Used when `circleJewel`
     * is not given (a site that already loaded the jewel, or wraps its own lazy import).
     */
    jewelHost?: {
        hydrate(root: unknown): void;
        release(root: unknown): void;
    };
    /**
     * The public status (`/public/loyalty/status`, as the site reads it), asked only once the member read says the
     * Circle is live for her: the level count on the menu's "Credit and rewards" row ("all five levels"), the retail
     * boost on the Overview's "Spa products" card, the ending-soon window. Never typed: without it those parts wait.
     */
    circleStatus?: () => Promise<CircleStatus | null | undefined>;
}
/**
 * ADDENDUM KIT-6: is the Circle on for this site right now? `circleV2`, when the host gives it, decides (read at
 * this moment: a function is called here); else `circle`. Never on a site off the allow-list.
 */
export declare function circleOnFor(opts: Pick<HydrateOptions, "circle" | "circleV2">, siteBrand: string): boolean;
/** ADDENDUM KIT-6: the places, each true unless the host says false. */
export declare function circlePlacesOf(opts: Pick<HydrateOptions, "circlePlaces">): {
    menu: boolean;
    overview: boolean;
    rewards: boolean;
};
/**
 * Mount the panel: on a click of a signed-in mark, make the ONE authenticated read
 * and open the dialog. A failed read still opens the panel with Sign out (the CEO
 * must be able to leave) — it never signs anyone out by itself (W-9).
 */
export declare function mountAccountPanel(doc: MinimalDocument, opts?: HydrateOptions): void;
/**
 * Mount one account page.
 *
 * Three shapes of page, one mount:
 *   · `booking` — ONE booking, read from `/account/bookings/<id>`, with the
 *     server's capability block deciding every button;
 *   · a data section (wallet / payments / documents / membership) — the paths
 *     portalData names, rendered by the builder it names;
 *   · home / bookings / details — the model-driven views, fed by the
 *     appointment LIST (which carries each booking's `actions`).
 *
 * Every page paints its shell and a skeleton FIRST, then fills. Every read is
 * tri-state — ok, empty, failed — and a failed read shows an error block with
 * Try again, never the empty state: "you have no bookings" is a lie when we
 * could not ask. Nothing here decides what a member may do.
 */
export interface PortalMountOptions extends HydrateOptions {
    view?: PortalView;
    portalMountId?: string;
    path?: string;
    /** This site's brand name ("Carisma Slimming"). Inferred from the host when absent. */
    siteBrand?: string;
    /** Where "book" goes on this brand (default "/"). */
    bookHref?: string;
    /** The brand's phone, offered in the error block. */
    contactPhone?: string;
    /**
     * List Refer a friend in the rail (default false). Off, the row is hidden on
     * every page, /account/refer included, and that page still renders when
     * visited. On, the rail's own site gating (the voucher brands) still applies.
     */
    referRail?: boolean;
    /**
     * Refer a friend (referral-flow-20261124): this site's public Circle referral block, read by the site on its
     * server (`earning.referral`): the ladder in cents per friend and the friend's offer. Both optional; without
     * them the view words the reward from the programme's own text.
     */
    referLadder?: Array<{
        friend: number;
        cents: number;
    }> | null;
    referFriendOffer?: unknown;
    /**
     * Pay now on open membership invoices in Payments (default false). Turn on
     * once the API the site calls serves POST /client/membership/invoices/:id/pay.
     */
    invoicePay?: boolean;
}
/** One read's outcome. `failed` carries the status so 401 and 404 can be told apart. */
export interface ReadResult {
    state: LoadState;
    status: number;
    body: unknown;
}
/**
 * Classify one answer. A 2xx whose list is empty is `empty`; anything not
 * 2xx — or no answer at all (status 0) — is `failed`. The two never merge.
 */
export declare function classifyRead(ok: boolean, status: number, body: unknown): ReadResult;
/** The brand a host serves, for the cross-brand label on a card. "" when unknown. */
export declare function siteBrandFromHost(host: string): string;
/** Where the count is cached for the tab (the kit's session storage), and for how long. */
export declare const RAIL_DUE_CACHE_KEY = "cw-rail-due";
export declare const RAIL_DUE_TTL_MS = 60000;
/** How many lines the member has to pay, exactly as the Payments page counts them ("To pay", n): 0 when nothing is owed. */
export declare function railDueCount(body: unknown): number;
/** The badge's words. */
export declare function railDueText(n: number): string;
/**
 * The count for the rail badge: from the tab's cache when it is under 60 s old and was written for this member
 * (`who`, the masked email), else ONE read of the statement the Payments page already uses. Never retried; a failed
 * read (or a body we cannot read) answers null and writes nothing, so the badge simply stays away.
 */
export declare function readRailDue(o: {
    fetchImpl: FetchLike;
    storage?: StorageLike | null;
    who: string;
    now?: () => number;
}): Promise<number | null>;
/** Write the badge into a painted shell: the words when n > 0, otherwise left empty and hidden. */
export declare function fillRailDue(mount: MinimalElement, n: number | null): void;
/**
 * QC-CEO-1126 UX-15: the phone's tab row says it scrolls. The rail carries `data-cw-more-start` /
 * `data-cw-more-end` while there are tabs off either edge; the styles fade that edge and show a
 * chevron, so a cut label always comes with a cue. Re-marked on every scroll of the row.
 */
export declare function markTabScroll(mount: MinimalElement): void;
/**
 * Mount the account portal. Returns its unmount (React's effect cleanup): every live jewel the portal drew is
 * disposed and a read that answers later mounts none (a dead tab never holds GPU buffers or the shared
 * WebGL context).
 */
export declare function mountAccountPortal(doc: MinimalDocument, opts?: PortalMountOptions): () => void;
/**
 * What to say when the member comes back to the account.
 *
 * `paid=1` is our own Stripe success_url, `paid=cancelled` its cancel_url,
 * `cancelled=1` our own redirect after a cancellation. Anything else is an
 * ordinary visit that must say nothing at all — a page that congratulated
 * everyone on a payment would be worse than silent.
 */
export declare function paymentReturnNote(search: string): {
    text: string;
    tone: "ok" | "bad";
} | null;
/** Wire everything the account UI needs after hydration. */
export declare function hydrateAll(doc: MinimalDocument, opts?: HydrateOptions): void;
//# sourceMappingURL=browser.d.ts.map