/* Búsqueda del catálogo de aplicaciones (sin dependencias, probada en tests/unit/apps.test.tsx). */

/** Minúsculas y sin tildes: «diagráma» encuentra «Diagramas». */
export const normalizeSearch = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/** Busca cada palabra de la consulta (en cualquier orden) en el texto de la aplicación. */
export const matchesSearch = (haystack: string, query: string) => {
  const words = normalizeSearch(query).split(/\s+/).filter(Boolean);
  const text = normalizeSearch(haystack);
  return words.every((word) => text.includes(word));
};
