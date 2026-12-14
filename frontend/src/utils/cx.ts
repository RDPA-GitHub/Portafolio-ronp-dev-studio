/**
 * Une clases CSS ignorando las vacías. Devuelve siempre string: las clases de CSS Modules se
 * tipan como `string | undefined` (noUncheckedIndexedAccess) y algunos componentes exigen string.
 */
export const cx = (...classes: (string | false | null | undefined)[]): string =>
  classes.filter(Boolean).join(' ');
