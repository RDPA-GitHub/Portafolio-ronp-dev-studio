import Module, { type ManifoldToplevel } from 'manifold-3d';
import { beforeAll, describe, expect, it } from 'vitest';
import { CadKernel, type PartMesh } from '../../src/features/apps/tools/cad-3d/lib/kernel';
import { blankDocument, parseDocument } from '../../src/features/apps/tools/cad-3d/lib/document';
import {
  newFeature,
  newPart,
  newShape,
  type EdgeRef,
  type FaceRef,
  type Feature,
  type Vec3,
} from '../../src/features/apps/tools/cad-3d/lib/model';
import {
  buildGuides,
  nearestSnap,
  projectAt,
  tangentPoints,
} from '../../src/features/apps/tools/cad-3d/lib/guides';
import { originPlacement, placementOnPlane } from '../../src/features/apps/tools/cad-3d/lib/planes';

let wasm: ManifoldToplevel;
let k: CadKernel;

beforeAll(async () => {
  // Como en cad-3d-kernel.test.ts: en jsdom el binario se entrega leído del disco.
  const nodeFs = 'node:fs';
  const nodeModule = 'node:module';
  const { readFileSync } = (await import(/* @vite-ignore */ nodeFs)) as {
    readFileSync: (p: string) => Uint8Array;
  };
  const { createRequire } = (await import(/* @vite-ignore */ nodeModule)) as {
    createRequire: (u: string) => { resolve: (id: string) => string };
  };
  const path = createRequire(import.meta.url).resolve('manifold-3d/manifold.wasm');
  const init = Module as unknown as (o: { wasmBinary: Uint8Array }) => Promise<ManifoldToplevel>;
  wasm = await init({ wasmBinary: readFileSync(path) });
  wasm.setup();
  k = new CadKernel(wasm);
}, 60_000);

const mesh = (...features: Feature[]) => k.partMesh(newPart('Pieza', 'pla', features), 'high');
const box = (params: Feature['params'] = {}) =>
  newFeature('box', 'Caja', { params: { ...newFeature('box', 'x').params, ...params } });
const near = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.6;
const edgeAt = (m: PartMesh, p: Vec3): EdgeRef => {
  const e = m.pick.edges.find((x) => near(x.p, p));
  if (!e) throw new Error(`sin arista en ${p.join()}: ${m.pick.edges.map((x) => x.p.join()).join(' | ')}`);
  return e;
};
const mod = (kind: Feature['kind'], params: Feature['params'], refs: Partial<Feature>) =>
  newFeature(kind, kind, { params, ...refs });
const top: FaceRef = { p: [0, 0, 20], n: [0, 0, 1] };
const V = 24000; // caja 40 × 30 × 20

describe('Modelado 3D · aristas y caras', () => {
  it('una caja tiene 6 caras planas y 12 aristas; un agujero suma dos aristas circulares', () => {
    const b = mesh(box());
    expect(b.pick.planar).toHaveLength(6);
    expect(b.pick.edges).toHaveLength(12);
    const h = mesh(box(), newFeature('hole', 'T', { position: [0, 0, 20] }));
    expect(h.pick.edges).toHaveLength(14);
    expect([...h.pick.planar].filter((x) => !x)).toHaveLength(1);
    expect([...h.pick.closed].filter(Boolean)).toHaveLength(2);
  });

  it('chaflán en una arista: quita el prisma exacto', () => {
    const e = edgeAt(mesh(box()), [0, -15, 20]);
    const m = mesh(box(), mod('chamfer', { distance: 3 }, { edges: [e] }));
    expect(m.issues).toEqual({});
    expect(m.stats.volume).toBeCloseTo(V - (9 / 2) * 40, 3);
    expect(m.stats.genus).toBe(0);
  });

  it('redondeo en una arista y en las doce (con esquinas esféricas)', () => {
    const all = mesh(box()).pick.edges;
    const r = 3;
    const corner = 1 - Math.PI / 4;
    const one = mesh(box(), mod('fillet', { radius: r }, { edges: [edgeAt(mesh(box()), [0, -15, 20])] }));
    expect(one.issues).toEqual({});
    expect(one.stats.volume / (V - corner * r * r * 40)).toBeCloseTo(1, 4);
    const m = mesh(box(), mod('fillet', { radius: r }, { edges: all }));
    expect(m.issues).toEqual({});
    // Volumen de una caja con todas las aristas redondeadas (fórmula de Steiner).
    const [a, b, c] = [40 - 2 * r, 30 - 2 * r, 20 - 2 * r];
    const exact =
      a * b * c +
      2 * r * (a * b + b * c + c * a) +
      Math.PI * r * r * (a + b + c) +
      (4 / 3) * Math.PI * r ** 3;
    expect(m.stats.volume / exact).toBeCloseTo(1, 3);
    expect(m.stats.genus).toBe(0);
  });

  it('la boca de un agujero se achaflana entera y un rincón se rellena', () => {
    const hole = newFeature('hole', 'T', {
      position: [0, 0, 20],
      params: { ...newFeature('hole', 'x').params, size: 'custom', diameter: 10 },
    });
    const base = mesh(box(), hole);
    const ring = base.pick.edges.find((e, i) => base.pick.closed[i] && e.p[2] === 20)!;
    const m = mesh(box(), hole, mod('chamfer', { distance: 1 }, { edges: [ring] }));
    expect(m.issues).toEqual({});
    expect(base.stats.volume - m.stats.volume).toBeCloseTo(Math.PI * (5 + 1 / 3), 1);

    const step = newFeature('box', 'B', {
      position: [0, 0, 20],
      params: { ...box().params, width: 20, depth: 30, height: 10 },
    });
    const s = mesh(box(), step);
    const inner = edgeAt(s, [10, 0, 20]);
    const f = mesh(box(), step, mod('fillet', { radius: 4 }, { edges: [inner] }));
    expect(f.issues).toEqual({});
    expect((f.stats.volume - s.stats.volume) / ((1 - Math.PI / 4) * 16 * 30)).toBeCloseTo(1, 2);
  });

  it('la referencia sigue a la arista cuando cambia la medida de la pieza', () => {
    const e = edgeAt(mesh(box()), [0, -15, 20]);
    const m = mesh(box({ height: 50, width: 80 }), mod('chamfer', { distance: 3 }, { edges: [e] }));
    expect(m.issues).toEqual({});
    expect(m.stats.volume).toBeCloseTo(80 * 30 * 50 - 4.5 * 80, 2);
  });

  it('una medida que no cabe se avisa y no rompe la pieza', () => {
    const e = edgeAt(mesh(box()), [0, -15, 20]);
    const c = mod('fillet', { radius: 35 }, { edges: [e] });
    const none = mod('chamfer', { distance: 1 }, { edges: [] });
    const m = mesh(box(), c, none);
    expect(m.issues[c.id]).toBe('size');
    expect(m.issues[none.id]).toBe('refMissing');
    expect(m.stats.volume).toBeCloseTo(V, 3);
  });

  it('vaciado con la cara superior abierta y cerrado', () => {
    const open = mesh(box(), mod('shell', { wall: 2 }, { faces: [top] }));
    expect(open.issues).toEqual({});
    expect(open.stats.volume).toBeCloseTo(V - 36 * 26 * 18, 2);
    const closed = mesh(box(), mod('shell', { wall: 2 }, { faces: [] }));
    expect(closed.stats.volume).toBeCloseTo(V - 36 * 26 * 16, 2);
  });

  it('vaciado de una pieza con chaflán y agujero: deja pared alrededor del agujero', () => {
    const e = edgeAt(mesh(box()), [0, -15, 20]);
    const hole = newFeature('hole', 'T', {
      position: [5, 2, 20],
      params: { ...newFeature('hole', 'x').params, size: 'custom', diameter: 6 },
    });
    const features = [box(), mod('chamfer', { distance: 4 }, { edges: [e] }), hole];
    const before = mesh(...features).stats.volume;
    const m = mesh(...features, mod('shell', { wall: 2 }, { faces: [{ ...top, p: [-10, 5, 20] }] }));
    expect(m.issues).toEqual({});
    expect(m.stats.volume).toBeLessThan(before * 0.5);
    expect(m.stats.genus).toBe(1);
    // Una pared más gruesa que media pieza no cabe.
    const fat = mod('shell', { wall: 16 }, { faces: [top] });
    expect(mesh(box(), fat).issues[fat.id]).toBe('size');
  });

  it('mover una cara estira la pieza, y la pared de un agujero cambia su diámetro', () => {
    const up = mesh(box(), mod('moveFace', { shift: 5 }, { faces: [top] }));
    expect(up.issues).toEqual({});
    expect(up.stats.volume).toBeCloseTo(40 * 30 * 25, 3);
    const down = mesh(box(), mod('moveFace', { shift: -5 }, { faces: [top] }));
    expect(down.stats.volume).toBeCloseTo(40 * 30 * 15, 3);
    // Junto a un redondeo las paredes no se prolongan: se extruye la cara.
    const e = edgeAt(mesh(box()), [0, -15, 20]);
    const f = mod('fillet', { radius: 3 }, { edges: [e] });
    const g = mesh(box(), f, mod('moveFace', { shift: 4 }, { faces: [{ ...top, p: [0, 5, 20] }] }));
    expect(g.issues).toEqual({});
    expect(g.stats.bbox?.max[2]).toBeCloseTo(24, 4);
  });
});

describe('Modelado 3D · guías del croquis', () => {
  it('proyecta centros, bordes de la cara y da puntos de tangencia', () => {
    const hole = newFeature('hole', 'T', { position: [5, 2, 20] });
    const face = placementOnPlane([0, 0, 20], [0, 0, 1]);
    const g = buildGuides(mesh(box(), hole).pick, face);
    const center = nearestSnap([5.2, 1.9], 1, g.points);
    expect(center?.kind).toBe('center');
    expect(center?.p[0]).toBeCloseTo(5, 2);
    expect(nearestSnap([19.8, 14.9], 1, g.points)?.p).toEqual([20, 15]);
    expect(projectAt(g, [5 + g.circles[0]!.r, 2], 0.5)?.type).toBe('circle');
    const border = projectAt(g, [20, 3], 0.5);
    expect(border?.type === 'poly' && border.points).toHaveLength(4);
    for (const p of tangentPoints([20, 0], { c: [0, 0], r: 10 })) {
      expect(Math.hypot(...p)).toBeCloseTo(10, 6);
      expect(p[0] * (p[0] - 20) + p[1] * p[1]).toBeCloseTo(0, 6);
    }
  });
});

describe('Modelado 3D · zonas del croquis y nervio (pieza del tutorial)', () => {
  const xz = originPlacement('xz');
  const ring = { shapes: [newShape('circle', { r: 20 }), newShape('circle', { r: 12 })] };

  it('dos círculos concéntricos dan dos zonas y se extruye solo el anillo', () => {
    const zones = k.regions(ring, 'high');
    expect(zones).toHaveLength(2);
    const outer = zones.find((z) => Math.hypot(...z.p) > 12)!;
    const f = newFeature('extrude', 'E', {
      ...xz,
      profile: ring,
      sketch: { name: 'C' },
      regions: [outer.p],
      params: { ...newFeature('extrude', 'x').params, depth: 10, symmetric: true },
    });
    const m = mesh(f);
    expect(m.issues).toEqual({});
    expect(m.stats.volume / (Math.PI * (400 - 144) * 10)).toBeCloseTo(1, 2);
    expect(m.stats.genus).toBe(1);
  });

  it('un nervio va de la línea a la pieza; sin apoyo se avisa', () => {
    const base = box({ width: 40, depth: 10, height: 5 });
    const wall = newFeature('box', 'P', {
      position: [-17.5, 0, 5],
      params: { ...box().params, width: 5, depth: 10, height: 20 },
    });
    const line = (x: number, y: number, dx: number, dy: number) => ({
      shapes: [
        newShape('poly', {
          x,
          y,
          points: [
            [0, 0],
            [dx, dy],
          ],
        }),
      ],
    });
    // Escuadra desde lo alto de la pared (−15, 25) hasta la base (15, 5).
    const rib = newFeature('rib', 'N', { ...xz, profile: line(-15, 25, 30, -20), params: { thickness: 4 } });
    const m = mesh(base, wall, rib);
    expect(m.issues).toEqual({});
    expect(m.stats.volume).toBeCloseTo(40 * 10 * 5 + 5 * 10 * 20 + (30 * 20 * 4) / 2, 1);
    const loose = newFeature('rib', 'N', { ...xz, profile: line(100, 0, 0, 30), params: { thickness: 4 } });
    expect(mesh(base, loose).issues[loose.id]).toBe('ribOpen');
  });

  it('aristas, caras y zonas sobreviven a guardar y abrir', () => {
    const e = edgeAt(mesh(box()), [0, -15, 20]);
    const doc = blankDocument('M', 'P');
    const features = [
      box(),
      mod('chamfer', { distance: 1 }, { edges: [e] }),
      mod('shell', { wall: 2 }, { faces: [top] }),
      newFeature('extrude', 'E', { regions: [[1, 2]] }),
    ];
    const raw = JSON.parse(JSON.stringify({ ...doc, parts: [{ ...doc.parts[0]!, features }] })) as unknown;
    const back = parseDocument(raw, 'x')!.parts[0]!.features;
    expect(back[1]!.edges).toEqual([e]);
    expect(back[2]!.faces).toEqual([top]);
    expect(back[3]!.regions).toEqual([[1, 2]]);
  });
});
