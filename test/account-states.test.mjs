/**
 * Account-elevation safety net (WP0, 1 Dec 2026): the states the kit renders beyond full / new (reads failing,
 * loading, Circle off / left / under age, credit under €5, points on hold, membership paused / none, refer with no
 * friends / blocked, a cancelled booking, and the sheets a tap opens). Each must still mount without throwing, go
 * where it went (a page that sends the member away still does), and keep every link, button and hook recorded in
 * test/fixtures/account-golden.json (`states`), so the rebuild cannot silently drop a state.
 *
 * Not produced (no way through the real mount today), see build/wp0-log.md: the membership pause / resume sheet
 * (records.ts buildMembershipModel hard-codes canPause / canResume false), the reschedule "slot taken" race, a
 * medical booking, payment-return notes, toasts, the Slimming strict-listing hold-back with an ineligible visit.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as H from "./fixtures/account-render.mjs";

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
