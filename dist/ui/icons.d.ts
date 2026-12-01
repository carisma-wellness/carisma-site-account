/**
 * The account's inline stroke icons (account-elevation, 1 Dec 2026): one 20-unit grid, 1.6 stroke, round caps,
 * `currentColor`, decorative (`aria-hidden`). The drawings are the approved canvas's (`preview/gen.py` I{}).
 *
 *   iconSVG("wallet")            → 20 x 20
 *   iconSVG("arrow", 15)         → the arrow is drawn on 16 x 12 and keeps that ratio
 *
 * A page never inlines its own SVG for these: it asks for the name, so every page draws the same mark.
 */
export type IconName = "arrow" | "check" | "clock" | "phone" | "home" | "cal" | "wallet" | "pay" | "member" | "gem" | "friends" | "doc" | "user" | "copy" | "wa" | "pin" | "gift" | "menu" | "ext" | "spark";
export declare const ICON_NAMES: IconName[];
/**
 * One icon as an inline SVG string. `size` is the drawn width in px (the height follows the icon's own ratio);
 * `cls` is added to the `cw-icon` class. Always decorative: the words beside it carry the meaning.
 */
export declare function iconSVG(name: IconName, size?: number, cls?: string): string;
//# sourceMappingURL=icons.d.ts.map