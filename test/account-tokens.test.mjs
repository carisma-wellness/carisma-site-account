import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ACCOUNT_CHROME_CSS } from "../dist/ui/index.js";
import { PORTAL_TOKENS_CSS, PORTAL_RULES_CSS } from "../dist/ui/styles/index.js";

/**
 * account-elevation D2 (WP1): the portal's own token set, --cw-acct2-*. Every name a portal rule reads has a
 * fallback in the kit's ONE fallback block (zero specificity, so a site's .cw-account-page block always wins), and
 * no portal rule reads a variable that is declared nowhere.
 */

const NAMES = [
  "ink", "display", "body", "muted", "brand", "deep", "text", "hair", "field", "ok", "ok-bg", "due", "due-bg", "due-line",
  "bad", "bad-bg", "mark", "jgold", "g0", "g1", "g2", "tint", "tint2", "key", "glow", "shadow", "metal", "metal-hover",
  "on-metal", "on-metal-shadow", "acc", "case", "track", "rose",
];
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const declaredIn = (css) => new Set([...strip(css).matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((m) => m[1]));
/** Every var(--x) read; with `bare` only those WITHOUT an inline fallback. */
const readsIn = (css, bare = false) =>
  new Set([...strip(css).matchAll(/var\(\s*(--[a-z0-9-]+)\s*(,)?/gi)].filter((m) => !bare || !m[2]).map((m) => m[1]));
const fallbackBlock = () => {
  const m = /:where\(:root, \.cw-account-page\)\s*\{([\s\S]*?)\}/.exec(PORTAL_TOKENS_CSS);
  assert.ok(m, "the acct2 fallback block is in PORTAL_TOKENS_CSS at zero specificity");
  return m[1];
};

test("the fallback block declares every name of the set (and the derived shadow colour), nothing else", () => {
  const got = [...declaredIn(fallbackBlock())].filter((n) => n.startsWith("--cw-acct2-")).sort();
  assert.deepEqual(got, [...NAMES.map((n) => `--cw-acct2-${n}`), "--cw-acct2-shadow-color"].sort());
});

test("every --cw-acct2-* a portal rule reads has a fallback", () => {
  const declared = declaredIn(fallbackBlock());
  const missing = [...readsIn(PORTAL_RULES_CSS)].filter((n) => n.startsWith("--cw-acct2-") && !declared.has(n));
  assert.deepEqual(missing, []);
  // The portal really reads the set (a probe that reads nothing proves nothing).
  assert.ok([...readsIn(PORTAL_RULES_CSS)].filter((n) => n.startsWith("--cw-acct2-")).length >= 25);
});

test("no portal rule reads a variable declared nowhere (a read with its own inline fallback is safe)", () => {
  const declared = declaredIn(ACCOUNT_CHROME_CSS);
  const undeclared = [...readsIn(PORTAL_RULES_CSS, true)].filter((n) => !declared.has(n));
  assert.deepEqual(undeclared, []);
  // Negative control: the probe catches one.
  const probe = [...readsIn(".carisma-portal .x { color: var(--cw-acct2-nope); }", true)].filter((n) => !declared.has(n));
  assert.deepEqual(probe, ["--cw-acct2-nope"]);
});

test("the set is declared on the page wrapper only: never on the header panel or the Circle parts (D2)", () => {
  for (const m of strip(ACCOUNT_CHROME_CSS).matchAll(/([^{}]+)\{([^{}]*--cw-acct2-[a-z0-9-]+\s*:[^{}]*)\}/g)) {
    assert.doesNotMatch(m[1], /#carisma-account-panel|\.cc\b/, m[1].trim());
  }
  // The old --cw-account-* fallbacks are untouched: still the one :root block.
  assert.equal((ACCOUNT_CHROME_CSS.match(/:root\s*\{/g) || []).length, 1);
});

test("the lab's three brand blocks carry exactly the set, on .cw-account-page", () => {
  const lab = readFileSync(new URL("../lab/brand-tokens.css", import.meta.url), "utf8");
  for (const brand of ["spa", "aesthetics", "slimming"]) {
    const re = new RegExp(`body\\[data-lab-brand="${brand}"\\]:not\\(\\[data-lab-acct2="off"\\]\\) \\.cw-account-page \\{([^}]*)\\}`);
    const m = re.exec(lab);
    assert.ok(m, brand);
    const got = [...declaredIn(m[1])].sort();
    assert.deepEqual(got, NAMES.map((n) => `--cw-acct2-${n}`).sort(), brand);
  }
});
