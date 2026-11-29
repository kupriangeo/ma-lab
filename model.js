// USD millions; shares millions. Provenance: research/AUDIT.md.
export const VERSION = "2.0.0";
export const BASE = Object.freeze({
  premium: 30,
  stock: 40,
  debt: 40,
  rate: 6,
  cashYield: 3,
  tax: 25,
  synergy: 120,
  realization: 60,
  integration: 80,
  earningsShock: 0,
  buyerNI: 800,
  buyerShares: 200,
  buyerPrice: 80,
  buyerCash: 5000,
  targetNI: 180,
  targetShares: 100,
  targetPrice: 30,
  targetDebt: 600,
  targetCash: 200,
  targetDebtRate: 5,
  buyerDebt: 2000,
  buyerDebtRate: 4,
  buyerDA: 120,
  targetDA: 45,
  targetBookEquity: 900,
  intangibles: 400,
  intangibleLife: 10,
  ppe: 200,
  ppeLife: 5,
  taxBasis: 0,
  fees: 40,
  feeDeduct: 0,
  interestShield: 100,
  revenueSynergy: 100,
  contributionMargin: 30,
  disSynergy: 20,
  reinvestment: 10,
  targetGrowth: 5,
  targetROIC: 15,
  terminalGrowth: 2,
  terminalROIC: 10,
  wacc: 9,
  synergyDiscount: 11,
  synergyYears: 10,
  delay: 0,
  execution: 100,
  capitalRelease: 0,
  riskLow: 40,
  riskMode: 80,
  riskHigh: 110,
  riskDelay: 2,
  riskOverrun: 50,
});
export const LIMITS = {
  premium: [0, 100],
  stock: [0, 100],
  debt: [0, 100],
  rate: [0, 20],
  cashYield: [0, 15],
  tax: [0, 50],
  synergy: [0, 500],
  realization: [0, 100],
  integration: [0, 1500],
  earningsShock: [0, 80],
  buyerNI: [1, 10000],
  buyerShares: [1, 10000],
  buyerPrice: [1, 1000],
  buyerCash: [0, 100000],
  targetNI: [1, 10000],
  targetShares: [1, 10000],
  targetPrice: [1, 1000],
  targetDebt: [0, 50000],
  targetCash: [0, 50000],
  targetDebtRate: [0, 20],
  buyerDebt: [0, 50000],
  buyerDebtRate: [0, 20],
  buyerDA: [0, 10000],
  targetDA: [0, 10000],
  targetBookEquity: [-10000, 50000],
  intangibles: [0, 10000],
  intangibleLife: [1, 30],
  ppe: [0, 10000],
  ppeLife: [1, 30],
  taxBasis: [0, 100],
  fees: [0, 1000],
  feeDeduct: [0, 100],
  interestShield: [0, 100],
  revenueSynergy: [0, 2000],
  contributionMargin: [0, 100],
  disSynergy: [0, 500],
  reinvestment: [0, 100],
  targetGrowth: [0, 25],
  targetROIC: [1, 50],
  terminalGrowth: [0, 5],
  terminalROIC: [1, 50],
  wacc: [1, 25],
  synergyDiscount: [1, 30],
  synergyYears: [3, 20],
  delay: [0, 10],
  execution: [0, 150],
  capitalRelease: [0, 1000],
  riskLow: [0, 150],
  riskMode: [0, 150],
  riskHigh: [0, 150],
  riskDelay: [0, 5],
  riskOverrun: [0, 200],
};
const INTEGERS = [
  "intangibleLife",
  "ppeLife",
  "synergyYears",
  "delay",
  "riskDelay",
];
function targetNOPAT(s) {
  const t = 1 - s.tax / 100;
  return (
    (s.targetNI +
      ((s.targetDebt * s.targetDebtRate) / 100) * t -
      ((s.targetCash * s.cashYield) / 100) * t) *
    (1 - s.earningsShock / 100)
  );
}
export function validate(s) {
  for (const [k, [lo, hi]] of Object.entries(LIMITS))
    if (
      typeof s[k] !== "number" ||
      !Number.isFinite(s[k]) ||
      s[k] < lo ||
      s[k] > hi
    )
      throw Error(`Недопустимое значение: ${k} (${lo}–${hi})`);
  if (s.stock + s.debt > 100 + 1e-8)
    throw Error("Акции + долг не могут превышать 100%");
  for (const k of INTEGERS)
    if (!Number.isInteger(s[k])) throw Error(`${k}: требуется целое число`);
  if (s.wacc <= s.terminalGrowth)
    throw Error("WACC должен быть выше terminal growth");
  if (s.targetGrowth > s.targetROIC || s.terminalGrowth > s.terminalROIC)
    throw Error("Рост не может превышать ROIC при реинвестировании до 100%");
  if (s.riskLow > s.riskMode || s.riskMode > s.riskHigh)
    throw Error("Для риска нужно: минимум ≤ мода ≤ максимум");
  if (targetNOPAT(s) <= 0)
    throw Error(
      "Операционная прибыль цели после налога должна быть положительной",
    );
  return s;
}
export function normalize(input) {
  const s = { ...BASE };
  for (const k of Object.keys(BASE))
    if (Object.hasOwn(input, k)) s[k] = input[k];
  if (Object.hasOwn(input, "amort") && !Object.hasOwn(input, "intangibles")) {
    s.intangibles = input.amort * 10;
    s.ppe = 0;
  }
  return validate(s);
}
export function synergyAt(s, y) {
  const age = y - s.delay,
    ramp =
      age <= 0
        ? 0
        : age === 1
          ? s.realization / 100
          : age === 2
            ? (s.realization / 100 + 1) / 2
            : 1,
    live = y <= s.synergyYears;
  return {
    ramp: live ? ramp : 0,
    cost: live ? (s.synergy * ramp * s.execution) / 100 : 0,
    revenue: live
      ? (((s.revenueSynergy * s.contributionMargin) / 100) *
          ramp *
          s.execution) /
        100
      : 0,
    dis: live ? s.disSynergy : 0,
  };
}
export function ppa(
  s,
  y = 1,
  price = s.targetPrice * s.targetShares * (1 + s.premium / 100),
) {
  const t = s.tax / 100,
    basis = s.taxBasis / 100,
    da =
      (y <= s.intangibleLife ? s.intangibles / s.intangibleLife : 0) +
      (y <= s.ppeLife ? s.ppe / s.ppeLife : 0),
    uplift = s.intangibles + s.ppe,
    dtl = uplift * (1 - basis) * t,
    remaining =
      s.intangibles * Math.max(0, 1 - y / s.intangibleLife) +
      s.ppe * Math.max(0, 1 - y / s.ppeLife),
    fvNetAssets = s.targetBookEquity + uplift - dtl;
  return {
    uplift,
    dtl,
    fvNetAssets,
    goodwill: Math.max(0, price - fvNetAssets),
    bargain: Math.max(0, fvNetAssets - price),
    da,
    currentTaxShield: da * basis * t,
    deferredTaxRelease: da * (1 - basis) * t,
    closingDTL: remaining * (1 - basis) * t,
    afterTaxDA: da * (1 - t),
  };
}
export function calculate(s, year = 1, priceOverride) {
  validate(s);
  if (!Number.isInteger(year) || year < 1 || year > 20)
    throw Error("Год должен быть от 1 до 20");
  const price =
    priceOverride ?? s.targetPrice * s.targetShares * (1 + s.premium / 100);
  if (!Number.isFinite(price) || price < 0)
    throw Error("Цена должна быть неотрицательной");
  const stockFunding = (price * s.stock) / 100,
    debtFunding = (price * s.debt) / 100,
    cashFunding = price * Math.max(0, 1 - (s.stock + s.debt) / 100),
    cashUsed = cashFunding + s.fees,
    newShares = stockFunding / s.buyerPrice,
    shares = s.buyerShares + newShares,
    t = 1 - s.tax / 100;
  const syn = synergyAt(s, year),
    purchase = ppa(s, year, price),
    nopat = targetNOPAT(s) * (1 + s.targetGrowth / 100) ** (year - 1),
    target =
      nopat -
      ((s.targetDebt * s.targetDebtRate) / 100) * t +
      ((s.targetCash * s.cashYield) / 100) * t;
  const synergies = (syn.cost + syn.revenue - syn.dis) * t,
    interest =
      ((debtFunding * s.rate) / 100) *
      (1 - ((s.tax / 100) * s.interestShield) / 100),
    foregone = ((cashUsed * s.cashYield) / 100) * t,
    integration = (year === 1 ? s.integration : 0) * t,
    fees = year === 1 ? s.fees * (1 - ((s.tax / 100) * s.feeDeduct) / 100) : 0,
    amort = purchase.afterTaxDA;
  const ni =
      s.buyerNI +
      target +
      synergies -
      interest -
      foregone -
      integration -
      fees -
      amort,
    standalone = s.buyerNI / s.buyerShares,
    eps = ni / shares,
    adjustedEPS = (ni + integration + fees + amort) / shares;
  const definitions = [
    [
      "Прибыль Orbit",
      target,
      "NOPAT − проценты по сохранённому долгу после налога + доход на сохранённые деньги после налога.",
      "D1",
    ],
    [
      "Экономия затрат",
      syn.cost * t,
      "Run-rate экономии × доля реализации × execution × (1 − налог).",
      "D1",
    ],
    [
      "Прибыль от выручки",
      syn.revenue * t,
      "Дополнительная выручка × contribution margin × доля реализации × execution × (1 − налог).",
      "M2",
    ],
    [
      "Диссинергии",
      -syn.dis * t,
      "Ежегодные потери EBIT × (1 − налог). Не снижаются вместе с execution.",
      "M2",
    ],
    [
      "Проценты по долгу",
      -interest,
      "Новый долг × ставка × (1 − налог × доступность щита).",
      "W1",
    ],
    [
      "Упущенный доход",
      -foregone,
      "(Деньги на покупку + advisory fees) × cash yield × (1 − налог).",
      "W1",
    ],
    [
      "Интеграция",
      -integration,
      "Разовые расходы первого года × (1 − налог).",
      "W1",
    ],
    [
      "Advisory fees",
      -fees,
      "Расходы на сделку × (1 − налог × вычитаемая доля), только год 1.",
      "I3",
    ],
    [
      "PPA: D&A",
      -amort,
      "D&A − текущий налоговый щит − высвобождение DTL. Оба налоговых эффекта суммарно равны D&A × ставку налога.",
      "I12",
    ],
  ];
  const bridge = definitions.map(([name, amount, formula, source]) => ({
    name,
    amount,
    value: amount / shares,
    formula,
    source,
  }));
  bridge.push({
    name: "Новые акции",
    amount: null,
    value: s.buyerNI / shares - standalone,
    formula:
      "Прибыль покупателя / итоговые акции − прибыль покупателя / исходные акции.",
    source: "I33",
  });
  const buyerEBIT =
      s.buyerNI / t +
      (s.buyerDebt * s.buyerDebtRate) / 100 -
      (s.buyerCash * s.cashYield) / 100,
    ebit = buyerEBIT + nopat / t + syn.cost + syn.revenue - syn.dis,
    ebitda = ebit + s.buyerDA + s.targetDA,
    annualInterest =
      (s.buyerDebt * s.buyerDebtRate) / 100 +
      (s.targetDebt * s.targetDebtRate) / 100 +
      (debtFunding * s.rate) / 100,
    totalDebt = s.buyerDebt + s.targetDebt + debtFunding,
    closingCash = s.buyerCash - cashUsed + s.targetCash;
  return {
    price,
    ev: price + s.targetDebt - s.targetCash,
    stockFunding,
    debtFunding,
    cashFunding,
    cashUsed,
    newShares,
    shares,
    target,
    nopat,
    synergies,
    interest,
    foregone,
    integration,
    fees,
    amort,
    ni,
    standalone,
    eps,
    adjustedEPS,
    accretion: eps / standalone - 1,
    bridge,
    realized: syn.ramp,
    ppa: purchase,
    cashFeasible: cashUsed <= s.buyerCash + 1e-8,
    sources: stockFunding + debtFunding + cashUsed,
    uses: price + s.fees,
    totalDebt,
    closingCash,
    ebitda,
    netLeverage: ebitda > 0 ? (totalDebt - closingCash) / ebitda : null,
    interestCoverage:
      annualInterest > 0 ? (ebit - purchase.da) / annualInterest : null,
  };
}
export function breakEven(s, year = 1) {
  const r = calculate(s, year, 0),
    cashFraction = Math.max(0, 1 - (s.stock + s.debt) / 100),
    c =
      (((s.debt / 100) * s.rate) / 100) *
        (1 - ((s.tax / 100) * s.interestShield) / 100) +
      ((cashFraction * s.cashYield) / 100) * (1 - s.tax / 100) +
      (r.standalone * s.stock) / 100 / s.buyerPrice,
    benefit = r.ni - s.buyerNI;
  if (benefit < 0) return { kind: "none", price: null, premium: null };
  if (c === 0) return { kind: "unbounded", price: null, premium: null };
  const price = benefit / c;
  return {
    kind: "finite",
    price,
    premium: (price / (s.targetShares * s.targetPrice) - 1) * 100,
    cashFeasible: price * cashFraction + s.fees <= s.buyerCash + 1e-8,
  };
}
export function valuation(s) {
  validate(s);
  const t = 1 - s.tax / 100,
    w = s.wacc / 100,
    g = s.targetGrowth / 100,
    terminalG = s.terminalGrowth / 100,
    k = s.synergyDiscount / 100,
    nopat1 = targetNOPAT(s);
  let targetPV = 0;
  const targetFlows = [];
  for (let y = 1; y <= 5; y++) {
    const nopat = nopat1 * (1 + g) ** (y - 1),
      reinvest = (nopat * g) / (s.targetROIC / 100),
      fcff = nopat - reinvest,
      pv = fcff / (1 + w) ** y;
    targetPV += pv;
    targetFlows.push({ year: y, nopat, reinvest, fcff, pv });
  }
  const terminalNOPAT = targetFlows[4].nopat * (1 + terminalG),
    terminalReinvestment = terminalG / (s.terminalROIC / 100),
    terminalFCFF = terminalNOPAT * (1 - terminalReinvestment),
    terminalValue = terminalFCFF / (w - terminalG),
    terminalPV = terminalValue / (1 + w) ** 5,
    enterpriseValue = targetPV + terminalPV,
    equityValue = enterpriseValue - s.targetDebt + s.targetCash;
  let synergyPV = 0,
    ppaTaxPV = 0;
  const synergyFlows = [],
    horizon = Math.max(s.synergyYears, s.intangibleLife, s.ppeLife);
  for (let y = 1; y <= horizon; y++) {
    const syn = synergyAt(s, y),
      nopat = (syn.cost + syn.revenue - syn.dis) * t,
      reinvest = (Math.max(0, nopat) * s.reinvestment) / 100,
      integration = y === 1 ? s.integration * t : 0,
      release = y === 1 ? s.capitalRelease : 0,
      fcff = nopat - reinvest - integration + release,
      pv = fcff / (1 + k) ** y,
      shield = ppa(s, y).currentTaxShield / (1 + k) ** y;
    synergyPV += pv;
    ppaTaxPV += shield;
    synergyFlows.push({
      year: y,
      nopat,
      reinvest,
      integration,
      release,
      fcff,
      pv,
      ppaShieldPV: shield,
    });
  }
  const feeCost = s.fees * (1 - ((s.tax / 100) * s.feeDeduct) / 100),
    valueCeiling = equityValue + synergyPV + ppaTaxPV - feeCost,
    r = calculate(s),
    surplus = valueCeiling - r.price,
    oldOwnership = s.buyerShares / r.shares,
    acquirerNPV = oldOwnership * surplus,
    marketEquity = s.targetPrice * s.targetShares;
  return {
    targetFlows,
    terminalNOPAT,
    terminalReinvestment,
    terminalFCFF,
    terminalValue,
    terminalPV,
    enterpriseValue,
    equityValue,
    terminalShare: terminalPV / enterpriseValue,
    synergyFlows,
    synergyPV,
    ppaTaxPV,
    feeCost,
    valueCeiling,
    surplus,
    oldOwnership,
    acquirerNPV,
    premiumPaid: r.price - marketEquity,
    mispricing: equityValue - marketEquity,
    sellerValueGain: r.price - equityValue + (1 - oldOwnership) * surplus,
  };
}
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function triangular(u, lo, mode, hi) {
  if (lo === hi) return lo;
  const f = (mode - lo) / (hi - lo);
  return u < f
    ? lo + Math.sqrt(u * (hi - lo) * (mode - lo))
    : hi - Math.sqrt((1 - u) * (hi - lo) * (hi - mode));
}
export function simulate(s, year = 1, count = 1000, seed = 20261130) {
  validate(s);
  if (!Number.isInteger(count) || count < 10 || count > 10000)
    throw Error("Число прогонов 10–10000");
  if (
    s.delay + s.riskDelay > 10 ||
    s.integration * (1 + s.riskOverrun / 100) > 1500
  )
    throw Error(
      "Диапазон риска выходит за пределы модели: задержка ≤ 10 лет, интеграция ≤ 1500",
    );
  const random = rng(seed),
    rows = [];
  for (let i = 0; i < count; i++) {
    const execution = triangular(random(), s.riskLow, s.riskMode, s.riskHigh),
      delay = s.delay + Math.floor(random() * (s.riskDelay + 1)),
      stress =
        s.riskHigh === s.riskLow
          ? 0
          : (s.riskHigh - execution) / (s.riskHigh - s.riskLow),
      integration = s.integration * (1 + (s.riskOverrun / 100) * stress),
      sample = { ...s, execution, delay, integration },
      v = valuation(sample),
      r = calculate(sample, year);
    rows.push({
      npv: v.acquirerNPV,
      eps: r.accretion,
      execution,
      delay,
      integration,
    });
  }
  const sorted = rows.map((x) => x.npv).sort((a, b) => a - b),
    q = (p) => {
      const idx = (count - 1) * p,
        lo = Math.floor(idx);
      return sorted[lo] + (sorted[Math.ceil(idx)] - sorted[lo]) * (idx - lo);
    };
  return {
    seed,
    count,
    year,
    p10: q(0.1),
    p50: q(0.5),
    p90: q(0.9),
    positiveShare: rows.filter((x) => x.npv > 0).length / count,
    conflictShare: rows.filter((x) => x.eps > 0 && x.npv < 0).length / count,
    rows,
  };
}
