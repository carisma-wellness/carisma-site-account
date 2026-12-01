/**
 * The account's parts as small HTML helpers (account-elevation WP1, 1 Dec 2026). Each returns a string of the
 * markup that styles/base.ts draws; build/PRIMITIVES.md is the contract (class names, markup, phone behaviour).
 *
 * The rule for arguments: a parameter named `…HTML` (or documented "html") is inserted AS IS — the caller has
 * escaped it or built it from other parts. Every other string is escaped here. No helper reads data or the DOM.
 */
import { escapeHtml } from "./html.js";
import { iconSVG, type IconName } from "./icons.js";

export { iconSVG, ICON_NAMES, type IconName } from "./icons.js";

const M = 'data-clarity-mask="True"';

const pct = (n: number): number => Math.max(0, Math.min(100, Number.isFinite(n) ? n : 0));
const pctText = (n: number): string => `${Math.round(pct(n) * 100) / 100}%`;

/* ── Type ──────────────────────────────────────────────────────────────── */

/**
 * A page title with ONE accent word: `accent` names the word (or words) to set in the brand's gradient; without it
 * the LAST word is the accent. The words are never changed, only wrapped. "Your wallet" → Your <acc>wallet</acc>.
 */
export function accentTitleHTML(title: string, accent?: string): string {
  const t = String(title ?? "");
  if (accent && t.includes(accent)) {
    const i = t.lastIndexOf(accent);
    return `${escapeHtml(t.slice(0, i))}<span class="cw-acc">${escapeHtml(accent)}</span>${escapeHtml(t.slice(i + accent.length))}`;
  }
  const m = /^(.*\s)?(\S+)(\s*)$/s.exec(t);
  if (!m) return escapeHtml(t);
  return `${escapeHtml(m[1] ?? "")}<span class="cw-acc">${escapeHtml(m[2])}</span>${escapeHtml(m[3])}`;
}

/** The diamond rule under a title. */
export function ruleHTML(): string {
  return `<div class="cw-rule" aria-hidden="true"></div>`;
}

/** The text link with an arrow ("View booking →"). `attrs` is raw (hooks: `data-cw-…`). */
export function tlinkHTML(label: string, href: string, attrs = ""): string {
  return `<a class="cw-tlink" href="${escapeHtml(href)}"${attrs ? ` ${attrs}` : ""}>${escapeHtml(label)}${iconSVG("arrow", 15)}</a>`;
}

/* ── Hero band (one per page; it carries the page's h1) ────────────────── */

export interface HeroOptions {
  /** The small label above the title ("Money", "Your account"). Escaped. */
  eyebrow?: string;
  /** The page title, plain words (escaped; one accent word, see `accent`). */
  title: string;
  /** Which word(s) of the title take the accent; default the last word. */
  accent?: string;
  /** Instead of title/accent: the h1's inner HTML exactly (the caller escaped it). */
  titleHTML?: string;
  /** The line under the rule, html (`<b>` for the figure that matters). */
  subHTML?: string;
  /** Anything under the line, html (fact pills, the big number, actions). */
  extraHTML?: string;
  /** The right-hand column, html (next visit card, stat tiles, the invite, the membership card). */
  sideHTML?: string;
  /** "slim": less padding (lists, records). "jewel": the side column (`sideHTML`) comes FIRST (Credit & rewards). */
  variant?: "slim" | "jewel";
  /** ADDENDUM KIT-2: the hidden greet slot for her Circle line (browser.ts fills it when live). Overview only. */
  greetSlot?: boolean;
}

/**
 * The page's hero band. It marks itself `data-cw-hero`, so portalShellHTML draws no head of its own and this
 * h1 is THE `.cw-title` (focus target after navigation; `tabindex="-1"`).
 */
export function heroHTML(o: HeroOptions): string {
  const cls = `cw-hero${o.variant === "slim" ? " cw-hero--slim" : o.variant === "jewel" ? " cw-hero--jewel" : ""}`;
  const title = o.titleHTML ?? accentTitleHTML(o.title, o.accent);
  const side = o.sideHTML ? `<div class="cw-hero__side">${o.sideHTML}</div>` : "";
  const text =
    `<div class="cw-hero__text">` +
    (o.eyebrow ? `<p class="cw-label cw-label--accent">${escapeHtml(o.eyebrow)}</p>` : "") +
    `<h1 class="cw-title" tabindex="-1" ${M}>${title}</h1>` +
    ruleHTML() +
    (o.subHTML ? `<p class="cw-lede" ${M}>${o.subHTML}</p>` : "") +
    (o.greetSlot ? `<div class="cw-circle-slot" data-cw-circle-slot="greet" hidden></div>` : "") +
    (o.extraHTML ?? "") +
    `</div>`;
  return `<section class="${cls}" data-cw-hero>${o.variant === "jewel" ? side + text : text + side}</section>`;
}

/* ── Sections ──────────────────────────────────────────────────────────── */

/** The section head: title (+ count) and an optional link on the right (`moreHTML`, e.g. tlinkHTML/sectionMoreHTML). */
export function sectionHeadHTML(title: string, o: { count?: number | string; moreHTML?: string } = {}): string {
  return (
    `<div class="cw-section__head"><h2 class="cw-section__title">${escapeHtml(title)}` +
    (o.count !== undefined && o.count !== "" ? `<span class="cw-section__count">${escapeHtml(String(o.count))}</span>` : "") +
    `</h2>${o.moreHTML ?? ""}</div>`
  );
}

/** "All bookings (4) →" in a section head. */
export function sectionMoreHTML(label: string, href: string): string {
  return `<a class="cw-section__more" href="${escapeHtml(href)}">${escapeHtml(label)}${iconSVG("arrow", 15)}</a>`;
}

/** A whole section: head + body (`bodyHTML`). `id` for an anchor (#rewards, #levels). */
export function sectionHTML(title: string, bodyHTML: string, o: { count?: number | string; moreHTML?: string; id?: string; cls?: string } = {}): string {
  return (
    `<section class="cw-section${o.cls ? ` ${o.cls}` : ""}"${o.id ? ` id="${escapeHtml(o.id)}"` : ""}>` +
    sectionHeadHTML(title, o) +
    bodyHTML +
    `</section>`
  );
}

/* ── Pills, chips, big number ──────────────────────────────────────────── */

/** One fact pill. `innerHTML` may hold `<b>` and a still jewel. `href` makes it a link. */
export function pillHTML(innerHTML: string, o: { href?: string; due?: boolean; attrs?: string } = {}): string {
  const cls = `cw-pill${o.due ? " cw-pill--due" : ""}`;
  const attrs = o.attrs ? ` ${o.attrs}` : "";
  return o.href
    ? `<a class="${cls}" href="${escapeHtml(o.href)}"${attrs}>${innerHTML}</a>`
    : `<span class="${cls}"${attrs}>${innerHTML}</span>`;
}

/** The row of fact pills (empty string when there are none). */
export function pillsHTML(pills: string[]): string {
  const list = pills.filter(Boolean);
  return list.length ? `<div class="cw-pills">${list.join("")}</div>` : "";
}

export type ChipTone = "accent" | "ok" | "due" | "warn" | "bad" | "quiet" | "neutral" | "next" | "current";

/** A status chip: always words, never colour alone. "accent" = the plain tinted chip. */
export function chipHTML(label: string, tone: ChipTone = "accent", extraClass = ""): string {
  const t = tone === "accent" ? "" : ` cw-chip--${tone}`;
  return `<span class="cw-chip${t}${extraClass ? ` ${extraClass}` : ""}">${escapeHtml(label)}</span>`;
}

/** The big number with its line: a row (baseline) or a column ("€285.00" over "in balance and gift cards"). */
export function bigNumberHTML(value: string, subHTML = "", o: { col?: boolean } = {}): string {
  return (
    `<div class="cw-big${o.col ? " cw-big--col" : ""}" ${M}>` +
    `<span class="cw-num">${escapeHtml(value)}</span>` +
    (subHTML ? `<span class="cw-sub">${subHTML}</span>` : "") +
    `</div>`
  );
}

/* ── Tiles ─────────────────────────────────────────────────────────────── */

/** The 44 px icon tile (rows, wallet lines). `round` = the 60 px disc of an empty state. */
export function iconTileHTML(name: IconName, o: { due?: boolean; round?: boolean } = {}): string {
  return `<span class="cw-ico${o.due ? " cw-ico--due" : ""}${o.round ? " cw-ico--round" : ""}" aria-hidden="true">${iconSVG(name, 20)}</span>`;
}

/** The date tile: weekday / day / month ("Fri" "4" "Dec"). Null = an unreadable date (a dot). Decorative. */
export function dateTileHTML(t: { wk: string; day: string; mon: string } | null, o: { past?: boolean; large?: boolean } = {}): string {
  const cls = `cw-date${o.large ? " cw-date--lg" : ""}${o.past ? " cw-date--past" : ""}`;
  if (!t) return `<span class="${cls}" aria-hidden="true"><span class="cw-date__day">·</span></span>`;
  return (
    `<span class="${cls}" aria-hidden="true">` +
    `<span class="cw-date__wk">${escapeHtml(t.wk)}</span>` +
    `<span class="cw-date__day">${escapeHtml(t.day)}</span>` +
    `<span class="cw-date__mon">${escapeHtml(t.mon)}</span></span>`
  );
}

/** The avatar disc: one letter (a friend's initial). Decorative; the name is in the row. */
export function avatarHTML(letter: string): string {
  return `<span class="cw-ava" aria-hidden="true">${escapeHtml(String(letter || "?").slice(0, 2))}</span>`;
}

/* ── Rows ──────────────────────────────────────────────────────────────── */

export interface RowOptions {
  /** The left tile, html (dateTileHTML / iconTileHTML / avatarHTML). */
  leadHTML?: string;
  /** The small label above the title (a brand name), escaped. */
  label?: string;
  /** The row's title, html (plain text escaped by the caller, or an <a> to the record). */
  titleHTML: string;
  /** The line under the title, html. */
  subHTML?: string;
  /** The right-hand side, html (chips, amountHTML, buttons, quiet links). */
  actionsHTML?: string;
  /** The whole row is ONE link (no button may sit inside it then). */
  href?: string;
  /** Phone: keep the actions on the title's line (receipt, View) instead of a full-width line under it. */
  keep?: boolean;
  cls?: string;
  /** Raw attributes for the row element (role="listitem", data-cw-…). */
  attrs?: string;
}

/** A ledger row: lead tile, body (label, title, sub), actions. */
export function rowHTML(o: RowOptions): string {
  const cls = `cw-row${o.keep ? " cw-row--keep" : ""}${o.cls ? ` ${o.cls}` : ""}`;
  const attrs = o.attrs ? ` ${o.attrs}` : "";
  const inner =
    (o.leadHTML ?? "") +
    `<div class="cw-row__body">` +
    (o.label ? `<span class="cw-label">${escapeHtml(o.label)}</span>` : "") +
    `<span class="cw-row__title cw-t3">${o.titleHTML}</span>` +
    (o.subHTML ? `<span class="cw-row__sub">${o.subHTML}</span>` : "") +
    `</div>` +
    (o.actionsHTML ? `<div class="cw-row__actions">${o.actionsHTML}</div>` : "");
  return o.href ? `<a class="${cls}" href="${escapeHtml(o.href)}"${attrs}>${inner}</a>` : `<div class="${cls}"${attrs}>${inner}</div>`;
}

/** A column of rows. */
export function rowsHTML(rows: string[], attrs = ""): string {
  return `<div class="cw-rows"${attrs ? ` ${attrs}` : ""}>${rows.join("")}</div>`;
}

/** An amount with an optional small second line ("+€12.00" / "240 points"). `pos` = a gain (ok colour). */
export function amountHTML(value: string, small = "", pos = false): string {
  return `<span class="cw-amount${pos ? " cw-amount--pos" : ""}" ${M}>${escapeHtml(value)}${small ? `<small>${escapeHtml(small)}</small>` : ""}</span>`;
}

/** "Needs you": the due card that holds rows. */
export function needCardHTML(rows: string[]): string {
  return `<div class="cw-needcard">${rows.join("")}</div>`;
}

/** A wallet / ways-to-earn line: icon tile, words (html), the figure on the right (html). */
export function lineHTML(icon: IconName, bodyHTML: string, endHTML = ""): string {
  return `<div class="cw-line">${iconTileHTML(icon)}<div>${bodyHTML}</div>${endHTML ? `<div class="cw-line__end">${endHTML}</div>` : ""}</div>`;
}

/* ── Progress: the bead path, beads, the mini bar ──────────────────────── */

/** The bead path: track, fill to `percent`, a node at its end. Decorative unless `label` is given (then role=img). */
export function pathHTML(percent: number, label = ""): string {
  const a11y = label ? ` role="img" aria-label="${escapeHtml(label)}"` : ` aria-hidden="true"`;
  return `<div class="cw-path"${a11y}><span class="cw-path__fill" style="width:${pctText(percent)}"></span></div>`;
}

/**
 * Beads: `filled` gold of `total`, the rest open. More than `cap` beads draw `cap` and say the rest in words
 * ("+8"), so a 40-session package never wraps into a wall. Decorative: the words beside it carry the count.
 */
export function beadsHTML(filled: number, total: number, cap = 12): string {
  const t = Math.max(0, Math.floor(Number.isFinite(total) ? total : 0));
  const f = Math.max(0, Math.min(t, Math.floor(Number.isFinite(filled) ? filled : 0)));
  const shown = Math.min(t, Math.max(1, cap));
  const beads: string[] = [];
  for (let i = 0; i < shown; i++) beads.push(`<span class="cw-bead${i < f ? "" : " cw-bead--open"}"></span>`);
  const more = t > shown ? `<span class="cw-beads__more">+${t - shown}</span>` : "";
  return t ? `<div class="cw-beads" aria-hidden="true">${beads.join("")}${more}</div>` : "";
}

/** The mini bar (a gift card's remaining value, a reward's progress). Decorative. */
export function miniBarHTML(percent: number): string {
  return `<div class="cw-mini" aria-hidden="true"><span class="cw-mini__fill" style="width:${pctText(percent)}"></span></div>`;
}

/* ── Stat tiles, note, definition grid ─────────────────────────────────── */

/** One stat tile: a label, a number, an optional fine line. */
export function statHTML(label: string, value: string, fine = ""): string {
  return (
    `<div class="cw-stat"><span class="cw-stat__label">${escapeHtml(label)}</span>` +
    `<span class="cw-num" ${M}>${escapeHtml(value)}</span>` +
    (fine ? `<span class="cw-fine">${escapeHtml(fine)}</span>` : "") +
    `</div>`
  );
}

export function statsHTML(tiles: string[]): string {
  return `<div class="cw-stats">${tiles.join("")}</div>`;
}

/** A quiet note with an icon ("Free to cancel until …"). `textHTML` is html. */
export function noteHTML(textHTML: string, icon: IconName = "clock"): string {
  return `<div class="cw-note">${iconSVG(icon, 16)}<span>${textHTML}</span></div>`;
}

/** The definition grid: label over value, hairlines between; one column on a phone. Values are html. */
export function dlHTML(items: Array<{ label: string; valueHTML: string; moreHTML?: string }>, cols: 2 | 3 | 4 = 3): string {
  const cls = `cw-dl${cols === 3 ? "" : ` cw-dl--${cols}`}`;
  return (
    `<dl class="${cls}">` +
    items
      .map((i) => `<div><dt class="cw-label">${escapeHtml(i.label)}</dt><dd ${M}>${i.valueHTML}</dd>${i.moreHTML ?? ""}</div>`)
      .join("") +
    `</dl>`
  );
}
