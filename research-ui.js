import {
  BASE,
  LIMITS,
  VERSION,
  calculate,
  valuation,
  simulate,
  ppa,
} from "./model.js";
import { SOURCES, CONVENTIONS, REVIEW_DATE, sourceLink } from "./sources.js";
const $ = (id) => document.getElementById(id),
  n = (x, d = 1) =>
    Number.isFinite(x)
      ? x.toLocaleString("ru-RU", {
          minimumFractionDigits: d,
          maximumFractionDigits: d,
        })
      : "н/д",
  m = (x) => (x < 0 ? "−$" : "$") + n(Math.abs(x), 0) + " млн",
  p = (x) => n(x * 100) + "%",
  e = (x) => "$" + n(x, 2);
let ctx,
  riskResult = null,
  riskKey = null;
const F = {
  valuation: {
    title: "Допущения оценки",
    source: "D2",
    note: "Ставки и темпы — ваши допущения в номинальных USD. WACC цели не выводится из ставки долга покупателя. Ставка синергий должна отражать риск их потоков; не добавляйте execution-risk повторно, если он уже учтён в expected cash flows.",
    fields: {
      wacc: ["WACC цели", "%"],
      targetGrowth: ["Рост NOPAT, годы 2–5", "%"],
      targetROIC: ["ROIC новых инвестиций", "%"],
      terminalGrowth: ["Долгосрочный рост g", "%"],
      terminalROIC: ["ROIC в terminal period", "%"],
      synergyDiscount: ["Ставка дисконтирования синергий", "%"],
      reinvestment: ["Реинвестирование положительного NOPAT синергий", "%"],
    },
  },
  synergy: {
    title: "Драйверы синергий",
    source: "M2",
    note: "Run-rate — годовой результат после полного внедрения. Выручка не равна прибыли. Execution умножает экономию и доходные синергии; диссинергии сохраняются. Выпуск капитала — разовое высвобождение оборотного капитала, не повторяющийся доход.",
    fields: {
      synergy: ["Экономия затрат, EBIT", "млн"],
      revenueSynergy: ["Дополнительная выручка", "млн"],
      contributionMargin: ["Contribution margin выручки", "%"],
      disSynergy: ["Потери EBIT ежегодно", "млн"],
      realization: ["Доля внедрения в первый активный год", "%"],
      execution: ["Выполнение run-rate", "%"],
      delay: ["Задержка внедрения", "лет"],
      synergyYears: ["Последний год синергий после закрытия", "год"],
      integration: ["Интеграция, конец года 1", "млн"],
      capitalRelease: ["Выпуск капитала, конец года 1", "млн"],
    },
  },
  accounting: {
    title: "Структура, налоги и PPA",
    source: "I3",
    note: "Долг цели сохраняется, её деньги остаются в группе. Доли финансирования относятся только к equity consideration. Fees оплачиваются своими деньгами. Налоговая база — доля step-up, получающая текущие вычеты; остальное формирует DTL.",
    fields: {
      targetDebt: ["Существующий долг Orbit", "млн"],
      targetCash: ["Деньги Orbit", "млн"],
      targetDebtRate: ["Ставка существующего долга Orbit", "%"],
      buyerDebt: ["Существующий долг Meridian", "млн"],
      buyerDebtRate: ["Ставка существующего долга Meridian", "%"],
      buyerDA: ["Существующие D&A Meridian / год", "млн"],
      targetDA: ["Существующие D&A Orbit / год", "млн"],
      targetBookEquity: ["Балансовый капитал Orbit", "млн"],
      intangibles: ["Дополнительная FV идентифицируемых НМА", "млн"],
      intangibleLife: ["Срок амортизации НМА", "лет"],
      ppe: ["Дополнительная FV PPE", "млн"],
      ppeLife: ["Срок амортизации PPE", "лет"],
      taxBasis: ["Доля step-up с новой налоговой базой", "%"],
      fees: ["Advisory и юридические fees", "млн"],
      feeDeduct: ["Доля fees, вычитаемая из налога", "%"],
      interestShield: ["Доступность щита по новому долгу", "%"],
    },
  },
  risk: {
    title: "Распределения риска",
    source: "D1",
    note: "Авторская модель сценариев. Execution: triangular(min, mode, max), общий для cost/revenue. Задержка: целое равномерное 0…max сверх текущей. Перерасход интеграции линейно растёт при снижении execution. Это условные частоты модели, не вероятность успеха реальной сделки.",
    fields: {
      riskLow: ["Execution: минимум", "%"],
      riskMode: ["Execution: мода", "%"],
      riskHigh: ["Execution: максимум", "%"],
      riskDelay: ["Дополнительная задержка, максимум", "лет"],
      riskOverrun: ["Максимальный перерасход интеграции", "%"],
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
      )}</div><p id="formError" role="alert" class="negative"></p><button class="primary">Применить допущения</button></form>`,
  );
  $("researchForm").onsubmit = (ev) => {
    ev.preventDefault();
    const next = { ...s };
    for (const [k, v] of new FormData(ev.target)) next[k] = Number(v);
    try {
      ctx.apply(next);
      $("modal").close();
      ctx.toast("Допущения обновлены во всех связанных расчётах");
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
<section class="panel research-section" id="value"><div class="panel-title"><div><div class="eyebrow">VALUE ≠ EARNINGS</div><h2>EPS растёт. А стоимость?</h2><p>Два независимых критерия одной сделки. Все показатели связаны с конструктором.</p></div><button class="outline" id="trapBtn">Показать ловушку EPS</button></div><div class="value-dashboard"><div class="value-verdict"><div class="eyebrow">NPV СТАРЫХ АКЦИОНЕРОВ ПОКУПАТЕЛЯ</div><strong id="npvValue"></strong><p id="valueInterpretation"></p><div id="quadrants" class="quadrants"></div></div><div id="valueBridge" class="value-bridge"></div></div><div class="research-actions"><button data-edit="valuation" class="outline">Допущения DCF</button><button id="dcfBtn" class="text-button">Развернуть FCFF и terminal value</button><button id="valueFormulaBtn" class="text-button">Кому достаётся выгода?</button></div><div id="dcfSummary" class="research-note"></div><div class="source-inline">${sourceLink("D1")} ${sourceLink("M1")}</div><details><summary>Чувствительность NPV: WACC цели × terminal growth</summary><div id="dcfMatrix"></div><p class="research-note">Суммы — NPV старых акционеров, млн USD. Ставка синергий остаётся постоянной. «—» означает недопустимое сочетание WACC ≤ g или g > ROIC.</p></details></section>
<section class="panel research-section" id="synergies"><div class="panel-title"><div><div class="eyebrow">UNDERWRITE THE THESIS</div><h2>Из обещания — в денежный поток</h2><p>Экономия, выручка и капитал проходят разные пути к стоимости.</p></div><button class="outline" data-edit="synergy">Настроить синергии</button></div><div id="synergyLedger"></div><div class="source-inline">${sourceLink("M2")}</div><details><summary>Как проверить инвестиционный тезис</summary><div class="thesis-grid"><article><h3>Экономия затрат</h3><p>База расходов, дублирующиеся роли, разовые затраты, владелец инициативы и месяц запуска. Проверить, не включена ли экономия уже в standalone forecast.</p></article><article><h3>Дополнительная выручка</h3><p>Пересечение клиентов, отток, достижимый attach rate и contribution margin. Прирост продаж должен выдерживать коммерческую проверку.</p></article><article><h3>Капитал и технологии</h3><p>Высвобождение NWC требует доказательства устойчивости. AI-тезис проверяется через затраты, доходы и инвестиции, а не через автоматический uplift.</p></article></div><p class="research-note">Авторский checklist для diligence. Все числовые гипотезы этого кейса пока синтетические, без документов компаний.</p>${sourceLink("B1")} ${sourceLink("I26")}</details></section>
<section class="panel research-section" id="accounting"><div class="panel-title"><div><div class="eyebrow">FOLLOW THE MONEY</div><h2>Структура сделки и purchase accounting</h2><p>Стоимость капитала, финансирование и бухгалтерский остаток — разные величины.</p></div><button class="outline" data-edit="accounting">Параметры PPA и долга</button></div><div class="accounting-grid"><article><h3>Sources & uses при закрытии</h3><div id="sourcesUses"></div></article><article><h3>Purchase price allocation</h3><div id="ppaBridge"></div></article></div><div class="research-actions"><button id="ppaScheduleBtn" class="text-button">Налог и амортизация по годам</button><button id="adjustedBtn" class="text-button">Сверка model и adjusted EPS</button></div><div id="accountingWarnings" class="research-note"></div><div id="creditMetrics" class="credit-grid"></div><p class="research-note">Метрики долга — диагностические: закрывающий баланс без дальнейшего cash sweep, EBITDA до разовых интеграционных расходов и fees; interest coverage использует EBIT после PPA D&A. Это не договорные covenants.</p><div class="source-inline">${sourceLink("I3")} ${sourceLink("I12")} ${sourceLink("I36")}</div></section>
<section class="panel research-section" id="risk"><div class="panel-title"><div><div class="eyebrow">EXECUTION IS A DISTRIBUTION</div><h2>Насколько хрупок результат?</h2><p>1 000 воспроизводимых сценариев исполнения, задержки и перерасхода интеграции.</p></div><button data-edit="risk" class="outline">Распределения</button></div><div id="riskAssumptions" class="research-note"></div><div class="research-actions"><button id="runRisk" class="primary compact">Запустить 1 000 сценариев</button><button id="exportRisk" class="text-button" disabled>Экспорт результатов</button></div><div id="riskResults" aria-live="polite"><p class="empty">Задайте диапазоны и запустите расчёт. Результаты основаны на ваших гипотезах, а не на исторической выборке сделок.</p></div></section>`;
  document
    .querySelectorAll("[data-edit]")
    .forEach((el) => (el.onclick = () => edit(el.dataset.edit)));
  $("trapBtn").onclick = () => {
    ctx.apply({ ...BASE }, 3);
    ctx.toast("Базовый кейс, год 3: сравните рост EPS с отрицательным NPV");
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
      ctx.toast("Сценарии рассчитаны · seed 20261130");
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
    `<div class="panel-title"><div><div class="eyebrow">EVIDENCE, NOT AUTHORITY BY DESIGN</div><h2>Источники и границы модели</h2><p>Сверка: 30 ноября 2026 · ${SOURCES.length} источников · нормативные требования отделены от авторских допущений.</p></div></div><div class="source-grid">${SOURCES.map((s) => `<details class="source-card"><summary><span class="source-id">${s.id}</span><span>${s.title}<small>${s.kind} · ${s.date}</small></span></summary><p>${s.scope}</p><p><b>Применение:</b> ${s.use}</p><a href="${s.url}" target="_blank" rel="noopener noreferrer">Открыть первоисточник</a></details>`).join("")}</div><details class="panel model-boundaries"><summary>Модельные соглашения и то, что не покрывается расчётом</summary><ol>${CONVENTIONS.map((c) => "<li>" + c + "</li>").join("")}</ol><p>Не реализованы: полный трёхформенный прогноз, рефинансирование и комиссии выпуска, earn-out, NCI, diluted EPS, юрисдикционная налоговая модель, impairment CGU и антимонопольный анализ. Расчёт merger NPV не является тестом IAS 36. Численные распределения риска не подтверждены исследованиями. Стандарты не удостоверяют результаты этого приложения.</p></details>`;
}
export function renderResearch(s, year) {
  const r = calculate(s, year),
    v = valuation(s);
  $("npvValue").textContent = m(v.acquirerNPV);
  $("npvValue").className = v.acquirerNPV < 0 ? "negative" : "positive";
  const neutral = Math.abs(v.acquirerNPV) < 1e-7;
  $("valueInterpretation").textContent =
    `${neutral ? "Нейтральная стоимость" : v.acquirerNPV > 0 ? "Создание стоимости" : "Разрушение стоимости"} при выбранных допущениях. ${r.accretion >= 0 ? "Рост" : "Снижение"} EPS в году ${year} — ${p(r.accretion)}.${!r.cashFeasible ? " Структура не обеспечена деньгами." : ""}`;
  $("quadrants").innerHTML = [
    ["Рост EPS / NPV > 0", true, true],
    ["Рост EPS / NPV < 0", true, false],
    ["Снижение EPS / NPV > 0", false, true],
    ["Снижение EPS / NPV < 0", false, false],
  ]
    .map(
      ([label, ep, np]) =>
        `<div class="${r.accretion >= 0 === ep && v.acquirerNPV >= 0 === np ? "chosen" : ""}">${label}</div>`,
    )
    .join("");
  $("valueBridge").innerHTML =
    row("Standalone equity: DCF цели", m(v.equityValue)) +
    row("PV операционных синергий, net", m(v.synergyPV)) +
    row("PV текущего щита PPA", m(v.ppaTaxPV)) +
    row("Минус fees после налога", m(-v.feeCost)) +
    row("Предел цены по стоимости", m(v.valueCeiling), "audit-total") +
    row("Минус цена покупки капитала", m(-r.price)) +
    row("Surplus сделки", m(v.surplus), "audit-total") +
    row("Доля старых акционеров", p(v.oldOwnership)) +
    row("NPV старых акционеров", m(v.acquirerNPV), "audit-total");
  $("dcfSummary").textContent =
    `WACC цели ${n(s.wacc)}%; g terminal ${n(s.terminalGrowth)}%; terminal ROIC ${n(s.terminalROIC)}%. Доля terminal value в EV: ${p(v.terminalShare)}. Синергии дисконтируются по ${n(s.synergyDiscount)}% и заканчиваются в году ${s.synergyYears}. Ставки и долговая политика в DCF заданы извне; изменение финансирования не пересчитывает WACC автоматически.`;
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
    ["Драйвер", "Гипотеза run-rate", "Год " + year, "Проверка"],
    [
      [
        "Экономия EBIT",
        m(s.synergy),
        m((s.synergy * r.realized * s.execution) / 100),
        "Синтетическая гипотеза",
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
        "Маржа, не вся выручка",
      ],
      [
        "Диссинергии EBIT",
        m(-s.disSynergy),
        m(year <= s.synergyYears ? -s.disSynergy : 0),
        "Не зависят от execution",
      ],
      [
        "Выпуск капитала",
        m(s.capitalRelease),
        m(year === 1 ? s.capitalRelease : 0),
        "Только FCFF, не EPS",
      ],
    ],
  );
  $("sourcesUses").innerHTML =
    row("Equity consideration", m(r.price)) +
    row("+ Сохраняемый долг цели", m(s.targetDebt)) +
    row("− Деньги цели", m(-s.targetCash)) +
    row("Implied enterprise value", m(r.ev), "audit-total") +
    row("Акции продавцу", m(r.stockFunding)) +
    row("Новый долг", m(r.debtFunding)) +
    row("Собственные деньги, включая fees", m(r.cashUsed)) +
    row("Sources = uses", m(r.sources) + " = " + m(r.uses), "audit-total");
  $("ppaBridge").innerHTML =
    row("Балансовый капитал цели", m(s.targetBookEquity)) +
    row("+ Fair-value step-up НМА и PPE", m(r.ppa.uplift)) +
    row("− Начальный DTL", m(-r.ppa.dtl)) +
    row("Fair value чистых активов", m(r.ppa.fvNetAssets), "audit-total") +
    row("Goodwill", m(r.ppa.goodwill)) +
    row("D&A PPA: год " + year, m(r.ppa.da)) +
    row("Текущий денежный налоговый щит", m(r.ppa.currentTaxShield)) +
    row("Высвобождение DTL, неденежное", m(r.ppa.deferredTaxRelease));
  $("accountingWarnings").textContent =
    r.ppa.bargain > 0
      ? `Bargain purchase candidate: ${m(r.ppa.bargain)}. Нужна повторная проверка PPA по IFRS 3 §36. Доход от bargain purchase не включён в model EPS.`
      : `Goodwill — бухгалтерский остаток, а не PV синергий. Расходы advisory fees не входят в его стоимость. ${s.taxBasis === 0 ? "Налоговая база step-up равна нулю: денежного щита PPA нет, но DTL высвобождается." : ""}`;
  $("creditMetrics").innerHTML = [
    [
      "Net debt / EBITDA",
      r.netLeverage === null ? "н/д" : n(r.netLeverage, 2) + "×",
    ],
    [
      "EBIT / interest",
      r.interestCoverage === null
        ? "Нет процентов"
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
    `Execution: triangular(${s.riskLow}%, ${s.riskMode}%, ${s.riskHigh}%). Дополнительная задержка: 0–${s.riskDelay} лет. Перерасход интеграции: до ${s.riskOverrun}%. Seed: 20261130. EPS для года ${year}. Диссинергии фиксированы; дата окончания синергий не переносится.`;
  if (riskResult && riskKey !== JSON.stringify([s, year])) {
    $("riskResults").innerHTML =
      '<p class="empty">Допущения изменились. Перезапустите анализ риска; прежние результаты больше не соответствуют модели.</p>';
    $("exportRisk").disabled = true;
  } else if (riskResult) renderRisk();
}
function showDCF() {
  const s = ctx.getState(),
    v = valuation(s);
  ctx.modal(
    "DCF · от NOPAT к стоимости",
    `<div class="formula">NOPAT₁ = (NI + проценты × (1 − T) − доход на деньги × (1 − T)) × (1 − shock)<br>FCFF = NOPAT × (1 − g / ROIC)<br>TV₅ = NOPAT₆ × (1 − g_terminal / ROIC_terminal) / (WACC − g_terminal)</div>${table(
      ["Год", "NOPAT", "Реинвестиции", "FCFF", "PV FCFF"],
      v.targetFlows.map((x) => [
        x.year,
        n(x.nopat),
        n(x.reinvest),
        n(x.fcff),
        n(x.pv),
      ]),
    )}${row("Terminal FCFF", m(v.terminalFCFF))}${row("PV terminal value", m(v.terminalPV))}${row("Enterprise value DCF", m(v.enterpriseValue))}${row("Equity = EV − debt + cash", m(v.equityValue), "audit-total")}<h3>Потоки синергий, млн USD</h3>${table(
      ["Год", "NOPAT", "Reinvest", "Интеграция", "Капитал", "FCFF", "PV"],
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
    )}<p>Goodwill и бухгалтерские D&A не вычитаются из FCFF. Денежный щит PPA добавляется отдельно только при новой налоговой базе. Проценты нового долга не вычитаются из unlevered FCFF.</p>${sourceLink("D2")} ${sourceLink("D3")}`,
  );
}
function showAllocation() {
  const s = ctx.getState(),
    r = calculate(s),
    v = valuation(s);
  ctx.modal(
    "Цена, премия и распределение стоимости",
    `<div class="formula">α = акции старых владельцев / все акции = ${p(v.oldOwnership)}<br>Surplus = V_target + PV_synergy + PV_tax − fees − consideration = ${m(v.surplus)}<br>NPV старых владельцев = α × surplus = ${m(v.acquirerNPV)}</div>${row("Премия к рыночной цене цели", m(v.premiumPaid))}${row("DCF цели минус её market cap", m(v.mispricing))}${row("Выгода продавца к standalone intrinsic value", m(v.sellerValueGain))}<p>Продавец получает деньги и долю в объединённой компании, поэтому участвует в surplus. Для вывода формулы принято, что market cap покупателя равна его intrinsic value, акции выдаются по этой цене, а вся синергия создаётся сделкой. Цена акций покупателя не прогнозируется.</p><p>Это авторский алгебраический вывод из сохранения стоимости, не цитата готовой формулы. Общий surplus распределяется пропорционально post-deal ownership после оплаты цены. Ни рост EPS, ни большая премия сами по себе не определяют знак NPV.</p>${sourceLink("D1")} ${sourceLink("M1")}`,
  );
}
function showPPA() {
  const s = ctx.getState();
  ctx.modal(
    "PPA · текущий и отложенный налог",
    `<div class="formula">DTL₀ = step-up × (1 − доля новой tax basis) × T<br>Текущий щит = D&A × доля tax basis × T<br>Высвобождение DTL = D&A × (1 − доля tax basis) × T</div>${table(
      ["Год", "D&A", "Cash shield", "DTL release", "DTL конец"],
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
    )}<p>Модель предполагает одинаковые сроки налоговой и бухгалтерской амортизации для доли с новой tax basis. DTL в purchase accounting не дисконтируется. Денежный щит для DCF дисконтируется; высвобождение DTL — нет, потому что оно не денежный поток.</p>${sourceLink("I12")} ${sourceLink("I38")}`,
  );
}
function showAdjusted() {
  const s = ctx.getState(),
    r = calculate(s, ctx.getYear());
  ctx.modal(
    "Adjusted EPS · явная сверка",
    `${row("Model basic EPS", e(r.eps))}${row("+ Интеграция после налога / акции", e(r.integration / r.shares))}${row("+ Advisory fees после налога / акции", e(r.fees / r.shares))}${row("+ PPA D&A после налога / акции", e(r.amort / r.shares))}${row("Adjusted EPS", e(r.adjustedEPS), "audit-total")}<p>*Авторское определение adjusted EPS, не стандартизированный показатель IFRS и не денежный поток. Исключение расходов улучшает метрику, но не отменяет затрат на сделку. При анализе цены используются реальные денежные расходы.</p>${sourceLink("I33")}`,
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
    `<div class="credit-grid risk-metrics"><div><span>P10 · downside NPV</span><strong>${m(r.p10)}</strong></div><div><span>P50 · median NPV</span><strong>${m(r.p50)}</strong></div><div><span>P90 · upside NPV</span><strong>${m(r.p90)}</strong></div><div><span>Доля NPV > 0</span><strong>${p(r.positiveShare)}</strong></div></div><div class="histogram" role="img" aria-label="Распределение NPV: минимум ${m(min)}, максимум ${m(max)}, медиана ${m(r.p50)}">${bins.map((count, i) => `<div style="height:${Math.max(1, (count / highest) * 100)}%;background:${min + ((i + 0.5) * span) / 20 < 0 ? "var(--chart-negative)" : "var(--chart-positive)"}" title="${m(min + (i * span) / 20)}…${m(min + ((i + 1) * span) / 20)}: ${count} сценариев"></div>`).join("")}</div><div class="hist-labels"><span>${m(min)}</span><span>NPV старых акционеров</span><span>${m(max)}</span></div><p class="research-note">${p(r.conflictShare)} сценариев сочетают рост EPS и отрицательный NPV. Частоты условны на заданных распределениях. Корреляция cost/revenue задана общей переменной execution; перерасход интеграции обратно связан с ней. Это исследование хрупкости тезиса, не статистически оценённый прогноз.</p>`;
}
