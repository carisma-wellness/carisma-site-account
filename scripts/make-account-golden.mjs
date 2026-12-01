/**
 * Writes test/fixtures/account-golden.json: every link, button and behaviour hook the member account renders today,
 * per view × world × brand (and per extra state), through the kit's real mount on the mini DOM with the lab's
 * fixtures. test/account-acceptance.test.mjs and test/account-states.test.mjs assert a rebuild keeps all of it.
 *
 *   node scripts/make-account-golden.mjs              writes the golden only if there is none yet
 *   node scripts/make-account-golden.mjs --rebaseline  overwrites it (the LEAD's call, never a builder's way to go green)
 *   node scripts/make-account-golden.mjs --check       renders and prints what differs from the golden, writes nothing
 *
 * An intended change (a control the CEO removed, moved or relabelled) goes in
 * test/fixtures/account-expected-changes.json, never into a regenerated golden. Needs a built dist/ (npm run build).
 */
import { existsSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import * as H from "../test/fixtures/account-render.mjs";

const args = new Set(process.argv.slice(2));
const exists = existsSync(H.GOLDEN_FILE);
if (exists && !args.has("--rebaseline") && !args.has("--check")) {
  console.error(`${H.GOLDEN_FILE} exists. Intended changes go in account-expected-changes.json; --rebaseline (lead only) overwrites.`);
  process.exit(2);
}

const out = {
  about:
    "Golden of the member account as the kit renders it on 1 Dec 2026 (WP0 safety net, account-elevation). Written by " +
    "scripts/make-account-golden.mjs from test/fixtures/account-render.mjs; asserted by test/account-acceptance.test.mjs " +
    "(cells) and test/account-states.test.mjs (states). items = every <a>/<button>: label (visible words, else aria-label), " +
    "kind, target (href, or the control's data-cw-*/data-carisma-* wiring), hidden when inside a [hidden] block. hooks = " +
    "data-cw-*/data-carisma-* names (with the value for action, circle-slot, circle, refer), ids, and the classes " +
    "ARCHITECTURE.md §3 lists as read by script or site files.",
  clock: new Date(H.FIXED_NOW).toISOString(),
  timeZone: process.env.TZ,
  kitCommit: (() => {
    try {
      return execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
    } catch {
      return null;
    }
  })(),
  cells: {},
  states: {},
};

for (const cell of H.cells()) {
  const r = await H.renderCell(cell);
  if (r.threw) throw new Error(`${H.cellKey(cell)} threw: ${r.threw}`);
  out.cells[H.cellKey(cell)] = { brand: H.BRANDS[cell.brand], view: cell.view, world: cell.world, ...H.snapshot(r) };
}
for (const cell of H.stateCells()) {
  const r = await H.renderCell(cell);
  if (r.threw) throw new Error(`${H.cellKey(cell)} threw: ${r.threw}`);
  out.states[H.cellKey(cell)] = { brand: H.BRANDS[cell.brand], view: cell.view, world: cell.world, state: cell.state, ...H.snapshot(r), navs: r.navs };
}

const count = (o) => {
  const c = { cells: 0, links: 0, buttons: 0, hooks: 0 };
  for (const v of Object.values(o)) {
    c.cells++;
    for (const i of v.items) i.kind === "link" ? c.links++ : c.buttons++;
    c.hooks += v.hooks.length;
  }
  return c;
};
console.log("cells", JSON.stringify(count(out.cells)), "states", JSON.stringify(count(out.states)));

if (args.has("--check")) {
  const g = H.readJson(H.GOLDEN_FILE);
  let diff = 0;
  for (const part of ["cells", "states"]) {
    for (const k of new Set([...Object.keys(g[part]), ...Object.keys(out[part])])) {
      if (JSON.stringify(g[part][k]) !== JSON.stringify(out[part][k])) {
        diff++;
        console.log(`differs: ${part} ${k}`);
      }
    }
  }
  console.log(diff ? `${diff} cell(s) differ from the golden` : "identical to the golden");
  process.exit(0);
}
writeFileSync(H.GOLDEN_FILE, JSON.stringify(out, null, 1) + "\n");
console.log(`wrote ${H.GOLDEN_FILE}`);
