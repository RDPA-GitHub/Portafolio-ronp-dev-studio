import { useEffect } from 'react';

const TAGS = [
  ['name', 'description'],
  ['property', 'og:title'],
  ['property', 'og:description'],
] as const;

/**
 * Actualiza la descripción y Open Graph ya presentes en index.html (sin duplicarlos) mientras la
 * página está montada, y restaura los valores previos al salir. El título lo fija <title> (React 19).
 */
export function useDocumentMeta(title: string, description: string) {
  useEffect(() => {
    const values = [description, title, description];
    const previous = TAGS.map(([attribute, key], index) => {
      const tag = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
      const before = tag?.content ?? null;
      tag?.setAttribute('content', values[index] ?? '');
      return [tag, before] as const;
    });
    return () => {
      for (const [tag, before] of previous) if (tag && before !== null) tag.setAttribute('content', before);
    };
  }, [title, description]);
}
