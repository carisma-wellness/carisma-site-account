/**
 * The shell every account page shares: the rail (or the phone's tab row), the
 * page header, the status region and sign-out. Moved out of portal.ts
 * (account-elevation WP1, 1 Dec 2026) so the page builders and the shell never
 * edit the same file; portal.ts re-exports everything here.
 */
import { escapeHtml } from "./html.js";
import { ACCOUNT_BOOKINGS_HREF, ACCOUNT_DETAILS_HREF, ACCOUNT_HOME_HREF } from "./panel.js";
import { CIRCLE_HREF, circleAllowedOn } from "./circle.js";
import type { PortalView } from "./portal.js";
import { jewelStillHTML, type CircleGemKey } from "./circleMark.js";
import { iconSVG, type IconName } from "./icons.js";

export const PORTAL_QC = "account-portal-20260917";
/** The look this build draws (account-elevation, CEO-approved 1 Dec 2026): the marker a live check greps for. */
export const PORTAL_KIT = "account-elevation-20261201";

const M = 'data-clarity-mask="True"';

/* ── Navigation ────────────────────────────────────────────────────────── */

/**
 * Every section, in rail order. `booking` (the detail page) is deliberately
 * absent: it is reached FROM Bookings and highlights Bookings while you are on it.
 */
export const PORTAL_SECTIONS: ReadonlyArray<{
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
}> = [
  { id: "home", href: ACCOUNT_HOME_HREF, label: "Overview", group: "Visits", icon: "home" },
  { id: "bookings", href: ACCOUNT_BOOKINGS_HREF, label: "Bookings", group: "Visits", icon: "cal" },
  { id: "wallet", href: "/account/wallet", label: "Wallet", group: "Money", icon: "wallet" },
  { id: "payments", href: "/account/payments", label: "Payments", group: "Money", icon: "pay" },
  { id: "membership", href: "/account/membership", label: "Membership", group: "Money", icon: "member" },
  // account-elevation (1 Dec 2026): Credit & rewards and Refer a friend are their own group, "Rewards".
  { id: "rewards", href: CIRCLE_HREF, label: "Credit & rewards", group: "Rewards", icon: "gem", circle: true },
  {
    id: "refer",
    href: "/account/refer",
    label: "Refer a friend",
    group: "Rewards",
    icon: "friends",
    sites: ["Carisma Aesthetics", "Carisma Hair Clinic", "Carisma Slimming", "Carisma Spa"],
    optIn: true,
  },
  { id: "documents", href: "/account/documents", label: "Documents", group: "You", icon: "doc" },
  { id: "details", href: ACCOUNT_DETAILS_HREF, label: "Details", group: "You", icon: "user" },
];

/**
 * The sections this site's rail shows. An opt-in section is off everywhere
 * (its own page included) unless `referRail` is true. A section limited to
 * some sites still shows on its own page.
 */
export function sectionsFor(
  view: PortalView,
  siteBrand = "",
  referRail = false,
  circleRail = false,
): typeof PORTAL_SECTIONS {
  return PORTAL_SECTIONS.filter(
    (s) =>
      (!s.optIn || referRail) &&
      (!s.circle || (circleRail && circleAllowedOn(siteBrand))) &&
      (!s.sites || s.id === view || s.sites.includes(siteBrand)),
  );
}

function nav(view: PortalView, siteBrand = "", referRail = false, circleRail = false): string {
  const current: PortalView = view === "booking" ? "bookings" : view;
  const sections = sectionsFor(current, siteBrand, referRail, circleRail);
  const groups: string[] = [];
  for (const s of sections) if (!groups.includes(s.group)) groups.push(s.group);
  return (
    `<nav class="cw-nav" aria-label="Account">` +
    groups
      .map(
        (g) =>
          // Each row is an <a href> in its own <li> (a Slimming site guard hides `a[href="/account/rewards"]`'s li).
          `<div class="cw-nav__group"><p class="cw-label cw-nav__label" aria-hidden="true">${g}</p><ul class="cw-nav__list" role="list">` +
          sections.filter((s) => s.group === g)
            .map(
              (s) =>
                // A Circle row is drawn hidden (except on its own page) and
                // revealed by browser.ts once the member read says it is live.
                `<li class="cw-nav__item"><a class="cw-nav__link" href="${s.href}"${current === s.id ? ' aria-current="page"' : ""}` +
                (s.circle ? ` data-cw-circle-rail${current === s.id ? "" : " hidden"}` : "") +
                `>${iconSVG(s.icon, 18)}<span class="cw-nav__text">${escapeHtml(s.label)}</span>` +
                // D5: the "{n} to pay" badge, empty and hidden until browser.ts fills it from one cached read.
                (s.id === "payments" ? `<span class="cw-nav__badge" data-cw-rail-due hidden></span>` : "") +
                `</a></li>`,
            )
            .join("") +
          `</ul></div>`,
      )
      .join("") +
    `</nav>`
  );
}

function signOutLinks(): string {
  return (
    `<div class="cw-signout">` +
    `<button type="button" class="cw-btn cw-btn--quiet" data-carisma-signout>Sign out</button>` +
    `<button type="button" class="cw-btn cw-btn--quiet" data-carisma-signout-all>Sign out of every Carisma site</button>` +
    `</div>`
  );
}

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
export function portalShellHTML(opts: {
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
}): string {
  const name = opts.memberName || "";
  const member =
    `<div class="cw-member">` +
    (opts.circleRail === true ? `<div class="cw-member__circle" data-cw-circle-slot="rail" hidden></div>` : "") +
    (name
      ? `<p class="cw-member__name" ${M}>${escapeHtml(name)}</p>`
      : `<span class="cw-skel cw-skel--line" style="width:60%;height:18px"></span>`) +
    (opts.emailMasked ? `<p class="cw-member__email" ${M}>${escapeHtml(opts.emailMasked)}</p>` : "") +
    `</div>`;
  const lede = opts.lede ? `<p class="cw-lede" ${M}>${opts.lede}</p>` : "";
  const ownHero = opts.body.includes("data-cw-hero");
  const head = ownHero
    ? ""
    : `<header class="cw-head"><h1 class="cw-title" tabindex="-1" ${M}>${escapeHtml(opts.title)}</h1>` +
      `<div class="cw-rule" aria-hidden="true"></div>${lede}` +
      (opts.circleLine ? `<div class="cw-circle-slot" data-cw-circle-slot="greet" hidden></div>` : "") +
      `</header>`;
  return (
    `<main class="carisma-portal" data-cw-qc="${PORTAL_QC}" data-cw-kit="${PORTAL_KIT}" data-cw-portal="${escapeHtml(opts.view)}">` +
    `<div class="cw-shell">` +
    `<aside class="cw-rail">${member}${nav(opts.view, opts.siteBrand, opts.referRail === true, opts.circleRail === true)}<div class="cw-rail__foot">${signOutLinks()}</div></aside>` +
    `<div class="cw-main">` +
    head +
    `<div class="cw-body"${opts.busy ? ' aria-busy="true"' : ""}>${opts.body}</div>` +
    `<footer class="cw-foot">${signOutLinks()}</footer>` +
    `</div></div>` +
    `<div class="cw-status" role="status" aria-live="polite"></div>` +
    `</main>`
  );
}

/**
 * The rail's Circle slot, filled (browser.ts) once the member read says live: her level's still jewel beside the
 * member block and her level ("Level 3 · Ruby", the API's label) under her name. No request of its own: the
 * model is the member read the page already made. Without a poster the still is the flat mark.
 */
export function railCircleHTML(
  level: { key: CircleGemKey; label: string },
  poster?: ((gem: string, kind: "small" | "full" | "icon") => string) | null,
): string {
  return (
    `<span class="cw-member__jewel">${jewelStillHTML({ gem: level.key, height: 52, poster: poster ? poster(level.key, "icon") : undefined })}</span>` +
    `<p class="cw-member__level" ${M}>${escapeHtml(level.label)}</p>`
  );
}
