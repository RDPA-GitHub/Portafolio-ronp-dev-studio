import { createZip } from '../../flow-diagram/lib/zip';
import type { IndexedMesh } from './kernel';
import type { Vec3 } from './model';

/*
 * Exportaciones sin librerías, a partir de mallas indexadas (topología cerrada de Manifold):
 *   - STL binario (lo aceptan todos los laminadores);
 *   - 3MF (recomendado para imprimir: unidades, colores, varios objetos y sus posiciones);
 *   - OBJ (otros programas 3D).
 */

export interface ExportItem {
  readonly name: string;
  readonly mesh: IndexedMesh;
  /** Color #rrggbb (3MF). */
  readonly color: string;
  /** Transformaciones de cada copia (ensamblaje). Sin copias = una, sin transformar. */
  readonly transforms?: readonly Mat4[];
}

/** Matriz 4×4 en orden por columnas (como three.js). */
export type Mat4 = readonly number[];

const DEG = Math.PI / 180;

/** Matriz de una ubicación: rotación de Euler extrínseca X→Y→Z (grados) y traslación. */
export function placementMatrix(position: Vec3, rotation: Vec3): Mat4 {
  const [a, b, c] = rotation.map((d) => d * DEG) as [number, number, number];
  const ca = Math.cos(a);
  const sa = Math.sin(a);
  const cb = Math.cos(b);
  const sb = Math.sin(b);
  const cc = Math.cos(c);
  const sc = Math.sin(c);
  // R = Rz(c) · Ry(b) · Rx(a)
  const r00 = cc * cb;
  const r01 = cc * sb * sa - sc * ca;
  const r02 = cc * sb * ca + sc * sa;
  const r10 = sc * cb;
  const r11 = sc * sb * sa + cc * ca;
  const r12 = sc * sb * ca - cc * sa;
  const r20 = -sb;
  const r21 = cb * sa;
  const r22 = cb * ca;
  return [r00, r10, r20, 0, r01, r11, r21, 0, r02, r12, r22, 0, position[0], position[1], position[2], 1];
}

export function transformPoint(m: Mat4, x: number, y: number, z: number): Vec3 {
  return [
    m[0]! * x + m[4]! * y + m[8]! * z + m[12]!,
    m[1]! * x + m[5]! * y + m[9]! * z + m[13]!,
    m[2]! * x + m[6]! * y + m[10]! * z + m[14]!,
  ];
}

const IDENTITY: Mat4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const copies = (item: ExportItem) => (item.transforms?.length ? item.transforms : [IDENTITY]);

export function countTriangles(items: readonly ExportItem[]): number {
  return items.reduce((n, item) => n + (item.mesh.triangles.length / 3) * copies(item).length, 0);
}

/** STL binario: cabecera de 80 bytes, número de triángulos y 50 bytes por triángulo. */
export function toStl(items: readonly ExportItem[], header = 'RONP Dev Studio - Modelado 3D'): Uint8Array {
  const total = countTriangles(items);
  const buffer = new ArrayBuffer(84 + total * 50);
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < Math.min(80, header.length); i++) bytes[i] = header.charCodeAt(i) & 0x7f;
  view.setUint32(80, total, true);
  let o = 84;
  for (const item of items) {
    const { vertices: v, triangles: t } = item.mesh;
    for (const m of copies(item)) {
      for (let i = 0; i < t.length; i += 3) {
        const a = transformPoint(m, v[t[i]! * 3]!, v[t[i]! * 3 + 1]!, v[t[i]! * 3 + 2]!);
        const b = transformPoint(m, v[t[i + 1]! * 3]!, v[t[i + 1]! * 3 + 1]!, v[t[i + 1]! * 3 + 2]!);
        const c = transformPoint(m, v[t[i + 2]! * 3]!, v[t[i + 2]! * 3 + 1]!, v[t[i + 2]! * 3 + 2]!);
        const ux = b[0] - a[0];
        const uy = b[1] - a[1];
        const uz = b[2] - a[2];
        const wx = c[0] - a[0];
        const wy = c[1] - a[1];
        const wz = c[2] - a[2];
        let nx = uy * wz - uz * wy;
        let ny = uz * wx - ux * wz;
        let nz = ux * wy - uy * wx;
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;
        for (const value of [nx, ny, nz, ...a, ...b, ...c]) {
          view.setFloat32(o, value, true);
          o += 4;
        }
        view.setUint16(o, 0, true);
        o += 2;
      }
    }
  }
  return bytes;
}

const fmt = (n: number) => {
  const r = Math.round(n * 1e5) / 1e5;
  return Object.is(r, -0) ? '0' : String(r);
};

const xml = (s: string) =>
  s.replace(
    /[<>&"']/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]!,
  );

/** 3MF: un objeto por pieza (malla indexada) y un elemento de construcción por copia. */
export function to3mf(items: readonly ExportItem[], title: string): Uint8Array {
  const parts: string[] = [];
  const build: string[] = [];
  const colors = items.map((i) => `<base name="${xml(i.name)}" displaycolor="${i.color.toUpperCase()}FF"/>`);
  items.forEach((item, index) => {
    const id = index + 2;
    const { vertices: v, triangles: t } = item.mesh;
    const vs: string[] = [];
    for (let i = 0; i < v.length; i += 3)
      vs.push(`<vertex x="${fmt(v[i]!)}" y="${fmt(v[i + 1]!)}" z="${fmt(v[i + 2]!)}"/>`);
    const ts: string[] = [];
    for (let i = 0; i < t.length; i += 3)
      ts.push(`<triangle v1="${t[i]}" v2="${t[i + 1]}" v3="${t[i + 2]}"/>`);
    parts.push(
      `<object id="${id}" type="model" name="${xml(item.name)}" pid="1" pindex="${index}"><mesh><vertices>${vs.join('')}</vertices><triangles>${ts.join('')}</triangles></mesh></object>`,
    );
    for (const m of copies(item)) {
      // 3MF usa vectores fila: «m00 m01 m02 m10 m11 m12 m20 m21 m22 m30 m31 m32» = columnas de nuestra matriz.
      const tr = [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10], m[12], m[13], m[14]]
        .map((n) => fmt(n!))
        .join(' ');
      build.push(`<item objectid="${id}" transform="${tr}"/>`);
    }
  });
  const model =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<model unit="millimeter" xml:lang="es-CL" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">` +
    `<metadata name="Title">${xml(title)}</metadata><metadata name="Application">RONP Dev Studio</metadata>` +
    `<resources><basematerials id="1">${colors.join('')}</basematerials>${parts.join('')}</resources>` +
    `<build>${build.join('')}</build></model>`;
  const enc = new TextEncoder();
  return createZip([
    {
      name: '[Content_Types].xml',
      data: enc.encode(
        '<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>',
      ),
    },
    {
      name: '_rels/.rels',
      data: enc.encode(
        '<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>',
      ),
    },
    { name: '3D/3dmodel.model', data: enc.encode(model) },
  ]);
}

/** OBJ de texto: un objeto por copia, índices desde 1. */
export function toObj(items: readonly ExportItem[], title: string): string {
  const out: string[] = [`# ${title}`, '# RONP Dev Studio - Modelado 3D (mm)'];
  let base = 1;
  for (const item of items) {
    const { vertices: v, triangles: t } = item.mesh;
    copies(item).forEach((m, k) => {
      out.push(`o ${item.name.replace(/\s+/g, '_')}${copies(item).length > 1 ? `_${k + 1}` : ''}`);
      for (let i = 0; i < v.length; i += 3) {
        const p = transformPoint(m, v[i]!, v[i + 1]!, v[i + 2]!);
        out.push(`v ${fmt(p[0])} ${fmt(p[1])} ${fmt(p[2])}`);
      }
      for (let i = 0; i < t.length; i += 3)
        out.push(`f ${t[i]! + base} ${t[i + 1]! + base} ${t[i + 2]! + base}`);
      base += v.length / 3;
    });
  }
  return out.join('\n') + '\n';
}

/** CSV con separador «;» y BOM (abre bien en Excel en español). */
export function toCsv(rows: readonly (readonly (string | number)[])[]): string {
  const cell = (v: string | number) => {
    const s = String(v);
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return '﻿' + rows.map((r) => r.map(cell).join(';')).join('\r\n') + '\r\n';
}

export function fileBase(name: string, fallback = 'modelo-3d'): string {
  const base = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base || fallback;
}

export function download(data: string | Blob | Uint8Array, fileName: string, type: string): void {
  const part: BlobPart = data instanceof Uint8Array ? new Uint8Array(data) : data;
  const url = URL.createObjectURL(new Blob([part], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 4000);
}
