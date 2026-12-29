import {
  ArrowLeftRight,
  Check,
  CircleGauge,
  Clock,
  Coins,
  Copy,
  FileSpreadsheet,
  FlaskConical,
  Gauge,
  HardDrive,
  LandPlot,
  Plus,
  RefreshCw,
  Ruler,
  ShieldCheck,
  Thermometer,
  Trash2,
  TriangleAlert,
  Weight,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Button } from '../../../../components/ui/Button/Button';
import { format, type Locale } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import { ProjectBar } from '../../../workspace/ProjectBar';
import { useSaveShortcut, useSavedProject } from '../../../workspace/useSavedProject';
import { formatDateTime, formatMoney, formatNumber, MAX_AMOUNT_TEXT, parseAmount } from './lib/number';
import { convertCurrency, currencyCodes, currencyName, POPULAR_CURRENCIES, type Rates } from './lib/rates';
import {
  MAX_ROWS,
  MAX_SHEET_NAME,
  newDraft,
  parseDraft,
  toCsv,
  type ConverterDraft,
  type SheetRow,
} from './lib/sheet';
import {
  belowAbsoluteZero,
  CATEGORY_IDS,
  convertPhysical,
  DEFAULT_PAIR,
  findUnit,
  UNITS,
  type CategoryId,
} from './lib/units';
import { UNIT_CONVERTER_TEXTS, type UnitConverterTexts } from './texts';
import { useRates, type RatesState } from './useRates';
import styles from './UnitConverterApp.module.css';

type Notice = { readonly kind: 'info' | 'error'; readonly text: string } | null;

const ICONS: Readonly<Record<CategoryId, LucideIcon>> = {
  currency: Coins,
  length: Ruler,
  mass: Weight,
  temperature: Thermometer,
  volume: FlaskConical,
  area: LandPlot,
  speed: Gauge,
  time: Clock,
  data: HardDrive,
  pressure: CircleGauge,
  energy: Zap,
};

/** Herramientas de presentación ligadas al idioma: nombres, símbolos y montos con unidad. */
function presenter(locale: Locale, tx: UnitConverterTexts) {
  const symbol = (category: CategoryId, id: string) =>
    category === 'currency' ? id : (findUnit(category, id)?.symbol ?? id);
  const name = (category: CategoryId, id: string) =>
    category === 'currency' ? currencyName(id, locale, tx.currencyNames) : (tx.units[category][id] ?? id);
  const value = (category: CategoryId, amount: number, id: string) =>
    category === 'currency'
      ? formatMoney(amount, id, locale)
      : `${formatNumber(amount, locale)} ${symbol(category, id)}`;
  const option = (category: CategoryId, id: string) =>
    category === 'currency'
      ? `${id} · ${name(category, id)}`
      : `${name(category, id)} (${symbol(category, id)})`;
  return { symbol, name, value, option };
}

function convert(category: CategoryId, amount: number, from: string, to: string, rates: Rates | null) {
  if (category === 'currency') return rates ? convertCurrency(rates, amount, from, to) : null;
  return convertPhysical(category, amount, from, to);
}

/**
 * Conversor de unidades y monedas: once categorías, tasas de cambio con fuente y fecha,
 * tabla de equivalencias y una hoja de conversiones que se guarda en el historial personal.
 */
export function UnitConverterApp() {
  const { locale } = useI18n();
  const tx = UNIT_CONVERTER_TEXTS[locale];
  const show = useMemo(() => presenter(locale, tx), [locale, tx]);
  // Cada visita empieza con una hoja NUEVA: no se guarda hasta pulsar «Guardar».
  const [draft, setDraft] = useState<ConverterDraft>(() => newDraft(tx.defaultName));
  const [notice, setNotice] = useState<Notice>(null);
  const [copied, setCopied] = useState(false);
  const rates = useRates();
  const project = useSavedProject('unitConverter', draft, tx.defaultName);
  useSaveShortcut(() => {
    void project.save(draft.name);
  });
  const ids = {
    amount: useId(),
    amountHelp: useId(),
    from: useId(),
    to: useId(),
    name: useId(),
    eq: useId(),
  };

  const { category, from, to } = draft;
  const amount = parseAmount(draft.amountText, locale);
  const invalid = draft.amountText.trim() !== '' && amount === null;
  const frozen = category === 'temperature' && amount !== null && belowAbsoluteZero(amount, from);
  const result = amount === null || frozen ? null : convert(category, amount, from, to, rates.rates);
  const unitRate = convert(category, 1, from, to, rates.rates);
  const inverseRate = convert(category, 1, to, from, rates.rates);
  const ratesPending = category === 'currency' && !rates.rates;
  const missingRate = category === 'currency' && !!rates.rates && unitRate === null;

  const update = (patch: Partial<ConverterDraft>) => {
    setDraft((current) => ({ ...current, ...patch }));
  };

  const pickCategory = (next: CategoryId) => {
    if (next === category) return;
    const [f, t] = DEFAULT_PAIR[next];
    update({ category: next, from: f, to: t });
    setNotice(null);
    setCopied(false);
  };

  const resultText = result === null ? '' : show.value(category, result, to);
  const amountTextFmt = amount === null ? '' : show.value(category, amount, from);

  const copyResult = async () => {
    if (result === null) return;
    try {
      await navigator.clipboard.writeText(resultText);
      setCopied(true);
      setNotice({ kind: 'info', text: format(tx.copied, { value: resultText }) });
    } catch {
      setNotice({ kind: 'error', text: tx.copyFailed });
    }
  };

  const addRow = () => {
    if (amount === null || result === null) return;
    if (draft.rows.length >= MAX_ROWS) {
      setNotice({ kind: 'error', text: format(tx.sheetFull, { max: MAX_ROWS }) });
      return;
    }
    const row: SheetRow = {
      id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      category,
      amount,
      from,
      to,
      result,
      ratesAt: category === 'currency' ? (rates.rates?.fetchedAt ?? null) : null,
    };
    update({ rows: [...draft.rows, row] });
    setNotice({ kind: 'info', text: format(tx.rowAdded, { text: `${amountTextFmt} = ${resultText}` }) });
  };

  const downloadCsv = () => {
    const lines = draft.rows.map((r) => [
      tx.categories[r.category],
      formatNumber(r.amount, locale),
      show.option(r.category, r.from),
      formatNumber(r.result, locale),
      show.option(r.category, r.to),
      r.ratesAt ? formatDateTime(r.ratesAt, locale) : '',
    ]);
    const url = URL.createObjectURL(
      new Blob([toCsv(tx.sheet.csvHeader, lines)], { type: 'text/csv;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = `${draft.name.replace(/[^\p{L}\p{N} _-]+/gu, '').trim() || 'conversiones'}.csv`;
    link.click();
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  };

  const unitIds =
    category === 'currency'
      ? currencyCodes(rates.rates, locale, tx.currencyNames)
      : { popular: UNITS[category].map((u) => u.id), rest: [] as string[] };
  // Las monedas elegidas siempre existen como opción, aunque las tasas aún no lleguen.
  const withSelected = (list: readonly string[]) =>
    [from, to].filter((c) => !list.includes(c) && !unitIds.rest.includes(c)).concat(list);
  const equivalenceIds = (
    category === 'currency'
      ? POPULAR_CURRENCIES.filter((c) => rates.rates?.perUsd[c] !== undefined)
      : UNITS[category].map((u) => u.id)
  ).filter((id) => id !== from);

  return (
    <div className={styles.app}>
      <ProjectBar
        project={project}
        name={draft.name}
        noun={tx.noun}
        onNew={() => {
          const next = newDraft(tx.defaultName, category);
          project.startNew(next);
          setDraft(next);
          setNotice(null);
        }}
        onOpen={(saved, name) => {
          const opened = parseDraft(saved, name || tx.defaultName);
          if (!opened) {
            setNotice({ kind: 'error', text: tx.openFailed });
            return;
          }
          setDraft(opened);
          setNotice(null);
        }}
      />

      <fieldset className={styles.categories}>
        <legend className={styles.legend}>{tx.categoriesLabel}</legend>
        <div className={styles.categoryGrid}>
          {CATEGORY_IDS.map((id) => {
            const Icon = ICONS[id];
            return (
              <button
                key={id}
                type="button"
                className={styles.category}
                aria-pressed={id === category}
                onClick={() => {
                  pickCategory(id);
                }}
              >
                <Icon aria-hidden="true" />
                <span>{tx.categories[id]}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <section className={styles.calculator} aria-label={tx.categories[category]}>
        <div className={styles.inputs}>
          <div className={styles.field}>
            <label htmlFor={ids.amount}>{tx.amountLabel}</label>
            <input
              id={ids.amount}
              className={styles.amount}
              type="text"
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              maxLength={MAX_AMOUNT_TEXT}
              value={draft.amountText}
              aria-invalid={invalid || frozen || undefined}
              aria-describedby={ids.amountHelp}
              onChange={(event) => {
                update({ amountText: event.target.value });
                setCopied(false);
              }}
            />
            <p id={ids.amountHelp} className={styles.help} data-error={invalid || frozen || undefined}>
              {invalid ? tx.amountInvalid : frozen ? tx.belowZero : tx.amountHint}
            </p>
          </div>
          <div className={styles.pair}>
            <UnitSelect
              id={ids.from}
              label={tx.fromLabel}
              value={from}
              category={category}
              groups={{ popular: withSelected(unitIds.popular), rest: unitIds.rest }}
              tx={tx}
              option={show.option}
              onChange={(v) => {
                update({ from: v });
                setCopied(false);
              }}
            />
            <button
              type="button"
              className={styles.swap}
              aria-label={tx.swap}
              title={tx.swap}
              onClick={() => {
                update({ from: to, to: from });
                setCopied(false);
              }}
            >
              <ArrowLeftRight aria-hidden="true" />
            </button>
            <UnitSelect
              id={ids.to}
              label={tx.toLabel}
              value={to}
              category={category}
              groups={{ popular: withSelected(unitIds.popular), rest: unitIds.rest }}
              tx={tx}
              option={show.option}
              onChange={(v) => {
                update({ to: v });
                setCopied(false);
              }}
            />
          </div>
        </div>

        <div className={styles.result} data-empty={result === null || undefined}>
          <p className={styles.resultLabel}>{tx.resultLabel}</p>
          {amount !== null && result !== null && <p className={styles.equation}>{amountTextFmt} =</p>}
          <output className={styles.resultValue} htmlFor={`${ids.amount} ${ids.from} ${ids.to}`}>
            {result === null ? '—' : resultText}
          </output>
          {unitRate !== null && inverseRate !== null && (
            <ul className={styles.rates}>
              <li>
                {format(tx.rateLine, {
                  from: show.symbol(category, from),
                  value: show.value(category, unitRate, to),
                })}
              </li>
              <li>
                {format(tx.rateLine, {
                  from: show.symbol(category, to),
                  value: show.value(category, inverseRate, from),
                })}
              </li>
            </ul>
          )}
          {ratesPending && <RatesStatusLine rates={rates} tx={tx} />}
          {missingRate && <p className={styles.warn}>{tx.rates.missing}</p>}
          <div className={styles.resultActions}>
            <Button
              size="sm"
              variant="outline"
              iconStart={copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              disabled={result === null}
              aria-label={tx.copyLabel}
              onClick={() => {
                void copyResult();
              }}
            >
              {tx.copy}
            </Button>
            <Button
              size="sm"
              variant="primary"
              iconStart={<Plus aria-hidden="true" />}
              disabled={result === null}
              onClick={addRow}
            >
              {tx.addRow}
            </Button>
          </div>
        </div>
      </section>

      <p className={styles.notice} role="status" data-kind={notice?.kind}>
        {notice?.text}
      </p>

      {category === 'currency' && rates.rates && <RatesFooter rates={rates.rates} tx={tx} locale={locale} />}

      {amount !== null && !frozen && equivalenceIds.length > 0 && !ratesPending && (
        <section className={styles.panel} aria-labelledby={ids.eq}>
          <h2 id={ids.eq} className={styles.panelTitle}>
            {format(tx.equivalences, { amount: amountTextFmt })}
          </h2>
          <p className={styles.panelLead}>{tx.equivalencesHint}</p>
          <ul className={styles.equivalences}>
            {equivalenceIds.map((id) => {
              const value = convert(category, amount, from, id, rates.rates);
              if (value === null) return null;
              return (
                <li key={id}>
                  <button
                    type="button"
                    className={styles.equivalence}
                    aria-pressed={id === to}
                    title={format(tx.useAsTarget, { unit: show.name(category, id) })}
                    onClick={() => {
                      update({ to: id });
                    }}
                  >
                    <span className={styles.eqValue}>{show.value(category, value, id)}</span>
                    <span className={styles.eqName}>{show.name(category, id)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <Sheet
        draft={draft}
        tx={tx}
        locale={locale}
        show={show}
        nameId={ids.name}
        onRename={(name) => {
          update({ name });
        }}
        onRemove={(id) => {
          update({ rows: draft.rows.filter((r) => r.id !== id) });
        }}
        onClear={() => {
          if (window.confirm(tx.sheet.confirmClear)) update({ rows: [] });
        }}
        onCsv={downloadCsv}
      />

      <p className={styles.privacy}>
        <ShieldCheck aria-hidden="true" />
        {tx.privacy}
      </p>
    </div>
  );
}

function UnitSelect({
  id,
  label,
  value,
  category,
  groups,
  tx,
  option,
  onChange,
}: {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly category: CategoryId;
  readonly groups: { readonly popular: readonly string[]; readonly rest: readonly string[] };
  readonly tx: UnitConverterTexts;
  readonly option: (category: CategoryId, id: string) => string;
  readonly onChange: (value: string) => void;
}) {
  const options = (list: readonly string[]) =>
    list.map((unit) => (
      <option key={unit} value={unit}>
        {option(category, unit)}
      </option>
    ));
  return (
    <div className={styles.field}>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        className={styles.select}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      >
        {groups.rest.length > 0 ? (
          <>
            <optgroup label={tx.popularGroup}>{options(groups.popular)}</optgroup>
            <optgroup label={tx.otherGroup}>{options(groups.rest)}</optgroup>
          </>
        ) : (
          options(groups.popular)
        )}
      </select>
    </div>
  );
}

function RatesStatusLine({ rates, tx }: { readonly rates: RatesState; readonly tx: UnitConverterTexts }) {
  if (rates.status === 'error') {
    return (
      <div className={styles.ratesError} role="alert">
        <TriangleAlert aria-hidden="true" />
        <p>{tx.rates.error}</p>
        <Button
          size="sm"
          variant="outline"
          iconStart={<RefreshCw aria-hidden="true" />}
          onClick={rates.retry}
        >
          {tx.rates.retry}
        </Button>
      </div>
    );
  }
  return <p className={styles.help}>{tx.rates.loading}</p>;
}

function RatesFooter({
  rates,
  tx,
  locale,
}: {
  readonly rates: Rates;
  readonly tx: UnitConverterTexts;
  readonly locale: Locale;
}) {
  return (
    <aside className={styles.sources} aria-label={tx.rates.sources}>
      {rates.stale && (
        <p className={styles.warn}>
          <TriangleAlert aria-hidden="true" />
          {tx.rates.stale}
        </p>
      )}
      <p>
        {format(tx.rates.updated, { date: formatDateTime(rates.fetchedAt, locale) })}
        {rates.sources.length > 0 && (
          <>
            {' · '}
            {tx.rates.sources}:{' '}
            {rates.sources.map((s, i) => (
              <span key={s.id}>
                {i > 0 && ', '}
                <a href={s.url} target="_blank" rel="noopener noreferrer">
                  {s.name}
                </a>
              </span>
            ))}
          </>
        )}
      </p>
      <p>{tx.rates.note}</p>
    </aside>
  );
}

function Sheet({
  draft,
  tx,
  locale,
  show,
  nameId,
  onRename,
  onRemove,
  onClear,
  onCsv,
}: {
  readonly draft: ConverterDraft;
  readonly tx: UnitConverterTexts;
  readonly locale: Locale;
  readonly show: ReturnType<typeof presenter>;
  readonly nameId: string;
  readonly onRename: (name: string) => void;
  readonly onRemove: (id: string) => void;
  readonly onClear: () => void;
  readonly onCsv: () => void;
}) {
  const titleId = useId();
  const count = draft.rows.length;
  return (
    <section className={styles.panel} aria-labelledby={titleId}>
      <div className={styles.sheetHead}>
        <div>
          <h2 id={titleId} className={styles.panelTitle}>
            {tx.sheet.title}
          </h2>
          <p className={styles.panelLead}>{tx.sheet.lead}</p>
        </div>
        <div className={styles.field}>
          <label htmlFor={nameId}>{tx.nameLabel}</label>
          <input
            id={nameId}
            className={styles.nameInput}
            type="text"
            maxLength={MAX_SHEET_NAME}
            value={draft.name}
            onChange={(event) => {
              onRename(event.target.value);
            }}
          />
        </div>
      </div>
      {count === 0 ? (
        <p className={styles.empty}>{tx.sheet.empty}</p>
      ) : (
        <>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption>
                {tx.sheet.caption} · {count === 1 ? tx.sheet.countOne : format(tx.sheet.countMany, { count })}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{tx.sheet.colType}</th>
                  <th scope="col">{tx.sheet.colFrom}</th>
                  <th scope="col">{tx.sheet.colTo}</th>
                  <th scope="col">{tx.sheet.colNote}</th>
                  <th scope="col">
                    <span className={styles.srOnly}>{tx.sheet.remove}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {draft.rows.map((row) => {
                  const fromText = show.value(row.category, row.amount, row.from);
                  const toText = show.value(row.category, row.result, row.to);
                  return (
                    <tr key={row.id}>
                      <td>{tx.categories[row.category]}</td>
                      <td className={styles.num}>{fromText}</td>
                      <td className={styles.num}>
                        <strong>{toText}</strong>
                      </td>
                      <td className={styles.note}>
                        {row.ratesAt
                          ? format(tx.sheet.ratesAt, { date: formatDateTime(row.ratesAt, locale) })
                          : `${show.name(row.category, row.from)} → ${show.name(row.category, row.to)}`}
                      </td>
                      <td>
                        <button
                          type="button"
                          className={styles.remove}
                          aria-label={format(tx.sheet.removeLabel, { text: `${fromText} = ${toText}` })}
                          title={tx.sheet.remove}
                          onClick={() => {
                            onRemove(row.id);
                          }}
                        >
                          <Trash2 aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className={styles.sheetActions}>
            <Button
              size="sm"
              variant="outline"
              iconStart={<FileSpreadsheet aria-hidden="true" />}
              onClick={onCsv}
            >
              {tx.sheet.csv}
            </Button>
            <Button size="sm" variant="ghost" iconStart={<Trash2 aria-hidden="true" />} onClick={onClear}>
              {tx.sheet.clear}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
