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
 *         /p?...&open=reschedule    opens the reschedule picker after mount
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
  const r = await fetch(url);
  const body = Buffer.from(await r.arrayBuffer());
  res.writeHead(r.status, { "content-type": r.headers.get("content-type") || "application/octet-stream", "cache-control": "max-age=3600" });
  res.end(body);
}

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
const SITE_BRAND = { spa: "Carisma Spa", aesthetics: "Carisma Aesthetics", slimming: "Carisma Slimming", "hair-clinic": "Carisma Hair Clinic", pulse: "Pulse" };

function q(o) { return new URLSearchParams(Object.entries(o).filter(([, v]) => v != null)).toString(); }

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
  const path = view === "booking" && id ? `/account/bookings/${id}` : view === "home" ? "/account" : `/account/${view}`;
  const links = s.css.map((h) => `<link rel="stylesheet" href="/b/${brand}${h.startsWith("/") ? h : new URL(h).pathname}">`).join("\n");
  const preloads = s.fonts.map((h) => `<link rel="preload" as="font" type="font/woff2" crossorigin href="/b/${brand}${h.startsWith("/") ? h : new URL(h).pathname}">`).join("\n");
  const labTokens = params.get("tokens") === "lab" ? '<link rel="stylesheet" href="/lab/brand-tokens.css">' : "";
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
<body class="${s.bodyClass}" data-lab-brand="${brand}" data-lab-world="${world}">
${s.header}
${s.main}
${params.get("footer") === "0" ? "" : s.footer}
<script type="module">
import { mountAccountPortal, hydrateAll } from "/dist/ui/index.js";
import { fixtureFetch } from "/lab/fixtures.js";
document.cookie = "cw-signed-in=1; path=/";
document.cookie = "cw-initials=MG; path=/";
const brand = ${JSON.stringify(brand)};
const view = ${JSON.stringify(view === "booking" ? "bookings" : view)};
const STATUS = ${JSON.stringify(status)};
const state = ${JSON.stringify(params.get("state") || "full")};
const fetchImpl = fixtureFetch(state, { world: ${JSON.stringify(world)}, status: STATUS, brand });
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
const opts = { ...base, ...(SITE[brand] || {}) };
window.__labOpts = { brand, view, world: ${JSON.stringify(world)}, keys: Object.keys(opts) };
// AccountChrome: the header's account mark + panel, bound with the same options.
try { hydrateAll(document, { fetchImpl, navigate: base.navigate, storage: base.storage, ...(SITE[brand] || {}) }); } catch (e) { console.warn("[lab hydrateAll]", e); }
mountAccountPortal(document, opts);
if (${JSON.stringify(params.get("open") || "")} === "reschedule") {
  setTimeout(() => document.querySelector('[data-cw-action="reschedule"]')?.click(), 400);
}
</script></body></html>`;
}

const TYPES = { ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".map": "application/json", ".json": "application/json" };

http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, `http://localhost:${PORT}`);
    if (u.pathname === "/") { res.writeHead(200, { "content-type": "text/html" }); return res.end(gallery()); }
    if (u.pathname === "/p") { res.writeHead(200, { "content-type": "text/html" }); return res.end(await page(u.searchParams)); }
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
