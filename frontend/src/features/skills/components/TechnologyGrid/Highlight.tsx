import { normalize } from '../../lib/filtering';

/** Normaliza carácter a carácter (por unidad UTF-16) para que los índices coincidan con `text`. */
const fold = (text: string) =>
  Array.from({ length: text.length }, (_, i) => {
    const ch = text.charAt(i);
    return normalize(ch).charAt(0) || ch;
  }).join('');

/**
 * Resalta en `text` los términos buscados (sin distinguir acentos ni mayúsculas). Opera sobre
 * texto plano y devuelve nodos React: nunca inserta HTML.
 */
export function Highlight({ text, query }: { readonly text: string; readonly query: string }) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return text;
  const folded = fold(text);
  const marks = new Array<boolean>(text.length).fill(false);
  for (const term of terms) {
    let from = folded.indexOf(term);
    while (from >= 0) {
      for (let i = from; i < from + term.length; i += 1) marks[i] = true;
      from = folded.indexOf(term, from + term.length);
    }
  }
  const parts: { text: string; mark: boolean }[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const mark = marks[i] ?? false;
    const last = parts.at(-1);
    if (last?.mark === mark) last.text += text.charAt(i);
    else parts.push({ text: text.charAt(i), mark });
  }
  return (
    <>
      {parts.map((part, i) =>
        part.mark ? <mark key={i}>{part.text}</mark> : <span key={i}>{part.text}</span>,
      )}
    </>
  );
}
