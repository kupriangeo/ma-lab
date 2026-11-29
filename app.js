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
} from "./model.js";
import { SOURCES, CONVENTIONS, REVIEW_DATE, sourceLink } from "./sources.js";
import { setupResearch, renderResearch } from "./research-ui.js";
const $ = (id) => document.getElementById(id),
  fmt = (n, d = 1) =>
    n.toLocaleString("ru-RU", {
      minimumFractionDigits: d,
      maximumFractionDigits: d,
    }),
  money = (n) => "$" + fmt(n, 0) + " млн",
  pct = (n) =>
    (Math.abs(n) < 1e-8 ? "0,0" : (n > 0 ? "+" : "") + fmt(n, 1)) + "%",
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
            "Модель из ссылки пересчитана движком v2; новые допущения заполнены базовыми значениями.",
          ),
        100,
      );
    const y = Number(hash.get("year"));
    if ([1, 2, 3, 4, 5].includes(y)) year = y;
  }
} catch {
  state = { ...BASE };
  setTimeout(
    () => toast("Ссылка содержит некорректную модель. Загружен базовый кейс."),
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
  premium: ["Премия к цене цели", "%", 5],
  rate: ["Ставка по новому долгу", "%", 0.5],
  stock: ["Оплата акциями", "%", 5],
  debt: ["Новый долг", "%", 5],
  synergy: ["Экономия затрат, run-rate", "млн", 10],
  realization: ["Синергии в первом году", "%", 5],
  integration: ["Интеграция, первый год", "млн", 10],
  tax: ["Налоговая ставка", "%", 1],
  cashYield: ["Доходность своих денег", "%", 0.5],
  earningsShock: ["Снижение NOPAT цели", "%", 5],
};
function makeControls(ids) {
  return ids
    .map((id) => {
      const [label, unit, step] = controls[id],
        [lo, hi] = LIMITS[id];
      return `<div class="control"><div class="control-top"><label for="num-${id}">${label}</label><div class="number-wrap"><input id="num-${id}" type="number" min="${lo}" max="${hi}" step="any" data-key="${id}" value="${state[id]}" aria-label="${label}"><span>${unit}</span></div></div><input id="range-${id}" type="range" min="${lo}" max="${hi}" step="any" data-key="${id}" value="${state[id]}" aria-label="${label}, ползунок"><div class="range-ends"><span>${lo}${unit === "%" ? "%" : ""}</span><span>${hi}${unit === "%" ? "%" : ""}</span></div></div>`;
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
      toast(`Допустимый диапазон: ${lo}–${hi}`);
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
    ? `Деньги с fees: ${money(r.cashUsed)} из доступных ${money(state.buyerCash)}. Изменение доли акций или долга ограничивает вторую долю до суммы 100%.`
    : `Дефицит денег: ${money(r.cashUsed - state.buyerCash)}. EPS рассчитан, но текущую структуру оплаты нельзя профинансировать.`;
  $("fundingNote").classList.toggle("warning", !r.cashFeasible);
  $("accretion").textContent = pct(r.accretion * 100);
  $("accretion").classList.toggle("negative", r.accretion < 0);
  $("verdictTag").textContent =
    Math.abs(r.accretion) < 1e-8
      ? "NEUTRAL · EPS не изменился"
      : r.accretion > 0
        ? "ACCRETIVE · Рост EPS"
        : "DILUTIVE · Снижение EPS";
  $("beforeEPS").textContent = eps(r.standalone);
  $("afterEPS").textContent = eps(r.eps);
  $("explanation").textContent =
    `В ${year}-й год прибыль на акцию ${Math.abs(r.accretion) < 1e-8 ? "равна прибыли на акцию самостоятельного Meridian" : (r.accretion > 0 ? "выше" : "ниже") + " самостоятельного Meridian на " + eps(Math.abs(r.eps - r.standalone))}. Доля внедрения синергий ${fmt(r.realized * 100, 0)}%, выполнение плана ${fmt(state.execution, 0)}%. Учтены стоимость финансирования и ${fmt(r.newShares, 1)} млн новых акций.${!r.cashFeasible ? " Внимание: недостаточно собственных денег." : ""}`;
  $("dealPrice").textContent = money(r.price);
  $("premiumLabel").textContent =
    `Премия ${pct(state.premium)} к капитализации Orbit`;
  $("maxPrice").textContent =
    b.kind === "finite"
      ? money(b.price)
      : b.kind === "none"
        ? "Нет цены"
        : "Без предела";
  $("headroom").textContent =
    b.kind === "finite"
      ? `${r.price <= b.price ? "Запас" : "Выше предела"}: ${money(Math.abs(b.price - r.price))}${!b.cashFeasible ? " · не хватает денег на границе" : ""}`
      : b.kind === "none"
        ? "Даже нулевая цена снижает EPS"
        : "Стоимость финансирования равна нулю";
  $("newShares").textContent = fmt(r.newShares, 1) + " млн";
  $("dilution").textContent =
    `${fmt((r.newShares / r.shares) * 100, 1)}% акций после сделки`;
  const scale = Math.max(...r.bridge.map((x) => Math.abs(x.value)), 0.01);
  $("bridge").innerHTML =
    `<div class="bridge-row"><span style="font-size:13px">EPS до сделки</span><div></div><strong class="bridge-value">${fmt(r.standalone, 2)}</strong></div>` +
    r.bridge
      .map(
        (x, i) =>
          `<div class="bridge-row"><button data-bridge="${i}" title="Открыть формулу: ${x.name}">${x.name}</button><div class="bridge-track"><span class="bridge-bar ${x.value < 0 ? "negative" : ""}" style="width:${(Math.abs(x.value) / scale) * 48}%;left:${x.value >= 0 ? 50 : 50 - (Math.abs(x.value) / scale) * 48}%"></span></div><span class="bridge-value">${x.value > 0 ? "+" : ""}${fmt(x.value, 3)}</span></div>`,
      )
      .join("");
  $("bridgeTotal").textContent = eps(r.eps);
  $("bridge")
    .querySelectorAll("[data-bridge]")
    .forEach(
      (el) => (el.onclick = () => explainBridge(Number(el.dataset.bridge))),
    );
  let heat =
    '<div class="heat-label">Ставка ↓</div>' +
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
      heat += `<button class="heat-cell ${current ? "current" : ""}" style="background:${bg}" data-premium="${premium}" data-rate="${rate}" aria-label="Премия ${premium}%, ставка ${rate}%, изменение EPS ${pct(v)}${q.cashFeasible ? "" : ", недостаточно денег"}" aria-pressed="${current}">${pct(v)}${q.cashFeasible ? "" : "*"}</button>`;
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
          toast("Условия из карты применены к модели");
        }),
    );
  $("heatYear").textContent = `EPS · Год ${year}`;
  $("maxPremium").textContent =
    b.kind === "finite"
      ? pct(b.premium)
      : b.kind === "none"
        ? "Нет решения"
        : "∞";
  $("thresholdText").textContent =
    b.kind === "finite"
      ? `Максимальная премия без снижения EPS в ${year}-й год при текущей структуре оплаты. ${b.premium < 0 ? "Нужна покупка с дисконтом." : ""}${!b.cashFeasible ? " На этой границе недостаточно собственных денег." : ""}`
      : "При этих допущениях конечная граница отсутствует.";
  $("applyBoundary").disabled =
    b.kind !== "finite" || b.premium < 0 || b.premium > 100;
  $("applyBoundary").textContent =
    b.kind === "finite" && (b.premium < 0 || b.premium > 100)
      ? "За диапазоном 0–100%"
      : "Проверить границу";
  $("applyBoundary").onclick = () => {
    state.premium = b.premium;
    render();
    toast("Применена точная граница: изменение EPS равно 0%");
  };
  renderSaved();
  renderResearch(state, year);
}
function explainBridge(i) {
  const r = calculate(state, year),
    x = r.bridge[i];
  modal(
    x.name,
    `<p>Вклад в EPS: <b>${x.value > 0 ? "+" : ""}${eps(x.value)}</b></p><div class="formula">${x.formula}<br>${x.amount === null ? "Эффект изменения знаменателя" : fmt(x.amount, 5) + " млн / " + fmt(r.shares, 5) + " млн акций"} = ${fmt(x.value, 5)} USD / акция</div><p>${sourceLink(x.source)}</p><p>Каждый эффект складывается с EPS до сделки. Промежуточные значения не округляются. Все допущения и границы находятся в разделе «Источники».</p>`,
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
  toast("Восстановлены базовые условия");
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
      toast("Стресс-сценарий применён");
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
      "Хранилище недоступно. Сценарий останется только до закрытия страницы.",
    );
    return false;
  }
}
function renderSaved() {
  $("count").textContent = saved.length;
  $("saved").innerHTML = saved.length
    ? `<table class="saved-table"><thead><tr><th>Сценарий</th><th>Период</th><th>Цена</th><th>EPS</th><th>Изменение</th><th>Действия</th></tr></thead><tbody>${saved
        .map((s, i) => {
          const r = calculate(s.state, s.year);
          return `<tr><td>${esc(s.name)}${s.version === VERSION ? "" : " (пересчитан v2)"}${r.cashFeasible ? "" : " *"}</td><td>Год ${s.year}</td><td>${money(r.price)}</td><td>${eps(r.eps)}</td><td class="${r.accretion >= 0 ? "positive" : "negative"}">${pct(r.accretion * 100)}</td><td><button class="text-button" data-load="${i}">Открыть</button><button class="text-button" data-delete="${i}" aria-label="Удалить ${esc(s.name)}">Удалить</button></td></tr>`;
        })
        .join("")}</tbody></table>`
    : '<div class="empty">Сохраните текущую сделку, измените допущения и сравните результаты. До 6 сценариев.</div>';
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
          toast("Сценарий загружен");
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
    toast("Уже сохранено 6 сценариев. Удалите один, чтобы добавить новый.");
    return;
  }
  modal(
    "Сохранить сценарий",
    `<form id="saveForm"><label for="scenarioName">Название</label><div class="data-grid" style="display:block;margin-top:8px"><input id="scenarioName" required maxlength="60" value="Сценарий ${saved.length + 1}"></div><button class="primary">Сохранить</button></form>`,
  );
  $("saveForm").onsubmit = (e) => {
    e.preventDefault();
    const name = $("scenarioName").value.trim();
    if (!name) return;
    saved.push({ name, state: { ...state }, year, version: VERSION });
    const ok = persist();
    renderSaved();
    $("modal").close();
    if (ok) toast("Сценарий сохранён");
  };
};
const dataFields = {
  buyerNI: "Meridian · чистая прибыль, млн USD",
  buyerShares: "Meridian · акции, млн",
  buyerPrice: "Meridian · цена акции, USD",
  buyerCash: "Meridian · доступные деньги, млн USD",
  targetNI: "Orbit · чистая прибыль, млн USD",
  targetShares: "Orbit · акции, млн",
  targetPrice: "Orbit · цена акции, USD",
};
$("dataBtn").onclick = () => {
  modal(
    "Исходные данные кейса",
    `<p>Meridian и Orbit — вымышленные конкуренты. Это синтетический снимок на начало модельного года, а не рыночная котировка. Значения можно заменить своими.</p><form id="dataForm"><div class="data-grid">${Object.entries(
      dataFields,
    )
      .map(
        ([k, label]) =>
          `<label>${label}<input type="number" name="${k}" value="${state[k]}" min="${LIMITS[k][0]}" max="${LIMITS[k][1]}" step="any" required></label>`,
      )
      .join(
        "",
      )}</div><p class="hint">Чистая прибыль уже после налога. NI покупателя постоянна; операционная прибыль цели прогнозируется с темпом из DCF. Балансовые параметры доступны в разделе «Структура и PPA».</p><button class="primary">Применить данные</button></form>`,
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
      toast("Исходные данные обновлены");
    } catch (err) {
      toast(err.message);
    }
  };
};
function methodology() {
  modal(
    "Методология · версия " + VERSION,
    `<p>Модель связывает basic EPS, PPA, DCF и анализ риска. Проверка источников: ${REVIEW_DATE}. Это методическая сверка, не независимое аудиторское заключение.</p><div class="formula">EPS = pro forma NI / (исходные акции + акции продавцу)<br>Surplus = DCF equity цели + PV синергий + PV налогового щита PPA − цена − fees после налога<br>NPV старых акционеров = Surplus × их доля после сделки</div><h3>Модельные соглашения</h3><ol>${CONVENTIONS.map((c) => `<li>${c}</li>`).join("")}</ol><h3>Основные первоисточники</h3>${["D1", "D2", "D3", "I3", "I12", "I33", "M1"].map((id) => "<p>" + sourceLink(id) + "</p>").join("")}<p>Полный реестр с датами, применением и ограничениями находится внизу страницы.</p>`,
  );
}
$("methodBtn").onclick = methodology;
$("footerMethod").onclick = methodology;
$("formulaBtn").onclick = () => {
  const r = calculate(state, year);
  modal(
    "От прибыли к EPS",
    `<div class="formula">${fmt(r.ni, 3)} млн USD / ${fmt(r.shares, 3)} млн акций = ${eps(r.eps)}</div><p>Чистая прибыль: ${fmt(state.buyerNI)} + ${fmt(r.target)} + ${fmt(r.synergies)} − ${fmt(r.interest)} − ${fmt(r.foregone)} − ${fmt(r.integration)} − ${fmt(r.amort)} − ${fmt(r.fees)} = <b>${fmt(r.ni, 3)}</b> млн USD.</p><p>Акции: ${fmt(state.buyerShares)} + ${fmt(r.newShares, 3)} = <b>${fmt(r.shares, 3)}</b> млн.</p><p>Изменение: (${fmt(r.eps, 5)} / ${fmt(r.standalone, 5)} − 1) × 100 = <b>${pct(r.accretion * 100)}</b>.</p><p>Нажмите на строку моста EPS, чтобы увидеть отдельную формулу. Округление только при отображении.</p>`,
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
  toast("Модель, источники и допущения экспортированы");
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
    toast("Ссылка на текущую модель скопирована");
  } catch {
    modal(
      "Ссылка на модель",
      `<p>Скопируйте ссылку вручную:</p><textarea readonly style="width:100%;height:130px">${esc(url)}</textarea>`,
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
