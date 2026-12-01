/**
 * The browser entry — the only UI code that touches the DOM. It is handed the real
 * `document` (and fetch/navigate seams) by the site's untyped bootstrap, and it uses
 * only the structural members declared in dom.ts, so the package needs neither the
 * TypeScript "DOM" lib nor React. Every function here is a thin adapter over the pure
 * modules (accountMark, panel, linkInterceptor); the decisions live there and are
 * unit-tested without a DOM.
 *
 * This module imports NO server code (no seal, no node:crypto), so it is safe to ship
 * into the site's client bundle — which is where `cw-signed-in` must appear (WP-SPA-1a
 * chunk grep). It runs after hydration, reads the host hint cookie, and upgrades the
 * byte-identical guest chip to the signed-in chip (W-1: the server HTML never branched).
 */
import { accountMarkSignedInHTML, accountMarkState, ACCOUNT_MARK_ATTR } from "./accountMark.js";
import { AVATAR_CACHE_KEY, AVATAR_CACHE_TTL_MS, avatarUrlFromSession, sanitizeAvatarUrl } from "./avatar.js";
import { readInitialsHint, readSignedInHint } from "./hint.js";
import { buildPanelModel, accountPanelHTML, panelRewardsSubText, PANEL_SESSION_URL, PANEL_SESSION_URL_CIRCLE } from "./panel.js";
import {
  CIRCLE_HREF,
  circleAllowedOn,
  circleMemberLineHTML,
  circleWaysCardsHTML,
  circleActivityRowsHTML,
  circleNowRowHTML,
  circleOverviewHTML,
  circleOverviewLeftHTML,
  circleOverviewMinorHTML,
  circleActivityHTML,
  circleRewardsHTML,
  circleCardBlockHTML,
  circleWalletPlatform,
  nextPerksOf,
  ownPerksOf,
  paidLineText,
  readCircle,
  readCircleRewards,
  readCircleWalletAvailability,
  rejoinNoteText,
  unlockLineText,
  unlocksList,
  type CircleRewardPhoto,
  type PanelCircleExtras,
  circlePrefsHTML,
  circleWalletLineHTML,
  leaveSheetBodyHTML,
  leaveSheetFootHTML,
  offersErrorText,
  offersSavedText,
  readCircleActivity,
  readCircleLeft,
  readCirclePrefs,
  readCircleState,
  readCircleStatus,
  readLeavePreview,
  readRejoined,
  type CirclePrefs,
  type CircleState,
  type CircleStatus,
  type LeavePreview,
} from "./circle.js";
import {
  circleDetailsHTML,
  profileErrorText,
  profileSectionHTML,
  readCircleBirthday,
  readCircleComfort,
  readCircleWhatsapp,
  type CircleDetailsInput,
  type ComfortKey,
  type ProfileMsg,
  type ProfileSection,
} from "./circleProfile.js";

/** How long comfort choices settle before ONE save (a keyboard sweep through a radio group is one change). */
const COMFORT_SETTLE_MS = 600;
import {
  accountPortalHTML,
  buildPortalModel,
  errorBlockHTML,
  greetingFor,
  portalShellHTML,
  skeletonHTML,
  type ApptCard,
  type LoadState,
  type PortalView,
} from "./portal.js";
import { bodyFor, bookingIdFromPath, ledeFor, requestsFor, subjectFor, titleFor } from "./portalData.js";
import { bookableTreatments, buildStatementModel, buildWalletModel, packageActions, venuesFor, type PackageView } from "./records.js";
import { railCircleHTML } from "./shell.js";
import { unwrapEnvelope } from "./appointments.js";
import { escapeHtml } from "./html.js";
import { ACCOUNT_BOOKINGS_HREF } from "./panel.js";
import { linkifyPhones } from "./portal.js";
import {
  bookingSkeletonHTML,
  bookingTreatment,
  bookingViewParts,
  buildBookingDetailModel,
  isActiveBooking,
  policyLead,
  type BookingDetailModel,
} from "./bookingDetail.js";
import { buildSlotsModel, venueDateString, venueLocalToUtcIso, type SlotsModel } from "./reschedule.js";
import {
  cancelCall,
  cancelSummary,
  circleBirthdayCall,
  circleBirthdayReadCall,
  circleComfortCall,
  circleComfortReadCall,
  circleWhatsappCall,
  circleWhatsappReadCall,
  circleLeaveCall,
  circleLeavePreviewCall,
  circleOffersCall,
  circleRejoinCall,
  errorCodeOf,
  cancellationPreviewCall,
  confirmCall,
  membershipCall,
  messageFromError,
  needsPreview,
  payBalanceCall,
  isTakenTimeRefusal,
  packageBookCall,
  packageBookFailureMessage,
  packagePayCall,
  packagePayConfirmCall,
  packageReturnFrom,
  invoicePayCall,
  invoicePayConfirmCall,
  invoiceReturnFrom,
  statementPayFailureMessage,
  readBookedAppointmentId,
  readCheckoutUrl,
  readCancellationPreview,
  readWalletAvailability,
  LATE_WINDOW_SENTENCE,
  rescheduleCall,
  slotsCall,
  readStaffList,
  staffCall,
  walletAvailabilityCall,
  walletPassCall,
  circleInstagramCall,
  circlePointsBookingsCall,
  circleWalletCardCall,
  type CancellationPreview,
  type CancelSummary,
  type ProxyCall,
} from "./portalActions.js";
import {
  circleSaysOff,
  POINTS_CANCEL_NOT_READ,
  pointsCancelLine,
  readPointsBookings,
  type CirclePointsBooking,
  type PointsCancelLine,
} from "./circlePointsCancel.js";
import {
  buildDayStrip,
  cancelBodyHTML,
  cancelDialogHTML,
  cancelFootHTML,
  clockOf,
  dateWords,
  dayChipsHTML,
  dialogFrameHTML,
  instantWords,
  packageBookBarHTML,
  packageBookDialogHTML,
  type PackageBookContext,
  rescheduleDialogHTML,
  rescheduleTimesHTML,
  reviewBarHTML,
} from "./dialogs.js";
import { buildIcs, icsFileName, icsLocation } from "./ics.js";
import { installBrandLinkInterceptor } from "./linkInterceptor.js";
import { ACCOUNT_CHROME_CSS, ACCOUNT_CHROME_STYLE_ID } from "./chromeCss.js";
import type { MinimalDocument, MinimalElement, MinimalMouseEvent } from "./dom.js";

/**
 * The member's photo URL for this tab, once known. Module state on purpose: a host's
 * header re-applies hydrateAccountMark on every re-render (a React re-commit of the
 * server glyph, a StrictMode remount), and a photo held only in the DOM would be wiped
 * back to initials each time. Read here, it survives every re-apply. Cleared when
 * the session read says signed out.
 */
let currentAvatarUrl: string | null = null;

const panelBound = new WeakSet<object>();

/** Circle v2: one booking's points read — the items, "failed" (live, no answer), or null (nothing to say). */
type PointsRead = CirclePointsBooking[] | "failed" | null;
/** The most the booking page waits for the points verdict before it draws without a "Free to cancel" claim. */
const POINTS_READ_BUDGET_MS = 2500;

function withinBudget<T>(p: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    p.catch(() => fallback),
    new Promise<T>((resolve) => {
      timer = setTimeout(() => resolve(fallback), ms);
    }),
  ]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

/* ── Carisma Circle v2: live jewels, the menu's extras, the Instagram tap ── */

type JewelModule = { hydrateJewels(root: unknown): () => void };
const jewelLoads = new WeakMap<object, Promise<JewelModule | null>>();
const jewelDisposers = new WeakMap<object, () => void>();

type IOLike = new (
  cb: (entries: Array<{ isIntersecting: boolean }>) => void,
  o?: { rootMargin?: string },
) => { observe(t: unknown): void; disconnect(): void };

/** Stop every live jewel this kit mounted under `root` (before its HTML is replaced). */
function disposeCircleJewels(root: unknown): void {
  if (!root || typeof root !== "object") return;
  const d = jewelDisposers.get(root);
  if (!d) return;
  jewelDisposers.delete(root);
  try {
    d();
  } catch {
    /* nothing left to free */
  }
}

/**
 * Mount live jewels in `root`'s slots: only when the site handed the kit a
 * loader, and only once a slot comes within 120 px of the viewport. The loader
 * runs once per page; a failure keeps every flat mark.
 */
function hydrateCircleJewels(root: unknown, opts: HydrateOptions, owner?: unknown): void {
  const load = opts.circleJewel;
  const host = !load && opts.jewelHost && typeof opts.jewelHost.hydrate === "function" ? opts.jewelHost : null;
  const el = live(root);
  if ((!load && !host) || !el || !qs(el, "[data-cw-jewel]")) return;
  // The disposer is filed under the element whose innerHTML is replaced next (the portal mount, the panel
  // mount), so a repaint or a tab change frees every jewel it drew, whatever slot they were mounted in.
  const key = (owner && typeof owner === "object" ? owner : el) as object;
  const run = () => {
    if (host) {
      // KIT-6 jewelHost: the site's own jewel; released through the same disposer map as the loader's.
      try {
        const prev = jewelDisposers.get(key);
        host.hydrate(el);
        jewelDisposers.set(key, () => {
          prev?.();
          try {
            host.release(el);
          } catch {
            /* nothing left to free */
          }
        });
      } catch {
        /* the marks stay */
      }
      return;
    }
    if (!load) return;
    let p = jewelLoads.get(load);
    if (!p) {
      p = Promise.resolve()
        .then(load)
        .then(
          (m) => (m && typeof m.hydrateJewels === "function" ? m : null),
          () => null,
        );
      jewelLoads.set(load, p);
    }
    void p.then((m) => {
      if (!m) return;
      try {
        const prev = jewelDisposers.get(key);
        const d = m.hydrateJewels(el);
        jewelDisposers.set(key, () => {
          prev?.();
          d();
        });
      } catch {
        /* the marks stay */
      }
    });
  };
  const IO = (globalThis as { IntersectionObserver?: IOLike }).IntersectionObserver;
  if (!IO) {
    run();
    return;
  }
  const io = new IO(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        run();
      }
    },
    { rootMargin: "120px" },
  );
  qsa(el, "[data-cw-jewel]").forEach((slot) => io.observe(slot));
}

/**
 * The rejoin sentence names the API's first level ("If you rejoin, you start again at Level 1 · Pearl …",
 * R5.1) once the host hands the label over (`circleFirstLevel`, from the public status). Until then, or
 * without it, the sentence says "the first level".
 */
function nameFirstLevel(root: unknown, opts: HydrateOptions): void {
  const get = opts.circleFirstLevel;
  const el = live(root);
  if (!get || !el) return;
  const notes = qsa(el, "[data-cw-circle-rejoin-note]");
  if (!notes.length) return;
  void Promise.resolve()
    .then(get)
    .then(
      (label) => {
        const l = typeof label === "string" ? label.trim() : "";
        if (!l) return;
        const html = escapeHtml(rejoinNoteText(l));
        notes.forEach((n) => {
          n.innerHTML = html;
        });
      },
      () => undefined,
    );
}

const panelExtrasOnce = new WeakMap<object, Promise<PanelCircleExtras & { paidLine?: string }>>();

function readJsonOrNull(fetchImpl: FetchLike, url: string): Promise<unknown> {
  return fetchImpl(url, { credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : null))
    .catch(() => null);
}

/**
 * What the menu's Circle block adds once it is open and live: the one-line
 * unlock (from the member read's perks) and the "Yours now" row (the featured
 * read). Read once per page; either read failing costs only its own line.
 */
function readPanelCircleExtras(
  doc: object,
  fetchImpl: FetchLike,
  needMe = true,
): Promise<PanelCircleExtras & { paidLine?: string }> {
  let p = panelExtrasOnce.get(doc);
  if (p) return p;
  // `/me` only while the summary lacks the next level's perks and its threshold (BE-1's built summary sends
  // neither yet: BRIEF §9 ask). With them on the summary the menu draws both lines at once and reads nothing.
  p = Promise.all([
    needMe ? readJsonOrNull(fetchImpl, "/api/auth/proxy/client/loyalty/me") : Promise.resolve(null),
    readJsonOrNull(fetchImpl, "/api/auth/proxy/client/loyalty/rewards"),
  ]).then(([me, rewards]) => {
    const m = readCircle(me);
    const unlockLine =
      m && m.nextLevel
        ? unlockLineText(m.nextLevel.label, unlocksList(ownPerksOf(m), nextPerksOf(m), m.pointsPerEuro, m.earnPerEuro))
        : "";
    return { unlockLine, paidLine: m ? paidLineText(m) : "", rewards: readCircleRewards(rewards) };
  });
  panelExtrasOnce.set(doc, p);
  return p;
}

const hostStatusOnce = new WeakMap<object, Promise<CircleStatus | null>>();

/**
 * The host's public status (`circleStatus`), asked once per page and only after the member read says the Circle is
 * live for her. Anything but a status with levels is null (the parts that need it then wait, never guess).
 */
function readHostStatus(opts: HydrateOptions): Promise<CircleStatus | null> {
  const get = opts.circleStatus;
  if (typeof get !== "function") return Promise.resolve(null);
  let p = hostStatusOnce.get(get);
  if (!p) {
    p = Promise.resolve()
      .then(get)
      .then(
        (st): CircleStatus | null => {
          if (!st || typeof st !== "object") return null;
          // The site's own parsed status (it carries `retailBoostPct`), else the raw public answer, read here.
          const parsed = typeof (st as CircleStatus).retailBoostPct === "number" && Array.isArray((st as CircleStatus).levels) ? (st as CircleStatus) : readCircleStatus(st);
          return parsed && parsed.levels.length ? parsed : null;
        },
        () => null,
      );
    hostStatusOnce.set(get, p);
  }
  return p;
}

const igBound = new WeakSet<object>();
const igSent = new Set<string>();

/**
 * The Instagram follow rows (signed in, live): the tap opens the brand's
 * profile by itself (a plain link, new tab); the award rides along ONCE per
 * brand per page, fire-and-forget (`keepalive`), and never holds the link up.
 * The server is idempotent anyway (ALREADY_DONE).
 */
function bindCircleInstagram(doc: MinimalDocument, fetchImpl: FetchLike | undefined): void {
  if (!fetchImpl || igBound.has(doc)) return;
  igBound.add(doc);
  doc.addEventListener(
    "click",
    (e: MinimalMouseEvent) => {
      const a = closestOf(e.target, "[data-cw-circle-ig]");
      if (!a) return;
      const brandId = a.getAttribute("data-cw-circle-ig") || "";
      if (!brandId || igSent.has(brandId)) return;
      igSent.add(brandId);
      const call = circleInstagramCall(brandId);
      void Promise.resolve()
        .then(() =>
          fetchImpl(call.path, {
            method: call.method,
            credentials: "same-origin",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(call.body),
            keepalive: true,
          }),
        )
        .catch(() => undefined);
    },
    false,
  );
}

const copyBound = new WeakSet<object>();

/**
 * "Copy my link" on the Refer a friend card (KIT-2, X8: the website says "Copy my link"): her share link goes on the
 * clipboard, and the card's status line says so. Without a clipboard the link is shown to copy by hand.
 */
function bindCircleCopy(doc: MinimalDocument): void {
  if (copyBound.has(doc)) return;
  copyBound.add(doc);
  doc.addEventListener(
    "click",
    (e: MinimalMouseEvent) => {
      const b = closestOf(e.target, "[data-cw-circle-copy]");
      if (!b) return;
      e.preventDefault();
      const link = b.getAttribute("data-cw-circle-copy") || "";
      const sec = closestOf(b, '[data-cw-circle="earn-cards"]');
      const msg = sec ? qs(sec, "[data-cw-circle-copy-msg]") : null;
      const say = (text: string) => {
        if (msg) msg.innerHTML = escapeHtml(text);
      };
      const clip = (globalThis as { navigator?: { clipboard?: { writeText?: (t: string) => Promise<void> } } }).navigator?.clipboard;
      if (!link) return;
      if (!clip || typeof clip.writeText !== "function") {
        say(`Your link: ${link}`);
        return;
      }
      void clip.writeText(link).then(
        () => say("Link copied. Send it to a friend."),
        () => say(`Your link: ${link}`),
      );
    },
    false,
  );
}

/** The photo the marks are currently painted with (exported for tests/hosts). */
export function accountMarkPhotoUrl(): string | null {
  return currentAvatarUrl;
}

/** Upgrade one guest chip to its signed-in appearance from the host cookie. */
export function hydrateAccountMark(el: MinimalElement, cookie: string): void {
  const st = accountMarkState(cookie);
  // Signed out is a legitimate final state — the guest glyph the server already
  // rendered. Nothing changes, so there is no re-render and no flash (4.1 / W-1).
  if (!st.signedIn) return;
  el.setAttribute("data-cw-session", "in");
  el.setAttribute("aria-label", st.ariaLabel);
  el.setAttribute("href", st.href);
  el.setAttribute("aria-haspopup", "dialog");
  if (!el.getAttribute("aria-expanded")) el.setAttribute("aria-expanded", "false");
  if (st.initials) el.setAttribute("data-cw-initials", st.initials);
  el.innerHTML = accountMarkSignedInHTML(st.initials, currentAvatarUrl);
}

/** Hydrate every account mark in the document from the current cookie. */
export function hydrateAccountMarks(doc: MinimalDocument): void {
  const cookie = doc.cookie || "";
  const marks = doc.querySelectorAll(`[${ACCOUNT_MARK_ATTR}]`);
  for (let i = 0; i < marks.length; i++) hydrateAccountMark(marks[i], cookie);
}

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
export function loadAccountMarkPhoto(
  doc: MinimalDocument,
  fetchImpl?: FetchLike,
  storage?: StorageLike | null,
): Promise<void> {
  if (!readSignedInHint(doc.cookie || "")) {
    currentAvatarUrl = null;
    return Promise.resolve();
  }

  const cached = readCachedAvatar(storage);
  if (cached) {
    currentAvatarUrl = cached;
    hydrateAccountMarks(doc);
    return Promise.resolve();
  }
  if (!fetchImpl) return Promise.resolve();

  return fetchImpl("/api/auth/session", { credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : null))
    .then((body) => {
      const url = avatarUrlFromSession(body);
      currentAvatarUrl = url;
      writeCachedAvatar(storage, url);
      if (url) hydrateAccountMarks(doc);
    })
    .catch(() => {
      /* W-9: a failed read is a mark without a photo, never a sign-out */
    });
}

function readCachedAvatar(storage?: StorageLike | null): string | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(AVATAR_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { url?: unknown; at?: unknown };
    const at = typeof parsed.at === "number" ? parsed.at : 0;
    if (Date.now() - at > AVATAR_CACHE_TTL_MS) {
      storage.removeItem(AVATAR_CACHE_KEY);
      return null;
    }
    return sanitizeAvatarUrl(parsed.url);
  } catch {
    return null;
  }
}

function writeCachedAvatar(storage: StorageLike | null | undefined, url: string | null): void {
  if (!storage) return;
  try {
    storage.setItem(AVATAR_CACHE_KEY, JSON.stringify({ url, at: Date.now() }));
  } catch {
    /* private mode, blocked storage: the photo is simply re-read next page */
  }
}

export interface FetchLike {
  (
    url: string,
    init?: {
      credentials?: string;
      method?: string;
      headers?: Record<string, string> | { get?(name: string): string | null };
      body?: string;
      redirect?: string;
      keepalive?: boolean;
    },
  ): Promise<{
    ok: boolean;
    status: number;
    json(): Promise<unknown>;
    headers?: { get(name: string): string | null };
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
  circleJewel?: () => Promise<{ hydrateJewels(root: unknown): () => void }>;
  /** Circle v2: photos and booking links per featured service id (the menu's "Yours now", the reward cards). */
  circleArt?: Record<string, { img?: string; href?: string } | undefined>;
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
  circlePlaces?: { menu?: boolean; overview?: boolean; rewards?: boolean };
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
  jewelHost?: { hydrate(root: unknown): void; release(root: unknown): void };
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
export function circleOnFor(opts: Pick<HydrateOptions, "circle" | "circleV2">, siteBrand: string): boolean {
  let on = false;
  if (opts.circleV2 !== undefined) {
    try {
      on = typeof opts.circleV2 === "function" ? opts.circleV2() === true : opts.circleV2 === true;
    } catch {
      on = false;
    }
  } else {
    on = opts.circle === true;
  }
  return on && circleAllowedOn(siteBrand);
}

/** ADDENDUM KIT-6: the places, each true unless the host says false. */
export function circlePlacesOf(opts: Pick<HydrateOptions, "circlePlaces">): { menu: boolean; overview: boolean; rewards: boolean } {
  const p = opts.circlePlaces ?? {};
  return { menu: p.menu !== false, overview: p.overview !== false, rewards: p.rewards !== false };
}

const BACKDROP_ID = "carisma-account-backdrop";

function cookieFallbackSession(cookie: string): Record<string, unknown> {
  return {
    signedIn: true,
    initials: readInitialsHint(cookie),
    profile: {},
    upcoming: [],
  };
}

function setOpen(doc: MinimalDocument, mountId: string, open: boolean): void {
  const mount = doc.getElementById(mountId);
  const backdrop = doc.getElementById(BACKDROP_ID);
  if (open) {
    mount?.removeAttribute?.("hidden");
    backdrop?.removeAttribute?.("hidden");
  } else {
    mount?.setAttribute("hidden", "");
    backdrop?.setAttribute("hidden", "");
  }
  const marks = doc.querySelectorAll(`[${ACCOUNT_MARK_ATTR}]`);
  for (let i = 0; i < marks.length; i++) {
    marks[i].setAttribute("aria-expanded", open ? "true" : "false");
  }
}

function injectChrome(doc: MinimalDocument): void {
  if (doc.getElementById(ACCOUNT_CHROME_STYLE_ID)) return;
  const parent = doc.head || doc.body;
  const createElement = bindCreateElement(doc);
  if (!createElement || !parent) return;
  const style = createElement("style");
  style.setAttribute("id", ACCOUNT_CHROME_STYLE_ID);
  style.innerHTML = ACCOUNT_CHROME_CSS;
  parent.appendChild(style);
}

function ensureMounts(doc: MinimalDocument, mountId: string): MinimalElement | null {
  let mount = doc.getElementById(mountId);
  const createElement = bindCreateElement(doc);
  const body = doc.body;
  if (!mount && createElement && body) {
    mount = createElement("div");
    mount.setAttribute("id", mountId);
    mount.setAttribute("hidden", "");
    body.appendChild(mount);
  }
  if (!doc.getElementById(BACKDROP_ID) && createElement && body) {
    const backdrop = createElement("div");
    backdrop.setAttribute("id", BACKDROP_ID);
    backdrop.setAttribute("hidden", "");
    backdrop.setAttribute("data-carisma-panel-backdrop", "");
    body.appendChild(backdrop);
  }
  return mount;
}

/** Chrome throws Illegal invocation if createElement is called unbound. */
function bindCreateElement(
  doc: MinimalDocument,
): ((tag: string) => MinimalElement) | null {
  const fn = doc.createElement;
  if (typeof fn !== "function") return null;
  return fn.bind(doc);
}

function postLogout(
  fetchImpl: FetchLike,
  everywhere: boolean,
  navigate: (url: string) => void,
  storage?: StorageLike | null,
): void {
  try {
    storage?.removeItem(AVATAR_CACHE_KEY);
  } catch {
    /* ignore */
  }
  currentAvatarUrl = null;
  void fetchImpl("/api/auth/logout", {
    method: "POST",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(everywhere ? { everywhere: true } : {}),
    redirect: "manual",
  })
    .then((r) => {
      const loc = r.headers && typeof r.headers.get === "function" ? r.headers.get("location") : null;
      navigate(loc || "/");
    })
    .catch(() => {
      navigate("/");
    });
}

function matches(el: MinimalElement | null, attr: string): boolean {
  if (!el) return false;
  if (el.getAttribute(attr) !== null) return true;
  const hit = el.closest ? el.closest(`[${attr}]`) : null;
  return Boolean(hit);
}

/**
 * Mount the panel: on a click of a signed-in mark, make the ONE authenticated read
 * and open the dialog. A failed read still opens the panel with Sign out (the CEO
 * must be able to leave) — it never signs anyone out by itself (W-9).
 */
export function mountAccountPanel(doc: MinimalDocument, opts: HydrateOptions = {}): void {
  if (panelBound.has(doc)) return;
  panelBound.add(doc);
  const mountId = opts.panelMountId || "carisma-account-panel";
  try {
    injectChrome(doc);
    ensureMounts(doc, mountId);
  } catch {
    /* panel chrome is optional; a throw here used to white-screen the host page */
  }
  const navigate = opts.navigate || (() => {});
  const fetchImpl = opts.fetchImpl;

  const close = () => setOpen(doc, mountId, false);
  /** ADDENDUM KIT-6: the site's own brand first, the host's guess only when the site gave none. */
  const siteBrand = () =>
    opts.siteBrand ?? siteBrandFromHost((doc as unknown as { location?: { host?: string } }).location?.host ?? "");

  const openPanel = (body: unknown, places: { menu: boolean; rewards: boolean }) => {
    const mount = ensureMounts(doc, mountId);
    if (!mount) return;
    const model = buildPanelModel(body);
    disposeCircleJewels(mount);
    mount.innerHTML = accountPanelHTML(
      model,
      {
        art: opts.circleArt,
        poster: opts.circlePoster ?? null,
        bookHref: opts.bookHref,
        photo: opts.circleRewardPhoto,
      },
      { ...places, listing: opts.circleListing },
    );
    setOpen(doc, mountId, true);
    // KIT-6 strict listing: no Card (and nothing read for it) beside a visit the server did not mark eligible.
    if (!places.menu || (opts.circleListing === "strict" && !model.circleEligibleAll)) return;
    if (model.circleLeft) nameFirstLevel(mount, opts);
    if (!model.circle) return;
    hydrateCircleJewels(mount, opts);
    // KIT-1: the "Credit and rewards" row's subtitle names the API's level count ("all five levels").
    void readHostStatus(opts).then((st) => {
      const sub = qs(mount, "[data-cw-circle-levels-sub]");
      const text = st ? panelRewardsSubText(st.levels.length) : "";
      if (!sub || !text || sub.innerHTML) return;
      sub.innerHTML = escapeHtml(text);
      sub.removeAttribute?.("hidden");
    });
    if (!fetchImpl) return;
    const s = model.circle;
    const needMe = !(s.nextLevel ? s.nextLevelPerks && s.spendThisYearCents !== null : true);
    void readPanelCircleExtras(doc, fetchImpl, needMe).then((x) => {
      const card = qs(mount, '[data-cw-circle="panel"]');
      if (!card) return;
      const track = qs(card, ".cc-menu__sec .cc-track");
      // The caption "€710 of €1,000 paid this year", from /me when the summary could not draw it.
      const row = track ? qs(track, ".cc-track-row") : null;
      if (x.paidLine && row && !qs(track, ".cc-track-cap") && s.nextLevel) {
        row.insertAdjacentHTML?.(
          "afterend",
          `<p class="cc-track-cap" data-clarity-mask="True"><span>${escapeHtml(x.paidLine)}</span><span>${escapeHtml(s.nextLevel.label)}</span></p>`,
        );
      }
      if (x.unlockLine && track && !qs(track, ".cc-track-line")) {
        track.insertAdjacentHTML?.("beforeend", `<p class="cc-track-line">${escapeHtml(x.unlockLine)}</p>`);
      }
      const now = qs(card, '[data-cw-circle-slot="menu-now"]');
      // W-5: no "Yours now" row while a review holds her spending (the hold sentence says why).
      if (now && !now.innerHTML && !s.onHold) now.innerHTML = circleNowRowHTML(x.rewards ?? null, opts.circleArt, opts.circleRewardPhoto);
    });
  };

  doc.addEventListener("click", (e: MinimalMouseEvent) => {
    const t = e.target;
    if (matches(t, "data-carisma-panel-close") || matches(t, "data-carisma-panel-backdrop") || t?.getAttribute("id") === BACKDROP_ID) {
      e.preventDefault();
      close();
      return;
    }
    if (matches(t, "data-carisma-signout-all")) {
      e.preventDefault();
      if (fetchImpl) postLogout(fetchImpl, true, navigate, opts.storage);
      return;
    }
    if (matches(t, "data-carisma-signout")) {
      e.preventDefault();
      if (fetchImpl) postLogout(fetchImpl, false, navigate, opts.storage);
      return;
    }
    // Carisma Circle: a member who left rejoins from the panel row (B3b), then
    // lands on Credit & rewards, which reads the fresh start.
    if (matches(t, "data-cw-circle-rejoin")) {
      e.preventDefault();
      const btn = closestOf(t, "[data-cw-circle-rejoin]") ?? live(t);
      if (!fetchImpl || !btn || btn.getAttribute("aria-disabled") === "true") return;
      const restore = setBusy(btn, "Rejoining…");
      void postJson(fetchImpl, circleRejoinCall()).then((r) => {
        if (r.ok && readRejoined(r.body)) {
          close();
          navigate(CIRCLE_HREF);
          return;
        }
        if (r.status === 401) {
          navigate(`/member?next=${encodeURIComponent(CIRCLE_HREF)}`);
          return;
        }
        restore();
        const msg = qs(doc.getElementById(mountId), "[data-cw-circle-rejoin-msg]");
        if (msg) msg.innerHTML = escapeHtml(GENERIC_FAILURE);
      });
      return;
    }
    const mark = t && typeof t.closest === "function" ? t.closest(`[${ACCOUNT_MARK_ATTR}]`) : null;
    if (!mark || mark.getAttribute("data-cw-session") !== "in") return;
    e.preventDefault();
    const mount = doc.getElementById(mountId);
    if (mount && mount.getAttribute("hidden") === null && mount.innerHTML) {
      close();
      return;
    }
    const fallback = cookieFallbackSession(doc.cookie || "");
    /* KIT-6: the switch and the places are read at THIS open (a clinic's per-page rule). The loyalty fold is asked
       only when the menu may show the Card or the Credit & rewards link; off, the read is exactly as before. */
    const on = circleOnFor(opts, siteBrand());
    const where = circlePlacesOf(opts);
    const places = { menu: on && where.menu, rewards: on && where.rewards };
    if (!fetchImpl) {
      openPanel(fallback, places);
      return;
    }
    fetchImpl(places.menu || places.rewards ? PANEL_SESSION_URL_CIRCLE : PANEL_SESSION_URL, { credentials: "same-origin" })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        openPanel(body && typeof body === "object" ? body : fallback, places);
      })
      .catch(() => {
        openPanel(fallback, places);
      });
  }, false);

  doc.addEventListener(
    "keydown",
    (e: MinimalMouseEvent) => {
      if (e.key === "Escape") close();
    },
    false,
  );
  // Circle v2: the Instagram rows' award (only on a site that opted in to Circle; inert where no row is drawn).
  if (opts.circle === true || opts.circleV2 !== undefined) bindCircleInstagram(doc, fetchImpl);
}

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
  referLadder?: Array<{ friend: number; cents: number }> | null;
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
export function classifyRead(ok: boolean, status: number, body: unknown): ReadResult {
  if (!ok) return { state: "failed", status, body: null };
  const inner = unwrapEnvelope(body);
  let empty = false;
  if (Array.isArray(inner)) empty = inner.length === 0;
  else if (inner && typeof inner === "object") {
    const data = (inner as Record<string, unknown>).data;
    empty = Array.isArray(data) && data.length === 0;
  } else if (inner === null || inner === undefined) empty = true;
  return { state: empty ? "empty" : "ok", status, body };
}

/** The brand a host serves, for the cross-brand label on a card. "" when unknown. */
export function siteBrandFromHost(host: string): string {
  const h = String(host || "").toLowerCase();
  if (h.includes("aesthetics")) return "Carisma Aesthetics";
  if (h.includes("slimming")) return "Carisma Slimming";
  if (h.includes("hairclinic") || h.includes("hair-clinic")) return "Carisma Hair Clinic";
  if (h.includes("pulse")) return "Pulse";
  if (h.includes("carismaspa") || h.includes("spa.")) return "Carisma Spa";
  return "";
}

type Listenable = { addEventListener?: (t: string, h: (e: MinimalMouseEvent) => void) => void };

/* ── DOM seams ─────────────────────────────────────────────────────────────
   dom.ts is deliberately minimal and shared; the portal needs a few more
   members of the real DOM (dialogs, focus, attributes on many nodes). They
   are declared here and reached through `unknown`, exactly as the rest of
   this file does — the real browser satisfies them structurally. */
interface LiveEl extends MinimalElement {
  querySelector?(s: string): LiveEl | null;
  querySelectorAll?(s: string): ArrayLike<LiveEl>;
  addEventListener?(t: string, h: (e: LiveEvent) => void): void;
  insertAdjacentHTML?(where: string, html: string): void;
  focus?(opts?: { preventScroll?: boolean }): void;
  remove?(): void;
  showModal?(): void;
  close?(): void;
  scrollIntoView?(opts?: Record<string, string>): void;
  getBoundingClientRect?(): { left: number; right: number; top: number; bottom: number };
  hasAttribute?(n: string): boolean;
  hidden?: boolean;
  value?: string;
  open?: boolean;
  isConnected?: boolean;
  style?: Record<string, string>;
  outerHTML?: string;
}
interface LiveEvent extends MinimalMouseEvent {
  clientX?: number;
  clientY?: number;
}
function live(el: unknown): LiveEl | null {
  return (el as LiveEl | null) ?? null;
}
function qs(el: unknown, sel: string): LiveEl | null {
  return live(el)?.querySelector?.(sel) ?? null;
}
function qsa(el: unknown, sel: string): LiveEl[] {
  const list = live(el)?.querySelectorAll?.(sel);
  return list ? Array.from(list) : [];
}
function closestOf(el: unknown, sel: string): LiveEl | null {
  return (live(el)?.closest?.(sel) as LiveEl | null) ?? null;
}

const portalListBound = new WeakSet<object>();
const portalCircleBound = new WeakSet<object>();
const portalCircleWalletBound = new WeakSet<object>();

/** The Circle card's Wallet button: the pass door answers `{url}` (a download or a save link, https only). */
function bindCircleWallet(mount: MinimalElement, readT: (url: string) => Promise<ReadResult>, navigate: (url: string) => void): void {
  const host = live(mount);
  if (!host || portalCircleWalletBound.has(mount)) return;
  portalCircleWalletBound.add(mount);
  host.addEventListener?.("click", (e: LiveEvent) => {
    const btn = closestOf(e.target, "[data-cw-circle-wallet]");
    if (!btn) return;
    const which = btn.getAttribute("data-cw-circle-wallet") === "google" ? "google" : "apple";
    const done = setBusy(btn, "Opening wallet…");
    void readT(circleWalletCardCall(which).path).then((r) => {
      const inner = unwrapEnvelope(r.body) as Record<string, unknown> | null;
      const url = inner && typeof inner.url === "string" ? inner.url : "";
      done();
      if (r.state !== "failed" && /^https:\/\//.test(url)) navigate(url);
      else announce(mount, GENERIC_FAILURE, "bad");
    });
  });
}

/**
 * "Show more" under the Carisma credit activity: the next page, appended.
 * A failed page leaves the button for another try; nothing else changes.
 */
function bindCircleMore(mount: MinimalElement, readT: (url: string) => Promise<ReadResult>): void {
  live(mount)?.addEventListener?.("click", (e: LiveEvent) => {
    const btn = closestOf(e.target, "[data-cw-circle-more]");
    if (!btn) return;
    e.preventDefault?.();
    const cursor = btn.getAttribute("data-cw-circle-more") || "";
    if (!cursor || btn.getAttribute("aria-busy") === "true") return;
    btn.setAttribute("aria-busy", "true");
    readT(`/api/auth/proxy/client/loyalty/activity?cursor=${encodeURIComponent(cursor)}&limit=20`).then((r) => {
      btn.removeAttribute?.("aria-busy");
      const page = r.state === "failed" ? null : readCircleActivity(r.body);
      if (!page) return;
      qs(mount, "[data-cw-circle-activity]")?.insertAdjacentHTML?.("beforeend", circleActivityRowsHTML(page.items));
      if (page.nextCursor) btn.setAttribute("data-cw-circle-more", page.nextCursor);
      else btn.remove?.();
    });
  });
}
const portalMembershipBound = new WeakSet<object>();

const GENERIC_FAILURE = "That didn't go through. Nothing has changed — try again.";

/**
 * Write a toast into the shell's persistent status region. An optional action
 * ("Update your calendar") rides with it as a real button, handled by the
 * mount's delegated listener through `data-cw-toast-action`.
 */
function announce(
  mount: MinimalElement,
  text: string,
  tone: "ok" | "bad" = "ok",
  action?: { label: string; key: string },
): void {
  const region = qs(mount, ".cw-status");
  if (!region) return;
  const clean = text.replace(/[<>&]/g, "");
  region.innerHTML =
    `<p class="cw-toast cw-toast--${tone}"><span class="cw-toast__text">${clean}</span>` +
    (action
      ? `<button type="button" class="cw-toast__action" data-cw-toast-action="${action.key}">${action.label.replace(/[<>&"]/g, "")}</button>`
      : "") +
    `</p>`;
  const clear = () => {
    if (region.innerHTML.includes(clean)) region.innerHTML = "";
  };
  try {
    setTimeout(clear, action ? 12000 : 7000);
  } catch {
    /* no timers (a test host): the toast simply stays */
  }
}

/** A button mid-request: disabled to a second tap, saying what it is doing. */
function setBusy(btn: MinimalElement, label: string): () => void {
  const html = btn.innerHTML;
  const cls = btn.getAttribute("class") || "";
  btn.setAttribute("aria-disabled", "true");
  btn.setAttribute("class", `${cls} is-busy`);
  btn.innerHTML = label;
  return () => {
    btn.removeAttribute?.("aria-disabled");
    btn.setAttribute("class", cls);
    btn.innerHTML = html;
  };
}

/** Keep the current tab in view on a phone's scrolling tab row. */
function revealCurrentTab(mount: MinimalElement): void {
  type Box = { getBoundingClientRect?: () => { left: number; right: number } };
  const navEl = qs(mount, ".cw-nav") as unknown as
    | (Box & { scrollWidth?: number; clientWidth?: number; scrollLeft?: number })
    | null;
  const cur = qs(mount, '.cw-nav [aria-current="page"]') as unknown as Box | null;
  if (!navEl || !cur?.getBoundingClientRect || !navEl.getBoundingClientRect) return;
  if ((navEl.scrollWidth ?? 0) <= (navEl.clientWidth ?? 0)) return;
  // Relative to the row itself, so it holds whatever the tab's offsetParent is.
  const delta = cur.getBoundingClientRect().left - navEl.getBoundingClientRect().left - 16;
  navEl.scrollLeft = Math.max(0, (navEl.scrollLeft ?? 0) + delta);
}

/* ── D5 (account-elevation, 1 Dec 2026): the rail's "{n} to pay" on Payments ───────────────────────────────── */

/** Where the count is cached for the tab (the kit's session storage), and for how long. */
export const RAIL_DUE_CACHE_KEY = "cw-rail-due";
export const RAIL_DUE_TTL_MS = 60_000;
const RAIL_DUE_URL = "/api/auth/proxy/client/account/statement";

/** How many lines the member has to pay, exactly as the Payments page counts them ("To pay", n): 0 when nothing is owed. */
export function railDueCount(body: unknown): number {
  const m = buildStatementModel(body);
  return m.due.length > 0 && m.totalDue > 0 ? m.due.length : 0;
}

/** The badge's words. */
export function railDueText(n: number): string {
  return `${n} to pay`;
}

/**
 * The count for the rail badge: from the tab's cache when it is under 60 s old and was written for this member
 * (`who`, the masked email), else ONE read of the statement the Payments page already uses. Never retried; a failed
 * read (or a body we cannot read) answers null and writes nothing, so the badge simply stays away.
 */
export function readRailDue(o: {
  fetchImpl: FetchLike;
  storage?: StorageLike | null;
  who: string;
  now?: () => number;
}): Promise<number | null> {
  const now = o.now ?? Date.now;
  try {
    const raw = o.storage?.getItem(RAIL_DUE_CACHE_KEY);
    if (raw) {
      const c = JSON.parse(raw) as { n?: unknown; at?: unknown; who?: unknown };
      const age = now() - Number(c.at);
      if (c.who === o.who && Number.isInteger(c.n) && Number(c.n) >= 0 && age >= 0 && age < RAIL_DUE_TTL_MS) {
        return Promise.resolve(Number(c.n));
      }
    }
  } catch {
    /* unreadable cache: read once */
  }
  return o
    .fetchImpl(RAIL_DUE_URL, { credentials: "same-origin" })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then(
      (body) => {
        const n = railDueCount(body);
        try {
          o.storage?.setItem(RAIL_DUE_CACHE_KEY, JSON.stringify({ n, at: now(), who: o.who }));
        } catch {
          /* private mode: the next page reads again */
        }
        return n;
      },
      () => null,
    );
}

/** Write the badge into a painted shell: the words when n > 0, otherwise left empty and hidden. */
export function fillRailDue(mount: MinimalElement, n: number | null): void {
  const el = qs(mount, "[data-cw-rail-due]");
  if (!el || !n || n <= 0) return;
  el.innerHTML = escapeHtml(railDueText(n));
  el.removeAttribute?.("hidden");
}

/**
 * QC-CEO-1126 UX-15: the phone's tab row says it scrolls. The rail carries `data-cw-more-start` /
 * `data-cw-more-end` while there are tabs off either edge; the styles fade that edge and show a
 * chevron, so a cut label always comes with a cue. Re-marked on every scroll of the row.
 */
export function markTabScroll(mount: MinimalElement): void {
  type Row = {
    scrollWidth?: number;
    clientWidth?: number;
    scrollLeft?: number;
    addEventListener?: (t: string, f: () => void, o?: unknown) => void;
  };
  const navEl = qs(mount, ".cw-nav") as unknown as Row | null;
  const rail = qs(mount, ".cw-rail");
  if (!navEl || !rail) return;
  const mark = () => {
    const over = (navEl.scrollWidth ?? 0) - (navEl.clientWidth ?? 0);
    const left = navEl.scrollLeft ?? 0;
    const start = over > 1 && left > 2;
    const end = over > 1 && left < over - 2;
    if (start) rail.setAttribute("data-cw-more-start", "");
    else rail.removeAttribute?.("data-cw-more-start");
    if (end) rail.setAttribute("data-cw-more-end", "");
    else rail.removeAttribute?.("data-cw-more-end");
  };
  mark();
  navEl.addEventListener?.("scroll", mark, { passive: true });
  (globalThis as unknown as { addEventListener?: (t: string, f: () => void) => void }).addEventListener?.("resize", mark);
}

/** Put text on the clipboard. False when the browser has none or refuses (an http page, a denied permission). */
function clipboardWrite(text: string): Promise<boolean> {
  const nav = (globalThis as unknown as { navigator?: { clipboard?: { writeText?: (t: string) => Promise<void> } } })
    .navigator;
  const clip = nav?.clipboard;
  if (!text || !clip || typeof clip.writeText !== "function") return Promise.resolve(false);
  try {
    return clip.writeText(text).then(
      () => true,
      () => false,
    );
  } catch {
    return Promise.resolve(false);
  }
}

type ShareData = { title?: string; text?: string; url?: string };

/** The phone's share sheet. "unavailable" when there is none, so the caller can copy instead. */
function nativeShare(data: ShareData): Promise<"shared" | "cancelled" | "unavailable"> {
  const nav = (
    globalThis as unknown as {
      navigator?: { share?: (d: ShareData) => Promise<void>; canShare?: (d: ShareData) => boolean };
    }
  ).navigator;
  if (!nav || typeof nav.share !== "function") return Promise.resolve("unavailable");
  try {
    if (typeof nav.canShare === "function" && !nav.canShare(data)) return Promise.resolve("unavailable");
    return nav.share(data).then(
      () => "shared" as const,
      // Closing the sheet is the member's choice, not a failure to report.
      (e: unknown) => ((e as { name?: string } | null)?.name === "AbortError" ? ("cancelled" as const) : ("unavailable" as const)),
    );
  } catch {
    return Promise.resolve("unavailable");
  }
}

/** Hand a file to the member: a Blob URL and a download link, clicked once. */
function downloadFile(doc: MinimalDocument, name: string, text: string, type: string): boolean {
  const g = globalThis as unknown as {
    Blob?: new (parts: string[], opts: { type: string }) => unknown;
    URL?: { createObjectURL?(b: unknown): string; revokeObjectURL?(u: string): void };
  };
  const make = bindCreateElement(doc);
  if (!g.Blob || !g.URL?.createObjectURL || !make || !doc.body) return false;
  const url = g.URL.createObjectURL(new g.Blob([text], { type }));
  const a = make("a") as LiveEl;
  a.setAttribute("href", url);
  a.setAttribute("download", name);
  a.setAttribute("hidden", "");
  doc.body.appendChild(a);
  (a as unknown as { click?: () => void }).click?.();
  try {
    setTimeout(() => {
      g.URL?.revokeObjectURL?.(url);
      a.remove?.();
    }, 1000);
  } catch {
    /* ignore */
  }
  return true;
}

/** What a calendar entry needs, whichever view the booking came from. */
interface CalendarEntry {
  id: string;
  startIso: string;
  endIso: string;
  treatment: string;
  brand: string;
  venue: string;
  address: string;
  sequence: number;
}

function calendarFromModel(m: BookingDetailModel, sequence = 0): CalendarEntry {
  return {
    id: m.id,
    startIso: m.startIso,
    endIso: m.endIso,
    treatment: bookingTreatment(m),
    brand: m.brand,
    venue: m.venue,
    address: m.address,
    sequence,
  };
}

function downloadCalendar(doc: MinimalDocument, e: CalendarEntry): boolean {
  const host = (doc as unknown as { location?: { host?: string } }).location?.host || "carisma";
  const ics = buildIcs({
    id: e.id,
    host,
    startIso: e.startIso,
    endIso: e.endIso,
    summary: [e.treatment, e.brand].filter(Boolean).join(" · "),
    location: icsLocation(e.venue, e.address),
    sequence: e.sequence,
  });
  if (!ics) return false;
  return downloadFile(doc, icsFileName(e.startIso), ics, "text/calendar;charset=utf-8");
}

/** The dialog's inner markup, from the frame builder (the element itself stays open). */
function innerOfDialog(html: string): string {
  return html.replace(/^<dialog[^>]*>/, "").replace(/<\/dialog>$/, "");
}

/** The club number already in the site header, when the host did not pass one. */
function phoneAlreadyOnPage(doc: MinimalDocument): string {
  const links = doc.querySelectorAll?.('a[href^="tel:"]');
  const href = links && links.length ? links[0].getAttribute?.("href") || "" : "";
  return href.replace(/^tel:/i, "").trim();
}

/** Each mount's generation: an unmount (or a re-mount for another tab) makes every older read's jewels a no-op. */
const portalGen = new WeakMap<object, number>();

/**
 * Mount the account portal. Returns its unmount (React's effect cleanup): every live jewel the portal drew is
 * disposed and a read that answers later mounts none (a dead tab never holds GPU buffers or the shared
 * WebGL context).
 */
export function mountAccountPortal(doc: MinimalDocument, opts: PortalMountOptions = {}): () => void {
  const mountId = opts.portalMountId || "carisma-account-portal";
  const el = doc.getElementById(mountId) as unknown as object | null;
  if (el) portalGen.set(el, (portalGen.get(el) ?? 0) + 1);
  mountAccountPortalOnce(doc, opts);
  return () => {
    if (!el) return;
    portalGen.set(el, (portalGen.get(el) ?? 0) + 1);
    disposeCircleJewels(el);
  };
}

function mountAccountPortalOnce(doc: MinimalDocument, opts: PortalMountOptions): void {
  try {
    injectChrome(doc);
  } catch {
    /* portal chrome is optional */
  }
  const mountId = opts.portalMountId || "carisma-account-portal";
  const mount = doc.getElementById(mountId);
  const navigate = opts.navigate || (() => {});
  const path = opts.path || currentPath(doc);
  const bookingId = bookingIdFromPath(path);
  const view: PortalView = bookingId ? "booking" : opts.view || "home";
  const next = view === "home" ? "/account" : bookingId ? path : `/account/${view}`;
  const loc = (doc as unknown as { location?: { host?: string; origin?: string; search?: string } }).location;
  /** The query as the member arrived — read once, before a return from Stripe is tidied off the URL. */
  const initialSearch = loc?.search ?? "";
  const siteBrand = opts.siteBrand ?? siteBrandFromHost(loc?.host ?? "");
  const referRail = opts.referRail === true;
  /* KIT-6: the switch read at THIS mount (`circleV2` when given, else `circle`; allow-list sites only), and where
     the Circle may show. `circleRail` keeps its meaning — the Circle is on for this site — and gates the member
     read; Overview's block / the Wallet line and Credit & rewards each also need their place. */
  const circleRail = circleOnFor(opts, siteBrand);
  const places = circlePlacesOf(opts);
  const circleOverview = circleRail && places.overview;
  const circleRewards = circleRail && places.rewards;
  const extras = {
    siteBrand,
    bookHref: opts.bookHref,
    contactPhone: opts.contactPhone,
    referRail,
    circleRail,
    circleOverview: places.overview,
    circleRewardsRail: places.rewards,
  };
  /** Every shell this mount paints knows the site, so the rail shows only this site's sections. */
  const shellHTML = (o: Parameters<typeof portalShellHTML>[0]): string =>
    portalShellHTML({ siteBrand, referRail, circleRail: circleRewards, ...o });

  if (!readSignedInHint(doc.cookie || "")) {
    navigate(`/member?next=${encodeURIComponent(next)}`);
    return;
  }
  if (!mount) return;
  // Credit & rewards on a site that did not opt in (or Medical, or a site that keeps the Circle off this place):
  // the page does not exist for this site — back to the account, nothing drawn.
  if (view === "rewards" && !circleRewards) {
    navigate("/account");
    return;
  }
  const fetchImpl = opts.fetchImpl;
  const fallback = cookieFallbackSession(doc.cookie || "");
  if (!fetchImpl) {
    // No fetch seam (a server render, a test host): paint what the cookie
    // knows rather than an empty page. Never the booking view — one booking
    // is entirely server data, and a shell with no booking in it would read
    // as "this booking is gone".
    if (view !== "booking") mount.innerHTML = accountPortalHTML(buildPortalModel(fallback, view, extras));
    return;
  }

  const readT = (url: string): Promise<ReadResult> =>
    fetchImpl(url, { credentials: "same-origin" }).then(
      (r) =>
        r.ok
          ? r.json().then(
              (body) => classifyRead(true, r.status, body),
              () => classifyRead(false, r.status, null),
            )
          : classifyRead(false, r.status, null),
      () => classifyRead(false, 0, null),
    );
  const signIn = () => navigate(`/member?next=${encodeURIComponent(next)}`);

  /** This mount's generation (see mountAccountPortal): a late read never draws a jewel into a dead mount. */
  const myGen = portalGen.get(mount as unknown as object) ?? 0;
  const current = () => (portalGen.get(mount as unknown as object) ?? 0) === myGen;
  const hydrateHere = (root: unknown) => {
    if (current()) hydrateCircleJewels(root, opts, mount);
  };
  /** ADDENDUM KIT-4: "Your card" on Credit & rewards, only on a phone Wallet AND circle.<platform> AND the host. */
  let circleWalletOnce: Promise<{ apple: boolean; google: boolean }> | null = null;
  const fillCircleWallet = () => {
    if (opts.circleWallet !== true || view !== "rewards" || !circleNow || circleNow.kind !== "live") return;
    const nav = (globalThis as { navigator?: { userAgent?: string; maxTouchPoints?: number } }).navigator;
    const which = circleWalletPlatform(nav?.userAgent ?? "", nav?.maxTouchPoints ?? 0);
    if (!which || !qs(mount, '[data-cw-circle-slot="your-card"]')) return;
    circleWalletOnce ??= readT(walletAvailabilityCall().path).then((r) =>
      r.state === "failed" ? { apple: false, google: false } : readCircleWalletAvailability(r.body),
    );
    void circleWalletOnce.then((a) => {
      const slot = qs(mount, '[data-cw-circle-slot="your-card"]');
      if (!a[which] || !current() || !slot || slot.innerHTML) return;
      slot.innerHTML = circleCardBlockHTML(which);
      slot.removeAttribute?.("hidden");
    });
    bindCircleWallet(mount, readT, navigate);
  };

  /** Cards on screen, so a toast can name the day without another read. */
  let onScreen: ApptCard[] = [];
  /** Packages on the wallet page, so Pay / Book read the model, never the DOM. */
  let packagesOnScreen: PackageView[] = [];
  /** The booking on screen (booking view), so dialogs never re-read it. */
  let detail: BookingDetailModel | null = null;
  /** The last reschedule, for "Update your calendar". */
  let movedEntry: CalendarEntry | null = null;
  /** Wallet availability, read once per mount. */
  let walletOnce: Promise<{ apple: boolean; google: boolean }> | null = null;
  let noteShown = false;
  let identity = { emailMasked: "", memberName: "" };

  /**
   * Carisma Circle, read ONCE per mount beside the page's own reads and never
   * in front of them. `undefined` = not answered yet, `null` = off / 404 /
   * failed / not understood (nothing is ever drawn), a model = live.
   */
  let circleNow: CircleState | null | undefined = circleRail ? undefined : null;
  /** "Offers and reminders" as the server last answered it (Credit & rewards only). */
  let prefsNow: CirclePrefs | null = null;
  /** Overview's reward cards and three activity rows, read once per mount after the member read says live. */
  let overviewExtrasOnce: Promise<{ rewards: unknown; activity: unknown }> | null = null;
  const fillOverviewExtras = (model: Extract<CircleState, { kind: "live" }>["model"]) => {
    if (!fetchImpl) return;
    overviewExtrasOnce ??= Promise.all([
      readJsonOrNull(fetchImpl, "/api/auth/proxy/client/loyalty/rewards"),
      readJsonOrNull(fetchImpl, "/api/auth/proxy/client/loyalty/activity?limit=3"),
    ]).then(([rewards, activity]) => ({ rewards, activity }));
    void overviewExtrasOnce.then(({ rewards, activity }) => {
      const r = qs(mount, '[data-cw-circle-slot="ov-rewards"]');
      if (r && !r.innerHTML) {
        r.innerHTML = circleRewardsHTML(readCircleRewards(rewards), model.points, {
          art: opts.circleArt,
          photo: opts.circleRewardPhoto,
          pointsPerEuro: model.pointsPerEuro,
        });
      }
      const a = qs(mount, '[data-cw-circle-slot="ov-activity"]');
      if (a && !a.innerHTML) {
        a.innerHTML = circleActivityHTML(model, readCircleActivity(activity, model.pointsPerEuro), { limit: 3, moreHref: CIRCLE_HREF });
      }
    });
  };
  const fillCircle = () => {
    if (!circleNow) return;
    // Live or left, the member has a Credit & rewards page to reach (under the minimum age: the one line only).
    if (circleNow.kind !== "minor") qsa(mount, "[data-cw-circle-rail]").forEach((a) => a.removeAttribute?.("hidden"));
    // KIT-6 strict listing: Overview's Circle block only when every visit listed on the page is marked eligible.
    const listingOk = opts.circleListing !== "strict" || onScreen.filter((c) => c.upcoming).every((c) => c.circleEligible);
    const home = listingOk ? qs(mount, '[data-cw-circle-slot="home"]') : null;
    // KIT-2: her Circle line under the greeting ("Level 3 · Ruby · Member since 2024 · CC 0042 1187").
    const liveModel = circleNow.kind === "live" ? circleNow.model : null;
    const greet = listingOk && liveModel ? qs(mount, '[data-cw-circle-slot="greet"]') : null;
    if (greet && liveModel && !greet.innerHTML) {
      const line = circleMemberLineHTML(liveModel);
      if (line) {
        greet.innerHTML = line;
        greet.removeAttribute?.("hidden");
      }
    }
    // account-elevation: her still jewel and level in the rail's member block (same read, same gate as the greet line).
    const rail = listingOk && liveModel ? qs(mount, '[data-cw-circle-slot="rail"]') : null;
    if (rail && liveModel && !rail.innerHTML) {
      rail.innerHTML = railCircleHTML(liveModel.level, opts.circlePoster ?? null);
      rail.removeAttribute?.("hidden");
    }
    if (home && !home.innerHTML) {
      // A member who left sees the date and Rejoin, never a figure; a minor sees one line.
      home.innerHTML =
        circleNow.kind === "live"
          ? circleOverviewHTML(circleNow.model, {
              art: opts.circleArt,
              poster: opts.circlePoster ?? null,
              bookHref: opts.bookHref,
              photo: opts.circleRewardPhoto,
            })
          : circleNow.kind === "left"
            ? circleOverviewLeftHTML(circleNow.left)
            : circleOverviewMinorHTML(circleNow);
      home.removeAttribute?.("hidden");
      if (circleNow.kind === "left") nameFirstLevel(home, opts);
      if (circleNow.kind === "live") {
        // Filed under the portal mount: paint() and openPanel() free them before the next innerHTML.
        hydrateHere(home);
        fillOverviewExtras(circleNow.model);
        bindCircleInstagram(doc, fetchImpl);
        bindCircleCopy(doc);
        // KIT-2: the "Spa products" card waits for the public status's retail boost (never a typed 50%).
        const model = circleNow.model;
        void readHostStatus(opts).then((st) => {
          const earn = qs(mount, '[data-cw-circle-slot="ov-earn"]');
          if (!st || !(st.retailBoostPct > 0) || !earn || !current()) return;
          earn.innerHTML = circleWaysCardsHTML(model, { retailBoostPct: st.retailBoostPct });
        });
      }
    }
    if (circleNow.kind !== "live") return;
    const wallet = qs(mount, '[data-cw-circle-slot="wallet"]');
    if (wallet && !wallet.innerHTML) {
      wallet.innerHTML = circleWalletLineHTML(circleNow.model);
      wallet.removeAttribute?.("hidden");
    }
  };
  /** A box on for some brands only is drawn ticked AND indeterminate (a property, not an attribute). */
  const markMixed = () => {
    qsa(mount, "input[data-cw-mixed]").forEach((i) => {
      (i as unknown as { indeterminate?: boolean }).indeterminate = true;
    });
  };
  /** The one member read in flight (or answered), so Details can wait for it (W4). */
  let circleOnce: Promise<CircleState | null> | null = null;
  /** The member read has answered (`circleNow` is then its answer, never "still in flight"). */
  let circleAnswered = false;
  /**
   * The member read answered nothing to trust: a 5xx, 429 or 401, no answer at all, or a 2xx that is neither a
   * member state nor a clean `enabled:false`. Nothing is drawn for it (as for off), but it is NOT off: a booking her
   * points paid may be on screen, so the cancel words then ask points-bookings themselves and never say "Free to
   * cancel" on a guess (review round 3). Off is only a clean `enabled:false` or a 404 (an API without the door).
   */
  let circleFailed = false;
  const readCircleOnce = (): Promise<CircleState | null> => {
    if (!circleRail || !fetchImpl) return Promise.resolve(null);
    if (circleOnce) return circleOnce;
    if (circleNow !== undefined) return Promise.resolve(circleNow);
    circleNow = null; // in flight: a second load() never starts a second read
    let answered2xx = false;
    circleOnce = fetchImpl("/api/auth/proxy/client/loyalty/me", { credentials: "same-origin" })
      .then((r) => {
        answered2xx = r.ok;
        if (!r.ok && r.status !== 404) circleFailed = true;
        return r.ok ? r.json() : null;
      })
      .then(
        (body) => {
          circleNow = readCircleState(body);
          if (answered2xx && !circleNow && !circleSaysOff(body)) circleFailed = true;
          circleAnswered = true;
          fillCircle();
          return circleNow;
        },
        () => {
          circleNow = null;
          circleFailed = true;
          circleAnswered = true;
          return null;
        },
      );
    return circleOnce;
  };

  /**
   * Circle v2: the points (or free Spa day) on one booking, as the server's verdict (BE-2 `points-bookings`).
   * `null` = nothing to say (the site has no Circle, the programme is off for her, she left or is under age, an API
   * without the door (404), or no spend on it); "failed" = no answer we can trust: the page then makes no "Free to
   * cancel" claim. Asked while the member read says live AND when that read itself failed (we do not know she is
   * off); a clean off answer asks nothing, so the page is byte for byte as before. A 2xx points answer that does not
   * parse is "failed", never "no points on it".
   */
  let detailPoints: PointsRead = null;
  /** The booking `detailPoints` was read for ("" = none yet). */
  let detailPointsFor = "";
  /** The whole chain for one booking, unbounded: the member read, then (live, or that read failed) points-bookings. */
  const pointsChainFor = (id: string): Promise<PointsRead> => {
    if (!circleRail || !fetchImpl) return Promise.resolve(null);
    return readCircleOnce().then((state): PointsRead | Promise<PointsRead> => {
      if (state ? state.kind !== "live" : !circleFailed) return null;
      return readT(circlePointsBookingsCall([id]).path).then((r): PointsRead => {
        if (r.state === "failed") return r.status === 404 ? null : "failed";
        const items = readPointsBookings(r.body);
        if (items === null) return circleSaysOff(r.body) ? null : "failed";
        return items;
      });
    });
  };
  /** The chain within its budget: a slow or hanging member read never holds the booking page on its skeleton. */
  const readPointsFor = (id: string): Promise<PointsRead> =>
    withinBudget(pointsChainFor(id), POINTS_READ_BUDGET_MS, "failed" as PointsRead);
  /** Booking-page loads so far: a late points verdict re-says the policy line only for the newest one. */
  let bookingLoadNo = 0;
  /** The booking page's policy line, re-said in place (the section and its policy text stay as painted). */
  const sayPolicyLead = (lead: string) => {
    const p = qs(mount, ".cw-bk-policy__lead");
    if (p) {
      if (lead) p.innerHTML = escapeHtml(lead);
      else p.remove?.();
      return;
    }
    if (lead) {
      qs(mount, ".cw-bk-policy__text")?.insertAdjacentHTML?.("beforebegin", `<p class="cw-bk-policy__lead">${escapeHtml(lead)}</p>`);
    }
  };
  /** The line for the booking on screen, as of NOW (a "come back" verdict never outlives its deadline). */
  const pointsLineFor = (read: PointsRead, id: string): PointsCancelLine | null =>
    read === "failed" ? { ...POINTS_CANCEL_NOT_READ, lines: [] } : pointsCancelLine(read, id, Date.now());

  /** D5: one cached statement read per mount for the rail badge (not on Payments itself, which reads it anyway). */
  let railDueOnce: Promise<number | null> | null = null;
  const fillRailDueHere = () => {
    const who = identity.emailMasked || identity.memberName;
    if (!fetchImpl || view === "payments" || !who) return;
    railDueOnce ??= readRailDue({ fetchImpl, storage: opts.storage, who });
    void railDueOnce.then((n) => {
      if (current()) fillRailDue(mount, n);
    });
  };
  const paint = (html: string) => {
    disposeCircleJewels(mount);
    mount.innerHTML = html;
    revealCurrentTab(mount);
    markTabScroll(mount);
    fillCircle();
    fillRailDueHere();
    markMixed();
    // The Credit & rewards page draws its own jewels (Hero, track, ladder) and its Instagram rows.
    if (view === "rewards" && circleNow && circleNow.kind === "live") {
      hydrateHere(mount);
      bindCircleInstagram(doc, fetchImpl);
      bindCircleCopy(doc);
      fillCircleWallet();
      // W-16 (KIT-2): "More ways to earn" as cards; the "Spa products" card waits for the public status's retail
      // boost, exactly as on the Overview (never a typed 50%).
      const model = circleNow.model;
      void readHostStatus(opts).then((st) => {
        const earn = qs(mount, '[data-cw-circle-slot="rw-earn"]');
        if (!st || !(st.retailBoostPct > 0) || !earn || !current()) return;
        earn.innerHTML = circleWaysCardsHTML(model, { retailBoostPct: st.retailBoostPct, moneyLine: true });
      });
    }
    if (view === "rewards" && circleNow && circleNow.kind === "left") nameFirstLevel(mount, opts);
  };
  const focusTitle = () => qs(mount, ".cw-title")?.focus?.({ preventScroll: false });

  const skeleton = () => {
    paint(
      shellHTML({
        view,
        title: view === "home" ? greetingFor() : view === "booking" ? "Your booking" : titleFor(view, "Your account"),
        emailMasked: identity.emailMasked,
        memberName: identity.memberName || undefined,
        body: view === "booking" ? bookingSkeletonHTML() : skeletonHTML(view),
        busy: true,
      }),
    );
  };

  const readWallet = () => {
    if (!walletOnce) {
      walletOnce = readT(walletAvailabilityCall().path).then((r) =>
        r.state === "failed" ? { apple: false, google: false } : readWalletAvailability(r.body),
      );
    }
    return walletOnce;
  };

  const showReturnNote = () => {
    if (noteShown) return;
    noteShown = true;
    const note = paymentReturnNote(initialSearch);
    if (note) announce(mount, note.text, note.tone);
  };

  const load = (after?: () => void, quiet = false): Promise<void> => {
    // A re-render after an action keeps the page on screen; only the first
    // paint (and Try again) shows the skeleton.
    if (!quiet) skeleton();
    if (view !== "rewards") readCircleOnce();
    return readT("/api/auth/session?include=upcoming")
      .then((sessionRead) => {
        const body = sessionRead.body as { signedIn?: boolean } | null;
        if (sessionRead.status === 401 || (body && body.signedIn === false)) {
          signIn();
          return undefined;
        }
        const session = (sessionRead.state !== "failed" && body) || fallback;
        const profile = ((session as Record<string, unknown>).profile ?? {}) as Record<string, unknown>;
        const emailMasked = String(profile.emailMasked ?? "");
        const memberName = String(profile.firstName ?? "") || buildPanelModel(session).name;
        identity = { emailMasked, memberName };

        if (view === "booking" && bookingId) {
          const id = encodeURIComponent(bookingId);
          // The preview is read beside the booking, not after it: it is only
          // USED when the server says cancelling is not free, but waiting for
          // the booking to find that out would cost a whole round trip.
          const previewRead = postJson(fetchImpl, cancellationPreviewCall(bookingId)).then((r) =>
            r.ok ? readCancellationPreview(r.body) : null,
          );
          // Circle v2: what cancelling does to the points that paid it — asked once the member read says live,
          // or failed (off: no request at all, the page byte for byte as before). Within its budget; a verdict that
          // lands after it re-says the policy line in place (below).
          const pointsChain = pointsChainFor(bookingId);
          const pointsRead = withinBudget(pointsChain, POINTS_READ_BUDGET_MS, "failed" as PointsRead);
          const loadNo = ++bookingLoadNo;
          return Promise.all([readT(`/api/auth/proxy/client/booking/appointments/${id}`), readWallet(), previewRead, pointsRead]).then(
            ([read, wallet, preview, pointsItems]) => {
              if (read.status === 401) return signIn();
              if (read.state === "failed" && read.status !== 404) {
                detail = null;
                paint(
                  shellHTML({
                    view,
                    title: "Your booking",
                    emailMasked,
                    memberName,
                    body: errorBlockHTML("booking", opts.contactPhone),
                  }),
                );
                return;
              }
              const model = buildBookingDetailModel(read.state === "failed" ? null : read.body, bookingId);
              detail = model.found && !model.isMedical ? model : null;
              detailPoints = pointsItems;
              detailPointsFor = model.id;
              const needPreview = model.found && !model.actions.cancelIsFree && model.actions.canCancel;
              const parts = bookingViewParts(model, {
                siteBrand,
                wallet,
                preview: needPreview ? preview : null,
                bookHref: opts.bookHref,
                points: pointsLineFor(pointsItems, model.id),
              });
              paint(shellHTML({ view, title: parts.title, lede: parts.lede, body: parts.body, emailMasked, memberName }));
              if (pointsItems === "failed") {
                // Drawn without a verdict (no "Free to cancel" claim). If one lands after the budget, the policy
                // line says it: off — the money words exactly as before; live — the points sentence. A newer
                // paint of this page, or another page, wins.
                void pointsChain.then((late) => {
                  if (late === "failed" || loadNo !== bookingLoadNo || !current() || detail !== model) return;
                  detailPoints = late;
                  sayPolicyLead(policyLead(model, needPreview ? preview : null, pointsLineFor(late, model.id)));
                });
              }
            },
          );
        }

        if (view === "home" || view === "bookings") {
          return Promise.all(requestsFor(view).map(readT)).then((reads) => {
            if (reads.some((r) => r.status === 401)) return signIn();
            const [up, past, gifts, packs, credit] = reads;
            const walletReads = [gifts, packs, credit].filter(Boolean);
            const wallet =
              view === "home" && walletReads.some((r) => r && r.state !== "failed")
                ? buildWalletModel({ giftCards: gifts?.body, packages: packs?.body, credit: credit?.body })
                : null;
            const model = buildPortalModel(session, view, {
              ...extras,
              upcomingOverride: up.state === "failed" ? [] : up.body ?? [],
              upcomingState: up.state,
              past: past && past.state !== "failed" ? past.body ?? [] : [],
              pastState: past ? past.state : "empty",
              wallet,
            });
            onScreen = [...model.upcomingCards, ...model.pastCards];
            paint(accountPortalHTML(model));
          });
        }

        if (view === "details") {
          paint(accountPortalHTML(buildPortalModel(session, view, extras)));
          // Carisma Circle W4: the member's own comfort / birthday / WhatsApp
          // updates, read AFTER the page is on screen and drawn only when live.
          // Only once the member read says Carisma Circle is live (or the member
          // left: a WhatsApp opt-out must stay possible). Off — today's
          // production — makes no B4 request at all.
          if (circleRail) {
            void readCircleOnce().then((state) => {
              if (state) readCircleProfile();
            });
          }
          return undefined;
        }

        const urls = requestsFor(view);
        return Promise.all(urls.map(readT)).then((reads) => {
          if (reads.some((r) => r.status === 401)) return signIn();
          if (view === "rewards") {
            // The member read decides everything. Off, 404 or an answer we do
            // not understand: this page has nothing to show — back to the
            // account. A transient failure (5xx, no answer) is said plainly.
            const me = reads[0];
            const model = me.state === "failed" ? null : readCircleState(me.body);
            if (!model) {
              if (me.state === "failed" && me.status !== 404) {
                paint(
                  shellHTML({
                    view,
                    title: titleFor(view, "Your account"),
                    emailMasked,
                    memberName,
                    body: errorBlockHTML(subjectFor(view), opts.contactPhone),
                  }),
                );
                return;
              }
              navigate("/account");
              return;
            }
            circleNow = model;
            const prefsRead = reads[3];
            prefsNow = prefsRead && prefsRead.state !== "failed" ? readCirclePrefs(prefsRead.body) : null;
          }
          if (view === "wallet") {
            // requestsFor("wallet") is [gift cards, packages, credit].
            const packs = reads[1];
            packagesOnScreen =
              packs && packs.state !== "failed" ? buildWalletModel({ packages: packs.body }).packages : [];
          }
          const allFailed = reads.length > 0 && reads.every((r) => r.state === "failed");
          paint(
            shellHTML({
              view,
              title: titleFor(view, "Your account"),
              lede: allFailed ? "" : ledeFor(view),
              emailMasked,
              memberName,
              // ONE dead endpoint costs its own block (the builders treat a
              // null answer as nothing there); ALL of them dead is an outage,
              // and says so.
              body: allFailed
                ? errorBlockHTML(subjectFor(view), opts.contactPhone)
                : // The record pages are built on the new system now; the
                  // legacy wrapper only existed to hold their old markup. They
                  // also need the member's first name (the membership card) and
                  // the brand phone (a tel link beside "speak to the team").
                  `<div class="cw-rise">${bodyFor(
                    view,
                    reads.map((r) => (r.state === "failed" ? null : r.body)),
                    {
                      memberName,
                      contactPhone: opts.contactPhone || phoneAlreadyOnPage(doc),
                      siteBrand,
                      siteOrigin: loc?.origin,
                      referLadder: opts.referLadder ?? null,
                      referFriendOffer: opts.referFriendOffer ?? null,
                      invoicePay: opts.invoicePay === true,
                      // The Wallet page's Circle line is an Overview place (KIT-6).
                      circleSlot: circleOverview,
                      bookHref: opts.bookHref,
                      // Circle v2: the reward photos, the jewel posters and the free Spa day's "Book it" link.
                      circleArt: opts.circleArt,
                      circlePoster: opts.circlePoster ?? null,
                      circlePhoto: opts.circleRewardPhoto,
                      spaDayHref: opts.circleSpaDayHref ?? null,
                      // KIT-6: no WhatsApp box on Credit & rewards where the host says so (Slimming).
                      circleWhatsappPref: opts.circleWhatsappPref !== false,
                    },
                  )}</div>`,
            }),
          );
          if (!portalMembershipBound.has(mount)) {
            portalMembershipBound.add(mount);
            bindMembershipActions(mount, opts);
          }
          if (view === "rewards" && !portalCircleBound.has(mount)) {
            portalCircleBound.add(mount);
            bindCircleMore(mount, readT);
          }
        });
      })
      .then(
        () => {
          showReturnNote();
          after?.();
        },
        () => {
          if (view === "booking") {
            paint(
              shellHTML({
                view,
                title: "Your booking",
                emailMasked: identity.emailMasked,
                body: errorBlockHTML("booking", opts.contactPhone),
              }),
            );
          } else paint(accountPortalHTML(buildPortalModel(fallback, view, { ...extras, upcomingState: "failed" })));
        },
      );
  };

  /** The booking a dialog is about: the one on screen, or a fresh read. */
  const bookingFor = (id: string): Promise<BookingDetailModel | null> => {
    if (detail && detail.id === id) return Promise.resolve(detail);
    return readT(`/api/auth/proxy/client/booking/appointments/${encodeURIComponent(id)}`).then((r) => {
      if (r.state === "failed") return null;
      const m = buildBookingDetailModel(r.body, id);
      return m.found && !m.isMedical ? m : null;
    });
  };

  /* ── Dialogs ──────────────────────────────────────────────────────────── */

  /**
   * One dialog at a time, appended inside `.carisma-portal` so it inherits
   * the brand tokens. `onClose` runs once, after the element is gone.
   */
  const openDialog = (html: string, opener: LiveEl | null, onClose?: () => void): LiveEl | null => {
    qsa(mount, "dialog.cw-dialog").forEach((d) => {
      d.close?.();
      d.remove?.();
    });
    const host = qs(mount, ".carisma-portal") ?? live(mount);
    host?.insertAdjacentHTML?.("beforeend", html);
    const dlg = qsa(host, "dialog.cw-dialog").pop() ?? null;
    if (!dlg) return null;
    const root = (doc as unknown as { documentElement?: LiveEl }).documentElement;
    const prevOverflow = root?.style?.overflow ?? "";
    if (root?.style) root.style.overflow = "hidden";
    let closed = false;
    dlg.addEventListener?.("close", () => {
      if (closed) return;
      closed = true;
      if (root?.style) root.style.overflow = prevOverflow;
      dlg.remove?.();
      onClose?.();
      // Back where the member was — unless a re-render replaced it, in
      // which case the page's own title is the honest place to land.
      if (opener && opener.isConnected !== false) opener.focus?.();
      else focusTitle();
    });
    // A tap on the dimmed page closes; a tap inside the sheet never does.
    dlg.addEventListener?.("click", (ev: LiveEvent) => {
      if (ev.target !== (dlg as unknown)) return;
      const r = dlg.getBoundingClientRect?.();
      const x = ev.clientX ?? 0;
      const y = ev.clientY ?? 0;
      if (r && (x < r.left || x > r.right || y < r.top || y > r.bottom)) dlg.close?.();
    });
    if (typeof dlg.showModal === "function") dlg.showModal();
    else dlg.setAttribute("open", "");
    return dlg;
  };

  const openReschedule = (id: string, opener: LiveEl | null): void => {
    const dlg = openDialog(rescheduleDialogHTML(null, [], ""), opener);
    if (!dlg) return;
    let alive = true;
    dlg.addEventListener?.("close", () => {
      alive = false;
    });
    const times = () => qs(dlg, "[data-cw-rs-times]");
    const foot = () => qs(dlg, ".cw-dialog__foot");

    void bookingFor(id).then((m) => {
      if (!alive) return;
      const refuse = (text: string) => {
        const body = qs(dlg, ".cw-dialog__body");
        if (body) {
          body.innerHTML = `<div class="cw-rs-none" role="alert"><p class="cw-rs-none__title">${escapeHtml(text.split("\n")[0])}</p>${
            text.includes("\n") ? `<p class="cw-rs-none__text">${linkifyPhones(text.split("\n")[1])}</p>` : ""
          }</div>`;
        }
        const f = foot();
        if (f) f.innerHTML = `<div class="cw-rs-review__actions"><button type="button" class="cw-btn cw-btn--secondary" data-cw-dialog-close>Close</button></div>`;
        qs(dlg, "[data-cw-dialog-close]")?.focus?.();
      };
      if (!m) return refuse("We couldn't open this booking just now.\nNothing has changed — try again in a moment.");
      // The server decides. A sheet opened from a card whose window has
      // since closed says why instead of offering times it will refuse.
      if (!m.actions.canReschedule || !isActiveBooking(m)) {
        return refuse(`This booking can't be moved online.\n${m.actions.reason || "Please call us and we'll move it for you."}`);
      }
      if (!m.brandLocationId || !m.startIso) return refuse("We can't move this booking online.\nPlease call the venue and we'll do it for you.");

      const tz = "Europe/Malta";
      const currentDate = venueDateString(new Date(m.startIso), tz);
      const currentTime = clockOf(m.startIso, tz);
      const today = venueDateString(new Date(), tz);
      let stripStart = currentDate > today ? currentDate : today;
      let days = buildDayStrip(stripStart, 14, currentDate);
      let selectedDate = currentDate >= today ? currentDate : today;
      let selectedTime: string | null = null;
      let alert: string | null = null;
      let chosenStaff: string | null = m.staffId;
      let lateNote = "";
      if (m.actions.lateWindow) {
        void postJson(fetchImpl, cancellationPreviewCall(m.id)).then((r) => {
          if (!alive || !r.ok) return;
          const preview = readCancellationPreview(r.body);
          if (preview.forfeitAmount > 0) {
            const kept = preview.forfeitAmount.toFixed(2);
            const back = preview.refundAmount > 0 ? ` €${preview.refundAmount.toFixed(2)} comes back.` : "";
            lateNote = `${LATE_WINDOW_SENTENCE} We'll keep €${kept}.${back}`;
          } else {
            lateNote = " ";
          }
          renderReview();
        });
      }
      const taken = new Map<string, string[]>();
      const cache = new Map<string, SlotsModel | "failed">();
      const ctx = {
        treatment: bookingTreatment(m),
        venue: m.venue,
        startIso: m.startIso,
        stripStart,
        currentDate,
        minDate: today,
      };
      const frame = rescheduleDialogHTML(ctx, days, selectedDate);
      dlg.innerHTML = innerOfDialog(frame);
      const describedBy = /aria-describedby="([^"]+)"/.exec(frame);
      if (describedBy) dlg.setAttribute("aria-describedby", describedBy[1]);
      const oldLabel = instantWords(m.startIso, "short");

      const renderTimes = () => {
        const el = times();
        if (!el) return;
        const c = cache.get(selectedDate);
        el.innerHTML = rescheduleTimesHTML({
          date: selectedDate,
          phase: c === undefined ? "loading" : c === "failed" ? "failed" : "ready",
          slots: c && c !== "failed" ? c : null,
          currentDate,
          currentTime,
          selected: selectedTime,
          alert,
          taken: taken.get(selectedDate),
        });
      };
      const renderReview = () => {
        const f = foot();
        if (!f) return;
        if (!selectedTime) {
          f.innerHTML = "";
          f.removeAttribute?.("data-open");
          return;
        }
        const newLabel = `${dateWords(selectedDate, "shortMonth")}, ${selectedTime}`;
        f.innerHTML = reviewBarHTML(oldLabel, newLabel, false, lateNote);
        f.setAttribute("data-open", "");
      };
      const pressDays = () => {
        qsa(dlg, "[data-cw-rs-day].cw-rs-day").forEach((b) =>
          b.setAttribute("aria-pressed", b.getAttribute("data-cw-rs-day") === selectedDate ? "true" : "false"),
        );
      };
      const loadDay = (date: string) => {
        if (cache.has(date) && cache.get(date) !== "failed") return renderTimes();
        cache.delete(date);
        renderTimes();
        if (!chosenStaff) {
          const el = times();
          if (!el || !m.serviceId || !m.brandLocationId) return;
          el.innerHTML = `<p class="cw-rs-none__text">Who would you like to see?</p>`;
          void readT(staffCall({ brandLocationId: m.brandLocationId, serviceId: m.serviceId }).path).then((r) => {
            if (!alive || chosenStaff) return;
            const people = r.state === "failed" ? [] : readStaffList(r.body);
            const box = times();
            if (!box) return;
            box.innerHTML = people.length
              ? `<p class="cw-rs-note">Who would you like to see?</p>` +
                people
                  .map(
                    (p) =>
                      `<button type="button" class="cw-btn cw-btn--secondary cw-btn--sm" data-cw-rs-staff="${escapeHtml(p.id)}">${escapeHtml(p.name)}</button>`,
                  )
                  .join("")
              : `<p class="cw-rs-none__text">No one is listed for this treatment at this hotel. Please call us and we'll place it.</p>`;
          });
          return;
        }
        void readT(
          slotsCall({
            brandLocationId: m.brandLocationId as string,
            date,
            serviceId: m.serviceId,
            durationMins: m.durationMins,
            staffId: chosenStaff,
            excludeAppointmentId: m.id,
          }).path,
        ).then((r) => {
          if (!alive) return;
          cache.set(date, r.state === "failed" ? "failed" : buildSlotsModel(r.body, date));
          if (date === selectedDate) renderTimes();
        });
      };
      const selectDay = (date: string, focusChip = false) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
        if (date < today) date = today;
        if (!days.some((d) => d.date === date)) {
          // Outside the strip (the native picker, or the server's next free
          // day): the strip re-opens on that date rather than hiding it.
          stripStart = date;
          days = buildDayStrip(stripStart, 14, currentDate);
          const strip = qs(dlg, ".cw-rs-days");
          if (strip) strip.innerHTML = dayChipsHTML(days, date);
        }
        selectedDate = date;
        selectedTime = null;
        alert = null;
        pressDays();
        renderReview();
        const chip = qs(dlg, `[data-cw-rs-day="${date}"].cw-rs-day`);
        chip?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
        if (focusChip) chip?.focus?.();
        loadDay(date);
      };

      const commit = (btn: LiveEl) => {
        if (!selectedTime || btn.getAttribute("aria-disabled") === "true") return;
        const c = cache.get(selectedDate);
        const zone = c && c !== "failed" ? c.timeZone : tz;
        // The venue's wall clock becomes a UTC instant HERE, in the zone the
        // SERVER named — never the handset's.
        const startTime = venueLocalToUtcIso(selectedDate, selectedTime, zone);
        if (!startTime) return;
        const time = selectedTime;
        if (m.actions.lateWindow && !lateNote) return;
        const restore = setBusy(btn, "Moving…");
        void postJson(fetchImpl, rescheduleCall(m.id, startTime, {
          staffId: chosenStaff,
          acceptLateFee: m.actions.lateWindow && lateNote.length > 0,
        })).then((r) => {
          if (!alive) return;
          if (r.ok) {
            const length = Date.parse(m.endIso) - Date.parse(m.startIso);
            const ms = Number.isFinite(length) && length > 0 ? length : (m.durationMins || 60) * 60_000;
            movedEntry = {
              ...calendarFromModel(m, 1),
              startIso: startTime,
              endIso: new Date(Date.parse(startTime) + ms).toISOString(),
            };
            const said = `Moved to ${instantWords(startTime, "long")}. We've sent you a new confirmation.`;
            dlg.close?.();
            void load(() => {
              focusTitle();
              announce(mount, said, "ok", { label: "Update your calendar", key: "calendar-update" });
            }, true);
            return;
          }
          restore();
          if (r.status === 409) {
            // Taken between reading the day and pressing Move: say which time,
            // hide it, and keep the sheet open on the same day.
            taken.set(selectedDate, [...(taken.get(selectedDate) ?? []), time]);
            alert = `Someone just took ${time}. Pick another time.`;
            selectedTime = null;
            renderReview();
          } else {
            alert = messageFromError(r.body, r.status, GENERIC_FAILURE);
          }
          renderTimes();
          qs(dlg, ".cw-rs-alert")?.scrollIntoView?.({ block: "nearest" });
        });
      };

      dlg.addEventListener?.("click", (ev: LiveEvent) => {
        const t = ev.target;
        if (closestOf(t, "[data-cw-dialog-close]")) {
          ev.preventDefault();
          dlg.close?.();
          return;
        }
        const day = closestOf(t, "[data-cw-rs-day]");
        if (day) {
          ev.preventDefault();
          const date = day.getAttribute("data-cw-rs-day") || "";
          // "Show Sat 26" and Try again land focus on the new day's chip.
          selectDay(date, !day.getAttribute("class")?.includes("cw-rs-day"));
          return;
        }
        const person = closestOf(t, "[data-cw-rs-staff]");
        if (person) {
          ev.preventDefault();
          chosenStaff = person.getAttribute("data-cw-rs-staff");
          cache.clear();
          loadDay(selectedDate);
          return;
        }
        const slot = closestOf(t, "[data-cw-rs-time]");
        if (slot) {
          ev.preventDefault();
          selectedTime = slot.getAttribute("data-cw-rs-time");
          alert = null;
          qs(dlg, ".cw-rs-alert")?.remove?.();
          qsa(dlg, "[data-cw-rs-time]").forEach((b) =>
            b.setAttribute("aria-pressed", b === slot ? "true" : "false"),
          );
          renderReview();
          return;
        }
        const other = closestOf(t, "[data-cw-rs-other]");
        if (other) {
          ev.preventDefault();
          const field = qs(dlg, ".cw-rs-other__field");
          if (field) {
            const opening = field.hidden !== false;
            field.hidden = !opening;
            other.setAttribute("aria-expanded", opening ? "true" : "false");
            if (opening) {
              const input = qs(field, "input");
              if (input) input.value = selectedDate;
              input?.focus?.();
            }
          }
          return;
        }
        const go = closestOf(t, "[data-cw-rs-commit]");
        if (go) {
          ev.preventDefault();
          commit(go);
        }
      });
      qs(dlg, "[data-cw-rs-date]")?.addEventListener?.("change", () => {
        const v = qs(dlg, "[data-cw-rs-date]")?.value || "";
        if (v) selectDay(v);
      });

      qs(dlg, ".cw-rs-day")?.focus?.();
      loadDay(selectedDate);
    });
  };

  /**
   * Book one session of a package: treatment (when it covers more than one),
   * venue (when it can be used at more than one), day, time, Book. The same
   * day strip and time grid as Move your booking, so a member meets one picker
   * everywhere. Nothing here takes a card — the checkout is `PACKAGE`.
   */
  const openPackageBook = (pkg: PackageView, opener: LiveEl | null): void => {
    const treatments = bookableTreatments(pkg);
    let treatment = treatments[0];
    const firstVenue = treatment ? venuesFor(pkg, treatment.serviceId)[0] : undefined;
    if (!treatment || !firstVenue) return;
    let venue = firstVenue;
    const dlg = openDialog(packageBookDialogHTML(null, [], ""), opener);
    if (!dlg) return;
    let alive = true;
    dlg.addEventListener?.("close", () => {
      alive = false;
    });
    const tz = "Europe/Malta";
    const today = venueDateString(new Date(), tz);
    let stripStart = today;
    let days = buildDayStrip(stripStart, 14, "");
    let selectedDate = today;
    let selectedTime: string | null = null;
    let alert: string | null = null;
    const taken = new Map<string, string[]>();
    const cache = new Map<string, SlotsModel | "failed">();
    const treatKey = (t: { serviceId: string; serviceOptionId: string | null }) => `${t.serviceId}|${t.serviceOptionId ?? ""}`;
    const keyOf = (date: string) => `${venue.brandLocationId}|${treatKey(treatment)}|${date}`;
    const ctx = (): PackageBookContext => ({
      packageName: pkg.name,
      venues: venuesFor(pkg, treatment.serviceId).map((v) => ({ key: v.brandLocationId, label: v.name || "Venue" })),
      venueKey: venue.brandLocationId,
      treatments: treatments.map((t) => ({ key: treatKey(t), label: t.name || pkg.name })),
      treatmentKey: treatKey(treatment),
      stripStart,
      minDate: today,
    });
    const times = () => qs(dlg, "[data-cw-rs-times]");
    const foot = () => qs(dlg, ".cw-dialog__foot");
    const paintFrame = () => {
      const frame = packageBookDialogHTML(ctx(), days, selectedDate);
      dlg.innerHTML = innerOfDialog(frame);
      const describedBy = /aria-describedby="([^"]+)"/.exec(frame);
      if (describedBy) dlg.setAttribute("aria-describedby", describedBy[1]);
    };
    const renderTimes = () => {
      const el = times();
      if (!el) return;
      const c = cache.get(keyOf(selectedDate));
      el.innerHTML = rescheduleTimesHTML({
        date: selectedDate,
        phase: c === undefined ? "loading" : c === "failed" ? "failed" : "ready",
        slots: c && c !== "failed" ? c : null,
        currentDate: "",
        currentTime: "",
        selected: selectedTime,
        alert,
        taken: taken.get(keyOf(selectedDate)),
      });
    };
    const renderReview = () => {
      const f = foot();
      if (!f) return;
      if (!selectedTime) {
        f.innerHTML = "";
        f.removeAttribute?.("data-open");
        return;
      }
      f.innerHTML = packageBookBarHTML(`${dateWords(selectedDate, "shortMonth")}, ${selectedTime}`);
      f.setAttribute("data-open", "");
    };
    const loadDay = (date: string) => {
      const key = keyOf(date);
      if (cache.has(key) && cache.get(key) !== "failed") return renderTimes();
      cache.delete(key);
      renderTimes();
      void readT(slotsCall({ brandLocationId: venue.brandLocationId, date, serviceId: treatment.serviceId }).path).then((r) => {
        if (!alive) return;
        cache.set(key, r.state === "failed" ? "failed" : buildSlotsModel(r.body, date));
        if (key === keyOf(selectedDate)) renderTimes();
      });
    };
    const selectDay = (date: string, focusChip = false) => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
      if (date < today) date = today;
      if (!days.some((d) => d.date === date)) {
        stripStart = date;
        days = buildDayStrip(stripStart, 14, "");
        const strip = qs(dlg, ".cw-rs-days");
        if (strip) strip.innerHTML = dayChipsHTML(days, date);
      }
      selectedDate = date;
      selectedTime = null;
      alert = null;
      qsa(dlg, "[data-cw-rs-day].cw-rs-day").forEach((b) =>
        b.setAttribute("aria-pressed", b.getAttribute("data-cw-rs-day") === selectedDate ? "true" : "false"),
      );
      renderReview();
      const chip = qs(dlg, `[data-cw-rs-day="${date}"].cw-rs-day`);
      chip?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      if (focusChip) chip?.focus?.();
      loadDay(date);
    };
    /** A different treatment or venue: the frame repaints on the same day and the times are re-read. */
    const rechoose = () => {
      selectedTime = null;
      alert = null;
      paintFrame();
      renderReview();
      loadDay(selectedDate);
    };

    const commit = (btn: LiveEl) => {
      if (!selectedTime || btn.getAttribute("aria-disabled") === "true") return;
      const c = cache.get(keyOf(selectedDate));
      const zone = c && c !== "failed" ? c.timeZone : tz;
      // The venue's wall clock becomes a UTC instant in the zone the SERVER named.
      const startTime = venueLocalToUtcIso(selectedDate, selectedTime, zone);
      if (!startTime) return;
      const time = selectedTime;
      const restore = setBusy(btn, "Booking…");
      void postJson(
        fetchImpl,
        packageBookCall({
          brandId: pkg.brandId,
          clientPackageId: pkg.id,
          serviceId: treatment.serviceId,
          serviceOptionId: treatment.serviceOptionId,
          brandLocationId: venue.brandLocationId,
          startTime,
          origin: loc?.origin ?? null,
        }),
      ).then((r) => {
        if (!alive) return;
        if (r.ok) {
          const apptId = readBookedAppointmentId(r.body);
          const said = `Booked for ${instantWords(startTime, "long")}. We've emailed you a confirmation.`;
          dlg.close?.();
          if (apptId) {
            navigate(`/account/bookings/${encodeURIComponent(apptId)}`);
            return;
          }
          void load(() => {
            focusTitle();
            announce(mount, said, "ok");
          }, true);
          return;
        }
        restore();
        if (isTakenTimeRefusal(r.body, r.status)) {
          const key = keyOf(selectedDate);
          taken.set(key, [...(taken.get(key) ?? []), time]);
          alert = `Someone just took ${time}. Pick another time.`;
          selectedTime = null;
          renderReview();
        } else {
          alert = packageBookFailureMessage(r.body, r.status, GENERIC_FAILURE);
        }
        renderTimes();
        qs(dlg, ".cw-rs-alert")?.scrollIntoView?.({ block: "nearest" });
      });
    };

    dlg.addEventListener?.("click", (ev: LiveEvent) => {
      const t = ev.target;
      if (closestOf(t, "[data-cw-dialog-close]")) {
        ev.preventDefault();
        dlg.close?.();
        return;
      }
      const tr = closestOf(t, "[data-cw-pk-treat]");
      if (tr) {
        ev.preventDefault();
        const next = treatments.find((x) => treatKey(x) === tr.getAttribute("data-cw-pk-treat"));
        if (next && next !== treatment) {
          treatment = next;
          // Keep the venue when it sells the new treatment too; otherwise the first that does.
          const here = venuesFor(pkg, next.serviceId);
          venue = here.find((v) => v.brandLocationId === venue.brandLocationId) ?? here[0] ?? venue;
          rechoose();
        }
        return;
      }
      const vn = closestOf(t, "[data-cw-pk-venue]");
      if (vn) {
        ev.preventDefault();
        const next = venuesFor(pkg, treatment.serviceId).find((x) => x.brandLocationId === vn.getAttribute("data-cw-pk-venue"));
        if (next && next !== venue) {
          venue = next;
          rechoose();
        }
        return;
      }
      const day = closestOf(t, "[data-cw-rs-day]");
      if (day) {
        ev.preventDefault();
        selectDay(day.getAttribute("data-cw-rs-day") || "", !day.getAttribute("class")?.includes("cw-rs-day"));
        return;
      }
      const slot = closestOf(t, "[data-cw-rs-time]");
      if (slot) {
        ev.preventDefault();
        selectedTime = slot.getAttribute("data-cw-rs-time");
        alert = null;
        qs(dlg, ".cw-rs-alert")?.remove?.();
        qsa(dlg, "[data-cw-rs-time]").forEach((b) => b.setAttribute("aria-pressed", b === slot ? "true" : "false"));
        renderReview();
        return;
      }
      const other = closestOf(t, "[data-cw-rs-other]");
      if (other) {
        ev.preventDefault();
        const field = qs(dlg, ".cw-rs-other__field");
        if (field) {
          const opening = field.hidden !== false;
          field.hidden = !opening;
          other.setAttribute("aria-expanded", opening ? "true" : "false");
          if (opening) {
            const input = qs(field, "input");
            if (input) input.value = selectedDate;
            input?.focus?.();
          }
        }
        return;
      }
      const go = closestOf(t, "[data-cw-pk-commit]");
      if (go) {
        ev.preventDefault();
        commit(go);
      }
    });
    // The date input is repainted with the frame, so the dialog listens, not the input.
    dlg.addEventListener?.("change", (ev: LiveEvent) => {
      const v = closestOf(ev.target, "[data-cw-rs-date]")?.value || "";
      if (v) selectDay(v);
    });

    paintFrame();
    qs(dlg, ".cw-rs-day")?.focus?.();
    loadDay(selectedDate);
  };

  const openCancel = (opener: LiveEl | null): void => {
    const m = detail;
    if (!m) return;
    const free = !needsPreview(m.actions);
    /* Circle v2: the points on this booking. The page's own read when it was for THIS booking (its deadline checked
       against now); a sheet opened from a list card asks for them and WAITS (a "Free to cancel" must never show
       first for a booking her points paid). Off — the site has no Circle, or her member read said not live — the
       sheet is exactly what it was: no read, no wait. */
    const pointsKnown = detailPointsFor === m.id;
    // Off is only a clean answer (or no Circle on this site): a member read that FAILED is not off. Known off by
    // now (a slow read that landed after the page's budget): the sheet is exactly what it was, whatever the page drew.
    const circleOff = !circleRail || (circleAnswered && !circleFailed && (!circleNow || circleNow.kind !== "live"));
    let points = !circleOff && pointsKnown ? pointsLineFor(detailPoints, m.id) : null;
    const askPoints = !circleOff && (!pointsKnown || points !== null);
    let pointsRead = !askPoints || pointsKnown;
    let preview: CancellationPreview | null = null;
    let previewRead = free;
    const compute = (): CancelSummary | null =>
      previewRead && pointsRead ? cancelSummary(free ? null : preview, free, m.policyText, points) : null;
    let summary: CancelSummary | null = compute();
    const dlg = openDialog(
      cancelDialogHTML({ startIso: m.startIso, treatment: bookingTreatment(m), summary, canReschedule: canRescheduleNow(m) }),
      opener,
    );
    if (!dlg) return;
    let alive = true;
    dlg.addEventListener?.("close", () => {
      alive = false;
    });
    const render = (alert?: string | null) => {
      const body = qs(dlg, ".cw-dialog__body");
      const foot = qs(dlg, ".cw-dialog__foot");
      if (body) body.innerHTML = cancelBodyHTML(summary, canRescheduleNow(m), alert);
      if (foot) foot.innerHTML = cancelFootHTML(summary);
    };
    qs(dlg, ".cw-btn--primary")?.focus?.();
    if (!free) {
      // Not free — or we cannot tell: the server's own figures go in the
      // sheet before the member can press anything that costs money.
      void postJson(fetchImpl, cancellationPreviewCall(m.id)).then((r) => {
        if (!alive) return;
        preview = r.ok ? readCancellationPreview(r.body) : null;
        previewRead = true;
        summary = compute();
        render();
        qs(dlg, ".cw-btn--primary")?.focus?.();
      });
    }
    if (askPoints) {
      // Ask the server: its verdict as of now (a late cancel's share), or the first read for a list card's booking.
      void readPointsFor(m.id).then((fresh) => {
        if (!alive) return;
        detailPoints = fresh;
        detailPointsFor = m.id;
        points = pointsLineFor(fresh, m.id);
        pointsRead = true;
        if (!previewRead) return;
        summary = compute();
        render();
        qs(dlg, ".cw-btn--primary")?.focus?.();
      });
    }
    dlg.addEventListener?.("click", (ev: LiveEvent) => {
      const t = ev.target;
      if (closestOf(t, "[data-cw-dialog-close]")) {
        ev.preventDefault();
        dlg.close?.();
        return;
      }
      if (closestOf(t, "[data-cw-cx-reschedule]")) {
        ev.preventDefault();
        dlg.close?.();
        openReschedule(m.id, opener);
        return;
      }
      const go = closestOf(t, "[data-cw-cx-commit]");
      if (!go || !summary || go.getAttribute("aria-disabled") === "true") return;
      ev.preventDefault();
      const restore = setBusy(go, "Cancelling…");
      void postJson(fetchImpl, cancelCall(m.id, summary.acceptFee)).then((r) => {
        if (!alive) return;
        if (r.ok) {
          dlg.close?.();
          navigate(`${ACCOUNT_BOOKINGS_HREF}?cancelled=1`);
          return;
        }
        restore();
        // 409 on a cancel is the server refusing a fee nobody agreed to — the
        // policy moved under the member. Never the "time was taken" words.
        render(
          r.status === 409
            ? "Cancelling now carries a fee we haven't shown you. Close this and open it again to see it before you decide."
            : messageFromError(r.body, r.status, GENERIC_FAILURE),
        );
      });
    });
  };

  /* ── Carisma Circle: leave, rejoin, offers (W3, backend B3b) ──────────── */

  /**
   * "Leave Carisma Circle?" The sheet reads GET /client/loyalty/leave FIRST and
   * offers the leave button only once it can show what is given up and the
   * server's own warning; a failed or unknown answer offers Stay only. The
   * POST {confirm:true} goes out from that one explicit button, never a tap
   * anywhere else.
   */
  const openLeave = (opener: LiveEl | null): void => {
    let preview: LeavePreview | null = null;
    let busy = false;
    let alive = true;
    const dlg = openDialog(
      dialogFrameHTML({
        kind: "cancel",
        title: "Leave Carisma Circle?",
        body: leaveSheetBodyHTML(null, "loading"),
        foot: leaveSheetFootHTML(null),
      }),
      opener,
    );
    if (!dlg) return;
    dlg.addEventListener?.("close", () => {
      alive = false;
    });
    const render = (state: "ready" | "failed", alert = "") => {
      const body = qs(dlg, ".cw-dialog__body");
      if (body) body.innerHTML = leaveSheetBodyHTML(preview, state, alert);
      const foot = qs(dlg, ".cw-dialog__foot");
      if (foot) foot.innerHTML = leaveSheetFootHTML(state === "ready" ? preview : null, busy);
    };
    void readT(circleLeavePreviewCall().path).then((r) => {
      if (!alive) return;
      if (r.status === 401) {
        dlg.close?.();
        signIn();
        return;
      }
      preview =
        r.state === "failed"
          ? null
          : readLeavePreview(r.body, circleNow && circleNow.kind === "live" ? circleNow.model.pointsPerEuro : 0);
      if (preview && preview.kind === "left") {
        // Already out (another tab, the app): show the page as it now is.
        dlg.close?.();
        circleNow = undefined;
        circleOnce = null;
        void load(undefined, true);
        return;
      }
      render(preview ? "ready" : "failed");
      qs(dlg, ".cw-btn--primary")?.focus?.();
    });
    dlg.addEventListener?.("click", (ev: LiveEvent) => {
      const t = ev.target;
      if (closestOf(t, "[data-cw-dialog-close]")) {
        ev.preventDefault();
        // Once the leave is on its way, "Stay" can no longer stop it: the sheet
        // stays open until the server answers, so nobody reads "Stay" as undo.
        if (!busy) dlg.close?.();
        return;
      }
      const go = closestOf(t, "[data-cw-circle-leave-commit]");
      if (!go || busy || !preview || preview.kind !== "preview") return;
      ev.preventDefault();
      busy = true;
      render("ready");
      qs(dlg, "[data-cw-circle-leave-commit]")?.focus?.();
      void postJson(fetchImpl, circleLeaveCall()).then((r) => {
        busy = false;
        if (r.ok && readCircleLeft(r.body)) {
          // The page ALWAYS follows the server, even if the sheet was closed
          // (Escape, the backdrop) while the leave was in flight.
          if (alive) dlg.close?.();
          circleNow = undefined;
          circleOnce = null;
          void load(() => announce(mount, "You have left Carisma Circle.", "ok"), true);
          return;
        }
        if (r.status === 401) {
          if (alive) dlg.close?.();
          signIn();
          return;
        }
        if (!alive) {
          announce(mount, messageFromError(r.body, r.status, GENERIC_FAILURE), "bad");
          return;
        }
        render("ready", messageFromError(r.body, r.status, GENERIC_FAILURE));
        qs(dlg, ".cw-btn--primary")?.focus?.();
      });
    });
  };

  /** Rejoin acts on the tap (it gives something back); the note beside it says nothing forfeited returns. */
  const rejoinCircle = (btn: LiveEl): void => {
    if (btn.getAttribute("aria-disabled") === "true") return;
    const restore = setBusy(btn, "Rejoining…");
    void postJson(fetchImpl, circleRejoinCall()).then((r) => {
      if (r.ok && readRejoined(r.body)) {
        circleNow = undefined;
        circleOnce = null;
        void load(() => announce(mount, "Welcome back to Carisma Circle.", "ok"), true);
        return;
      }
      if (r.status === 401) return signIn();
      restore();
      announce(mount, messageFromError(r.body, r.status, GENERIC_FAILURE), "bad");
    });
  };

  /**
   * One tick = one PATCH for all three brands (no brandId). The box is redrawn
   * from the SERVER's answer, so what shows is what is recorded; a refusal
   * (no email / no mobile on file) redraws the last recorded state and says why.
   */
  const saveOffers = (input: LiveEl): void => {
    if (!prefsNow) return;
    const channel = input.getAttribute("data-cw-circle-pref") === "whatsapp" ? "whatsapp" : "email";
    const want = (input as unknown as { checked?: boolean }).checked === true;
    const slot = () => qs(mount, '[data-cw-circle-slot="prefs"]');
    const draw = (msg: { text: string; tone: "ok" | "bad" } | null, busy = false) => {
      const s = slot();
      if (!s || !prefsNow) return;
      s.innerHTML = circlePrefsHTML(prefsNow, msg, busy, { whatsapp: opts.circleWhatsappPref !== false });
      markMixed();
      if (!busy) qs(s, `#cw-circle-pref-${channel}`)?.focus?.();
    };
    qsa(slot(), "input[data-cw-circle-pref]").forEach((i) => i.setAttribute("disabled", ""));
    void postJson(fetchImpl, circleOffersCall(channel, want)).then((r) => {
      if (r.status === 401) return signIn();
      const next = r.ok ? readCirclePrefs(r.body) : null;
      if (next) {
        prefsNow = next;
        draw({ text: offersSavedText(next, channel), tone: "ok" });
        return;
      }
      draw({ text: offersErrorText(errorCodeOf(r.body)), tone: "bad" });
    });
  };

  /* ── Carisma Circle profile in Details (W4, backend B4) ───────────────── */

  let profileNow: CircleDetailsInput = { comfort: null, birthday: null, whatsapp: null };
  const profileSlot = () => qs(mount, '[data-cw-circle-slot="details"]');
  const sectionSlot = (s: ProfileSection) => qs(mount, `[data-cw-profile-slot="${s}"]`);
  /** Write a message into a section's live region AFTER it exists, so a screen reader announces it. */
  const say = (s: ProfileSection, msg: ProfileMsg) => {
    const el = qs(sectionSlot(s), "[data-cw-profile-msg]");
    if (!el || !msg) return;
    el.setAttribute("class", `cw-circle-prefs__msg cw-circle-prefs__msg--${msg.tone}`);
    el.innerHTML = escapeHtml(msg.text);
  };
  /**
   * Redraw ONE section from what the server last said (the other two, and any
   * day/month the member picked there, are left alone). Focus goes back to the
   * control, or to the section's title when that control is gone.
   */
  const drawSection = (s: ProfileSection, msg?: ProfileMsg, focusSel?: string) => {
    const slot = sectionSlot(s);
    if (!slot) return;
    slot.innerHTML = profileSectionHTML(s, profileNow);
    if (focusSel) (qs(slot, focusSel) ?? qs(slot, ".cw-section__title"))?.focus?.();
    if (msg) say(s, msg);
  };
  /** The three B4 reads, side by side; each one that is off / 404 / failed simply draws nothing. */
  const readCircleProfile = (): void => {
    void Promise.all([circleComfortReadCall(), circleBirthdayReadCall(), circleWhatsappReadCall()].map((c) => readT(c.path))).then(
      ([c, b, w]) => {
        profileNow = {
          comfort: c.state === "failed" ? null : readCircleComfort(c.body),
          birthday: b.state === "failed" ? null : readCircleBirthday(b.body),
          whatsapp: w.state === "failed" ? null : readCircleWhatsapp(w.body),
        };
        const slot = profileSlot();
        if (!slot) return;
        const html = circleDetailsHTML(profileNow);
        slot.innerHTML = html;
        if (html) slot.removeAttribute?.("hidden");
      },
    );
  };
  const refused = (r: { status: number; body: unknown }): ProfileMsg => ({
    text: profileErrorText(errorCodeOf(r.body), r.body),
    tone: "bad",
  });

  /**
   * Comfort: the choices settle for a moment before one PUT carries every
   * changed key (arrow keys walk a radio group one click per step — Light →
   * Medium → Firm must be ONE save of "firm", not three). The group redraws from
   * the server's answer; a refusal redraws what is on file.
   */
  const comfortPending = new Map<ComfortKey, string>();
  let comfortTimer: ReturnType<typeof setTimeout> | null = null;
  let comfortInFlight = false;
  let comfortLastKey: ComfortKey | null = null;
  const flushComfort = (): void => {
    comfortTimer = null;
    const now = profileNow.comfort;
    if (!now) return;
    if (comfortInFlight) {
      comfortTimer = setTimeout(flushComfort, COMFORT_SETTLE_MS);
      return;
    }
    const changes: Partial<Record<ComfortKey, string>> = {};
    for (const [k, v] of comfortPending) if (now.values[k] !== v) changes[k] = v;
    comfortPending.clear();
    if (!Object.keys(changes).length) return;
    comfortInFlight = true;
    qsa(sectionSlot("comfort"), "input[data-cw-comfort]").forEach((i) => i.setAttribute("disabled", ""));
    void postJson(fetchImpl, circleComfortCall(changes)).then((r) => {
      comfortInFlight = false;
      if (r.status === 401) return signIn();
      const next = r.ok ? readCircleComfort(r.body) : null;
      if (next) profileNow.comfort = next;
      const k = comfortLastKey;
      drawSection("comfort", next ? { text: "Saved.", tone: "ok" } : refused(r), k ? `input[data-cw-comfort="${k}"]:checked` : undefined);
    });
  };
  const saveComfort = (input: LiveEl): void => {
    const now = profileNow.comfort;
    const key = (input.getAttribute("data-cw-comfort") || "") as ComfortKey;
    const value = (input as unknown as { value?: string }).value || "";
    if (!now || !(key in now.values) || !value) return;
    comfortPending.set(key, value);
    comfortLastKey = key;
    if (comfortTimer) clearTimeout(comfortTimer);
    comfortTimer = setTimeout(flushComfort, COMFORT_SETTLE_MS);
  };

  /** Day + month, saved only on the member's tap (a prefill from the date of birth is never saved by itself). */
  const saveBirthday = (btn: LiveEl): void => {
    if (!profileNow.birthday || btn.getAttribute("aria-disabled") === "true") return;
    const slot = sectionSlot("birthday");
    const day = Number(qs(slot, "[data-cw-bday-day]")?.value || "");
    const month = Number(qs(slot, "[data-cw-bday-month]")?.value || "");
    if (!day || !month) {
      say("birthday", { text: "Choose a day and a month.", tone: "bad" });
      return;
    }
    const restore = setBusy(btn, "Saving…");
    void postJson(fetchImpl, circleBirthdayCall(day, month)).then((r) => {
      if (r.status === 401) return signIn();
      const next = r.ok ? readCircleBirthday(r.body) : null;
      if (next) {
        profileNow.birthday = next;
        drawSection("birthday", { text: "Saved.", tone: "ok" }, "[data-cw-bday-save]");
        return;
      }
      if (errorCodeOf(r.body) === "LOYALTY_BIRTHDAY_LOCKED") {
        // Already saved and locked: show it as it is on file, with the date it opens.
        void readT(circleBirthdayReadCall().path).then((g) => {
          const fresh = g.state === "failed" ? null : readCircleBirthday(g.body);
          if (fresh) {
            profileNow.birthday = fresh;
            drawSection("birthday", refused(r), ".cw-section__title");
          } else {
            restore();
            say("birthday", refused(r));
          }
        });
        return;
      }
      // Any other refusal keeps the member's picks on screen; only the message changes.
      restore();
      say("birthday", refused(r));
      btn.focus?.();
    });
  };

  /** The SERVICE opt-in. Opt-out always goes through, a member who left included. */
  const saveWhatsapp = (input: LiveEl): void => {
    const now = profileNow.whatsapp;
    if (!now) return;
    const want = (input as unknown as { checked?: boolean }).checked === true;
    input.setAttribute("disabled", "");
    void postJson(fetchImpl, circleWhatsappCall(want)).then((r) => {
      if (r.status === 401) return signIn();
      const next = r.ok ? readCircleWhatsapp(r.body) : null;
      // An opt-out while the programme is off answers {enabled:false, optedIn:false}: still saved.
      if (next || (r.ok && !want)) {
        profileNow.whatsapp = next ?? { ...now, optedIn: false };
        const on = profileNow.whatsapp.optedIn;
        drawSection(
          "whatsapp",
          { text: on ? "Saved. Your booking updates will come on WhatsApp." : "Saved. No more booking updates on WhatsApp.", tone: "ok" },
          "#cw-wa-updates",
        );
        return;
      }
      drawSection("whatsapp", refused(r), "#cw-wa-updates");
    });
  };

  /* ── One delegated listener for every view ────────────────────────────── */

  if (!portalListBound.has(mount)) {
    portalListBound.add(mount);
    (mount as unknown as Listenable).addEventListener?.("click", (ev: MinimalMouseEvent) => {
      const t = ev.target;
      // A dialog handles its own controls.
      if (closestOf(t, "dialog.cw-dialog")) return;
      if (closestOf(t, "[data-cw-retry]")) {
        ev.preventDefault?.();
        void load();
        return;
      }
      if (closestOf(t, '[data-cw-toast-action="calendar-update"]')) {
        ev.preventDefault?.();
        if (movedEntry && !downloadCalendar(doc, movedEntry)) announce(mount, GENERIC_FAILURE, "bad");
        return;
      }
      // Refer a friend: Copy puts the link or code on the clipboard; Share opens
      // the phone's share sheet, and where there is none (most desktops) copies
      // the link instead, so the button never does nothing.
      // The brand switch (Spa · Aesthetics · Slimming): one panel shows, the tabs say which.
      const tab = closestOf(t, "[data-cw-refer-tab]");
      if (tab) {
        ev.preventDefault?.();
        const key = tab.getAttribute("data-cw-refer-tab") || "";
        const root = closestOf(tab, '[data-cw-refer="hub"]') ?? mount;
        for (const b of qsa(root, "[data-cw-refer-tab]")) b.setAttribute("aria-selected", b === tab ? "true" : "false");
        for (const panel of qsa(root, "[data-cw-refer-panel]")) {
          if (panel.getAttribute("data-cw-refer-panel") === key) panel.removeAttribute?.("hidden");
          else panel.setAttribute("hidden", "");
        }
        return;
      }
      const copyBtn = closestOf(t, "[data-cw-refer-copy]");
      if (copyBtn) {
        ev.preventDefault?.();
        const value = copyBtn.getAttribute("data-cw-refer-copy") || "";
        const done = copyBtn.getAttribute("data-cw-refer-done") || "Copied.";
        void clipboardWrite(value).then((ok) =>
          announce(mount, ok ? done : `Couldn't copy it. Select it here instead: ${value}`, ok ? "ok" : "bad"),
        );
        return;
      }
      const shareBtn = closestOf(t, "[data-cw-refer-share]");
      if (shareBtn) {
        ev.preventDefault?.();
        const url = shareBtn.getAttribute("data-cw-refer-url") || "";
        const text = shareBtn.getAttribute("data-cw-refer-text") || "";
        const title = shareBtn.getAttribute("data-cw-refer-title") || "";
        void nativeShare(url ? { title, text, url } : { title, text }).then((outcome) => {
          if (outcome !== "unavailable") return;
          const fallback = url || text;
          void clipboardWrite(fallback).then((ok) =>
            announce(
              mount,
              ok
                ? `${url ? "Link" : "Message"} copied. Paste it anywhere to share.`
                : `Couldn't open sharing. Select it here instead: ${fallback}`,
              ok ? "ok" : "bad",
            ),
          );
        });
        return;
      }
      if (circleRail) {
        // W4 (Details): the tick / the choice IS the request — never preventDefault.
        const comfort = closestOf(t, "input[data-cw-comfort]");
        if (comfort) {
          saveComfort(comfort);
          return;
        }
        const wa = closestOf(t, "input[data-cw-wa-updates]");
        if (wa) {
          saveWhatsapp(wa);
          return;
        }
        const bday = closestOf(t, "[data-cw-bday-save]");
        if (bday) {
          ev.preventDefault?.();
          saveBirthday(bday);
          return;
        }
        const pref = closestOf(t, "input[data-cw-circle-pref]");
        if (pref) {
          // Never preventDefault here: the tick IS the request.
          saveOffers(pref);
          return;
        }
        const leave = closestOf(t, "[data-cw-circle-leave]");
        if (leave) {
          ev.preventDefault?.();
          openLeave(leave);
          return;
        }
        const rejoin = closestOf(t, "[data-cw-circle-rejoin]");
        if (rejoin) {
          ev.preventDefault?.();
          rejoinCircle(rejoin);
          return;
        }
      }
      const btn = closestOf(t, "[data-cw-action]");
      if (!btn) return;
      const action = btn.getAttribute("data-cw-action") || "";
      if (action === "package-pay" || action === "package-book") {
        ev.preventDefault?.();
        if (btn.getAttribute("aria-disabled") === "true") return;
        const pkg = packagesOnScreen.find((p) => p.id === (btn.getAttribute("data-cw-package") || ""));
        if (!pkg) {
          announce(mount, GENERIC_FAILURE, "bad");
          return;
        }
        if (action === "package-book") {
          if (packageActions(pkg).book) openPackageBook(pkg, btn);
          return;
        }
        if (!packageActions(pkg).pay) return;
        const done = setBusy(btn, "Opening payment…");
        // This site's origin, so Stripe brings the member back to this wallet on
        // this brand; the server checks it against its own registered map.
        void postJson(fetchImpl, packagePayCall(pkg.id, loc?.origin ?? null)).then((r) => {
          const url = r.ok ? readCheckoutUrl(r.body) : "";
          if (url) {
            navigate(url);
            return;
          }
          done();
          announce(mount, messageFromError(r.body, r.status, GENERIC_FAILURE), "bad");
        });
        return;
      }
      if (action === "statement-pay") {
        ev.preventDefault?.();
        if (btn.getAttribute("aria-disabled") === "true") return;
        const kind = btn.getAttribute("data-cw-pay-kind") || "";
        const payId = btn.getAttribute("data-cw-pay-id") || "";
        if (!payId || (kind !== "package" && kind !== "invoice")) return;
        const done = setBusy(btn, "Opening payment…");
        // This site's origin, so Stripe brings the member back here on this
        // brand; the server checks it against its own registered map.
        const origin = loc?.origin ?? null;
        const call = kind === "package" ? packagePayCall(payId, origin) : invoicePayCall(payId, origin);
        void postJson(fetchImpl, call).then((r) => {
          const url = r.ok ? readCheckoutUrl(r.body) : "";
          if (url) {
            navigate(url);
            return;
          }
          done();
          announce(mount, statementPayFailureMessage(r.body, r.status), "bad");
        });
        return;
      }
      const id = btn.getAttribute("data-cw-appt") || "";
      if (!id || !["pay", "reschedule", "confirm", "cancel", "calendar", "wallet"].includes(action)) return;
      ev.preventDefault?.();
      if (btn.getAttribute("aria-disabled") === "true") return;
      const card = onScreen.find((c) => c.id === id);

      if (action === "reschedule") {
        openReschedule(id, btn);
        return;
      }
      if (action === "cancel") {
        if (detail && detail.id === id) {
          openCancel(btn);
          return;
        }
        void bookingFor(id).then((loaded) => {
          if (!loaded) {
            announce(mount, "We couldn't open this booking just now.", "bad");
            return;
          }
          detail = loaded;
          openCancel(btn);
        });
        return;
      }
      if (action === "calendar") {
        if (!detail || !downloadCalendar(doc, calendarFromModel(detail))) announce(mount, GENERIC_FAILURE, "bad");
        return;
      }
      if (action === "wallet") {
        const which = btn.getAttribute("data-cw-wallet") === "google" ? "google" : "apple";
        const done = setBusy(btn, "Opening wallet…");
        void readT(walletPassCall(id, which).path).then((r) => {
          const inner = unwrapEnvelope(r.body) as Record<string, unknown> | null;
          const url = inner && typeof inner.url === "string" ? inner.url : "";
          done();
          if (r.state !== "failed" && /^https:\/\//.test(url)) navigate(url);
          else announce(mount, GENERIC_FAILURE, "bad");
        });
        return;
      }
      if (action === "pay") {
        const done = setBusy(btn, "Opening payment…");
        // This site's own origin, so Stripe returns the member to this
        // booking on this brand (the server checks it against its own map).
        void postJson(fetchImpl, payBalanceCall(id, loc?.origin ?? null)).then((r) => {
          const data = (r.body && typeof r.body === "object" ? r.body : {}) as Record<string, unknown>;
          const inner = (data.success === true && data.data ? data.data : data) as Record<string, unknown>;
          const url = typeof inner.checkoutUrl === "string" ? inner.checkoutUrl : "";
          if (r.ok && url) {
            navigate(url);
            return;
          }
          done();
          announce(mount, messageFromError(r.body, r.status, GENERIC_FAILURE), "bad");
        });
        return;
      }
      // confirm
      const done = setBusy(btn, "Confirming…");
      void postJson(fetchImpl, confirmCall(id)).then((r) => {
        if (!r.ok) {
          done();
          announce(mount, messageFromError(r.body, r.status, GENERIC_FAILURE), "bad");
          return;
        }
        const startIso = detail?.id === id ? detail.startIso : card?.startIso || "";
        const day = weekdayOf(startIso) || "soon";
        void load(() => {
          focusTitle();
          announce(mount, `Thanks — we'll see you ${day}.`);
        }, true);
      });
    });
  }

  // Back from a package Checkout: record it now (the webhook may be seconds
  // behind), then paint — so the card already reads what was paid. A failed
  // confirm changes nothing: the webhook still settles it.
  const packageReturn = view === "wallet" ? packageReturnFrom(initialSearch) : null;
  const invoiceReturn = view === "payments" ? invoiceReturnFrom(initialSearch) : null;
  if (invoiceReturn) {
    // Same once-only rule as the package return below.
    try {
      const h = (doc as unknown as { defaultView?: { history?: { replaceState?: (a: unknown, b: string, c: string) => void } } })
        .defaultView?.history;
      h?.replaceState?.(null, "", "/account/payments");
    } catch {
      /* no history API: harmless, the confirm is idempotent */
    }
    void postJson(fetchImpl, invoicePayConfirmCall(invoiceReturn.invoiceId, invoiceReturn.sessionId)).then(
      () => load(),
      () => load(),
    );
  } else if (packageReturn) {
    // Once. A reload or Back must not re-post the confirm (a Stripe read each
    // time) or re-announce the payment: the query is replaced by `?paid=package`
    // alone, which still says "Payment received" on this first paint only.
    try {
      const h = (doc as unknown as { defaultView?: { history?: { replaceState?: (a: unknown, b: string, c: string) => void } } })
        .defaultView?.history;
      h?.replaceState?.(null, "", "/account/wallet");
    } catch {
      /* no history API: harmless, the confirm is idempotent */
    }
    void postJson(fetchImpl, packagePayConfirmCall(packageReturn.packageId, packageReturn.sessionId)).then(
      () => load(),
      () => load(),
    );
  } else void load();

  // Sign-out on this page is handled by mountAccountPanel's document listener
  // (layout calls hydrateAll). Binding it here as well would double-POST.
}

/** A booking is movable from a sheet only when the server says so, and it is still ahead. */
function canRescheduleNow(m: BookingDetailModel): boolean {
  return isActiveBooking(m) && m.actions.canReschedule;
}

/** "Thursday" on the Malta clock. */
function weekdayOf(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Malta", weekday: "long" }).format(new Date(ms));
  } catch {
    return "";
  }
}

/** The current path, without leaning on a `location` the seam may not have. */
function currentPath(doc: MinimalDocument): string {
  const loc = (doc as unknown as { location?: { pathname?: string } }).location;
  return typeof loc?.pathname === "string" ? loc.pathname : "";
}

/**
 * What to say when the member comes back to the account.
 *
 * `paid=1` is our own Stripe success_url, `paid=cancelled` its cancel_url,
 * `cancelled=1` our own redirect after a cancellation. Anything else is an
 * ordinary visit that must say nothing at all — a page that congratulated
 * everyone on a payment would be worse than silent.
 */
export function paymentReturnNote(search: string): { text: string; tone: "ok" | "bad" } | null {
  const q = String(search || "");
  if (/[?&]paid=1(&|$)/.test(q)) return { text: "Paid. Thank you — nothing more to pay for this visit.", tone: "ok" };
  // The package pay-balance success_url. The webhook records the money, which
  // can land a few seconds after the member is back, so this does not claim
  // the package already reads paid.
  if (/[?&]invoice_paid=[0-9a-fA-F-]{36}(&|$)/.test(q)) {
    return { text: "Payment received — thank you. Your statement updates in a moment.", tone: "ok" };
  }
  if (/[?&]paid=package(&|$)/.test(q)) {
    return { text: "Payment received — thank you. Your package updates in a moment.", tone: "ok" };
  }
  if (/[?&]paid=cancelled(&|$)/.test(q)) {
    return { text: "Payment cancelled. Nothing has been charged.", tone: "bad" };
  }
  if (/[?&]cancelled=1(&|$)/.test(q)) return { text: "Cancelled. We've emailed you a confirmation.", tone: "ok" };
  return null;
}

function postJson(
  fetchImpl: FetchLike,
  call: ProxyCall,
): Promise<{ ok: boolean; status: number; body: unknown }> {
  return fetchImpl(call.path, {
    method: call.method,
    credentials: "same-origin",
    headers: call.body ? { "content-type": "application/json" } : undefined,
    body: call.body ? JSON.stringify(call.body) : undefined,
  } as never).then(
    (r) => r.json().then(
      (body: unknown) => ({ ok: r.ok, status: r.status, body }),
      () => ({ ok: r.ok, status: r.status, body: null }),
    ),
    () => ({ ok: false, status: 0, body: null }),
  );
}

/** Pause / resume on the membership page. */
function bindMembershipActions(mount: MinimalElement, opts: HydrateOptions): void {
  const fetchImpl = opts.fetchImpl;
  if (!fetchImpl) return;
  const navigate = opts.navigate || (() => {});
  (mount as unknown as Listenable).addEventListener?.("click", (ev: MinimalMouseEvent) => {
    const btn = closestOf(ev.target, "[data-cw-action^='membership-']");
    if (!btn) return;
    const id = btn.getAttribute("data-cw-membership");
    const action = btn.getAttribute("data-cw-action");
    if (!id || !action) return;
    ev.preventDefault?.();
    if (btn.getAttribute("aria-disabled") === "true") return;
    const verb = action === "membership-pause" ? "pause" : "resume";
    const send = () => {
      const done = setBusy(btn, verb === "pause" ? "Pausing…" : "Resuming…");
      void postJson(fetchImpl, membershipCall(id, verb)).then((r) => {
        if (r.ok) {
          navigate("/account/membership");
          return;
        }
        done();
        announce(mount, messageFromError(r.body, r.status, GENERIC_FAILURE), "bad");
      });
    };
    // Resuming gives something back, so it acts on the tap. Pausing takes a
    // paid membership off — the same class of act as cancelling a booking — so
    // it asks first, in the same sheet the cancel flow uses, with the safe
    // choice focused. It used to pause on a single tap.
    if (verb === "resume") return send();
    confirmPause(mount, btn, send);
  });
}

/** The "Pause your membership?" sheet. Keep is primary and takes focus. */
function confirmPause(mount: MinimalElement, opener: LiveEl, onConfirm: () => void): void {
  const host = qs(mount, ".carisma-portal") ?? live(mount);
  if (!host) return onConfirm();
  qsa(host, "dialog.cw-dialog").forEach((d) => {
    d.close?.();
    d.remove?.();
  });
  host.insertAdjacentHTML?.(
    "beforeend",
    dialogFrameHTML({
      kind: "cancel",
      title: "Pause your membership?",
      body:
        `<div class="cw-cx-summary cw-pause__summary"><p class="cw-cx-line">Your membership stays yours, and you can resume it any time from this page.</p></div>`,
      foot:
        `<div class="cw-cx-actions cw-pause__actions">` +
        `<button type="button" class="cw-btn cw-btn--primary" data-cw-dialog-close data-cw-pause-keep>Keep my membership</button>` +
        `<button type="button" class="cw-btn cw-btn--secondary" data-cw-pause-confirm>Pause membership</button>` +
        `</div>`,
    }),
  );
  const dlg = qsa(host, "dialog.cw-dialog").pop() ?? null;
  if (!dlg) return onConfirm();
  let confirmed = false;
  dlg.addEventListener?.("click", (ev: LiveEvent) => {
    if (closestOf(ev.target, "[data-cw-pause-confirm]")) {
      confirmed = true;
      dlg.close?.();
      return;
    }
    if (closestOf(ev.target, "[data-cw-dialog-close]")) dlg.close?.();
  });
  dlg.addEventListener?.("close", () => {
    dlg.remove?.();
    if (confirmed) onConfirm();
    else opener.focus?.();
  });
  if (typeof dlg.showModal === "function") dlg.showModal();
  else dlg.setAttribute("open", "");
  qs(dlg, "[data-cw-pause-keep]")?.focus?.();
}

/** Wire everything the account UI needs after hydration. */
export function hydrateAll(doc: MinimalDocument, opts: HydrateOptions = {}): void {
  try {
    injectChrome(doc);
  } catch {
    /* account chrome is optional; never take the host page down */
  }
  hydrateAccountMarks(doc);
  void loadAccountMarkPhoto(doc, opts.fetchImpl, opts.storage);
  installBrandLinkInterceptor(doc, {
    getCookie: () => doc.cookie || "",
    navigate: opts.navigate || (() => {}),
  });
  mountAccountPanel(doc, opts);
}
