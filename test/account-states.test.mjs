/**
 * Account-elevation safety net (WP0, 1 Dec 2026): the states the kit renders beyond full / new (reads failing,
 * loading, Circle off / left / under age, credit under €5, points on hold, membership paused / none, refer with no
 * friends / blocked, a cancelled booking, and the sheets a tap opens). Each must still mount without throwing, go
 * where it went (a page that sends the member away still does), and keep every link, button and hook recorded in
 * test/fixtures/account-golden.json (`states`), so the rebuild cannot silently drop a state.
 *
 * Not produced (no way through the real mount today), see build/wp0-log.md: a medical booking, payment-return
 * notes, the Slimming strict-listing hold-back with an ineligible visit.
 *
 * WP6 (1 Dec 2026) added the sheet states below (test/fixtures/account-dialog-states.mjs, golden
 * account-golden-dialogs.json, recorded BEFORE the WP6 restyle): the reschedule therapist step, times, review, the
 * "slot taken" race and the move done (toast), the cancel fee preview and its Circle points line (back / lost), a
 * package session with a time chosen, the leave sheet with its preview and leaving (toast), the membership pause
 * sheet (through a TEST-ONLY hooked button: the page never offers Pause, canPause is false) and its failure toast.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as H from "./fixtures/account-render.mjs";
import * as D from "./fixtures/account-dialog-states.mjs";

const golden = H.readJson(H.GOLDEN_FILE);
const { changes } = H.readJson(H.CHANGES_FILE);

test("the golden holds every state × view × brand the safety net renders", () => {
  assert.deepEqual(Object.keys(golden.states).sort(), H.stateCells().map(H.cellKey).sort());
  const names = new Set(H.STATES.map((s) => s.state));
  for (const s of ["error", "slow", "empty", "circle-off", "circle-left", "circle-minor", "balance-under-5", "membership-paused", "membership-none", "refer-no-friends"]) {
    assert.ok(names.has(s), `state ${s} is covered`);
  }
});

test("every state mounts without throwing, lands where it did, and keeps its links, buttons and hooks", async () => {
  const fails = [];
  const snaps = new Map();
  const lookup = async (cell) => {
    const k = H.cellKey(cell);
    if (!golden.states[k]) return null;
    if (!snaps.has(k)) snaps.set(k, H.renderCell(cell).then(H.snapshot));
    return snaps.get(k);
  };
  for (const cell of H.stateCells()) {
    const where = `view=${cell.view} · world=${cell.world} · state=${cell.state} · brand=${H.BRANDS[cell.brand]}`;
    const r = await H.renderCell(cell);
    if (r.threw) {
      fails.push(`THREW · ${where} · ${r.threw}`);
      continue;
    }
    for (const e of r.errors) fails.push(`ERROR · ${where} · ${e.split("\n")[0]}`);
    const g = golden.states[H.cellKey(cell)];
    if (JSON.stringify(r.navs) !== JSON.stringify(g.navs)) fails.push(`NAVIGATES · ${where} · was ${JSON.stringify(g.navs)} now ${JSON.stringify(r.navs)}`);
    const now = H.snapshot(r);
    snaps.set(H.cellKey(cell), Promise.resolve(now));
    fails.push(...(await H.compareCell(cell, g, now, changes, lookup)).fails);
  }
  assert.equal(fails.length, 0, `${fails.length} problem(s) across the states:\n${fails.join("\n")}`);
});

test("the sheets a tap opens are really open in the golden (the drill reached them)", () => {
  for (const brand of Object.keys(H.BRANDS)) {
    for (const [state, view, hook] of [
      ["dialog-reschedule", "booking:u1", "[data-cw-rs-day]"],
      ["dialog-cancel", "booking:u1", "[data-cw-cx-commit]"],
      ["dialog-package-book", "wallet", "[data-cw-rs-time]"],
      ["dialog-leave", "rewards", "dialog .cw-btn--primary"],
    ]) {
      const g = golden.states[H.cellKey({ brand, view, world: "full", state })];
      assert.ok(g.hooks.includes("dialog.cw-dialog") && g.hooks.includes(hook), `${brand} ${state}: ${hook}`);
    }
  }
});

test("NEGATIVE CONTROL: a state that loses its only control is named", async () => {
  const cell = { brand: "spa", view: "home", world: "full", state: "error" };
  const g = golden.states[H.cellKey(cell)];
  const retry = g.items.find((i) => i.wiring && "data-cw-retry" in i.wiring);
  assert.ok(retry, "precondition: the failed-read block offers Try again");
  const now = { items: g.items.filter((i) => i !== retry), hooks: g.hooks.filter((h) => h !== "[data-cw-retry]") };
  const { fails } = await H.compareCell(cell, g, now, changes, () => null);
  assert.ok(fails.some((l) => l.includes("state=error") && l.includes(`label="${retry.label}"`) && l.includes("data-cw-retry")), fails.join("\n"));
  assert.ok(fails.some((l) => l.includes("hook=[data-cw-retry]")), fails.join("\n"));
});

/* ── WP6: the sheets (account-golden-dialogs.json) ──────────────────────── */

const dialogGolden = H.readJson(D.DIALOG_GOLDEN_FILE);
const dialogSnaps = new Map();
const dialogSnap = (cell) => {
  const k = H.cellKey(cell);
  if (!dialogSnaps.has(k)) dialogSnaps.set(k, D.renderDialogCell(cell).then((r) => ({ r, snap: D.dialogSnapshot(r) })));
  return dialogSnaps.get(k);
};

test("WP6: the dialog golden holds every sheet state × brand", () => {
  assert.deepEqual(Object.keys(dialogGolden.states).sort(), D.dialogCells().map(H.cellKey).sort());
});

test("WP6: every sheet opens, sends nobody anywhere new, and keeps its links, buttons, hooks and every word", async () => {
  const fails = [];
  for (const cell of D.dialogCells()) {
    const where = `view=${cell.view} · state=${cell.state} · brand=${H.BRANDS[cell.brand]}`;
    const { r, snap } = await dialogSnap(cell);
    if (r.threw) {
      fails.push(`THREW · ${where} · ${r.threw}`);
      continue;
    }
    for (const e of r.errors) fails.push(`ERROR · ${where} · ${e.split("\n")[0]}`);
    const g = dialogGolden.states[H.cellKey(cell)];
    if (JSON.stringify(snap.navs) !== JSON.stringify(g.navs)) fails.push(`NAVIGATES · ${where} · was ${JSON.stringify(g.navs)} now ${JSON.stringify(snap.navs)}`);
    // The page BEHIND a sheet follows the same one reviewed list as every other cell (WP7, 1 Dec 2026): the dialog
    // golden was recorded before the Circle page merged, so its wallet / rewards backgrounds still held the two
    // controls WP4 reviewed (the wallet credit link relabelled "Credit & rewards", the rewards page's "See all five
    // levels" self-link removed). The sheet's own controls, hooks and words are still compared in full.
    fails.push(...(await H.compareCell(cell, g, snap, changes, () => null)).fails);
    if (JSON.stringify(snap.words) !== JSON.stringify(g.words)) {
      const lost = g.words.filter((w, i, a) => a.slice(0, i).filter((x) => x === w).length >= snap.words.filter((x) => x === w).length);
      const added = snap.words.filter((w, i, a) => a.slice(0, i).filter((x) => x === w).length >= g.words.filter((x) => x === w).length);
      fails.push(`WORDS · ${where} · lost ${JSON.stringify(lost)} · added ${JSON.stringify(added)}`);
    }
  }
  assert.equal(fails.length, 0, `${fails.length} problem(s) across the sheets:\n${fails.join("\n")}`);
});

test("WP6: each sheet state really reached its step in the golden (the clicks drove the real code)", () => {
  const circleOnBooking = (brand) => brand !== "slimming";
  for (const brand of Object.keys(H.BRANDS)) {
    const g = (state, view) => dialogGolden.states[H.cellKey({ brand, view, world: "full", state })];
    const has = (state, view, hook) => assert.ok(g(state, view).hooks.includes(hook), `${brand} ${state}: ${hook}`);
    const says = (state, view, text) => {
      const words = g(state, view).words;
      for (const w of text.split(" ")) assert.ok(words.includes(w), `${brand} ${state}: "${w}" of "${text}"`);
    };
    has("dialog-reschedule-staff", "booking:u1", "[data-cw-rs-staff]");
    has("dialog-reschedule-times", "booking:u1", "[data-cw-rs-time]");
    has("dialog-reschedule-review", "booking:u1", "[data-cw-rs-commit]");
    has("dialog-reschedule-taken", "booking:u1", ".cw-rs-alert");
    says("dialog-reschedule-taken", "booking:u1", "Someone just took");
    has("dialog-reschedule-moved", "booking:u1", "[data-cw-toast-action]");
    says("dialog-reschedule-moved", "booking:u1", "Moved to We've sent you a new confirmation. Update your calendar");
    has("dialog-cancel-fee", "booking:u3", "[data-cw-cx-commit]");
    says("dialog-cancel-fee", "booking:u3", "€60.00");
    if (circleOnBooking(brand)) {
      says("dialog-cancel-points-back", "booking:u1", "Cancel now and your 1,200 points come back.");
      says("dialog-cancel-points-lost", "booking:u1", "Points lost if you cancel now Cancelling now loses the 1,200 points on this booking.");
    }
    has("dialog-package-book-review", "wallet", "[data-cw-pk-commit]");
    has("dialog-leave-ready", "rewards", "[data-cw-circle-leave-commit]");
    has("dialog-leave-ready", "rewards", "[data-cw-circle-forfeit]");
    says("dialog-leave-done", "rewards", "You have left Carisma Circle.");
    has("dialog-pause", "membership", "[data-cw-pause-confirm]");
    has("dialog-pause", "membership", "[data-cw-pause-keep]");
    has("dialog-pause-failed", "membership", ".cw-status");
    assert.ok(!g("dialog-pause-failed", "membership").hooks.includes("dialog.cw-dialog"), `${brand}: the pause sheet closed before the failure toast`);
  }
});

test("WP6 NEGATIVE CONTROL: a sheet that loses a word or its commit button is named", async () => {
  const cell = { brand: "spa", view: "booking:u1", world: "full", state: "dialog-reschedule-review" };
  const g = dialogGolden.states[H.cellKey(cell)];
  const commit = g.items.find((i) => i.wiring && "data-cw-rs-commit" in i.wiring);
  assert.ok(commit, "precondition: the review bar offers Move my booking");
  const now = { items: g.items.filter((i) => i !== commit), hooks: g.hooks.filter((h) => h !== "[data-cw-rs-commit]") };
  const { fails } = await H.compareCell(cell, g, now, [], () => null);
  assert.ok(fails.some((l) => l.includes("data-cw-rs-commit") && l.includes(`label="${commit.label}"`)), fails.join("\n"));
  const words = g.words.filter((w) => w !== "Keep");
  assert.notEqual(JSON.stringify(words), JSON.stringify(g.words), "precondition: the sheet says Keep current time");
});
