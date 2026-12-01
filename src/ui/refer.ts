/**
 * Refer a friend: the model built from GET /client/referrals/me and the page
 * drawn from it. Moved out of records.ts (account-elevation WP1, 1 Dec 2026)
 * so the Refer page and the record pages are separate files; records.ts
 * re-exports everything here, so every import keeps working.
 */
import { escapeHtml } from "./html.js";
import { eur } from "./money.js";
import { venueDateString } from "./reschedule.js";
import {
  REFERRAL_BRANDS,
  REFERRAL_BRAND_NAME,
  euroShort,
  offerHeadline,
  readFriendOffer,
  referralBrandKey,
  referralLink,
  referralLadderTotals,
  referralLinkLabel,
  referralRemindMessage,
  referralShareMessage,
  whatsappHref,
  type ReferralBrandKey,
  type ReferralFriendOffer,
} from "./referral.js";
import { avatarHTML, chipHTML, heroHTML, iconSVG, iconTileHTML, noteHTML, rowHTML, rowsHTML, sectionHTML, type ChipTone } from "./parts.js";
import {
  GIFT_ICON,
  emptyHTML,
  firstOf,
  giftCardHTML,
  num,
  recordRoot,
  rows,
  sectionHead,
  str,
  unwrap,
  type GiftCardView,
  type RecordsContext,
} from "./records.js";

const M = 'data-clarity-mask="True"';
const MALTA = "Europe/Malta";

/* ── Refer a friend ────────────────────────────────────────────────────── */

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
  ladder: Array<{ friend: number; cents: number }> | null;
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
export function referFamily(brand: string): string {
  const k = String(brand || "").toLowerCase();
  if (k.includes("hair") || k.includes("aesthetic")) return "aesthetics";
  if (k.includes("slimming")) return "slimming";
  if (k.includes("pulse")) return "pulse";
  if (k.includes("medical")) return "medical";
  if (k.includes("spa")) return "spa";
  return "";
}

function httpsUrl(v: unknown): string | null {
  const s = str(v).trim();
  return /^https:\/\/[^\s"'<>]+$/i.test(s) ? s : null;
}

/** Said when a card cannot refer and the server sent no reason (it always should). */
const REFER_BLOCKED_FALLBACK = "Your code can't be shared here yet.";

function referProgramme(o: Record<string, unknown>): ReferProgrammeView | null {
  const brandName = str(o.brandName).trim();
  const offerText = str(o.offerText).trim();
  if (!brandName || !offerText) return null;
  // Only an explicit false holds sharing back: an older card has no field.
  const canRefer = o.canRefer !== false;
  return {
    brandName,
    family: referFamily(str(o.brandSlug) || brandName),
    offerText,
    rewardText: str(o.rewardText).trim(),
    releaseText: str(o.releaseText).trim(),
    voucherValidityDays: Math.max(0, Math.round(num(o.voucherValidityDays))),
    termsUrl: httpsUrl(o.termsUrl),
    shareUrl: httpsUrl(o.shareUrl),
    canRefer,
    referBlockedText: canRefer ? null : str(o.referBlockedText).trim() || REFER_BLOCKED_FALLBACK,
    brandKey: referralBrandKey(str(o.brandKey)) ?? referralBrandKey(str(o.brandSlug) || brandName),
    friend: readFriendOffer(o.friend),
  };
}

/** Vouchers the member can no longer spend: withdrawn, cancelled or expired. */
const DEAD_VOUCHER = new Set(["cancelled", "canceled", "void", "voided", "expired"]);

/** A voucher's `expiresOn` ("2027-03-23", or an instant) as a Malta calendar day. "" when unreadable. */
function maltaDay(raw: string): string {
  const s = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const ms = Date.parse(s);
  return s && Number.isFinite(ms) ? venueDateString(new Date(ms), MALTA) : "";
}

/** `https://www.carismaspa.com/?ref=NPAAD04J` → `https://www.carismaspa.com/r/NPAAD04J`; anything else unchanged. */
function asShortLink(url: string | null): string | null {
  if (!url) return null;
  const m = /^(https:\/\/[a-z0-9.-]+)\/?\?ref=([0-9A-Za-z]{8})$/i.exec(url);
  return m ? `${m[1]}/r/${m[2].toUpperCase()}` : url;
}

export function buildReferModel(body: unknown, ctx: RecordsContext = {}): ReferModel {
  const inner = unwrap(body);
  const o = (inner && typeof inner === "object" && !Array.isArray(inner) ? inner : {}) as Record<string, unknown>;
  const list = (v: unknown): Array<Record<string, unknown>> =>
    Array.isArray(v) ? v.filter((r): r is Record<string, unknown> => Boolean(r) && typeof r === "object") : [];

  const code = str(o.code).trim().toUpperCase();
  const programmes = list(o.programmes)
    .map(referProgramme)
    .filter((p): p is ReferProgrammeView => p !== null);
  const siteFamily = referFamily(ctx.siteBrand || "");
  const own = siteFamily ? programmes.find((p) => p.family === siteFamily) ?? null : null;
  const programme = own ?? programmes[0] ?? null;
  const others = programmes.filter((p) => p !== programme);

  // This site's own origin (https only; a preview host or localhost falls back to the brand's www).
  const origin = /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(ctx.siteOrigin || "") ? String(ctx.siteOrigin) : "";
  const siteKey = referralBrandKey(ctx.siteBrand || "");
  const links = (o.links && typeof o.links === "object" ? o.links : {}) as Record<string, unknown>;

  // One panel per live programme on spa/aesthetics/slimming; the link is the server's `links[key]`
  // (always <brand origin>/r/CODE), else built here the same way, so an older API still shares /r/.
  const brands: ReferBrandPanel[] = [];
  for (const p of programmes) {
    const key = p.brandKey;
    if (!key || brands.some((b) => b.key === key)) continue;
    // The API may still send the older `<origin>/?ref=CODE` shape (until its REFERRAL_SHORT_LINKS switch): the
    // sites serve /r/<CODE> now, whose chat preview is the personal gift, so the same link is shared as /r/.
    const serverLink = asShortLink(httpsUrl(links[key]) ?? (p.shareUrl && referralBrandKey(p.shareUrl) === key ? p.shareUrl : null));
    const link = !p.canRefer || !code ? null : serverLink ?? referralLink(key, code, key === siteKey ? origin : null);
    brands.push({
      key,
      brandName: p.brandName || REFERRAL_BRAND_NAME[key],
      link,
      // The programme's own numbers; this site's panel falls back to its public Circle status (API, never typed).
      offer: p.friend ?? (key === siteKey ? readFriendOffer(ctx.referFriendOffer) : null),
      programme: p,
      canRefer: p.canRefer,
      blockedText: p.canRefer ? null : p.referBlockedText,
      termsUrl: p.termsUrl,
    });
  }
  brands.sort((a, b) => (a.key === siteKey ? -1 : b.key === siteKey ? 1 : REFERRAL_BRANDS.indexOf(a.key) - REFERRAL_BRANDS.indexOf(b.key)));

  // The compatibility shareUrl: this site's panel link, else the programme's own.
  const lead = brands[0] ?? null;
  const shareUrl = !programme?.canRefer ? null : lead?.link ?? programme.shareUrl ?? null;

  // A first name only for a friend who saved the gift and has not booked (`claimed`); otherwise an initial,
  // the brand and the status. Never the day, the treatment or the amount (02 §11).
  const friends: ReferFriendView[] = list(o.friends).map((f) => {
    const status = str(f.status);
    const first = status === "claimed" ? str(f.friendFirstName || f.firstName).trim() : "";
    return {
      id: str(f.id),
      initial: str(f.friendInitial).trim() || "?",
      firstName: first || null,
      brandName: str(f.brandName).trim() || null,
      brandKey: referralBrandKey(str(f.brandKey)) ?? referralBrandKey(str(f.brandName)),
      status,
    };
  });

  const today = venueDateString(ctx.now ?? new Date(), MALTA);
  const rewards: GiftCardView[] = list(o.rewards)
    .filter((r) => !DEAD_VOUCHER.has(str(r.status).toLowerCase()))
    .filter((r) => {
      const day = maltaDay(str(r.expiresOn));
      return !day || !today || day >= today;
    })
    .map((r) => ({
      code: str(r.code),
      balance: num(r.balanceCents) / 100,
      originalValue: num(r.amountCents) / 100,
      expiresAt: str(r.expiresOn) || null,
      from: null,
      brand: str(r.brandName) || null,
      referralReward: true,
    }));

  const ladder = Array.isArray(ctx.referLadder) && ctx.referLadder.length
    ? ctx.referLadder.filter((s) => s && Number.isFinite(s.cents) && s.cents >= 0).map((s, i) => ({ friend: i + 1, cents: Math.round(s.cents) }))
    : null;
  const qualified = friends.filter((f) => f.status === "on_its_way" || f.status === "rewarded").length;
  const rewarded = friends.filter((f) => f.status === "rewarded").length;
  const memberName = String(ctx.memberName ?? "").trim().split(/\s+/)[0] || null;

  return {
    code,
    programme,
    others,
    shareUrl,
    friends,
    rewards,
    pending: Math.max(0, num(o.pendingRewardsCents)) / 100,
    brands,
    ladder,
    qualified,
    rewarded,
    memberName,
  };
}

/**
 * What a share sends (kept for older callers): the warm message with the link at the end.
 * Every share button on the refer view uses `referralShareMessage` (src/ui/referral.ts).
 */
export function referShareText(p: ReferProgrammeView, code: string): string {
  const key = p.brandKey ?? referralBrandKey(p.brandName) ?? "spa";
  const link = p.shareUrl ?? referralLink(key, code);
  return referralShareMessage({ brand: key, brandName: p.brandName, offer: p.friend, link });
}

const FRIEND_CHIP: Record<ReferFriendStatus, { label: string; tone: ChipTone }> = {
  claimed: { label: "Joined, not booked", tone: "quiet" },
  joined: { label: "Booked", tone: "quiet" },
  on_its_way: { label: "On its way", tone: "due" },
  rewarded: { label: "Yours", tone: "ok" },
  no_voucher: { label: "No reward for this one", tone: "quiet" },
  not_eligible: { label: "Didn't qualify", tone: "quiet" },
  withdrawn: { label: "Withdrawn", tone: "bad" },
};

/** One friend: the initial disc, the name as the kit shows it, the brand, the state chip, Remind where offered. */
function friendRowHTML(f: ReferFriendView, m: ReferModel): string {
  const chip = (FRIEND_CHIP as Record<string, { label: string; tone: ChipTone } | undefined>)[f.status];
  const name = f.firstName ? `${f.firstName}${f.initial && f.initial !== "?" ? ` ${f.initial.replace(/\.?$/, ".")}` : ""}` : f.initial;
  const letter = (f.firstName || f.initial).replace(/[^\p{L}\p{N}]/gu, "").charAt(0) || "?";
  // Remind: only for a friend who saved the gift and has not booked. It PREPARES a WhatsApp message the
  // member sends herself; Carisma never messages the friend.
  const panel = (f.brandKey ? m.brands.find((b) => b.key === f.brandKey) : null) ?? m.brands[0] ?? null;
  const remind =
    f.status === "claimed" && panel && panel.link
      ? `<a class="cw-btn cw-btn--secondary cw-btn--sm cw-refer__remind" target="_blank" rel="noopener noreferrer" data-cw-refer-remind ` +
        `href="${escapeHtml(
          whatsappHref(
            referralRemindMessage({ brand: panel.key, brandName: panel.brandName, offer: panel.offer, link: panel.link, friendFirstName: f.firstName }),
          ),
        )}">${iconSVG("wa", 16)}Remind<span class="cw-vh"> ${escapeHtml(f.firstName || "your friend")} on WhatsApp (opens in a new tab)</span></a>`
      : "";
  return rowHTML({
    leadHTML: avatarHTML(letter),
    titleHTML: escapeHtml(name),
    subHTML: f.brandName ? escapeHtml(f.brandName) : undefined,
    actionsHTML: (chip ? chipHTML(chip.label, chip.tone, "cw-refer__status") : "") + remind || undefined,
    cls: "cw-refer__friend",
    attrs: `role="listitem" ${M}`,
  });
}

/**
 * One brand's panel: the link with Copy link, Share on WhatsApp (the page's one filled button) and Copy message,
 * the message as the friend will read it, then the code for a friend who types it. CEO, 1 Dec 2026: email, text
 * and "More ways to share" are gone.
 */
function sharePanelHTML(b: ReferBrandPanel, code: string, active: boolean): string {
  const attrs = `class="cw-refer__panel" data-cw-refer-panel="${b.key}" role="tabpanel" id="cw-refer-panel-${b.key}" aria-labelledby="cw-refer-tab-${b.key}"${active ? "" : " hidden"}`;
  if (!b.canRefer || !b.link) {
    return (
      `<div ${attrs}><div class="cw-note cw-refer__blockednote">${iconSVG("clock", 16)}` +
      `<p class="cw-refer__blocked">${escapeHtml(b.blockedText ?? "Your code can't be shared here yet.")}</p></div></div>`
    );
  }
  const message = referralShareMessage({ brand: b.key, brandName: b.brandName, offer: b.offer, link: b.link });
  return (
    `<div ${attrs}>` +
    `<div class="cw-refer__linkrow">` +
    `<p class="cw-refer__url" ${M}>${escapeHtml(referralLinkLabel(b.link))}</p>` +
    `<button type="button" class="cw-btn cw-btn--secondary cw-refer__copy" data-cw-refer-copy="${escapeHtml(b.link)}" data-cw-refer-done="Link copied.">${iconSVG("copy", 16)}Copy link</button>` +
    `</div>` +
    `<div class="cw-refer__ways" role="group" aria-label="Share your ${escapeHtml(b.brandName)} link">` +
    `<a class="cw-btn cw-btn--primary cw-btn--lg cw-refer__way cw-refer__way--wa" data-cw-refer-way="whatsapp" href="${escapeHtml(whatsappHref(message))}" target="_blank" rel="noopener noreferrer">${iconSVG("wa", 18)}Share on WhatsApp<span class="cw-vh"> (opens in a new tab)</span></a>` +
    `<button type="button" class="cw-btn cw-btn--secondary cw-btn--lg cw-refer__way" data-cw-refer-copy="${escapeHtml(message)}" data-cw-refer-done="Message copied. Paste it anywhere.">${iconSVG("copy", 16)}Copy message</button>` +
    `</div>` +
    `<p class="cw-refer__preview" ${M}><span class="cw-label">What they'll get</span>${escapeHtml(message)}</p>` +
    `<p class="cw-refer__typed"><span>Or they type your code when they pay</span><strong class="cw-refer__codeinline" ${M}>${escapeHtml(code)}</strong></p>` +
    `</div>`
  );
}

/** The friend's offer, said once for the headline, the lede and the invitation (the API's numbers only). */
function offerWords(lead: ReferBrandPanel | null): { give: string | null; giveAmount: string | null; minSpend: string | null } {
  const offer = lead?.offer ?? null;
  return {
    give: offerHeadline(offer),
    giveAmount: offer?.type === "AMOUNT_OFF" && offer.valueCents ? euroShort(offer.valueCents) : null,
    minSpend: offer?.minSpendCents ? euroShort(offer.minSpendCents) : null,
  };
}

/** "Give €20." + "Get up to €100." (the second sentence takes the accent) and the sentence under it. */
function referHeroHTML(m: ReferModel, lead: ReferBrandPanel | null): string {
  const { give, giveAmount, minSpend } = offerWords(lead);
  const total = m.ladder ? m.ladder.reduce((a, s) => a + s.cents, 0) : 0;
  const first = giveAmount ? `Give ${giveAmount}.` : give ? `Give ${give}.` : "Give a gift.";
  const second = total > 0 ? `Get up to ${euroShort(total)}.` : "";
  const titleHTML = second
    ? `${escapeHtml(first)}<br><span class="cw-acc cw-nw">${escapeHtml(second)}</span>`
    : `<span class="cw-acc">${escapeHtml(first)}</span>`;
  const friendLine = give
    ? `Your friend gets ${give} their first visit${minSpend ? ` of ${minSpend} or more` : ""}.`
    : lead?.programme?.offerText
      ? `Your friend gets ${lead.programme.offerText}.`
      : "";
  let youLine = "";
  const totals = m.ladder && m.ladder.length ? referralLadderTotals(m.ladder.map((s) => s.cents)) : null;
  if (totals) {
    // Running totals, never a list that reads as a sum (QC 24 Nov 2026).
    youLine = ` Once they've been, you get Carisma credit: ${totals}.`;
  } else if (lead?.programme?.rewardText) {
    youLine = ` Once they've been, you get ${lead.programme.rewardText.replace(/\.$/, "")}.`;
  }
  const lede = `${friendLine}${youLine}`.trim();
  return heroHTML({
    eyebrow: "Refer a friend",
    title: `${first} ${second}`.trim(),
    titleHTML,
    subHTML: lede ? escapeHtml(lede) : undefined,
    sideHTML: inviteHTML(m, lead),
  });
}

/**
 * The friend's invitation as a keepsake: "A gift from {name}", the offer large, the condition, the code. Only
 * where this brand can share: a card that cannot be used here is not drawn.
 */
function inviteHTML(m: ReferModel, lead: ReferBrandPanel | null): string {
  if (!lead || !lead.canRefer || !lead.link || !m.code) return "";
  const { give, minSpend } = offerWords(lead);
  const offerText = lead.programme?.offerText ?? "";
  if (!give && !offerText) return "";
  const from = m.memberName ? `A gift from ${m.memberName}` : "A gift for your friend";
  const cond = give
    ? `your first visit${minSpend ? ` of ${minSpend} or more` : ""} at ${lead.brandName}`
    : `${offerText} at ${lead.brandName}`;
  return (
    `<div class="cw-keepsake cw-refer__invite" ${M}>` +
    `<div class="cw-refer__invitetop"><span class="cw-label">${escapeHtml(from)}</span>${iconSVG("gift", 22)}</div>` +
    `<div>${give ? `<span class="cw-num cw-refer__offer">${escapeHtml(give)}</span>` : ""}<p class="cw-refer__cond">${escapeHtml(cond)}</p></div>` +
    `<div class="cw-refer__invitefoot"><span class="cw-fine">Your code</span><span class="cw-refer__code">${escapeHtml(m.code)}</span></div>` +
    `</div>`
  );
}

/** "1st friend", "2nd friend", "11th friend". */
function ordinal(n: number): string {
  const t = n % 100;
  const s = t >= 11 && t <= 13 ? "th" : n % 10 === 1 ? "st" : n % 10 === 2 ? "nd" : n % 10 === 3 ? "rd" : "th";
  return `${n}${s}`;
}

/** The kit's totals wording, one step at a time: "€20" + "for your first friend", "€50" + "in total for two". */
function stepWords(cents: number[], i: number): { amount: string; words: string } {
  const all = referralLadderTotals(cents.slice(0, i + 1)) ?? "";
  const mine = all.split(", ").pop() ?? "";
  const amount = euroShort(cents.slice(0, i + 1).reduce((a, c) => a + Math.round(c), 0));
  return { amount, words: mine.startsWith(`${amount} `) ? mine.slice(amount.length + 1) : mine };
}

/**
 * The reward ladder: one card per step standing above one path. Steps already the member's are "Yours", the
 * qualified ones still being released "On its way", the first one ahead "Next". The footer carries the two
 * figures from the rewards read (vouchers to spend, vouchers on their way) and the terms.
 */
function ladderHTML(m: ReferModel, lead: ReferBrandPanel | null): string {
  if (!m.ladder || !m.ladder.length) return "";
  const cents = m.ladder.map((s) => s.cents);
  const n = cents.length;
  const done = Math.min(m.qualified, n);
  const won = Math.min(m.rewarded, done);
  const steps = cents.map((_, i) => {
    const { amount, words } = stepWords(cents, i);
    const state = i < won ? "won" : i < done ? "way" : i === done ? "next" : "later";
    const chip =
      state === "won" ? chipHTML("Yours", "ok") : state === "way" ? chipHTML("On its way", "due") : state === "next" ? chipHTML("Next", "next") : "";
    return (
      `<li class="cw-refer__step cw-refer__step--${state}"><div class="cw-refer__reward">` +
      `<div class="cw-refer__rh"><span class="cw-label">${ordinal(i + 1)} friend</span>${chip}</div>` +
      `<div class="cw-refer__rv"><span class="cw-num cw-refer__amt">${escapeHtml(amount)}</span><span class="cw-fine">${escapeHtml(words)}</span></div>` +
      `</div></li>`
    );
  });
  // "One more friend takes you to …" only once a friend already counts (WP7): before the first friend it reads odd.
  const ahead = done >= 1 && done < n ? stepWords(cents, done).amount : "";
  const yours = m.rewards.reduce((a, g) => a + Math.max(0, g.balance), 0);
  const totals =
    yours > 0 || m.pending > 0
      ? `<div class="cw-refer__tot" ${M}>` +
        `<div><span class="cw-label">Yours</span><span class="cw-num">${escapeHtml(eur(yours))}</span></div>` +
        `<div><span class="cw-label">On its way</span><span class="cw-num">${escapeHtml(eur(m.pending))}</span></div>` +
        `</div>`
      : "";
  return (
    `<div class="cw-refer__cap">` +
    `<div><h2 class="cw-label">Your rewards</h2><p class="cw-t3 cw-refer__count">${done} of ${n} friend${n === 1 ? "" : "s"}</p></div>` +
    (ahead ? `<p class="cw-sub">One more friend takes you to <strong>${escapeHtml(ahead)} in total</strong></p>` : "") +
    `</div>` +
    `<ol class="cw-refer__ladder" role="list" style="--cw-refer-n:${n};--cw-refer-d:${done}">${steps.join("")}</ol>` +
    `<div class="cw-refer__foot">${totals}${termsLineHTML(lead)}</div>`
  );
}

function termsLineHTML(lead: ReferBrandPanel | null): string {
  const name = lead?.brandName ?? "Carisma";
  const href = lead?.termsUrl ?? "/referral-terms";
  return (
    `<p class="cw-fine cw-refer__terms">For friends new to ${escapeHtml(name)}, 18 or over. You're rewarded after their first paid visit. ` +
    `<a class="cw-link" href="${escapeHtml(href)}">Terms</a></p>`
  );
}

export function referHTML(m: ReferModel): string {
  const p = m.programme;
  const live = Boolean(p && m.code && m.brands.length);
  const hasHistory = m.friends.length > 0 || m.rewards.length > 0 || m.pending > 0;

  if (!live && !hasHistory) {
    return recordRoot(
      "refer",
      emptyHTML(GIFT_ICON, "Refer a friend isn't open yet", "When it opens, your personal link will appear here, ready to share."),
    );
  }

  const lead = m.brands[0] ?? null;
  let top = "";
  if (live) {
    const many = m.brands.length > 1;
    const tabs = many
      ? `<div class="cw-seg cw-refer__switch" role="tablist" aria-label="Which brand">` +
        m.brands
          .map(
            (b, i) =>
              `<button type="button" role="tab" class="cw-refer__tab" id="cw-refer-tab-${b.key}" aria-controls="cw-refer-panel-${b.key}" ` +
              `aria-selected="${i === 0 ? "true" : "false"}" data-cw-refer-tab="${b.key}">${escapeHtml(b.brandName.replace(/^Carisma\s+/i, ""))}</button>`,
          )
          .join("") +
        `</div>`
      : "";
    top =
      referHeroHTML(m, lead) +
      `<section class="cw-card cw-refer cw-refer__card cw-rise" data-cw-refer="hub" aria-label="Refer a friend">` +
      `<div class="cw-refer__cardhead"><div><p class="cw-label">Your link</p>` +
      (many ? `<p class="cw-sub">Where is your friend going? Each brand has its own link.</p>` : "") +
      `</div>${tabs}</div>` +
      m.brands.map((b, i) => sharePanelHTML(b, m.code, i === 0)).join("") +
      `</section>`;
  } else {
    top =
      `<section class="cw-card cw-refer__paused cw-rise">` +
      iconTileHTML("gift") +
      `<div><p class="cw-t3">Refer a friend is paused.</p>` +
      `<p class="cw-sub">Rewards you've already earned are still yours to spend.</p></div>` +
      `</section>`;
  }

  // The rewards card: the ladder (live, with a ladder from the mount) or the kit's "on its way" line, then the
  // referral-reward gift cards still to spend.
  const ladder = live ? ladderHTML(m, lead) : "";
  const pendingLine = !ladder && m.pending > 0 ? `<p class="cw-refer__pending" ${M}>${escapeHtml(eur(m.pending))} on its way</p>` : "";
  const cards = m.rewards.length
    ? `<ul class="cw-gifts cw-refer__gifts" tabindex="0" role="list" aria-label="Referral rewards">${m.rewards.map(giftCardHTML).join("")}</ul>`
    : "";
  const rewards =
    ladder || pendingLine || cards
      ? `<section class="cw-card cw-refer__rewards cw-rise">` +
        (ladder || `<h2 class="cw-label">Your rewards${m.rewards.length ? ` <span class="cw-refer__n">${m.rewards.length}</span>` : ""}</h2>`) +
        pendingLine +
        cards +
        `</section>`
      : "";

  const friends = m.friends.length
    ? sectionHTML(
        "Your friends",
        rowsHTML(m.friends.map((f) => friendRowHTML(f, m)), 'role="list"') +
          `<p class="cw-fine cw-refer__privacy">You'll only see a friend's first name until they book, then an initial. Never what they booked.</p>`,
        { count: m.friends.length, cls: "cw-rise cw-refer__friends" },
      )
    : live
      ? sectionHTML("Your friends", noteHTML("When a friend saves your gift or books with your link, they'll appear here.", "friends"), {
          cls: "cw-rise cw-refer__friends",
        })
      : "";

  // With a ladder the terms sit in its footer; without one, at the foot of the page as before.
  const terms = live && !ladder ? termsLineHTML(lead) : "";
  return recordRoot("refer", top + rewards + friends + terms);
}
