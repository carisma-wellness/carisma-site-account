/**
 * Carisma Circle + Refer a friend answers for the design lab (account-elevation 2026-12-01).
 *
 * Shapes: the REAL staging answers recorded in test/fixtures/circle-staging-2026-11-19.json (GET /client/loyalty/me,
 * /rewards, /perks, /activity, /points-bookings), with the five levels and the referral block taken from the LIVE
 * public status (/public/loyalty/status, read by lab/server.mjs and handed in as `status`). Only the member's own
 * numbers are changed, to build two worlds:
 *   full  Level 3 · Ruby, €73.90 credit (€20 of it birthday credit with a use-by date), €640 of €1,000 paid this
 *         year, activity rows, rewards, 2 of 3 friends qualified + 1 joined-not-booked.
 *   new   Level 1 · Pearl, €7.50 credit, €0 of €150 paid this year, no friends yet (what the CEO saw live).
 * Dummy person only ("Mert"); no real member data.
 */
const DAY = 24 * 3600_000;
const now = Date.now();
const maltaDate = (days) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Malta", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(now + days * DAY));
const iso = (days) => new Date(now + days * DAY).toISOString();

const BRAND_IDS = {
  spa: "a1379a72-b58a-4c8f-a508-6caee260fc07",
  aesthetics: "8aeec8fd-5d27-4868-8078-8cb26629eb21",
  slimming: "4c85283f-595d-417d-b6fd-beb8d858d6b4",
};
const BRAND_NAMES = { spa: "Carisma Spa", aesthetics: "Carisma Aesthetics", slimming: "Carisma Slimming" };
const brandRef = (house) => ({ id: BRAND_IDS[house], slug: `carisma-${house}`, name: BRAND_NAMES[house], house });

const levelOf = (status, key) => {
  const l = (status?.levels || []).find((x) => x.key === key);
  return l ? { ...l } : null;
};
const perksOf = (l) =>
  l
    ? {
        multiplier: l.multiplier,
        birthdayCreditCents: l.birthdayCreditCents,
        freeSpaDaysPerYear: l.freeSpaDaysPerYear,
        earlyAccessHours: l.earlyAccessHours,
        noDeposit: l.noDeposit,
        live: l.live || { spaDays: false, earlyAccess: false, noDeposit: false },
      }
    : null;

/** GET /client/loyalty/me for a world, on top of the recorded staging answer. */
export function loyaltyMe(world, status, staging) {
  const base = staging?.doors?.me?.body?.data ? structuredClone(staging.doors.me.body.data) : {};
  const levels = status?.levels?.length ? status.levels : base.levels || [];
  const st = { levels };
  const full = world !== "new";
  const lvl = levelOf(st, full ? "ruby" : "pearl");
  const nxt = levelOf(st, full ? "sapphire" : "rose");
  const spend = full ? 64000 : 0;
  const from = lvl?.thresholdCents ?? 0;
  const to = nxt?.thresholdCents ?? 15000;
  const points = full ? 1478 : 150;
  const cents = full ? 7390 : 750;
  const display = full ? "€73.90 · 1,478 points" : "€7.50 · 150 points";
  const bday = maltaDate(20);
  return {
    ...base,
    enabled: true,
    tier: full ? "regular" : "new",
    tierLabel: full ? "Regular" : "New",
    level: { key: lvl.key, number: lvl.number, name: lvl.name, label: lvl.label, numeral: lvl.numeral, multiplier: lvl.multiplier, heldUntil: "2027-12-31" },
    nextLevel: { key: nxt.key, number: nxt.number, name: nxt.name, label: nxt.label, numeral: nxt.numeral, thresholdCents: to },
    spendThisYearCents: spend,
    headStartCents: 0,
    toNextLevelCents: to - spend,
    progressBp: Math.round(((spend - from) / Math.max(1, to - from)) * 10000),
    levelSentence: `€${(to - spend) / 100} more this year to reach ${nxt.label}`,
    credit: { points, cents, display },
    pending: { points: full ? 120 : 0, cents: full ? 600 : 0 },
    awaitingEmail: null,
    expiring: full ? { points: 400, cents: 2000, date: bday } : null,
    pointsExpireAt: full ? bday : maltaDate(365),
    pointsExpireKind: full ? "birthday" : "balance",
    balanceLapse: { at: maltaDate(365), points },
    datedEnds: full ? { at: bday, points: 400 } : null,
    passport: full ? { spa: true, aesthetics: true, slimming: false, count: 2 } : { spa: true, aesthetics: false, slimming: false, count: 1 },
    fullCircleAt: null,
    actions: [
      { id: "verified_email", key: "verified_email", label: "Verified email on your account", points: 50, done: true },
      { id: "app", key: "app", label: "First sign-in to the Carisma app", points: 50, done: full },
      { id: "first_house", key: "first_house", label: "Your first purchase of €20 or more at a Carisma brand", points: 100, done: true },
      { id: "second_house", key: "second_house", label: "Your first purchase of €20 or more at a second brand", points: 200, done: full },
      { id: "full_circle", key: "full_circle", label: "Full Circle: your first purchase of €20 or more at the third brand", points: 500, done: false },
    ],
    actionsSummary: full ? { done: 4, of: 5, leftPoints: 500, leftCents: 2500 } : { done: 2, of: 5, leftPoints: 750, leftCents: 3750 },
    nextVisitCredit: null,
    rules: status?.rules || base.rules || { earnPerEuro: 1, pointsPerEuro: 20 },
    perks: perksOf(lvl),
    nextLevelPerks: perksOf(nxt),
    affordable: full,
    levelOnItsWay: null,
    savedThisYearCents: full ? 4500 : 0,
    levels,
    brands: status?.brands || base.brands,
    minAge: 18,
    brandBonusMinCents: 2000,
    member: { number: full ? "CC 0042 1187" : "CC 0042 1188", emailVerified: true, spendPausedUntil: null, since: full ? "2024-03-12" : maltaDate(-3) },
    card: { memberNumber: full ? "CC 0042 1187" : "CC 0042 1188", qrPayload: "LAB", deskCode: "000000", deskCodeExpiresAt: iso(1) },
  };
}

/** GET /client/loyalty/summary (the panel's fold), from the same world. */
export function loyaltySummary(me) {
  return {
    enabled: true,
    level: { key: me.level.key, number: me.level.number, name: me.level.name, label: me.level.label },
    balance: me.credit,
    nextLevel: me.nextLevel,
    toNextLevelCents: me.toNextLevelCents,
    progressBp: me.progressBp,
    levelSentence: me.levelSentence,
    spendThisYearCents: me.spendThisYearCents,
    perks: me.perks,
    nextLevelPerks: me.nextLevelPerks,
    affordable: me.affordable,
    pointsExpireAt: me.pointsExpireAt,
    pointsExpireKind: me.pointsExpireKind,
    datedEnds: me.datedEnds,
    memberNumber: me.member.number,
    spendPausedUntil: null,
    heldUntil: me.level.heldUntil,
    left: false,
  };
}

/** What her credit buys, per brand (the server filters to the site's own brand). Spa = the staging items. */
export function loyaltyRewards(brand, world, staging) {
  const affordable = (fromPoints) => (world === "new" ? 150 : 1478) >= fromPoints;
  if (brand === "spa") {
    const items = (staging?.doors?.rewards?.body?.data?.items || []).slice(0, 5).map((i) => ({ ...i, affordable: affordable(i.fromPoints) }));
    return { enabled: true, items };
  }
  const list =
    brand === "aesthetics"
      ? [
          ["HydraFacial Signature", 45, 13000, null],
          ["Dermaplaning Facial", 40, 7500, null],
          ["LED Light Therapy", 30, 4500, null],
          ["Chemical Peel", 30, 9000, null],
        ]
      : [
          ["Lipocavitation · 1 session", 45, 6000, null],
          ["Lymphatic Drainage Massage", 50, 7000, null],
          ["Body Wrap", 60, 8500, null],
          ["Fat Freezing · 1 area", 60, 25000, null],
        ];
  return {
    enabled: true,
    items: list.map(([name, mins, c], n) => ({
      brand: brandRef(brand),
      serviceId: `lab-${brand}-${n}`,
      serviceOptionId: null,
      name,
      optionName: null,
      durationMinutes: mins,
      fromCents: c,
      fromPoints: c / 5,
      venues: [{ locationId: `loc-${brand}`, brandLocationId: `bl-${brand}`, name: brand === "aesthetics" ? "InterContinental Malta" : "Grand Hotel Excelsior", priceCents: c, points: c / 5 }],
      imageUrl: null,
      spaDay: false,
      affordable: affordable(c / 5),
    })),
  };
}

export function loyaltyActivity(world) {
  const row = (id, days, house, type, label, points, status, expiresAt = null) => ({
    id,
    at: iso(days),
    day: maltaDate(days),
    brand: house ? { id: BRAND_IDS[house], name: BRAND_NAMES[house], house } : null,
    kind: points < 0 ? "REDEEM" : type === "visit" ? "EARN" : "BONUS",
    type,
    label,
    points,
    cents: points * 5,
    status,
    expiresAt,
  });
  const items =
    world === "new"
      ? [
          row("a-n2", -2, "spa", "first_house", "Your first purchase of €20 or more at a Carisma brand", 100, "received"),
          row("a-n1", -3, null, "verified_email", "Verified email on your account", 50, "received"),
        ]
      : [
          row("a6", -1, "spa", "visit", "Couples Full Body Massage", 240, "pending"),
          row("a5", -4, null, "birthday", "Birthday credit", 400, "received", iso(20)),
          row("a4", -10, "spa", "visit", "Hydrafacial", 143, "received"),
          row("a3", -18, "spa", "spent", "Paid with credit · Anti-Stress Massage", -500, "spent"),
          row("a2", -26, "aesthetics", "second_house", "Your first purchase of €20 or more at a second brand", 200, "received"),
          row("a1", -40, "spa", "referral", "Your friend S. had her first visit", 400, "received"),
        ];
  return { enabled: true, items, nextCursor: null };
}

export function loyaltyPerks(me, staging) {
  const base = staging?.doors?.perks?.body?.data || {};
  const p = me.perks || {};
  return {
    ...base,
    enabled: true,
    year: 2026,
    level: { key: me.level.key, number: me.level.number, name: me.level.name, label: me.level.label },
    live: p.live || base.live,
    spaDays: { ...(base.spaDays || {}), entitlement: p.freeSpaDaysPerYear || 0, used: 0, left: p.freeSpaDaysPerYear || 0, resetsOn: "2027-01-01" },
    noDeposit: { active: Boolean(p.noDeposit), fromLevel: base.noDeposit?.fromLevel || { key: "ruby", number: 3, name: "Ruby", label: "Level 3 · Ruby" } },
    earlyAccess: { hours: p.earlyAccessHours || 0, upcoming: [] },
  };
}

export function loyaltyPreferences(status) {
  const brands = (status?.brands || []).map((b) => ({
    brandId: b.brandId,
    name: b.name,
    offersEmail: true,
    offersWhatsapp: b.house === "spa",
    canEmail: true,
    canWhatsapp: true,
  }));
  return { enabled: true, left: false, brands };
}

/** GET /client/referrals/me (referral-flow-20261124 shape, as test/referral-flow.test.mjs pins it). */
export function referralsMe(world, status) {
  const friend = status?.earning?.referral?.friend || { type: "AMOUNT_OFF", valueCents: 2000, minSpendCents: 5000 };
  const code = world === "new" ? "MERT7Q2K" : "MERT4X9A";
  const links = {
    spa: `https://www.carismaspa.com/r/${code}`,
    aesthetics: `https://www.carismaaesthetics.com/r/${code}`,
    slimming: `https://www.carismaslimming.com/r/${code}`,
  };
  const prog = (house) => ({
    brandId: BRAND_IDS[house],
    brandName: BRAND_NAMES[house],
    brandSlug: `carisma-${house}`,
    brandKey: house,
    offerText: "€20 off your first visit (minimum spend €50)",
    rewardText: "Carisma credit for you",
    releaseText: "After your friend's first paid visit",
    voucherValidityDays: 180,
    termsUrl: null,
    shareUrl: links[house],
    canRefer: true,
    friend,
  });
  const friends =
    world === "new"
      ? []
      : [
          { id: "f1", friendInitial: "S.", friendFirstName: null, brandName: "Carisma Spa", brandKey: "spa", status: "rewarded" },
          { id: "f2", friendInitial: "L.", friendFirstName: null, brandName: "Carisma Spa", brandKey: "spa", status: "on_its_way" },
          { id: "f3", friendInitial: "N.", friendFirstName: "Nina", brandName: "Carisma Spa", brandKey: "spa", status: "claimed" },
        ];
  return {
    code,
    links,
    invited: friends.length,
    qualified: friends.filter((f) => f.status === "rewarded" || f.status === "on_its_way").length,
    rewarded: friends.filter((f) => f.status === "rewarded").length,
    programmes: [prog("spa"), prog("aesthetics"), prog("slimming")],
    friends,
    rewards: [],
    pendingRewardsCents: world === "new" ? 0 : 3000,
    friendGift: null,
    rememberedCode: null,
  };
}

/* ── The sheets (account-elevation WP6): answers the lab had no fixture for ── */

/**
 * GET /client/loyalty/leave: what leaving would give up, from the member's own credit. No `warning` is sent, so the
 * kit draws its own sentence (readLeavePreview) rather than a lab-invented one.
 */
export function loyaltyLeavePreview(me) {
  return { enabled: true, left: false, forfeit: { points: me.credit.points, cents: me.credit.cents } };
}

/** POST /client/loyalty/leave answered, and every member read after it: she has left. */
export function loyaltyLeft() {
  return { enabled: true, left: true, leftAt: iso(0), rejoinedAt: null };
}

/**
 * GET /client/loyalty/points-bookings with ONE booking paid with points (`verdict` RETURN = in time, LOSE = late),
 * so the cancel sheet draws its Circle points line. 1,200 points: a lab figure, never a member's.
 */
export function pointsBookingsFor(appointmentId, verdict) {
  return {
    enabled: true,
    items: [
      {
        appointmentId,
        spendId: `lab-spend-${appointmentId}`,
        kind: "POINTS",
        points: 1200,
        status: "BOOKED",
        ifCancelledNow: verdict,
        keepsPoints: verdict === "LOSE" ? 1200 : 0,
        freeCancelUntil: verdict === "LOSE" ? iso(-0.1) : iso(2),
      },
    ],
  };
}
