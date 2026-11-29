# M&A Lab · Research Edition v2

An explainable merger laboratory connecting earnings, purchase accounting, intrinsic value and execution risk. Russian UI, synthetic SaaS acquisition Meridian / Orbit, no build dependencies or API keys.

[Live demo](https://kupriangeo.github.io/ma-lab/) · [Source code](https://github.com/kupriangeo/ma-lab)

## Run

```sh
node --test model.test.mjs
python3 -m http.server 4173 
```

Open http://localhost:4173. Node 18+ is required for tests; Python 3 serves static files. GitHub Pages publishes the repository root from `main`. No build step or server runtime is needed. In Settings → Pages, select Deploy from a branch → main → / (root). The `.nojekyll` file disables Jekyll processing.

## Demo for a technical / finance reviewer

1. Open **«Показать ловушку EPS»**: EPS in year 3 rises about 8.1%, while the original acquirer shareholders lose about $1,407m in modeled intrinsic value.
2. Inspect the standalone FCFF forecast, terminal reinvestment and the share of EV from terminal value.
3. Change tax basis in PPA: accounting EPS stays unchanged under the stated deferred-tax convention, but the cash shield and DCF change.
4. Run 1,000 reproducible execution scenarios. Change WACC; observe stale risk results being invalidated.
5. Export the model with its assumptions, five-year EPS calculations, DCF and source register; risk samples export separately.

## Architecture

- `model.js`: DOM-independent calculation engine, validation, normalization, PPA, DCF, analytic EPS break-even and seeded Monte Carlo.
- `app.js`: core deal controls, EPS bridge, scenarios, share state and export.
- `research-ui.js`: valuation, PPA, funding, credit diagnostics, risk and evidence views.
- `sources.js`: 13-source registry and explicit modeling conventions used by both UI and exports.
- `model.test.mjs`: 34 independent / invariant / edge-case tests using the built-in Node runner.
- `AUDIT.md`: research record, changes from v1, derivations, source mapping and verification limits.

## Financial scope

100% equity acquisition, start-of-year closing, basic EPS for years 1–5; fixed financing balances. Existing target debt and cash retained. Separate cash/debt/stock consideration and advisory fees. Finite-life PPA step-ups, deferred taxes and goodwill reconciliation. Standalone five-year FCFF / terminal value with reinvestment linked to growth and ROIC. Finite cost/revenue/capital synergies. Allocation of surplus between old acquirer shareholders and target sellers. EPS and intrinsic value sensitivity matrices.

The source registry distinguishes accounting rules, valuation theory, current industry research and author-defined scenario conventions. All company values and scenario distributions are synthetic. IASB proposals are not presented as effective standards. Full current-IFRS compliance or an independent financial audit is not claimed. See the audit for exact conventions and omitted features.

Local scenarios are stored in localStorage. Legacy v1 scenarios are recalculated with v2 defaults and labeled accordingly; original result equivalence is not promised. Shared models use URL fragments. No uploaded statements, backend database, market feed, AI valuation premium or external LLM integration. Google Fonts is optional; the UI has system fallbacks.

Monetary values use USD millions and shares millions. IEEE 754 is appropriate for this scenario model, not a transaction ledger. Only display values are rounded. Reproducibility relies on exported engine version, parameters and seed.

## Updating the demo

Run `node --test model.test.mjs`, then commit the updated files to `main`. GitHub Pages automatically republishes the site. Keep relative asset paths so the project works under `/ma-lab/`. Saved scenarios belong to each visitor’s browser and are not shared across hosting domains.
