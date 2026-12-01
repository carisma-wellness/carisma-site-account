import type { PortalView } from "./portal.js";
import { type CircleGemKey } from "./circleMark.js";
import { type IconName } from "./icons.js";
export declare const PORTAL_QC = "account-portal-20260917";
/** The look this build draws (account-elevation, CEO-approved 1 Dec 2026): the marker a live check greps for. */
export declare const PORTAL_KIT = "account-elevation-20261201";
/**
 * Every section, in rail order. `booking` (the detail page) is deliberately
 * absent: it is reached FROM Bookings and highlights Bookings while you are on it.
 */
export declare const PORTAL_SECTIONS: ReadonlyArray<{
    id: PortalView;
    href: string;
    label: string;
    group: string;
    /** The rail's stroke icon (src/ui/icons.ts). */
    icon: IconName;
    /**
     * Only on these sites (by brand name). Refer a friend runs on the voucher
     * brands alone: Pulse has no voucher rail and Medical is excluded, and a rail
     * link to a page a site never built is a dead link on every page.
     */
    sites?: readonly string[];
    /**
     * Off the rail unless the site's mount opts in (`referRail: true`). Refer a
     * friend stays unlisted until the pilot; its page still renders when visited.
     */
    optIn?: boolean;
    /**
     * Carisma Circle: on the rail only when the site opted in (`circleRail`),
     * and even then drawn hidden until the member read says the programme is
     * live for this member (browser.ts). Never on Carisma Medical.
     */
    circle?: boolean;
}>;
/**
 * The sections this site's rail shows. An opt-in section is off everywhere
 * (its own page included) unless `referRail` is true. A section limited to
 * some sites still shows on its own page.
 */
export declare function sectionsFor(view: PortalView, siteBrand?: string, referRail?: boolean, circleRail?: boolean): typeof PORTAL_SECTIONS;
/**
 * The chrome every section shares: rail (or tabs), the page header, one
 * persistent status region, the body the caller built, and sign-out OUTSIDE
 * the content — at the rail's foot on a desk, the page's foot on a phone.
 *
 * account-elevation (1 Dec 2026): a body that brings its own hero band (`heroHTML` in parts.ts, marked
 * `data-cw-hero`) carries the page's h1 itself, so the shell then draws no page head of its own (one h1, one
 * `.cw-title` for focusTitle). A body without one (a skeleton, an error, a page not rebuilt yet) gets the shell's
 * head, which wears the same band.
 *
 * Exported so browser.ts can render a section whose data comes from its own
 * endpoint without that endpoint's shape having to reach PortalModel.
 */
export declare function portalShellHTML(opts: {
    view: PortalView;
    title: string;
    emailMasked: string;
    body: string;
    lede?: string;
    /** Display name for the rail; falls back to "Your account". */
    memberName?: string;
    /** True while the body is a skeleton. */
    busy?: boolean;
    /** This site's brand name, which decides the site-limited rail rows. */
    siteBrand?: string;
    /** Show the opt-in Refer a friend row (off by default until the pilot). */
    referRail?: boolean;
    /**
     * Draw the (hidden until live) Carisma Circle rail row, and the hidden slot in the member block for her still
     * jewel and level (`data-cw-circle-slot="rail"`, filled by browser.ts only when the member read says live).
     */
    circleRail?: boolean;
    /**
     * ADDENDUM KIT-2: an empty, hidden slot under the greeting for her Circle line ("Level 3 · Ruby · Member since
     * 2024 · CC 0042 1187"); browser.ts fills it only when the member read says live. Absent unless asked.
     */
    circleLine?: boolean;
}): string;
/**
 * The rail's Circle slot, filled (browser.ts) once the member read says live: her level's still jewel beside the
 * member block and her level ("Level 3 · Ruby", the API's label) under her name. No request of its own: the
 * model is the member read the page already made. Without a poster the still is the flat mark.
 */
export declare function railCircleHTML(level: {
    key: CircleGemKey;
    label: string;
}, poster?: ((gem: string, kind: "small" | "full" | "icon") => string) | null): string;
//# sourceMappingURL=shell.d.ts.map