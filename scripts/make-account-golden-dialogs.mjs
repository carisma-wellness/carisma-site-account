/**
 * Writes test/fixtures/account-golden-dialogs.json: the sheet states of test/fixtures/account-dialog-states.mjs
 * (account-elevation WP6), each rendered through the kit's real mount with real clicks, recording every link, button
 * and hook, the words of the open sheet and the toast, and where the page sent the member. Asserted by
 * test/account-states.test.mjs. Kept apart from account-golden.json (make-account-golden.mjs cannot add cells
 * without rewriting the rest).
 *
 *   node scripts/make-account-golden-dialogs.mjs              writes it only if there is none yet
 *   node scripts/make-account-golden-dialogs.mjs --add        adds NEW cells only; never rewrites an existing one
 *   node scripts/make-account-golden-dialogs.mjs --check      prints what differs, writes nothing
 *
 * Recorded on the kit BEFORE the WP6 restyle, so the restyle is held to it. Needs a built dist/ (npm run build).
 */
import { existsSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import * as H from "../test/fixtures/account-render.mjs";
import { DIALOG_GOLDEN_FILE, dialogCells, renderDialogCell, dialogSnapshot } from "../test/fixtures/account-dialog-states.mjs";

const args = new Set(process.argv.slice(2));
const exists = existsSync(DIALOG_GOLDEN_FILE);
if (exists && !args.has("--add") && !args.has("--check")) {
  console.error(`${DIALOG_GOLDEN_FILE} exists. --add writes new cells only; --check compares.`);
  process.exit(2);
}
const prev = exists ? H.readJson(DIALOG_GOLDEN_FILE) : null;
const out = prev ?? {
  about:
    "Golden of the member account's sheets (account-elevation WP6, 1 Dec 2026), recorded on the kit before the WP6 " +
    "restyle. Written by scripts/make-account-golden-dialogs.mjs from test/fixtures/account-dialog-states.mjs; " +
    "asserted by test/account-states.test.mjs. items / hooks as in account-golden.json; words = the sorted words of " +
    "the open sheet (with icon-only aria-labels) and the toast region; navs = where the page sent the member.",
  clock: new Date(H.FIXED_NOW).toISOString(),
  timeZone: process.env.TZ,
  kitCommit: (() => {
    try {
      return execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
    } catch {
      return null;
    }
  })(),
  states: {},
};

let diff = 0;
let added = 0;
for (const cell of dialogCells()) {
  const k = H.cellKey(cell);
  const r = await renderDialogCell(cell);
  if (r.threw) throw new Error(`${k} threw: ${r.threw}`);
  if (r.errors.length) throw new Error(`${k}: ${r.errors.join("\n")}`);
  const snap = { brand: H.BRANDS[cell.brand], view: cell.view, world: cell.world, state: cell.state, ...dialogSnapshot(r) };
  if (args.has("--check")) {
    if (JSON.stringify(prev?.states?.[k]) !== JSON.stringify(snap)) {
      diff++;
      console.log(`differs: ${k}`);
    }
    continue;
  }
  if (out.states[k]) continue;
  out.states[k] = snap;
  added++;
}
if (args.has("--check")) {
  console.log(diff ? `${diff} cell(s) differ` : "identical to the golden");
  process.exit(0);
}
writeFileSync(DIALOG_GOLDEN_FILE, JSON.stringify(out, null, 1) + "\n");
console.log(`wrote ${DIALOG_GOLDEN_FILE} (${added} new cell(s), ${Object.keys(out.states).length} in all)`);
