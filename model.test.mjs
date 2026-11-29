import test from "node:test";
import assert from "node:assert/strict";
import {
  BASE,
  calculate,
  breakEven,
  validate,
  valuation,
  ppa,
  simulate,
  normalize,
  triangular,
} from "./model.js";
const close = (a, b, tol = 1e-8) =>
  assert.ok(Math.abs(a - b) < tol, `${a} ≠ ${b}`);
const clean = {
  ...BASE,
  synergy: 0,
  revenueSynergy: 0,
  disSynergy: 0,
  integration: 0,
  intangibles: 0,
  ppe: 0,
  fees: 0,
  targetDebt: 0,
  targetCash: 0,
  targetGrowth: 0,
  terminalGrowth: 0,
  capitalRelease: 0,
};
test("independent hand calculation: all-stock 120 / 55", () => {
  const r = calculate({
    ...clean,
    buyerNI: 100,
    buyerShares: 50,
    buyerPrice: 60,
    targetNI: 20,
    targetShares: 10,
    targetPrice: 30,
    premium: 0,
    stock: 100,
    debt: 0,
  });
  close(r.newShares, 5);
  close(r.eps, 120 / 55);
  close(r.accretion, 1 / 11);
});
test("independent research case: fees, revenue margin, PPA, cash drag", () => {
  const r = calculate(BASE);
  close(r.price, 3900);
  close(r.cashUsed, 820);
  close(r.synergies, (120 * 0.6 + 100 * 0.3 * 0.6 - 20) * 0.75);
  close(r.interest, 70.2);
  close(r.foregone, 18.45);
  close(r.fees, 40);
  close(r.amort, 60);
  close(r.ni, 783.85);
  close(r.eps, 783.85 / 219.5);
});
test("bridge identity, funding conservation, analytic boundary over 108 combinations", () => {
  for (const stock of [0, 20, 60, 100])
    for (const debt of [0, 20, 40, 100 - stock]) {
      if (stock + debt > 100) continue;
      for (const year of [1, 3, 5])
        for (const rate of [0, 6, 20]) {
          const s = { ...BASE, stock, debt, rate },
            r = calculate(s, year);
          close(r.sources, r.uses);
          close(r.stockFunding + r.debtFunding + r.cashFunding, r.price);
          close(
            r.standalone + r.bridge.reduce((sum, x) => sum + x.value, 0),
            r.eps,
          );
          const b = breakEven(s, year);
          if (b.kind === "finite") {
            close(calculate(s, year, b.price).accretion, 0);
            assert.ok(calculate(s, year, b.price + 1).accretion < 0);
          }
        }
    }
});
test("existing target interest is not subtracted twice in year 1", () =>
  close(calculate(BASE).target, BASE.targetNI));
test("target operating growth is reconciled to net income", () =>
  close(calculate(BASE, 3).target, 198 * 1.05 ** 2 - 22.5 + 4.5));
test("fee cash drag persists; expense only in year 1", () => {
  const r = calculate(BASE, 2);
  close(r.fees, 0);
  close(r.integration, 0);
  close(r.foregone, 18.45);
});
test("no double tax on target NI", () =>
  close(calculate({ ...BASE, tax: 40 }).target, BASE.targetNI));
test("cost savings and revenue margin are distinct", () => {
  const s = {
    ...clean,
    synergy: 100,
    revenueSynergy: 200,
    contributionMargin: 20,
    realization: 100,
  };
  close(calculate(s).synergies, 105);
});
test("PPA DTL, goodwill and tax split by hand", () => {
  const q = ppa(BASE);
  close(q.dtl, 150);
  close(q.fvNetAssets, 1350);
  close(q.goodwill, 2550);
  close(q.da, 80);
  close(q.currentTaxShield, 0);
  close(q.deferredTaxRelease, 20);
  close(q.closingDTL, 130);
});
test("tax basis moves cash vs deferred tax, not accounting EPS under stated convention", () => {
  const a = calculate(BASE),
    b = calculate({ ...BASE, taxBasis: 100 });
  close(a.eps, b.eps);
  close(b.ppa.dtl, 0);
  close(b.ppa.currentTaxShield, 20);
  close(b.ppa.goodwill, 2400);
  assert.ok(
    valuation({ ...BASE, taxBasis: 100 }).acquirerNPV >
      valuation(BASE).acquirerNPV,
  );
});
test("sum of DTL releases equals opening liability", () => {
  const s = { ...BASE, taxBasis: 35 };
  let total = 0;
  for (let y = 1; y <= 30; y++) total += ppa(s, y).deferredTaxRelease;
  close(total, ppa(s).dtl);
  close(ppa(s, 30).closingDTL, 0);
});
test("D&A stops at useful life", () => {
  close(ppa(BASE, 5).da, 80);
  close(ppa(BASE, 6).da, 40);
  close(ppa(BASE, 11).da, 0);
});
test("advisory fees do not enter goodwill", () =>
  close(ppa({ ...BASE, fees: 900 }).goodwill, ppa(BASE).goodwill));
test("bargain purchase is flagged, not silently booked into EPS", () => {
  const s = { ...clean, targetBookEquity: 5000 },
    r = calculate(s);
  assert.ok(r.ppa.bargain > 0);
  close(r.ppa.goodwill, 0);
  close(calculate({ ...s, targetBookEquity: 0 }).eps, r.eps);
});
test("restricted interest shield reduces EPS", () =>
  assert.ok(
    calculate({ ...BASE, interestShield: 0 }).eps < calculate(BASE).eps,
  ));
test("cash feasibility includes fees", () => {
  assert.equal(calculate({ ...BASE, buyerCash: 800 }).cashFeasible, false);
  assert.equal(calculate({ ...BASE, buyerCash: 820 }).cashFeasible, true);
});
test("all-cash free financing has no finite EPS ceiling", () =>
  assert.equal(
    breakEven({ ...clean, stock: 0, debt: 0, cashYield: 0 }).kind,
    "unbounded",
  ));
test("negative operating contribution has no nonnegative EPS boundary", () =>
  assert.equal(
    breakEven({
      ...BASE,
      targetNI: 1,
      synergy: 0,
      revenueSynergy: 0,
      integration: 500,
    }).kind,
    "none",
  ));
test("DCF zero-growth perpetuity independent numerical identity", () => {
  const s = { ...clean, wacc: 10, targetNI: 200 };
  close(valuation(s).enterpriseValue, 2000);
});
test("when ROIC equals WACC, growth does not create value", () => {
  const s = {
    ...clean,
    wacc: 10,
    targetROIC: 10,
    terminalROIC: 10,
    targetNI: 200,
  };
  close(
    valuation({ ...s, targetGrowth: 4, terminalGrowth: 4 }).enterpriseValue,
    valuation(s).enterpriseValue,
  );
});
test("cash and debt bridge from enterprise to equity", () => {
  const v = valuation(BASE);
  close(v.equityValue, v.enterpriseValue - 600 + 200);
});
test("operating value independent of acquisition financing at fixed WACC", () =>
  close(
    valuation({ ...BASE, stock: 100, debt: 0 }).valueCeiling,
    valuation({ ...BASE, stock: 0, debt: 100 }).valueCeiling,
  ));
test("stock sharing reconciles seller and acquirer total gain", () => {
  const v = valuation(BASE);
  close(
    v.acquirerNPV + v.sellerValueGain,
    v.synergyPV + v.ppaTaxPV - v.feeCost,
  );
});
test("value break-even is distinct from EPS break-even", () => {
  const v = valuation(BASE),
    s = {
      ...BASE,
      targetPrice: v.valueCeiling / BASE.targetShares,
      premium: 0,
    };
  close(valuation(s).acquirerNPV, 0);
  assert.notEqual(breakEven(BASE).price, v.valueCeiling);
});
test("EPS can accrete while NPV is negative", () => {
  assert.ok(calculate(BASE, 3).accretion > 0);
  assert.ok(valuation(BASE).acquirerNPV < 0);
});
test("integration is deducted once from synergy cash flows", () => {
  const a = valuation({ ...clean, integration: 100 }),
    b = valuation(clean);
  close(b.synergyPV - a.synergyPV, 75 / 1.11);
});
test("delay reduces PV and does not extend synergy expiry", () => {
  const a = valuation(BASE),
    b = valuation({ ...BASE, delay: 2 });
  assert.ok(b.synergyPV < a.synergyPV);
  close(b.synergyFlows.find((x) => x.year === 11)?.nopat ?? 0, 0);
});
test("capital release affects value but not EPS", () => {
  const s = { ...BASE, capitalRelease: 100 };
  close(calculate(s).eps, calculate(BASE).eps);
  close(valuation(s).synergyPV - valuation(BASE).synergyPV, 100 / 1.11);
});
test("adjusted EPS explicitly reconciles after-tax addbacks", () => {
  const r = calculate(BASE);
  close(r.adjustedEPS - r.eps, (r.integration + r.fees + r.amort) / r.shares);
});
test("triangular inverse CDF endpoints and degenerate case", () => {
  close(triangular(0, 0, 50, 100), 0);
  close(triangular(1, 0, 50, 100), 100);
  close(triangular(0.5, 0, 50, 100), 50);
  close(triangular(0.1, 80, 80, 80), 80);
});
test("Monte Carlo is reproducible, bounded and quantiles ordered", () => {
  const a = simulate(BASE, 3, 100),
    b = simulate(BASE, 3, 100);
  assert.deepEqual(a, b);
  assert.ok(a.p10 <= a.p50 && a.p50 <= a.p90);
  for (const r of a.rows) {
    assert.ok(r.execution >= 40 && r.execution <= 110);
    assert.ok(r.delay >= 0 && r.delay <= 2);
    assert.ok(r.integration >= 80 && r.integration <= 120);
  }
});
test("zero uncertainty returns deterministic result", () => {
  const s = {
      ...BASE,
      riskLow: 100,
      riskMode: 100,
      riskHigh: 100,
      riskDelay: 0,
      riskOverrun: 0,
    },
    r = simulate(s, 3, 20);
  close(r.p10, valuation(s).acquirerNPV);
  close(r.p10, r.p90);
});
test("reject invalid finances, growth, distributions and simulation overflow", () => {
  for (const x of [
    { rate: NaN },
    { stock: 90, debt: 20 },
    { buyerShares: 0 },
    { wacc: 2, terminalGrowth: 2 },
    { targetGrowth: 20, targetROIC: 10 },
    { riskLow: 100, riskMode: 80 },
    { intangibleLife: 2.5 },
  ])
    assert.throws(() => validate({ ...BASE, ...x }));
  assert.throws(() => simulate({ ...BASE, integration: 1500 }));
  assert.throws(() => calculate(BASE, 0));
  assert.throws(() => calculate(BASE, 1, -1));
});
test("legacy model migration is explicit and drops unknown keys", () => {
  const s = normalize({ amort: 25, unknown: "junk" });
  close(s.intangibles, 250);
  close(s.ppe, 0);
  assert.equal(s.unknown, undefined);
});
