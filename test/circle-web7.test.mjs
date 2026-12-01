import { test } from "node:test";
import assert from "node:assert/strict";
import { ACCOUNT_CHROME_CSS } from "../dist/ui/index.js";
import { PORTAL_CIRCLE_CSS } from "../dist/ui/styles/index.js";

/**
 * WEB-7 (22 Nov 2026): on a phone the account overview's Circle block took its content's min width (692 px in a 358 px
 * column at 390), so /account scrolled sideways. account-elevation WP4 (1 Dec 2026): the block is now the Overview
 * card (`.cw-cc-ov`); it and its jewel + figures row are held to the column, and every grid track that holds words is
 * `minmax(0, …)`.
 */

const rule = (css, sel) => {
  const at = css.indexOf(`${sel} {`);
  assert.notEqual(at, -1, `${sel} is in the sheet`);
  return css.slice(at, css.indexOf("}", at) + 1);
};

test("the Overview Circle card is held to its box (min-width 0, minmax tracks), in the kit sheet and the injected chrome", () => {
  for (const css of [PORTAL_CIRCLE_CSS, ACCOUNT_CHROME_CSS]) {
    const card = rule(css, ".carisma-portal .cw-cc-ov");
    assert.match(card, /display: grid;/);
    assert.match(card, /min-width: 0;/);
    const top = rule(css, ".carisma-portal .cw-cc-ov__top");
    assert.match(top, /grid-template-columns: auto minmax\(0, 1fr\);/);
  }
});

test("NEGATIVE CONTROL: the check fails on the 21 Nov rule (no column template)", () => {
  const old = ".carisma-portal .cw-cc-ov__top { display: grid; gap: 24px; }";
  assert.throws(() => assert.match(rule(old, ".carisma-portal .cw-cc-ov__top"), /grid-template-columns: auto minmax\(0, 1fr\);/));
});

test("the Overview card, the journey's columns and the Wallet card go to one column on a phone", () => {
  const phone = PORTAL_CIRCLE_CSS.slice(PORTAL_CIRCLE_CSS.indexOf("@media (max-width: 760px)"));
  assert.match(phone, /\.carisma-portal \.cw-cc-ov__top \{ grid-template-columns: minmax\(0, 1fr\);/);
  assert.match(phone, /\.carisma-portal \.cw-cc-cols \{ grid-template-columns: minmax\(0, 1fr\);/);
  assert.match(phone, /\.carisma-portal \.cw-cc-stones \{ grid-template-columns: minmax\(0, 1fr\); \}/, "the journey runs down the page");
  assert.match(PORTAL_CIRCLE_CSS, /\.carisma-portal \.cw-cc-stones \{[^}]*grid-template-columns: repeat\(var\(--cw-cc-n, 5\), minmax\(0, 1fr\)\);/);
});
