import { type ReferralBrandKey, type ReferralFriendOffer } from "./referral.js";
import { type GiftCardView, type RecordsContext } from "./records.js";
/**
 * GET /client/referrals/me (referral v2 pack, 06 §3). A member has ONE code,
 * good at every brand whose programme is live; each live brand sends its own
 * card with its own words and link. The page leads with THIS site's programme
 * and lists the others under it.
 *
 * What the member is told about a friend is deliberately thin: an initial, the
 * brand and where the voucher is. Never the treatment, the amount the friend
 * spent, or the day (02 §11).
 */
/**
 * `no_voucher`: the friend qualified and the member's voucher was skipped for a
 * programme reason (a cap, the monthly budget, netting). `not_eligible` is for
 * a friend who did not qualify. Anything newer renders without a chip.
 */
export type ReferFriendStatus = "claimed" | "joined" | "on_its_way" | "rewarded" | "no_voucher" | "not_eligible" | "withdrawn";
export interface ReferProgrammeView {
    brandName: string;
    /** "aesthetics" | "slimming" | "spa" | …: which site family runs this programme. */
    family: string;
    /** The friend's side, as the friend reads it: "€20 off your first visit (minimum spend €50)". */
    offerText: string;
    /** The member's side: "€20 voucher for you". */
    rewardText: string;
    /** "After your friend's visit" | "As soon as your friend has paid". */
    releaseText: string;
    voucherValidityDays: number;
    /** https only; anything else is dropped rather than linked. */
    termsUrl: string | null;
    shareUrl: string | null;
    /**
     * False while a friend using the code here would be refused because of the
     * MEMBER (the brand wants a paid visit first). Nothing is offered to share
     * for this brand then; `referBlockedText` says why. A card without the field
     * (an older backend) can refer.
     */
    canRefer: boolean;
    /** Why not, in the member's own words ("Your code starts working after your first paid visit with us."). */
    referBlockedText: string | null;
    /** spa | aesthetics | slimming (the server's `brandKey`, else read from the name). */
    brandKey: ReferralBrandKey | null;
    /** The friend's offer in numbers (`programmes[].friend`), for the share message. */
    friend: ReferralFriendOffer | null;
}
export interface ReferFriendView {
    id: string;
    /** "A." — the backend sends an initial, never a name. */
    initial: string;
    /** First name, only for a friend who saved the gift and has not booked (`claimed`). */
    firstName: string | null;
    brandName: string | null;
    /** spa | aesthetics | slimming, or null. */
    brandKey: ReferralBrandKey | null;
    /** One of ReferFriendStatus, or whatever a newer server sent (rendered without a chip). */
    status: string;
}
export interface ReferModel {
    code: string;
    /** This site's programme; failing that, the first live one. Null when none is live. */
    programme: ReferProgrammeView | null;
    /** Every other live programme. */
    others: ReferProgrammeView[];
    /** What Share and Copy link send: this site's own link when it runs the programme. */
    shareUrl: string | null;
    friends: ReferFriendView[];
    /** Earned vouchers still to spend, as wallet gift cards (withdrawn, cancelled and expired ones are left out). */
    rewards: GiftCardView[];
    /** Vouchers earned and not yet issued ("€20 on its way"), in euros. */
    pending: number;
    /** One panel per brand the member can share (Spa, Aesthetics, Slimming), this site's first. */
    brands: ReferBrandPanel[];
    /** The ladder (cents per friend), or null. */
    ladder: Array<{
        friend: number;
        cents: number;
    }> | null;
    /** Friends who have qualified so far (on its way or rewarded). */
    qualified: number;
    /** Of those, the friends whose reward is already the member's (`rewarded`): the ladder's "Yours" steps. */
    rewarded: number;
    /** The member's first name (the page context), for "A gift from {name}" on the invitation. Null when unknown. */
    memberName: string | null;
}
/** One brand's share panel on the refer view. */
export interface ReferBrandPanel {
    key: ReferralBrandKey;
    brandName: string;
    link: string | null;
    offer: ReferralFriendOffer | null;
    /** The programme's own words, when the server sent a card for this brand. */
    programme: ReferProgrammeView | null;
    canRefer: boolean;
    blockedText: string | null;
    termsUrl: string | null;
}
/**
 * Which site family a brand belongs to. Hair Clinic has no programme of its
 * own: it runs on Aesthetics' (the backend's BRAND_IS_ALIAS), so a Hair Clinic
 * member is shown the Aesthetics card and shares a Hair Clinic link.
 */
export declare function referFamily(brand: string): string;
export declare function buildReferModel(body: unknown, ctx?: RecordsContext): ReferModel;
/**
 * What a share sends (kept for older callers): the warm message with the link at the end.
 * Every share button on the refer view uses `referralShareMessage` (src/ui/referral.ts).
 */
export declare function referShareText(p: ReferProgrammeView, code: string): string;
export declare function referHTML(m: ReferModel): string;
//# sourceMappingURL=refer.d.ts.map