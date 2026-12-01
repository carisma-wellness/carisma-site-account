/**
 * Account-elevation safety net (WP0, 1 Dec 2026): the surfaces outside the member account stay byte for byte as
 * they are — the Circle parts CSS (cart nudge, arrival card, Slimming pay step), the header menu's CSS and markup,
 * the account mark, the level track and the jewel slot / still. The rebuild restyles the account only (BUILD-PLAN D2;
 * COMMON.md "Never touch shared surfaces"). A failure names the surface that moved.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FROZEN_FILE, surfaces, fingerprint } from "./fixtures/shared-surfaces.mjs";

const frozen = JSON.parse(readFileSync(FROZEN_FILE, "utf8")).frozen;

test("every shared surface is byte-identical to its frozen sha256 and length", () => {
  const now = surfaces();
  const moved = [];
  for (const [name, want] of Object.entries(frozen)) {
    if (!(name in now)) {
      moved.push(`GONE · ${name}`);
      continue;
    }
    const got = fingerprint(now[name]);
    if (got.sha256 !== want.sha256 || got.length !== want.length) {
      moved.push(`MOVED · ${name} · length ${want.length} → ${got.length} · sha256 ${want.sha256.slice(0, 12)} → ${got.sha256.slice(0, 12)}`);
    }
  }
  for (const name of Object.keys(now)) if (!(name in frozen)) moved.push(`NOT FROZEN · ${name}`);
  assert.equal(moved.length, 0, `shared surface(s) changed:\n${moved.join("\n")}`);
});

test("the frozen inputs draw real surfaces (no empty string frozen by accident)", () => {
  for (const [name, s] of Object.entries(surfaces())) assert.ok(String(s).length > 40, `${name} is empty`);
  assert.match(surfaces()["accountPanelHTML · signed in, Circle (summary)"], /carisma-panel--circle/, "precondition: the Circle menu drew");
  assert.doesNotMatch(surfaces()["accountPanelHTML · signed in, no Circle"], /carisma-panel--circle/, "precondition: the plain menu drew");
});

test("NEGATIVE CONTROL: one changed byte in a surface changes its fingerprint", () => {
  const css = surfaces().PANEL_CIRCLE_CSS;
  assert.notEqual(fingerprint(css.replace("gap: 6px", "gap: 7px")).sha256, fingerprint(css).sha256);
  assert.equal(fingerprint(css).sha256, frozen.PANEL_CIRCLE_CSS.sha256);
});
