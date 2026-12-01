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

export const PORTAL_QC = "account-portal-20260917";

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
  { id: "home", href: ACCOUNT_HOME_HREF, label: "Overview", group: "Visits" },
  { id: "bookings", href: ACCOUNT_BOOKINGS_HREF, label: "Bookings", group: "Visits" },
  { id: "wallet", href: "/account/wallet", label: "Wallet", group: "Money" },
  { id: "rewards", href: CIRCLE_HREF, label: "Credit & rewards", group: "Money", circle: true },
  { id: "payments", href: "/account/payments", label: "Payments", group: "Money" },
  { id: "membership", href: "/account/membership", label: "Membership", group: "Money" },
  {
    id: "refer",
    href: "/account/refer",
    label: "Refer a friend",
    group: "Money",
    sites: ["Carisma Aesthetics", "Carisma Hair Clinic", "Carisma Slimming", "Carisma Spa"],
    optIn: true,
  },
  { id: "documents", href: "/account/documents", label: "Documents", group: "You" },
  { id: "details", href: ACCOUNT_DETAILS_HREF, label: "Details", group: "You" },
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
          `<div class="cw-nav__group"><p class="cw-label cw-nav__label" aria-hidden="true">${g}</p>` +
          sections.filter((s) => s.group === g)
            .map(
              (s) =>
                // A Circle row is drawn hidden (except on its own page) and
                // revealed by browser.ts once the member read says it is live.
                `<a class="cw-nav__link" href="${s.href}"${current === s.id ? ' aria-current="page"' : ""}` +
                (s.circle ? ` data-cw-circle-rail${current === s.id ? "" : " hidden"}` : "") +
                `>${escapeHtml(s.label)}</a>`,
            )
            .join("") +
          `</div>`,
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
  /** Draw the (hidden until live) Carisma Circle rail row. */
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
    (name
      ? `<p class="cw-member__name" ${M}>${escapeHtml(name)}</p>`
      : `<span class="cw-skel cw-skel--line" style="width:60%;height:18px"></span>`) +
    (opts.emailMasked ? `<p class="cw-member__email" ${M}>${escapeHtml(opts.emailMasked)}</p>` : "") +
    `</div>`;
  const lede = opts.lede ? `<p class="cw-lede" ${M}>${opts.lede}</p>` : "";
  return (
    `<main class="carisma-portal" data-cw-qc="${PORTAL_QC}" data-cw-portal="${escapeHtml(opts.view)}">` +
    `<div class="cw-shell">` +
    `<aside class="cw-rail">${member}${nav(opts.view, opts.siteBrand, opts.referRail === true, opts.circleRail === true)}<div class="cw-rail__foot">${signOutLinks()}</div></aside>` +
    `<div class="cw-main">` +
    `<header class="cw-head"><h1 class="cw-title" tabindex="-1" ${M}>${escapeHtml(opts.title)}</h1>${lede}` +
    (opts.circleLine ? `<div class="cw-circle-slot" data-cw-circle-slot="greet" hidden></div>` : "") +
    `</header>` +
    `<div class="cw-body"${opts.busy ? ' aria-busy="true"' : ""}>${opts.body}</div>` +
    `<footer class="cw-foot">${signOutLinks()}</footer>` +
    `</div></div>` +
    `<div class="cw-status" role="status" aria-live="polite"></div>` +
    `</main>`
  );
}
