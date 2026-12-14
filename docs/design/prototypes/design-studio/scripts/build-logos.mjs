// Genera todas las variantes del logo RONP Dev Studio a partir de la geometría maestra.
// Uso (desde design-studio/): node scripts/build-logos.mjs
// Salida: docs/design/branding/logos/{svg,png}/ y src/brand/isotipo.ts (para el prototipo).
// El texto del logotipo se convierte a trazos (Manrope, OFL): los SVG no dependen de fuentes instaladas.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';

const here = dirname(fileURLToPath(import.meta.url));
const studio = resolve(here, '..');
const repo = resolve(studio, '../../../..');
const out = resolve(repo, 'docs/design/branding/logos');
mkdirSync(`${out}/svg`, { recursive: true });
mkdirSync(`${out}/png`, { recursive: true });
mkdirSync(`${studio}/src/brand`, { recursive: true });

// ── Geometría maestra ────────────────────────────────────────────────
const master = readFileSync(`${out}/source/isotipo-geometria.svg`, 'utf8');
const D = master.match(/ d="([^"]+)"/)[1];
const nums = D.match(/-?\d+(\.\d+)?/g).map(Number);
const xs = nums.filter((_, i) => i % 2 === 0), ys = nums.filter((_, i) => i % 2 === 1);
const BB = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
const r1 = (n) => Math.round(n * 10) / 10;

// ── Paleta de marca ──────────────────────────────────────────────────
const GRAD = {
  // Degradado oficial P001: cyan luminoso → cyan eléctrico → azul digital → azul profundo → azul royal
  principal: [['0', '#67E8F9'], ['.22', '#06D5F5'], ['.52', '#008BFF'], ['.78', '#0057D9'], ['1', '#123BBF']],
  // Sobre fondos oscuros: termina en azul profundo para que la pierna no se pierda en el fondo
  oscuro: [['0', '#67E8F9'], ['.28', '#06D5F5'], ['.62', '#008BFF'], ['1', '#0057D9']],
  // Sobre fondos claros: arranca en cyan oscuro (el cyan luminoso desaparece sobre blanco)
  claro: [['0', '#0891B2'], ['.35', '#0075BE'], ['.7', '#0057D9'], ['1', '#123BBF']],
};
const INK = {
  oscuro: { main: '#F4F8FF', accent: '#06D5F5', sub: '#A8BCD2' },
  claro: { main: '#0B1728', accent: '#0057D9', sub: '#405670' },
  blanco: { main: '#FFFFFF', accent: '#FFFFFF', sub: '#FFFFFF' },
  negro: { main: '#0B1728', accent: '#0B1728', sub: '#0B1728' },
};

const gradDef = (id, stops, x, y, w, h) =>
  `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${r1(x)}" y1="${r1(y)}" x2="${r1(x + w)}" y2="${r1(y + h)}">` +
  stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('') + '</linearGradient>';

// Isotipo colocado: altura H, esquina (x, y). Devuelve { defs, body, w }.
function mark(id, fill, H, x = 0, y = 0) {
  const s = H / BB.h;
  const tf = `translate(${r1(x - BB.x * s)} ${r1(y - BB.y * s)}) scale(${+(s.toFixed(6))})`;
  if (GRAD[fill]) {
    // el degradado se define en coordenadas de la geometría original (dentro del transform)
    return {
      defs: gradDef(id, GRAD[fill], BB.x, BB.y, BB.w, BB.h),
      body: `<path transform="${tf}" fill="url(#${id})" d="${D}"/>`,
      w: BB.w * s,
    };
  }
  return { defs: '', body: `<path transform="${tf}" fill="${fill}" d="${D}"/>`, w: BB.w * s };
}

// ── Texto a trazos ───────────────────────────────────────────────────
const fontFile = (w) => resolve(studio, `node_modules/@fontsource/manrope/files/manrope-latin-${w}-normal.woff`);
const F = { 800: opentype.parse(readFileSync(fontFile(800)).buffer), 600: opentype.parse(readFileSync(fontFile(600)).buffer) };
const capH = (f) => (f.tables.os2.sCapHeight || 720) / f.unitsPerEm;

function textPath(weight, text, x, baseline, capHeight, trackingEm = 0) {
  const f = F[weight]; const size = capHeight / capH(f);
  const glyphs = f.stringToGlyphs(text); let cx = x; let d = '';
  glyphs.forEach((g, i) => {
    d += g.getPath(cx, baseline, size).toPathData(1);
    cx += (g.advanceWidth / f.unitsPerEm) * size;
    if (i < glyphs.length - 1) cx += (f.getKerningValue(g, glyphs[i + 1]) / f.unitsPerEm) * size + trackingEm * size;
  });
  return { d, w: cx - x, size };
}
const textWidth = (weight, text, capHeight, trackingEm = 0) => textPath(weight, text, 0, 0, capHeight, trackingEm).w;
// tracking necesario para que `text` mida `target`
function trackingFor(weight, text, capHeight, target) {
  const w0 = textWidth(weight, text, capHeight, 0); const size = capHeight / capH(F[weight]);
  return (target - w0) / ((text.length - 1) * size);
}

const svgDoc = (w, h, defs, body, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r1(w)} ${r1(h)}" width="${r1(w)}" height="${r1(h)}" role="img" aria-label="${title}">` +
  `<title>${title}</title>${defs ? `<defs>${defs}</defs>` : ''}${body}</svg>\n`;

const files = {};
const write = (name, svg) => { files[name] = svg; writeFileSync(`${out}/svg/${name}.svg`, svg); };

// ── 1. Isotipos ──────────────────────────────────────────────────────
const H = 400; const PAD = 0; // sin margen: el área de protección se documenta aparte
for (const [name, fill] of [['principal', 'principal'], ['oscuro', 'oscuro'], ['claro', 'claro'], ['blanco', '#FFFFFF'], ['negro', '#0B1728']]) {
  const m = mark(`g-${name}`, fill, H, PAD, PAD);
  write(`ronp-isotipo-${name}`, svgDoc(m.w + 2 * PAD, H + 2 * PAD, m.defs, m.body, 'RONP'));
}

// ── 2. Horizontal / 3. Vertical / 4. Firma ───────────────────────────
function lockupH(variant, firma = false) {
  const ink = INK[variant]; const grad = GRAD[variant] ? variant : (variant === 'blanco' ? '#FFFFFF' : '#0B1728');
  const h = 200; const m = mark(`g-h-${variant}`, grad, h, 0, 0);
  const gap = 0.26 * h; const tx = m.w + gap;
  const capMain = 0.40 * h, capSub = 0.125 * h, lead = 0.17 * h;
  const main = textPath(800, 'RONP', 0, 0, capMain, 0.04);
  const trSub = trackingFor(600, 'DEV STUDIO', capSub, main.w);
  const block = capMain + lead + capSub; const top = (h - block) / 2;
  const t1 = textPath(800, 'RONP', tx, top + capMain, capMain, 0.04);
  const t2 = textPath(600, 'DEV STUDIO', tx, top + capMain + lead + capSub, capSub, trSub);
  let w = tx + main.w; let body = m.body + `<path fill="${ink.main}" d="${t1.d}"/><path fill="${ink.accent}" d="${t2.d}"/>`;
  if (firma) {
    const dx = w + 0.16 * h; const cap = 0.105 * h;
    body += `<rect x="${r1(dx)}" y="${r1(top)}" width="${r1(0.012 * h)}" height="${r1(block)}" fill="${ink.sub}" opacity=".45"/>`;
    const f = textPath(600, 'by Ronald Peña', dx + 0.16 * h, h / 2 + cap / 2, cap, 0.02);
    body += `<path fill="${ink.sub}" d="${f.d}"/>`; w = dx + 0.16 * h + f.w;
  }
  return svgDoc(w, h, m.defs, body, firma ? 'RONP Dev Studio — by Ronald Peña' : 'RONP Dev Studio');
}
function lockupV(variant) {
  const ink = INK[variant]; const grad = GRAD[variant] ? variant : (variant === 'blanco' ? '#FFFFFF' : '#0B1728');
  const h = 220; const capMain = 0.36 * h, capSub = 0.11 * h, gap = 0.2 * h, lead = 0.15 * h;
  const main = textPath(800, 'RONP', 0, 0, capMain, 0.04);
  const W = Math.max(main.w, BB.w * h / BB.h);
  const m = mark(`g-v-${variant}`, grad, h, (W - BB.w * h / BB.h) / 2, 0);
  const trSub = trackingFor(600, 'DEV STUDIO', capSub, main.w);
  const x0 = (W - main.w) / 2; const y1 = h + gap + capMain;
  const t1 = textPath(800, 'RONP', x0, y1, capMain, 0.04);
  const t2 = textPath(600, 'DEV STUDIO', x0, y1 + lead + capSub, capSub, trSub);
  return svgDoc(W, y1 + lead + capSub, m.defs, m.body + `<path fill="${ink.main}" d="${t1.d}"/><path fill="${ink.accent}" d="${t2.d}"/>`, 'RONP Dev Studio');
}
for (const v of ['oscuro', 'claro', 'blanco', 'negro']) {
  write(`ronp-horizontal-${v}`, lockupH(v));
  write(`ronp-vertical-${v}`, lockupV(v));
}
write('ronp-firma-oscuro', lockupH('oscuro', true));
write('ronp-firma-claro', lockupH('claro', true));

// ── 5. Marca de agua (monocroma, opacidad baja) ─────────────────────
for (const [v, c, o] of [['sobre-oscuro', '#FFFFFF', '.06'], ['sobre-claro', '#0B1728', '.05']]) {
  const m = mark('w', c, H);
  write(`ronp-marca-agua-${v}`, svgDoc(m.w, H, '', `<g opacity="${o}">${m.body}</g>`, 'RONP'));
}

// ── 6. Favicon (se adapta al tema del navegador) ─────────────────────
{
  const S = 64; const m = mark('f', 'principal', S * 0.74); const ox = (S - m.w) / 2, oy = S * 0.13;
  const s = (S * 0.74) / BB.h; const tf = `translate(${r1(ox - BB.x * s)} ${r1(oy - BB.y * s)}) scale(${+(s.toFixed(6))})`;
  const css = `<style>.a{stop-color:#0891B2}.b{stop-color:#0057D9}.c{stop-color:#123BBF}@media (prefers-color-scheme:dark){.a{stop-color:#67E8F9}.b{stop-color:#008BFF}.c{stop-color:#0057D9}}</style>`;
  const defs = `<linearGradient id="f" gradientUnits="userSpaceOnUse" x1="${BB.x}" y1="${BB.y}" x2="${BB.x + BB.w}" y2="${BB.y + BB.h}"><stop offset="0" class="a"/><stop offset=".55" class="b"/><stop offset="1" class="c"/></linearGradient>`;
  write('favicon', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}">${css}<defs>${defs}</defs><path transform="${tf}" fill="url(#f)" d="${D}"/></svg>\n`);
}

// ── 7. Ícono de aplicación (fondo Deep Ocean + brillo) ──────────────
function appIcon(maskable) {
  const S = 512; const k = maskable ? 0.46 : 0.56; const hh = S * k;
  const m = mark('ai', 'oscuro', hh); const ox = (S - m.w) / 2, oy = (S - hh) / 2 + S * 0.01;
  const s = hh / BB.h; const tf = `translate(${r1(ox - BB.x * s)} ${r1(oy - BB.y * s)}) scale(${+(s.toFixed(6))})`;
  const rx = maskable ? 0 : 112;
  const defs = m.defs + `<radialGradient id="glow" cx=".62" cy=".38" r=".7"><stop offset="0" stop-color="#008BFF" stop-opacity=".38"/><stop offset=".55" stop-color="#123BBF" stop-opacity=".12"/><stop offset="1" stop-color="#050D19" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0C1C30"/><stop offset="1" stop-color="#050D19"/></linearGradient>`;
  const body = `<rect width="${S}" height="${S}" rx="${rx}" fill="url(#bg)"/><rect width="${S}" height="${S}" rx="${rx}" fill="url(#glow)"/>` +
    `<rect x="1" y="1" width="${S - 2}" height="${S - 2}" rx="${Math.max(rx - 1, 0)}" fill="none" stroke="#06D5F5" stroke-opacity=".16" stroke-width="2"/>` +
    `<path transform="${tf}" fill="url(#ai)" d="${D}"/>`;
  return svgDoc(S, S, defs, body, 'RONP Dev Studio');
}
write('ronp-app-icon', appIcon(false));
write('ronp-app-icon-maskable', appIcon(true));

// ── 8. Imagen Open Graph 1200×630 ────────────────────────────────────
{
  const W = 1200, Hh = 630; const h = 150; const m = mark('og', 'oscuro', h, 96, 170);
  const tx = 96 + m.w + 0.26 * h; const capMain = 0.40 * h, capSub = 0.125 * h, lead = 0.17 * h;
  const main = textPath(800, 'RONP', 0, 0, capMain, 0.04); const trSub = trackingFor(600, 'DEV STUDIO', capSub, main.w);
  const top = 170 + (h - (capMain + lead + capSub)) / 2;
  const t1 = textPath(800, 'RONP', tx, top + capMain, capMain, 0.04);
  const t2 = textPath(600, 'DEV STUDIO', tx, top + capMain + lead + capSub, capSub, trSub);
  const slogan = textPath(800, 'Engineering ideas. Building solutions.', 96, 440, 34, 0);
  const author = textPath(600, 'Ronald Peña · Ingeniero Electrónico · Backend & Full-Stack Developer', 96, 500, 16, 0.02);
  const defs = m.defs + `<radialGradient id="ogg" cx=".85" cy=".25" r=".75"><stop offset="0" stop-color="#008BFF" stop-opacity=".35"/><stop offset="1" stop-color="#050D19" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="ogl" x1="0" x2="1"><stop offset="0" stop-color="#06D5F5"/><stop offset="1" stop-color="#123BBF" stop-opacity="0"/></linearGradient>`;
  const body = `<rect width="${W}" height="${Hh}" fill="#050D19"/><rect width="${W}" height="${Hh}" fill="url(#ogg)"/>` + m.body +
    `<path fill="#F4F8FF" d="${t1.d}"/><path fill="#06D5F5" d="${t2.d}"/><path fill="#F4F8FF" d="${slogan.d}"/>` +
    `<rect x="96" y="462" width="420" height="2" fill="url(#ogl)"/><path fill="#A8BCD2" d="${author.d}"/>`;
  write('og-image', svgDoc(W, Hh, defs, body, 'RONP Dev Studio'));
}

// ── PNG transparentes ────────────────────────────────────────────────
const png = (name, args, dest = name) => execFileSync('rsvg-convert', [...args, '-o', `${out}/png/${dest}.png`, `${out}/svg/${name}.svg`]);
for (const n of Object.keys(files)) {
  if (n.startsWith('ronp-isotipo') || n.startsWith('ronp-marca-agua')) { png(n, ['-h', '512']); png(n, ['-h', '1024'], `${n}@2x`); }
  else if (n.startsWith('ronp-horizontal') || n.startsWith('ronp-firma')) { png(n, ['-h', '200']); png(n, ['-h', '400'], `${n}@2x`); }
  else if (n.startsWith('ronp-vertical')) { png(n, ['-w', '400']); png(n, ['-w', '800'], `${n}@2x`); }
}
png('ronp-app-icon', ['-w', '180', '-h', '180'], 'apple-touch-icon');
png('ronp-app-icon', ['-w', '192', '-h', '192'], 'icon-192');
png('ronp-app-icon', ['-w', '512', '-h', '512'], 'icon-512');
png('ronp-app-icon-maskable', ['-w', '512', '-h', '512'], 'icon-maskable-512');
png('og-image', ['-w', '1200', '-h', '630'], 'og-image');
for (const s of [16, 32, 48]) png('ronp-isotipo-principal', ['-w', String(s), '-h', String(s), '--keep-aspect-ratio'], `favicon-${s}`);

// ── Para el prototipo ────────────────────────────────────────────────
writeFileSync(`${studio}/src/brand/isotipo.ts`,
  `// Generado por scripts/build-logos.mjs desde la geometría maestra (REF-001). No editar a mano.\n` +
  `export const ISOTIPO_D = ${JSON.stringify(D)};\n` +
  `export const ISOTIPO_BOX = ${JSON.stringify({ x: r1(BB.x), y: r1(BB.y), w: r1(BB.w), h: r1(BB.h) })};\n` +
  `export const GRADIENTS = ${JSON.stringify(GRAD, null, 2)} as const;\n`);
console.log(`isotipo bbox ${JSON.stringify(BB)} · ${Object.keys(files).length} SVG generados`);
