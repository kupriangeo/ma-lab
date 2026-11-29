# M&A Lab — методический аудит и спецификация v2

Дата проверки: 30 ноября 2026. Это сверка выбранных методик и реализационных допущений с первоисточниками, а не аудиторское заключение и не исчерпывающий обзор всей литературы по M&A. Числа Meridian / Orbit, ставки, сроки и распределения риска вымышлены. Ни IFRS Foundation, ни авторы исследований не подтверждали это приложение.

## Выводы проверки первой версии

| Область | Результат проверки | Изменение v2 |
| --- | --- | --- |
| Accretion/dilution | Базовая формула корректна при закрытии в начале года | Сохранена, расширена сверкой по 10 эффектам |
| EPS и инвестиционная привлекательность | EPS не измеряет создание стоимости | Добавлены standalone DCF, surplus и NPV старых акционеров |
| PPA | Ручной annual amortization скрывал происхождение корректировки | Добавлены fair-value step-ups, сроки, DTL и goodwill |
| Налог PPA | Множитель (1 − tax) сам по себе не объяснял денежный налог | Текущий щит отделён от неденежного высвобождения DTL |
| Цена сделки | Использовался только equity value | Добавлен мост equity consideration → enterprise value |
| Финансирование | Доли consideration согласованы, но fees отсутствовали | Fees включены в uses, cash feasibility, EPS и DCF |
| Синергии | Один показатель скрывал состав доходов | Cost, revenue × margin, dissynergies и capital release разделены |
| Прогноз | Статическая NI цели | Рост NOPAT связан с тем же прогнозом, что используется в DCF |
| Risk | Только готовые стресс-кейсы | Seeded Monte Carlo с раскрытыми авторскими распределениями |
| Методология | Единственная ссылка | 13 источников, применение и ограничения внутри приложения и экспорта |

## Реестр доказательств

Полный машиночитаемый реестр — `sources.js`; он используется интерфейсом и JSON-экспортом. Проверены следующие материалы:

- **D1:** [Damodaran, The Value of Synergy (2005)](https://pages.stern.nyu.edu/~adamodar/pdfiles/papers/synergy.pdf), особенно Valuing Synergy и Common Errors in Valuing Synergy. Основа оценки дополнительных потоков, времени, риска и разделения выгод.
- **D2:** [Damodaran, The Fundamental Determinants of Growth](https://pages.stern.nyu.edu/adamodar/New_Home_Page/valquestions/growth.htm), Growth in Operating Income. Связь g, ROIC и реинвестирования.
- **D3:** [Damodaran, Terminal Value](https://pages.stern.nyu.edu/adamodar/New_Home_Page/littlebook/terminalvalue.htm). Устойчивый рост и согласованность terminal cash flow.
- **M1:** [McKinsey, The CEO’s guide to corporate finance (2010)](https://www.mckinsey.com/capabilities/strategy-and-corporate-finance/our-insights/the-ceos-guide-to-corporate-finance). Conservation of value; EPS не заменяет оценку стоимости.
- **I3:** [IFRS 3, официальный текст редакции 2022](https://www.ifrs.org/content/dam/ifrs/publications/pdf-standards/english/2022/issued/part-a/ifrs-3-business-combinations.pdf?bypass=on.), §§18, 32–36, 53. Чистые идентифицируемые активы, goodwill, bargain purchase и расходы. Текущий обзор IFRS Foundation также просмотрен; полная сертификация соответствия текущей редакции стандартов не заявляется.
- **I12:** [IAS 12, официальный текст редакции 2022](https://www.ifrs.org/content/dam/ifrs/publications/pdf-standards/english/2022/issued/part-a/ias-12-income-taxes.pdf?bypass=on), §§19, 24, 53–54, 66. Временные разницы и налоги при приобретении.
- **I38:** [IAS 38, IFRS Foundation](https://www.ifrs.org/issued-standards/list-of-standards/ias-38-intangible-assets/). Конечный срок полезного использования НМА.
- **I36:** [IAS 36, IFRS Foundation](https://www.ifrs.org/issued-standards/list-of-standards/ias-36-impairment-of-assets/). Разграничение goodwill, CGU и impairment. Тест impairment здесь не реализован.
- **I33:** [IAS 33, IFRS Foundation](https://www.ifrs.org/issued-standards/list-of-standards/ias-33-earnings-per-share/). Модель обозначена как basic EPS, не diluted EPS.
- **W1:** [Wall Street Prep, Merger Model](https://www.wallstreetprep.com/knowledge/merger-model/). Проверена структура merger model. Упрощённые утверждения о реакции рынка на EPS не перенесены в инвестиционные выводы.
- **M2:** [McKinsey, How strategic buyers can outperform financial investors by building a synergy muscle (13.02.2026)](https://www.mckinsey.com/capabilities/m-and-a/our-insights/how-strategic-buyers-can-outperform-financial-investors-by-building-a-synergy-muscle). Cost, revenue, capital synergies разграничены.
- **B1:** [BCG, Mid-2026 M&A Insights (15.07.2026)](https://www.bcg.com/publications/2026/global-m-and-a-rebound-fueled-by-ai). AI и устойчивость бизнес-модели — темы diligence; количественная AI-премия не введена.
- **I26:** [IASB Update September 2026, Agenda Paper 18](https://www.ifrs.org/news-and-events/updates/iasb/2026/iasb-update-september-2026/). Рассмотрено направление обсуждения последующей результативности приобретений. Это обсуждение проекта, не вступивший в силу новый стандарт.

## Формулы и соглашения реализации

Ниже записаны собственные формулы реализации выбранной модели. Их конкретные коэффициенты и диапазоны — не цитаты и не отраслевые нормативы.

### 1. Сделка и источники средств

P = target shares × target market price × (1 + premium).

Stock consideration = P × stock fraction; new debt = P × debt fraction; own cash consideration = P × (1 − stock fraction − debt fraction).

Cash used at closing = own cash consideration + gross advisory fees. Sources = stock consideration + new debt + cash used. Uses = P + gross advisory fees. Долг цели сохраняется; её cash не используется как источник оплаты. Implied EV = P + target debt − target cash. Балансовые величины долга считаются равными рыночным. Баланс денег при закрытии не включает интеграцию конца первого года.

### 2. EPS и мост

NI цели года 1 задана после налога и включает существующие проценты и cash income. Для согласованности с DCF:

NOPAT₁ = (target NI + existing target interest × (1 − T) − target cash income × (1 − T)) × (1 − operating shock).

NOPAT_y = NOPAT₁ × (1 + g)^(y − 1). Target NI_y = NOPAT_y − existing interest after tax + cash income after tax.

Для EPS UI доступны годы 1–5. Долг, ставки, цены акций и cash balances постоянны; это не трёхформенная финансовая модель. Покупатель приобретает цель в начале года, новые акции входят в знаменатель на полный год.

Model EPS = (buyer NI + target NI + net synergy after tax − new interest after available shield − foregone cash income after tax − integration after tax − fees after allowed deduction − incremental PPA D&A net of current/deferred tax) / (old shares + issued shares).

Десять вкладов моста складываются точно. Девять денежных/бухгалтерских эффектов делятся на post-deal shares, отдельно добавляется buyer NI / post-deal shares − buyer NI / old shares. Ни целевая NI, ни проценты по существующему долгу не вычитаются дважды.

Adjusted EPS — авторское исключение after-tax integration, advisory fees и PPA D&A. Сверка раскрыта. Это не стандартизированный IFRS показатель и не cash EPS.

EPS break-even аналитический: пусть B — изменение NI при P = 0, а C — after-tax new-debt interest per unit of price + foregone cash yield per unit of price + standalone buyer EPS × stock fraction / buyer share price. Тогда P* = B/C. Fees и их cash drag входят в B. При B < 0 не существует неотрицательной допустимой цены; при B ≥ 0, C = 0 нет конечного потолка. Bargain gain не включается в уравнение.

### 3. PPA, DTL и текущий налог

Рассматривается только дополнительная FV НМА и PPE сверх включённых в book equity величин. Другие активы и обязательства считаются уже равными fair value.

Uplift = intangibles step-up + PPE step-up.
DTL₀ = uplift × (1 − tax basis fraction) × T.
FV net identifiable assets = target book equity + uplift − DTL₀.
Goodwill = max(0, consideration − FV net assets).

Отрицательный остаток отдельно помечается как bargain purchase candidate; прибыль от него не включается автоматически. Fees не капитализируются в goodwill. Для завершения реальной PPA требуется переоценка всего набора приобретённых активов и обязательств.

D&A — линейная, заканчивается с useful life каждого класса. Current tax shield = D&A × tax basis fraction × T; deferred tax release = D&A × (1 − tax basis fraction) × T. Поэтому при одинаковых налоговых и бухгалтерских сроках суммарный эффект налога на accounting EPS одинаков при разной tax basis, но cash flow различается. Начальный DTL не дисконтируется; в DCF поступает только текущий денежный щит. DTL от первоначального goodwill не создаётся.

### 4. Standalone DCF и синергии

FCFF_y = NOPAT_y × (1 − growth / incremental ROIC), годы 1–5. Реинвестирование первого года финансирует рост следующего года. Terminal FCFF = NOPAT₅ × (1 + terminal g) × (1 − terminal g / terminal ROIC).

TV₅ = terminal FCFF / (WACC − terminal g). EV = PV(FCFF₁…₅) + PV(TV₅). Equity value = EV − debt + cash. Требуются WACC > terminal g, growth ≤ ROIC и положительный NOPAT. Номинальные USD, дисконтирование на конец года; WACC постоянный, но отдельно задаётся для цели.

Synergy EBIT = realized cost savings + realized revenue × contribution margin − dissynergies. Cost и revenue умножаются на общий execution. Ramp после задержки: selected realization, затем её среднее со 100%, затем 100%. Диссинергии действуют с года 1 независимо от задержки. Все повторяющиеся эффекты заканчиваются в заданном календарном году после закрытия; терминального потока синергий нет.

Synergy FCFF = synergy EBIT × (1 − T) − reinvestment of positive incremental NOPAT − integration cash cost after tax + incremental capital release. Последние две величины только в году 1. Capital release предполагается устойчивым высвобождением NWC, без будущего восстановления; его нельзя одновременно включать в standalone forecast.

Операционные потоки и finite PPA current tax shields дисконтируются по явно заданной synergy discount rate. Это соглашение модели, а не утверждение, что каждый налоговый щит обладает тем же риском. Риск исполнения задаётся потоками; дополнительное включение того же риска в ставку ведёт к double counting. Новый долг не вычитается из FCFF повторно. Финансовые синергии изменения WACC не оцениваются автоматически.

### 5. Кто получает стоимость

Deal surplus = intrinsic target equity + net synergy PV + PPA current-tax PV − after-tax fees − equity consideration.

Пусть A — intrinsic equity покупателя до сделки, равная его market cap; P_s — stock consideration; α = A/(A+P_s) = old shares / post-deal shares. После передачи денег и привлечения долга стоимость объединённого капитала равна A + target intrinsic equity + synergy PV + PPA tax PV − fees − cash consideration − debt consideration.

Вычитая A из α × combined equity, получаем **NPV прежних акционеров = α × deal surplus**. Это собственный алгебраический вывод при fair-price issuance, не буквальная формула из источника. Продавцы получают price − standalone intrinsic equity + (1−α) × surplus. Сумма выгод обеих групп равна synergy PV + PPA tax PV − fees. Финансирование изменяет доли, но при фиксированных ставках DCF не создаёт операционную стоимость само по себе.

### 6. Риск исполнения

1 000 прогонов, PRNG Mulberry32, seed 20261130. Execution — inverse-CDF triangular(min, mode, max); он общий для cost и revenue, то есть их execution-компоненты полностью связаны. Дополнительная целочисленная задержка — uniform 0…max, независима от execution. Перерасход интеграции линейно убывает от максимума до нуля по мере роста execution от minimum до maximum. Degenerate execution range даёт нулевой дополнительный перерасход.

P10/P50/P90 — линейно интерполированные выборочные квантили. Positive share и EPS/NPV conflict share — частоты данной модели, не оценённые по сделкам вероятности. Изменение параметров инвалидирует результаты; экспорт со stale inputs недоступен. Все sample inputs и outputs экспортируются для воспроизводимости. Определение распределений авторское, эмпирическая калибровка не заявляется.

## Тестирование и пределы

34 теста Node покрывают ручные расчёты, источники/использование средств, EPS bridge, DCF-перпетуитет, отсутствие создания стоимости от роста при ROIC=WACC, сохранение стоимости между акционерами, PPA и сумму DTL releases, невозможные параметры, детерминированность и границы Monte Carlo. Финансовая правильность оценивается в рамках раскрытых соглашений; тесты не доказывают правильность пользовательских прогнозов.

Отдельно проверены интерфейсные сценарии: смена года, EPS trap, 1 000 прогонов, валидация WACC, связанный пересчёт DCF и сброс устаревшей симуляции, таблицы денежных потоков, мобильная ширина. Базовый кейс: EPS года 3 +8,10%, NPV старых владельцев около −1 407 млн USD. Это следствие выбранной цены и допущений, не эмпирическое утверждение о рынке.

Не реализованы рефинансирование, debt issuance costs / effective interest, full three-statement cash sweep, NCI, earn-outs, option dilution, полная юрисдикционная налоговая модель, полный PPA по отдельным активам, impairment CGU и антимонопольное заключение. Профессиональная глубина здесь достигается согласованностью расчётов и доказуемостью допущений, а не притязанием на полноту инвестиционно-банковской системы.
