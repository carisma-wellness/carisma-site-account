/**
 * Account-elevation safety net (WP0, 1 Dec 2026). The rebuild rewrites the markup of every account page; this proves
 * no link, button or behaviour hook was lost. Every view × world × brand is rendered through the kit's real mount
 * (dist/ui mountAccountPortal) with the design lab's fixtures and the mount options each live site passes, then
 * compared with test/fixtures/account-golden.json (today's look, scripts/make-account-golden.mjs).
 *
 * Classes and structure may change freely: a control is matched by kind, target (href, or its data-cw-* wiring) and
 * the words of its label; extra controls are allowed. An intended removal, move or relabel goes through ONE reviewed
 * file, test/fixtures/account-expected-changes.json. Failures name view, world, brand, label and target, one per line.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import * as H from "./fixtures/account-render.mjs";

const golden = H.readJson(H.GOLDEN_FILE);
const { changes } = H.readJson(H.CHANGES_FILE);

const cache = new Map();
async function snap(cell) {
  const k = H.cellKey(cell);
  if (!cache.has(k)) {
    cache.set(
      k,
      H.renderCell(cell).then((r) => ({ ...H.snapshot(r), threw: r.threw, errors: r.errors })),
    );
  }
  return cache.get(k);
}
const lookup = (cell) => (H.cells().some((c) => H.cellKey(c) === H.cellKey(cell)) ? snap(cell) : null);

test("the golden covers the whole matrix: 9 views + every lab booking × 2 worlds × 3 brands, nothing silently dropped", () => {
  const want = H.cells().map(H.cellKey).sort();
  assert.deepEqual(Object.keys(golden.cells).sort(), want);
  for (const [k, c] of Object.entries(golden.cells)) assert.ok(c.items.length > 0 && c.hooks.length > 0, `${k} is empty in the golden`);
});

test("every link, button and hook of today is still on its page (or is a reviewed expected change)", async () => {
  const fails = [];
  const used = new Set();
  for (const cell of H.cells()) {
    const now = await snap(cell);
    if (now.threw) {
      fails.push(`THREW · view=${cell.view} · world=${cell.world} · brand=${H.BRANDS[cell.brand]} · ${now.threw}`);
      continue;
    }
    const r = await H.compareCell(cell, golden.cells[H.cellKey(cell)], now, changes, lookup);
    fails.push(...r.fails);
    for (const x of r.used) used.add(x);
  }
  assert.equal(fails.length, 0, `${fails.length} control(s) or hook(s) lost:\n${fails.join("\n")}`);
});

test("the nine rail routes and both sign-out controls are on every page", async () => {
  const fails = [];
  for (const cell of H.cells()) {
    const now = await snap(cell);
    const where = `view=${cell.view} · world=${cell.world} · brand=${H.BRANDS[cell.brand]}`;
    // Slimming mounts the Circle only on Overview and Credit & rewards (CircleRewardsPortal); its other pages are a
    // plain portal, so Credit & rewards is not in that rail today (golden-checked, never silently added or lost).
    const routes = H.circleMounted(cell.brand, cell.view) ? H.RAIL_ROUTES : H.RAIL_ROUTES.filter((r) => r !== "/account/rewards");
    for (const href of routes) {
      if (!now.items.some((i) => i.kind === "link" && i.target === href && !i.hidden)) fails.push(`MISSING rail route · ${where} · target=${href}`);
    }
    for (const hook of ["data-carisma-signout", "data-carisma-signout-all"]) {
      if (!now.items.some((i) => i.kind === "button" && i.wiring && hook in i.wiring && !i.hidden)) fails.push(`MISSING sign-out · ${where} · target=${hook}`);
    }
  }
  assert.equal(fails.length, 0, fails.join("\n"));
});

test("Credit & rewards keeps the #rewards and #levels anchors the letters and the Overview link to", async () => {
  const fails = [];
  for (const cell of H.cells().filter((c) => c.view === "rewards")) {
    const now = await snap(cell);
    for (const id of ["#rewards", "#levels"]) {
      if (!now.hooks.includes(id)) fails.push(`MISSING anchor · view=rewards · world=${cell.world} · brand=${H.BRANDS[cell.brand]} · target=${id}`);
    }
  }
  assert.equal(fails.length, 0, fails.join("\n"));
});

test("the expected-changes file is well formed and every entry names a control that exists in the golden", () => {
  const names = new Set(H.cells().map((c) => c.view));
  for (const x of changes) {
    const id = JSON.stringify(x);
    assert.ok(names.has(x.view), `unknown view: ${id}`);
    assert.ok(["link", "button", "hook"].includes(x.kind), `kind: ${id}`);
    assert.ok(typeof x.reason === "string" && x.reason.trim(), `reason: ${id}`);
    if (x.kind === "hook") {
      // A hook entry: the hook as the golden records it; only "removed" or "moved" (a hook has no label to relabel).
      assert.ok(["removed", "moved"].includes(x.change), `a hook is removed or moved: ${id}`);
      assert.ok(typeof x.target === "string" && x.target && !("label" in x), `hook target, no label: ${id}`);
      if (x.change === "moved") assert.ok(names.has(x.to), `a moved hook names the view it moved to: ${id}`);
      const hits = [
        ...H.cells().filter((cell) => golden.cells[H.cellKey(cell)].hooks.some((h) => H.hookChangeFor([x], cell, h).length)),
        ...H.stateCells().filter((cell) => golden.states[H.cellKey(cell)]?.hooks.some((h) => H.hookChangeFor([x], cell, h).length)),
      ];
      assert.ok(hits.length > 0, `stale entry, it matches no hook in the golden: ${id}`);
      continue;
    }
    assert.ok(["removed", "moved", "relabelled"].includes(x.change), `change: ${id}`);
    assert.ok(typeof x.label === "string" && x.label && typeof x.target === "string" && x.target, `label/target: ${id}`);
    if (x.change === "moved") assert.ok(names.has(x.to), `a moved entry names the view it moved to: ${id}`);
    if (x.change === "relabelled") assert.ok(typeof x.to === "string" && x.to.trim(), `a relabelled entry names the new label: ${id}`);
    // The states test reads this same file: an entry may name a control only a state draws (credit under €5).
    const hits = [
      ...H.cells().filter((cell) => golden.cells[H.cellKey(cell)].items.some((g) => H.changeFor([x], cell, g).length)),
      ...H.stateCells().filter((cell) => golden.states[H.cellKey(cell)]?.items.some((g) => H.changeFor([x], cell, g).length)),
    ];
    assert.ok(hits.length > 0, `stale entry, it matches no control in the golden: ${id}`);
  }
});

test("the CEO's three Refer removals are seeded and cover every brand and world", () => {
  for (const label of ["Send by email", "Text message", "More ways to share"]) {
    const x = changes.find((c) => c.view === "refer" && c.label === label);
    assert.ok(x && x.change === "removed" && x.reason === "CEO 1 Dec 2026", label);
    for (const brand of Object.keys(H.BRANDS)) {
      for (const world of H.WORLDS) {
        const cell = { brand, view: "refer", world };
        assert.ok(golden.cells[H.cellKey(cell)].items.some((g) => H.changeFor([x], cell, g).length), `${label} on ${brand} ${world}`);
      }
    }
  }
});

test("NEGATIVE CONTROL: the net catches a lost action, a lost link, a lost hook and an unreviewed removal", async () => {
  const cell = { brand: "spa", view: "booking:u1", world: "full" };
  const g = golden.cells[H.cellKey(cell)];
  const now = await snap(cell);
  // Drop the Reschedule button (its data-cw-action) and the Directions link, as a rebuild could by accident.
  const cut = {
    items: now.items.filter((i) => !(i.wiring && i.wiring["data-cw-action"] === "reschedule") && !i.target.startsWith("https://www.google.com/maps")),
    hooks: now.hooks.filter((h) => h !== '[data-cw-action="reschedule"]'),
  };
  const r = await H.compareCell(cell, g, cut, changes, lookup);
  assert.ok(r.fails.some((l) => l.includes('label="Reschedule"') && l.includes("data-cw-action=reschedule") && l.includes("brand=Carisma Spa") && l.includes("view=booking:u1") && l.includes("world=full")), r.fails.join("\n"));
  assert.ok(r.fails.some((l) => l.includes("Directions") && l.includes("target=https://www.google.com/maps")), r.fails.join("\n"));
  assert.ok(r.fails.some((l) => l.includes('hook=[data-cw-action="reschedule"]')), r.fails.join("\n"));
  // A relabel without an entry fails and says what the control is called now.
  const relabelled = { items: now.items.map((i) => (i.label === "Cancel booking" ? { ...i, label: "Cancel" } : i)), hooks: now.hooks };
  const r2 = await H.compareCell(cell, g, relabelled, changes, lookup);
  assert.ok(r2.fails.some((l) => l.includes('label="Cancel booking"') && l.includes('now labelled "Cancel"')), r2.fails.join("\n"));
  // The CEO removals: allowed while still there (today) AND once gone (after the rebuild); without the entry, a failure.
  const refer = { brand: "aesthetics", view: "refer", world: "full" };
  const rg = golden.cells[H.cellKey(refer)];
  const rn = await snap(refer);
  const gone = (i) => ["Send by email", "Text message", "More ways to share"].includes(i.label);
  const without = { items: rn.items.filter((i) => !gone(i)), hooks: rn.hooks.filter((h) => !/refer-(share|title|text|url)\]/.test(h)) };
  assert.deepEqual((await H.compareCell(refer, rg, rn, changes, lookup)).fails, [], "today: still there, allowed");
  assert.deepEqual((await H.compareCell(refer, rg, without, changes, lookup)).fails, [], "after the rebuild: gone with their share hooks, allowed");
  const strict = (await H.compareCell(refer, rg, without, [], lookup)).fails;
  assert.ok(strict.some((l) => l.includes('label="Send by email"')) && strict.some((l) => l.includes('label="More ways to share"')), strict.join("\n"));
  // A "moved" entry passes only where the control really is: Reschedule for u1 is also on Spa's Overview, Add to
  // calendar is not on Documents.
  const moved = async (action, to) => {
    const c = g.items.find((i) => i.wiring && i.wiring["data-cw-action"] === action);
    const entry = [{ view: cell.view, label: c.label, kind: c.kind, target: c.target, change: "moved", to, reason: "drill" }];
    const cutOne = { items: now.items.filter((i) => !H.sameControl(c, i)), hooks: now.hooks };
    return (await H.compareCell(cell, g, cutOne, entry, lookup)).fails;
  };
  assert.deepEqual(await moved("reschedule", "home"), [], "moved to a page that has it: allowed");
  assert.ok((await moved("calendar", "documents")).some((l) => l.includes('label="Add to calendar"') && l.includes("moved → documents")), "moved to a page that does not have it: named");
});

test("NEGATIVE CONTROL: a moved HOOK entry passes only where the hook really is, and an unlisted lost hook still fails", async () => {
  const cell = { brand: "spa", view: "booking:u1", world: "full" };
  const g = golden.cells[H.cellKey(cell)];
  const now = await snap(cell);
  const hook = '[data-cw-action="reschedule"]';
  assert.ok(g.hooks.includes(hook), "precondition: the golden has the hook");
  const cut = { items: now.items, hooks: now.hooks.filter((h) => h !== hook) };
  const entry = (to, change = "moved") => [{ view: cell.view, kind: "hook", target: hook, change, to, reason: "drill" }];
  // Spa's Overview also carries Reschedule for u1: moved there, allowed.
  assert.deepEqual((await H.compareCell(cell, g, cut, entry("home"), lookup)).fails, [], "moved to a page that has it: allowed");
  // Documents has no Reschedule: the moved hook is named, with the view it was expected on.
  const bad = (await H.compareCell(cell, g, cut, entry("documents"), lookup)).fails;
  assert.ok(bad.some((l) => l.includes("MISSING moved hook") && l.includes(`hook=${hook}`) && l.includes("expected on view=documents")), bad.join("\n"));
  // No entry: the plain miss, as before.
  const none = (await H.compareCell(cell, g, cut, [], lookup)).fails;
  assert.ok(none.some((l) => l === `MISSING hook · view=booking:u1 · world=full · brand=Carisma Spa · hook=${hook}`), none.join("\n"));
  // A hook entry never excuses a CONTROL, and a removed hook entry still lets the control's own miss fail.
  const noButton = { items: now.items.filter((i) => !(i.wiring && i.wiring["data-cw-action"] === "reschedule")), hooks: cut.hooks };
  const r = (await H.compareCell(cell, g, noButton, entry(undefined, "removed"), lookup)).fails;
  assert.ok(r.some((l) => l.includes('label="Reschedule"')), r.join("\n"));
});
