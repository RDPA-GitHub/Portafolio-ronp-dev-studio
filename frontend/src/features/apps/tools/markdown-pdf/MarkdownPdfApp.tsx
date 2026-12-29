import { Download, Eraser, FileDown, FolderOpen, ShieldCheck, Sparkles } from 'lucide-react';
import {
  useDeferredValue,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import { createPortal, flushSync } from 'react-dom';
import { Button } from '../../../../components/ui/Button/Button';
import { format } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import { ProjectBar } from '../../../workspace/ProjectBar';
import { useSaveShortcut, useSavedProject } from '../../../workspace/useSavedProject';
import { DEFAULT_OPTIONS, MAX_FILE_KB, MAX_SOURCE_LENGTH, parseDraft, type PdfOptions } from './lib/draft';
import { countText, documentTitle, fileName, renderMarkdown } from './lib/markdown';
import { MARKDOWN_PDF_TEXTS, type MarkdownPdfTexts } from './texts';
import styles from './MarkdownPdfApp.module.css';

type View = 'edit' | 'preview';
type Notice = { readonly kind: 'info' | 'error'; readonly text: string } | null;

const ACCEPT = '.md,.markdown,.txt,text/markdown,text/plain';
const VALID_NAME = /\.(md|markdown|txt)$/i;

/**
 * Markdown a PDF: editor + vista previa en vivo + exportación con el diálogo de impresión del
 * navegador (texto real y seleccionable en el PDF, sin servidor ni librerías de PDF).
 * El documento a imprimir se monta en <body> y una hoja de impresión oculta el resto del sitio.
 */
export function MarkdownPdfApp() {
  const { locale } = useI18n();
  const tx = MARKDOWN_PDF_TEXTS[locale];
  // Cada visita empieza con un documento NUEVO (el ejemplo): no se guarda hasta pulsar «Guardar».
  const [source, setSource] = useState(tx.sample);
  const [options, setOptions] = useState<PdfOptions>(DEFAULT_OPTIONS);
  const [view, setView] = useState<View>('edit');
  const [notice, setNotice] = useState<Notice>(null);
  const [dragging, setDragging] = useState(false);
  const [printing, setPrinting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);
  const ids = { editor: useId(), hint: useId() };

  const deferred = useDeferredValue(source);
  const html = useMemo(() => renderMarkdown(deferred), [deferred]);
  const stats = countText(source);
  const title = documentTitle(source, tx.defaultTitle);
  const content = useMemo(() => ({ source, options }), [source, options]);
  const project = useSavedProject('markdownPdf', content, tx.defaultTitle);
  useSaveShortcut(() => {
    void project.save(title);
  });

  // El documento de impresión existe solo mientras se imprime (botón o Ctrl/Cmd+P): así no se
  // duplica el contenido para los lectores de pantalla. beforeprint se atiende de forma síncrona.
  const titleRef = useRef(title);
  useEffect(() => {
    titleRef.current = title;
  }, [title]);
  useEffect(() => {
    let previous: string | null = null;
    const before = () => {
      previous ??= document.title;
      document.title = titleRef.current;
      flushSync(() => {
        setPrinting(true);
      });
    };
    const after = () => {
      if (previous !== null) document.title = previous;
      previous = null;
      setPrinting(false);
    };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);

  const replaceText = (next: string) => {
    if (source.trim() && source !== next && !window.confirm(tx.confirmReplace)) return false;
    setSource(next);
    return true;
  };

  const loadFile = async (file: File | undefined) => {
    if (!file) return;
    if (!VALID_NAME.test(file.name)) {
      setNotice({ kind: 'error', text: tx.fileInvalid });
      return;
    }
    if (file.size > MAX_SOURCE_LENGTH) {
      setNotice({ kind: 'error', text: format(tx.fileTooLarge, { max: MAX_FILE_KB }) });
      return;
    }
    try {
      const text = await file.text();
      if (replaceText(text)) setNotice({ kind: 'info', text: format(tx.loaded, { name: file.name }) });
    } catch {
      setNotice({ kind: 'error', text: tx.fileError });
    }
  };

  const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    void loadFile(event.target.files?.[0]);
    event.target.value = '';
  };

  const onDrop = (event: DragEvent<HTMLTextAreaElement>) => {
    if (!event.dataTransfer.files.length) return;
    event.preventDefault();
    setDragging(false);
    void loadFile(event.dataTransfer.files[0]);
  };

  const saveMarkdown = () => {
    const url = URL.createObjectURL(new Blob([source], { type: 'text/markdown;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName(title, 'md');
    link.click();
    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);
  };

  /** El título de la página da el nombre del PDF en el diálogo (beforeprint lo fija y lo restaura). */
  const exportPdf = () => {
    window.print();
  };

  const setOption = <K extends keyof PdfOptions>(key: K, value: PdfOptions[K]) => {
    setOptions((current) => ({ ...current, [key]: value }));
  };

  const page = `${options.size}-${options.margins}`;

  return (
    <div className={styles.app}>
      <ProjectBar
        project={project}
        name={title}
        noun={tx.noun}
        onNew={() => {
          const next = { source: '', options: DEFAULT_OPTIONS };
          project.startNew(next);
          setSource(next.source);
          setOptions(next.options);
          setNotice(null);
          editor.current?.focus();
        }}
        onOpen={(saved) => {
          const draft = parseDraft(saved);
          if (!draft) {
            setNotice({ kind: 'error', text: tx.openFailed });
            return;
          }
          setSource(draft.source);
          setOptions(draft.options);
          setNotice(null);
        }}
      />
      <div className={styles.toolbar} role="toolbar" aria-label={tx.toolbarLabel}>
        <div className={styles.actions}>
          <Button
            size="sm"
            variant="outline"
            iconStart={<FolderOpen aria-hidden="true" />}
            onClick={() => fileInput.current?.click()}
          >
            {tx.open}
          </Button>
          <input ref={fileInput} type="file" accept={ACCEPT} hidden onChange={onFileChange} />
          <Button
            size="sm"
            variant="outline"
            iconStart={<Download aria-hidden="true" />}
            onClick={saveMarkdown}
            disabled={!source.trim()}
          >
            {tx.save}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            iconStart={<Sparkles aria-hidden="true" />}
            onClick={() => {
              if (replaceText(tx.sample)) setNotice(null);
            }}
          >
            {tx.example}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            iconStart={<Eraser aria-hidden="true" />}
            disabled={!source}
            onClick={() => {
              if (replaceText('')) {
                setNotice(null);
                editor.current?.focus();
              }
            }}
          >
            {tx.clear}
          </Button>
        </div>
        <fieldset className={styles.format}>
          <legend className={styles.formatLegend}>{tx.formatLabel}</legend>
          <OptionSelect
            label={tx.pageSize}
            value={options.size}
            choices={tx.sizes}
            onChange={(v) => {
              setOption('size', v);
            }}
          />
          <OptionSelect
            label={tx.margins}
            value={options.margins}
            choices={tx.marginOptions}
            onChange={(v) => {
              setOption('margins', v);
            }}
          />
          <OptionSelect
            label={tx.font}
            value={options.font}
            choices={tx.fonts}
            onChange={(v) => {
              setOption('font', v);
            }}
          />
        </fieldset>
        <div className={styles.export}>
          <Button
            variant="primary"
            iconStart={<FileDown aria-hidden="true" />}
            onClick={exportPdf}
            disabled={!source.trim()}
            aria-describedby={ids.hint}
          >
            {tx.exportPdf}
          </Button>
          <p id={ids.hint} className={styles.hint}>
            {tx.exportHint}
          </p>
        </div>
      </div>

      <p className={styles.notice} role="status" data-kind={notice?.kind}>
        {notice?.text}
      </p>

      <div className={styles.viewSwitch} role="group" aria-label={tx.viewLabel}>
        {(['edit', 'preview'] as const).map((id) => (
          <button
            key={id}
            type="button"
            className={styles.viewOption}
            aria-pressed={view === id}
            onClick={() => {
              setView(id);
            }}
          >
            {tx.views[id]}
          </button>
        ))}
      </div>

      <div className={styles.workspace} data-view={view}>
        <div className={styles.editorPane}>
          <label htmlFor={ids.editor} className={styles.paneLabel}>
            {tx.editorLabel}
          </label>
          <textarea
            ref={editor}
            id={ids.editor}
            className={styles.editor}
            data-dragging={dragging || undefined}
            value={source}
            placeholder={tx.editorPlaceholder}
            spellCheck
            maxLength={MAX_SOURCE_LENGTH}
            onChange={(event) => {
              setSource(event.target.value);
            }}
            onDragOver={(event) => {
              if (event.dataTransfer.types.includes('Files')) {
                event.preventDefault();
                setDragging(true);
              }
            }}
            onDragLeave={() => {
              setDragging(false);
            }}
            onDrop={onDrop}
          />
          <p className={styles.stats}>{format(tx.stats, stats)}</p>
        </div>
        <section className={styles.previewPane} aria-label={tx.previewLabel}>
          <div className={styles.sheet} data-font={options.font} data-margins={options.margins}>
            {html ? <Document html={html} /> : <p className={styles.empty}>{tx.emptyPreview}</p>}
          </div>
        </section>
      </div>

      <p className={styles.privacy}>
        <ShieldCheck aria-hidden="true" />
        {tx.privacy}
      </p>
      <Guide tx={tx} />

      {printing &&
        createPortal(
          <div className={styles.printRoot} data-print-root="" data-page={page} data-font={options.font}>
            <Document html={renderMarkdown(source)} />
          </div>,
          document.body,
        )}
    </div>
  );
}

/** HTML ya saneado con DOMPurify en renderMarkdown (única vía por la que llega aquí). */
function Document({ html }: { readonly html: string }) {
  return (
    <article
      className={styles.doc}
      // eslint-disable-next-line no-restricted-syntax -- HTML saneado por DOMPurify (lib/markdown.ts), con pruebas de XSS.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function OptionSelect<T extends string>({
  label,
  value,
  choices,
  onChange,
}: {
  readonly label: string;
  readonly value: T;
  readonly choices: Readonly<Record<T, string>>;
  readonly onChange: (value: T) => void;
}) {
  const id = useId();
  const keys = Object.keys(choices) as T[];
  return (
    <div className={styles.option}>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={value}
        onChange={(event) => {
          onChange(event.target.value as T);
        }}
      >
        {keys.map((key) => (
          <option key={key} value={key}>
            {choices[key]}
          </option>
        ))}
      </select>
    </div>
  );
}

function Guide({ tx }: { readonly tx: MarkdownPdfTexts }) {
  return (
    <details className={styles.guide}>
      <summary>{tx.guideTitle}</summary>
      <dl className={styles.guideList}>
        {tx.guide.map((item) => (
          <div key={item.syntax}>
            <dt>
              <code>{item.syntax}</code>
            </dt>
            <dd>{item.result}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
