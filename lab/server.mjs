/**
 * Member-account design lab.
 *
 *   node lab/server.mjs            → http://localhost:4411
 *
 * Renders the REAL kit (dist/ui) inside each brand's REAL header, stylesheets
 * and fonts, proxied from the live site — so a critic sees what a member sees,
 * including the brand's global h1 rules that leak into the portal. No sign-in,
 * no live customer data: every API answer comes from lab/fixtures.js.
 *
 * Pages:  /                         gallery of every view × state × brand
 *         /p?brand=slimming&view=booking&id=u1&state=full
 *         /p?...&open=reschedule    opens the reschedule picker after mount; the other sheets (account-elevation
 *                                   WP6, OPEN_STEPS below): reschedule-times | -review | -taken | -moved
 *                                   (booking u1), cancel (u1 free, u3 fee) | cancel-points-back | cancel-points-lost
 *                                   (u1), package-book | package-book-review (wallet), leave | leave-failed |
 *                                   leave-done (rewards), pause | pause-failed (membership: a LAB-ONLY hooked
 *                                   button, the page never offers Pause today). &fx=a,b adds fixture switches.
 *         /p?brand=spa&view=rewards&world=new   Circle-era worlds (full | new), views rewards + refer
 *         /p?...&tokens=lab         adds the old lab/brand-tokens.css stand-in (off by default: the live
 *                                   sites' own CSS now carries the real --cw-account-* tokens)
 *
 * Account-elevation 2026-12-01: the shell is the live /account page (its own CSS list, wrapper and footer), the
 * kit is mounted with the SAME options each site passes (Circle, referRail, referLadder, referFriendOffer,
 * siteBrand), the brand's LIVE public Circle status is read once per run, and three.js is served read-only from
 * an existing install (LAB_THREE_DIR) through an import map, so the jewel can draw.
 */
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, dirname, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.LAB_PORT || 4411);
/** three.js for the jewel, served read-only (never npm install in a shared checkout). */
const THREE_DIR = process.env.LAB_THREE_DIR || join(ROOT, "..", "..", "aesthetics-website", "node_modules", "three");
const API = "https://api.carismasoft.com/api/v1";
const BRANDS = {
  spa: "https://www.carismaspa.com",
  aesthetics: "https://www.carismaaesthetics.com",
  slimming: "https://www.carismaslimming.com",
  "hair-clinic": "https://www.carismahairclinic.com",
  pulse: "https://www.pulsewellness.com",
};
const shells = new Map();

/** The brand's own <html>/<body> classes, stylesheets and header, once per run. */
async function shell(brand) {
  if (shells.has(brand)) return shells.get(brand);
  const origin = BRANDS[brand];
  // The live /account page (its own CSS list, wrapper and footer), else the homepage; only a 200 — Hair Clinic's
  // /gifts is a 404 page, and a 404 shell rendered the wrong brand's header in the first pass.
  let r = await fetch(origin + "/account", { redirect: "follow" });
  if (!r.ok) r = await fetch(origin + "/", { redirect: "follow" });
  if (!r.ok) throw new Error(`${brand} shell answered ${r.status}`);
  const html = await r.text();
  const css = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]*href="([^"]+)"/g)].map((m) => m[1]);
  const fonts = [...html.matchAll(/<link[^>]+rel="preload"[^>]*href="([^"]+\.woff2)"[^>]*>/g)].map((m) => m[1]);
  const htmlClass = (/<html[^>]*class="([^"]*)"/.exec(html) || [])[1] || "";
  const bodyClass = (/<body[^>]*class="([^"]*)"/.exec(html) || [])[1] || "";
  const hs = html.indexOf("<header");
  const he = hs >= 0 ? html.indexOf("</header>", hs) : -1;
  const header = hs >= 0 && he > hs ? html.slice(hs, he + 9) : "";
  // The page's own wrapper between header and footer (e.g. Spa's <div id="main" style="background:#FCF8F0">),
  // scripts removed; its #carisma-account-portal is where the kit mounts, exactly as live.
  const fs = html.indexOf("<footer", he);
  const fe = fs >= 0 ? html.indexOf("</footer>", fs) : -1;
  const strip = (x) => x.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<template[\s\S]*?<\/template>/g, "");
  let main = he > 0 ? strip(html.slice(he + 9, fs > he ? fs : he + 9)) : "";
  if (!main.includes('id="carisma-account-portal"')) main = '<main><div class="cw-account-page"><div id="carisma-account-portal"></div></div></main>';
  const footer = fs >= 0 && fe > fs ? strip(html.slice(fs, fe + 9)) : "";
  const s = { css, fonts, htmlClass, bodyClass, header, main, footer };
  shells.set(brand, s);
  return s;
}

/** The brand's LIVE public Circle status (levels, referral ladder, friend offer), once per run. */
const statuses = new Map();
async function circleStatus(brand) {
  if (statuses.has(brand)) return statuses.get(brand);
  let st = null;
  try {
    const r = await fetch(`${API}/public/loyalty/status?brandSlug=carisma-${brand}`, { headers: { accept: "application/json" } });
    const body = r.ok ? await r.json() : null;
    st = body && body.data && typeof body.data === "object" ? body.data : body;
  } catch {
    st = null;
  }
  statuses.set(brand, st);
  return st;
}

/** Root-relative /_next/* requests (fonts inside brand CSS) go back to the brand in the Referer. */
let lastBrand = "slimming";
function brandFromReferer(req) {
  const ref = req.headers.referer || "";
  const direct = /[?&]brand=([a-z-]+)/.exec(ref);
  if (direct && BRANDS[direct[1]]) { lastBrand = direct[1]; return direct[1]; }
  const m = /[?&]brand=([a-z-]+)/.exec(ref) || /\/b\/([a-z-]+)\//.exec(ref);
  return m && BRANDS[m[1]] ? m[1] : lastBrand;
}

async function proxy(res, url) {
  // A brand asset that times out answers 502 (the page logs a failed request) instead of crashing the lab (WP7).
  // One retry first: the live sites sit behind CloudFront and a cold connect can take longer than undici's 10 s.
  let r = null;
  for (let i = 0; i < 2 && !r; i++) r = await fetch(url).catch(() => null);
  if (!r) {
    if (!res.headersSent) res.writeHead(502, { "content-type": "text/plain" });
    return res.end("lab proxy: upstream unreachable");
  }
  const body = Buffer.from(await r.arrayBuffer());
  res.writeHead(r.status, { "content-type": r.headers.get("content-type") || "application/octet-stream", "cache-control": "max-age=3600" });
  res.end(body);
}
process.on("unhandledRejection", (e) => console.warn("[lab] unhandled", String((e && e.message) || e)));

const VIEWS = [
  ["home", "Overview", {}],
  ["bookings", "Bookings", {}],
  ["booking", "Booking · 3 days out, paid", { id: "u1" }],
  ["booking", "Booking · balance due, window closing", { id: "u2" }],
  ["booking", "Booking · inside 24h", { id: "u3" }],
  ["booking", "Booking · free consultation", { id: "u4" }],
  ["booking", "Booking · completed", { id: "p1" }],
  ["booking", "Booking · missed, fee owed", { id: "p3" }],
  ["booking", "Booking · reschedule picker open", { id: "u1", open: "reschedule" }],
  ["booking", "Sheet · reschedule, times (after the therapist)", { id: "u1", open: "reschedule-times" }],
  ["booking", "Sheet · reschedule, time chosen", { id: "u1", open: "reschedule-review" }],
  ["booking", "Sheet · reschedule, time just taken", { id: "u1", open: "reschedule-taken" }],
  ["booking", "Sheet · reschedule done (toast)", { id: "u1", open: "reschedule-moved" }],
  ["booking", "Sheet · cancel, free", { id: "u1", open: "cancel" }],
  ["booking", "Sheet · cancel, fee", { id: "u3", open: "cancel" }],
  ["booking", "Sheet · cancel, points come back", { id: "u1", open: "cancel-points-back" }],
  ["booking", "Sheet · cancel, points lost", { id: "u1", open: "cancel-points-lost" }],
  ["wallet", "Sheet · book a package session", { open: "package-book-review" }],
  ["wallet", "Sheet · package with treatment + venue choices", { open: "package-book-choices" }],
  ["rewards", "Sheet · leave Carisma Circle", { open: "leave" }],
  ["rewards", "Sheet · leave, preview failed", { open: "leave-failed" }],
  ["rewards", "Sheet · left (toast)", { open: "leave-done" }],
  ["membership", "Sheet · pause membership (lab-only button)", { open: "pause" }],
  ["membership", "Sheet · pause failed (toast)", { open: "pause-failed" }],
  ["booking", "Booking · not found", { id: "gone" }],
  ["wallet", "Wallet", {}],
  ["membership", "Membership · active", {}],
  ["membership", "Membership · paused", { state: "paused" }],
  ["payments", "Payments", {}],
  ["documents", "Documents", {}],
  ["details", "Details", {}],
  ["home", "Overview · new member (empty)", { state: "empty" }],
  ["bookings", "Bookings · empty", { state: "empty" }],
  ["wallet", "Wallet · empty", { state: "empty" }],
  ["documents", "Documents · empty", { state: "empty" }],
  ["home", "Overview · reads failed", { state: "error" }],
  ["bookings", "Bookings · reads failed", { state: "error" }],
  ["wallet", "Wallet · reads failed", { state: "error" }],
  ["home", "Overview · loading (skeleton)", { state: "slow" }],
  ["rewards", "Credit & rewards · Level 3", {}],
  ["refer", "Refer a friend · 2 of 3", {}],
  ["home", "Overview · Level 1 (new)", { world: "new" }],
  ["wallet", "Wallet · Level 1 (new)", { world: "new" }],
  ["rewards", "Credit & rewards · Level 1 (new)", { world: "new" }],
  ["refer", "Refer a friend · no friends (new)", { world: "new" }],
];
/**
 * The sheets, opened the way a member opens them: real clicks on the kit's own hooks, in order (account-elevation
 * WP6). Each step waits for its selector, then clicks it; `inject` first adds a lab-only control (the membership
 * Pause button the kit does not offer today, canPause is false), so the kit's own pause sheet can be photographed.
 * OPEN_FX: the fixture switches (lab/fixtures.js `fx`) a sheet needs.
 */
const OPEN_STEPS = {
  reschedule: ['[data-cw-action="reschedule"]'],
  "reschedule-times": ['[data-cw-action="reschedule"]', "[data-cw-rs-staff]"],
  "reschedule-review": ['[data-cw-action="reschedule"]', "[data-cw-rs-staff]", "[data-cw-rs-time]"],
  "reschedule-taken": ['[data-cw-action="reschedule"]', "[data-cw-rs-staff]", "[data-cw-rs-time]", "[data-cw-rs-commit]"],
  "reschedule-moved": ['[data-cw-action="reschedule"]', "[data-cw-rs-staff]", "[data-cw-rs-time]", "[data-cw-rs-commit]"],
  cancel: ['[data-cw-action="cancel"]'],
  "cancel-points-back": ['[data-cw-action="cancel"]'],
  "cancel-points-lost": ['[data-cw-action="cancel"]'],
  "package-book": ['[data-cw-action="package-book"]'],
  "package-book-review": ['[data-cw-action="package-book"]', "[data-cw-rs-time]"],
  // The second lab package (Coolsculpting x3) covers two treatments at two venues: the choice switches.
  "package-book-choices": ['[data-cw-action="package-book"][data-cw-package="5c9d3b2f-2222-4333-8444-555566667777"]', "[data-cw-pk-venue]:not([aria-pressed=\"true\"])"],
  leave: ["[data-cw-circle-leave]"],
  "leave-failed": ["[data-cw-circle-leave]"],
  "leave-done": ["[data-cw-circle-leave]", "[data-cw-circle-leave-commit]"],
  pause: ["inject:pause", '[data-cw-action="membership-pause"]'],
  "pause-failed": ["inject:pause", '[data-cw-action="membership-pause"]', "[data-cw-pause-confirm]"],
};
const OPEN_FX = {
  reschedule: ["staff"],
  "reschedule-times": ["staff"],
  "reschedule-review": ["staff"],
  "reschedule-taken": ["staff", "taken"],
  "reschedule-moved": ["staff"],
  "cancel-points-back": ["points-back"],
  "cancel-points-lost": ["points-lost"],
  leave: ["leave"],
  "leave-done": ["leave"],
  "pause-failed": ["write-fails"],
};
/** The lab-only Pause control (the hooks bindMembershipActions reads), on the Membership page only. */
const LAB_PAUSE_BUTTON =
  '<div class="cw-actions" data-lab-only="pause"><button type="button" class="cw-btn cw-btn--secondary" data-cw-action="membership-pause" data-cw-membership="m1">Pause membership</button></div>';

const SITE_BRAND = { spa: "Carisma Spa", aesthetics: "Carisma Aesthetics", slimming: "Carisma Slimming", "hair-clinic": "Carisma Hair Clinic", pulse: "Pulse" };

function q(o) { return new URLSearchParams(Object.entries(o).filter(([, v]) => v != null)).toString(); }

/**
 * /parts?brand=…: every part in build/PRIMITIVES.md drawn once, inside the real shell and the brand's real page
 * (account-elevation WP1). Built only from the kit's own exported helpers, so the sheet IS the contract.
 */
const PARTS_SCRIPT = `<script type="module">
import * as K from "/dist/ui/index.js";
const st = document.createElement("style"); st.id = "carisma-account-chrome"; st.textContent = K.ACCOUNT_CHROME_CSS; document.head.appendChild(st);
const I = K.iconSVG;
const row = (o) => K.rowHTML(o);
const sheet = [
  K.heroHTML({ eyebrow: "Parts sheet", title: "Every part, once", subHTML: "4 upcoming · next on <b>Fri 4 Dec</b>",
    extraHTML: K.pillsHTML([K.pillHTML("<b>Level 3 · Ruby</b>"), K.pillHTML("Member since 2024"), K.pillHTML("CC 0042 1187", { href: "#" }), K.pillHTML("<b>€75.00 to pay</b> · 2 items", { href: "#", due: true })]),
    sideHTML: K.statsHTML([K.statHTML("Spa balance", "€85.00"), K.statHTML("2 gift cards", "€200.00"), K.statHTML("Sessions left", "13")]) }),
  K.sectionHTML("Type", '<div class="cw-card"><p class="cw-label">Label · quiet</p><p class="cw-label cw-label--accent">Label · accent</p><h2 class="cw-t2" style="margin-top:10px">Section title</h2><p class="cw-t3">Row title</p><p class="cw-sub">A sub line, fifteen pixels, muted.</p><p class="cw-fine">A fine line with a <a href="#">link</a>.</p>' + K.ruleHTML() + K.bigNumberHTML("€285.00", "in balance and gift cards") + K.bigNumberHTML("€73.90", "already in your account", { col: true }) + '<p style="margin-top:12px"><span class="cw-num cw-num--lg">€73.90</span> <span class="cw-num cw-num--md">€73.90</span> <span class="cw-num cw-num--sm">€73.90</span></p></div>', { count: 7, moreHTML: K.sectionMoreHTML("All bookings (4)", "#") }),
  K.sectionHTML("Buttons", '<div class="cw-card"><div class="cw-actions"><button class="cw-btn cw-btn--primary">Confirm I’m coming</button><button class="cw-btn cw-btn--secondary">Cancel</button><a class="cw-btn cw-btn--primary cw-btn--lg" href="#">Book now</a><a class="cw-btn cw-btn--lg" href="#">Copy message</a><button class="cw-btn cw-btn--primary cw-btn--sm">Pay €40.00</button><button class="cw-btn cw-btn--quiet">Reschedule</button><button class="cw-btn cw-btn--danger">Cancel booking</button>' + K.tlinkHTML("View booking", "#") + '<a class="cw-link" href="#">Terms</a><button class="cw-btn cw-btn--primary is-busy" aria-disabled="true">Paying…</button></div><div class="cw-actions" style="margin-top:16px"><button class="cw-btn cw-btn--primary cw-btn--wide">Wide</button></div></div>'),
  K.sectionHTML("Chips", '<div class="cw-card"><div class="cw-actions">' + ["accent", "ok", "due", "bad", "quiet", "next", "current"].map((t) => K.chipHTML(t === "accent" ? "Booked" : t === "ok" ? "Paid in full" : t === "due" ? "Payment due" : t === "bad" ? "Cancelled" : t === "quiet" ? "Completed" : t === "next" ? "Next" : "You are here", t)).join("") + "</div></div>"),
  K.sectionHTML("Needs you", K.needCardHTML([
    row({ leadHTML: K.iconTileHTML("pay", { due: true }), titleHTML: "€40.00 to pay", subHTML: "Lipocavitation · Wed 9 Dec, <span class=\\"cw-nw\\">14:30 – 15:15</span>", actionsHTML: '<button class="cw-btn">Pay €40.00</button>' }),
    row({ leadHTML: K.iconTileHTML("pay", { due: true }), titleHTML: "Missed-visit fee · €35.00", subHTML: "Hammam Ritual · Sun 1 Nov", actionsHTML: '<button class="cw-btn">Pay €35.00</button>' }),
  ])),
  K.sectionHTML("Ledger rows", K.rowsHTML([
    row({ leadHTML: K.dateTileHTML({ wk: "Sun", day: "6", mon: "Dec" }), label: "Carisma Aesthetics", titleHTML: '<a href="#">Free Skin Consultation</a>', subHTML: "15:30 – 16:00 · InterContinental Malta", actionsHTML: K.chipHTML("Booked", "ok") + '<button class="cw-btn cw-btn--quiet">Reschedule</button><button class="cw-btn cw-btn--quiet">Cancel</button>' }),
    row({ leadHTML: K.dateTileHTML({ wk: "Sat", day: "21", mon: "Nov" }, { past: true }), titleHTML: "Hydrafacial", subHTML: "Visit · 21 Nov 2026", actionsHTML: K.amountHTML("€95.00") + '<a class="cw-btn cw-btn--quiet" href="#">Receipt</a>', keep: true }),
    row({ leadHTML: K.avatarHTML("N"), titleHTML: "Nina N.", subHTML: "Carisma Spa", actionsHTML: K.chipHTML("Joined, not booked", "quiet") + '<a class="cw-btn" href="#">' + I("wa", 16) + 'Remind</a>' }),
    row({ leadHTML: K.iconTileHTML("spark"), titleHTML: "Birthday credit", subHTML: "27 Nov 2026", actionsHTML: K.chipHTML("Received", "ok") + K.amountHTML("+€20.00", "400 points", true) }),
    row({ leadHTML: K.iconTileHTML("friends"), titleHTML: "Give €20. Get up to €100.", subHTML: "Share your link with a friend.", actionsHTML: '<span class="cw-tlink">Refer a friend' + I("arrow", 15) + "</span>", href: "#" }),
  ])),
  K.sectionHTML("Cards, lines, note, progress", '<div class="cw-two"><div class="cw-card cw-card--tint"><p class="cw-label cw-label--accent">Tinted card · the bead path</p><div class="cw-track" style="margin-top:14px"><span class="cw-node"></span>' + K.pathHTML(64, "64% of the way to Level 4") + '<span class="cw-node cw-node--open"></span></div><div class="cw-track__legend"><span><b>€640 of €1,000 paid this year</b></span><span>Level 4 · Diamond</span></div><p style="margin-top:18px">' + K.beadsHTML(9, 12) + "</p>" + K.beadsHTML(30, 40) + K.miniBarHTML(57) + '<p style="margin-top:14px"><span class="cw-node"></span> <span class="cw-node cw-node--current"></span> <span class="cw-node cw-node--open"></span></p></div><div class="cw-card"><p class="cw-label cw-label--accent">Glass card · lines</p>' + K.lineHTML("wallet", '<span class="cw-t3">Spa balance</span>', K.amountHTML("€85.00")) + K.lineHTML("gift", '<span class="cw-t3">2 gift cards</span>', K.amountHTML("€200.00")) + K.lineHTML("spark", '<span class="cw-t3">2 packages</span>', K.amountHTML("13 sessions left")) + K.noteHTML("Soonest to use: €50.00 gift card, valid until 31 Mar 2027.") + "</div></div>"),
  K.sectionHTML("Keepsake, avatar, icon tiles", '<div class="cw-half"><div class="cw-keepsake cw-keepsake--card"><div style="display:flex;justify-content:space-between"><span class="cw-label cw-label--accent">Gift card</span><span class="cw-sub">From Sarah</span></div><div><span class="cw-num cw-num--lg">€50.00</span><p class="cw-sub">of €100.00 · valid until 31 Mar 2027</p></div>' + K.miniBarHTML(50) + '</div><div class="cw-card"><div class="cw-actions">' + K.avatarHTML("S") + K.iconTileHTML("doc") + K.iconTileHTML("pay", { due: true }) + K.iconTileHTML("gift", { round: true }) + K.dateTileHTML({ wk: "Fri", day: "4", mon: "Dec" }, { large: true }) + K.dateTileHTML(null) + '</div><div class="cw-actions" style="margin-top:14px">' + K.ICON_NAMES.map((n) => '<span title="' + n + '">' + I(n, 20) + "</span>").join("") + '</div><div class="cw-seg" role="tablist" style="margin-top:18px"><button role="tab" aria-selected="false">Spa</button><button role="tab" aria-selected="true">Aesthetics</button><button role="tab" aria-selected="false">Slimming</button></div></div></div>'),
  K.sectionHTML("Definition grid", '<div class="cw-card">' + K.dlHTML([{ label: "Where", valueHTML: "Hugo’s Hotel", moreHTML: '<p class="cw-sub">St George’s Bay</p>' }, { label: "With", valueHTML: "Maria Borg" }, { label: "Duration", valueHTML: "60 min" }, { label: "Payment", valueHTML: "€160.00", moreHTML: K.chipHTML("Paid in full", "ok") }], 4) + "</div>"),
  K.sectionHTML("States", '<div class="cw-half"><div class="cw-error" role="alert"><p class="cw-error__title">We couldn’t load your bookings just now.</p><p class="cw-error__text">Your bookings are safe — this is on our side.</p><div class="cw-actions"><button type="button" class="cw-btn cw-btn--secondary cw-btn--sm" data-cw-retry>Try again</button></div></div><section class="cw-empty"><span class="cw-empty__icon">' + I("cal", 26) + '</span><h2 class="cw-t2">Your next visit starts here.</h2><p class="cw-empty__text">This is where your visits, gift cards and membership will live.</p><a class="cw-btn cw-btn--primary" href="#">Book a spa day</a></section></div><div class="cw-rows" style="margin-top:18px"><span class="cw-skel cw-skel--card" style="height:104px"></span><span class="cw-skel cw-skel--line" style="width:40%"></span></div><div class="cw-status" style="position:static;transform:none;width:auto;margin-top:18px"><p class="cw-toast"><span class="cw-toast__text">Booking moved to Fri 4 Dec, 09:00.</span><button type="button" class="cw-toast__action">Update your calendar</button></p></div>'),
].join("");
const mount = document.getElementById("carisma-account-portal");
mount.innerHTML = K.portalShellHTML({ view: "home", title: "Parts", emailMasked: "m***@gmail.com", memberName: "Mert", body: sheet, siteBrand: "Carisma Spa", referRail: true, circleRail: true });
const due = mount.querySelector("[data-cw-rail-due]"); if (due) { due.textContent = K.railDueText(2); due.removeAttribute("hidden"); }
const rail = mount.querySelector('[data-cw-circle-slot="rail"]'); if (rail) { rail.innerHTML = K.railCircleHTML({ key: "ruby", label: "Level 3 · Ruby" }, (g, k) => "/b/" + document.body.dataset.labBrand + "/circle/jewel/v1/" + g + "-" + k + ".webp"); rail.removeAttribute("hidden"); }
mount.querySelectorAll("[data-cw-circle-rail]").forEach((a) => a.removeAttribute("hidden"));
K.markTabScroll(mount);
</script>`;

function gallery() {
  const rows = Object.keys(BRANDS).map((b) =>
    `<h2>${b}</h2><ul>` + VIEWS.map(([view, label, extra]) => `<li><a href="/p?${q({ brand: b, view, ...extra })}">${label}</a></li>`).join("") + "</ul>").join("");
  return `<!doctype html><meta charset="utf-8"><title>Member account lab</title><style>body{font:14px system-ui;margin:32px}ul{columns:3}</style><h1>Member account — design lab</h1>${rows}`;
}

async function page(params) {
  const brand = BRANDS[params.get("brand")] ? params.get("brand") : "slimming";
  const [s, status] = await Promise.all([shell(brand), circleStatus(brand)]);
  const view = params.get("view") || "home";
  const id = params.get("id");
  const world = params.get("world") === "new" ? "new" : "full";
  const fx = [...new Set([...(OPEN_FX[params.get("open") || ""] || []), ...String(params.get("fx") || "").split(",").filter(Boolean)])];
  const path = view === "booking" && id ? `/account/bookings/${id}` : view === "home" ? "/account" : `/account/${view}`;
  const links = s.css.map((h) => `<link rel="stylesheet" href="/b/${brand}${h.startsWith("/") ? h : new URL(h).pathname}">`).join("\n");
  const preloads = s.fonts.map((h) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/b/${brand}${h.startsWith("/") ? h : new URL(h).pathname}">`).join("\n");
  // account-elevation WP1: the sheet is always loaded. Its OLD --cw-account-* stand-in applies only with ?tokens=lab;
  // its NEW --cw-acct2-* blocks + page ground apply unless ?acct2=off (the kit's fallbacks alone, as on a site
  // that has not pasted its block yet).
  const labTokens = '<link rel="stylesheet" href="/lab/brand-tokens.css">';
  const labAttrs = (params.get("tokens") === "lab" ? ' data-lab-tokens="lab"' : "") + (params.get("acct2") === "off" ? ' data-lab-acct2="off"' : "");
  const referral = (status && status.earning && status.earning.referral) || null;
  const ladder = referral && Array.isArray(referral.ladder) ? referral.ladder.map((x) => ({ friend: x.friend, cents: x.cents })) : null;
  return `<!doctype html>
<html lang="en" class="${s.htmlClass}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>lab · ${brand} · ${view} · ${world}</title>
<script type="importmap">{"imports":{"three":"/vendor/three/build/three.module.js"}}</script>
${preloads}
${links}
${labTokens}
</head>
<body class="${s.bodyClass}" data-lab-brand="${brand}" data-lab-world="${world}"${labAttrs}>
${s.header}
${s.main}
${params.get("footer") === "0" ? "" : s.footer}
${params.get("parts") === "1" ? PARTS_SCRIPT : `<script type="module">
import { mountAccountPortal, hydrateAll } from "/dist/ui/index.js";
import { fixtureFetch } from "/lab/fixtures.js";
document.cookie = "cw-signed-in=1; path=/";
document.cookie = "cw-initials=MG; path=/";
const brand = ${JSON.stringify(brand)};
const view = ${JSON.stringify(view === "booking" ? "bookings" : view)};
const STATUS = ${JSON.stringify(status)};
const state = ${JSON.stringify(params.get("state") || "full")};
const fetchImpl = fixtureFetch(state, { world: ${JSON.stringify(world)}, status: STATUS, brand, fx: ${JSON.stringify(fx)} });
const jewel = () => import("/dist/jewel/index.js");
const poster = (gem, kind) => "/b/" + brand + "/circle/jewel/v1/" + gem + "-" + (kind === "full" ? "full" : kind === "icon" ? "icon" : "small") + ".webp";
const circleStatus = () => Promise.resolve(STATUS);
const circleFirstLevel = () => Promise.resolve(STATUS && STATUS.levels && STATUS.levels[0] ? STATUS.levels[0].label : null);
// Aesthetics hands the kit a jewelHost (lib/circle/jewel-host.ts): live jewels only where a gem slot is drawn.
const LIVE_SLOT = ["pearl", "rose", "ruby", "sapphire", "diamond"].map((g) => '[data-cw-jewel][data-gem="' + g + '"]').join(",");
const hostDisposers = new WeakMap();
const jewelHost = {
  hydrate(root) {
    if (!root || !root.querySelector || !root.querySelector(LIVE_SLOT)) return;
    jewel().then((m) => { try { hostDisposers.set(root, m.hydrateJewels(root)); } catch (e) { console.warn("[lab jewel]", e); } }, (e) => console.warn("[lab jewel import]", e));
  },
  release(root) { const d = root && hostDisposers.get(root); if (d) { hostDisposers.delete(root); try { d(); } catch {} } },
};
/* The options each live site passes (aws-next, kit pin a8f3d50): components/account/AccountPortal.tsx +
   lib/circle/kit-options.ts (Spa, Aesthetics); Slimming's Overview and Credit & rewards go through
   components/account/CircleRewardsPortal.tsx, its other pages through a plain AccountPortal (no Circle). */
const base = {
  view,
  path: ${JSON.stringify(path)},
  fetchImpl,
  navigate: (u) => console.log("[lab navigate]", u),
  confirmImpl: (q) => { console.log("[lab confirm]", q); return false; },
  storage: typeof sessionStorage !== "undefined" ? sessionStorage : null,
  referRail: true,
  siteBrand: ${JSON.stringify(SITE_BRAND[brand])},
  referLadder: ${JSON.stringify(ladder)},
  referFriendOffer: ${JSON.stringify(referral ? referral.friend ?? null : null)},
};
const SITE = {
  spa: { circle: true, siteBrand: "Carisma Spa", circleJewel: jewel, circlePoster: poster, bookHref: "/book", circleFirstLevel, circleSpaDayHref: "/spa-day", circleWallet: false, circleStatus },
  aesthetics: { circle: true, circleV2: () => true, siteBrand: "Carisma Aesthetics", circlePlaces: { menu: true, overview: true, rewards: true }, circleListing: "strict", jewelHost, circlePoster: poster, circleStatus, circleFirstLevel, bookHref: "/book", circleSpaDayHref: "https://www.carismaspa.com/spa-day", circleWallet: false },
  slimming: view === "home" || view === "rewards"
    ? { invoicePay: true, siteBrand: "Carisma Slimming", circleV2: () => true, circlePlaces: { menu: true, overview: true, rewards: true }, circleListing: "strict", circleWhatsappPref: false, circleWallet: false, circlePoster: poster, circleJewel: jewel, circleStatus, referLadder: null, referFriendOffer: null }
    : { invoicePay: true },
};
// account-elevation WP7: ?circle=off mounts without the Circle options (a site that has not switched it on).
const circleOff = ${JSON.stringify(params.get("circle") === "off")};
const opts = circleOff ? { ...base, ...(brand === "slimming" ? { invoicePay: true } : {}) } : { ...base, ...(SITE[brand] || {}) };
window.__labOpts = { brand, view, world: ${JSON.stringify(world)}, keys: Object.keys(opts) };
// AccountChrome: the header's account mark + panel, bound with the same options.
try { hydrateAll(document, { fetchImpl, navigate: base.navigate, storage: base.storage, ...(circleOff ? {} : SITE[brand] || {}) }); } catch (e) { console.warn("[lab hydrateAll]", e); }
mountAccountPortal(document, opts);
{
  const steps = ${JSON.stringify(OPEN_STEPS[params.get("open") || ""] || [])};
  const waitFor = (sel, ms = 20000) => new Promise((res) => {
    const t0 = Date.now();
    const look = () => { const el = document.querySelector(sel); if (el) return res(el); if (Date.now() - t0 > ms) return res(null); setTimeout(look, 120); };
    look();
  });
  (async () => {
    if (!steps.length) return;
    await new Promise((r) => setTimeout(r, 400));
    for (const step of steps) {
      if (step === "inject:pause") {
        const body = await waitFor(".carisma-portal .cw-body .cw-hero, .carisma-portal .cw-body > *");
        body?.closest(".cw-body")?.insertAdjacentHTML("beforeend", ${JSON.stringify(LAB_PAUSE_BUTTON)});
        continue;
      }
      const el = await waitFor(step);
      if (!el) { console.warn("[lab open] no", step); return; }
      el.click();
      await new Promise((r) => setTimeout(r, 350));
    }
    window.__labOpened = ${JSON.stringify(params.get("open") || "")};
  })();
}
</script>`}</body></html>`;
}

const TYPES = { ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".map": "application/json", ".json": "application/json" };

http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, `http://localhost:${PORT}`);
    if (u.pathname === "/") { res.writeHead(200, { "content-type": "text/html" }); return res.end(gallery()); }
    if (u.pathname === "/p") { res.writeHead(200, { "content-type": "text/html" }); return res.end(await page(u.searchParams)); }
    if (u.pathname === "/parts") {
      const q = new URLSearchParams(u.searchParams);
      q.set("parts", "1");
      q.set("view", "home");
      res.writeHead(200, { "content-type": "text/html" });
      return res.end(await page(q));
    }
    const bm = /^\/b\/([a-z-]+)(\/.*)$/.exec(u.pathname);
    if (bm && BRANDS[bm[1]]) return proxy(res, BRANDS[bm[1]] + bm[2] + u.search);
    if (u.pathname.startsWith("/_next/") || u.pathname.startsWith("/fonts/") || u.pathname.startsWith("/assets/") || u.pathname.startsWith("/images/")) {
      const b = brandFromReferer(req) || "slimming";
      return proxy(res, BRANDS[b] + u.pathname + u.search);
    }
    if (u.pathname.startsWith("/vendor/three/")) {
      const rel = normalize(u.pathname.slice("/vendor/three/".length));
      if (rel.startsWith("..")) { res.writeHead(404); return res.end("not found"); }
      const body = await readFile(join(THREE_DIR, rel));
      res.writeHead(200, { "content-type": TYPES[extname(rel)] || "application/octet-stream", "cache-control": "max-age=3600" });
      return res.end(body);
    }
    if (u.pathname === "/test/fixtures/circle-staging-2026-11-19.json") {
      const body = await readFile(join(ROOT, u.pathname));
      res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      return res.end(body);
    }
    if (u.pathname.startsWith("/dist/") || u.pathname.startsWith("/lab/")) {
      const file = join(ROOT, u.pathname);
      const body = await readFile(file);
      res.writeHead(200, { "content-type": TYPES[extname(file)] || "application/octet-stream", "cache-control": "no-store" });
      return res.end(body);
    }
    // Anything else (logos, header images, icons) belongs to the brand whose
    // page asked for it.
    const b = brandFromReferer(req);
    if (b) return proxy(res, BRANDS[b] + u.pathname + u.search);
    res.writeHead(404); res.end("not found");
  } catch (e) {
    res.writeHead(500); res.end(String(e && e.stack || e));
  }
}).listen(PORT, () => console.log(`member-account lab on http://localhost:${PORT}`));
