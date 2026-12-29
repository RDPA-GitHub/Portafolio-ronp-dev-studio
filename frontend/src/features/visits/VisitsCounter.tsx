import { BarChart3, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { format } from '../../i18n/config';
import { useI18n } from '../../i18n/i18n-context';
import { cx } from '../../utils/cx';
import { DayColumns, SectionBars, type ChartRow } from './VisitCharts';
import { isoToLocalDate } from './visitCharts';
import { fetchVisitSummary, type VisitSummary } from './visitsApi';
import { visitStore, visitsEnabled } from './visitTracking';
import styles from './VisitsCounter.module.css';

interface Loaded {
  readonly summary: VisitSummary;
  /** Visitas registradas en esta pestaña cuando se pidió el resumen (para sumar las siguientes). */
  readonly baseline: number;
}

/** Resumen de la API, después de que terminó el último registro de esta pestaña. */
async function loadSummary(signal?: AbortSignal): Promise<Loaded> {
  await visitStore.settled();
  const baseline = visitStore.getRecorded();
  return { summary: await fetchVisitSummary(signal), baseline };
}

/**
 * Contador público de visitas del pie de página. Al pulsarlo abre un <dialog> modal con el
 * detalle por sección y por día. Si la API no responde, el contador no se muestra.
 */
export function VisitsCounter() {
  const { locale, t } = useI18n();
  const tx = t.visits;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const recorded = useSyncExternalStore(visitStore.subscribe, visitStore.getRecorded, () => 0);

  useEffect(() => {
    if (!visitsEnabled()) return;
    const controller = new AbortController();
    loadSummary(controller.signal).then(setLoaded, () => undefined); // Sin API: el contador queda oculto.
    return () => {
      controller.abort();
    };
  }, []);

  const openDialog = () => {
    dialogRef.current?.showModal();
    setOpen(true);
    setRefreshing(true);
    setRefreshFailed(false);
    loadSummary()
      .then(setLoaded)
      .catch(() => {
        setRefreshFailed(true);
      })
      .finally(() => {
        setRefreshing(false);
      });
  };

  const close = () => {
    dialogRef.current?.close();
  };

  if (!loaded) return null;

  const nf = new Intl.NumberFormat(locale === 'es' ? 'es-CL' : 'en-US');
  const fmt = (n: number) => nf.format(n);
  const { summary } = loaded;
  const total = summary.views + Math.max(0, recorded - loaded.baseline);
  const dateLocale = locale === 'es' ? 'es-CL' : 'en-US';
  const longDate = new Intl.DateTimeFormat(dateLocale, { day: 'numeric', month: 'long', year: 'numeric' });
  const shortDate = new Intl.DateTimeFormat(dateLocale, { weekday: 'short', day: 'numeric', month: 'short' });

  const sectionName = (key: string): string | null => {
    if (key === 'other') return tx.other;
    return key in t.nav ? t.nav[key as keyof typeof t.nav] : null;
  };
  const sectionRows: ChartRow[] = summary.sections.flatMap((s) => {
    const label = sectionName(s.key);
    return label ? [{ id: s.key, label, views: s.views, visitors: s.visitors }] : [];
  });
  const dayRows: ChartRow[] = summary.days.map((d, i) => {
    const date = isoToLocalDate(d.date);
    const last = i === summary.days.length - 1;
    return {
      id: d.date,
      label: last ? `${tx.today} · ${shortDate.format(date)}` : shortDate.format(date),
      short: last ? tx.today : String(date.getDate()),
      views: d.views,
      visitors: d.visitors,
    };
  });
  const chartTexts = { views: tx.viewsUnit, visitors: tx.visitorsUnit, hint: tx.chartHint };
  const label = total === 1 ? tx.counterOne : format(tx.counter, { count: fmt(total) });

  return (
    <>
      <button
        type="button"
        className={styles.counter}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={format(tx.counterLabel, { count: fmt(total) })}
        onClick={openDialog}
      >
        <span className={styles.live} aria-hidden="true" />
        <span>{label}</span>
        <BarChart3 aria-hidden="true" />
      </button>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby={titleId}
        onClose={() => {
          setOpen(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) close(); // Clic en el fondo.
        }}
      >
        <div className={cx(styles.panel, refreshing && styles.isRefreshing)}>
          <div className={styles.head}>
            <div>
              <h2 id={titleId} className={styles.title}>
                {tx.title}
              </h2>
              <p className={styles.since}>
                {format(tx.since, { date: longDate.format(isoToLocalDate(summary.since)) })}
              </p>
            </div>
            <button type="button" className={styles.close} aria-label={tx.close} onClick={close}>
              <X aria-hidden="true" />
            </button>
          </div>

          {refreshFailed && <p className={styles.notice}>{tx.refreshError}</p>}

          {open && (
            <>
              <dl className={styles.kpis}>
                <div className={styles.kpi}>
                  <dt>{tx.totalViews}</dt>
                  <dd>{fmt(summary.views)}</dd>
                </div>
                <div className={styles.kpi}>
                  <dt>{tx.totalVisitors}</dt>
                  <dd>{fmt(summary.visitors)}</dd>
                </div>
                <div className={styles.kpi}>
                  <dt>{tx.todayViews}</dt>
                  <dd>{fmt(summary.today.views)}</dd>
                </div>
                <div className={styles.kpi}>
                  <dt>{tx.todayVisitors}</dt>
                  <dd>{fmt(summary.today.visitors)}</dd>
                </div>
              </dl>

              {summary.views === 0 ? (
                <p className={styles.empty}>{tx.empty}</p>
              ) : (
                <>
                  <section className={styles.block} aria-labelledby={`${titleId}-s`}>
                    <h3 id={`${titleId}-s`} className={styles.blockTitle}>
                      {tx.bySection}
                    </h3>
                    <SectionBars
                      rows={sectionRows}
                      fmt={fmt}
                      texts={{ ...chartTexts, label: tx.bySectionChart }}
                    />
                  </section>

                  <section className={styles.block} aria-labelledby={`${titleId}-d`}>
                    <h3 id={`${titleId}-d`} className={styles.blockTitle}>
                      {format(tx.lastDays, { days: summary.days.length })}
                    </h3>
                    <DayColumns
                      rows={dayRows}
                      fmt={fmt}
                      texts={{
                        ...chartTexts,
                        label: format(tx.lastDaysChart, { days: summary.days.length }),
                      }}
                    />
                  </section>

                  <details className={styles.tables}>
                    <summary>{tx.tableView}</summary>
                    <table className={styles.table}>
                      <caption>{tx.bySection}</caption>
                      <thead>
                        <tr>
                          <th scope="col">{tx.section}</th>
                          <th scope="col">{tx.views}</th>
                          <th scope="col">{tx.visitors}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sectionRows.map((row) => (
                          <tr key={row.id}>
                            <th scope="row">{row.label}</th>
                            <td>{fmt(row.views)}</td>
                            <td>{fmt(row.visitors)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <table className={styles.table}>
                      <caption>{format(tx.lastDays, { days: summary.days.length })}</caption>
                      <thead>
                        <tr>
                          <th scope="col">{tx.day}</th>
                          <th scope="col">{tx.views}</th>
                          <th scope="col">{tx.visitors}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dayRows.map((row) => (
                          <tr key={row.id}>
                            <th scope="row">{row.label}</th>
                            <td>{fmt(row.views)}</td>
                            <td>{fmt(row.visitors)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                </>
              )}
              <p className={styles.privacy}>{tx.privacy}</p>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}
