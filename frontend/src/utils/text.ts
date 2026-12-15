/** Texto comparable para búsquedas locales: sin acentos, sin mayúsculas, sin espacios extremos. */
export const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
