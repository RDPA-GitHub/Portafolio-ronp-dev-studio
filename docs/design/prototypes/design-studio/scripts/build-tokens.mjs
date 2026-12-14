// Genera DESIGN_TOKENS.json (W3C DTCG) y tokens.css a partir de tokens.source.mjs, y verifica contrastes.
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { primitive, semantic, scale, component } from './tokens.source.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const studio = resolve(here, '..');
const ds = resolve(studio, '../../design-system');
mkdirSync(ds, { recursive: true });
mkdirSync(`${studio}/src/styles`, { recursive: true });

const get = (path) => path.split('.').reduce((o, k) => o?.[k], { ...primitive, space: primitive.space });
const resolveRef = (v) => (typeof v === 'string' ? v.replace(/\{([^}]+)\}/g, (_, p) => {
  const val = get(p); if (val === undefined) throw new Error(`referencia rota: ${p}`); return val;
}) : v);
const cssRef = (v) => v.replace(/\{([a-z]+)\.([^}]+)\}/g, (_, g, rest) => `var(--${g === 'color' ? 'color' : g}-${rest.replace(/\./g, '-')})`);

// ── CSS ──────────────────────────────────────────────────────────────
const L = [];
L.push('/* GENERADO por scripts/build-tokens.mjs desde tokens.source.mjs — no editar a mano. */');
L.push('/* Nivel 1: primitivos */', ':root {');
for (const [fam, shades] of Object.entries(primitive.color))
  for (const [k, v] of Object.entries(shades)) L.push(`  --color-${fam}-${k}: ${v};`);
for (const [k, v] of Object.entries(primitive.font)) L.push(`  --font-${k}: ${v};`);
for (const [k, v] of Object.entries(primitive.space)) L.push(`  --space-${k}: ${v};`);
for (const [k, v] of Object.entries(primitive.radius)) L.push(`  --radius-${k}: ${v};`);
for (const [k, v] of Object.entries(primitive.breakpoint)) L.push(`  --breakpoint-${k}: ${v};`);
for (const [k, v] of Object.entries(primitive.duration)) L.push(`  --motion-duration-${k}: ${v};`);
for (const [k, v] of Object.entries(primitive.easing)) L.push(`  --motion-easing-${k}: ${v};`);
L.push('  --motion-fast: var(--motion-duration-micro);', '  --motion-base: var(--motion-duration-component);', '  --motion-slow: var(--motion-duration-panel);');
L.push('', '  /* Escalas independientes del tema */');
for (const [k, t] of Object.entries(scale.typography)) {
  L.push(`  --type-${k}-size: ${t.size};`, `  --type-${k}-line: ${t.line};`, `  --type-${k}-weight: ${t.weight};`, `  --type-${k}-tracking: ${t.tracking};`, `  --type-${k}-family: var(--font-${t.family});`);
}
for (const [k, v] of Object.entries(scale.spacing)) L.push(`  --spacing-${k}: ${cssRef(v)};`);
for (const [k, v] of Object.entries(scale.size)) L.push(`  --size-${k}: ${v};`);
for (const [k, v] of Object.entries(scale.border)) L.push(`  --border-${k}: ${v};`);
for (const [k, v] of Object.entries(scale.opacity)) L.push(`  --opacity-${k}: ${v};`);
for (const [k, v] of Object.entries(scale.blur)) L.push(`  --blur-${k}: ${v};`);
for (const [k, v] of Object.entries(scale.z)) L.push(`  --z-${k}: ${v};`);
L.push('}');
// Nivel 3: componentes. Se declaran también en cada [data-theme] para que, en un panel con tema anidado,
// var(--color-…) se resuelva con el tema de ese panel y no con el del documento.
L.push('', '/* Nivel 3: componentes (consumen semánticos) */', ':root, [data-theme] {');
for (const [c, props] of Object.entries(component)) for (const [k, v] of Object.entries(props)) L.push(`  --${c}-${k}: ${v};`);
L.push('}');

const themeBlock = (i) => {
  const out = [];
  for (const [k, pair] of Object.entries(semantic.color)) out.push(`  --color-${k}: ${cssRef(pair[i])};`);
  for (const [k, pair] of Object.entries(semantic.gradient)) out.push(`  --gradient-${k}: ${pair[i]};`);
  for (const [k, pair] of Object.entries(semantic.shadow)) out.push(`  --shadow-${k}: ${pair[i]};`);
  out.push(`  --radius-card: var(--card-radius);`, `  color-scheme: ${i === 0 ? 'dark' : 'light'};`);
  // El isotipo 'auto' muestra la versión de su tema (funciona también en paneles con data-theme anidado).
  out.push(`  --isotipo-dark-display: ${i === 0 ? 'inline' : 'none'};`, `  --isotipo-light-display: ${i === 0 ? 'none' : 'inline'};`);
  return out;
};
L.push('', '/* Nivel 2: semánticos. Claro por defecto (sin JS y sin preferencia); "Sistema" sigue al SO; data-theme fuerza. */');
L.push(':root, [data-theme="light"] {', ...themeBlock(1), '}');
L.push('@media (prefers-color-scheme: dark) {', '  :root:not([data-theme="light"]) {', ...themeBlock(0).map((l) => '  ' + l), '  }', '}');
L.push('[data-theme="dark"] {', ...themeBlock(0), '}');
L.push('/* Un panel anidado con data-theme="light" dentro de un sistema oscuro vuelve a claro. */');
L.push('@media (prefers-color-scheme: dark) {', '  :root:not([data-theme="light"]) [data-theme="light"] {', ...themeBlock(1).map((l) => '  ' + l), '  }', '}');
L.push('@media (prefers-reduced-motion: reduce) {', '  :root {', '    --motion-duration-micro: 0.01ms; --motion-duration-component: 0.01ms;', '    --motion-duration-panel: 0.01ms; --motion-duration-page: 0.01ms; --motion-duration-ambient: 0s;', '  }', '}');
const css = L.join('\n') + '\n';
writeFileSync(`${ds}/tokens.css`, css);
writeFileSync(`${studio}/src/styles/tokens.css`, css);

// ── JSON (DTCG) ──────────────────────────────────────────────────────
const typeOf = (k) => ({ color: 'color', font: 'fontFamily', space: 'dimension', radius: 'dimension', breakpoint: 'dimension', duration: 'duration', easing: 'cubicBezier' }[k]);
const json = { $description: 'RONP Dev Studio · Deep Ocean Studio · design tokens (W3C DTCG). Fuente: tokens.source.mjs', primitive: {}, semantic: { dark: {}, light: {} }, scale: {}, component: {} };
for (const [grp, vals] of Object.entries(primitive)) {
  json.primitive[grp] = {};
  const walk = (src, dst) => { for (const [k, v] of Object.entries(src)) { if (typeof v === 'object') { dst[k] = {}; walk(v, dst[k]); } else dst[k] = { $type: typeOf(grp), $value: v }; } };
  walk(vals, json.primitive[grp]);
}
for (const [grp, vals] of Object.entries(semantic))
  for (const [k, pair] of Object.entries(vals)) {
    const t = grp === 'color' ? 'color' : grp === 'shadow' ? 'shadow' : 'gradient';
    (json.semantic.dark[grp] ??= {})[k] = { $type: t, $value: pair[0].replace(/\{/, '{primitive.') };
    (json.semantic.light[grp] ??= {})[k] = { $type: t, $value: pair[1].replace(/\{/, '{primitive.') };
  }
json.scale = scale; json.component = component;
writeFileSync(`${ds}/DESIGN_TOKENS.json`, JSON.stringify(json, null, 2) + '\n');

// ── Verificación de contraste WCAG (pares texto/fondo que usa el sistema) ───────────────
const hex = (c) => { const v = resolveRef(c); return /^#[0-9a-f]{6}$/i.test(v) ? v : null; };
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const checks = [
  ['text-primary', 4.5], ['text-secondary', 4.5], ['text-tertiary', 4.5], ['text-link', 4.5], ['accent', 3], ['accent-emphasis', 3],
  ['success', 4.5], ['warning', 4.5], ['error', 4.5], ['info', 4.5], ['border-strong', 3], ['focus', 3],
];
const bgs = ['background', 'background-secondary', 'surface', 'surface-elevated'];
const rows = []; let fails = 0;
for (const [i, theme] of [[0, 'oscuro'], [1, 'claro']]) {
  for (const [fg, min] of checks) for (const bg of bgs) {
    const a = hex(semantic.color[fg][i]), b = hex(semantic.color[bg][i]); if (!a || !b) continue;
    const r = ratio(a, b); const ok = r >= min; if (!ok) fails++;
    rows.push({ theme, fg, bg, fgHex: a, bgHex: b, ratio: +r.toFixed(2), min, ok });
  }
  const btn = [[i === 0 ? '#0066E0' : '#0057D9', '#FFFFFF'], [i === 0 ? '#0057D9' : '#123BBF', '#FFFFFF']];
  for (const [b, f] of btn) { const r = ratio(f, b); if (r < 4.5) fails++; rows.push({ theme, fg: 'text-on-accent', bg: `botón primario ${b}`, fgHex: f, bgHex: b, ratio: +r.toFixed(2), min: 4.5, ok: r >= 4.5 }); }
}
writeFileSync(`${ds}/contrast-report.json`, JSON.stringify(rows, null, 2) + '\n');
writeFileSync(`${studio}/src/styles/contrast-report.json`, JSON.stringify(rows, null, 2) + '\n');
console.log(`tokens.css ${css.length} B · ${rows.length} pares verificados · ${fails} por debajo del mínimo`);
if (fails) { for (const r of rows.filter((x) => !x.ok)) console.log('  FALLA', r); process.exitCode = 1; }
