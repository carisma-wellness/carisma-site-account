/**
 * The account's inline stroke icons (account-elevation, 1 Dec 2026): one 20-unit grid, 1.6 stroke, round caps,
 * `currentColor`, decorative (`aria-hidden`). The drawings are the approved canvas's (`preview/gen.py` I{}).
 *
 *   iconSVG("wallet")            → 20 x 20
 *   iconSVG("arrow", 15)         → the arrow is drawn on 16 x 12 and keeps that ratio
 *
 * A page never inlines its own SVG for these: it asks for the name, so every page draws the same mark.
 */

export type IconName =
  | "arrow"
  | "check"
  | "clock"
  | "phone"
  | "home"
  | "cal"
  | "wallet"
  | "pay"
  | "member"
  | "gem"
  | "friends"
  | "doc"
  | "user"
  | "copy"
  | "wa"
  | "pin"
  | "gift"
  | "menu"
  | "ext"
  | "spark";

/** [viewBox, inner markup, stroke width] per icon. */
const ICONS: Record<IconName, [string, string, number?]> = {
  arrow: ["0 0 16 12", '<path d="M1 6h13M10 1.5 14.5 6 10 10.5"></path>'],
  check: ["0 0 20 20", '<path d="m4.5 10.5 3.6 3.6 7.4-8"></path>', 2],
  clock: ["0 0 20 20", '<circle cx="10" cy="10" r="7.5"></circle><path d="M10 5.8V10l2.8 1.8"></path>'],
  phone: [
    "0 0 20 20",
    '<path d="M4 3.5h3l1.5 4-2 1.3a9 9 0 0 0 4.7 4.7l1.3-2 4 1.5v3a1.5 1.5 0 0 1-1.6 1.5A13.5 13.5 0 0 1 2.5 5.1 1.5 1.5 0 0 1 4 3.5Z"></path>',
  ],
  home: ["0 0 20 20", '<path d="M3 9.2 10 3.5l7 5.7V16.5H12v-4.5H8v4.5H3Z"></path>'],
  cal: ["0 0 20 20", '<rect x="3" y="4.5" width="14" height="12.5" rx="2.5"></rect><path d="M3 8.5h14M7 2.8v3M13 2.8v3"></path>'],
  wallet: [
    "0 0 20 20",
    '<path d="M3 6.5A2.5 2.5 0 0 1 5.5 4H15v3"></path><rect x="3" y="7" width="14.5" height="9.5" rx="2.5"></rect><path d="M13.5 11.8h1.2"></path>',
  ],
  pay: ["0 0 20 20", '<rect x="2.5" y="4.5" width="15" height="11" rx="2.5"></rect><path d="M2.5 8.5h15M6 12.5h3"></path>'],
  member: ["0 0 20 20", '<path d="m3.5 7 3.2 3L10 4.5l3.3 5.5 3.2-3-1.2 8.5H4.7Z"></path>'],
  gem: ["0 0 20 20", '<path d="M6 3.5h8l3.5 4.5L10 17 2.5 8Z"></path><path d="M2.5 8h15M7.5 8 10 17l2.5-9M6 3.5 7.5 8M14 3.5 12.5 8"></path>'],
  friends: [
    "0 0 20 20",
    '<circle cx="7.5" cy="7" r="3"></circle><path d="M2 16.5c.6-3 2.7-4.5 5.5-4.5s4.9 1.5 5.5 4.5"></path><circle cx="14.5" cy="7.5" r="2.3"></circle><path d="M14.8 12c1.8.2 2.9 1.4 3.3 3.5"></path>',
  ],
  doc: ["0 0 20 20", '<path d="M5.5 2.5h6l3.5 3.5v11.5h-9.5Z"></path><path d="M11.5 2.5V6H15M8 10h4.5M8 13h4.5"></path>'],
  user: ["0 0 20 20", '<circle cx="10" cy="7" r="3.5"></circle><path d="M3.5 17c.8-3.3 3.2-5 6.5-5s5.7 1.7 6.5 5"></path>'],
  copy: [
    "0 0 20 20",
    '<rect x="7" y="7" width="10" height="10" rx="2.5"></rect><path d="M13 7V5.5A2.5 2.5 0 0 0 10.5 3h-5A2.5 2.5 0 0 0 3 5.5v5A2.5 2.5 0 0 0 5.5 13H7"></path>',
  ],
  wa: [
    "0 0 20 20",
    '<path d="M3 17l1.1-3.7A7.3 7.3 0 1 1 7 16.1Z"></path><path d="M7.6 7.3c0 3 2.2 5.2 5.2 5.2l.9-1.3-1.7-.9-.7.7c-1-.4-1.7-1.1-2.1-2.1l.7-.7-.9-1.7Z"></path>',
  ],
  pin: ["0 0 20 20", '<path d="M10 17.5s5.5-4.7 5.5-9A5.5 5.5 0 0 0 4.5 8.5c0 4.3 5.5 9 5.5 9Z"></path><circle cx="10" cy="8.3" r="2"></circle>'],
  gift: [
    "0 0 20 20",
    '<rect x="3" y="8" width="14" height="9" rx="2"></rect><path d="M2.5 5.5h15V8h-15ZM10 5.5V17M10 5.5C8 5.5 6.5 4.7 6.5 3.5S8.5 2 10 5.5ZM10 5.5c2 0 3.5-.8 3.5-2S11.5 2 10 5.5Z"></path>',
  ],
  menu: ["0 0 20 20", '<path d="M3 6h14M3 10h14M3 14h14"></path>'],
  ext: ["0 0 16 16", '<path d="M6 3H3v10h10v-3M9 3h4v4M13 3 7.5 8.5"></path>'],
  spark: ["0 0 20 20", '<path d="M10 2.5 11.7 8.3 17.5 10l-5.8 1.7L10 17.5l-1.7-5.8L2.5 10l5.8-1.7Z"></path>'],
};

export const ICON_NAMES = Object.keys(ICONS) as IconName[];

/**
 * One icon as an inline SVG string. `size` is the drawn width in px (the height follows the icon's own ratio);
 * `cls` is added to the `cw-icon` class. Always decorative: the words beside it carry the meaning.
 */
export function iconSVG(name: IconName, size = 20, cls = ""): string {
  const [box, inner, sw] = ICONS[name];
  const [, , w, h] = box.split(" ").map(Number);
  const height = Math.round((size * h) / w * 10) / 10;
  return (
    `<svg class="cw-icon${cls ? ` ${cls}` : ""}" width="${size}" height="${height}" viewBox="${box}" fill="none" stroke="currentColor" ` +
    `stroke-width="${sw ?? 1.6}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inner}</svg>`
  );
}
