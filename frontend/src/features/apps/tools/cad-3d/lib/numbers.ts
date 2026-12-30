/* Números de los campos de propiedades: expresiones seguras y formato corto. */

/** Evalúa + − × ÷ y paréntesis con números decimales (coma o punto). Devuelve null si no es válida. */
export function evaluateExpression(text: string): number | null {
  const src = text.replace(/,/g, '.').replace(/[×x]/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  if (!src || src.length > 80) return null;
  let i = 0;
  const peek = () => src[i];
  function expr(): number {
    let v = term();
    while (peek() === '+' || peek() === '-') v = src[i++] === '+' ? v + term() : v - term();
    return v;
  }
  function term(): number {
    let v = factor();
    while (peek() === '*' || peek() === '/') v = src[i++] === '*' ? v * factor() : v / factor();
    return v;
  }
  function factor(): number {
    if (peek() === '-') {
      i++;
      return -factor();
    }
    if (peek() === '+') {
      i++;
      return factor();
    }
    if (peek() === '(') {
      i++;
      const v = expr();
      if (src[i++] !== ')') throw new Error('paren');
      return v;
    }
    const m = /^\d*\.?\d+(?:e[+-]?\d+)?|^\d+\./i.exec(src.slice(i));
    if (!m) throw new Error('num');
    i += m[0].length;
    return Number(m[0]);
  }
  try {
    const v = expr();
    return i === src.length && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

export const formatNumber = (v: number, decimals = 3) => {
  const r = Math.round(v * 10 ** decimals) / 10 ** decimals;
  return Object.is(r, -0) ? '0' : String(r);
};
