import { useId, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { cx } from '../../utils/cx';
import { niceScale } from './visitCharts';
import styles from './VisitsCounter.module.css';

export interface ChartRow {
  readonly id: string;
  readonly label: string;
  /** Etiqueta corta del eje (solo columnas). */
  readonly short?: string;
  readonly views: number;
  readonly visitors: number;
}

interface ChartTexts {
  readonly label: string;
  readonly hint: string;
  readonly views: string;
  readonly visitors: string;
}

interface ChartProps {
  readonly rows: readonly ChartRow[];
  readonly texts: ChartTexts;
  readonly fmt: (n: number) => string;
}

const pct = (value: number, top: number) => `${top > 0 ? (value / top) * 100 : 0}%`;

/** Navegación con flechas, Inicio y Fin sobre las marcas de un gráfico (un solo punto de tabulación). */
function useActiveMark(count: number, initial: 'first' | 'last') {
  const [active, setActive] = useState<number | null>(null);
  const onKeyDown = (event: KeyboardEvent) => {
    if (count === 0) return;
    const current = active ?? (initial === 'first' ? 0 : count - 1);
    const moves: Record<string, number> = {
      ArrowRight: current + 1,
      ArrowDown: current + 1,
      ArrowLeft: current - 1,
      ArrowUp: current - 1,
      Home: 0,
      End: count - 1,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActive(Math.min(count - 1, Math.max(0, next)));
  };
  return {
    active,
    setActive,
    handlers: {
      onKeyDown,
      onFocus: () => {
        setActive((value) => value ?? (initial === 'first' ? 0 : count - 1));
      },
      onBlur: () => {
        setActive(null);
      },
      onPointerLeave: () => {
        setActive(null);
      },
    },
  };
}

function Tip({ row, texts, fmt }: { row: ChartRow; texts: ChartTexts; fmt: (n: number) => string }) {
  return (
    <span className={styles.tip} aria-hidden="true">
      <span className={styles.tipTitle}>{row.label}</span>
      <span className={styles.tipRow}>
        <strong>{fmt(row.views)}</strong> {texts.views}
      </span>
      <span className={styles.tipRow}>
        <strong>{fmt(row.visitors)}</strong> {texts.visitors}
      </span>
    </span>
  );
}

const describe = (row: ChartRow, texts: ChartTexts, fmt: (n: number) => string) =>
  `${row.label}: ${fmt(row.views)} ${texts.views}, ${fmt(row.visitors)} ${texts.visitors}`;

/** Barras horizontales por sección: el valor de cada barra es su único número. */
export function SectionBars({ rows, texts, fmt }: ChartProps) {
  const hintId = useId();
  const { active, setActive, handlers } = useActiveMark(rows.length, 'first');
  const max = Math.max(0, ...rows.map((r) => r.views));
  const current = active === null ? undefined : rows[active];

  return (
    <div
      className={styles.chart}
      role="group"
      tabIndex={0}
      aria-label={texts.label}
      aria-describedby={hintId}
      {...handlers}
    >
      <span id={hintId} className={styles.srOnly}>
        {texts.hint}
      </span>
      <ul className={styles.bars}>
        {rows.map((row, i) => (
          <li
            key={row.id}
            className={cx(styles.barRow, active === i && styles.isActive)}
            onPointerEnter={() => {
              setActive(i);
            }}
          >
            <span className={styles.barName}>{row.label}</span>
            <span className={styles.barTrack}>
              {row.views > 0 && (
                <span className={styles.bar} style={{ '--w': pct(row.views, max) } as CSSProperties} />
              )}
              <span className={styles.barValue}>{fmt(row.views)}</span>
            </span>
            {active === i && <Tip row={row} texts={texts} fmt={fmt} />}
          </li>
        ))}
      </ul>
      <p className={styles.srOnly} aria-live="polite">
        {current ? describe(current, texts, fmt) : ''}
      </p>
    </div>
  );
}

/** Columnas por día con eje limpio; se rotula solo el máximo, el resto va en la ayuda y la tabla. */
export function DayColumns({ rows, texts, fmt }: ChartProps) {
  const hintId = useId();
  const { active, setActive, handlers } = useActiveMark(rows.length, 'last');
  const max = Math.max(0, ...rows.map((r) => r.views));
  const { top, ticks } = niceScale(max);
  const peak = max > 0 ? rows.findIndex((r) => r.views === max) : -1;
  const current = active === null ? undefined : rows[active];

  return (
    <div
      className={cx(styles.chart, styles.columnsChart)}
      role="group"
      tabIndex={0}
      aria-label={texts.label}
      aria-describedby={hintId}
      {...handlers}
    >
      <span id={hintId} className={styles.srOnly}>
        {texts.hint}
      </span>
      <div className={styles.plot}>
        <div className={styles.grid} aria-hidden="true">
          {ticks.map((tick) => (
            <span key={tick} className={styles.gridLine} style={{ '--y': pct(tick, top) } as CSSProperties}>
              <span className={styles.tick}>{fmt(tick)}</span>
            </span>
          ))}
        </div>
        <ol className={styles.columns}>
          {rows.map((row, i) => (
            <li
              key={row.id}
              className={cx(
                styles.column,
                active === i && styles.isActive,
                i < 2 && styles.edgeStart,
                i > rows.length - 3 && styles.edgeEnd,
              )}
              style={{ '--h': pct(row.views, top) } as CSSProperties}
              onPointerEnter={() => {
                setActive(i);
              }}
            >
              {row.views > 0 && <span className={styles.columnBar} />}
              {i === peak && (
                <span className={styles.peak} aria-hidden="true">
                  {fmt(row.views)}
                </span>
              )}
              <span className={styles.columnLabel} aria-hidden="true">
                {(rows.length - 1 - i) % 2 === 0 ? row.short : ''}
              </span>
              {active === i && <Tip row={row} texts={texts} fmt={fmt} />}
            </li>
          ))}
        </ol>
      </div>
      <p className={styles.srOnly} aria-live="polite">
        {current ? describe(current, texts, fmt) : ''}
      </p>
    </div>
  );
}
