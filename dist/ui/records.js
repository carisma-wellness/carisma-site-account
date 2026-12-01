/**
 * The member's record, as opposed to their diary: what they have already paid
 * for (gift cards, packages, account credit), what they still owe, what they
 * have signed, and what their membership costs.
 *
 * All of it existed in CarismaSoft and none of it was readable from a website.
 * A member with €85 of credit and four sessions left on a package had no way
 * to see either without ringing the desk, which is also how the desk found out
 * they had forgotten.
 *
 * Every builder here is pure: a wire body in, a view model out, no DOM and no
 * fetch. The wire shapes are defensive on purpose — these are five separate
 * CarismaSoft endpoints written at different times, and a missing field must
 * render as "—", never as NaN and never as a thrown page.
 */
import { escapeHtml } from "./html.js";
import { eur, plainDate } from "./money.js";
import { referFamily } from "./refer.js";
import { amountHTML, beadsHTML, dateTileHTML, dlHTML, heroHTML, iconSVG, iconTileHTML, miniBarHTML, rowHTML, rowsHTML, sectionHTML, statHTML, statsHTML, } from "./parts.js";
export const MEMBER_RECORDS_QC = "account-records-20260922";
const M = 'data-clarity-mask="True"';
/**
 * Step inside the house envelope.
 *
 * Keyed on `data` being PRESENT, not on `success === true`. The live routes all
 * send `{success:true,data}`, but a cached body, a proxy that replays only the
 * payload, or a route written before the helper existed sends the bare object —
 * and a strict check turns each of those into a silently empty section rather
 * than an error anyone would see.
 */
export function unwrap(body) {
    if (body && typeof body === "object" && !Array.isArray(body)) {
        const o = body;
        if ("data" in o && o.data !== null && typeof o.data === "object")
            return o.data;
    }
    return body;
}
/** Rows out of any of the house shapes: `[]`, `{data:[]}`, `{items:[]}`. */
export function rows(body) {
    const inner = unwrap(body);
    const pick = (v) => Array.isArray(v) ? v.filter((r) => Boolean(r) && typeof r === "object") : [];
    if (Array.isArray(inner))
        return pick(inner);
    if (inner && typeof inner === "object") {
        const o = inner;
        // `cards`: GET /client/gift-cards answers `{ cards, totalsByBrand }`
        // (backend ClientGiftCardWalletDTO). Reading only data/items made every
        // member's wallet show no gift cards at all (referral v2 pack, P11).
        for (const key of ["data", "items", "cards"]) {
            const list = pick(o[key]);
            if (list.length)
                return list;
        }
    }
    return [];
}
export function str(v) {
    return typeof v === "string" ? v : "";
}
export function num(v) {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
}
/** The first of several possible field names, for DTOs written years apart. */
export function firstOf(o, keys) {
    for (const k of keys)
        if (o[k] !== undefined && o[k] !== null)
            return o[k];
    return undefined;
}
const CIRCLE_WALLET_SLOT = `<div class="cw-circle-slot" data-cw-circle-slot="wallet" hidden></div>`;
const MALTA = "Europe/Malta";
/** One Malta-clock part of a date ("24", "Sept", "2026", "9"). "" when unreadable. */
function part(raw, opts, type) {
    const ms = Date.parse(raw);
    if (!raw || !Number.isFinite(ms))
        return "";
    try {
        const found = new Intl.DateTimeFormat("en-GB", { timeZone: MALTA, ...opts })
            .formatToParts(new Date(ms))
            .find((p) => p.type === type);
        return found ? found.value : "";
    }
    catch {
        return "";
    }
}
/** "September 2026" + a sortable "2026-09" key, on the Malta clock. */
export function monthOf(raw) {
    const y = part(raw, { year: "numeric" }, "year");
    const mNum = part(raw, { month: "numeric" }, "month");
    const mLong = part(raw, { month: "long" }, "month");
    if (!y || !mNum)
        return { key: "", label: "Earlier" };
    return { key: `${y}-${mNum.padStart(2, "0")}`, label: `${mLong} ${y}` };
}
/**
 * The date tile's three parts on the Malta clock ("Mon" "2" "Nov"), or null when the date is unreadable
 * (the tile then draws its dot).
 */
export function dateTileParts(raw) {
    const day = part(raw, { day: "numeric" }, "day");
    if (!day)
        return null;
    return { wk: part(raw, { weekday: "short" }, "weekday"), day, mon: part(raw, { month: "short" }, "month") };
}
/** "Carisma Aesthetics" → "Aesthetics" (the wallet's "{Brand} balance" tile). "" with no brand. */
export function brandShort(siteBrand = "") {
    const b = siteBrand.trim();
    const rest = b.replace(/^carisma\s+/i, "").trim();
    return rest || b;
}
/** The page's hero band for a record view (account-elevation): eyebrow, "Your …" with its accent word, lede. */
function recordHero(eyebrow, title, o = {}) {
    return heroHTML({
        eyebrow,
        title,
        subHTML: o.subHTML,
        extraHTML: o.extraHTML,
        sideHTML: o.sideHTML,
        variant: o.slim ? "slim" : undefined,
    });
}
/**
 * The big number with its words: "€285.00" over "in balance and gift cards". A literal space sits between the two
 * spans, so a page read as text says "€285.00 in balance and gift cards" (the flex column ignores it).
 */
function bigFigureHTML(value, subHTML, cls = "") {
    return (`<div class="cw-big cw-big--col${cls ? ` ${cls}` : ""}" ${M}>` +
        `<span class="cw-num">${escapeHtml(value)}</span> <span class="cw-sub">${subHTML}</span></div>`);
}
/** "+356 2780 2062" for a Maltese number; anything else as given. */
function phoneLabel(raw) {
    const d = raw.replace(/\s+/g, "");
    const mt = /^\+356(\d{4})(\d{4})$/.exec(d);
    return mt ? `+356 ${mt[1]} ${mt[2]}` : raw.trim();
}
function icon(paths, size = 26) {
    return (`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" ` +
        `stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`);
}
export const GIFT_ICON = icon('<rect x="3.5" y="8.5" width="17" height="12" rx="2"></rect><path d="M3.5 12.5h17M12 8.5v12M12 8.5c-1.8-3.6-5.5-3.9-5.5-1.6 0 1.1 1.2 1.6 5.5 1.6zM12 8.5c1.8-3.6 5.5-3.9 5.5-1.6 0 1.1-1.2 1.6-5.5 1.6z"></path>');
const DOC_ICON = icon('<path d="M7 3.5h7l4.5 4.5v12.5H7z"></path><path d="M14 3.5V8h4.5M10 12.5h5.5M10 16h5.5"></path>');
const CARD_ICON = icon('<rect x="3" y="5.5" width="18" height="13" rx="2.5"></rect><path d="M3 10h18M7 14.5h4"></path>');
export function emptyHTML(glyph, title, text, action = "") {
    return (`<section class="cw-empty cw-rise">` +
        `<span class="cw-empty__icon">${glyph}</span>` +
        `<h2 class="cw-t2">${escapeHtml(title)}</h2>` +
        `<p class="cw-empty__text">${escapeHtml(text)}</p>` +
        action +
        `</section>`);
}
export function sectionHead(title, count) {
    return (`<div class="cw-section__head"><h2 class="cw-section__title">${escapeHtml(title)}` +
        (count !== undefined ? `<span class="cw-section__count">${count}</span>` : "") +
        `</h2></div>`);
}
/** Every record view's root. The class lets the stylesheet retire the legacy wrapper around it. */
export function recordRoot(view, inner) {
    return `<div class="cw-rec cw-rec--${view}">${inner}</div>`;
}
/** The venues that sell this treatment (all of them when the server named no services). */
export function venuesFor(p, serviceId) {
    return p.venues.filter((v) => v.serviceIds.length === 0 || v.serviceIds.includes(serviceId));
}
/** The treatments that still have sessions AND a venue that sells them. */
export function bookableTreatments(p) {
    return p.treatments.filter((t) => t.remaining > 0 && venuesFor(p, t.serviceId).length > 0);
}
export function packageActions(p) {
    const live = !p.status || p.status.toUpperCase() === "ACTIVE";
    const left = p.sessionsLeft === null ? p.treatments.some((t) => t.remaining > 0) : p.sessionsLeft > 0;
    const pay = live && Boolean(p.id) && p.amountDue > 0 && p.payOnline;
    const canBookData = Boolean(p.id && p.brandId) && bookableTreatments(p).length > 0;
    const lockedUntilPaid = live && left && p.bookableNow === 0 && p.amountDue > 0;
    const book = live && left && canBookData && !lockedUntilPaid && p.bookableNow !== 0;
    return { pay, book, lockedUntilPaid };
}
export function buildWalletModel(input) {
    const giftCards = rows(input.giftCards).map((g) => {
        const brandObj = g.brand && typeof g.brand === "object" ? g.brand : {};
        return {
            code: str(firstOf(g, ["code", "cardCode", "reference"])),
            balance: num(firstOf(g, ["balance", "remainingAmount", "currentBalance"])),
            originalValue: num(firstOf(g, ["originalValue", "initialAmount", "amount", "value"])),
            expiresAt: str(firstOf(g, ["expiresAt", "expiryDate", "validUntil"])) || null,
            from: str(firstOf(g, ["purchaserName", "senderName", "from"])) || null,
            brand: str(firstOf(g, ["brandName"])) || str(brandObj.name) || null,
            brandKey: str(firstOf(g, ["brandKey"])) || str(brandObj.slug) || null,
            referralReward: str(firstOf(g, ["origin"])) === "REFERRAL_REWARD",
        };
    });
    const packages = rows(input.packages).map((p) => {
        // GET /client/packages sends the counts per ITEM (`items[].remaining /
        // total`), not as top-level fields; older shapes sent them flat. Reading
        // only the flat names left every live package without its meter.
        const items = Array.isArray(p.items)
            ? p.items.filter((i) => Boolean(i) && typeof i === "object")
            : [];
        const flatLeft = firstOf(p, ["sessionsRemaining", "remainingSessions", "sessionsLeft"]);
        const flatTotal = firstOf(p, ["sessionsTotal", "totalSessions", "sessions"]);
        const itemLeft = items.length ? items.reduce((sum, i) => sum + Math.max(0, num(i.remaining)), 0) : null;
        const itemTotal = items.length ? items.reduce((sum, i) => sum + Math.max(0, num(i.total)), 0) : null;
        const available = firstOf(p, ["availableSessions"]);
        const venues = (Array.isArray(p.venues) ? p.venues : [])
            .filter((v) => Boolean(v) && typeof v === "object")
            .map((v) => ({
            brandLocationId: str(v.brandLocationId),
            name: str(v.name),
            serviceIds: Array.isArray(v.serviceIds) ? v.serviceIds.map(str).filter(Boolean) : [],
        }))
            .filter((v) => /^[0-9a-f-]{36}$/i.test(v.brandLocationId));
        // One entry per treatment (+ option): two items for the same service are
        // one choice with their sessions added, never two identical chips.
        const treatments = [];
        for (const i of items) {
            const t = {
                serviceId: str(i.serviceId),
                serviceOptionId: str(i.serviceOptionId) || null,
                name: str(i.serviceName),
                remaining: Math.max(0, num(i.remaining)),
            };
            if (!/^[0-9a-f-]{36}$/i.test(t.serviceId))
                continue;
            const same = treatments.find((x) => x.serviceId === t.serviceId && x.serviceOptionId === t.serviceOptionId);
            if (same)
                same.remaining += t.remaining;
            else
                treatments.push(t);
        }
        return {
            id: str(p.id),
            name: str(firstOf(p, ["planNameSnapshot", "name", "planName"])) || "Package",
            status: str(p.status),
            sessionsLeft: flatLeft !== undefined ? num(flatLeft) : itemLeft,
            sessionsTotal: flatTotal !== undefined ? num(flatTotal) : itemTotal,
            expiresAt: str(firstOf(p, ["expiresAt", "expiryDate", "validUntil"])) || null,
            amountDue: num(firstOf(p, ["amountDue", "balanceDue"])),
            bookableNow: available === undefined ? null : num(available),
            brandId: str(p.brandId),
            venues,
            treatments,
            payOnline: Array.isArray(p.venues) && p.sessionUnitPrice !== null && p.sessionUnitPrice !== undefined,
        };
    });
    const creditRaw = unwrap(input.credit);
    const credit = creditRaw && typeof creditRaw === "object"
        ? num(firstOf(creditRaw, ["balance", "creditBalance", "amount"]))
        : num(creditRaw);
    return {
        giftCards,
        packages,
        credit,
        isEmpty: giftCards.length === 0 && packages.length === 0 && credit <= 0,
    };
}
/**
 * Whether a gift card is spent on THIS site: its brand is this site's family
 * (referFamily, so a Hair Clinic site counts Aesthetics cards). A card that
 * names no brand counts; with no site brand known, every card counts.
 */
function spendableHere(g, siteFamily) {
    if (!siteFamily)
        return true;
    const label = g.brandKey || g.brand || "";
    return !label || referFamily(label) === siteFamily;
}
function cardsTotal(cards) {
    return cards.reduce((sum, g) => sum + Math.max(0, g.balance), 0);
}
/**
 * "Available to spend": account credit plus what is left on this site's gift
 * cards. A Spa card cannot pay for an Aesthetics treatment, so on the
 * Aesthetics site it is listed but not counted (walletElsewhere names it).
 * Without `siteBrand` (a test, an unknown host) every card counts, as before.
 * Packages are NOT money — they are sessions — so they never add to it, and a
 * spent card (or a negative figure from a bad row) never subtracts from it.
 */
export function walletTotal(m, siteBrand = "") {
    const family = referFamily(siteBrand);
    const cards = cardsTotal(m.giftCards.filter((g) => spendableHere(g, family)));
    return Math.round((Math.max(0, m.credit) + cards) * 100) / 100;
}
/** What is left on gift cards for OTHER Carisma brands than this site's. 0 without `siteBrand`. */
export function walletElsewhere(m, siteBrand = "") {
    const family = referFamily(siteBrand);
    const cards = cardsTotal(m.giftCards.filter((g) => !spendableHere(g, family)));
    return Math.round(cards * 100) / 100;
}
/** "Credit €85.00 · 2 gift cards · 1 package" — only the parts that exist. */
export function walletSources(m) {
    const n = (k, one) => `${k} ${one}${k === 1 ? "" : "s"}`;
    return [
        m.credit > 0 ? `Credit ${eur(m.credit)}` : "",
        m.giftCards.length ? n(m.giftCards.length, "gift card") : "",
        m.packages.length ? n(m.packages.length, "package") : "",
    ]
        .filter(Boolean)
        .join(" · ");
}
/**
 * What is left on a gift card, as a share of what it was worth (0–100), for its remaining bar. null when the
 * read did not say what it was worth (then no bar is drawn: a bar with no "of" would invent a figure).
 */
export function giftRemainingShare(g) {
    if (!(g.originalValue > 0))
        return null;
    const share = (Math.max(0, g.balance) / g.originalValue) * 100;
    return Math.round(Math.min(100, share) * 10) / 10;
}
/**
 * The gift cards the hero's figure counts (account-elevation, the "{n} gift cards" tile): this site's cards
 * (spendableHere, the same rule as walletTotal) that still hold money. Their total is exactly the gift-card part
 * of walletTotal, so the brand balance tile plus this tile add up to the big number.
 */
export function walletGiftCardsHere(m, siteBrand = "") {
    const family = referFamily(siteBrand);
    const live = m.giftCards.filter((g) => spendableHere(g, family) && g.balance > 0);
    return { count: live.length, total: Math.round(cardsTotal(live) * 100) / 100 };
}
/** A package that can still be used: no status from the server, or ACTIVE (packageActions' own rule). */
function packageLive(p) {
    return !p.status || p.status.toUpperCase() === "ACTIVE";
}
/**
 * Sessions left, summed across EVERY live package (BUILD-PLAN D6; Overview's strip used to count the first
 * package only). A package's own count comes first; a package that sent none counts its treatments' remaining
 * sessions. Expired or cancelled packages add nothing: their sessions cannot be booked.
 */
export function walletSessionsLeft(m) {
    let sum = 0;
    for (const p of m.packages) {
        if (!packageLive(p))
            continue;
        const left = p.sessionsLeft !== null ? p.sessionsLeft : p.treatments.reduce((s, t) => s + t.remaining, 0);
        sum += Math.max(0, Math.round(left));
    }
    return sum;
}
/**
 * One gift card as a keepsake (account-elevation): its brand (or "Gift card"), who it is from, the amount left
 * large, "of {original} · valid until {date}" in the kit's words, a remaining bar, the code. A referral reward
 * keeps its "Referral reward" tag; a spent card its "Spent" tag. Refer a friend lists its rewards with this too.
 */
export function giftCardHTML(g) {
    const spent = g.balance <= 0;
    const of = [
        g.originalValue > 0 ? `of ${eur(g.originalValue)}` : "",
        // Expiry is stated plainly rather than hidden. A member finding out at
        // the desk that a card expired last month is what this line prevents.
        g.expiresAt ? `valid until ${plainDate(g.expiresAt)}` : "",
    ]
        .filter(Boolean)
        .join(" · ");
    const label = `Gift card, ${eur(g.balance)} left` + (g.code ? `, code ${g.code}` : "");
    const share = giftRemainingShare(g);
    const tag = (words) => `<span class="cw-chip cw-chip--quiet cw-gift__tag">${words}</span>`;
    return (`<li class="cw-gift cw-keepsake cw-keepsake--card${spent ? " cw-gift--spent" : ""}" aria-label="${escapeHtml(label)}" ${M}>` +
        `<div class="cw-gift__top">` +
        `<span class="cw-gift__brand">${escapeHtml(g.brand || "Gift card")}</span>` +
        (spent
            ? tag("Spent")
            : g.referralReward
                ? tag("Referral reward")
                : g.from
                    ? `<span class="cw-gift__from">From ${escapeHtml(g.from)}</span>`
                    : "") +
        `</div>` +
        `<div class="cw-gift__money"><span class="cw-num cw-gift__balance">${escapeHtml(eur(g.balance))}</span>` +
        (of ? `<span class="cw-gift__of">${escapeHtml(of)}</span>` : "") +
        `</div>` +
        `<div class="cw-gift__foot">` +
        (share !== null ? miniBarHTML(share) : `<span class="cw-gift__spacer"></span>`) +
        (g.code ? `<span class="cw-gift__code">${escapeHtml(g.code)}</span>` : "") +
        `</div></li>`);
}
/**
 * The package's sessions as beads, one per session, spent ones hollow (filled = sessions left). More than 12
 * sessions would wrap into a wall, so it becomes one mini bar. The count in words sits beside it; the figure is
 * also the meter's accessible name.
 */
function packMeterHTML(left, total) {
    const safeTotal = Math.max(0, Math.round(total));
    const safeLeft = Math.min(safeTotal, Math.max(0, Math.round(left)));
    const label = `${safeLeft} of ${safeTotal} sessions left`;
    const drawn = safeTotal <= 12
        ? beadsHTML(safeLeft, safeTotal, 12)
        : miniBarHTML(safeTotal ? (safeLeft / safeTotal) * 100 : 0);
    return `<div class="cw-pack__meter${safeTotal > 12 ? " cw-pack__meter--bar" : ""}" role="img" aria-label="${escapeHtml(label)}">${drawn}</div>`;
}
/**
 * Pay now / Book now. The buttons carry only the package id; browser.ts reads
 * everything else from the model it painted, so nothing a member could edit in
 * the page decides what is charged or booked. Both are outlined (the approved
 * wallet: a page of objects, not of calls to action).
 */
function packageActionsHTML(p) {
    const a = packageActions(p);
    const id = escapeHtml(p.id);
    const name = escapeHtml(p.name);
    const pay = a.pay
        ? `<button type="button" class="cw-btn cw-btn--secondary cw-btn--sm" ` +
            `data-cw-action="package-pay" data-cw-package="${id}" aria-label="Pay ${escapeHtml(eur(p.amountDue))} for ${name}">Pay now</button>`
        : "";
    const book = a.book
        ? `<button type="button" class="cw-btn cw-btn--secondary cw-btn--sm" ` +
            `data-cw-action="package-book" data-cw-package="${id}" aria-label="Book a session of ${name}">Book now</button>`
        : "";
    return {
        hint: a.lockedUntilPaid ? `<p class="cw-pack__hint">Your next session unlocks once it's paid.</p>` : "",
        buttons: pay || book ? `<div class="cw-actions cw-pack__actions">${pay}${book}</div>` : "",
    };
}
function packageHTML(p) {
    const known = p.sessionsLeft !== null && p.sessionsTotal !== null && p.sessionsTotal > 0;
    const count = known
        ? `${p.sessionsLeft} of ${p.sessionsTotal} sessions left`
        : p.sessionsLeft !== null
            ? `${p.sessionsLeft} session${p.sessionsLeft === 1 ? "" : "s"} left`
            : "";
    const used = known && (p.sessionsLeft ?? 0) <= 0;
    const meta = [
        count ? `<b class="cw-pack__count">${escapeHtml(count)}</b>` : "",
        p.expiresAt ? `<span>Valid until ${escapeHtml(plainDate(p.expiresAt))}</span>` : "",
    ]
        .filter(Boolean)
        .join(" · ");
    const act = packageActionsHTML(p);
    return (`<li class="cw-pack cw-card" ${M}>` +
        `<div class="cw-pack__body">` +
        `<div class="cw-pack__head"><p class="cw-pack__name cw-t3">${escapeHtml(p.name)}</p>` +
        (used ? `<span class="cw-chip cw-chip--neutral">Used</span>` : "") +
        `</div>` +
        (known ? packMeterHTML(p.sessionsLeft ?? 0, p.sessionsTotal ?? 0) : "") +
        (meta ? `<p class="cw-sub cw-pack__meta">${meta}</p>` : "") +
        (p.amountDue > 0 ? `<p class="cw-pack__due">${iconSVG("pay", 18)}<span>${escapeHtml(eur(p.amountDue))} still to pay</span></p>` : "") +
        act.hint +
        `</div>` +
        act.buttons +
        `</li>`);
}
export function walletHTML(m, ctx = {}) {
    const slot = ctx.circleSlot ? CIRCLE_WALLET_SLOT : "";
    if (m.isEmpty) {
        return recordRoot("wallet", recordHero("Money", "Your wallet", { slim: true }) +
            slot +
            emptyHTML(GIFT_ICON, "No credit or gift cards yet", "Gift cards, treatment packages and account credit will appear here, ready to spend.", `<a class="cw-btn cw-btn--quiet" href="/gifts">Buy a gift card <span aria-hidden="true">→</span></a>`));
    }
    const total = walletTotal(m, ctx.siteBrand);
    const elsewhere = walletElsewhere(m, ctx.siteBrand);
    // The figure is money. A member holding only package sessions has no money
    // to show, and "€0.00" above four facials reads as a loss: then the hero
    // carries the title and the sessions tile alone.
    // Other brands' cards stay listed below, each under its brand; the figure only
    // counts what this site can take, and says how much more there is elsewhere.
    const money = total > 0 || m.credit > 0 || m.giftCards.length > 0;
    const figure = money
        ? bigFigureHTML(eur(total), "in balance and gift cards", "cw-balance") +
            (elsewhere > 0
                ? `<p class="cw-fine cw-balance__elsewhere" ${M}>` +
                    `${escapeHtml(`${eur(elsewhere)} more on gift cards for other Carisma brands`)}</p>`
                : "")
        : "";
    // The three tiles: only for what she has. Balance + gift cards add up to the figure above.
    const here = walletGiftCardsHere(m, ctx.siteBrand);
    const sessions = walletSessionsLeft(m);
    const short = brandShort(ctx.siteBrand);
    const tiles = [
        m.credit > 0 ? statHTML(short ? `${short} balance` : "Credit", eur(m.credit)) : "",
        here.count ? statHTML(`${here.count} gift card${here.count === 1 ? "" : "s"}`, eur(here.total)) : "",
        sessions > 0 ? statHTML("Sessions left", String(sessions)) : "",
    ].filter(Boolean);
    const hero = recordHero("Money", "Your wallet", {
        extraHTML: figure,
        sideHTML: tiles.length ? statsHTML(tiles) : "",
    });
    const gifts = m.giftCards.length
        ? sectionHTML("Gift cards", `<ul class="cw-gifts" tabindex="0" role="list" aria-label="Gift cards">${m.giftCards.map(giftCardHTML).join("")}</ul>`, { count: m.giftCards.length, cls: "cw-rise" })
        : "";
    const packs = m.packages.length
        ? sectionHTML("Packages", `<ul class="cw-packs" role="list">${m.packages.map(packageHTML).join("")}</ul>`, {
            count: m.packages.length,
            cls: "cw-rise",
        })
        : "";
    return recordRoot("wallet", hero + slot + gifts + packs);
}
function statementLine(l) {
    return {
        description: str(l.description) || "Carisma",
        kind: str(l.kind),
        amountDue: num(l.amountDue),
        amountPaid: num(l.amountPaid),
        total: num(l.total),
        when: str(firstOf(l, ["dueAt", "occurredAt"])),
        appointmentId: str(l.appointmentId) || null,
        receiptUrl: str(firstOf(l, ["receiptUrl", "invoiceUrl"])) || null,
        id: str(l.id),
        status: str(l.status).toUpperCase(),
    };
}
function whenMs(l) {
    const ms = Date.parse(l.when);
    return Number.isFinite(ms) ? ms : 0;
}
export function buildStatementModel(body) {
    const inner = unwrap(body);
    const o = (inner && typeof inner === "object" ? inner : {});
    const due = rows(o.due).map(statementLine).filter((l) => l.amountDue > 0);
    const history = rows(o.history)
        .map(statementLine)
        .sort((a, b) => whenMs(b) - whenMs(a));
    // The server's own total wins; the sum is only for a body that left it out.
    const sum = due.reduce((s, l) => s + l.amountDue, 0);
    const totalDue = num(o.totalDue) > 0 ? num(o.totalDue) : Math.round(sum * 100) / 100;
    return { totalDue, due: due.sort((a, b) => whenMs(a) - whenMs(b)), history };
}
function kindLabel(kind) {
    switch (kind) {
        case "appointment_balance":
            return "Visit";
        case "cancellation_fee":
        case "no_show_fee":
            return "Fee";
        case "membership_invoice":
            return "Membership";
        case "package":
        case "package_balance":
        case "package_invoice":
            return "Package";
        case "gift_card":
            return "Gift card";
        default:
            return "";
    }
}
function lineTitle(l) {
    const text = escapeHtml(l.description);
    return l.appointmentId
        ? `<a class="cw-ledger__link" href="/account/bookings/${encodeURIComponent(l.appointmentId)}">${text}</a>`
        : text;
}
const UUID_RE = /^[0-9a-fA-F-]{36}$/;
/** Invoice statuses that can never take money: nothing left to settle, or not issued yet. */
const INVOICE_UNPAYABLE = new Set(["PAID", "VOID", "VOIDED", "DRAFT", "UNCOLLECTIBLE", "WRITTEN_OFF", "CANCELLED"]);
/**
 * What online payment a due line can take, or null for "Pay at the desk".
 *
 * A booking settles through its own pay-balance door. A package balance and a
 * membership invoice each have a member door of their own (hosted Stripe
 * Checkout, amount minted by the server from the record), so they offer
 * Pay now too. The server stays the judge: a package sold whole, or an invoice
 * parked on a card challenge, is refused there with a sentence the page shows.
 */
export function statementPayTarget(l, opts = {}) {
    if (l.amountDue <= 0)
        return null;
    if (l.appointmentId)
        return { kind: "appointment", id: l.appointmentId };
    if (!UUID_RE.test(l.id))
        return null;
    if (l.kind === "package_balance" || l.kind === "package")
        return { kind: "package", id: l.id };
    if (l.kind === "membership_invoice" && opts.invoicePay === true && !INVOICE_UNPAYABLE.has(l.status)) {
        return { kind: "invoice", id: l.id };
    }
    return null;
}
function dueRowHTML(l, single, ctx = {}) {
    const meta = [
        kindLabel(l.kind),
        l.amountPaid > 0 ? `${eur(l.amountPaid)} paid so far` : "",
        l.when ? plainDate(l.when) : "",
    ]
        .filter(Boolean)
        .join(" · ");
    const amount = eur(l.amountDue);
    // Each line settles through its own door (see statementPayTarget). A line
    // with none (a fee with no booking, an invoice not issued) is settled at
    // the desk, and says so.
    const target = statementPayTarget(l, ctx);
    const btnClass = `cw-btn ${single ? "cw-btn--primary" : "cw-btn--secondary"} cw-btn--sm cw-ledger__pay`;
    const label = escapeHtml(`Pay ${amount} for ${l.description}`);
    const action = !target
        ? `<span class="cw-ledger__desk">Pay at the desk</span>`
        : target.kind === "appointment"
            ? `<button type="button" class="${btnClass}" data-cw-action="pay" data-cw-appt="${escapeHtml(target.id)}" ` +
                `aria-label="${label}">Pay ${escapeHtml(amount)}</button>`
            : `<button type="button" class="${btnClass}" data-cw-action="statement-pay" data-cw-pay-kind="${target.kind}" ` +
                `data-cw-pay-id="${escapeHtml(target.id)}" aria-label="${label}">Pay now</button>`;
    return rowHTML({
        leadHTML: dateTileHTML(dateTileParts(l.when)),
        titleHTML: lineTitle(l),
        subHTML: meta ? escapeHtml(meta) : "",
        actionsHTML: amountHTML(amount) + action,
        cls: "cw-ledger__row cw-ledger__row--due",
        attrs: `role="listitem" ${M}`,
    });
}
function historyRowHTML(l) {
    const meta = [kindLabel(l.kind), l.when ? plainDate(l.when) : ""].filter(Boolean).join(" · ");
    const receipt = l.receiptUrl
        ? `<a class="cw-btn cw-btn--quiet cw-ledger__receipt" href="${escapeHtml(l.receiptUrl)}" target="_blank" rel="noreferrer">Receipt</a>`
        : "";
    return rowHTML({
        leadHTML: dateTileHTML(dateTileParts(l.when), { past: true }),
        titleHTML: lineTitle(l),
        subHTML: meta ? escapeHtml(meta) : "",
        actionsHTML: amountHTML(eur(l.amountPaid || l.total)) + receipt,
        keep: true,
        cls: "cw-ledger__row",
        attrs: `role="listitem" ${M}`,
    });
}
export function statementHTML(m, ctx = {}) {
    const owed = m.due.length > 0 && m.totalDue > 0;
    const payable = m.due.filter((l) => statementPayTarget(l, ctx) !== null).length;
    const items = `${m.due.length} item${m.due.length === 1 ? "" : "s"}`;
    // The hero: what she owes as the figure (the kit's "to pay" and its line), or the kit's settled sentence.
    const hero = owed
        ? recordHero("Money", "Your payments", {
            slim: true,
            extraHTML: bigFigureHTML(eur(m.totalDue), escapeHtml(`to pay · ${items} · Prices include VAT`), "cw-owed"),
        })
        : recordHero("Money", "Your payments", {
            slim: true,
            subHTML: `<span class="cw-settled-line"><b>You're all settled.</b> ` +
                `${m.history.length ? "Nothing to pay right now." : "Nothing to pay. Receipts collect here after your visits."}</span>`,
        });
    // Never a combined pay button: each booking settles on its own, so each row
    // carries its own Pay. The one owed row is the page's primary; with two,
    // neither outranks the other.
    const dueList = owed
        ? sectionHTML("To pay", `<div class="cw-needcard cw-ledger cw-ledger--due" role="list">${m.due.map((l) => dueRowHTML(l, payable === 1, ctx)).join("")}</div>`, { count: m.due.length, cls: "cw-rise" })
        : "";
    const groups = [];
    for (const l of m.history) {
        const mo = monthOf(l.when);
        const g = groups.find((x) => x.key === mo.key);
        if (g)
            g.lines.push(l);
        else
            groups.push({ ...mo, lines: [l] });
    }
    const history = groups.length
        ? sectionHTML("History", groups
            .map((g) => `<div class="cw-ledger__group"><h3 class="cw-label cw-ledger__month">${escapeHtml(g.label)}</h3>` +
            rowsHTML(g.lines.map(historyRowHTML), `role="list"`) +
            `</div>`)
            .join(""), { cls: "cw-rise" })
        : "";
    return recordRoot("payments", hero + dueList + history);
}
export function buildDocumentsModel(body) {
    return rows(body).map((d) => ({
        id: str(d.id),
        name: str(d.name) || str(d.originalName) || "Document",
        caption: str(d.caption) || null,
        url: str(d.url) || null,
        uploadedAt: str(d.uploadedAt),
        category: str(d.category).toLowerCase(),
        mimeType: str(firstOf(d, ["mimeType", "contentType"])).toLowerCase(),
        isImage: d.isImage === true,
    }));
}
/** "Laser consent form.pdf" → "Laser consent form". A name that is only an extension keeps it. */
export function documentTitle(name) {
    const stripped = name.replace(/\.(pdf|jpe?g|png|heic|webp|gif|docx?|txt)$/i, "").trim();
    return stripped || name;
}
/** The two-to-four letters on the file tile. */
function fileKind(d) {
    if (d.isImage || d.mimeType.startsWith("image/") || /\.(jpe?g|png|heic|webp|gif)$/i.test(d.name))
        return "IMG";
    if (d.mimeType === "application/pdf" || /\.pdf$/i.test(d.name))
        return "PDF";
    if (/word|\.docx?$/i.test(d.mimeType + d.name))
        return "DOC";
    return "FILE";
}
function docType(d) {
    if (d.category === "consent")
        return "Consent form";
    if (d.category === "aftercare")
        return "Aftercare guide";
    if (d.category === "prescription")
        return "Prescription";
    if (d.category === "invoice" || d.category === "receipt")
        return "Receipt";
    return d.caption || "";
}
export function documentsHTML(docs) {
    if (!docs.length) {
        return recordRoot("documents", recordHero("You", "Your documents", { slim: true }) +
            emptyHTML(DOC_ICON, "No documents yet", "Consent forms and aftercare guides will appear here after your visit."));
    }
    const sorted = [...docs].sort((a, b) => (Date.parse(b.uploadedAt) || 0) - (Date.parse(a.uploadedAt) || 0));
    const rowsHtml = sorted.map((d) => {
        const title = documentTitle(d.name);
        // Date · type · the file's kind ("29 Nov 2026 · Consent form · PDF").
        const meta = [d.uploadedAt ? plainDate(d.uploadedAt) : "", docType(d), fileKind(d)].filter(Boolean).join(" · ");
        // The link is a 5-minute presign minted for this read. `rel=noreferrer`
        // so the signature never travels in a Referer header.
        const open = d.url
            ? `<a class="cw-btn cw-btn--secondary cw-btn--sm cw-doc__open" href="${escapeHtml(d.url)}" target="_blank" rel="noreferrer">` +
                `View<span class="cw-vh"> ${escapeHtml(title)} (opens in a new tab)</span> <span class="cw-doc__ext" aria-hidden="true">↗</span></a>`
            : `<span class="cw-doc__desk">Ask at the desk</span>`;
        return rowHTML({
            leadHTML: iconTileHTML("doc"),
            titleHTML: `<span class="cw-doc__title">${escapeHtml(title)}</span>`,
            subHTML: meta ? escapeHtml(meta) : "",
            actionsHTML: open,
            keep: true,
            cls: "cw-docrow",
            attrs: `role="listitem" ${M}`,
        });
    });
    const n = sorted.length;
    return recordRoot("documents", recordHero("You", "Your documents", { slim: true, subHTML: escapeHtml(`${n} document${n === 1 ? "" : "s"}`) }) +
        `<section class="cw-section cw-rise">${rowsHTML(rowsHtml, `role="list"`)}</section>`);
}
export function buildMembershipModel(body) {
    const inner = unwrap(body);
    const list = rows(body);
    const o = (list[0] ?? (inner && typeof inner === "object" ? inner : {}));
    const plan = (o.membership && typeof o.membership === "object" ? o.membership : {});
    const status = str(firstOf(o, ["status", "state"])).toUpperCase();
    const planName = str(firstOf(plan, ["name"])) || str(firstOf(o, ["planName", "planNameSnapshot"]));
    const hasMembership = Boolean(planName || status);
    return {
        hasMembership,
        planName: planName || "Membership",
        status,
        price: num(firstOf(o, ["price", "chosenAmount", "priceSnapshot", "monthlyAmount"])),
        nextChargeAt: str(firstOf(o, ["nextBillingAt", "nextChargeAt", "currentPeriodEnd"])) || null,
        storedValue: num(firstOf(o, ["storedValue", "balance", "creditBalance"])),
        id: str(o.id) || null,
        // Members cannot pause or resume themselves: CarismaSoft refuses both with
        // 403 MEMBER_PAUSE_CLOSED (only the desk may freeze, from the next bill,
        // with a reason). Offering the button only to be refused is worse than
        // pointing at the team, so both stay off until the server reopens them.
        canPause: false,
        canResume: false,
    };
}
function membershipChip(status) {
    switch (status) {
        case "ACTIVE":
            return { label: "Active", tone: "ok" };
        case "PAUSED":
        case "SUSPENDED":
            return { label: "Paused", tone: "neutral" };
        case "PAST_DUE":
        case "UNPAID":
            return { label: "Payment due", tone: "warn" };
        case "CANCELLED":
        case "CANCELED":
        case "EXPIRED":
            return { label: status === "EXPIRED" ? "Ended" : "Cancelled", tone: "bad" };
        default:
            return { label: status ? status.charAt(0) + status.slice(1).toLowerCase() : "", tone: "neutral" };
    }
}
export function membershipHTML(m, ctx = {}) {
    if (!m.hasMembership) {
        return recordRoot("membership", recordHero("Money", "Your membership", { slim: true }) +
            emptyHTML(CARD_ICON, "You're not a member yet", "See what membership includes, and what it costs each month.", `<a class="cw-btn cw-btn--secondary" href="/membership">See membership</a>`));
    }
    const chip = membershipChip(m.status);
    const paused = m.status === "PAUSED" || m.status === "SUSPENDED";
    const name = (ctx.memberName || "").trim();
    const brand = (ctx.siteBrand || "").trim();
    // The membership drawn as a card object: brand + status, the plan, the member, the price and its period.
    const card = `<div class="cw-mcard" role="group" aria-label="${escapeHtml(`${m.planName}${chip.label ? `, ${chip.label}` : ""}`)}" ${M}>` +
        `<div class="cw-mcard__top">` +
        `<span class="cw-mcard__brand">${escapeHtml(brand)}</span>` +
        (chip.label ? `<span class="cw-mcard__chip cw-mcard__chip--${chip.tone}">${escapeHtml(chip.label)}</span>` : "") +
        `</div>` +
        `<div class="cw-mcard__mid"><p class="cw-mcard__plan">${escapeHtml(m.planName)}</p>` +
        `<p class="cw-mcard__label">${escapeHtml(name || "Member")}</p></div>` +
        (m.price > 0
            ? `<p class="cw-mcard__price"><span class="cw-mcard__amount">${escapeHtml(eur(m.price))}</span> <span>a month</span></p>`
            : `<span></span>`) +
        `</div>`;
    const hero = recordHero("Money", "Your membership", {
        subHTML: escapeHtml(m.planName + (chip.label ? ` · ${chip.label.toLowerCase()}` : "")),
        sideHTML: card,
    });
    const facts = dlHTML([
        { label: "Monthly", valueHTML: escapeHtml(m.price > 0 ? eur(m.price) : "—") },
        { label: "Next payment", valueHTML: escapeHtml(paused ? "Paused" : m.nextChargeAt ? plainDate(m.nextChargeAt) : "—") },
        { label: "Balance", valueHTML: escapeHtml(eur(m.storedValue)) },
    ]);
    // Pause / Resume and their confirm sheet (browser.ts) stay wired, but buildMembershipModel never offers
    // them today (canPause / canResume are false: the server refuses members). Restyled to match if switched on.
    const btn = (action, label) => `<button type="button" class="cw-btn cw-btn--secondary" data-cw-action="${action}" ` +
        `data-cw-membership="${escapeHtml(m.id ?? "")}">${escapeHtml(label)}</button>`;
    const controls = m.id && (m.canPause || m.canResume)
        ? `<div class="cw-mctl__do">` +
            (m.canPause
                ? `<div class="cw-actions">${btn("membership-pause", "Pause membership")}</div>` +
                    `<p class="cw-fine cw-mctl__note">Pausing stops your monthly payments until you resume. Your balance stays on your account.</p>`
                : `<div class="cw-actions">${btn("membership-resume", "Resume membership")}</div>` +
                    `<p class="cw-fine cw-mctl__note">Your membership is paused. Resuming restarts your monthly payments.</p>`) +
            `</div>`
        : "";
    // Pausing, cancelling and changing the card are deliberately NOT buttons
    // here. The card is an identity-origin act (the brand proxy forbids it);
    // pausing is desk-only on the server; cancelling a membership is a
    // conversation we would rather have than lose silently.
    const tel = (ctx.contactPhone || "").replace(/\s+/g, "");
    const rest = `<div class="cw-note cw-mnote">${iconSVG("phone", 16)}<span>` +
        `To ${paused ? "resume" : "pause"} or cancel your membership, or to change the card that pays for it, speak to the team` +
        (tel ? ` on <a class="cw-link" href="tel:${escapeHtml(tel)}">${escapeHtml(phoneLabel(tel))}</a>` : "") +
        `.</span></div>`;
    return recordRoot("membership", hero + `<section class="cw-card cw-mctl cw-rise">${facts}${controls}${rest}</section>`);
}
/* ── Refer a friend: in ./refer.ts (WP1 move), re-exported so every import keeps working ── */
export { buildReferModel, referFamily, referHTML, referShareText } from "./refer.js";
//# sourceMappingURL=records.js.map