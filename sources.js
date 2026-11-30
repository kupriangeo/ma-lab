export const REVIEW_DATE = "2026-11-30";
export const SOURCES = [
  {
    id: "D1",
    title: "Aswath Damodaran · The Value of Synergy",
    date: "2005",
    kind: "Academic paper · NYU Stern",
    url: "https://pages.stern.nyu.edu/~adamodar/pdfiles/papers/synergy.pdf",
    scope:
      "Synergy DCF, realization timing, cash-flow risk and the allocation of gains. See Valuing Synergy and Common Errors in Valuing Synergy, especially pp. 44–46.",
    use: "Synergies are valued separately from standalone value. Delays reduce their PV. The synergy discount rate is set independently; the acquirer's rate is not automatically applied to the target.",
  },
  {
    id: "D2",
    title: "Damodaran · The Fundamental Determinants of Growth",
    date: "Teaching materials",
    kind: "NYU Stern · valuation",
    url: "https://pages.stern.nyu.edu/adamodar/New_Home_Page/valquestions/growth.htm",
    scope:
      "Growth in Operating Income: the relationship between growth, reinvestment and ROIC.",
    use: "Reinvestment = NOPAT × g / ROIC. Growth requires investment in both the explicit forecast and terminal value.",
  },
  {
    id: "D3",
    title: "Damodaran · Terminal Value",
    date: "Teaching materials",
    kind: "NYU Stern · valuation",
    url: "https://pages.stern.nyu.edu/adamodar/New_Home_Page/littlebook/terminalvalue.htm",
    scope:
      "Sustainable growth, cost of capital and reinvestment in the terminal period.",
    use: "TV = NOPAT₆ × (1 − g / ROIC) / (WACC − g). Validation requires WACC > g and reinvestment ≤ 100%.",
  },
  {
    id: "M1",
    title: "McKinsey · The CEO’s guide to corporate finance",
    date: "2010-11-01",
    kind: "Corporate finance practice",
    url: "https://www.mckinsey.com/capabilities/strategy-and-corporate-finance/our-insights/the-ceos-guide-to-corporate-finance",
    scope:
      "The Mergers and acquisitions section and the conservation-of-value principle.",
    use: "EPS and value creation are separate dimensions. A premium to the quoted price is not the same as overpayment relative to intrinsic value. A deal is assessed through cash flows and price.",
  },
  {
    id: "I3",
    title: "IFRS 3 · Business Combinations",
    date: "Effective standard; official 2022 text reviewed",
    kind: "Primary accounting standard",
    url: "https://www.ifrs.org/content/dam/ifrs/publications/pdf-standards/english/2022/issued/part-a/ifrs-3-business-combinations.pdf?bypass=on.",
    scope:
      "Paragraphs 18, 32–36 and 53: fair value, goodwill, bargain purchases and transaction costs.",
    use: "Goodwill is the residual after recognizing net identifiable assets. Advisory fees are excluded from goodwill. A negative residual requires PPA reassessment; the model does not automatically recognize a gain.",
  },
  {
    id: "I12",
    title: "IAS 12 · Income Taxes",
    date: "Effective standard; official 2022 text reviewed",
    kind: "Primary accounting standard",
    url: "https://www.ifrs.org/content/dam/ifrs/publications/pdf-standards/english/2022/issued/part-a/ias-12-income-taxes.pdf?bypass=on",
    scope:
      "Paragraphs 19, 24, 53–54 and 66: temporary differences, DTL/DTA and goodwill.",
    use: "A PPA step-up without a corresponding tax basis creates a DTL. Its subsequent release affects earnings but is not a cash tax shield. The PPA DTL is not discounted.",
  },
  {
    id: "I38",
    title: "IAS 38 · Intangible Assets",
    date: "IFRS Foundation overview",
    kind: "Primary accounting standard",
    url: "https://www.ifrs.org/issued-standards/list-of-standards/ias-38-intangible-assets/",
    scope: "Identifiable intangible assets and finite useful lives.",
    use: "Useful lives and fair-value uplifts are user assumptions. The lab applies straight-line amortization over finite lives without claiming that it is appropriate for every asset.",
  },
  {
    id: "I36",
    title: "IAS 36 · Impairment of Assets",
    date: "IFRS Foundation overview",
    kind: "Primary accounting standard",
    url: "https://www.ifrs.org/issued-standards/list-of-standards/ias-36-impairment-of-assets/",
    scope: "Recoverable amount, cash-generating units and goodwill impairment.",
    use: "Goodwill does not replace synergy valuation. The deal DCF in this application is not a CGU impairment test under IAS 36.",
  },
  {
    id: "I33",
    title: "IAS 33 · Earnings per Share",
    date: "IFRS Foundation overview",
    kind: "Primary accounting standard",
    url: "https://www.ifrs.org/issued-standards/list-of-standards/ias-33-earnings-per-share/",
    scope:
      "Earnings attributable to ordinary shareholders and basic/diluted EPS.",
    use: "The lab calculates modeled basic EPS assuming a start-of-year closing. Options, convertible securities and within-year share weighting are not modeled.",
  },
  {
    id: "W1",
    title: "Wall Street Prep · Merger Model",
    date: "Practical guide",
    kind: "Professional modeling methodology",
    url: "https://www.wallstreetprep.com/knowledge/merger-model/",
    scope:
      "Merger model steps: consideration, financing, PPA and pro forma EPS.",
    use: "Used for model structure and the accretion formula. Claims about the market's reaction to EPS are not treated as valuation rules.",
  },
  {
    id: "M2",
    title:
      "McKinsey · Capturing M&A value: cost, capital, and revenue synergies",
    date: "2026-02-13",
    kind: "Recent M&A practice",
    url: "https://www.mckinsey.com/capabilities/m-and-a/our-insights/how-strategic-buyers-can-outperform-financial-investors-by-building-a-synergy-muscle",
    scope: "Separate analysis of cost, capital and revenue synergies.",
    use: "Revenue is translated into earnings through the contribution margin. A one-time capital release is separated from recurring EBIT. Review findings are not turned into universal coefficients.",
  },
  {
    id: "B1",
    title: "BCG · Mid-2026 M&A Insights",
    date: "2026-07-15",
    kind: "Recent industry review",
    url: "https://www.bcg.com/publications/2026/global-m-and-a-rebound-fueled-by-ai",
    scope:
      "Business-model resilience risks and the role of AI in transactions.",
    use: "Motivates operating-profit stress tests and investment-thesis validation. The lab does not apply an unsupported AI valuation premium.",
  },
  {
    id: "I26",
    title: "IASB Update · September 2026, Agenda Paper 18",
    date: "2026-09-23",
    kind: "Project discussion · not a new standard",
    url: "https://www.ifrs.org/news-and-events/updates/iasb/2026/iasb-update-september-2026/",
    scope:
      "Subsequent performance of business combinations and continued discussion of the Exposure Draft.",
    use: "The assumptions and synergy registers are inspired by the need for verifiability. This material is not treated as an effective requirement.",
  },
];
export function sourceLink(id) {
  const s = SOURCES.find((s) => s.id === id);
  return s
    ? `<a class="citation" href="${s.url}" target="_blank" rel="noopener noreferrer">[${s.id}] ${s.title}</a>`
    : "";
}
export const CONVENTIONS = [
  "Acquisition of 100% of equity, closing at the start of year 1; no NCI, prior ownership, earn-outs or options. The share issuance price is fixed.",
  "Existing target debt and cash remain in the group. They do not fund payment to the seller. Advisory fees are paid from acquirer cash at closing; integration costs are paid at the end of year 1.",
  "Acquirer NI is constant. Target NOPAT grows at the specified rate; existing target interest and cash income remain unchanged. Cash and debt balances are not rolled forward in a full cash-flow forecast.",
  "The new-debt tax shield is controlled separately. Tax shields on integration and operating expenses are fully available. Jurisdiction-specific restrictions, NOLs and DTAs are not forecast.",
  "PPA covers only incremental intangible-asset and PPE values. Other carrying amounts are assumed to equal fair value. Tax and book depreciation/amortization use matching lives for the portion with a new tax basis.",
  "DCF: five years of standalone FCFF, followed by Gordon growth with reinvestment of g / ROIC. Synergies expire in the specified year after closing, with no terminal value. Delays do not extend their expiry date.",
  "Synergy earnings are EBIT, not FCFF: tax, incremental reinvestment, integration costs and a one-time capital release are included. New-debt interest is not deducted again from FCFF.",
  "Existing acquirer shareholders' NPV = their post-issuance ownership × total deal surplus. Acquirer market value is assumed to equal intrinsic value, with shares issued at no discount.",
  "Monte Carlo is an author-defined sensitivity analysis, not an empirical forecast. Triangular execution, discrete uniform delay and an inverse relationship between overruns and execution are user-defined assumptions.",
  "Company data, rates, timing, distributions and ranges form a synthetic case, not industry benchmarks. These calculations are not a complete set of IFRS financial statements.",
];
