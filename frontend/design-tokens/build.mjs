// Genera los design tokens desde tokens.source.mjs y verifica los contrastes WCAG.
//   node design-tokens/build.mjs           escribe los archivos
//   node design-tokens/build.mjs --check   falla si algún archivo generado no está al día (CI)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { component, primitive, scale, semantic } from './tokens.source.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const styles = resolve(root, 'src/styles');
const docs = resolve(root, '../docs/design/design-system');
const HEADER = '/* GENERADO por design-tokens/build.mjs desde tokens.source.mjs: no editar a mano. */';

const get = (path) => path.split('.').reduce((o, k) => o?.[k], primitive);
const resolveRef = (v) =>
  typeof v === 'string'
    ? v.replace(/\{([^}]+)\}/g, (_, p) => {
        const val = get(p);
        if (val === undefined) throw new Error(`referencia rota: ${p}`);
        return val;
      })
    : v;
const cssRef = (v) =>
  v.replace(/\{([a-z]+)\.([^}]+)\}/g, (_, g, rest) => `var(--${g}-${rest.replace(/\./g, '-')})`);
const block = (selector, lines) => [`${selector} {`, ...lines.map((l) => `  ${l}`), '}'];

// ── Nivel 1: primitivos y escalas independientes del tema ─────────────────────────────
const primitives = [];
for (const [fam, shades] of Object.entries(primitive.color))
  for (const [k, v] of Object.entries(shades)) primitives.push(`--color-${fam}-${k}: ${v};`);
for (const [k, v] of Object.entries(primitive.font)) primitives.push(`--font-${k}: ${v};`);
for (const [k, v] of Object.entries(primitive.radius)) primitives.push(`--radius-${k}: ${v};`);
for (const [k, v] of Object.entries(primitive.breakpoint)) primitives.push(`--breakpoint-${k}: ${v};`);
for (const [k, v] of Object.entries(scale.border)) primitives.push(`--border-${k}: ${v};`);
for (const [k, v] of Object.entries(scale.opacity)) primitives.push(`--opacity-${k}: ${v};`);
for (const [k, v] of Object.entries(scale.blur)) primitives.push(`--blur-${k}: ${v};`);
for (const [k, v] of Object.entries(scale.z)) primitives.push(`--z-${k}: ${v};`);

const typography = [];
for (const [k, t] of Object.entries(scale.typography))
  typography.push(
    `--type-${k}-size: ${t.size};`,
    `--type-${k}-line: ${t.line};`,
    `--type-${k}-weight: ${t.weight};`,
    `--type-${k}-tracking: ${t.tracking};`,
    `--type-${k}-family: var(--font-${t.family});`,
  );

const spacing = [];
for (const [k, v] of Object.entries(primitive.space)) spacing.push(`--space-${k}: ${v};`);
for (const [k, v] of Object.entries(scale.spacing)) spacing.push(`--spacing-${k}: ${cssRef(v)};`);
for (const [k, v] of Object.entries(scale.size)) spacing.push(`--size-${k}: ${v};`);

const motion = [];
for (const [k, v] of Object.entries(primitive.duration)) motion.push(`--motion-duration-${k}: ${v};`);
for (const [k, v] of Object.entries(primitive.easing)) motion.push(`--motion-easing-${k}: ${v};`);
motion.push(
  '--motion-fast: var(--motion-duration-micro);',
  '--motion-base: var(--motion-duration-component);',
  '--motion-slow: var(--motion-duration-panel);',
);
const reducedMotion = [
  '@media (prefers-reduced-motion: reduce) {',
  '  :root {',
  '    --motion-duration-instant: 0.01ms;',
  '    --motion-duration-micro: 0.01ms;',
  '    --motion-duration-component: 0.01ms;',
  '    --motion-duration-panel: 0.01ms;',
  '    --motion-duration-page: 0.01ms;',
  '    --motion-duration-ambient: 0s;',
  '  }',
  '}',
];

// ── Nivel 3: componentes. También en cada [data-theme] para que un panel con tema anidado
// resuelva var(--color-…) con su propio tema. ─────────────────────────────────────────
const components = [];
for (const [c, props] of Object.entries(component))
  for (const [k, v] of Object.entries(props)) components.push(`--${c}-${k}: ${v};`);

// ── Nivel 2: semánticos por tema ([oscuro, claro]) ───────────────────────────────────────
const themeVars = (i) => {
  const out = [];
  for (const [k, pair] of Object.entries(semantic.color)) out.push(`--color-${k}: ${cssRef(pair[i])};`);
  for (const [k, pair] of Object.entries(semantic.gradient)) out.push(`--gradient-${k}: ${pair[i]};`);
  for (const [k, pair] of Object.entries(semantic.shadow)) out.push(`--shadow-${k}: ${pair[i]};`);
  out.push('--radius-card: var(--card-radius);', `color-scheme: ${i === 0 ? 'dark' : 'light'};`);
  // El isotipo "auto" muestra la versión de su tema (también en paneles con data-theme anidado).
  out.push(
    `--isotipo-dark-display: ${i === 0 ? 'inline' : 'none'};`,
    `--isotipo-light-display: ${i === 0 ? 'none' : 'inline'};`,
  );
  return out;
};
const indent = (lines) => lines.map((l) => `  ${l}`);
const light = [
  '/* Tema claro: predeterminado (sin JS y sin preferencia) y forzado con data-theme="light". */',
  ...block(':root,\n[data-theme="light"]', themeVars(1)),
  '/* Un panel claro anidado dentro de un documento que sigue a un sistema oscuro. */',
  '@media (prefers-color-scheme: dark) {',
  ...indent(block(':root:not([data-theme="light"]) [data-theme="light"]', themeVars(1))),
  '}',
];
const dark = [
  '/* Tema oscuro: sigue al sistema salvo que el usuario fuerce el claro; data-theme="dark" lo fuerza. */',
  '/* Se importa DESPUÉS de light.css: a igual especificidad, gana el oscuro forzado. */',
  '@media (prefers-color-scheme: dark) {',
  ...indent(block(':root:not([data-theme="light"])', themeVars(0))),
  '}',
  ...block('[data-theme="dark"]', themeVars(0)),
];

const file = (lines) => [HEADER, ...lines].join('\n') + '\n';
const outputs = {
  [`${styles}/tokens/primitives.css`]: file(block(':root', primitives)),
  [`${styles}/tokens/typography.css`]: file(block(':root', typography)),
  [`${styles}/tokens/spacing.css`]: file(block(':root', spacing)),
  [`${styles}/tokens/motion.css`]: file([...block(':root', motion), ...reducedMotion]),
  [`${styles}/tokens/components.css`]: file(block(':root,\n[data-theme]', components)),
  [`${styles}/themes/light.css`]: file(light),
  [`${styles}/themes/dark.css`]: file(dark),
};
// Versión única para la documentación y herramientas externas (mismo contenido, un solo archivo).
outputs[`${docs}/tokens.css`] = file([
  ...block(':root', [...primitives, ...typography, ...spacing, ...motion]),
  ...reducedMotion,
  ...block(':root,\n[data-theme]', components),
  ...light,
  ...dark,
]);

// ── JSON (W3C DTCG) ─────────────────────────────────────────────────────────────────────
const typeOf = (k) =>
  ({
    color: 'color',
    font: 'fontFamily',
    space: 'dimension',
    radius: 'dimension',
    breakpoint: 'dimension',
    duration: 'duration',
    easing: 'cubicBezier',
  })[k];
const json = {
  $description:
    'RONP Dev Studio · Deep Ocean Studio · design tokens (W3C DTCG). Fuente: frontend/design-tokens/tokens.source.mjs',
  primitive: {},
  semantic: { dark: {}, light: {} },
  scale,
  component,
};
for (const [grp, vals] of Object.entries(primitive)) {
  json.primitive[grp] = {};
  const walk = (src, dst) => {
    for (const [k, v] of Object.entries(src)) {
      if (typeof v === 'object') walk(v, (dst[k] = {}));
      else dst[k] = { $type: typeOf(grp), $value: v };
    }
  };
  walk(vals, json.primitive[grp]);
}
for (const [grp, vals] of Object.entries(semantic))
  for (const [k, pair] of Object.entries(vals)) {
    const t = grp === 'color' ? 'color' : grp === 'shadow' ? 'shadow' : 'gradient';
    (json.semantic.dark[grp] ??= {})[k] = { $type: t, $value: pair[0].replace(/\{/, '{primitive.') };
    (json.semantic.light[grp] ??= {})[k] = { $type: t, $value: pair[1].replace(/\{/, '{primitive.') };
  }
outputs[`${docs}/DESIGN_TOKENS.json`] = JSON.stringify(json, null, 2) + '\n';

// ── Contraste WCAG de los pares texto/fondo que usa el sistema ─────────────────────────
const hex = (c) => {
  const v = resolveRef(c);
  return /^#[0-9a-f]{6}$/i.test(v) ? v : null;
};
const lum = (h) => {
  const c = [1, 3, 5]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
const checks = [
  ['text-primary', 4.5],
  ['text-secondary', 4.5],
  ['text-tertiary', 4.5],
  ['text-link', 4.5],
  ['accent', 3],
  ['accent-emphasis', 3],
  ['success', 4.5],
  ['warning', 4.5],
  ['error', 4.5],
  ['info', 4.5],
  ['border-strong', 3],
  ['focus', 3],
  // Colores por especialidad (P006): se usan con texto, pero se exige 4,5:1 para poder rotular.
  ...[
    'backend',
    'frontend',
    'mobile',
    'databases',
    'architecture',
    'devops',
    'security',
    'ai',
    'hardware',
  ].map((c) => [`category-${c}`, 4.5]),
  ['graph-edge-strong', 3],
];
const backgrounds = ['background', 'background-secondary', 'surface', 'surface-elevated'];
const rows = [];
for (const [i, theme] of [
  [0, 'oscuro'],
  [1, 'claro'],
]) {
  for (const [fg, min] of checks)
    for (const bg of backgrounds) {
      const a = hex(semantic.color[fg][i]);
      const b = hex(semantic.color[bg][i]);
      if (!a || !b) continue;
      const r = ratio(a, b);
      rows.push({ theme, fg, bg, fgHex: a, bgHex: b, ratio: +r.toFixed(2), min, ok: r >= min });
    }
  for (const b of i === 0 ? ['#0066E0', '#0057D9'] : ['#0057D9', '#123BBF']) {
    const r = ratio('#FFFFFF', b);
    rows.push({
      theme,
      fg: 'text-on-accent',
      bg: `botón primario ${b}`,
      fgHex: '#FFFFFF',
      bgHex: b,
      ratio: +r.toFixed(2),
      min: 4.5,
      ok: r >= 4.5,
    });
  }
}
outputs[`${docs}/contrast-report.json`] = JSON.stringify(rows, null, 2) + '\n';
const fails = rows.filter((r) => !r.ok);

// ── Escribir o comprobar ───────────────────────────────────────────────────────────────
const check = process.argv.includes('--check');
const stale = [];
for (const [path, content] of Object.entries(outputs)) {
  if (check) {
    if (!existsSync(path) || readFileSync(path, 'utf8') !== content) stale.push(relative(root, path));
  } else {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
}
console.log(
  `tokens: ${Object.keys(outputs).length} archivos · ${rows.length} pares de contraste · ${fails.length} por debajo del mínimo`,
);
for (const r of fails) console.error('  CONTRASTE INSUFICIENTE', r);
for (const p of stale) console.error(`  DESACTUALIZADO: ${p} (ejecuta npm run tokens)`);
if (fails.length || stale.length) process.exitCode = 1;
