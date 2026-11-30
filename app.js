import {
  BASE,
  LIMITS,
  VERSION,
  calculate,
  breakEven,
  validate,
  normalize,
  valuation,
  simulate,
} from "./model.js?v=en-20261130";
import { SOURCES, CONVENTIONS, REVIEW_DATE, sourceLink } from "./sources.js?v=en-20261130";
import { setupResearch, renderResearch } from "./research-ui.js?v=en-20261130";
const $ = (id) => document.getElementById(id),
  fmt = (n, d = 1) =>
    n.toLocaleString("en-US", {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    }),
  money = (n) => "$" + fmt(n, 0) + "m",
  pct = (n) =>
    (Math.abs(n) < 1e-8 ? "0.0" : (n > 0 ? "+" : "") + fmt(n, 1)) + "%",
  eps = (n) => "$" + fmt(n, 2);
let state = { ...BASE },
  year = 1,
  saved = [],
  toastTimer;
try {
  const hash = new URLSearchParams(location.hash.slice(1));
  if (hash.has("model")) {
    state = normalize(JSON.parse(hash.get("model")));
    if (hash.get("version") !== VERSION)
      setTimeout(
        () =>
          toast(
            "The linked model was recalculated with engine v2; new assumptions use base-case defaults.",
          ),
        100,
      );
    const y = Number(hash.get("year"));
    if ([1, 2, 3, 4, 5].includes(y)) year = y;
  }
} catch {
  state = { ...BASE };
  setTimeout(
    () =>
      toast(
        "The link contains an invalid model. The base case has been loaded.",
      ),
    100,
  );
}
try {
  saved = JSON.parse(localStorage.getItem("ma-lab-scenarios") || "[]");
  if (!Array.isArray(saved)) saved = [];
  saved = saved
    .filter((x) => {
      try {
        return (
          typeof x.name === "string" &&
          [1, 2, 3, 4, 5].includes(x.year) &&
          (x.state = normalize(x.state))
        );
      } catch {
        return false;
      }
    })
    .slice(0, 6);
} catch {
  saved = [];
}
const controls = {
  premium: ["Target premium", "%", 5],
  rate: ["New-debt interest rate", "%", 0.5],
  stock: ["Stock consideration", "%", 5],
  debt: ["New debt", "%", 5],
  synergy: ["Run-rate cost savings", "m", 10],
  realization: ["Year 1 synergy realization", "%", 5],
  integration: ["Year 1 integration cost", "m", 10],
  tax: ["Tax rate", "%", 1],
  cashYield: ["Cash yield", "%", 0.5],
  earningsShock: ["Target NOPAT decline", "%", 5],
};
function makeControls(ids) {
  return ids
    .map((id) => {
      const [label, unit, step] = controls[id],
        [lo, hi] = LIMITS[id];
      return `<div class="control"><div class="control-top"><label for="num-${id}">${label}</label><div class="number-wrap"><input id="num-${id}" type="number" min="${lo}" max="${hi}" step="any" data-key="${id}" value="${state[id]}" aria-label="${label}"><span>${unit}</span></div></div><input id="range-${id}" type="range" min="${lo}" max="${hi}" step="any" data-key="${id}" value="${state[id]}" aria-label="${label}, slider"><div class="range-ends"><span>${lo}${unit === "%" ? "%" : ""}</span><span>${hi}${unit === "%" ? "%" : ""}</span></div></div>`;
    })
    .join("");
}
$("primaryControls").innerHTML = makeControls(["premium", "rate"]);
$("fundingControls").innerHTML = makeControls(["stock", "debt"]);
$("advancedControls").innerHTML = makeControls([
  "synergy",
  "realization",
  "integration",
  "tax",
  "cashYield",
  "earningsShock",
]);
document.querySelectorAll("[data-key]").forEach((el) =>
  el.addEventListener(el.type === "range" ? "input" : "change", () => {
    const key = el.dataset.key,
      n = Number(el.value),
      [lo, hi] = LIMITS[key];
    if (el.value === "" || !Number.isFinite(n) || n < lo || n > hi) {
      toast(`Allowed range: ${lo}–${hi}`);
      render();
      return;
    }
    const next = { ...state, [key]: n };
    if (key === "stock") next.debt = Math.min(next.debt, 100 - n);
    if (key === "debt") next.stock = Math.min(next.stock, 100 - n);
    try {
      validate(next);
      state = next;
      render();
    } catch (err) {
      toast(err.message);
      render();
    }
  }),
);
function toast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 4000);
}
function modal(title, html) {
  $("modalTitle").textContent = title;
  $("modalBody").innerHTML = html;
  $("modal").showModal();
}
$("closeModal").onclick = () => $("modal").close();
$("modal").addEventListener("click", (e) => {
  if (e.target === $("modal")) {
    const r = $("modal").getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      $("modal").close();
  }
});
function render() {
  const r = calculate(state, year),
    b = breakEven(state, year);
  for (const key of Object.keys(controls)) {
    $("num-" + key).value = Number(state[key].toFixed(4));
    $("range-" + key).value = state[key];
  }
  document.querySelectorAll("[data-year]").forEach((el) => {
    const sel = Number(el.dataset.year) === year;
    el.classList.toggle("selected", sel);
    el.setAttribute("aria-pressed", sel);
  });
  $("buyerCap").textContent = money(state.buyerShares * state.buyerPrice);
  $("targetCap").textContent = money(state.targetShares * state.targetPrice);
  $("fundingBar").innerHTML =
    `<span style="width:${state.stock}%"></span><span style="width:${state.debt}%"></span><span style="width:${100 - state.stock - state.debt}%"></span>`;
  $("cashPct").textContent = fmt(100 - state.stock - state.debt, 0) + "%";
  $("fundingNote").textContent = r.cashFeasible
    ? `Cash including fees: ${money(r.cashUsed)} of ${money(state.buyerCash)} available. Changing the stock or debt share caps the other so the total stays within 100%.`
    : `Cash shortfall: ${money(r.cashUsed - state.buyerCash)}. EPS is calculated, but the current consideration mix cannot be funded.`;
  $("fundingNote").classList.toggle("warning", !r.cashFeasible);
  $("accretion").textContent = pct(r.accretion * 100);
  $("accretion").classList.toggle("negative", r.accretion < 0);
  $("verdictTag").textContent =
    Math.abs(r.accretion) < 1e-8
      ? "NEUTRAL · EPS unchanged"
      : r.accretion > 0
        ? "ACCRETIVE · EPS increases"
        : "DILUTIVE · EPS decreases";
  $("beforeEPS").textContent = eps(r.standalone);
  $("afterEPS").textContent = eps(r.eps);
  $("explanation").textContent =
    `In year ${year}, EPS ${Math.abs(r.accretion) < 1e-8 ? "equals standalone Meridian EPS" : "is " + eps(Math.abs(r.eps - r.standalone)) + (r.accretion > 0 ? " above" : " below") + " standalone Meridian EPS"}. Synergy realization is ${fmt(r.realized * 100, 0)}%; execution is ${fmt(state.execution, 0)}%. Financing costs and ${fmt(r.newShares, 1)}m new shares are included.${!r.cashFeasible ? " Warning: insufficient acquirer cash." : ""}`;
  $("dealPrice").textContent = money(r.price);
  $("premiumLabel").textContent =
    `${pct(state.premium)} premium to Orbit market cap`;
  $("maxPrice").textContent =
    b.kind === "finite"
      ? money(b.price)
      : b.kind === "none"
        ? "No feasible price"
        : "No finite ceiling";
  $("headroom").textContent =
    b.kind === "finite"
      ? `${r.price <= b.price ? "Headroom" : "Above ceiling"}: ${money(Math.abs(b.price - r.price))}${!b.cashFeasible ? " · insufficient cash at break-even" : ""}`
      : b.kind === "none"
        ? "Even a zero price dilutes EPS"
        : "Financing cost is zero";
  $("newShares").textContent = fmt(r.newShares, 1) + "m";
  $("dilution").textContent =
    `${fmt((r.newShares / r.shares) * 100, 1)}% of post-deal shares`;
  const scale = Math.max(...r.bridge.map((x) => Math.abs(x.value)), 0.01);
  $("bridge").innerHTML =
    `<div class="bridge-row"><span style="font-size:13px">Standalone EPS</span><div></div><strong class="bridge-value">${fmt(r.standalone, 2)}</strong></div>` +
    r.bridge
      .map(
        (x, i) =>
          `<div class="bridge-row"><button data-bridge="${i}" title="View formula: ${x.name}">${x.name}</button><div class="bridge-track"><span class="bridge-bar ${x.value < 0 ? "negative" : ""}" style="width:${(Math.abs(x.value) / scale) * 48}%;left:${x.value >= 0 ? 50 : 50 - (Math.abs(x.value) / scale) * 48}%"></span></div><span class="bridge-value">${x.value > 0 ? "+" : ""}${fmt(x.value, 3)}</span></div>`,
      )
      .join("");
  $("bridgeTotal").textContent = eps(r.eps);
  $("bridge")
    .querySelectorAll("[data-bridge]")
    .forEach(
      (el) => (el.onclick = () => explainBridge(Number(el.dataset.bridge))),
    );
  let heat =
    '<div class="heat-label">Rate ↓</div>' +
    Array.from(
      { length: 7 },
      (_, i) => `<div class="heat-label">${i * 10}%</div>`,
    ).join("");
  for (let rate = 2; rate <= 14; rate += 2) {
    heat += `<div class="heat-label">${rate}%</div>`;
    for (let premium = 0; premium <= 60; premium += 10) {
      const q = calculate({ ...state, premium, rate }, year),
        v = q.accretion * 100,
        current =
          Math.abs(state.premium - premium) < 0.001 &&
          Math.abs(state.rate - rate) < 0.001;
      const intensity = Math.min(Math.abs(v) / 20, 1);
      const bg =
        v >= 0
          ? `hsl(76 65% ${95 - intensity * 30}%)`
          : `hsl(0 0% ${96 - intensity * 24}%)`;
      heat += `<button class="heat-cell ${current ? "current" : ""}" style="background:${bg}" data-premium="${premium}" data-rate="${rate}" aria-label="Premium ${premium}%, rate ${rate}%, EPS change ${pct(v)}${q.cashFeasible ? "" : ", insufficient cash"}" aria-pressed="${current}">${pct(v)}${q.cashFeasible ? "" : "*"}</button>`;
    }
  }
  $("heatmap").className = "heatmap";
  $("heatmap").innerHTML = heat;
  $("heatmap")
    .querySelectorAll("button")
    .forEach(
      (el) =>
        (el.onclick = () => {
          state.premium = Number(el.dataset.premium);
          state.rate = Number(el.dataset.rate);
          render();
          toast("Sensitivity assumptions applied to the model");
        }),
    );
  $("heatYear").textContent = `EPS · Year ${year}`;
  $("maxPremium").textContent =
    b.kind === "finite"
      ? pct(b.premium)
      : b.kind === "none"
        ? "No solution"
        : "∞";
  $("thresholdText").textContent =
    b.kind === "finite"
      ? `Maximum premium without EPS dilution in year ${year} under the current consideration mix. ${b.premium < 0 ? "A purchase at a discount is required." : ""}${!b.cashFeasible ? " Acquirer cash is insufficient at this threshold." : ""}`
      : "There is no finite threshold under these assumptions.";
  $("applyBoundary").disabled =
    b.kind !== "finite" || b.premium < 0 || b.premium > 100;
  $("applyBoundary").textContent =
    b.kind === "finite" && (b.premium < 0 || b.premium > 100)
      ? "Outside the 0–100% range"
      : "Apply break-even";
  $("applyBoundary").onclick = () => {
    state.premium = b.premium;
    render();
    toast("Exact break-even applied: EPS change is 0%");
  };
  renderSaved();
  renderResearch(state, year);
}
function explainBridge(i) {
  const r = calculate(state, year),
    x = r.bridge[i];
  modal(
    x.name,
    `<p>EPS contribution: <b>${x.value > 0 ? "+" : ""}${eps(x.value)}</b></p><div class="formula">${x.formula}<br>${x.amount === null ? "Effect of the denominator change" : fmt(x.amount, 5) + " m / " + fmt(r.shares, 5) + " million shares"} = ${fmt(x.value, 5)} USD / share</div><p>${sourceLink(x.source)}</p><p>Each effect adds to standalone EPS. Intermediate values are not rounded. All assumptions and limitations are listed in Sources.</p>`,
  );
}
document.querySelectorAll("[data-year]").forEach(
  (el) =>
    (el.onclick = () => {
      year = Number(el.dataset.year);
      render();
    }),
);
$("resetBtn").onclick = () => {
  state = { ...BASE };
  year = 1;
  render();
  toast("Base-case assumptions restored");
};
document.querySelectorAll("[data-stress]").forEach(
  (el) =>
    (el.onclick = () => {
      const key = el.dataset.stress;
      state = {
        ...BASE,
        ...(key === "delay"
          ? { realization: 20, integration: 160 }
          : key === "shock"
            ? { rate: 11, earningsShock: 25 }
            : {}),
      };
      year = 1;
      render();
      toast("Stress scenario applied");
      $("lab").scrollIntoView({ behavior: "smooth" });
    }),
);
function esc(s) {
  return s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
function persist() {
  try {
    localStorage.setItem("ma-lab-scenarios", JSON.stringify(saved));
    return true;
  } catch {
    toast(
      "Storage is unavailable. This scenario will only persist until the page is closed.",
    );
    return false;
  }
}
function renderSaved() {
  $("count").textContent = saved.length;
  $("saved").innerHTML = saved.length
    ? `<table class="saved-table"><thead><tr><th>Scenario</th><th>Period</th><th>Price</th><th>EPS</th><th>Change</th><th>Actions</th></tr></thead><tbody>${saved
        .map((s, i) => {
          const r = calculate(s.state, s.year);
          return `<tr><td>${esc(s.name)}${s.version === VERSION ? "" : " (recalculated in v2)"}${r.cashFeasible ? "" : " *"}</td><td>Year ${s.year}</td><td>${money(r.price)}</td><td>${eps(r.eps)}</td><td class="${r.accretion >= 0 ? "positive" : "negative"}">${pct(r.accretion * 100)}</td><td><button class="text-button" data-load="${i}">Open</button><button class="text-button" data-delete="${i}" aria-label="Delete ${esc(s.name)}">Delete</button></td></tr>`;
        })
        .join("")}</tbody></table>`
    : '<div class="empty">Save the current deal, change assumptions and compare results. Up to 6 scenarios.</div>';
  $("saved")
    .querySelectorAll("[data-load]")
    .forEach(
      (el) =>
        (el.onclick = () => {
          const s = saved[Number(el.dataset.load)];
          state = { ...s.state };
          year = s.year;
          render();
          $("lab").scrollIntoView({ behavior: "smooth" });
          toast("Scenario loaded");
        }),
    );
  $("saved")
    .querySelectorAll("[data-delete]")
    .forEach(
      (el) =>
        (el.onclick = () => {
          saved.splice(Number(el.dataset.delete), 1);
          persist();
          renderSaved();
        }),
    );
}
$("saveBtn").onclick = () => {
  if (saved.length >= 6) {
    toast("You already have 6 saved scenarios. Delete one to add another.");
    return;
  }
  modal(
    "Save scenario",
    `<form id="saveForm"><label for="scenarioName">Name</label><div class="data-grid" style="display:block;margin-top:8px"><input id="scenarioName" required maxlength="60" value="Scenario ${saved.length + 1}"></div><button class="primary">Save</button></form>`,
  );
  $("saveForm").onsubmit = (e) => {
    e.preventDefault();
    const name = $("scenarioName").value.trim();
    if (!name) return;
    saved.push({ name, state: { ...state }, year, version: VERSION });
    const ok = persist();
    renderSaved();
    $("modal").close();
    if (ok) toast("Scenario saved");
  };
};
const dataFields = {
  buyerNI: "Meridian · net income, USD millions",
  buyerShares: "Meridian · shares, millions",
  buyerPrice: "Meridian · share price, USD",
  buyerCash: "Meridian · available cash, USD millions",
  targetNI: "Orbit · net income, USD millions",
  targetShares: "Orbit · shares, millions",
  targetPrice: "Orbit · share price, USD",
};
$("dataBtn").onclick = () => {
  modal(
    "Company inputs",
    `<p>Meridian and Orbit are fictional competitors. These synthetic inputs represent the start of the model year, not live market quotes. You can replace them with your own values.</p><form id="dataForm"><div class="data-grid">${Object.entries(
      dataFields,
    )
      .map(
        ([k, label]) =>
          `<label>${label}<input type="number" name="${k}" value="${state[k]}" min="${LIMITS[k][0]}" max="${LIMITS[k][1]}" step="any" required></label>`,
      )
      .join(
        "",
      )}</div><p class="hint">Net income is already after tax. Acquirer NI is constant; target operating profit grows at the DCF forecast rate. Balance-sheet assumptions are available under Structure & PPA.</p><button class="primary">Apply inputs</button></form>`,
  );
  $("dataForm").onsubmit = (e) => {
    e.preventDefault();
    const next = { ...state };
    for (const [k, v] of new FormData(e.target)) next[k] = Number(v);
    try {
      validate(next);
      state = next;
      render();
      $("modal").close();
      toast("Company inputs updated");
    } catch (err) {
      toast(err.message);
    }
  };
};
function methodology() {
  modal(
    "Methodology · version " + VERSION,
    `<p>The model links basic EPS, PPA, DCF and risk analysis. Sources reviewed: ${REVIEW_DATE}. This is a methodological review, not an independent audit opinion.</p><div class="formula">EPS = pro forma NI / (original shares + shares issued to seller)<br>Surplus = target DCF equity + synergy PV + PPA tax-shield PV − price − after-tax fees<br>Existing acquirer shareholders' NPV = Surplus × their post-deal ownership</div><h3>Model conventions</h3><ol>${CONVENTIONS.map((c) => `<li>${c}</li>`).join("")}</ol><h3>Key primary sources</h3>${["D1", "D2", "D3", "I3", "I12", "I33", "M1"].map((id) => "<p>" + sourceLink(id) + "</p>").join("")}<p>The full register, including dates, applications and limitations, is at the bottom of the page.</p>`,
  );
}
$("methodBtn").onclick = methodology;
$("footerMethod").onclick = methodology;
$("formulaBtn").onclick = () => {
  const r = calculate(state, year);
  modal(
    "From earnings to EPS",
    `<div class="formula">${fmt(r.ni, 3)} USD millions / ${fmt(r.shares, 3)} million shares = ${eps(r.eps)}</div><p>Net income: ${fmt(state.buyerNI)} + ${fmt(r.target)} + ${fmt(r.synergies)} − ${fmt(r.interest)} − ${fmt(r.foregone)} − ${fmt(r.integration)} − ${fmt(r.amort)} − ${fmt(r.fees)} = <b>${fmt(r.ni, 3)}</b> USD millions.</p><p>Shares: ${fmt(state.buyerShares)} + ${fmt(r.newShares, 3)} = <b>${fmt(r.shares, 3)}</b> m.</p><p>Change: (${fmt(r.eps, 5)} / ${fmt(r.standalone, 5)} − 1) × 100 = <b>${pct(r.accretion * 100)}</b>.</p><p>Select an EPS bridge row to inspect its formula. Values are rounded for display only.</p>`,
  );
};
$("exportBtn").onclick = () => {
  const report = {
    model: "M&A Lab",
    version: VERSION,
    reviewedAt: REVIEW_DATE,
    exportedAt: new Date().toISOString(),
    dataType: "synthetic / user-edited",
    currency: "USD",
    amountUnit: "millions",
    year,
    inputs: state,
    result: calculate(state, year),
    epsBreakEven: breakEven(state, year),
    valuation: valuation(state),
    fiveYear: [1, 2, 3, 4, 5].map((y) => ({ year: y, ...calculate(state, y) })),
    assumptions: CONVENTIONS,
    sources: SOURCES,
    savedScenarios: saved,
  };
  downloadJSON(report, "ma-lab-model-v2.json");
  toast("Model, sources and assumptions exported");
};
function downloadJSON(data, name) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("shareBtn").onclick = async () => {
  const params = new URLSearchParams({
      model: JSON.stringify(state),
      year: String(year),
      version: VERSION,
    }),
    url = location.origin + location.pathname + "#" + params.toString();
  try {
    await navigator.clipboard.writeText(url);
    toast("Current model link copied");
  } catch {
    modal(
      "Model link",
      `<p>Copy the link manually:</p><textarea readonly style="width:100%;height:130px">${esc(url)}</textarea>`,
    );
    $("modalBody").querySelector("textarea").select();
  }
};
setupResearch({
  getState: () => state,
  getYear: () => year,
  apply: (next, y) => {
    state = validate(next);
    if (y) year = y;
    render();
  },
  modal,
  toast,
  downloadJSON,
});
render();
