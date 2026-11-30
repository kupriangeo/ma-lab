# M&A Lab — methodology review and specification v2

Review date: November 30, 2026. This document compares selected methods and implementation assumptions with primary sources. It is not an audit opinion or an exhaustive review of the M&A literature. Meridian / Orbit figures, rates, timing and risk distributions are fictional. Neither the IFRS Foundation nor the cited researchers have endorsed this application.

## Findings from the first-version review

| Area                     | Review finding                                                                  | Change in v2                                                               |
| ------------------------ | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Accretion/dilution       | The base formula is valid for a start-of-year closing                           | Retained and extended with a ten-effect reconciliation                     |
| EPS and investment merit | EPS does not measure value creation                                             | Added standalone DCF, deal surplus and existing acquirer shareholders' NPV |
| PPA                      | A manually entered annual amortization figure concealed the adjustment's origin | Added fair-value step-ups, useful lives, DTL and goodwill                  |
| PPA tax                  | A (1 − tax) multiplier alone did not explain cash taxes                         | Separated the current cash shield from noncash DTL release                 |
| Deal price               | Only equity value was used                                                      | Added an equity-consideration-to-enterprise-value bridge                   |
| Financing                | Consideration shares reconciled, but fees were absent                           | Included fees in uses, cash feasibility, EPS and DCF                       |
| Synergies                | One input obscured the composition of gains                                     | Separated cost, revenue × margin, dis-synergies and capital release        |
| Forecast                 | Target NI was static                                                            | Linked NOPAT growth to the same forecast used in DCF                       |
| Risk                     | Only preset stress cases were available                                         | Added seeded Monte Carlo with disclosed author-defined distributions       |
| Methodology              | Only one reference was provided                                                 | Added 13 sources, applications and limitations in the UI and exports       |

## Evidence register

The complete machine-readable register is in `sources.js`; it is used by both the interface and JSON exports. The original methodological review covered:

- **D1:** [Damodaran, The Value of Synergy (2005)](https://pages.stern.nyu.edu/~adamodar/pdfiles/papers/synergy.pdf), especially Valuing Synergy and Common Errors in Valuing Synergy. Basis for valuing incremental cash flows, timing, risk and the allocation of gains.
- **D2:** [Damodaran, The Fundamental Determinants of Growth](https://pages.stern.nyu.edu/adamodar/New_Home_Page/valquestions/growth.htm), Growth in Operating Income. Relationship between growth, ROIC and reinvestment.
- **D3:** [Damodaran, Terminal Value](https://pages.stern.nyu.edu/adamodar/New_Home_Page/littlebook/terminalvalue.htm). Sustainable growth and consistent terminal cash flows.
- **M1:** [McKinsey, The CEO’s guide to corporate finance (2010)](https://www.mckinsey.com/capabilities/strategy-and-corporate-finance/our-insights/the-ceos-guide-to-corporate-finance). Conservation of value; EPS is not a substitute for valuation.
- **I3:** [IFRS 3, official 2022 text](https://www.ifrs.org/content/dam/ifrs/publications/pdf-standards/english/2022/issued/part-a/ifrs-3-business-combinations.pdf?bypass=on.), paragraphs 18, 32–36 and 53. Net identifiable assets, goodwill, bargain purchases and transaction costs. The IFRS Foundation overview was also reviewed; complete compliance with the latest edition is not certified.
- **I12:** [IAS 12, official 2022 text](https://www.ifrs.org/content/dam/ifrs/publications/pdf-standards/english/2022/issued/part-a/ias-12-income-taxes.pdf?bypass=on), paragraphs 19, 24, 53–54 and 66. Temporary differences and acquisition taxes.
- **I38:** [IAS 38, IFRS Foundation](https://www.ifrs.org/issued-standards/list-of-standards/ias-38-intangible-assets/). Finite useful lives of intangible assets.
- **I36:** [IAS 36, IFRS Foundation](https://www.ifrs.org/issued-standards/list-of-standards/ias-36-impairment-of-assets/). Distinguishing goodwill, CGUs and impairment. An impairment test is not implemented here.
- **I33:** [IAS 33, IFRS Foundation](https://www.ifrs.org/issued-standards/list-of-standards/ias-33-earnings-per-share/). The model is labeled basic EPS, not diluted EPS.
- **W1:** [Wall Street Prep, Merger Model](https://www.wallstreetprep.com/knowledge/merger-model/). Merger-model structure. Simplified claims about market reactions to EPS are not carried into investment conclusions.
- **M2:** [McKinsey, How strategic buyers can outperform financial investors by building a synergy muscle (February 13, 2026)](https://www.mckinsey.com/capabilities/m-and-a/our-insights/how-strategic-buyers-can-outperform-financial-investors-by-building-a-synergy-muscle). Distinguishing cost, revenue and capital synergies.
- **B1:** [BCG, Mid-2026 M&A Insights (July 15, 2026)](https://www.bcg.com/publications/2026/global-m-and-a-rebound-fueled-by-ai). AI and business-model resilience as diligence topics; no quantitative AI premium is introduced.
- **I26:** [IASB Update September 2026, Agenda Paper 18](https://www.ifrs.org/news-and-events/updates/iasb/2026/iasb-update-september-2026/). Discussion of subsequent acquisition performance. This is a project discussion, not a new effective standard.

## Formulas and implementation conventions

The following formulas describe this model's implementation. Specific coefficients and ranges are author assumptions, not quotations or industry benchmarks.

### 1. Consideration and funding

P = target shares × target market price × (1 + premium).

Stock consideration = P × stock fraction; new debt = P × debt fraction; own cash consideration = P × (1 − stock fraction − debt fraction).

Cash used at closing = own cash consideration + gross advisory fees. Sources = stock consideration + new debt + cash used. Uses = P + gross advisory fees. Target debt is retained; target cash does not fund consideration. Implied EV = P + target debt − target cash. Debt carrying amounts are assumed to equal market values. Closing cash excludes integration costs paid at the end of year 1.

### 2. EPS and its bridge

Year 1 target NI is after tax and includes existing interest and cash income. For consistency with DCF:

NOPAT₁ = (target NI + existing target interest × (1 − T) − target cash income × (1 − T)) × (1 − operating shock).

NOPAT_y = NOPAT₁ × (1 + g)^(y − 1). Target NI_y = NOPAT_y − existing interest after tax + cash income after tax.

The EPS interface supports years 1–5. Debt, rates, share prices and cash balances are constant; this is not a three-statement financial model. The acquisition closes at the start of the year, so issued shares enter the denominator for the full year.

Model EPS = (buyer NI + target NI + net synergy after tax − new interest after available shield − foregone cash income after tax − integration after tax − fees after allowed deduction − incremental PPA D&A net of current/deferred tax) / (old shares + issued shares).

The ten bridge contributions reconcile exactly. Nine cash/accounting adjustments are divided by post-deal shares; a separate effect equals buyer NI / post-deal shares − buyer NI / old shares. Neither target NI nor existing debt interest is deducted twice.

Adjusted EPS is an author-defined measure excluding after-tax integration costs, advisory fees and PPA D&A. The reconciliation is disclosed. It is neither a standardized IFRS measure nor cash EPS.

EPS break-even is analytical: let B be the change in NI at P = 0, and C be after-tax new-debt interest per unit of price + foregone cash yield per unit of price + standalone buyer EPS × stock fraction / buyer share price. Then P\* = B/C. Fees and their cash drag enter B. If B < 0, no nonnegative feasible price exists; if B ≥ 0 and C = 0, there is no finite ceiling. A bargain purchase gain is excluded.

### 3. PPA, DTL and current tax

Only incremental fair values of intangibles and PPE above amounts already included in book equity are modeled. Other assets and liabilities are assumed to be at fair value.

Uplift = intangibles step-up + PPE step-up.
DTL₀ = uplift × (1 − tax basis fraction) × T.
FV net identifiable assets = target book equity + uplift − DTL₀.
Goodwill = max(0, consideration − FV net assets).

A negative residual is flagged separately as a bargain purchase candidate; a gain is not automatically included. Fees are not capitalized into goodwill. A real PPA requires a full reassessment of acquired assets and liabilities.

D&A is straight-line and ends at each asset class's useful life. Current tax shield = D&A × tax basis fraction × T; deferred tax release = D&A × (1 − tax basis fraction) × T. With matching tax and book lives, the total tax effect on accounting EPS is therefore unchanged across different tax-basis fractions, while cash flow differs. Opening DTL is not discounted; only the current cash shield enters DCF. No DTL is created on initial goodwill.

### 4. Standalone DCF and synergies

FCFF_y = NOPAT_y × (1 − growth / incremental ROIC), for years 1–5. Year 1 reinvestment funds the following year's growth. Terminal FCFF = NOPAT₅ × (1 + terminal g) × (1 − terminal g / terminal ROIC).

TV₅ = terminal FCFF / (WACC − terminal g). EV = PV(FCFF₁…₅) + PV(TV₅). Equity value = EV − debt + cash. The model requires WACC > terminal g, growth ≤ ROIC and positive NOPAT. Cash flows are nominal USD, discounted at year end. WACC is constant and specified independently for the target.

Synergy EBIT = realized cost savings + realized revenue × contribution margin − dis-synergies. Cost and revenue synergies share an execution multiplier. The ramp after any delay is: selected realization, then its midpoint with 100%, then 100%. Dis-synergies begin in year 1 regardless of delay. All recurring effects expire in the specified calendar year after closing; there is no synergy terminal value.

Synergy FCFF = synergy EBIT × (1 − T) − reinvestment of positive incremental NOPAT − integration cash cost after tax + incremental capital release. The final two terms occur only in year 1. Capital release assumes a sustainable reduction in NWC without a later reversal; it must not also be included in the standalone forecast.

Operating cash flows and finite PPA current tax shields are discounted at the explicit synergy discount rate. This is a modeling convention, not a claim that every tax shield has the same risk. Execution risk is represented in cash flows; including the same risk again in the discount rate would double-count it. New-debt interest is not deducted again from FCFF. Financial synergies from a changing WACC are not automatically valued.

### 5. Allocation of value

Deal surplus = intrinsic target equity + net synergy PV + PPA current-tax PV − after-tax fees − equity consideration.

Let A be the acquirer's pre-deal intrinsic equity value, assumed equal to market cap; P_s be stock consideration; and α = A/(A+P_s) = old shares / post-deal shares. After transferring cash and raising debt, combined equity value equals A + target intrinsic equity + synergy PV + PPA tax PV − fees − cash consideration − debt consideration.

Subtracting A from α × combined equity gives **existing acquirer shareholders' NPV = α × deal surplus**. This is an author-derived algebraic result under fair-price issuance, not a verbatim source formula. Sellers receive a gain of price − standalone intrinsic equity + (1−α) × surplus. The two shareholder groups' gains sum to synergy PV + PPA tax PV − fees. Financing changes ownership, but does not itself create operating value when DCF rates are fixed.

### 6. Execution risk

1,000 simulations, Mulberry32 PRNG, seed 20261130. Execution uses an inverse-CDF triangular(min, mode, max) distribution shared by cost and revenue synergies, so their execution components are fully linked. Additional integer delay is uniform from 0 to the maximum, independent of execution. Integration overruns decrease linearly from the maximum to zero as execution rises from minimum to maximum. A degenerate execution range produces zero additional overrun.

P10/P50/P90 are linearly interpolated sample quantiles. Positive share and EPS/NPV conflict share are frequencies within this model, not probabilities estimated from observed deals. Input changes invalidate results; stale results cannot be exported. All sample inputs and outputs are exported for reproducibility. Distributions are author-defined and are not claimed to be empirically calibrated.

## Validation and limitations

The 34 Node tests cover hand calculations, sources/uses, the EPS bridge, DCF perpetuity, no growth-driven value creation when ROIC = WACC, conservation of value across shareholders, PPA and cumulative DTL release, invalid parameters, and Monte Carlo determinism and bounds. Financial correctness is assessed within the disclosed conventions; tests do not validate users' forecasts.

The original UI review covered year selection, the EPS trap, 1,000 simulations, WACC validation, linked DCF recalculation and stale-simulation invalidation, cash-flow tables and mobile width. In the base case, year 3 EPS rises by about 8.10%, while existing acquirer shareholders' NPV is approximately −$1,407m. This follows from the selected price and assumptions; it is not an empirical market claim.

Not implemented: refinancing, debt issuance costs / effective interest, a full three-statement cash sweep, NCI, earn-outs, option dilution, complete jurisdiction-specific taxes, a full asset-by-asset PPA, CGU impairment or an antitrust opinion. The project emphasizes internally consistent calculations and transparent assumptions; it does not claim the completeness of an investment-banking production system.

## English edition

The interface, validation messages, formula explanations, source register and exported descriptions are in English. Numbers use the `en-US` locale. Currency displays use USD and `m` for millions; share counts are in millions. This language update preserves numerical inputs, model algorithms, exported field names and saved-scenario compatibility. User-authored scenario names are retained as entered.
