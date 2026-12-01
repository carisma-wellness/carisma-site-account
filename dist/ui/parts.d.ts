import { type IconName } from "./icons.js";
export { iconSVG, ICON_NAMES, type IconName } from "./icons.js";
/**
 * A page title with ONE accent word: `accent` names the word (or words) to set in the brand's gradient; without it
 * the LAST word is the accent. The words are never changed, only wrapped. "Your wallet" → Your <acc>wallet</acc>.
 */
export declare function accentTitleHTML(title: string, accent?: string): string;
/** The diamond rule under a title. */
export declare function ruleHTML(): string;
/** The text link with an arrow ("View booking →"). `attrs` is raw (hooks: `data-cw-…`). */
export declare function tlinkHTML(label: string, href: string, attrs?: string): string;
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
export declare function heroHTML(o: HeroOptions): string;
/** The section head: title (+ count) and an optional link on the right (`moreHTML`, e.g. tlinkHTML/sectionMoreHTML). */
export declare function sectionHeadHTML(title: string, o?: {
    count?: number | string;
    moreHTML?: string;
}): string;
/** "All bookings (4) →" in a section head. */
export declare function sectionMoreHTML(label: string, href: string): string;
/** A whole section: head + body (`bodyHTML`). `id` for an anchor (#rewards, #levels). */
export declare function sectionHTML(title: string, bodyHTML: string, o?: {
    count?: number | string;
    moreHTML?: string;
    id?: string;
    cls?: string;
}): string;
/** One fact pill. `innerHTML` may hold `<b>` and a still jewel. `href` makes it a link. */
export declare function pillHTML(innerHTML: string, o?: {
    href?: string;
    due?: boolean;
    attrs?: string;
}): string;
/** The row of fact pills (empty string when there are none). */
export declare function pillsHTML(pills: string[]): string;
export type ChipTone = "accent" | "ok" | "due" | "warn" | "bad" | "quiet" | "neutral" | "next" | "current";
/** A status chip: always words, never colour alone. "accent" = the plain tinted chip. */
export declare function chipHTML(label: string, tone?: ChipTone, extraClass?: string): string;
/** The big number with its line: a row (baseline) or a column ("€285.00" over "in balance and gift cards"). */
export declare function bigNumberHTML(value: string, subHTML?: string, o?: {
    col?: boolean;
}): string;
/** The 44 px icon tile (rows, wallet lines). `round` = the 60 px disc of an empty state. */
export declare function iconTileHTML(name: IconName, o?: {
    due?: boolean;
    round?: boolean;
}): string;
/** The date tile: weekday / day / month ("Fri" "4" "Dec"). Null = an unreadable date (a dot). Decorative. */
export declare function dateTileHTML(t: {
    wk: string;
    day: string;
    mon: string;
} | null, o?: {
    past?: boolean;
    large?: boolean;
}): string;
/** The avatar disc: one letter (a friend's initial). Decorative; the name is in the row. */
export declare function avatarHTML(letter: string): string;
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
export declare function rowHTML(o: RowOptions): string;
/** A column of rows. */
export declare function rowsHTML(rows: string[], attrs?: string): string;
/** An amount with an optional small second line ("+€12.00" / "240 points"). `pos` = a gain (ok colour). */
export declare function amountHTML(value: string, small?: string, pos?: boolean): string;
/** "Needs you": the due card that holds rows. */
export declare function needCardHTML(rows: string[]): string;
/** A wallet / ways-to-earn line: icon tile, words (html), the figure on the right (html). */
export declare function lineHTML(icon: IconName, bodyHTML: string, endHTML?: string): string;
/** The bead path: track, fill to `percent`, a node at its end. Decorative unless `label` is given (then role=img). */
export declare function pathHTML(percent: number, label?: string): string;
/**
 * Beads: `filled` gold of `total`, the rest open. More than `cap` beads draw `cap` and say the rest in words
 * ("+8"), so a 40-session package never wraps into a wall. Decorative: the words beside it carry the count.
 */
export declare function beadsHTML(filled: number, total: number, cap?: number): string;
/** The mini bar (a gift card's remaining value, a reward's progress). Decorative. */
export declare function miniBarHTML(percent: number): string;
/** One stat tile: a label, a number, an optional fine line. */
export declare function statHTML(label: string, value: string, fine?: string): string;
export declare function statsHTML(tiles: string[]): string;
/** A quiet note with an icon ("Free to cancel until …"). `textHTML` is html. */
export declare function noteHTML(textHTML: string, icon?: IconName): string;
/** The definition grid: label over value, hairlines between; one column on a phone. Values are html. */
export declare function dlHTML(items: Array<{
    label: string;
    valueHTML: string;
    moreHTML?: string;
}>, cols?: 2 | 3 | 4): string;
//# sourceMappingURL=parts.d.ts.map