export const REVIEW_DATE = "2026-11-30";
export const SOURCES = [
  {
    id: "D1",
    title: "Aswath Damodaran · The Value of Synergy",
    date: "2005",
    kind: "Академическая работа · NYU Stern",
    url: "https://pages.stern.nyu.edu/~adamodar/pdfiles/papers/synergy.pdf",
    scope:
      "DCF синергий, сроки реализации, риск денежных потоков и распределение выгод. См. разделы Valuing Synergy и Common Errors in Valuing Synergy, особенно pp. 44–46.",
    use: "Синергии оцениваются отдельно от standalone-стоимости. Задержка сокращает их PV. Ставка синергий задаётся отдельно; ставка покупателя автоматически не переносится на цель.",
  },
  {
    id: "D2",
    title: "Damodaran · The Fundamental Determinants of Growth",
    date: "Учебные материалы",
    kind: "NYU Stern · valuation",
    url: "https://pages.stern.nyu.edu/adamodar/New_Home_Page/valquestions/growth.htm",
    scope:
      "Раздел Growth in Operating Income: связь роста, реинвестирования и ROIC.",
    use: "Reinvestment = NOPAT × g / ROIC. Рост требует инвестиций как в прогнозе, так и в terminal value.",
  },
  {
    id: "D3",
    title: "Damodaran · Terminal Value",
    date: "Учебные материалы",
    kind: "NYU Stern · valuation",
    url: "https://pages.stern.nyu.edu/adamodar/New_Home_Page/littlebook/terminalvalue.htm",
    scope:
      "Устойчивый рост, стоимость капитала и реинвестирование в terminal period.",
    use: "TV = NOPAT₆ × (1 − g / ROIC) / (WACC − g). Проверяются WACC > g и реинвестирование ≤ 100%.",
  },
  {
    id: "M1",
    title: "McKinsey · The CEO’s guide to corporate finance",
    date: "2010-11-01",
    kind: "Практика корпоративных финансов",
    url: "https://www.mckinsey.com/capabilities/strategy-and-corporate-finance/our-insights/the-ceos-guide-to-corporate-finance",
    scope: "Раздел Mergers and acquisitions и принцип conservation of value.",
    use: "EPS и создание стоимости — отдельные оси. Премия к котировке не равна переплате к intrinsic value. Сделка оценивается по денежным потокам и цене.",
  },
  {
    id: "I3",
    title: "IFRS 3 · Business Combinations",
    date: "Действующий стандарт; прочитан официальный текст редакции 2022",
    kind: "Нормативный первоисточник",
    url: "https://www.ifrs.org/content/dam/ifrs/publications/pdf-standards/english/2022/issued/part-a/ifrs-3-business-combinations.pdf?bypass=on.",
    scope:
      "§§ 18, 32–36, 53: справедливая стоимость, goodwill, bargain purchase, расходы на сделку.",
    use: "Goodwill — остаток после признания чистых идентифицируемых активов. Advisory fees не включаются в goodwill. Отрицательный остаток требует пересмотра PPA; автоматический доход в модели не признаётся.",
  },
  {
    id: "I12",
    title: "IAS 12 · Income Taxes",
    date: "Действующий стандарт; прочитан официальный текст редакции 2022",
    kind: "Нормативный первоисточник",
    url: "https://www.ifrs.org/content/dam/ifrs/publications/pdf-standards/english/2022/issued/part-a/ias-12-income-taxes.pdf?bypass=on",
    scope: "§§ 19, 24, 53–54, 66: временные разницы, DTL/DTA и goodwill.",
    use: "PPA step-up без налоговой базы создаёт DTL. Его последующее высвобождение влияет на прибыль, но не является денежным налоговым щитом. DTL в PPA не дисконтируется.",
  },
  {
    id: "I38",
    title: "IAS 38 · Intangible Assets",
    date: "Обзор IFRS Foundation",
    kind: "Нормативный первоисточник",
    url: "https://www.ifrs.org/issued-standards/list-of-standards/ias-38-intangible-assets/",
    scope: "Идентифицируемые НМА и конечный срок полезного использования.",
    use: "Сроки и fair-value uplift задаются пользователем. Лаборатория использует прямолинейную амортизацию конечных сроков, не утверждая, что она подходит каждому активу.",
  },
  {
    id: "I36",
    title: "IAS 36 · Impairment of Assets",
    date: "Обзор IFRS Foundation",
    kind: "Нормативный первоисточник",
    url: "https://www.ifrs.org/issued-standards/list-of-standards/ias-36-impairment-of-assets/",
    scope: "Возмещаемая стоимость, CGU и обесценение goodwill.",
    use: "Goodwill не подменяет оценку синергий. DCF сделки в этом приложении не является тестом обесценения CGU по IAS 36.",
  },
  {
    id: "I33",
    title: "IAS 33 · Earnings per Share",
    date: "Обзор IFRS Foundation",
    kind: "Нормативный первоисточник",
    url: "https://www.ifrs.org/issued-standards/list-of-standards/ias-33-earnings-per-share/",
    scope: "Прибыль, относимая к обыкновенным акционерам, и basic/diluted EPS.",
    use: "Расчёт лаборатории — модельный basic EPS при закрытии в начале года. Опционы, конвертируемые бумаги и внутригoдовое взвешивание акций не моделируются.",
  },
  {
    id: "W1",
    title: "Wall Street Prep · Merger Model",
    date: "Практическое руководство",
    kind: "Профессиональная методика моделирования",
    url: "https://www.wallstreetprep.com/knowledge/merger-model/",
    scope: "Шаги merger model: consideration, financing, PPA, pro forma EPS.",
    use: "Используется для структуры модели и формулы accretion. Утверждения о реакции рынка на EPS не приняты за правило оценки стоимости.",
  },
  {
    id: "M2",
    title:
      "McKinsey · Capturing M&A value: cost, capital, and revenue synergies",
    date: "2026-02-13",
    kind: "Современная практика M&A",
    url: "https://www.mckinsey.com/capabilities/m-and-a/our-insights/how-strategic-buyers-can-outperform-financial-investors-by-building-a-synergy-muscle",
    scope: "Раздельный анализ cost, capital и revenue synergies.",
    use: "Выручка переводится в прибыль через contribution margin. Разовый выпуск капитала учитывается отдельно от повторяющегося EBIT. Результаты обзора не превращаются в универсальные коэффициенты.",
  },
  {
    id: "B1",
    title: "BCG · Mid-2026 M&A Insights",
    date: "2026-07-15",
    kind: "Современный отраслевой обзор",
    url: "https://www.bcg.com/publications/2026/global-m-and-a-rebound-fueled-by-ai",
    scope: "Риски устойчивости бизнес-моделей и роль AI в сделках.",
    use: "Мотивирует стресс операционной прибыли и проверку инвестиционного тезиса. В лаборатории нет неподтверждённой «AI-премии» к стоимости.",
  },
  {
    id: "I26",
    title: "IASB Update · September 2026, Agenda Paper 18",
    date: "2026-09-23",
    kind: "Обсуждение проекта · не новый стандарт",
    url: "https://www.ifrs.org/news-and-events/updates/iasb/2026/iasb-update-september-2026/",
    scope:
      "Последующая результативность business combinations; продолжение обсуждения Exposure Draft.",
    use: "Реестр допущений и синергий вдохновлён задачей проверяемости. Этот материал не трактуется как вступившее в силу требование.",
  },
];
export function sourceLink(id) {
  const s = SOURCES.find((s) => s.id === id);
  return s
    ? `<a class="citation" href="${s.url}" target="_blank" rel="noopener noreferrer">[${s.id}] ${s.title}</a>`
    : "";
}
export const CONVENTIONS = [
  "Покупка 100% капитала, закрытие в начале первого года, нет NCI, предыдущего владения, earn-out и опционов. Цена выпуска акций фиксирована.",
  "Существующие долг и деньги цели остаются в группе. Они не финансируют оплату продавцу. Advisory fees оплачиваются деньгами покупателя при закрытии; расходы интеграции — в конце года 1.",
  "NI покупателя постоянна. NOPAT цели растёт с заданным темпом; прежние проценты и денежный доход цели сохраняются. Денежные остатки и долг не разворачиваются в полноценный cash-flow forecast.",
  "Щит по новому долгу регулируется отдельно. Щиты по интеграции и операционным расходам полностью доступны. Юрисдикционные ограничения, NOL и DTA не прогнозируются.",
  "PPA покрывает только дополнительную стоимость НМА и PPE. Прочие балансовые величины считаются равными fair value. Налоговая и бухгалтерская амортизация совпадают по сроку для доли с новой налоговой базой.",
  "DCF: 5 лет standalone FCFF, затем Gordon growth с реинвестированием g / ROIC. Синергии заканчиваются в указанном году после закрытия, без terminal value. Их задержка не переносит дату окончания.",
  "Доходы синергий — EBIT, не FCFF: учитываются налог, дополнительное реинвестирование, расходы интеграции и разовый выпуск капитала. Новые проценты по долгу в FCFF не вычитаются повторно.",
  "NPV старых акционеров = их доля после выпуска × совокупный surplus сделки. Предполагается, что рыночная стоимость покупателя равна intrinsic value и акции выпускаются без дисконта.",
  "Monte Carlo — авторский анализ чувствительности, а не эмпирический прогноз. Треугольное распределение execution, дискретная равномерная задержка и обратная зависимость перерасхода от execution заданы пользователем.",
  "Данные компаний, ставки, сроки, распределения и диапазоны — синтетический кейс, не отраслевые нормативы. Расчёты не представляют полный комплект отчётности по IFRS.",
];
