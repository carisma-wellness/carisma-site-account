/**
 * The same-origin member portal at /account, /account/bookings, /account/details.
 * Medical stays on my.carismamedical.com; these pages are the salon-brand portal
 * (Spa, Aesthetics, Slimming, Pulse, Hair Clinic). Profile writes stay off the
 * brand proxy (W-24 / allowlist); this surface is read + the member's own acts.
 *
 * THE RULE THAT SHAPES EVERY BUTTON: the server decides. A booking card offers
 * Reschedule only when the appointment's own `actions.canReschedule` is true,
 * Pay only when `actions.canPayBalance` is, and nothing at all when `actions`
 * is missing. No clock arithmetic here ever opens or closes a door.
 */
import { escapeHtml } from "./html.js";
import {
  extractAppointmentBucket,
  extractAppointmentList,
  formatWhen,
  isMedicalAppointment,
} from "./appointments.js";
import {
  ACCOUNT_BOOKINGS_HREF,
  ACCOUNT_DETAILS_HREF,
  ACCOUNT_HOME_HREF,
  buildPanelModel,
  type PanelModel,
  type PanelVisit,
} from "./panel.js";
import { readActions, statusLabel, type BookingActions } from "./bookingDetail.js";
import { LATE_WINDOW_SENTENCE } from "./portalActions.js";
import { eur, plainDate, untilPhrase } from "./money.js";
import { walletElsewhere, walletTotal, type WalletModel } from "./records.js";
import { referFamily } from "./refer.js";
import { euroShort, offerHeadline, readFriendOffer } from "./referral.js";
import { CIRCLE_HREF, circleAllowedOn } from "./circle.js";
import { portalShellHTML, sectionsFor } from "./shell.js";
import {
  amountHTML,
  bigNumberHTML,
  chipHTML as partChipHTML,
  dateTileHTML,
  dlHTML,
  heroHTML,
  iconSVG,
  iconTileHTML,
  lineHTML,
  needCardHTML,
  noteHTML,
  pillHTML,
  pillsHTML,
  rowHTML,
  rowsHTML,
  tlinkHTML,
} from "./parts.js";

/* The shell (rail, tabs, page header, sign-out) lives in ./shell.ts; re-exported so every import keeps working. */
export { PORTAL_QC, PORTAL_SECTIONS, sectionsFor, portalShellHTML } from "./shell.js";

export type PortalView =
  | "home"
  | "bookings"
  /** One booking, with its actions. The id comes from the URL, not the view. */
  | "booking"
  | "wallet"
  | "payments"
  | "documents"
  | "membership"
  | "refer"
  /** Carisma Circle: credit, level, ways to earn, activity, rewards (circleRail sites only). */
  | "rewards"
  | "details";

/** What a read came back as. `failed` is never shown as `empty`. */
export type LoadState = "ok" | "empty" | "failed";

const M = 'data-clarity-mask="True"';
const MALTA = "Europe/Malta";

/* ── Booking cards ─────────────────────────────────────────────────────── */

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
  tile: { wk: string; day: string; mon: string } | null;
  /** "10:00" or "10:00 – 11:00"; the raw start string when unparseable. */
  clock: string;
  /** "Thursday 24 September" */
  longDay: string;
  /** "Thu 24 Sept" */
  shortDay: string;
  status: string;
  chip: { label: string; tone: ChipTone } | null;
  upcoming: boolean;
  /** The server's block, all-false when the row carried none. */
  actions: BookingActions;
  due: number;
  /** ADDENDUM BE-g / KIT-6 strict listing: the server marked every line of this booking as earning (missing = false). */
  circleEligible: boolean;
}

function parts(ms: number, opts: Intl.DateTimeFormatOptions): string {
  try {
    return new Intl.DateTimeFormat("en-GB", { timeZone: MALTA, ...opts }).format(new Date(ms));
  } catch {
    return "";
  }
}

function clockOf(ms: number): string {
  return Number.isFinite(ms) ? parts(ms, { hour: "2-digit", minute: "2-digit", hour12: false }) : "";
}

/** "+35627802062" → "+356 2780 2062"; anything else unchanged. */
export function formatPhone(raw: string): string {
  const digits = raw.replace(/\s+/g, "");
  const mt = /^\+356(\d{4})(\d{4})$/.exec(digits);
  return mt ? `+356 ${mt[1]} ${mt[2]}` : raw.trim();
}

/** The server's sentence, escaped, with every phone number made a tel: link. */
export function linkifyPhones(text: string): string {
  return escapeHtml(text).replace(/\+?\d[\d ]{6,}\d/g, (m) => {
    const tel = m.replace(/\s+/g, "");
    return `<a href="tel:${tel}">${escapeHtml(formatPhone(m))}</a>`;
  });
}

function brandKey(s: string): string {
  return s.toLowerCase().replace(/carisma|wellness|club|[^a-z]/g, "");
}

function chipFor(status: string, upcoming: boolean, a: BookingActions, due: number): ApptCard["chip"] {
  if (status === "PENDING") return { label: statusLabel(status), tone: "warn" };
  if (upcoming && a.canPayBalance && due > 0) return { label: "Payment due", tone: "warn" };
  switch (status) {
    case "BOOKED":
    case "CONFIRMED":
      return { label: statusLabel(status), tone: "ok" };
    case "NO_SHOW":
      return { label: due > 0 ? "Fee owed" : statusLabel(status), tone: due > 0 ? "warn" : "bad" };
    case "CANCELLED":
    case "PAYMENT_FAILED":
      return { label: statusLabel(status), tone: "bad" };
    case "COMPLETED":
      return { label: statusLabel(status), tone: "neutral" };
    default:
      return status ? { label: statusLabel(status), tone: "neutral" } : null;
  }
}

/** One wire row → one card. Service/brand/venue come through the panel mapper, which knows every live shape. */
export function buildApptCard(
  row: Record<string, unknown>,
  bucket: "upcoming" | "past",
  siteBrand = "",
): ApptCard {
  const visit = buildPanelModel({ upcoming: [row], profile: {}, initials: "" }).visits[0];
  const startIso = typeof row.startTime === "string" ? row.startTime : "";
  const endIso = typeof row.endTime === "string" ? row.endTime : "";
  const startMs = Date.parse(startIso);
  const endMs = Date.parse(endIso);
  const id = String(row.id ?? row.appointmentId ?? "");
  const actions = readActions(row.actions);
  const balance = row.balance && typeof row.balance === "object" ? (row.balance as Record<string, unknown>) : null;
  const due = actions.balanceDue > 0 ? actions.balanceDue : Number(balance?.amount ?? 0) || 0;
  const brand = visit?.brand || String(row.brandName ?? "");
  const status = typeof row.status === "string" ? row.status : "";
  const ok = Number.isFinite(startMs);
  const from = clockOf(startMs);
  const to = Number.isFinite(endMs) ? clockOf(endMs) : "";
  return {
    id,
    href: bookingDetailHref(row),
    service: visit?.service || String(row.primaryServiceName ?? "") || "Your booking",
    brand,
    showBrand: Boolean(brand) && (!siteBrand || brandKey(brand) !== brandKey(siteBrand)),
    venue: visit?.venue || String(row.locationName ?? ""),
    startIso,
    startMs,
    tile: ok
      ? {
          wk: parts(startMs, { weekday: "short" }),
          day: parts(startMs, { day: "numeric" }),
          mon: parts(startMs, { month: "short" }),
        }
      : null,
    clock: ok ? (to ? `${from} – ${to}` : from) : formatWhen(startIso),
    longDay: ok ? parts(startMs, { weekday: "long", day: "numeric", month: "long" }) : "",
    shortDay: ok ? parts(startMs, { weekday: "short", day: "numeric", month: "short" }) : "",
    status,
    chip: chipFor(status, bucket === "upcoming", actions, due),
    upcoming: bucket === "upcoming",
    actions,
    due,
    circleEligible: row.circleEligible === true,
  };
}

/**
 * Upcoming soonest-first, past latest-first. An unparseable start sorts last
 * in both, so a malformed row never displaces a real next visit.
 */
export function buildApptCards(
  body: unknown,
  bucket: "upcoming" | "past",
  siteBrand = "",
): ApptCard[] {
  const rows =
    bucket === "upcoming" ? extractAppointmentList(body) : extractAppointmentBucket(body, "past").length
      ? extractAppointmentBucket(body, "past")
      : extractAppointmentList(body);
  const cards = rows.filter((r) => !isMedicalAppointment(r)).map((r) => buildApptCard(r, bucket, siteBrand));
  const key = (c: ApptCard) => (Number.isFinite(c.startMs) ? c.startMs : bucket === "upcoming" ? Infinity : -Infinity);
  return cards.sort((a, b) => (bucket === "upcoming" ? key(a) - key(b) : key(b) - key(a)));
}

const CLOCK_ICON = iconSVG("clock", 16);

/** The booking's date tile: the shared part (parts.ts), dimmed for a visit that is behind her. */
function dateTile(c: ApptCard, large = false): string {
  return dateTileHTML(c.tile, { large, past: !c.upcoming });
}

function chipHTML(c: ApptCard, extraClass = ""): string {
  return c.chip ? partChipHTML(c.chip.label, c.chip.tone, extraClass) : "";
}

function spoken(c: ApptCard): string {
  return [c.service, c.longDay ? `on ${c.longDay}` : ""].filter(Boolean).join(" ");
}

/**
 * The row's own buttons: from `actions`, and only from `actions`. account-elevation: Pay is the one outlined
 * button (a bill); Reschedule and Cancel are quiet underlined links (D10). `pay: false` = Overview's "Also coming
 * up", where each bill is paid from "Needs you" instead (one Pay per bill per page).
 */
function cardButtons(c: ApptCard, o: { pay?: boolean } = {}): string[] {
  const a = c.actions;
  const out: string[] = [];
  const id = escapeHtml(c.id);
  if (o.pay !== false && a.canPayBalance && c.due > 0) {
    out.push(
      `<button type="button" class="cw-btn cw-btn--secondary cw-btn--sm" data-cw-action="pay" data-cw-appt="${id}" ` +
        `aria-label="${escapeHtml(`Pay ${eur(c.due)} for ${spoken(c)}`)}">Pay ${escapeHtml(eur(c.due))}</button>`,
    );
  }
  if (c.upcoming && a.canReschedule) {
    out.push(
      `<button type="button" class="cw-btn cw-btn--quiet" data-cw-action="reschedule" data-cw-appt="${id}" ` +
        `aria-label="${escapeHtml(`Reschedule ${spoken(c)}`)}">Reschedule</button>`,
    );
  }
  if (c.upcoming && a.canCancel) {
    out.push(
      `<button type="button" class="cw-btn cw-btn--quiet" data-cw-action="cancel" data-cw-appt="${id}" ` +
        `aria-label="${escapeHtml(`Cancel ${spoken(c)}`)}">Cancel</button>`,
    );
  }
  return out;
}

/** The server's reason / the late-window sentence, as inline lines (a row's sub line, the next-visit card). */
function reasonHTML(c: ApptCard): string {
  if (!c.upcoming) return "";
  const parts: string[] = [];
  if (c.actions.lateWindow) {
    parts.push(`<span class="cw-reason">${CLOCK_ICON}<span>${escapeHtml(LATE_WINDOW_SENTENCE)}</span></span>`);
    if (c.actions.contact) {
      parts.push(`<span class="cw-reason"><span>${linkifyPhones(c.actions.contact)}</span></span>`);
    }
  } else if (!c.actions.canReschedule && c.actions.reason) {
    parts.push(`<span class="cw-reason">${CLOCK_ICON}<span>${linkifyPhones(c.actions.reason)}</span></span>`);
  }
  return parts.join("");
}

/** "09:00 – 10:00 · Hugo's Hotel": the clock never wraps mid-range. Escaped. */
function metaHTML(c: ApptCard): string {
  return [c.clock ? `<span class="cw-nw">${escapeHtml(c.clock)}</span>` : "", c.venue ? escapeHtml(c.venue) : ""]
    .filter(Boolean)
    .join(" · ");
}

/**
 * One booking as a ledger row (Bookings, Overview's "Also coming up"): date tile · brand (always, D7) · the
 * treatment as a link to its page (stretched over the row; the buttons sit above it) · time and place · status
 * chip and the server's actions. `pay: false` leaves Pay to "Needs you".
 */
export function apptCardHTML(c: ApptCard, o: { pay?: boolean } = {}): string {
  const buttons = cardButtons(c, o);
  const meta = metaHTML(c);
  const reason = reasonHTML(c);
  return rowHTML({
    leadHTML: dateTile(c),
    label: c.brand,
    titleHTML:
      `<a class="cw-appt__link" href="${escapeHtml(c.href)}" ${M}>${escapeHtml(c.service)}` +
      (c.longDay ? `<span class="cw-vh">, ${escapeHtml(c.longDay)}</span>` : "") +
      `</a>`,
    subHTML: (meta ? `<span class="cw-appt__meta" ${M}>${meta}</span>` : "") + reason,
    actionsHTML: chipHTML(c, "cw-appt__chip") + buttons.join(""),
    cls: `cw-appt cw-row--hover${c.upcoming ? "" : " cw-appt--past"}`,
    attrs: `role="listitem" data-cw-card="${escapeHtml(c.id)}"`,
  });
}

/** A list of booking rows. */
function apptListHTML(cards: ApptCard[], o: { pay?: boolean } = {}): string {
  return rowsHTML(
    cards.map((c) => apptCardHTML(c, o)),
    'role="list"',
  );
}

/* ── The model ─────────────────────────────────────────────────────────── */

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
  referLadder: Array<{ friend: number; cents: number }> | null;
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
export function bookingDetailHref(row: Record<string, unknown>): string {
  const id = String(row.id ?? row.appointmentId ?? "");
  return id ? `${ACCOUNT_BOOKINGS_HREF}/${encodeURIComponent(id)}` : ACCOUNT_BOOKINGS_HREF;
}

function mapCard(row: Record<string, unknown>): PanelVisit {
  const model = buildPanelModel({ upcoming: [row], profile: {}, initials: "" });
  const base =
    model.visits[0] ?? {
      brand: String(row.brandName ?? ""),
      service: String(row.primaryServiceName ?? ""),
      venue: String(row.locationName ?? ""),
      when: formatWhen(String(row.startTime ?? "")),
      manageHref: ACCOUNT_BOOKINGS_HREF,
    };
  return { ...base, manageHref: bookingDetailHref(row) };
}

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
  referLadder?: Array<{ friend: number; cents: number }> | null;
  referFriendOffer?: unknown;
  circleRail?: boolean;
  /** ADDENDUM KIT-6: the Overview place (default true). */
  circleOverview?: boolean;
  /** ADDENDUM KIT-6: the Credit & rewards place (default true). */
  circleRewardsRail?: boolean;
}

export function buildPortalModel(session: unknown, view: PortalView, extra: PortalExtra = {}): PortalModel {
  const base = buildPanelModel(session);
  const s = (session && typeof session === "object" ? session : {}) as Record<string, unknown>;
  const profile = (s.profile && typeof s.profile === "object" ? s.profile : {}) as Record<string, unknown>;
  const country = typeof profile.countryCode === "string" ? profile.countryCode : "";
  const phone = typeof profile.phone === "string" ? profile.phone : "";
  const upcomingSrc = extra.upcomingOverride ?? s.upcoming;
  const upcoming = extractAppointmentList(upcomingSrc ?? s)
    .filter((r) => !isMedicalAppointment(r))
    .map(mapCard);
  const past = extractAppointmentBucket(extra.past ?? s.past, "past")
    .filter((r) => !isMedicalAppointment(r))
    .map(mapCard);
  const siteBrand = extra.siteBrand ?? "";
  const upcomingCards = buildApptCards(upcomingSrc ?? s, "upcoming", siteBrand);
  const pastCards = extra.past === undefined ? [] : buildApptCards(extra.past, "past", siteBrand);
  const first =
    (typeof profile.firstName === "string" && profile.firstName.trim()) ||
    (base.name.includes("@") || base.name.includes("*") ? "" : base.name.split(/\s+/)[0] || "");
  return {
    ...base,
    visits: upcoming.length ? upcoming : base.visits,
    state: upcoming.length || base.visits.length ? "settled" : base.state,
    view,
    phone: [country, phone].filter(Boolean).join(" ").trim(),
    past,
    firstName: first,
    siteBrand,
    bookHref: extra.bookHref || "/",
    bookHrefGiven: Boolean(extra.bookHref),
    referLadder: Array.isArray(extra.referLadder) ? extra.referLadder : null,
    referFriendOffer: extra.referFriendOffer ?? null,
    contactPhone: extra.contactPhone || "",
    upcomingCards,
    pastCards,
    upcomingState: extra.upcomingState ?? (upcomingCards.length ? "ok" : "empty"),
    pastState: extra.pastState ?? (pastCards.length ? "ok" : "empty"),
    wallet: extra.wallet ?? null,
    now: extra.now ?? new Date(),
    referRail: extra.referRail === true,
    circleRail: extra.circleRail === true && circleAllowedOn(siteBrand),
    circleOverview: extra.circleOverview !== false,
    circleRewardsRail: extra.circleRewardsRail !== false,
  };
}

/* ── Shared blocks ─────────────────────────────────────────────────────── */

/** The failed-read block. Never the empty state: "you have no bookings" is a lie when we could not ask. */
export function errorBlockHTML(what: string, phone = ""): string {
  const tel = phone.replace(/\s+/g, "");
  return (
    `<div class="cw-error cw-rise" role="alert">` +
    `<p class="cw-error__title">We couldn't load your ${escapeHtml(what)} just now.</p>` +
    `<p class="cw-error__text">Your ${escapeHtml(what)} ${what.endsWith("s") ? "are" : "is"} safe — this is on our side.</p>` +
    `<div class="cw-actions"><button type="button" class="cw-btn cw-btn--secondary cw-btn--sm" data-cw-retry>Try again</button>` +
    (tel ? `<a class="cw-btn cw-btn--quiet" href="tel:${escapeHtml(tel)}">Call ${escapeHtml(formatPhone(phone))}</a>` : "") +
    `</div></div>`
  );
}

/** The skeleton for a view, painted before any read returns. */
export function skeletonHTML(view: PortalView): string {
  const what =
    view === "home" || view === "bookings" || view === "booking"
      ? "your bookings"
      : view === "details"
        ? "your details"
        : view === "refer"
          ? "your referrals"
          : view === "rewards"
            ? "your Carisma credit"
            : `your ${view}`;
  const card = (h: number) => `<span class="cw-skel cw-skel--card" style="height:${h}px"></span>`;
  const rows =
    view === "home"
      ? `<div class="cw-two">${card(300)}${card(300)}</div><div class="cw-rows">${card(100)}${card(100)}</div>`
      : `<div class="cw-rows">${card(100)}${card(100)}${card(100)}</div>`;
  return `<p class="cw-vh">Loading ${escapeHtml(what)}…</p>${rows}`;
}

/** The door to this brand's own booking, worded for the brand. */
export function bookCtaLabel(siteBrand: string): string {
  const k = brandKey(siteBrand);
  if (k.includes("slimming")) return "Book your free body analysis";
  if (k.includes("pulse")) return "Book a club tour";
  if (k.includes("spa")) return "Book a spa day";
  if (k.includes("aesthetics") || k.includes("hair")) return "Book a free consultation";
  return "Book a treatment";
}

/** The empty form (foundation part `.cw-empty`): an invitation to this brand's own booking door. */
function emptyVisitsHTML(m: PortalModel, title: string, text: string, extraClass = ""): string {
  return (
    `<section class="cw-empty cw-rise${extraClass ? ` ${extraClass}` : ""}">` +
    `<span class="cw-empty__icon">${iconSVG("cal", 26)}</span>` +
    `<h2 class="cw-t2">${escapeHtml(title)}</h2>` +
    `<p class="cw-empty__text">${escapeHtml(text)}</p>` +
    `<a class="cw-btn cw-btn--primary" href="${escapeHtml(m.bookHref)}">${escapeHtml(bookCtaLabel(m.siteBrand))}</a>` +
    `</section>`
  );
}

/**
 * A section with the parts' head (`.cw-section__head` / `h2.cw-section__title` + count + the link on the right),
 * labelled by its title's id: the ids (`cw-needs-title`, `cw-upcoming-title` …) are kept from before the rebuild.
 */
function sectionWithId(id: string, title: string, bodyHTML: string, o: { count?: number; moreHTML?: string; cls?: string } = {}): string {
  return (
    `<section class="cw-section cw-rise${o.cls ? ` ${o.cls}` : ""}" aria-labelledby="${id}">` +
    `<div class="cw-section__head"><h2 class="cw-section__title" id="${id}">${escapeHtml(title)}` +
    (o.count !== undefined ? `<span class="cw-section__count">${o.count}</span>` : "") +
    `</h2>${o.moreHTML ?? ""}</div>` +
    bodyHTML +
    `</section>`
  );
}

/* ── Overview ──────────────────────────────────────────────────────────── */

/** "Good evening" on the Malta clock, never the handset's. */
export function greetingFor(now: Date = new Date()): string {
  const h = Number(parts(now.getTime(), { hour: "2-digit", hour12: false }));
  if (!Number.isFinite(h)) return "Hello";
  if (h >= 5 && h < 12) return "Good morning";
  if (h >= 12 && h < 18) return "Good afternoon";
  return "Good evening";
}

/**
 * The next visit, as the white card beside the greeting: status, date tile, brand (D7), the treatment as a link,
 * the day and clock, the place, the countdown, the server's 24-hour / phone sentence, its buttons, View booking.
 */
function nextVisitHTML(c: ApptCard, now: Date): string {
  const a = c.actions;
  // One primary: Pay > Reschedule > Confirm. The next one down is secondary.
  const buttons: Array<{ action: string; label: string; aria: string }> = [];
  if (a.canPayBalance && c.due > 0) buttons.push({ action: "pay", label: `Pay ${eur(c.due)}`, aria: `Pay ${eur(c.due)} for ${spoken(c)}` });
  if (a.canReschedule) buttons.push({ action: "reschedule", label: "Reschedule", aria: `Reschedule ${spoken(c)}` });
  if (a.canCancel) buttons.push({ action: "cancel", label: "Cancel", aria: `Cancel ${spoken(c)}` });
  if (a.canConfirm && c.status !== "CONFIRMED") buttons.push({ action: "confirm", label: "Confirm I'm coming", aria: `Confirm you're coming to ${spoken(c)}` });
  const rest = buttons.filter((b) => b.action !== "cancel").slice(0, 2);
  const cancelBtn = buttons.find((b) => b.action === "cancel");
  const shown = cancelBtn ? [...rest, cancelBtn] : rest;
  const btns = shown
    .map(
      (b, i) =>
        `<button type="button" class="cw-btn ${i === 0 ? "cw-btn--primary" : "cw-btn--secondary"}" data-cw-action="${b.action}" ` +
        `data-cw-appt="${escapeHtml(c.id)}" aria-label="${escapeHtml(b.aria)}">${escapeHtml(b.label)}</button>`,
    )
    .join("");
  const rel = c.upcoming && c.startIso ? untilPhrase(c.startIso, now) : "";
  const when = [c.longDay ? escapeHtml(c.longDay) : "", c.clock ? `<span class="cw-nw">${escapeHtml(c.clock)}</span>` : ""]
    .filter(Boolean)
    .join(" · ");
  const reason = reasonHTML(c);
  return (
    `<section class="cw-next" aria-labelledby="cw-next-title">` +
    `<div class="cw-next__top"><h2 class="cw-label" id="cw-next-title">Your next visit</h2>${chipHTML(c)}</div>` +
    `<div class="cw-next__row">${dateTile(c, true)}<div class="cw-next__text">` +
    (c.brand ? `<span class="cw-label cw-next__brand" ${M}>${escapeHtml(c.brand)}</span>` : "") +
    `<p class="cw-next__title" ${M}><a class="cw-next__link" href="${escapeHtml(c.href)}">${escapeHtml(c.service)}</a></p>` +
    (when ? `<p class="cw-next__when" ${M}>${when}</p>` : "") +
    (c.venue ? `<p class="cw-next__where" ${M}>${escapeHtml(c.venue)}</p>` : "") +
    (rel ? `<p class="cw-next__rel">${CLOCK_ICON}<span>${escapeHtml(rel.charAt(0).toUpperCase() + rel.slice(1))}</span></p>` : "") +
    `</div></div>` +
    (reason ? `<div class="cw-next__reason">${reason}</div>` : "") +
    (btns ? `<div class="cw-actions">${btns}</div>` : "") +
    `<div class="cw-next__foot">${tlinkHTML("View booking", c.href)}</div>` +
    `</section>`
  );
}

interface NeedRow {
  card: ApptCard;
  title: string;
  sub: string;
  action: string;
  label: string;
  calm: boolean;
}

const HOUR = 3_600_000;

/**
 * "Needs you": things the member can settle right now, one action each, at
 * most three. Every row exists because the SERVER put a capability on the
 * booking; the clock only decides whether a deadline is near enough to mention.
 */
export function needsYou(m: PortalModel, excludeId = ""): NeedRow[] {
  const now = m.now.getTime();
  const out: NeedRow[] = [];
  const cards = [...m.upcomingCards, ...m.pastCards];
  for (const c of cards) {
    if (c.id === excludeId) continue;
    const a = c.actions;
    const when = [c.shortDay, c.upcoming ? c.clock : ""].filter(Boolean).join(", ");
    if (a.canPayBalance && c.due > 0) {
      out.push({
        card: c,
        title: c.status === "NO_SHOW" ? `Missed-visit fee · ${eur(c.due)}` : `${eur(c.due)} to pay`,
        sub: [c.service, when].filter(Boolean).join(" · "),
        action: "pay",
        label: `Pay ${eur(c.due)}`,
        calm: false,
      });
      continue;
    }
    if (!c.upcoming) continue;
    if (a.canConfirm && c.status !== "CONFIRMED" && Number.isFinite(c.startMs) && c.startMs - now < 48 * HOUR) {
      out.push({
        card: c,
        title: "Let us know you're coming",
        sub: [c.service, when].filter(Boolean).join(" · "),
        action: "confirm",
        label: "Confirm",
        calm: true,
      });
    }
  }
  return out.slice(0, 3);
}

function needsHTML(rows: NeedRow[]): string {
  if (!rows.length) return "";
  const html = rows.map((r) =>
    rowHTML({
      leadHTML: iconTileHTML(r.action === "pay" ? "pay" : "clock", { due: !r.calm }),
      titleHTML: `<span ${M}>${escapeHtml(r.title)}</span>`,
      subHTML: `<span ${M}>${escapeHtml(r.sub)}</span>`,
      actionsHTML:
        `<button type="button" class="cw-btn cw-btn--secondary cw-btn--sm" data-cw-action="${r.action}" ` +
        `data-cw-appt="${escapeHtml(r.card.id)}" aria-label="${escapeHtml(`${r.label} — ${spoken(r.card)}`)}">${escapeHtml(r.label)}</button>`,
      cls: `cw-need${r.calm ? " cw-need--calm" : ""}`,
    }),
  );
  return sectionWithId("cw-needs-title", "Needs you", needCardHTML(html));
}

/**
 * What the appointment reads say is owed: every bill "Needs you" would offer (upcoming and past, the server's
 * `canPayBalance` with a balance), summed. Feeds the hero's "to pay" pill. Can differ from Payments, which also
 * reads invoices (ARCHITECTURE §5).
 */
export function overviewDue(m: Pick<PortalModel, "upcomingCards" | "pastCards">): { total: number; count: number } {
  const bills = [...m.upcomingCards, ...m.pastCards].filter((c) => c.actions.canPayBalance && c.due > 0);
  const total = Math.round(bills.reduce((s, c) => s + c.due, 0) * 100) / 100;
  return { total, count: bills.length };
}

/* ── Overview: the wallet summary (account-elevation D6) ───────────────── */

export interface WalletFigures {
  /** "in balance and gift cards": account credit + this site's gift cards (walletTotal). */
  total: number;
  credit: number;
  /** Gift cards with something left that this site can take. */
  cards: { count: number; total: number };
  /** Packages with sessions left, summed across ALL of them (D6; the old line read the first package only). */
  packages: { count: number; left: number; total: number | null };
  /** The live gift card that ends first. */
  soonest: { amount: number; until: string } | null;
}

/** A gift card counts here when it is this site's family's, or names no brand (records.ts walletTotal's rule). */
function spendableHere(g: { brand?: string | null; brandKey?: string | null }, family: string): boolean {
  if (!family) return true;
  const label = g.brandKey || g.brand || "";
  return !label || referFamily(label) === family;
}

/** A package that still counts: anything the server has not marked expired or cancelled. */
function packageCounts(p: { status: string; sessionsLeft: number | null }): boolean {
  return p.status !== "EXPIRED" && p.status !== "CANCELLED" && p.sessionsLeft !== null && p.sessionsLeft > 0;
}

/** The figures of Overview's wallet card, all from the wallet reads the page already makes. */
export function walletFigures(w: WalletModel, siteBrand = "", now: Date = new Date()): WalletFigures {
  const family = referFamily(siteBrand);
  const live = w.giftCards.filter((g) => g.balance > 0 && spendableHere(g, family));
  const cardsTotal = Math.round(live.reduce((s, g) => s + g.balance, 0) * 100) / 100;
  const packs = w.packages.filter(packageCounts);
  const left = packs.reduce((s, p) => s + (p.sessionsLeft ?? 0), 0);
  const allTotals = packs.every((p) => p.sessionsTotal !== null && p.sessionsTotal > 0);
  const total = allTotals ? packs.reduce((s, p) => s + (p.sessionsTotal ?? 0), 0) : null;
  const t = now.getTime();
  const dated = live
    .map((g) => ({ g, ms: g.expiresAt ? Date.parse(g.expiresAt) : NaN }))
    .filter((x) => Number.isFinite(x.ms) && x.ms > t)
    .sort((a, b) => a.ms - b.ms)[0];
  return {
    total: walletTotal(w, siteBrand),
    credit: Math.max(0, w.credit),
    cards: { count: live.length, total: cardsTotal },
    packages: { count: packs.length, left, total: packs.length ? total : null },
    soonest: dated && dated.g.expiresAt ? { amount: dated.g.balance, until: plainDate(dated.g.expiresAt) } : null,
  };
}

/**
 * "€85.00 credit · 2 gift cards · 13 of 16 sessions left" — or "" when there is no value. Sessions are summed
 * across every package that still has some (D6).
 */
export function walletSummary(w: WalletModel | null): string {
  if (!w || w.isEmpty) return "";
  const bits: string[] = [];
  if (w.credit > 0) bits.push(`${eur(w.credit)} credit`);
  const live = w.giftCards.filter((g) => g.balance > 0);
  if (live.length) bits.push(`${live.length} gift card${live.length === 1 ? "" : "s"}`);
  const f = walletFigures(w);
  if (f.packages.count) {
    bits.push(f.packages.total !== null ? `${f.packages.left} of ${f.packages.total} sessions left` : `${f.packages.left} sessions left`);
  }
  return bits.join(" · ");
}

const WALLET_HREF = "/account/wallet";

/** "Spa balance" (the site's short brand name; the canvas's "{Brand} balance"). */
function balanceLabel(siteBrand: string): string {
  const short = siteBrand.replace(/^carisma\s+/i, "").trim();
  return short ? `${short} balance` : "Balance";
}

/** Overview's wallet card: total, balance, gift cards, packages (D6), the soonest expiry, Wallet →. */
function walletCardHTML(w: WalletModel | null, siteBrand: string, now: Date): string {
  if (!w) return "";
  const head = `<h2 class="cw-label" id="cw-ov-wallet-title">Your wallet</h2>`;
  const open = `<section class="cw-card cw-ov-wallet cw-rise" aria-labelledby="cw-ov-wallet-title">${head}`;
  if (w.isEmpty) {
    // The kit's own empty-wallet words (records.ts walletHTML).
    return (
      open +
      `<div class="cw-ov-wallet__empty">${iconTileHTML("gift", { round: true })}` +
      `<p class="cw-t3">No credit or gift cards yet</p>` +
      `<p class="cw-sub">Gift cards, treatment packages and account credit will appear here, ready to spend.</p></div>` +
      `<div class="cw-ov-wallet__foot">${tlinkHTML("Buy a gift card", "/gifts")}</div></section>`
    );
  }
  const f = walletFigures(w, siteBrand, now);
  const n = (k: number, one: string) => `${k} ${one}${k === 1 ? "" : "s"}`;
  const lines = [
    f.credit > 0 ? lineHTML("wallet", `<span class="cw-t3">${escapeHtml(balanceLabel(siteBrand))}</span>`, amountHTML(eur(f.credit))) : "",
    f.cards.count ? lineHTML("gift", `<span class="cw-t3">${escapeHtml(n(f.cards.count, "gift card"))}</span>`, amountHTML(eur(f.cards.total))) : "",
    f.packages.count
      ? lineHTML(
          "spark",
          `<span class="cw-t3">${escapeHtml(n(f.packages.count, "package"))}</span>`,
          `<span class="cw-amount" ${M}>${escapeHtml(`${f.packages.left} session${f.packages.left === 1 ? "" : "s"} left`)}</span>`,
        )
      : "",
  ].join("");
  // The hero figure is money: a member holding only sessions has none to show, and "€0.00" above them reads as a loss.
  // A member whose only money is another brand's gift card gets the Wallet page's own pair (records.ts walletHTML):
  // the figure this site can take, and how much more there is elsewhere. Without it the card was a bare title.
  const elsewhere = walletElsewhere(w, siteBrand);
  const money = f.total > 0 || w.credit > 0 || w.giftCards.length > 0;
  const big =
    (money ? bigNumberHTML(eur(f.total), "in balance and gift cards", { col: true }) : "") +
    (elsewhere > 0
      ? `<p class="cw-fine cw-ov-wallet__elsewhere" ${M}>${escapeHtml(`${eur(elsewhere)} more on gift cards for other Carisma brands`)}</p>`
      : "");
  const soon = f.soonest
    ? noteHTML(escapeHtml(`Soonest to use: ${eur(f.soonest.amount)} gift card, valid until ${f.soonest.until}.`))
    : "";
  return (
    open +
    big +
    (lines ? `<div class="cw-ov-wallet__lines">${lines}</div>` : "") +
    soon +
    `<div class="cw-ov-wallet__foot">${tlinkHTML("Wallet", WALLET_HREF)}</div></section>`
  );
}

/**
 * Where the Carisma Circle card set lands on Overview: an EMPTY, hidden slot
 * that browser.ts fills only when the member read says enabled:true. Absent
 * altogether unless the site opted in.
 */
export function circleSlotHTML(
  m: { circleRail: boolean; circleOverview?: boolean },
  where: "home" | "wallet" | "details",
): string {
  // KIT-6: Overview's block and the Wallet line are the Overview place; Details (her own settings) is always there.
  const place = where === "details" ? true : m.circleOverview !== false;
  return m.circleRail && place ? `<div class="cw-circle-slot" data-cw-circle-slot="${where}" hidden></div>` : "";
}

/** The Circle slot (7/12, filled by browser.ts) beside the wallet card (5/12; the whole row while the slot is hidden). */
function circleAndWalletHTML(m: PortalModel): string {
  const slot = circleSlotHTML(m, "home");
  const wallet = walletCardHTML(m.wallet, m.siteBrand, m.now);
  return slot || wallet ? `<div class="cw-ov-pair">${slot}${wallet}</div>` : "";
}

/** "Give €20. Get up to €100." from the mount's figures (referral.ts helpers, refer.ts's wording); else "". */
export function referHeadline(m: Pick<PortalModel, "referLadder" | "referFriendOffer">): string {
  const offer = readFriendOffer(m.referFriendOffer);
  const ladder = (m.referLadder ?? []).filter((s) => s && Number.isFinite(s.cents) && s.cents >= 0);
  const total = ladder.reduce((a, s) => a + Math.round(s.cents), 0);
  if (!offer && !(total > 0)) return "";
  const give = offerHeadline(offer);
  const giveAmount = offer?.type === "AMOUNT_OFF" && offer.valueCents ? euroShort(offer.valueCents) : null;
  return [giveAmount ? `Give ${giveAmount}.` : give ? `Give ${give}.` : "Give a gift.", total > 0 ? `Get up to ${euroShort(total)}.` : ""]
    .filter(Boolean)
    .join(" ");
}

/** Overview's Refer a friend row: only where the rail lists Refer a friend. The whole row is one link. */
function referRowHTML(m: PortalModel): string {
  const onRail = sectionsFor("home", m.siteBrand, m.referRail, false).some((s) => s.id === "refer");
  if (!onRail) return "";
  const head = referHeadline(m);
  return rowHTML({
    href: "/account/refer",
    leadHTML: iconTileHTML("friends"),
    titleHTML: escapeHtml(head || "Refer a friend"),
    subHTML: head && m.siteBrand ? escapeHtml(`Share your link with a friend who is new to ${m.siteBrand}.`) : "",
    actionsHTML: head ? `<span class="cw-tlink">Refer a friend${iconSVG("arrow", 15)}</span>` : `<span class="cw-tlink">${iconSVG("arrow", 15)}</span>`,
    keep: !head,
    cls: "cw-ov-refer cw-rise",
  });
}

/** The hero's fact pills: the "to pay" pill (to Payments) when the appointment reads show something due. */
function overviewPillsHTML(m: PortalModel): string {
  const due = overviewDue(m);
  if (!(due.total > 0)) return "";
  const inner = `<b>${escapeHtml(`${eur(due.total)} to pay`)}</b>${due.count > 1 ? escapeHtml(` · ${due.count} items`) : ""}`;
  return pillsHTML([pillHTML(inner, { href: "/account/payments", due: true })]);
}

function overviewHeroHTML(m: PortalModel, sideHTML: string): string {
  // The greeting stays ONE run of text ("Good afternoon, Jane"): the header's own tests (panel.test, frozen) read it
  // whole, so the canvas's accent on the name is not drawn here.
  return heroHTML({
    eyebrow: "Your account",
    title: portalTitle(m),
    titleHTML: escapeHtml(portalTitle(m)),
    subHTML: nextLede(m),
    greetSlot: m.circleRail && m.circleOverview !== false,
    extraHTML: overviewPillsHTML(m),
    sideHTML,
  });
}

export function overviewBodyHTML(m: PortalModel): string {
  if (m.upcomingState === "failed") {
    return (
      overviewHeroHTML(m, "") +
      errorBlockHTML("bookings", m.contactPhone) +
      needsHTML(needsYou(m)) +
      circleAndWalletHTML(m) +
      referRowHTML(m)
    );
  }
  const [next, ...rest] = m.upcomingCards;
  if (!next) {
    return (
      overviewHeroHTML(
        m,
        emptyVisitsHTML(m, "Your next visit starts here.", "This is where your visits, gift cards and membership will live.", "cw-ov-start"),
      ) +
      needsHTML(needsYou(m)) +
      circleAndWalletHTML(m) +
      referRowHTML(m)
    );
  }
  const also = rest.slice(0, 2);
  const alsoHTML = also.length
    ? sectionWithId("cw-also-title", "Also coming up", apptListHTML(also, { pay: false }), {
        moreHTML: `<a class="cw-section__more" href="${ACCOUNT_BOOKINGS_HREF}">All bookings (${m.upcomingCards.length})${iconSVG("arrow", 15)}</a>`,
      })
    : "";
  return (
    overviewHeroHTML(m, nextVisitHTML(next, m.now)) +
    needsHTML(needsYou(m, next.id)) +
    circleAndWalletHTML(m) +
    alsoHTML +
    referRowHTML(m)
  );
}

/* ── Bookings ──────────────────────────────────────────────────────────── */

export function bookingsBodyHTML(m: PortalModel): string {
  const emptyUpcoming = m.upcomingState !== "failed" && !m.upcomingCards.length;
  const book =
    m.bookHrefGiven && !emptyUpcoming
      ? `<a class="cw-btn cw-btn--primary cw-btn--lg" href="${escapeHtml(m.bookHref)}">${escapeHtml(bookCtaLabel(m.siteBrand))}</a>`
      : "";
  const hero = heroHTML({ eyebrow: "Visits", title: "Your bookings", subHTML: nextLede(m), sideHTML: book, variant: "slim" });
  const upcoming =
    m.upcomingState === "failed"
      ? // WP7: the failed Upcoming block keeps its section head, as Past's does (the two read as a pair).
        sectionWithId("cw-upcoming-title", "Upcoming", errorBlockHTML("bookings", m.contactPhone))
      : m.upcomingCards.length
        ? sectionWithId("cw-upcoming-title", "Upcoming", apptListHTML(m.upcomingCards), { count: m.upcomingCards.length })
        : emptyVisitsHTML(m, "Nothing booked yet", "When you book, your visits appear here — with everything you can change.");
  const past =
    m.pastState === "failed"
      ? sectionWithId("cw-past-title", "Past", errorBlockHTML("past visits", m.contactPhone))
      : m.pastCards.length
        ? sectionWithId("cw-past-title", "Past", apptListHTML(m.pastCards), { count: m.pastCards.length })
        : "";
  return hero + upcoming + past;
}

/* ── Details ───────────────────────────────────────────────────────────── */

export function detailsBodyHTML(m: PortalModel): string {
  const v = (s: string) => escapeHtml(s || "—");
  return (
    heroHTML({ eyebrow: "You", title: "Your details", variant: "slim" }) +
    `<section class="cw-card cw-details cw-rise" aria-label="Your details">` +
    dlHTML(
      [
        { label: "Name", valueHTML: v(m.name) },
        { label: "Mobile", valueHTML: v(m.phone) },
        { label: "Email", valueHTML: v(m.emailMasked) },
      ],
      3,
    ) +
    noteHTML(escapeHtml("To change these, ask the team at the desk — this page is your record, not a form."), "user") +
    `</section>` +
    // Carisma Circle (W4): comfort, birthday, WhatsApp booking updates — hidden and
    // empty until the member's own B4 reads answer live (browser.ts fills it).
    circleSlotHTML(m, "details")
  );
}

/* ── Titles and ledes ──────────────────────────────────────────────────── */

function nextLede(m: PortalModel): string {
  const n = m.upcomingCards.length;
  const next = m.upcomingCards[0];
  if (m.upcomingState === "failed") return "";
  if (!n) return "Nothing booked yet.";
  return `${n} upcoming${next?.shortDay ? ` · next on <strong>${escapeHtml(next.shortDay)}</strong>` : ""}`;
}

export function portalTitle(m: PortalModel): string {
  if (m.view === "bookings") return "Your bookings";
  if (m.view === "details") return "Your details";
  const greet = greetingFor(m.now);
  return m.firstName ? `${greet}, ${m.firstName}` : `${greet}`;
}

/**
 * The page in the shell. account-elevation: every body here draws its own hero band (`heroHTML`, which carries
 * the h1 and the lede), so the shell draws no page head; `title` / `lede` stay for a body without one.
 */
export function accountPortalHTML(model: PortalModel): string {
  const view = model.view;
  let body = "";
  let lede = "";
  if (view === "details") {
    body = detailsBodyHTML(model);
  } else if (view === "bookings") {
    body = bookingsBodyHTML(model);
    lede = nextLede(model);
  } else {
    body = overviewBodyHTML(model);
    lede = nextLede(model);
  }
  return portalShellHTML({
    view,
    title: portalTitle(model),
    emailMasked: model.emailMasked,
    body,
    lede,
    memberName: model.firstName || model.name || "Your account",
    siteBrand: model.siteBrand,
    referRail: model.referRail,
    circleRail: model.circleRail && model.circleRewardsRail !== false,
    circleLine: view === "home" && model.circleRail && model.circleOverview !== false,
  });
}
