import DOMPurify, { type DOMPurify as Purifier } from 'dompurify';
import { Marked } from 'marked';

/** Línea propia que fuerza un salto de página en el PDF (fuera de bloques de código). */
export const PAGE_BREAK = '\\newpage';

const marked = new Marked({
  gfm: true,
  breaks: false,
  renderer: {
    // Listas de tareas: símbolos en lugar de casillas deshabilitadas (sin etiqueta para los
    // lectores de pantalla y con aspecto gris al imprimir).
    checkbox({ checked }) {
      return checked ? '<span data-task="done">☑</span> ' : '<span data-task="todo">☐</span> ';
    },
  },
});

let purifier: Purifier | null = null;

/** Instancia propia de DOMPurify: sus ganchos no afectan a otros usos de la librería. */
function getPurifier(): Purifier {
  if (purifier) return purifier;
  const instance = DOMPurify(window);
  instance.addHook('afterSanitizeAttributes', (node) => {
    if (node.tagName === 'A' && node.hasAttribute('href')) {
      node.setAttribute('target', '_blank');
      node.setAttribute('rel', 'noopener noreferrer');
    }
  });
  purifier = instance;
  return instance;
}

/** Reemplaza las líneas «\newpage» por un marcador, sin tocar los bloques de código. */
export function expandPageBreaks(source: string): string {
  let fence: string | null = null;
  return source
    .split('\n')
    .map((line) => {
      const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1];
      if (marker) {
        if (fence === null) fence = marker;
        else if (marker.startsWith(fence.charAt(0)) && marker.length >= fence.length) fence = null;
        return line;
      }
      return fence === null && line.trim() === PAGE_BREAK ? '\n<div data-page-break=""></div>\n' : line;
    })
    .join('\n');
}

/**
 * Markdown (GFM: tablas, listas de tareas, tachado) → HTML SANEADO.
 * El HTML crudo del documento se permite, pero DOMPurify elimina scripts, manejadores de eventos,
 * URLs peligrosas, estilos en línea y formularios. Los enlaces se abren en otra pestaña.
 */
export function renderMarkdown(source: string): string {
  const html = marked.parse(expandPageBreaks(source), { async: false });
  return getPurifier().sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'form', 'button', 'textarea', 'select', 'iframe', 'object', 'embed'],
    FORBID_ATTR: ['style'],
  });
}

/** Título del documento: el primer encabezado de nivel 1 (o el valor por defecto). */
export function documentTitle(source: string, fallback: string): string {
  const match = /^ {0,3}#\s+(.+?)\s*#*\s*$/m.exec(source);
  const title = match?.[1]
    ?.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`~]/g, '')
    .trim()
    .slice(0, 80);
  return title === undefined || title === '' ? fallback : title;
}

/** Nombre de archivo seguro: sin acentos, espacios ni caracteres reservados. */
export function fileName(title: string, extension: string): string {
  const base = title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base || 'documento'}.${extension}`;
}

/** Palabras y caracteres del texto fuente. */
export function countText(source: string): { words: number; characters: number } {
  // Solo cuentan los fragmentos con letras o números (no «#», «-» ni «|» sueltos de la sintaxis).
  const words = source.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  return { words, characters: source.length };
}
