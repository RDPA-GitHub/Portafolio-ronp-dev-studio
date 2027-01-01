import {
  BookOpen,
  Boxes,
  ChevronLeft,
  ChevronRight,
  Cog,
  FileText,
  GraduationCap,
  Info,
  Keyboard,
  MousePointerClick,
  LayoutPanelLeft,
  LifeBuoy,
  Lightbulb,
  ListTree,
  PenTool,
  Printer,
  Rocket,
  Rotate3d,
  Save,
  Search,
  Sparkles,
  TriangleAlert,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Fragment, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { format, type Locale } from '../../../../../i18n/config';
import { matchesSearch } from '../../../data/appSearch';
import { FEATURE_ICONS } from '../components/Ribbon';
import { HOLE_TABLE } from '../lib/model';
import { CAD_TEXTS } from '../texts';
import { MANUAL_EN } from './content.en';
import { MANUAL_ES } from './content.es';
import type { Block, Chapter, ChapterIcon, ManualContent, ManualImage } from './types';
import styles from './Manual.module.css';

/*
 * Manual de uso del modelador, dentro de la aplicación: índice de capítulos, búsqueda, pasos,
 * capturas reales con números sobre la interfaz y tablas. Se carga solo al abrirlo.
 */

const CONTENT: Readonly<Record<Locale, ManualContent>> = { es: MANUAL_ES, en: MANUAL_EN };

const IMAGES = import.meta.glob<string>('./img/*/*.webp', { eager: true, query: '?url', import: 'default' });

/** Tamaño real de cada captura: reserva el espacio y evita saltos al cargar. */
const IMAGE_SIZE: Readonly<Record<ManualImage, readonly [number, number]>> = {
  plantillas: [820, 573],
  interfaz: [1200, 689],
  operacion: [1200, 689],
  croquis: [1200, 689],
  'plano-croquis': [1200, 689],
  extrusion: [1200, 689],
  menu: [1200, 689],
  modificar: [1200, 658],
  engranaje: [1200, 689],
  seccion: [1200, 689],
  ensamblaje: [1200, 689],
  plano: [1200, 689],
  render: [1200, 689],
  impresion: [312, 609],
  exportar: [520, 420],
};

const CHAPTER_ICONS: Readonly<Record<ChapterIcon, LucideIcon>> = {
  start: Rocket,
  layout: LayoutPanelLeft,
  view: Rotate3d,
  tutorial: GraduationCap,
  features: ListTree,
  sketch: PenTool,
  menu: MousePointerClick,
  mechanical: Cog,
  assembly: Boxes,
  drawing: FileText,
  render: Sparkles,
  print: Printer,
  save: Save,
  keys: Keyboard,
  help: LifeBuoy,
};

const STORAGE_KEY = 'ronp-cad3d-manual-chapter';

const readStored = (): string | null => {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
};

const store = (id: string) => {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    /* sin almacenamiento: el manual abre en el primer capítulo */
  }
};

const imageUrl = (locale: Locale, img: ManualImage): string | undefined =>
  IMAGES[`./img/${locale}/${img}.webp`] ?? IMAGES[`./img/es/${img}.webp`];

/** Texto plano de un capítulo, para la búsqueda. */
function chapterText(c: Chapter): string {
  const parts: string[] = [c.title, c.lead];
  for (const b of c.blocks) {
    if (b.type === 'p' || b.type === 'h' || b.type === 'tip' || b.type === 'note' || b.type === 'warn') {
      parts.push(b.text, 'title' in b && b.title ? b.title : '');
    } else if (b.type === 'steps' || b.type === 'list') parts.push(...b.items);
    else if (b.type === 'keys') parts.push(...b.rows.flat());
    else if (b.type === 'table') parts.push(...b.head, ...b.rows.flat());
    else if (b.type === 'cards') parts.push(...b.items.map((i) => i.text));
    else if (b.type === 'figure')
      parts.push(b.alt, b.caption ?? '', ...(b.legend ?? []).flatMap((l) => [l.title, l.text]));
  }
  return parts.join(' ').replace(/\*\*|\[\[|\]\]/g, '');
}

/** Marcado en línea: **negrita** y [[Tecla]]. Nunca interpreta HTML. */
function Rich({ text }: { readonly text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[\[[^\]]+\]\])/g);
  return (
    <>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
        if (part.startsWith('[[') && part.endsWith(']]')) return <kbd key={i}>{part.slice(2, -2)}</kbd>;
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}

interface Props {
  readonly locale: Locale;
  readonly open: boolean;
  /** Capítulo con que abrir (si no, el último leído). */
  readonly chapter: string | null;
  readonly onClose: () => void;
}

export default function ManualDialog({ locale, open, chapter, onClose }: Props) {
  const content = CONTENT[locale];
  const ui = content.ui;
  const chapters = content.chapters;
  const ref = useRef<HTMLDialogElement>(null);
  const articleRef = useRef<HTMLElement>(null);
  const tocRef = useRef<HTMLElement>(null);
  const titleId = useId();
  const headingId = useId();
  const [query, setQuery] = useState('');
  const [current, setCurrent] = useState<string>(() => {
    const wanted = chapter ?? readStored();
    return chapters.find((c) => c.id === wanted)?.id ?? chapters[0]?.id ?? '';
  });
  const [wasOpen, setWasOpen] = useState(open);

  // Cada apertura con capítulo pedido (p. ej. «Bienvenida» desde las plantillas) salta a él;
  // sin capítulo, retoma el último leído.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open && chapter && chapters.some((c) => c.id === chapter)) setCurrent(chapter);
  }

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // Foco en el texto (no en la búsqueda): en móvil no abre el teclado y las flechas desplazan.
      articleRef.current?.focus({ preventScroll: true });
    }
    if (!open && d.open) d.close();
  }, [open]);

  useEffect(() => {
    store(current);
    if (articleRef.current) articleRef.current.scrollTop = 0;
    // En móvil el índice es una fila de chips: mantener visible el capítulo activo.
    tocRef.current
      ?.querySelector('[aria-current="page"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [current]);

  const index = Math.max(
    0,
    chapters.findIndex((c) => c.id === current),
  );
  const active = chapters[index];
  const visible = useMemo(
    () => (query.trim() ? chapters.filter((c) => matchesSearch(chapterText(c), query)) : chapters),
    [chapters, query],
  );
  const prev = chapters[index - 1];
  const next = chapters[index + 1];

  return (
    <dialog
      ref={ref}
      className={styles.manual}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={onClose}
      data-cad-manual
    >
      <header className={styles.head}>
        <span className={styles.mark} aria-hidden="true">
          <BookOpen />
        </span>
        <div className={styles.headText}>
          <h2 id={titleId}>{ui.title}</h2>
          <p>{ui.subtitle}</p>
        </div>
        <label className={styles.search}>
          <Search aria-hidden="true" />
          <span className={styles.srOnly}>{ui.search}</span>
          <input
            type="search"
            placeholder={ui.search}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
            }}
          />
        </label>
        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label={ui.close}
          title={ui.close}
        >
          <X aria-hidden="true" />
        </button>
      </header>

      <div className={styles.body}>
        <nav ref={tocRef} className={styles.toc} aria-label={ui.contents}>
          <p className={styles.tocTitle}>{ui.contents}</p>
          {visible.length ? (
            <ol>
              {visible.map((c) => {
                const Icon = CHAPTER_ICONS[c.icon];
                const n = chapters.indexOf(c) + 1;
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      aria-current={c.id === current ? 'page' : undefined}
                      onClick={() => {
                        setCurrent(c.id);
                      }}
                    >
                      <span className={styles.tocNum}>{n}</span>
                      <Icon aria-hidden="true" />
                      <span className={styles.tocLabel}>{c.title}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          ) : (
            <p className={styles.noResults} role="status">
              {format(ui.noResults, { q: query.trim() })}
            </p>
          )}
        </nav>

        {active && (
          <article ref={articleRef} className={styles.article} aria-labelledby={headingId} tabIndex={-1}>
            <p className={styles.eyebrow}>{format(ui.chapterOf, { n: index + 1, total: chapters.length })}</p>
            <h3 id={headingId} className={styles.chapterTitle}>
              {active.title}
            </h3>
            <p className={styles.lead}>{active.lead}</p>
            {active.blocks.map((b, i) => (
              <BlockView key={`${active.id}-${i}`} block={b} locale={locale} ui={ui} />
            ))}
            <footer className={styles.pager}>
              {prev ? (
                <button
                  type="button"
                  className={styles.pagerButton}
                  onClick={() => {
                    setCurrent(prev.id);
                  }}
                >
                  <ChevronLeft aria-hidden="true" />
                  <span>
                    <small>{ui.previous}</small>
                    {prev.title}
                  </span>
                </button>
              ) : (
                <span />
              )}
              {next && (
                <button
                  type="button"
                  className={styles.pagerButton}
                  data-next
                  onClick={() => {
                    setCurrent(next.id);
                  }}
                >
                  <span>
                    <small>{ui.next}</small>
                    {next.title}
                  </span>
                  <ChevronRight aria-hidden="true" />
                </button>
              )}
            </footer>
          </article>
        )}
      </div>
    </dialog>
  );
}

function BlockView({
  block,
  locale,
  ui,
}: {
  readonly block: Block;
  readonly locale: Locale;
  readonly ui: ManualContent['ui'];
}) {
  switch (block.type) {
    case 'p':
      return (
        <p className={styles.p}>
          <Rich text={block.text} />
        </p>
      );
    case 'h':
      return <h4 className={styles.h}>{block.text}</h4>;
    case 'steps':
      return (
        <ol className={styles.steps}>
          {block.items.map((item, i) => (
            <li key={i}>
              <Rich text={item} />
            </li>
          ))}
        </ol>
      );
    case 'list':
      return (
        <ul className={styles.list}>
          {block.items.map((item, i) => (
            <li key={i}>
              <Rich text={item} />
            </li>
          ))}
        </ul>
      );
    case 'tip':
    case 'note':
    case 'warn': {
      const Icon = block.type === 'tip' ? Lightbulb : block.type === 'note' ? Info : TriangleAlert;
      return (
        <aside className={styles.callout} data-tone={block.type}>
          <Icon aria-hidden="true" />
          <div>
            <strong>{block.title ?? ui[block.type]}</strong>
            <p>
              <Rich text={block.text} />
            </p>
          </div>
        </aside>
      );
    }
    case 'keys':
      return (
        <dl className={styles.keys}>
          {block.rows.map(([k, v], i) => (
            <div key={i}>
              <dt>
                <Rich text={k} />
              </dt>
              <dd>
                <Rich text={v} />
              </dd>
            </div>
          ))}
        </dl>
      );
    case 'table':
      return <Table head={block.head} rows={block.rows} />;
    case 'cards':
      return (
        <ul className={styles.cards}>
          {block.items.map((item) => {
            const Icon = FEATURE_ICONS[item.kind];
            return (
              <li key={item.kind}>
                <span className={styles.cardIcon} aria-hidden="true">
                  <Icon />
                </span>
                <div>
                  <strong>{CAD_TEXTS[locale].kinds[item.kind]}</strong>
                  <p>{item.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      );
    case 'holeTable': {
      const nf = new Intl.NumberFormat(CAD_TEXTS[locale].numberLocale, { maximumFractionDigits: 1 });
      const mm = (v: number) => `${nf.format(v)} mm`;
      return (
        <Table
          head={ui.holeHead}
          rows={Object.entries(HOLE_TABLE).map(([size, h]) => [
            size,
            `Ø ${mm(h.d)}`,
            `Ø ${mm(h.cb)}`,
            mm(h.cbDepth),
            `Ø ${mm(h.cs)}`,
          ])}
        />
      );
    }
    case 'figure':
      return <Figure block={block} locale={locale} ui={ui} />;
  }
}

function Table({
  head,
  rows,
}: {
  readonly head: readonly string[];
  readonly rows: readonly (readonly string[])[];
}) {
  return (
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) =>
                j === 0 ? (
                  <th key={j} scope="row">
                    <Rich text={cell} />
                  </th>
                ) : (
                  <td key={j}>
                    <Rich text={cell} />
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Figure({
  block,
  locale,
  ui,
}: {
  readonly block: Extract<Block, { type: 'figure' }>;
  readonly locale: Locale;
  readonly ui: ManualContent['ui'];
}) {
  const [hot, setHot] = useState<number | null>(null);
  const src = imageUrl(locale, block.img);
  const [w, h] = IMAGE_SIZE[block.img];
  let legend: ReactNode = null;
  if (block.legend?.length) {
    legend = (
      <ol className={styles.legend}>
        {block.legend.map((l) => (
          <li
            key={l.n}
            data-hot={hot === l.n || undefined}
            onMouseEnter={() => {
              setHot(l.n);
            }}
            onMouseLeave={() => {
              setHot(null);
            }}
          >
            <span className={styles.badge} aria-hidden="true">
              {l.n}
            </span>
            <div>
              <strong>{l.title}</strong>
              <p>
                <Rich text={l.text} />
              </p>
            </div>
          </li>
        ))}
      </ol>
    );
  }
  return (
    <figure className={styles.figure} style={block.narrow ? { maxWidth: block.narrow } : undefined}>
      <div className={styles.shot}>
        {src && (
          <a href={src} target="_blank" rel="noopener noreferrer" title={ui.enlarge}>
            <img src={src} alt={block.alt} width={w} height={h} loading="lazy" decoding="async" />
          </a>
        )}
        {block.callouts?.map((c) => (
          <span
            key={c.n}
            className={styles.badge}
            data-pin
            data-hot={hot === c.n || undefined}
            style={{ left: `${c.x}%`, top: `${c.y}%` }}
            aria-hidden="true"
            onMouseEnter={() => {
              setHot(c.n);
            }}
            onMouseLeave={() => {
              setHot(null);
            }}
          >
            {c.n}
          </span>
        ))}
      </div>
      {block.caption && <figcaption>{block.caption}</figcaption>}
      {legend}
    </figure>
  );
}
