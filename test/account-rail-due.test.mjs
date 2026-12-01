import { test } from "node:test";
import assert from "node:assert/strict";
import {
  RAIL_DUE_CACHE_KEY,
  RAIL_DUE_TTL_MS,
  railDueCount,
  railDueText,
  readRailDue,
  fillRailDue,
  portalShellHTML,
  sectionsFor,
} from "../dist/ui/index.js";
import { STATEMENT, STATEMENT_NEW } from "../lab/fixtures.js";

/** account-elevation D5 (WP1): the rail's "{n} to pay" on Payments: one cached read, never retried, silent on failure. */

const store = () => {
  const m = new Map();
  return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
};
const fetchOf = (answer) => {
  const calls = [];
  const f = (url, init) => {
    calls.push({ url, init });
    if (answer instanceof Error) return Promise.reject(answer);
    return Promise.resolve({ ok: answer.ok !== false, status: answer.status ?? 200, json: () => Promise.resolve(answer.body) });
  };
  return { f, calls };
};

test("the count is the Payments page's own: lines with something to pay", () => {
  assert.equal(railDueCount(STATEMENT), 2);
  assert.equal(railDueCount({ success: true, data: STATEMENT_NEW }), 1);
  assert.equal(railDueCount({ totalDue: 0, due: [], history: [] }), 0);
  assert.equal(railDueCount({ totalDue: 0, due: [{ amountDue: 0 }] }), 0);
  assert.equal(railDueCount(null), 0);
  assert.equal(railDueText(2), "2 to pay");
});

test("one read, then the tab's cache for 60 s, for THIS member only", async () => {
  const s = store();
  const { f, calls } = fetchOf({ body: STATEMENT });
  let t = 1_000_000;
  const now = () => t;
  assert.equal(await readRailDue({ fetchImpl: f, storage: s, who: "m***@x.com", now }), 2);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "/api/auth/proxy/client/account/statement");
  assert.equal(calls[0].init.credentials, "same-origin");
  assert.deepEqual(JSON.parse(s.m.get(RAIL_DUE_CACHE_KEY)), { n: 2, at: t, who: "m***@x.com" });
  t += RAIL_DUE_TTL_MS - 1;
  assert.equal(await readRailDue({ fetchImpl: f, storage: s, who: "m***@x.com", now }), 2);
  assert.equal(calls.length, 1, "served from the cache");
  // Another member on the same tab never sees the first one's count.
  assert.equal(await readRailDue({ fetchImpl: f, storage: s, who: "j***@y.com", now }), 2);
  assert.equal(calls.length, 2);
  t += RAIL_DUE_TTL_MS;
  await readRailDue({ fetchImpl: f, storage: s, who: "j***@y.com", now });
  assert.equal(calls.length, 3, "stale after 60 s: read again");
});

test("a failed read answers null, writes nothing and is not retried", async () => {
  for (const answer of [{ ok: false, status: 503, body: null }, new Error("offline")]) {
    const s = store();
    const { f, calls } = fetchOf(answer);
    assert.equal(await readRailDue({ fetchImpl: f, storage: s, who: "m" }), null);
    assert.equal(calls.length, 1);
    assert.equal(s.m.size, 0);
  }
  // No storage at all (private mode): still one read, still a number.
  const { f } = fetchOf({ body: STATEMENT });
  assert.equal(await readRailDue({ fetchImpl: f, storage: null, who: "m" }), 2);
});

test("the shell draws the badge slot hidden and empty; fill writes words only for n > 0", () => {
  const html = portalShellHTML({ view: "home", title: "T", emailMasked: "m", body: "", siteBrand: "Carisma Spa" });
  assert.match(html, /href="\/account\/payments"><svg[^>]*>[\s\S]*?<\/svg><span class="cw-nav__text">Payments<\/span><span class="cw-nav__badge" data-cw-rail-due hidden><\/span><\/a><\/li>/);
  const el = { innerHTML: "", attrs: { hidden: "" }, removeAttribute(k) { delete this.attrs[k]; } };
  const mount = { querySelector: (sel) => (sel === "[data-cw-rail-due]" ? el : null) };
  fillRailDue(mount, 0);
  fillRailDue(mount, null);
  assert.equal(el.innerHTML, "");
  assert.ok("hidden" in el.attrs);
  fillRailDue(mount, 3);
  assert.equal(el.innerHTML, "3 to pay");
  assert.ok(!("hidden" in el.attrs));
});

test("the rail: four groups in order, Rewards holds Credit & rewards and Refer a friend", () => {
  const ids = sectionsFor("home", "Carisma Spa", true, true).map((s) => `${s.group}:${s.id}`);
  assert.deepEqual(ids, [
    "Visits:home", "Visits:bookings", "Money:wallet", "Money:payments", "Money:membership",
    "Rewards:rewards", "Rewards:refer", "You:documents", "You:details",
  ]);
  const html = portalShellHTML({ view: "wallet", title: "T", emailMasked: "m", body: "", siteBrand: "Carisma Spa", referRail: true, circleRail: true });
  assert.deepEqual([...html.matchAll(/cw-nav__label" aria-hidden="true">([^<]+)</g)].map((m) => m[1]), ["Visits", "Money", "Rewards", "You"]);
  assert.equal((html.match(/<li class="cw-nav__item"><a class="cw-nav__link" href=/g) || []).length, 9);
  assert.match(html, /<div class="cw-member__circle" data-cw-circle-slot="rail" hidden><\/div>/);
});
