/**
 * Account-elevation safety net (WP0, 1 Dec 2026): renders the member account through the kit's REAL entry
 * (`mountAccountPortal` from dist/ui) on the mini DOM, fed by the design lab's own fixtures (lab/fixtures.js,
 * lab/circle-fixtures.js) with the SAME mount options lab/server.mjs passes per brand, and reads back what a
 * rebuild must not lose: every link and button (label, kind, target) and every behaviour hook.
 *
 * Shared by test/account-acceptance.test.mjs, test/account-states.test.mjs and scripts/make-account-golden.mjs.
 * Not a test file (node --test runs test/*.test.mjs only).
 *
 * Deterministic on purpose: the clock is pinned (FIXED_NOW, Malta time zone), the brand's public Circle status is
 * the live answer recorded on 1 Dec 2026 (test/fixtures/account-public-status-2026-12-01.json), and the jewel is a
 * stand-in (no WebGL here). ACCOUNT_KIT_DIST=<dir> points the harness at another build (the break drill uses a
 * mutated COPY of dist; nothing under src/ or dist/ is ever changed by a test).
 */
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { El, miniDocument } from "./mini-dom.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");

/* ── Pinned clock and zone (before anything reads the time) ─────────────── */

process.env.TZ = "Europe/Malta";
/** Tue 1 Dec 2026, 11:00 in Malta: the day the CEO approved the look and the lead captured today's pages. */
export const FIXED_NOW = Date.parse("2026-12-01T10:00:00.000Z");
const RealDate = Date;
class PinnedDate extends RealDate {
  constructor(...a) {
    if (a.length === 0) super(FIXED_NOW);
    else super(...a);
  }
  static now() {
    return FIXED_NOW;
  }
}
globalThis.Date = PinnedDate;

/* ── The lab's fixtures, loaded the way the browser loads them ──────────── */

const STAGING_FILE = join(ROOT, "test", "fixtures", "circle-staging-2026-11-19.json");
const realFetch = globalThis.fetch;
globalThis.fetch = async (u, init) =>
  String(u).endsWith("/test/fixtures/circle-staging-2026-11-19.json")
    ? new Response(readFileSync(STAGING_FILE, "utf8"), { status: 200, headers: { "content-type": "application/json" } })
    : realFetch(u, init);
globalThis.location ??= { origin: "https://lab.carisma.test" };
const lab = await import(pathToFileURL(join(ROOT, "lab", "fixtures.js")).href);
globalThis.fetch = realFetch;

export const DIST = resolve(process.env.ACCOUNT_KIT_DIST || join(ROOT, "dist"));
export const kit = await import(pathToFileURL(join(DIST, "ui", "index.js")).href);

/** The live public Circle status per brand, recorded 1 Dec 2026 (lab/server.mjs reads it live). */
export const STATUS = JSON.parse(readFileSync(join(HERE, "account-public-status-2026-12-01.json"), "utf8")).brands;

/* ── The matrix ─────────────────────────────────────────────────────────── */

export const BRANDS = { spa: "Carisma Spa", aesthetics: "Carisma Aesthetics", slimming: "Carisma Slimming" };
const HOSTS = { spa: "www.carismaspa.com", aesthetics: "www.carismaaesthetics.com", slimming: "www.carismaslimming.com" };
export const VIEWS = ["home", "bookings", "wallet", "rewards", "payments", "membership", "refer", "documents", "details"];
/** Booking pages per world: the lab's variants (full) and the new member's one past visit (new); "gone" = not found. */
export const BOOKING_IDS = { full: ["u1", "u2", "u3", "u4", "p1", "p3", "gone"], new: ["n1", "gone"] };
export const WORLDS = ["full", "new"];
/** The nine rail routes (Credit & rewards only where the site mounts the Circle). */
export const RAIL_ROUTES = [
  "/account",
  "/account/bookings",
  "/account/wallet",
  "/account/rewards",
  "/account/payments",
  "/account/membership",
  "/account/refer",
  "/account/documents",
  "/account/details",
];

/** Every view × world × brand cell of the golden. `view` is the page ("booking:u1" for one booking). */
export function cells() {
  const out = [];
  for (const brand of Object.keys(BRANDS)) {
    for (const world of WORLDS) {
      for (const view of VIEWS) {
        out.push({ brand, world, view });
        if (view === "bookings") for (const id of BOOKING_IDS[world]) out.push({ brand, world, view: `booking:${id}` });
      }
    }
  }
  return out;
}
export const cellKey = (c) => `${c.brand}/${c.view}/${c.world}${c.state ? `/${c.state}` : ""}`;

/* ── Mount options: lab/server.mjs, per brand ───────────────────────────── */

const poster = (gem, kind) => `/circle/jewel/v1/${gem}-${kind === "full" ? "full" : kind === "icon" ? "icon" : "small"}.webp`;
/** The jewel cannot draw here (no WebGL); a stand-in loader / host keeps every slot and still exactly as drawn. */
const jewelLoader = async () => ({ hydrateJewels: () => () => {} });
const jewelHost = { hydrate() {}, release() {} };

export function mountOptions(brand, view, { fetchImpl, path, navigate, circle = true }) {
  const status = STATUS[brand] ?? null;
  const referral = (status && status.earning && status.earning.referral) || null;
  const ladder = referral && Array.isArray(referral.ladder) ? referral.ladder.map((x) => ({ friend: x.friend, cents: x.cents })) : null;
  const circleStatus = () => Promise.resolve(status);
  const circleFirstLevel = () => Promise.resolve(status && status.levels && status.levels[0] ? status.levels[0].label : null);
  const store = new Map();
  const base = {
    view,
    path,
    fetchImpl,
    navigate,
    confirmImpl: () => false,
    storage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    referRail: true,
    siteBrand: BRANDS[brand],
    referLadder: ladder,
    referFriendOffer: referral ? (referral.friend ?? null) : null,
  };
  if (!circle) return base;
  const SITE = {
    spa: { circle: true, siteBrand: "Carisma Spa", circleJewel: jewelLoader, circlePoster: poster, bookHref: "/book", circleFirstLevel, circleSpaDayHref: "/spa-day", circleWallet: false, circleStatus },
    aesthetics: { circle: true, circleV2: () => true, siteBrand: "Carisma Aesthetics", circlePlaces: { menu: true, overview: true, rewards: true }, circleListing: "strict", jewelHost, circlePoster: poster, circleStatus, circleFirstLevel, bookHref: "/book", circleSpaDayHref: "https://www.carismaspa.com/spa-day", circleWallet: false },
    // Slimming: Overview and Credit & rewards go through CircleRewardsPortal; its other pages through a plain portal.
    slimming:
      view === "home" || view === "rewards"
        ? { invoicePay: true, siteBrand: "Carisma Slimming", circleV2: () => true, circlePlaces: { menu: true, overview: true, rewards: true }, circleListing: "strict", circleWhatsappPref: false, circleWallet: false, circlePoster: poster, circleJewel: jewelLoader, circleStatus, referLadder: null, referFriendOffer: null }
        : { invoicePay: true },
  };
  return { ...base, ...(SITE[brand] || {}) };
}

/** True where the site mounts the Circle on this page (so the rail carries Credit & rewards). */
export const circleMounted = (brand, view) => brand !== "slimming" || view === "home" || view === "rewards";

/* ── One render ─────────────────────────────────────────────────────────── */

const tick = () => new Promise((r) => setTimeout(r, 5));

/**
 * Mount one page and wait for its async fills (Circle slots, statement, referrals) to settle: the markup must stay
 * the same for 8 ticks in a row (a "slow" page settles on its skeleton). `override(path, init)` may answer a read
 * before the lab does (states the lab has no switch for). `act(h)` runs after the first settle (open a dialog).
 */
export async function render({ brand, view, world = "full", state = "full", circle = true, override = null, act = null }) {
  const [page, id] = view.startsWith("booking:") ? ["bookings", view.slice(8)] : [view, null];
  const path = id ? `/account/bookings/${id}` : page === "home" ? "/account" : `/account/${page}`;
  const doc = miniDocument({ cookie: "cw-signed-in=1; cw-initials=MG", host: HOSTS[brand], pathname: path });
  // The brand page around the mount: the kit borrows the site's own phone link for "speak to the team"
  // (browser.ts phoneAlreadyOnPage); the captured live pages read +356 2780 2062 on all three brands.
  doc.body.insertAdjacentHTML("beforeend", `<header class="lab-site-header"><a href="tel:+35627802062">+356 2780 2062</a></header>`);
  const mount = new El("div", { id: "carisma-account-portal" });
  doc.body.appendChild(mount);
  const labFetch = lab.fixtureFetch(state, { world, status: STATUS[brand] ?? null, brand });
  const reads = [];
  const navs = [];
  const fetchImpl = (url, init = {}) => {
    reads.push(`${(init.method || "GET").toUpperCase()} ${url}`);
    const p = new URL(url, "https://lab.carisma.test").pathname.replace("/api/auth/proxy", "");
    if (override) {
      const hit = override(p, init);
      if (hit !== undefined) return Promise.resolve(hit);
    }
    // The lab's fixtures log every read and read the lab brand off the page body: quiet here, brand handed in.
    const log = console.log;
    const hadDoc = "document" in globalThis;
    const prevDoc = globalThis.document;
    console.log = () => {};
    globalThis.document = { body: { dataset: { labBrand: brand } } };
    try {
      return labFetch(url, init);
    } finally {
      console.log = log;
      if (hadDoc) globalThis.document = prevDoc;
      else delete globalThis.document;
    }
  };
  const errors = [];
  const onRejection = (e) => errors.push(String((e && e.stack) || e));
  process.on("unhandledRejection", onRejection);
  let threw = null;
  try {
    kit.mountAccountPortal(doc, mountOptions(brand, page, { fetchImpl, path, navigate: (u) => navs.push(u), circle }));
  } catch (e) {
    threw = e;
  }
  await settle(mount);
  if (act && !threw) {
    try {
      await act({ doc, mount, click: (el) => clickIn(mount, el) });
    } catch (e) {
      errors.push(`act: ${String((e && e.stack) || e)}`);
    }
    await settle(mount);
  }
  process.off("unhandledRejection", onRejection);
  return { doc, mount, reads, navs, errors, threw };
}

async function settle(mount) {
  let last = null;
  let same = 0;
  for (let i = 0; i < 400 && same < 8; i++) {
    await tick();
    const now = mount.innerHTML;
    same = now === last ? same + 1 : 0;
    last = now;
  }
}

/** A click the way a browser delivers it: on the target, bubbling to the mount's delegated listener. */
function clickIn(mount, el) {
  const ev = { target: el, button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, stopPropagation() {} };
  for (let e = el; e; e = e.parent) e.dispatch?.("click", ev);
  return ev;
}

/* ── What a rebuild must keep ───────────────────────────────────────────── */

const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", middot: "·", rsquo: "’", lsquo: "‘", hellip: "…", ndash: "–", mdash: "—", euro: "€" };
export function decode(s) {
  return String(s ?? "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") return String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENT[e.toLowerCase()] ?? m;
  });
}
const norm = (s) => decode(s).replace(/\s+/g, " ").trim();
/** Visible words, with a space at every tag edge ("Your wallet</b><span>€85" reads "Your wallet €85", as a browser shows it). */
const textOf = (el) => norm(el.innerHTML.replace(/<[^>]*>/g, " "));
const isHook = (n) => n.startsWith("data-cw-") || n.startsWith("data-carisma-");
/** Hooks recorded WITH their value (the value is the wiring); every other data-cw-* by name. */
const VALUE_HOOKS = new Set(["data-cw-action", "data-cw-circle-slot", "data-cw-circle", "data-cw-refer"]);
/** Classes ARCHITECTURE §3 lists as read by browser.ts or a site file. */
const CLASS_HOOKS = [
  "carisma-portal",
  "cw-status",
  "cw-title",
  "cw-nav",
  "cw-rail",
  "cw-bk-policy__lead",
  "cw-bk-policy__text",
  "cw-section__title",
  "cw-dialog__body",
  "cw-dialog__foot",
  "cw-rs-day",
  "cw-rs-days",
  "cw-rs-alert",
  "cw-rs-other__field",
  "cc-gives",
];
const hasClass = (el, c) => (el.attrs.class ?? "").split(/\s+/).includes(c);
const hiddenUp = (el) => {
  for (let e = el; e; e = e.parent) if (e.attrs && "hidden" in e.attrs) return true;
  return false;
};

const hookName = (k, v) => (VALUE_HOOKS.has(k) && v !== null && v !== "" ? `[${k}="${decode(v)}"]` : `[${k}]`);

/** The wiring of one control: its data-cw-* / data-carisma-* attributes (and type=submit). */
function wiring(el) {
  const w = {};
  for (const [k, v] of Object.entries(el.attrs)) if (isHook(k)) w[k] = v === null ? "" : decode(v);
  if (el.tag === "button" && el.attrs.type === "submit") w.type = "submit";
  return w;
}
export function targetOf(kind, href, w) {
  if (kind === "link") return decode(href ?? "");
  const keys = Object.keys(w).sort();
  return keys.length ? keys.map((k) => (w[k] === "" ? k : `${k}=${w[k]}`)).join(" ") : "(no hook)";
}

/** Every <a> and <button> in the mount, as {label, kind, target, wiring, hidden}. */
export function collectItems(mount) {
  const out = [];
  for (const el of mount.descendants()) {
    if (el.tag !== "a" && el.tag !== "button") continue;
    const kind = el.tag === "a" ? "link" : "button";
    const label = textOf(el) || norm(el.attrs["aria-label"]) || norm(el.attrs.title);
    const w = wiring(el);
    const item = { label, kind, target: targetOf(kind, el.attrs.href, w) };
    if (Object.keys(w).length) item.wiring = w;
    if (hiddenUp(el)) item.hidden = true;
    out.push(item);
  }
  // One entry per distinct control (presence is what is promised; a page may draw the same control twice). Its
  // wiring is part of what makes it distinct (WP4, 1 Dec 2026): the Wallet's "Credit & rewards" link carries the
  // credit card's hooks, the rail's carries data-cw-circle-rail; collapsing them hid one control's hooks.
  const seen = new Set();
  return out.filter((i) => {
    const k = JSON.stringify([i.kind, i.label, i.target, !!i.hidden, i.wiring ?? null]);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/** The behaviour hooks present in the mount: data-cw-* / data-carisma-* names (some with values), ids, read classes. */
export function collectHooks(mount) {
  const h = new Set();
  for (const el of mount.descendants()) {
    for (const [k, v] of Object.entries(el.attrs)) if (isHook(k)) h.add(hookName(k, v));
    if (el.attrs.id) h.add(`#${el.attrs.id}`);
    for (const c of CLASS_HOOKS) if (hasClass(el, c)) h.add(`.${c}`);
    if ("aria-current" in el.attrs && el.closest(".cw-nav")) h.add(".cw-nav [aria-current]");
    if (hasClass(el, "cw-btn--primary") && el.closest("dialog")) h.add("dialog .cw-btn--primary");
    if (el.tag === "dialog") h.add("dialog.cw-dialog");
  }
  return [...h].sort();
}

export function snapshot(r) {
  return { items: collectItems(r.mount), hooks: collectHooks(r.mount) };
}

/* ── Matching (shared by the acceptance and states tests) ──────────────── */

const words = (s) => new Set(norm(s).toLowerCase().split(/\s+/).filter(Boolean));
const squash = (s) => norm(s).toLowerCase().replace(/\s+/g, "");
/**
 * A golden control is still there when the page has one of the same kind, the same target (a link's href exactly;
 * a button carrying every golden wiring attribute with the same value), every word of the golden label (extra words
 * and a new order are allowed, and so is different spacing between tags: the words of record are what must
 * survive), and, if it was visible, still visible.
 */
export function sameControl(g, c) {
  if (g.kind !== c.kind) return false;
  if (g.kind === "link") {
    if (g.target !== c.target) return false;
    for (const [k, v] of Object.entries(g.wiring ?? {})) if (!c.wiring || c.wiring[k] !== v) return false;
  } else {
    // A button with no hook (its wiring is its place in a form or widget) matches on its words alone.
    for (const [k, v] of Object.entries(g.wiring ?? {})) if (!c.wiring || c.wiring[k] !== v) return false;
  }
  if (!g.hidden && c.hidden) return false;
  const have = squash(c.label);
  for (const w of words(g.label)) if (!have.includes(w)) return false;
  return true;
}
export const findControl = (items, g) => items.find((c) => sameControl(g, c)) ?? null;

/** Expected-change entries (test/fixtures/account-expected-changes.json) that cover a golden control. */
const targetMatches = (want, have) => (want.endsWith("*") ? have.startsWith(want.slice(0, -1)) : want === have);
export function changeFor(changes, cell, g) {
  return changes.filter(
    (x) =>
      x.view === cell.view &&
      (!x.world || x.world === cell.world) &&
      (!x.brand || x.brand === BRANDS[cell.brand] || x.brand === cell.brand) &&
      x.kind === g.kind &&
      norm(x.label) === norm(g.label) &&
      targetMatches(x.target, g.target),
  );
}

/** One line per missing control, naming view, world, brand, label and target. */
export function describe(cell, g, extra = "") {
  return `MISSING ${g.kind} · view=${cell.view} · world=${cell.world}${cell.state ? ` · state=${cell.state}` : ""} · brand=${BRANDS[cell.brand]} · label="${g.label}" · target=${g.target}${extra ? ` · ${extra}` : ""}`;
}

/**
 * Compare one cell against its golden: every golden control present (or covered by an expected change), every
 * golden hook present. `lookup(cell)` renders/returns another cell's snapshot (for "moved"). Returns failure lines
 * and the expected-change entries that were used.
 */
export async function compareCell(cell, golden, now, changes, lookup) {
  const fails = [];
  const used = new Set();
  /** The wiring hooks of controls that were removed or moved on purpose: their hooks may leave this page with them. */
  const excused = new Set();
  for (const g of golden.items) {
    if (findControl(now.items, g)) {
      for (const x of changeFor(changes, cell, g)) used.add(x);
      continue;
    }
    const entries = changeFor(changes, cell, g);
    if (!entries.length) {
      const sameTarget = now.items.find((c) => c.kind === g.kind && c.target === g.target);
      fails.push(describe(cell, g, sameTarget ? `(same target now labelled "${sameTarget.label}"${sameTarget.hidden ? ", hidden" : ""})` : ""));
      continue;
    }
    let ok = false;
    for (const x of entries) {
      used.add(x);
      if (x.change === "removed") ok = true;
      else if (x.change === "relabelled" && x.to && findControl(now.items, { ...g, label: x.to })) ok = true;
      else if (x.change === "moved" && x.to) {
        const there = await lookup({ ...cell, view: x.to });
        if (there && findControl(there.items, g)) ok = true;
      }
    }
    if (!ok) fails.push(describe(cell, g, `expected change ${entries.map((x) => `${x.change}${x.to ? ` → ${x.to}` : ""}`).join(", ")} not satisfied`));
    else if (entries.some((x) => x.change !== "relabelled")) for (const [k, v] of Object.entries(g.wiring ?? {})) if (k !== "type") excused.add(hookName(k, v));
  }
  const have = new Set(now.hooks);
  const where = `view=${cell.view} · world=${cell.world}${cell.state ? ` · state=${cell.state}` : ""} · brand=${BRANDS[cell.brand]}`;
  for (const h of golden.hooks) {
    // A reviewed hook entry (kind "hook"): "removed" excuses it here; "moved" excuses it here only while the SAME
    // hook is on the `to` view in the same world, brand (and state), and fails naming it when it is not.
    const entries = hookChangeFor(changes, cell, h);
    let movedOk = entries.length > 0;
    for (const x of entries) {
      used.add(x);
      if (x.change === "moved") {
        const there = x.to ? await lookup({ ...cell, view: x.to }) : null;
        if (!there || !there.hooks.includes(h)) {
          movedOk = false;
          fails.push(`MISSING moved hook · ${where} · hook=${h} · expected on view=${x.to ?? "?"} and not found there`);
        }
      } else if (x.change !== "removed") movedOk = false;
    }
    if (have.has(h) || excused.has(h)) continue;
    if (!entries.length) fails.push(`MISSING hook · ${where} · hook=${h}`);
    else if (!movedOk && !entries.some((x) => x.change === "removed")) fails.push(`MISSING hook · ${where} · hook=${h} · expected change not satisfied`);
  }
  return { fails, used };
}

/**
 * Expected-change entries for a HOOK (`kind: "hook"`, `target` = the hook as the golden records it, a trailing *
 * matching by prefix), added 1 Dec 2026 (account-elevation WP4, lead's ruling): a block that leaves a page for
 * another takes its hooks with it ("moved", checked on the `to` view), and a hook with no reader left that goes
 * with its block is "removed" with the reason. Control entries never match a hook, nor hook entries a control.
 */
export function hookChangeFor(changes, cell, hook) {
  return changes.filter(
    (x) =>
      x.kind === "hook" &&
      x.view === cell.view &&
      (!x.world || x.world === cell.world) &&
      (!x.brand || x.brand === BRANDS[cell.brand] || x.brand === cell.brand) &&
      targetMatches(x.target, hook),
  );
}

/* ── States beyond full / new (test/account-states.test.mjs) ────────────── */

const circleFx = await import(pathToFileURL(join(ROOT, "lab", "circle-fixtures.js")).href);
const STAGING = JSON.parse(readFileSync(STAGING_FILE, "utf8"));
const okJson = (data) => new Response(JSON.stringify({ success: true, data }), { status: 200, headers: { "content-type": "application/json" } });
/** /client/loyalty/me (and the summary) answered with `me` instead of the lab world's member. */
const loyaltyAs = (me) => (p) =>
  p === "/client/loyalty/me" ? okJson(me) : p === "/client/loyalty/summary" ? okJson(me.left || me.minor ? me : circleFx.loyaltySummary(me)) : undefined;
const memberWith = (brand, patch) => ({ ...circleFx.loyaltyMe("full", STATUS[brand], STAGING), ...patch });

const ALL = [...VIEWS, "booking:u1"];
const first = (sel) => (h) => {
  const el = h.mount.querySelector(sel);
  if (!el) throw new Error(`no ${sel} on the page`);
  h.click(el);
};

/**
 * The states the kit renders that the canvas did not draw. Each: the views it is checked on, how it is produced
 * (a lab state, Circle off, a read answered differently, or a click that opens a sheet). Rendered for all three
 * brands. `world` defaults to full.
 */
export const STATES = [
  { state: "error", views: ALL, lab: "error", why: "every member read fails (503), the session is fine" },
  { state: "slow", views: ALL, lab: "slow", why: "reads never answer: the loading skeleton" },
  { state: "empty", views: [...ALL.filter((v) => v !== "booking:u1")], lab: "empty", why: "nothing booked, no wallet, no documents, no membership" },
  { state: "circle-off", views: ["home", "wallet", "rewards", "refer", "details"], circle: false, why: "the site mounts without the Circle options" },
  { state: "circle-left", views: ["home", "rewards", "wallet", "details"], override: () => loyaltyAs({ enabled: true, left: true, leftAt: "2026-11-14T10:30:00.000Z", rejoinedAt: null }), why: "a member who left the Circle" },
  { state: "circle-minor", views: ["home", "rewards", "wallet"], override: () => loyaltyAs({ enabled: true, minor: true, minAge: 18 }), why: "under the minimum age" },
  { state: "balance-under-5", views: ["home", "rewards", "wallet"], override: (brand) => loyaltyAs(memberWith(brand, { credit: { points: 30, cents: 150, display: "€1.50 · 30 points" }, affordable: false })), why: "credit balance under €5" },
  { state: "points-on-hold", views: ["home", "rewards"], override: (brand) => loyaltyAs(memberWith(brand, { member: { ...memberWith(brand, {}).member, spendPausedUntil: "2026-12-15" } })), why: "spending points paused until a date" },
  { state: "membership-paused", views: ["membership"], lab: "paused", why: "membership paused" },
  { state: "membership-none", views: ["membership"], override: () => (p) => (p === "/client/membership" ? okJson([]) : undefined), why: "no membership" },
  { state: "refer-no-friends", views: ["refer"], world: "new", why: "refer with no friends yet" },
  {
    state: "refer-blocked",
    views: ["refer"],
    override: () => (p) => {
      if (p !== "/client/referrals/me") return undefined;
      const r = circleFx.referralsMe("full", null);
      return okJson({ ...r, programmes: r.programmes.map((x) => ({ ...x, canRefer: false, shareUrl: null })) });
    },
    why: "refer paused / blocked for every brand",
  },
  { state: "booking-cancelled", views: ["booking:p2"], why: "a cancelled booking (the lab has it but no gallery link)" },
  { state: "dialog-reschedule", views: ["booking:u1"], act: first('[data-cw-action="reschedule"]'), why: "the reschedule picker open" },
  { state: "dialog-cancel", views: ["booking:u1"], act: first('[data-cw-action="cancel"]'), why: "the cancel sheet open" },
  { state: "dialog-package-book", views: ["wallet"], act: first('[data-cw-action="package-book"]'), why: "book a package session" },
  { state: "dialog-leave", views: ["rewards"], act: first("[data-cw-circle-leave]"), why: "the leave-Circle sheet" },
];

/** Every state cell: one per state × view × brand. */
export function stateCells() {
  const out = [];
  for (const s of STATES) for (const brand of Object.keys(BRANDS)) for (const view of s.views) out.push({ brand, view, world: s.world ?? "full", state: s.state });
  return out;
}
export const stateOf = (name) => STATES.find((s) => s.state === name);

/** Render a golden cell or a state cell. */
export function renderCell(cell) {
  if (!cell.state) return render({ brand: cell.brand, view: cell.view, world: cell.world });
  const s = stateOf(cell.state);
  return render({
    brand: cell.brand,
    view: cell.view,
    world: cell.world,
    state: s.lab ?? "full",
    circle: s.circle !== false,
    override: s.override ? s.override(cell.brand) : null,
    act: s.act ?? null,
  });
}

export const GOLDEN_FILE = join(HERE, "account-golden.json");
export const CHANGES_FILE = join(HERE, "account-expected-changes.json");
export const readJson = (f) => JSON.parse(readFileSync(f, "utf8"));
