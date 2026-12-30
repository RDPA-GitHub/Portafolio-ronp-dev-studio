import { pdfString } from '../../flow-diagram/lib/exporters';
import type { Projection, SheetSize } from './model';

/*
 * Plano técnico: una sola descripción de la hoja (en mm, y hacia abajo) que se dibuja igual en SVG
 * (vista previa), en PDF vectorial (marco, cajetín, cotas y textos; las vistas como imagen) y en PNG.
 *
 * Disposición ISO 5456-2: en primer diedro (E) la vista superior va DEBAJO de la frontal y la vista
 * lateral derecha a la IZQUIERDA; en tercer diedro (A) la superior va arriba y la derecha a la derecha.
 */

export type ViewKey = 'front' | 'top' | 'right' | 'iso';
export const VIEW_KEYS: readonly ViewKey[] = ['front', 'top', 'right', 'iso'];

export interface ViewImage {
  /** Tamaño real de la imagen en mm (incluye un pequeño margen alrededor de la pieza). */
  readonly widthMm: number;
  readonly heightMm: number;
}

export type Item =
  | { t: 'line'; x1: number; y1: number; x2: number; y2: number; w: number }
  | { t: 'rect'; x: number; y: number; w: number; h: number; lw: number }
  | { t: 'poly'; points: readonly [number, number][]; fill: boolean; lw: number }
  | { t: 'circle'; cx: number; cy: number; r: number; lw: number }
  | {
      t: 'text';
      x: number;
      y: number;
      size: number;
      text: string;
      anchor: 'start' | 'middle' | 'end';
      bold?: boolean;
      vertical?: boolean;
    }
  | { t: 'image'; key: ViewKey; x: number; y: number; w: number; h: number };

export interface Layout {
  readonly width: number;
  readonly height: number;
  readonly scale: number;
  readonly scaleLabel: string;
  readonly items: readonly Item[];
}

export interface DrawingTexts {
  readonly labels: Readonly<
    Record<
      | 'title'
      | 'part'
      | 'material'
      | 'scale'
      | 'units'
      | 'author'
      | 'date'
      | 'number'
      | 'sheet'
      | 'projection'
      | 'mass',
      string
    >
  >;
  readonly views: Readonly<Record<ViewKey, string>>;
  readonly note: string;
}

export interface DrawingInput {
  readonly sheet: SheetSize;
  readonly projection: Projection;
  /** 0 = automática. */
  readonly scale: number;
  readonly dimensions: boolean;
  /** Tamaño de la pieza: X, Y, Z (mm). */
  readonly size: readonly [number, number, number];
  readonly views: Readonly<Partial<Record<ViewKey, ViewImage>>>;
  readonly title: string;
  readonly partName: string;
  readonly material: string;
  readonly mass: string;
  readonly author: string;
  readonly number: string;
  readonly date: string;
  readonly texts: DrawingTexts;
}

export const SHEETS: Readonly<Record<SheetSize, readonly [number, number]>> = {
  A4: [297, 210],
  A3: [420, 297],
};
export const STANDARD_SCALES: readonly number[] = [10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01];

export function scaleLabel(s: number): string {
  if (s >= 1) return `${Math.round(s * 100) / 100}:1`;
  return `1:${Math.round((1 / s) * 100) / 100}`;
}

const TB_W = 180;
const TB_H = 36;
const GAP = 24;

interface Cell {
  w: number;
  h: number;
}

/** Celdas 2×2 de la disposición según el diedro. */
function grid(input: DrawingInput, s: number) {
  const [dx, dy, dz] = input.size;
  const v = input.views;
  const img = (k: ViewKey, fallbackW: number, fallbackH: number): Cell => ({
    w: (v[k]?.widthMm ?? fallbackW) * s,
    h: (v[k]?.heightMm ?? fallbackH) * s,
  });
  const front = img('front', dx, dz);
  const top = img('top', dx, dy);
  const right = img('right', dy, dz);
  const first = input.projection === 'first';
  // [fila][columna]
  const cells: (ViewKey | null)[][] = first
    ? [
        ['right', 'front'],
        ['iso', 'top'],
      ]
    : [
        ['top', 'iso'],
        ['front', 'right'],
      ];
  const size: Partial<Record<ViewKey, Cell>> = { front, top, right };
  const colW = [0, 1].map((c) =>
    Math.max(...[0, 1].map((r) => (cells[r]![c] !== 'iso' ? (size[cells[r]![c]!]?.w ?? 0) : 0))),
  );
  const rowH = [0, 1].map((r) =>
    Math.max(...[0, 1].map((c) => (cells[r]![c] !== 'iso' ? (size[cells[r]![c]!]?.h ?? 0) : 0))),
  );
  return { cells, size, colW, rowH };
}

export function layoutDrawing(input: DrawingInput): Layout {
  const [W, H] = SHEETS[input.sheet];
  const frame = { x: 20, y: 10, w: W - 30, h: H - 20 };
  const area = { x: frame.x + 6, y: frame.y + 8, w: frame.w - 12, h: frame.h - TB_H - 14 };

  // Escala: la mayor estándar con la que caben las tres vistas ortogonales y espacio para las cotas.
  let s = input.scale > 0 ? input.scale : STANDARD_SCALES[STANDARD_SCALES.length - 1]!;
  if (input.scale <= 0) {
    for (const candidate of STANDARD_SCALES) {
      const g = grid(input, candidate);
      const minIso = 45;
      const width =
        g.colW[0]! + g.colW[1]! + GAP * 1.6 + (g.colW[0]! < minIso || g.colW[1]! < minIso ? 0 : 0);
      const height = g.rowH[0]! + g.rowH[1]! + GAP * 1.6;
      if (width <= area.w && height <= area.h) {
        s = candidate;
        break;
      }
    }
  }
  const g = grid(input, s);
  // La celda del isométrico necesita algo de espacio aunque la pieza sea plana.
  const isoCol = g.cells[0]!.includes('iso') ? g.cells[0]!.indexOf('iso') : g.cells[1]!.indexOf('iso');
  const isoRow = g.cells[0]!.includes('iso') ? 0 : 1;
  const colW = [...g.colW];
  const rowH = [...g.rowH];
  const totalW = colW[0]! + colW[1]! + GAP;
  const totalH = rowH[0]! + rowH[1]! + GAP;
  const ox = area.x + (area.w - totalW) / 2;
  const oy = area.y + (area.h - totalH) / 2;
  const cellX = (c: number) => (c === 0 ? ox : ox + colW[0]! + GAP);
  const cellY = (r: number) => (r === 0 ? oy : oy + rowH[0]! + GAP);

  const items: Item[] = [];
  // Marco.
  items.push({ t: 'rect', x: 5, y: 5, w: W - 10, h: H - 10, lw: 0.18 });
  items.push({ t: 'rect', x: frame.x, y: frame.y, w: frame.w, h: frame.h, lw: 0.7 });
  // Marcas de centrado.
  for (const [x1, y1, x2, y2] of [
    [W / 2, 5, W / 2, frame.y],
    [W / 2, H - 5, W / 2, frame.y + frame.h],
    [5, H / 2, frame.x, H / 2],
    [W - 5, H / 2, frame.x + frame.w, H / 2],
  ] as const)
    items.push({ t: 'line', x1, y1, x2, y2, w: 0.5 });

  const placed: Partial<Record<ViewKey, { x: number; y: number; w: number; h: number }>> = {};
  for (let r = 0; r < 2; r++)
    for (let c = 0; c < 2; c++) {
      const key = g.cells[r]?.[c];
      if (!key || key === 'iso') continue;
      const cell = g.size[key]!;
      const x = cellX(c) + (colW[c]! - cell.w) / 2;
      const y = cellY(r) + (rowH[r]! - cell.h) / 2;
      placed[key] = { x, y, w: cell.w, h: cell.h };
    }
  // Isométrico: ajustado a su celda libre (o a un mínimo razonable), sin superar la escala del plano.
  const isoImg = input.views.iso;
  if (isoImg && isoCol >= 0) {
    const cw = Math.max(colW[isoCol]!, 50);
    const ch = Math.max(rowH[isoRow]!, 40);
    const k = Math.min(s, (cw * 0.92) / isoImg.widthMm, (ch * 0.92) / isoImg.heightMm);
    const w = isoImg.widthMm * k;
    const h = isoImg.heightMm * k;
    placed.iso = {
      x: cellX(isoCol) + (colW[isoCol]! - w) / 2,
      y: cellY(isoRow) + (rowH[isoRow]! - h) / 2,
      w,
      h,
    };
  }
  for (const key of VIEW_KEYS) {
    const p = placed[key];
    if (!p) continue;
    items.push({ t: 'image', key, ...p });
    items.push({
      t: 'text',
      x: p.x + p.w / 2,
      y: p.y + p.h + 6,
      size: 2.5,
      text: input.texts.views[key],
      anchor: 'middle',
      bold: true,
    });
  }

  if (input.dimensions) {
    const [dx, dy, dz] = input.size;
    const body = (key: ViewKey, bw: number, bh: number) => {
      const p = placed[key];
      if (!p) return null;
      return { x: p.x + (p.w - bw * s) / 2, y: p.y + (p.h - bh * s) / 2, w: bw * s, h: bh * s };
    };
    const f = body('front', dx, dz);
    const tv = body('top', dx, dy);
    if (f) {
      hDim(items, f.x, f.x + f.w, f.y, f.y - 9, fmtMm(dx));
      vDim(items, f.y, f.y + f.h, f.x + f.w, f.x + f.w + 9, fmtMm(dz));
    }
    if (tv) vDim(items, tv.y, tv.y + tv.h, tv.x + tv.w, tv.x + tv.w + 9, fmtMm(dy));
  }

  titleBlock(items, input, frame, scaleLabel(s));
  // Nota general sobre el cajetín (no compite con las vistas ni lo invade).
  items.push({
    t: 'text',
    x: frame.x + frame.w - TB_W,
    y: frame.y + frame.h - TB_H - 2,
    size: 2.2,
    text: input.texts.note,
    anchor: 'start',
  });
  return { width: W, height: H, scale: s, scaleLabel: scaleLabel(s), items };
}

export const fmtMm = (v: number) => {
  const r = Math.round(v * 100) / 100;
  return Number.isInteger(r) ? String(r) : r.toFixed(r * 10 === Math.round(r * 10) ? 1 : 2);
};

const ARROW = 2.8;

function arrow(items: Item[], x: number, y: number, dx: number, dy: number) {
  const nx = -dy;
  const ny = dx;
  items.push({
    t: 'poly',
    points: [
      [x, y],
      [x - dx * ARROW + nx * 0.6, y - dy * ARROW + ny * 0.6],
      [x - dx * ARROW - nx * 0.6, y - dy * ARROW - ny * 0.6],
    ],
    fill: true,
    lw: 0.1,
  });
}

/** Cota horizontal: líneas de referencia desde la pieza (y0) hasta la línea de cota (y). */
function hDim(items: Item[], x1: number, x2: number, y0: number, y: number, text: string) {
  const dir = y < y0 ? -1 : 1;
  items.push({ t: 'line', x1, y1: y0 - dir * 1, x2: x1, y2: y + dir * 2, w: 0.18 });
  items.push({ t: 'line', x1: x2, y1: y0 - dir * 1, x2, y2: y + dir * 2, w: 0.18 });
  items.push({ t: 'line', x1, y1: y, x2, y2: y, w: 0.18 });
  arrow(items, x1, y, -1, 0);
  arrow(items, x2, y, 1, 0);
  items.push({ t: 'text', x: (x1 + x2) / 2, y: y - 1.2, size: 3.5, text, anchor: 'middle' });
}

function vDim(items: Item[], y1: number, y2: number, x0: number, x: number, text: string) {
  items.push({ t: 'line', x1: x0 + 1, y1, x2: x + 2, y2: y1, w: 0.18 });
  items.push({ t: 'line', x1: x0 + 1, y1: y2, x2: x + 2, y2: y2, w: 0.18 });
  items.push({ t: 'line', x1: x, y1, x2: x, y2: y2, w: 0.18 });
  arrow(items, x, y1, 0, -1);
  arrow(items, x, y2, 0, 1);
  items.push({ t: 'text', x: x - 1.2, y: (y1 + y2) / 2, size: 3.5, text, anchor: 'middle', vertical: true });
}

function titleBlock(
  items: Item[],
  input: DrawingInput,
  frame: { x: number; y: number; w: number; h: number },
  scale: string,
) {
  const L = input.texts.labels;
  const x0 = frame.x + frame.w - TB_W;
  const y0 = frame.y + frame.h - TB_H;
  const row = TB_H / 3;
  items.push({ t: 'rect', x: x0, y: y0, w: TB_W, h: TB_H, lw: 0.7 });
  const cell = (x: number, y: number, w: number, label: string, value: string, size = 3.2, bold = false) => {
    items.push({ t: 'rect', x, y, w, h: row, lw: 0.25 });
    items.push({ t: 'text', x: x + 1.5, y: y + 3, size: 1.8, text: label, anchor: 'start' });
    items.push({
      t: 'text',
      x: x + 1.5,
      y: y + row - 2.6,
      size,
      text: clip(value, w, size),
      anchor: 'start',
      bold,
    });
  };
  cell(x0, y0, 110, L.title, input.title, 4.2, true);
  cell(x0, y0 + row, 55, L.part, input.partName);
  cell(x0 + 55, y0 + row, 55, L.material, input.material);
  cell(x0, y0 + 2 * row, 37, L.author, input.author || '—');
  cell(x0 + 37, y0 + 2 * row, 36, L.date, input.date);
  cell(x0 + 73, y0 + 2 * row, 37, L.mass, input.mass);
  // Columna derecha.
  items.push({ t: 'rect', x: x0 + 110, y: y0, w: 70, h: row, lw: 0.25 });
  items.push({
    t: 'text',
    x: x0 + 145,
    y: y0 + 7,
    size: 3.6,
    text: 'RONP Dev Studio',
    anchor: 'middle',
    bold: true,
  });
  items.push({ t: 'text', x: x0 + 145, y: y0 + 10.6, size: 1.8, text: `${L.units}: mm`, anchor: 'middle' });
  cell(x0 + 110, y0 + row, 30, L.scale, scale, 3.6, true);
  items.push({ t: 'rect', x: x0 + 140, y: y0 + row, w: 40, h: row, lw: 0.25 });
  items.push({ t: 'text', x: x0 + 141.5, y: y0 + row + 3, size: 1.8, text: L.projection, anchor: 'start' });
  projectionSymbol(items, x0 + 160, y0 + row + 7.4, input.projection);
  cell(x0 + 110, y0 + 2 * row, 45, L.number, input.number || '—');
  cell(x0 + 155, y0 + 2 * row, 25, L.sheet, '1 / 1');
}

/** Símbolo ISO del diedro: cono truncado (trapecio) y su vista circular. */
function projectionSymbol(items: Item[], cx: number, cy: number, projection: Projection) {
  const big = 3.6;
  const small = 2;
  const len = 7;
  const first = projection === 'first';
  const tx = first ? cx - 9 : cx + 2;
  const circleX = first ? cx + 6 : cx - 6;
  items.push({
    t: 'poly',
    points: [
      [tx, cy - small],
      [tx + len, cy - big],
      [tx + len, cy + big],
      [tx, cy + small],
    ],
    fill: false,
    lw: 0.3,
  });
  items.push({ t: 'circle', cx: circleX, cy, r: big, lw: 0.3 });
  items.push({ t: 'circle', cx: circleX, cy, r: small, lw: 0.3 });
}

function clip(text: string, width: number, size: number): string {
  const max = Math.floor((width - 3) / (size * 0.55));
  return text.length > max ? text.slice(0, Math.max(1, max - 1)) + '…' : text;
}

/* ── PDF ─────────────────────────────────────────────────────────────────────────────────── */

export interface PdfImage {
  readonly jpeg: Uint8Array;
  readonly width: number;
  readonly height: number;
}

const n2 = (v: number) => (Math.round(v * 1000) / 1000).toString();
const PT = 72 / 25.4;

/** PDF de una página: vectorial (marco, cajetín, cotas, textos) con las vistas como imágenes JPEG. */
export function drawingPdf(
  layout: Layout,
  images: Partial<Record<ViewKey, PdfImage>>,
  title: string,
): Uint8Array {
  const ops: string[] = [
    `${n2(PT)} 0 0 ${n2(-PT)} 0 ${n2(layout.height * PT)} cm`,
    '0 0 0 RG 0 0 0 rg 1 J 1 j',
  ];
  const used: ViewKey[] = [];
  for (const it of layout.items) {
    switch (it.t) {
      case 'line':
        ops.push(`${n2(it.w)} w ${n2(it.x1)} ${n2(it.y1)} m ${n2(it.x2)} ${n2(it.y2)} l S`);
        break;
      case 'rect':
        ops.push(`${n2(it.lw)} w ${n2(it.x)} ${n2(it.y)} ${n2(it.w)} ${n2(it.h)} re S`);
        break;
      case 'poly': {
        const [first, ...rest] = it.points;
        if (!first) break;
        ops.push(
          `${n2(it.lw)} w ${n2(first[0])} ${n2(first[1])} m ${rest.map(([x, y]) => `${n2(x)} ${n2(y)} l`).join(' ')} h ${it.fill ? 'B' : 'S'}`,
        );
        break;
      }
      case 'circle': {
        // Cuatro curvas de Bézier.
        const k = 0.5523 * it.r;
        const { cx, cy, r } = it;
        ops.push(
          `${n2(it.lw)} w ${n2(cx + r)} ${n2(cy)} m ${n2(cx + r)} ${n2(cy + k)} ${n2(cx + k)} ${n2(cy + r)} ${n2(cx)} ${n2(cy + r)} c ` +
            `${n2(cx - k)} ${n2(cy + r)} ${n2(cx - r)} ${n2(cy + k)} ${n2(cx - r)} ${n2(cy)} c ` +
            `${n2(cx - r)} ${n2(cy - k)} ${n2(cx - k)} ${n2(cy - r)} ${n2(cx)} ${n2(cy - r)} c ` +
            `${n2(cx + k)} ${n2(cy - r)} ${n2(cx + r)} ${n2(cy - k)} ${n2(cx + r)} ${n2(cy)} c S`,
        );
        break;
      }
      case 'text': {
        const width = it.text.length * it.size * 0.5;
        const shift = it.anchor === 'middle' ? width / 2 : it.anchor === 'end' ? width : 0;
        const font = it.bold ? 'F2' : 'F1';
        const tm = it.vertical
          ? `0 -1 -1 0 ${n2(it.x)} ${n2(it.y + shift)}`
          : `1 0 0 -1 ${n2(it.x - shift)} ${n2(it.y)}`;
        ops.push(`BT /${font} ${n2(it.size * 1.38)} Tf ${tm} Tm ${pdfString(it.text)} Tj ET`);
        break;
      }
      case 'image':
        if (!images[it.key]) break;
        if (!used.includes(it.key)) used.push(it.key);
        ops.push(
          `q ${n2(it.w)} 0 0 ${n2(-it.h)} ${n2(it.x)} ${n2(it.y + it.h)} cm /Im${VIEW_KEYS.indexOf(it.key)} Do Q`,
        );
        break;
    }
  }
  const content = ops.join('\n');
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let size = 0;
  const push = (data: string | Uint8Array) => {
    const bytes = typeof data === 'string' ? enc.encode(data) : data;
    chunks.push(bytes);
    size += bytes.length;
  };
  const obj = (num: number, body: string | (() => void)) => {
    offsets[num] = size;
    push(`${num} 0 obj\n`);
    if (typeof body === 'string') push(body);
    else body();
    push('\nendobj\n');
  };
  push('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  const imageObjs = used.map((key, i) => ({ key, num: 7 + i }));
  const xobjects = imageObjs.map(({ key, num }) => `/Im${VIEW_KEYS.indexOf(key)} ${num} 0 R`).join(' ');
  const W = n2(layout.width * PT);
  const H = n2(layout.height * PT);
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(
    3,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> /XObject << ${xobjects} >> >> >>`,
  );
  obj(4, `<< /Length ${enc.encode(content).length} >>\nstream\n${content}\nendstream`);
  obj(5, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  obj(6, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  for (const { key, num } of imageObjs) {
    const img = images[key]!;
    obj(num, () => {
      push(
        `<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.jpeg.length} >>\nstream\n`,
      );
      push(img.jpeg);
      push('\nendstream');
    });
  }
  const infoNum = 7 + imageObjs.length;
  obj(infoNum, `<< /Title ${pdfString(title)} /Producer (RONP Dev Studio) >>`);
  const xref = size;
  const count = infoNum + 1;
  let table = `xref\n0 ${count}\n0000000000 65535 f \n`;
  for (let i = 1; i < count; i++) table += `${String(offsets[i] ?? 0).padStart(10, '0')} 00000 n \n`;
  push(`${table}trailer\n<< /Size ${count} /Root 1 0 R /Info ${infoNum} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  const out = new Uint8Array(size);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

/* ── PNG (lienzo 2D) ─────────────────────────────────────────────────────────────────────── */

export function drawLayoutToCanvas(
  layout: Layout,
  images: Partial<Record<ViewKey, CanvasImageSource>>,
  pxPerMm: number,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(layout.width * pxPerMm);
  canvas.height = Math.round(layout.height * pxPerMm);
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.scale(pxPerMm, pxPerMm);
  ctx.strokeStyle = '#000';
  ctx.fillStyle = '#000';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const it of layout.items) {
    switch (it.t) {
      case 'line':
        ctx.lineWidth = it.w;
        ctx.beginPath();
        ctx.moveTo(it.x1, it.y1);
        ctx.lineTo(it.x2, it.y2);
        ctx.stroke();
        break;
      case 'rect':
        ctx.lineWidth = it.lw;
        ctx.strokeRect(it.x, it.y, it.w, it.h);
        break;
      case 'poly':
        ctx.lineWidth = it.lw;
        ctx.beginPath();
        it.points.forEach(([x, y], i) => {
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        });
        ctx.closePath();
        if (it.fill) ctx.fill();
        ctx.stroke();
        break;
      case 'circle':
        ctx.lineWidth = it.lw;
        ctx.beginPath();
        ctx.arc(it.cx, it.cy, it.r, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'text':
        ctx.save();
        ctx.font = `${it.bold ? 700 : 400} ${it.size * 1.38}px Helvetica, Arial, sans-serif`;
        ctx.textAlign = it.anchor === 'middle' ? 'center' : it.anchor === 'end' ? 'right' : 'left';
        ctx.translate(it.x, it.y);
        if (it.vertical) ctx.rotate(-Math.PI / 2);
        ctx.fillText(it.text, 0, 0);
        ctx.restore();
        break;
      case 'image': {
        const img = images[it.key];
        if (img) ctx.drawImage(img, it.x, it.y, it.w, it.h);
        break;
      }
    }
  }
  return canvas;
}

export function dataUrlBytes(url: string): Uint8Array {
  const base64 = url.slice(url.indexOf(',') + 1);
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
