import { normalize } from '../../../utils/text';

/**
 * Resalta lo buscado sin alterar el texto original: la comparación es sin acentos ni mayúsculas,
 * pero se pinta el tramo original. Solo con <mark>, sin HTML dinámico.
 */
export function Highlight({ text, query }: { readonly text: string; readonly query: string }) {
  const terms = normalize(query)
    .split(/\s+/)
    .filter((x) => x.length > 1);
  if (terms.length === 0) return <>{text}</>;
  // Texto normalizado carácter a carácter: cada letra base conserva su índice original.
  let folded = '';
  const map: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const base = normalize(text.charAt(i));
    for (let k = 0; k < base.length; k += 1) {
      folded += base.charAt(k);
      map.push(i);
    }
  }
  const marks = new Array<boolean>(text.length).fill(false);
  for (const term of terms) {
    let from = folded.indexOf(term);
    while (from !== -1) {
      for (let k = from; k < from + term.length; k += 1) {
        const index = map[k];
        if (index !== undefined) marks[index] = true;
      }
      from = folded.indexOf(term, from + term.length);
    }
  }
  const parts: { text: string; mark: boolean }[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const mark = marks[i] ?? false;
    const last = parts[parts.length - 1];
    if (last?.mark === mark) last.text += text.charAt(i);
    else parts.push({ text: text.charAt(i), mark });
  }
  return (
    <>
      {parts.map((part, index) =>
        part.mark ? <mark key={index}>{part.text}</mark> : <span key={index}>{part.text}</span>,
      )}
    </>
  );
}
