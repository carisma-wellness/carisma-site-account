/**
 * Account-elevation WP6 (1 Dec 2026): the sheet states the WP0 safety net could not reach through the real mount,
 * now produced with the lab's own fixtures (lab/fixtures.js `fx`, lab/circle-fixtures.js) and real clicks on the
 * kit's hooks: a reschedule with a time chosen, the "someone just took it" race, the move done (toast + its
 * action), the cancel sheet's fee preview and its Circle points line (back / lost), a package session with a time
 * chosen, the leave-Circle sheet with its preview, leaving (toast), the membership pause sheet (opened through a
 * TEST-ONLY hooked button: the page never offers Pause today, canPause is false) and a failed pause (the bad toast).
 *
 * Golden: test/fixtures/account-golden-dialogs.json (written by scripts/make-account-golden-dialogs.mjs, never by
 * hand), kept apart from account-golden.json because make-account-golden.mjs cannot add cells without rewriting
 * the rest. Besides links, buttons and hooks it records the WORDS of the open sheet and of the toast region, so a
 * restyle that drops or changes a word is named. Not a test file.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as H from "./account-render.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const circleFx = await import(pathToFileURL(join(ROOT, "lab", "circle-fixtures.js")).href);
// lab/fixtures.js is already loaded by account-render.mjs (same URL, same module instance); STAFF is a plain constant.
const lab = await import(pathToFileURL(join(ROOT, "lab", "fixtures.js")).href);
const STAGING = JSON.parse(readFileSync(join(HERE, "circle-staging-2026-11-19.json"), "utf8"));

export const DIALOG_GOLDEN_FILE = join(HERE, "account-golden-dialogs.json");

const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const okJson = (data) => json(200, { success: true, data });
const methodOf = (init) => String((init && init.method) || "GET").toUpperCase();

/* ── Steps inside a mounted page ────────────────────────────────────────── */

const tick = () => new Promise((r) => setTimeout(r, 5));
async function waitFor(h, sel, tries = 400) {
  for (let i = 0; i < tries; i++) {
    const el = h.mount.querySelector(sel);
    if (el) return el;
    await tick();
  }
  throw new Error(`no ${sel} on the page`);
}
/** Click each selector in turn, waiting for it to appear (the sheets fill after their reads); "wait:<sel>" only waits. */
const clicks = (...sels) => async (h) => {
  for (const sel of sels) {
    if (sel.startsWith("wait:")) {
      await waitFor(h, sel.slice(5));
      continue;
    }
    if (sel === "close:dialog") {
      // The mini DOM has no native <dialog>.close(): do what the browser does when the sheet's own code closes it.
      const d = await waitFor(h, "dialog.cw-dialog");
      delete d.attrs.open;
      d.dispatch?.("close", { target: d });
      for (let i = 0; i < 6; i++) await tick();
      continue;
    }
    if (sel === "inject:pause") {
      const body = await waitFor(h, ".cw-body");
      body.insertAdjacentHTML("beforeend", TEST_PAUSE_BUTTON);
      continue;
    }
    h.click(await waitFor(h, sel));
    for (let i = 0; i < 6; i++) await tick();
  }
};
/** The test-only Pause control: exactly the hooks bindMembershipActions reads (lab/server.mjs draws the same one). */
const TEST_PAUSE_BUTTON =
  '<div class="cw-actions" data-lab-only="pause"><button type="button" class="cw-btn cw-btn--secondary" data-cw-action="membership-pause" data-cw-membership="m1">Pause membership</button></div>';

/* ── Read overrides (the same answers lab/fixtures.js gives under its fx switches) ── */

/** The therapists (lab fx "staff"): the lab's bookings carry no staffId, so the picker asks who first. */
const staffList = (p) => (p === "/client/booking/staff" ? okJson(lab.STAFF) : undefined);
const withStaff = (more) => (brand) => {
  const extra = more ? more(brand) : null;
  return (p, init) => staffList(p) ?? (extra ? extra(p, init) : undefined);
};
const pointsOn = (verdict) => () => (p) => (p === "/client/loyalty/points-bookings" ? okJson(circleFx.pointsBookingsFor("u1", verdict)) : undefined);
const leaveFlow = (brand) => {
  let left = false;
  const me = circleFx.loyaltyMe("full", H.STATUS[brand] ?? null, STAGING);
  return (p, init) => {
    if (p === "/client/loyalty/leave") {
      if (methodOf(init) === "POST") left = true;
      return okJson(left ? circleFx.loyaltyLeft() : circleFx.loyaltyLeavePreview(me));
    }
    if (left && (p === "/client/loyalty/me" || p === "/client/loyalty/summary")) return okJson(circleFx.loyaltyLeft());
    return undefined;
  };
};
/** The move goes through without touching the lab's shared fixtures (the lab itself moves the booking). */
const moveOk = () => (p, init) =>
  /\/reschedule$/.test(p) && methodOf(init) === "PATCH" ? okJson({ id: "u1", startTime: JSON.parse(init.body || "{}").startTime }) : undefined;
const writesFail = () => (p, init) => (methodOf(init) !== "GET" ? json(503, { message: "Service unavailable" }) : undefined);

/** The states. `lab` = the lab's own state switch; `override(brand)` answers reads first; `act` = the clicks. */
export const DIALOG_STATES = [
  { state: "dialog-reschedule-staff", views: ["booking:u1"], override: withStaff(), act: clicks('[data-cw-action="reschedule"]', "wait:[data-cw-rs-staff]"), why: "who would you like to see?" },
  { state: "dialog-reschedule-times", views: ["booking:u1"], override: withStaff(), act: clicks('[data-cw-action="reschedule"]', "[data-cw-rs-staff]", "wait:[data-cw-rs-time]"), why: "the free times (time pills, the current time)" },
  { state: "dialog-reschedule-review", views: ["booking:u1"], override: withStaff(), act: clicks('[data-cw-action="reschedule"]', "[data-cw-rs-staff]", "[data-cw-rs-time]", "wait:[data-cw-rs-commit]"), why: "a time chosen: the review bar and Move my booking" },
  { state: "dialog-reschedule-taken", views: ["booking:u1"], lab: "taken", override: withStaff(), act: clicks('[data-cw-action="reschedule"]', "[data-cw-rs-staff]", "[data-cw-rs-time]", "[data-cw-rs-commit]", "wait:.cw-rs-alert"), why: "the time was taken between reading and moving (409)" },
  { state: "dialog-reschedule-moved", views: ["booking:u1"], override: withStaff(moveOk), act: clicks('[data-cw-action="reschedule"]', "[data-cw-rs-staff]", "[data-cw-rs-time]", "[data-cw-rs-commit]", "wait:.cw-toast"), why: "moved: the toast with Update your calendar" },
  { state: "dialog-cancel-fee", views: ["booking:u3"], act: clicks('[data-cw-action="cancel"]', "wait:.cw-cx-summary__amount"), why: "the cancel sheet's fee preview" },
  { state: "dialog-cancel-points-back", views: ["booking:u1"], override: pointsOn("RETURN"), act: clicks('[data-cw-action="cancel"]', "wait:.cw-cx-line"), why: "points paid this booking and come back" },
  { state: "dialog-cancel-points-lost", views: ["booking:u1"], override: pointsOn("LOSE"), act: clicks('[data-cw-action="cancel"]', "wait:.cw-cx-line"), why: "points paid this booking and are lost" },
  { state: "dialog-package-book-review", views: ["wallet"], act: clicks('[data-cw-action="package-book"]', "[data-cw-rs-time]", "wait:[data-cw-pk-commit]"), why: "a package session with a time chosen" },
  { state: "dialog-leave-ready", views: ["rewards"], override: leaveFlow, act: clicks("[data-cw-circle-leave]", "wait:[data-cw-circle-leave-commit]"), why: "the leave sheet with what she gives up" },
  { state: "dialog-leave-done", views: ["rewards"], override: leaveFlow, act: clicks("[data-cw-circle-leave]", "[data-cw-circle-leave-commit]", "wait:.cw-toast"), why: "left: the page as it now is, and the toast" },
  { state: "dialog-pause", views: ["membership"], act: clicks("inject:pause", '[data-cw-action="membership-pause"]', "wait:[data-cw-pause-confirm]"), why: "the pause sheet (test-only button)" },
  { state: "dialog-pause-failed", views: ["membership"], override: writesFail, act: clicks("inject:pause", '[data-cw-action="membership-pause"]', "[data-cw-pause-confirm]", "close:dialog", "wait:.cw-toast--bad"), why: "pausing failed: the bad toast" },
];

export function dialogCells() {
  const out = [];
  for (const s of DIALOG_STATES) for (const brand of Object.keys(H.BRANDS)) for (const view of s.views) out.push({ brand, view, world: "full", state: s.state });
  return out;
}

/* ── Words ──────────────────────────────────────────────────────────────── */

const norm = (s) => H.decode(s).replace(/\s+/g, " ").trim();
const textOf = (el) => norm(el.innerHTML.replace(/<[^>]*>/g, " "));
/** The visible words of the open sheet and of the toast region (aria-labels of icon-only controls included). */
export function sheetWords(mount) {
  const parts = [];
  const dlg = mount.querySelector("dialog.cw-dialog");
  if (dlg) {
    parts.push(textOf(dlg));
    for (const el of dlg.descendants()) if (el.attrs["aria-label"] != null) parts.push(norm(el.attrs["aria-label"]));
  }
  const status = mount.querySelector(".cw-status");
  if (status) parts.push(textOf(status));
  return parts.filter(Boolean).join(" ").split(/\s+/).filter(Boolean).sort();
}

export async function renderDialogCell(cell) {
  const s = DIALOG_STATES.find((x) => x.state === cell.state);
  const r = await H.render({
    brand: cell.brand,
    view: cell.view,
    world: cell.world,
    state: s.lab ?? "full",
    override: s.override ? s.override(cell.brand) : null,
    act: s.act,
  });
  return r;
}

export function dialogSnapshot(r) {
  return { ...H.snapshot(r), words: sheetWords(r.mount), navs: r.navs };
}
