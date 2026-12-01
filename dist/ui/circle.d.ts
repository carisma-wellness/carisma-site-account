import { summaryOf, type CircleBrand, type CircleLeftModel, type CircleLevelRule, type CircleLevelView, type CircleModel, type CircleSummary, type CircleSummaryState } from "./circleCore.js";
import { type CirclePerks } from "./circlePerks.js";
import { type CircleReward, type CircleRewardArt, type CircleRewardPhoto } from "./circleFeatured.js";
export * from "./circleCore.js";
export { asGemKey, circleMarkSVG, jewelSlotHTML, jewelStillHTML, LIVE_JEWEL_FROM_PX, progressFraction, CIRCLE_GEM_KEYS, type CircleGemKey } from "./circleMark.js";
export { benefitsList, circleTrackHTML, liftPct, nextPerksOf, ownPerksOf, paidLineText, unlockLineText, unlocksList, type TrackInput, type TrackOptions, } from "./circleTrack.js";
export { actionValueText, circleWaysCardsHTML, circleWaysHTML, instagramLinkHTML, waysSummaryText } from "./circleWays.js";
export { circlePerksHTML, readCirclePerks, spaDaysText, type CirclePerks, type CirclePerkUpcoming } from "./circlePerks.js";
export { circleNowRowHTML, circleRewardCardsHTML, circleRewardsHTML, REWARDS_FOOT, rewardMinutesText, rewardNameText, rewardProgressPct, nextRewardText, readCircleRewards, rewardGroups, rewardPriceText, rewardTitle, type CircleReward, type CircleRewardArt, type CircleRewardPhoto, } from "./circleFeatured.js";
/** Same literal as panel.ts ACCOUNT_DETAILS_HREF (not imported: panel.ts imports this module). */
export declare const REJOIN_LABEL = "Rejoin Carisma Circle";
/**
 * The rejoin sentence WITHOUT a level name ("the first level"), for a site that cannot read the public status.
 * Every left state draws `rejoinNoteText(firstLevelLabel)` instead, inside `[data-cw-circle-rejoin-note]`, and
 * the browser puts the API's first-level label in ("Level 1 · Pearl", R5.1) as soon as the host hands it over.
 */
export declare const REJOIN_NOTE: string;
/** What a site may hand the Circle builders. */
export interface CircleExtras {
    /** Where every "Terms" points (default CIRCLE_TERMS_HREF; null = no link). */
    termsHref?: string | null;
    /** Photos and booking links per featured service id. */
    art?: CircleRewardArt;
    /** Poster stills for the jewel slots (`/circle/jewel/v1/<gem>-<kind>.webp`). */
    poster?: ((gem: string, kind: "small" | "full" | "icon") => string) | null;
    /** Where "Book a visit" / "Book it" go on this brand. */
    bookHref?: string;
    spaDayHref?: string | null;
    /** ADDENDUM X3/KIT-3: the site's own photo for a featured service (then the API's `imageUrl`). */
    photo?: CircleRewardPhoto;
    /** The API's first-level label ("Level 1 · Pearl") for the rejoin sentence; "" = "the first level". */
    firstLevelLabel?: string;
    /**
     * ADDENDUM KIT-6: the WhatsApp row of "Offers and reminders" (default true). Carisma Slimming passes false: its
     * WhatsApp number is locked by Meta, so its Credit & rewards page carries no WhatsApp switch.
     */
    whatsappPref?: boolean;
    /** The clock for the ending-soon window (W-2); `Date.now()` when absent (tests pin it). */
    now?: number;
}
/**
 * W-2 (ADDENDUM X4 + X5): the line directly under the balance. Inside the LAST expiry notice window (the API's
 * `rules.endingSoonDays`, else 14 days) while her birthday credit is the part that ends first, the X5 sentence
 * ("Your €20.00 birthday credit ends Mon 7 Dec. Use it on a treatment before then."); otherwise the dated part
 * ("€20.00 of it until Mon 7 Dec"). Never both: one figure, said once. The Hero's next step and its button stay the
 * design's (`CK.hero`: the gap / a level on its way; "See my Carisma credit" when affordable).
 */
export declare function underBalanceText(m: {
    pointsExpireKind: string;
    datedEnds: {
        at: string;
        points: number;
    } | null;
    pointsPerEuro: number;
    endingSoonDays?: number | null;
}, now?: number): {
    text: string;
    ending: boolean;
};
/**
 * The header chip for a signed-in member: her jewel as its STILL image (C4a, CEO 20 Nov: under 44 px a jewel is
 * the still, never the live 3D; W-9) and the balance in euros ("€72.40"). Without a poster (`x.poster`) the flat
 * mark, as before. The live jewel opens in the account menu, so three.js never loads on a page just because the
 * header is there (surfaces §9 Q2 default).
 */
export declare function circleChipHTML(s: CircleSummary | null, x?: CircleExtras): string;
/** The chip's spoken label (`CK.chip`'s aria): "Carisma credit €84.30, Level 3 · Ruby" (no figure below zero). */
export declare function circleChipLabel(s: Pick<CircleSummary, "belowZero" | "creditCents" | "level">): string;
export interface PanelCircleExtras extends CircleExtras {
    /** "Level 4 · Diamond unlocks …" (from the member read, filled after the menu opens). */
    unlockLine?: string;
    /** The featured read, for the "Yours now" row. */
    rewards?: CircleReward[] | null;
}
/**
 * The menu's Circle block: her jewel beside level, balance and reading; the
 * compact level track with the one-line unlock; what her points buy now (with
 * its photo); ONE button. "" for null. Left / minor states have their own
 * builders below.
 */
export declare function circlePanelRowHTML(s: CircleSummary | null, x?: PanelCircleExtras): string;
/** The menu block for a member who left: the date and Rejoin, nothing else. "" when null. */
export declare function circlePanelLeftHTML(l: CircleLeftModel | null, firstLevelLabel?: string): string;
/** R5.4: under the minimum age, one line and nothing else. */
export declare function circlePanelMinorHTML(minor: {
    minAge: number | null;
} | null): string;
/** The whole menu block for one summary state. */
export declare function circlePanelStateHTML(st: CircleSummaryState | null, x?: PanelCircleExtras): string;
/** "You left Carisma Circle on 14 November 2026" (Malta date; no date when the server gave none). */
export declare function leftText(l: CircleLeftModel): string;
/** The Overview card for a member who left: the same head as the live card, the date and Rejoin. "" when null. */
export declare function circleOverviewLeftHTML(l: CircleLeftModel | null, firstLevelLabel?: string): string;
/** R5.4 on the account: one line, nothing else. */
export declare function circleOverviewMinorHTML(minor: {
    minAge: number | null;
} | null): string;
/** The server's own sentence for a booked visit that takes her up a level, or "" (never one the kit writes). */
export declare function circleOnItsWayText(m: {
    levelOnItsWay: {
        sentence: string;
    } | null;
    nextLevel: unknown;
}): string;
/**
 * Under "Good evening, Maria": "Level 3 · Ruby · Member since 2024 · CC 0042 1187". "Member since" only from the
 * API's `member.since` (BE-e; absent → left out), the number only when she has one. "" for null.
 */
export declare function circleMemberLineText(m: CircleModel | null): string;
/**
 * The Overview hero's fact pills (account-elevation WP4, the approved canvas's `facts`): her small still jewel +
 * "Level 3 · Ruby", "Member since 2024", and her member number (a link to Credit & rewards, where the number lives).
 * The same words as `circleMemberLineText`, one pill each. `poster` = the site's still (`opts.circlePoster`); without
 * it the flat mark. "" for null.
 */
export declare function circleMemberLineHTML(m: CircleModel | null, poster?: ((gem: string, kind: "small" | "full" | "icon") => string) | null): string;
/**
 * The Hero: jewel 240, level, balance, reading, what ends first, ONE next step,
 * ONE action, conditions. `say` replaces the next step (the thank-you page's
 * gain sentence); `conditions: "earned"` on an earned moment.
 */
export declare function circleHeroHTML(m: CircleModel | null, x?: CircleExtras & {
    say?: string;
    conditions?: "earned" | "spend";
    action?: {
        label: string;
        href: string;
    } | false;
}): string;
export declare function circleLadderHTML(levels: CircleLevelRule[], current: CircleLevelView | null, pointsPerEuro: number, x?: CircleExtras & {
    earnPerEuro?: number;
}): string;
export interface CircleActivityItem {
    id: string;
    at: string;
    day: string;
    type: string;
    brand: string;
    label: string;
    points: number;
    cents: number;
    status: string;
    expiresAt: string | null;
}
export declare function readCircleActivity(body: unknown, pointsPerEuro?: number): {
    items: CircleActivityItem[];
    nextCursor: string | null;
} | null;
/**
 * Activity rows (account-elevation WP4: the canvas's ledger rows): the label, "day · brand" under it, the state as a
 * chip, then the amount over its points. `[data-cw-circle-activity]` is the list "Show more" appends these to.
 */
export declare function circleActivityRowsHTML(items: CircleActivityItem[]): string;
export declare function circleActivityHTML(m: CircleModel, activity: {
    items: CircleActivityItem[];
    nextCursor: string | null;
} | null, opts?: {
    limit?: number;
    moreHref?: string;
}): string;
/**
 * Board 10's right column, shared by the Overview and Credit and rewards (W-16, KIT-2: "Hero, 'Your level', …"):
 * the eyebrow "Your next level" ("Your level" at the top), the level track with what the next level unlocks (and its
 * hatched "on its way" end from the API's lift, W-4), a box "Your Level 3 · Ruby benefits" (live perks only, X2) kept
 * "until 31 Dec 2027" for Levels 2–4, then "See all five levels" (`levelsHref`; on Credit and rewards the ladder is
 * on the same page, so `#levels`). Kept for hosts and tests; the rebuilt account pages draw the journey and the
 * Overview card below instead.
 */
export declare function circleLevelColumnHTML(m: CircleModel, x?: CircleExtras & {
    levelsHref?: string;
}): string;
/**
 * The account's small level track (the Overview card; account-elevation WP4): her still jewel, the bead path filled
 * to her progress (the hatched "on its way" end from the API's lift, W-4), the next stone; under it "€640 of €1,000
 * paid this year" and the next level's name. At the top level the path runs full and there is no next stone. The
 * shared `circleTrackHTML` (menu, pay step, thank-you) is not touched.
 */
export declare function circleAccountTrackHTML(m: CircleModel, x?: CircleExtras): string;
/**
 * Overview's Circle card (account-elevation WP4, the approved canvas's `p_home` card): the "Carisma Circle" head with
 * its link to Credit & rewards; her jewel beside her level, the balance, the reading and the dated line; the small
 * track to the next stone; what the next level unlocks; the conditions with Terms and "See all five levels". The long
 * lists (what credit buys, ways to earn, activity) live on Credit & rewards only. "" for null.
 */
export declare function circleOverviewHTML(m: CircleModel | null, x?: CircleExtras & {
    rewards?: CircleReward[] | null;
    activity?: {
        items: CircleActivityItem[];
        nextCursor: string | null;
    } | null;
    /** The public status's retail boost (kept for hosts that pass it; the Overview no longer draws ways to earn). */
    retailBoostPct?: number | null;
}): string;
/**
 * Carisma credit as its own card in the Wallet (account-elevation WP4, the canvas's `p_wallet` card), NOT added to
 * "Available to spend" (points pay one whole treatment, never part of a bill): her small jewel, "Carisma credit", the
 * balance, the reading, the conditions with Terms, and the link to Credit & rewards (the hooked link). "" when null.
 */
export declare function circleWalletLineHTML(m: CircleModel | null, x?: CircleExtras): string;
/** The one quiet line under the Wallet button: the card identifies her; it never pays. */
export declare const CIRCLE_CARD_LINE = "Your card shows the desk who you are. Paying with points at the desk needs the code in the Carisma app.";
/**
 * Which Wallet this browser may offer: "apple" on an iPhone or iPad in Safari, "google" on Android in Chrome,
 * null everywhere else (never on a desktop browser, ADDENDUM KIT-4). `touchPoints` tells iPadOS (which reports
 * a Mac) from a Mac.
 */
export declare function circleWalletPlatform(ua: string, touchPoints?: number): "apple" | "google" | null;
/**
 * `GET /client/wallet/availability` → the Circle card per platform (`circle: {apple, google}`, ADD-W4). Any
 * other shape — the old `{apple, google}` with no `circle`, an error, garbage — is "no".
 */
export declare function readCircleWalletAvailability(body: unknown): {
    apple: boolean;
    google: boolean;
};
/** The "Your card" block for one platform. Its button is bound by browser.ts (`data-cw-circle-wallet`). */
export declare function circleCardBlockHTML(which: "apple" | "google"): string;
export interface CircleViewInput extends CircleExtras {
    me: CircleModel;
    activity: {
        items: CircleActivityItem[];
        nextCursor: string | null;
    } | null;
    rewards: CircleReward[] | null;
    perks?: CirclePerks | null;
    /** The member's "Offers and reminders" answer (null = the box is not drawn). */
    prefs?: CirclePrefs | null;
    /** The public status's retail boost (the "Spa products" card); unknown → no card until the host fills it. */
    retailBoostPct?: number | null;
}
/**
 * Credit & rewards' hero band (account-elevation WP4, the canvas's `p_rewards` top): her jewel large on a soft glow
 * (the side column, first), "Carisma Circle · Level 3 · Ruby", the page's h1, the balance as the big number with the
 * reading, the dated / on-the-way / paused lines as fact pills, the review hold, the kit's ONE action (its label and
 * target), the quiet link to the Wallet, the conditions with Terms. Every state keeps the Hero's sentences (the
 * shared `circleHeroHTML`, used by the thank-you page, is not touched).
 */
export declare function circleRewardsHeroHTML(m: CircleModel, x?: CircleExtras): string;
/**
 * Where the journey's path is filled to, in percent of the path (first stone → last stone): her own stone's place
 * plus her progress to the next one; 100 at the top level. `index` = her level's place in the API's table (0 =
 * Level 1). Unit-tested: five levels, Level 3 at 42% → 60.5.
 */
export declare function journeyFillPct(count: number, index: number, progressBp: number, top: boolean): number;
/**
 * The level journey (account-elevation WP4; id `levels`, replacing "All five levels" and the small next-level
 * card): "Your next level" with the kit's "… more this year to reach …" sentence (or the server's "on its way"
 * sentence) and "… of … paid this year"; five stones standing above one path (hers large and marked "You are here",
 * the next marked "Next", later ones dimmed), a node under each, the path filled to her progress, each stone with the
 * kit's level name, threshold and rate; then what the next level unlocks and her level's benefits with the perks
 * merged in; then "Your level counts …". At the top level the journey is complete and nothing says "Next". On a phone
 * the journey runs down the page. "" without the API's level table.
 */
export declare function circleJourneyHTML(m: CircleModel, x?: CircleExtras & {
    perks?: CirclePerks | null;
}): string;
/** The whole Credit & rewards page body. "" when the member read is null. */
export declare function circleViewHTML(input: CircleViewInput | null): string;
/** The Credit & rewards page for a member who left: the date, Rejoin, then "Offers and reminders". */
export declare function circleLeftViewHTML(input: {
    left: CircleLeftModel;
    prefs?: CirclePrefs | null;
    firstLevelLabel?: string;
    whatsappPref?: boolean;
} | null): string;
/** R5.4: the Credit & rewards page under the minimum age: one line. */
export declare function circleMinorViewHTML(minor: {
    minAge: number | null;
} | null): string;
/** GET /client/loyalty/leave, read for the confirm sheet. */
export type LeavePreview = {
    kind: "preview";
    points: number;
    cents: number;
    warning: string;
} | {
    kind: "left";
    left: CircleLeftModel;
};
export declare function readLeavePreview(body: unknown, pointsPerEuro?: number): LeavePreview | null;
export declare function leaveSheetBodyHTML(p: LeavePreview | null, state: "loading" | "ready" | "failed", alert?: string): string;
export declare function leaveSheetFootHTML(p: LeavePreview | null, busy?: boolean): string;
/** POST /client/loyalty/rejoin answered: the member is in again (or never left). */
export declare function readRejoined(body: unknown): boolean;
/** The two consent sentences, word for word. One box per channel; never pre-ticked, never rewarded. */
export declare const OFFERS_EMAIL_SENTENCE = "Email me offers and reminders from Carisma Spa, Carisma Aesthetics and Carisma Slimming.";
export declare const OFFERS_WHATSAPP_SENTENCE = "Send me offers and reminders on WhatsApp from Carisma Spa, Carisma Aesthetics and Carisma Slimming.";
export type OffersChannel = "email" | "whatsapp";
export interface CirclePrefsBrand {
    brandId: string;
    name: string;
    offersEmail: boolean;
    offersWhatsapp: boolean;
    canEmail: boolean;
    canWhatsapp: boolean;
}
export interface CirclePrefs {
    left: boolean;
    brands: CirclePrefsBrand[];
}
export declare function readCirclePrefs(body: unknown): CirclePrefs | null;
export declare function offersState(p: CirclePrefs, channel: OffersChannel): {
    state: "on" | "off" | "mixed";
    onFor: string[];
};
export declare function offersErrorText(code: string): string;
export declare function offersSavedText(p: CirclePrefs, channel: OffersChannel): string;
/**
 * "Offers and reminders". `opts.whatsapp: false` (ADDENDUM KIT-6, `circleWhatsappPref`) leaves the WhatsApp box out
 * (the Slimming WhatsApp number is locked by Meta); the default draws both boxes, as before.
 */
export declare function circlePrefsHTML(p: CirclePrefs | null, msg?: {
    text: string;
    tone: "ok" | "bad";
} | null, busy?: boolean, opts?: {
    whatsapp?: boolean;
}): string;
export declare function circlePrefsSlotHTML(p: CirclePrefs | null, opts?: {
    whatsapp?: boolean;
}): string;
export interface CreditMomentInput {
    /** What THIS bill gives, in cents and points (the server's figures). */
    earnedCents: number;
    earnedPoints?: number;
    /**
     * The signed-in member's own read. `null` for a guest: a guest page never
     * carries a balance (a guest checkout can name anyone's email).
     */
    member: CircleModel | null;
    /** The switched-on brands (from the member read, or the public status for a guest). */
    brands?: CircleBrand[];
    /** The booking has a line that never earns (a medical / excluded treatment). */
    hasExcludedLine: boolean;
    /** A line was paid with points: that booking earns nothing on it. */
    paidWithPoints?: {
        points: number;
    } | null;
    /** Booked, not paid yet ("on its way", never "received"). */
    unpaid?: boolean;
    /** The programme's rate (the API's `rules.pointsPerEuro`), for a figure sent without its points. */
    pointsPerEuro?: number;
    /**
     * W-1: what she still needs for her FIRST reward (`firstRewardGapCents` of her own read and the featured read);
     * above 0, a member's moment is board 02's one quiet line instead of the panel. 0 / absent: the panel as before.
     */
    firstRewardGapCents?: number;
}
export interface CreditMoment {
    /**
     * `earned`   — a member: the Hero with the CEO sentence and the earned conditions;
     * `received` — a guest: this bill's figure + the sentence (never a balance);
     * `paid`     — paid with points: one quiet line + "This treatment earns no points";
     * `onTheWay` — unpaid: "€11.90 · 238 points on the way when you pay";
     * `first`    — a member short of her first reward (W-1, board 02): ONE quiet line, no panel, no track —
     *              "€3.25 added to your Carisma credit · €6.75 more credit for your first reward" (+ " · Terms");
     * `none`     — nothing on this page (off, an excluded line, no figure).
     */
    kind: "earned" | "received" | "paid" | "onTheWay" | "first" | "none";
    hero: string;
    sentence: string;
    conditions: string;
    quiet: string;
    /**
     * "Paid with points · 2,180 points · This treatment earns no points" when a line of this bill was paid with
     * points, else "". On a bill with money lines too, the moment stays the earned one (what the paid lines gave)
     * and this line is drawn beside it for the points line.
     */
    paidLine: string;
}
export declare function creditMoment(input: CreditMomentInput | null | undefined): CreditMoment;
/**
 * floor(eligible euros × points per €1 × multiplier) points — euros paid, VAT-inclusive (BRIEF §2 Earning).
 * `earnPerEuro` is the API's `rules.earnPerEuro` (1 point per €1 today; 1 only as the fallback).
 */
export declare function earnPoints(eligibleCents: number, multiplier?: number, earnPerEuro?: number): number;
/** The member model as the menu summary (the account page has the full read). */
export { summaryOf as circleSummaryOf };
//# sourceMappingURL=circle.d.ts.map