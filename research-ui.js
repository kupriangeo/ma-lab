import {
  BASE,
  LIMITS,
  VERSION,
  calculate,
  valuation,
  simulate,
  ppa,
} from "./model.js?v=en-20261130";
import { SOURCES, CONVENTIONS, REVIEW_DATE, sourceLink } from "./sources.js?v=en-20261130";
const $ = (id) => document.getElementById(id),
  n = (x, d = 1) =>
    Number.isFinite(x)
      ? x.toLocaleString("en-US", {
          minimumFractionDigits: d,
          maximumFractionDigits: d,
        })
      : "N/A",
  m = (x) => (x < 0 ? "−$" : "$") + n(Math.abs(x), 0) + "m",
  p = (x) => n(x * 100) + "%",
  e = (x) => "$" + n(x, 2);
let ctx,
  riskResult = null,
  riskKey = null;
const F = {
  valuation: {
    title: "Valuation assumptions",
    source: "D2",
    note: "Rates and growth are your assumptions in nominal USD. Target WACC is not derived from the acquirer's debt rate. The synergy discount rate should reflect cash-flow risk; avoid adding execution risk twice if it is already reflected in expected cash flows.",
    fields: {
      wacc: ["Target WACC", "%"],
      targetGrowth: ["NOPAT growth, years 2–5", "%"],
      targetROIC: ["Incremental ROIC", "%"],
      terminalGrowth: ["Terminal growth g", "%"],
      terminalROIC: ["Terminal ROIC", "%"],
      synergyDiscount: ["Synergy discount rate", "%"],
      reinvestment: ["Reinvestment of positive synergy NOPAT", "%"],
    },
  },
  synergy: {
    title: "Synergy drivers",
    source: "M2",
    note: "Run-rate is the annual outcome at full implementation. Revenue is not earnings. Execution scales cost and revenue synergies; dis-synergies remain. Capital release is a one-time release of working capital, not recurring income.",
    fields: {
      synergy: ["Cost savings, EBIT", "m"],
      revenueSynergy: ["Incremental revenue", "m"],
      contributionMargin: ["Revenue contribution margin", "%"],
      disSynergy: ["Annual EBIT losses", "m"],
      realization: ["Realization in the first active year", "%"],
      execution: ["Run-rate execution", "%"],
      delay: ["Implementation delay", "years"],
      synergyYears: ["Final synergy year after closing", "year"],
      integration: ["Integration, end of year 1", "m"],
      capitalRelease: ["Capital release, end of year 1", "m"],
    },
  },
  accounting: {
    title: "Structure, tax & PPA",
    source: "I3",
    note: "Target debt is retained and target cash remains in the group. Financing shares apply only to equity consideration. Fees are paid from acquirer cash. Tax basis is the fraction of the step-up eligible for current deductions; the remainder creates a DTL.",
    fields: {
      targetDebt: ["Existing Orbit debt", "m"],
      targetCash: ["Orbit cash", "m"],
      targetDebtRate: ["Existing Orbit debt rate", "%"],
      buyerDebt: ["Existing Meridian debt", "m"],
      buyerDebtRate: ["Existing Meridian debt rate", "%"],
      buyerDA: ["Existing Meridian D&A / year", "m"],
      targetDA: ["Existing Orbit D&A / year", "m"],
      targetBookEquity: ["Orbit book equity", "m"],
      intangibles: ["Incremental FV of identifiable intangibles", "m"],
      intangibleLife: ["Intangible asset useful life", "years"],
      ppe: ["Incremental FV of PPE", "m"],
      ppeLife: ["PPE useful life", "years"],
      taxBasis: ["Step-up share with a new tax basis", "%"],
      fees: ["Advisory and legal fees", "m"],
      feeDeduct: ["Tax-deductible share of fees", "%"],
      interestShield: ["New-debt tax-shield availability", "%"],
    },
  },
  risk: {
    title: "Risk distributions",
    source: "D1",
    note: "Author-defined scenario model. Execution: triangular(min, mode, max), shared by cost and revenue synergies. Additional delay: discrete uniform from 0 to max. Integration overruns increase linearly as execution declines. Results are conditional model frequencies, not the probability of a real deal succeeding.",
    fields: {
      riskLow: ["Execution: minimum", "%"],
      riskMode: ["Execution: mode", "%"],
      riskHigh: ["Execution: maximum", "%"],
      riskDelay: ["Maximum additional delay", "years"],
      riskOverrun: ["Maximum integration overrun", "%"],
    },
  },
};
function edit(group) {
  const f = F[group],
    s = ctx.getState();
  ctx.modal(
    f.title,
    `<p>${f.note}</p><p>${sourceLink(f.source)}</p><form id="researchForm"><div class="data-grid">${Object.entries(
      f.fields,
    )
      .map(
        ([key, [label, unit]]) =>
          `<label>${label}, ${unit}<input name="${key}" type="number" required min="${LIMITS[key][0]}" max="${LIMITS[key][1]}" step="${["intangibleLife", "ppeLife", "delay", "synergyYears", "riskDelay"].includes(key) ? "1" : "any"}" value="${s[key]}"></label>`,
      )
      .join(
        "",
      )}</div><p id="formError" role="alert" class="negative"></p><button class="primary">Apply assumptions</button></form>`,
  );
  $("researchForm").onsubmit = (ev) => {
    ev.preventDefault();
    const next = { ...s };
    for (const [k, v] of new FormData(ev.target)) next[k] = Number(v);
    try {
      ctx.apply(next);
      $("modal").close();
      ctx.toast("Assumptions updated across all linked calculations");
    } catch (err) {
      $("formError").textContent = err.message;
    }
  };
}
const row = (label, value, cls = "") =>
  `<div class="audit-row ${cls}"><span>${label}</span><strong>${value}</strong></div>`;
const table = (heads, rows) =>
  `<div class="table-scroll"><table class="finance-table"><thead><tr>${heads.map((h) => "<th>" + h + "</th>").join("")}</tr></thead><tbody>${rows.map((r) => "<tr>" + r.map((c) => "<td>" + c + "</td>").join("") + "</tr>").join("")}</tbody></table></div>`;
export function setupResearch(api) {
  ctx = api;
  $("researchPanels").innerHTML = `
<section class="panel research-section" id="value"><div class="panel-title"><div><div class="eyebrow">VALUE ≠ EARNINGS</div><h2>EPS rises. What about value?</h2><p>Two independent measures of the same deal. Every result is linked to the deal builder.</p></div><button class="outline" id="trapBtn">Show the EPS trap</button></div><div class="value-dashboard"><div class="value-verdict"><div class="eyebrow">NPV TO EXISTING ACQUIRER SHAREHOLDERS</div><strong id="npvValue"></strong><p id="valueInterpretation"></p><div id="quadrants" class="quadrants"></div></div><div id="valueBridge" class="value-bridge"></div></div><div class="research-actions"><button data-edit="valuation" class="outline">DCF assumptions</button><button id="dcfBtn" class="text-button">Inspect FCFF & terminal value</button><button id="valueFormulaBtn" class="text-button">Who captures the value?</button></div><div id="dcfSummary" class="research-note"></div><div class="source-inline">${sourceLink("D1")} ${sourceLink("M1")}</div><details><summary>NPV sensitivity: target WACC × terminal growth</summary><div id="dcfMatrix"></div><p class="research-note">Amounts show existing acquirer shareholders' NPV in USD millions. The synergy discount rate is held constant. An em dash indicates an invalid combination: WACC ≤ g or g > ROIC.</p></details></section>
<section class="panel research-section" id="synergies"><div class="panel-title"><div><div class="eyebrow">UNDERWRITE THE THESIS</div><h2>From a promise to cash flow</h2><p>Cost savings, revenue and capital contribute to value in different ways.</p></div><button class="outline" data-edit="synergy">Edit synergies</button></div><div id="synergyLedger"></div><div class="source-inline">${sourceLink("M2")}</div><details><summary>How to test the investment thesis</summary><div class="thesis-grid"><article><h3>Cost savings</h3><p>Check the cost base, duplicate roles, one-time costs, initiative owner and launch month. Verify that savings are not already included in the standalone forecast.</p></article><article><h3>Incremental revenue</h3><p>Assess customer overlap, churn, achievable attach rates and contribution margins. Revenue growth must withstand commercial diligence.</p></article><article><h3>Capital & technology</h3><p>A release of net working capital must be demonstrably sustainable. Test an AI thesis through costs, revenue and investment, rather than an automatic valuation uplift.</p></article></div><p class="research-note">Author-defined diligence checklist. All numerical assumptions in this case are synthetic and are not supported by company documents.</p>${sourceLink("B1")} ${sourceLink("I26")}</details></section>
<section class="panel research-section" id="accounting"><div class="panel-title"><div><div class="eyebrow">FOLLOW THE MONEY</div><h2>Deal structure & purchase accounting</h2><p>Equity value, financing and the accounting residual are distinct measures.</p></div><button class="outline" data-edit="accounting">PPA & debt assumptions</button></div><div class="accounting-grid"><article><h3>Sources & uses at closing</h3><div id="sourcesUses"></div></article><article><h3>Purchase price allocation</h3><div id="ppaBridge"></div></article></div><div class="research-actions"><button id="ppaScheduleBtn" class="text-button">Tax & amortization schedule</button><button id="adjustedBtn" class="text-button">Reconcile model & adjusted EPS</button></div><div id="accountingWarnings" class="research-note"></div><div id="creditMetrics" class="credit-grid"></div><p class="research-note">Debt metrics are diagnostic: closing balances without a subsequent cash sweep; EBITDA before one-time integration costs and fees; interest coverage uses EBIT after PPA D&A. These are not contractual covenants.</p><div class="source-inline">${sourceLink("I3")} ${sourceLink("I12")} ${sourceLink("I36")}</div></section>
<section class="panel research-section" id="risk"><div class="panel-title"><div><div class="eyebrow">EXECUTION IS A DISTRIBUTION</div><h2>How fragile is the outcome?</h2><p>1,000 reproducible scenarios for execution, delays and integration overruns.</p></div><button data-edit="risk" class="outline">Distributions</button></div><div id="riskAssumptions" class="research-note"></div><div class="research-actions"><button id="runRisk" class="primary compact">Run 1,000 scenarios</button><button id="exportRisk" class="text-button" disabled>Export results</button></div><div id="riskResults" aria-live="polite"><p class="empty">Set the ranges and run the simulation. Results reflect your assumptions, not a historical sample of deals.</p></div></section>`;
  document
    .querySelectorAll("[data-edit]")
    .forEach((el) => (el.onclick = () => edit(el.dataset.edit)));
  $("trapBtn").onclick = () => {
    ctx.apply({ ...BASE }, 3);
    ctx.toast("Base case, year 3: compare EPS accretion with negative NPV");
  };
  $("dcfBtn").onclick = showDCF;
  $("valueFormulaBtn").onclick = showAllocation;
  $("ppaScheduleBtn").onclick = showPPA;
  $("adjustedBtn").onclick = showAdjusted;
  $("runRisk").onclick = () => {
    try {
      const s = ctx.getState(),
        year = ctx.getYear();
      riskResult = simulate(s, year);
      riskKey = JSON.stringify([s, year]);
      renderRisk();
      ctx.toast("Scenarios calculated · seed 20261130");
    } catch (err) {
      ctx.toast(err.message);
    }
  };
  $("exportRisk").onclick = () => {
    if (
      riskResult &&
      riskKey === JSON.stringify([ctx.getState(), ctx.getYear()])
    )
      ctx.downloadJSON(
        {
          version: VERSION,
          inputs: ctx.getState(),
          method: F.risk.note,
          ...riskResult,
        },
        "ma-lab-risk.json",
      );
  };
  $("sources").innerHTML =
    `<div class="panel-title"><div><div class="eyebrow">EVIDENCE, NOT AUTHORITY BY DESIGN</div><h2>Sources & model boundaries</h2><p>Reviewed: November 30, 2026 · ${SOURCES.length} sources · accounting requirements are distinguished from author-defined assumptions.</p></div></div><div class="source-grid">${SOURCES.map((s) => `<details class="source-card"><summary><span class="source-id">${s.id}</span><span>${s.title}<small>${s.kind} · ${s.date}</small></span></summary><p>${s.scope}</p><p><b>Application:</b> ${s.use}</p><a href="${s.url}" target="_blank" rel="noopener noreferrer">Read the original source</a></details>`).join("")}</div><details class="panel model-boundaries"><summary>Model conventions & excluded features</summary><ol>${CONVENTIONS.map((c) => "<li>" + c + "</li>").join("")}</ol><p>Not implemented: a full three-statement forecast, refinancing and issuance costs, earn-outs, NCI, diluted EPS, jurisdiction-specific taxes, CGU impairment or antitrust analysis. Merger NPV is not an IAS 36 test. The numerical risk distributions are not empirically calibrated. The standards do not certify this application's results.</p></details>`;
}
export function renderResearch(s, year) {
  const r = calculate(s, year),
    v = valuation(s);
  $("npvValue").textContent = m(v.acquirerNPV);
  $("npvValue").className = v.acquirerNPV < 0 ? "negative" : "positive";
  const neutral = Math.abs(v.acquirerNPV) < 1e-7;
  $("valueInterpretation").textContent =
    `${neutral ? "Value neutral" : v.acquirerNPV > 0 ? "Value creation" : "Value destruction"} under the selected assumptions. Year ${year} EPS ${r.accretion >= 0 ? "accretion" : "dilution"}: ${p(r.accretion)}.${!r.cashFeasible ? " The consideration mix has a cash shortfall." : ""}`;
  $("quadrants").innerHTML = [
    ["EPS accretion / NPV > 0", true, true],
    ["EPS accretion / NPV < 0", true, false],
    ["EPS dilution / NPV > 0", false, true],
    ["EPS dilution / NPV < 0", false, false],
  ]
    .map(
      ([label, ep, np]) =>
        `<div class="${r.accretion >= 0 === ep && v.acquirerNPV >= 0 === np ? "chosen" : ""}">${label}</div>`,
    )
    .join("");
  $("valueBridge").innerHTML =
    row("Standalone equity: target DCF", m(v.equityValue)) +
    row("PV of net operating synergies", m(v.synergyPV)) +
    row("PV of PPA cash tax shield", m(v.ppaTaxPV)) +
    row("Less after-tax fees", m(-v.feeCost)) +
    row("Value-based price ceiling", m(v.valueCeiling), "audit-total") +
    row("Less equity purchase price", m(-r.price)) +
    row("Deal surplus", m(v.surplus), "audit-total") +
    row("Existing shareholders' ownership", p(v.oldOwnership)) +
    row("Existing acquirer shareholders' NPV", m(v.acquirerNPV), "audit-total");
  $("dcfSummary").textContent =
    `Target WACC ${n(s.wacc)}%; terminal g ${n(s.terminalGrowth)}%; terminal ROIC ${n(s.terminalROIC)}%. Terminal value represents ${p(v.terminalShare)} of EV. Synergies are discounted at ${n(s.synergyDiscount)}% and expire in year ${s.synergyYears}. DCF rates and debt policy are exogenous; changing financing does not automatically recalculate WACC.`;
  const rates = [-2, -1, 0, 1, 2]
      .map((x) => s.wacc + x)
      .filter((x) => x >= 1 && x <= 25),
    growths = [0, 1, 2, 3, 4];
  $("dcfMatrix").innerHTML = table(
    ["WACC / g", ...growths.map((g) => g + "%")],
    rates.map((w) => [
      n(w) + "%",
      ...growths.map((g) => {
        try {
          return m(valuation({ ...s, wacc: w, terminalGrowth: g }).acquirerNPV);
        } catch {
          return "—";
        }
      }),
    ]),
  );
  $("synergyLedger").innerHTML = table(
    ["Driver", "Run-rate assumption", "Year " + year, "Validation"],
    [
      [
        "EBIT savings",
        m(s.synergy),
        m((s.synergy * r.realized * s.execution) / 100),
        "Synthetic assumption",
      ],
      [
        "Revenue → EBIT",
        m(s.revenueSynergy) + " × " + n(s.contributionMargin) + "%",
        m(
          (((s.revenueSynergy * s.contributionMargin) / 100) *
            r.realized *
            s.execution) /
            100,
        ),
        "Margin, not total revenue",
      ],
      [
        "EBIT dis-synergies",
        m(-s.disSynergy),
        m(year <= s.synergyYears ? -s.disSynergy : 0),
        "Independent of execution",
      ],
      [
        "Capital release",
        m(s.capitalRelease),
        m(year === 1 ? s.capitalRelease : 0),
        "FCFF only, not EPS",
      ],
    ],
  );
  $("sourcesUses").innerHTML =
    row("Equity consideration", m(r.price)) +
    row("+ Retained target debt", m(s.targetDebt)) +
    row("− Target cash", m(-s.targetCash)) +
    row("Implied enterprise value", m(r.ev), "audit-total") +
    row("Shares issued to seller", m(r.stockFunding)) +
    row("New debt", m(r.debtFunding)) +
    row("Acquirer cash, including fees", m(r.cashUsed)) +
    row("Sources = uses", m(r.sources) + " = " + m(r.uses), "audit-total");
  $("ppaBridge").innerHTML =
    row("Target book equity", m(s.targetBookEquity)) +
    row("+ Intangible & PPE fair-value step-up", m(r.ppa.uplift)) +
    row("− Opening DTL", m(-r.ppa.dtl)) +
    row("Fair value of net assets", m(r.ppa.fvNetAssets), "audit-total") +
    row("Goodwill", m(r.ppa.goodwill)) +
    row("PPA D&A: year " + year, m(r.ppa.da)) +
    row("Current cash tax shield", m(r.ppa.currentTaxShield)) +
    row("DTL release, noncash", m(r.ppa.deferredTaxRelease));
  $("accountingWarnings").textContent =
    r.ppa.bargain > 0
      ? `Bargain purchase candidate: ${m(r.ppa.bargain)}. PPA must be reassessed under IFRS 3 paragraph 36. A bargain purchase gain is not included in modeled EPS.`
      : `Goodwill is an accounting residual, not the PV of synergies. Advisory fees are excluded from goodwill. ${s.taxBasis === 0 ? "The step-up has zero tax basis: there is no PPA cash tax shield, but the DTL is released." : ""}`;
  $("creditMetrics").innerHTML = [
    [
      "Net debt / EBITDA",
      r.netLeverage === null ? "N/A" : n(r.netLeverage, 2) + "×",
    ],
    [
      "EBIT / interest",
      r.interestCoverage === null
        ? "No interest expense"
        : n(r.interestCoverage, 2) + "×",
    ],
    ["Model EPS", e(r.eps)],
    ["Adjusted EPS*", e(r.adjustedEPS)],
  ]
    .map(
      ([label, value]) =>
        `<div><span>${label}</span><strong>${value}</strong></div>`,
    )
    .join("");
  $("riskAssumptions").textContent =
    `Execution: triangular(${s.riskLow}%, ${s.riskMode}%, ${s.riskHigh}%). Additional delay: 0–${s.riskDelay} years. Integration overrun: up to ${s.riskOverrun}%. Seed: 20261130. EPS for year ${year}. Dis-synergies are fixed; synergy expiry is not extended.`;
  if (riskResult && riskKey !== JSON.stringify([s, year])) {
    $("riskResults").innerHTML =
      '<p class="empty">Assumptions changed. Rerun the risk analysis; previous results no longer match the model.</p>';
    $("exportRisk").disabled = true;
  } else if (riskResult) renderRisk();
}
function showDCF() {
  const s = ctx.getState(),
    v = valuation(s);
  ctx.modal(
    "DCF · from NOPAT to value",
    `<div class="formula">NOPAT₁ = (NI + interest × (1 − T) − cash income × (1 − T)) × (1 − shock)<br>FCFF = NOPAT × (1 − g / ROIC)<br>TV₅ = NOPAT₆ × (1 − g_terminal / ROIC_terminal) / (WACC − g_terminal)</div>${table(
      ["Year", "NOPAT", "Reinvestment", "FCFF", "PV FCFF"],
      v.targetFlows.map((x) => [
        x.year,
        n(x.nopat),
        n(x.reinvest),
        n(x.fcff),
        n(x.pv),
      ]),
    )}${row("Terminal FCFF", m(v.terminalFCFF))}${row("PV terminal value", m(v.terminalPV))}${row("Enterprise value DCF", m(v.enterpriseValue))}${row("Equity = EV − debt + cash", m(v.equityValue), "audit-total")}<h3>Synergy cash flows, USD millions</h3>${table(
      ["Year", "NOPAT", "Reinvest", "Integration", "Capital", "FCFF", "PV"],
      v.synergyFlows
        .filter((x) => x.year <= s.synergyYears)
        .map((x) => [
          x.year,
          n(x.nopat),
          n(x.reinvest),
          n(x.integration),
          n(x.release),
          n(x.fcff),
          n(x.pv),
        ]),
    )}<p>Goodwill and book D&A are not deducted from FCFF. The PPA cash tax shield is added separately only when there is a new tax basis. New-debt interest is not deducted from unlevered FCFF.</p>${sourceLink("D2")} ${sourceLink("D3")}`,
  );
}
function showAllocation() {
  const s = ctx.getState(),
    r = calculate(s),
    v = valuation(s);
  ctx.modal(
    "Price, premium & value allocation",
    `<div class="formula">α = existing shareholders' shares / total shares = ${p(v.oldOwnership)}<br>Surplus = V_target + PV_synergy + PV_tax − fees − consideration = ${m(v.surplus)}<br>Existing shareholders' NPV = α × surplus = ${m(v.acquirerNPV)}</div>${row("Premium to target market price", m(v.premiumPaid))}${row("Target DCF equity less its market cap", m(v.mispricing))}${row("Seller gain relative to standalone intrinsic value", m(v.sellerValueGain))}<p>The seller receives cash and a stake in the combined company, and therefore participates in the surplus. The derivation assumes acquirer market cap equals intrinsic value, shares are issued at that price and all synergies arise from the deal. The acquirer's future share price is not forecast.</p><p>This is an author-derived algebraic result based on conservation of value, not a quoted formula. Total surplus is allocated in proportion to post-deal ownership after paying the price. Neither EPS accretion nor a large premium alone determines the sign of NPV.</p>${sourceLink("D1")} ${sourceLink("M1")}`,
  );
}
function showPPA() {
  const s = ctx.getState();
  ctx.modal(
    "PPA · current & deferred tax",
    `<div class="formula">DTL₀ = step-up × (1 − new tax-basis fraction) × T<br>Current shield = D&A × tax-basis fraction × T<br>DTL release = D&A × (1 − tax-basis fraction) × T</div>${table(
      ["Year", "D&A", "Cash shield", "DTL release", "Closing DTL"],
      Array.from({ length: Math.max(s.intangibleLife, s.ppeLife) }, (_, i) => {
        const q = ppa(s, i + 1);
        return [
          i + 1,
          n(q.da),
          n(q.currentTaxShield),
          n(q.deferredTaxRelease),
          n(q.closingDTL),
        ];
      }),
    )}<p>The model assumes matching tax and book depreciation/amortization lives for the portion with a new tax basis. The purchase-accounting DTL is not discounted. The cash shield is discounted in DCF; the DTL release is not a cash flow and is excluded.</p>${sourceLink("I12")} ${sourceLink("I38")}`,
  );
}
function showAdjusted() {
  const s = ctx.getState(),
    r = calculate(s, ctx.getYear());
  ctx.modal(
    "Adjusted EPS · explicit reconciliation",
    `${row("Model basic EPS", e(r.eps))}${row("+ After-tax integration / shares", e(r.integration / r.shares))}${row("+ After-tax advisory fees / shares", e(r.fees / r.shares))}${row("+ After-tax PPA D&A / shares", e(r.amort / r.shares))}${row("Adjusted EPS", e(r.adjustedEPS), "audit-total")}<p>*Author-defined adjusted EPS, not a standardized IFRS measure or cash flow. Excluding expenses improves the metric but does not eliminate transaction costs. Price analysis uses actual cash costs.</p>${sourceLink("I33")}`,
  );
}
function renderRisk() {
  const r = riskResult;
  $("exportRisk").disabled = false;
  const min = Math.min(...r.rows.map((x) => x.npv)),
    max = Math.max(...r.rows.map((x) => x.npv)),
    span = max - min || 1,
    bins = Array(20).fill(0);
  for (const x of r.rows)
    bins[Math.min(19, Math.floor(((x.npv - min) / span) * 20))]++;
  const highest = Math.max(...bins);
  $("riskResults").innerHTML =
    `<div class="credit-grid risk-metrics"><div><span>P10 · downside NPV</span><strong>${m(r.p10)}</strong></div><div><span>P50 · median NPV</span><strong>${m(r.p50)}</strong></div><div><span>P90 · upside NPV</span><strong>${m(r.p90)}</strong></div><div><span>Share with NPV > 0</span><strong>${p(r.positiveShare)}</strong></div></div><div class="histogram" role="img" aria-label="NPV distribution: minimum ${m(min)}, maximum ${m(max)}, median ${m(r.p50)}">${bins.map((count, i) => `<div style="height:${Math.max(1, (count / highest) * 100)}%;background:${min + ((i + 0.5) * span) / 20 < 0 ? "var(--chart-negative)" : "var(--chart-positive)"}" title="${m(min + (i * span) / 20)}…${m(min + ((i + 1) * span) / 20)}: ${count} scenarios"></div>`).join("")}</div><div class="hist-labels"><span>${m(min)}</span><span>Existing acquirer shareholders' NPV</span><span>${m(max)}</span></div><p class="research-note">${p(r.conflictShare)} of scenarios combine EPS accretion with negative NPV. Frequencies are conditional on the specified distributions. Cost/revenue correlation is driven by a shared execution variable; integration overruns are inversely related to it. This tests the fragility of the thesis, rather than providing a statistically estimated forecast.</p>`;
}
