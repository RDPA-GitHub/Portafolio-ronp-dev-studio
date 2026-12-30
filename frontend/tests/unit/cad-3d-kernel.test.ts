import Module, { type ManifoldToplevel } from 'manifold-3d';
import { beforeAll, describe, expect, it } from 'vitest';
import { CadKernel } from '../../src/features/apps/tools/cad-3d/lib/kernel';
import {
  newFeature,
  newPart,
  newShape,
  type Feature,
  type Part,
} from '../../src/features/apps/tools/cad-3d/lib/model';
import { originPlacement, placementOnPlane } from '../../src/features/apps/tools/cad-3d/lib/planes';
import { gearContour, signedArea } from '../../src/features/apps/tools/cad-3d/lib/sketch';

let wasm: ManifoldToplevel;

beforeAll(async () => {
  // En jsdom, Emscripten se cree en un navegador: se le entrega el binario leído del disco.
  // Módulos de Node cargados sin tipos: el tsconfig del front solo incluye vite/client.
  const nodeFs = 'node:fs';
  const nodeModule = 'node:module';
  const { readFileSync } = (await import(/* @vite-ignore */ nodeFs)) as {
    readFileSync: (p: string) => Uint8Array;
  };
  const { createRequire } = (await import(/* @vite-ignore */ nodeModule)) as {
    createRequire: (u: string) => { resolve: (id: string) => string };
  };
  const wasmPath = createRequire(import.meta.url).resolve('manifold-3d/manifold.wasm');
  const init = Module as unknown as (o: { wasmBinary: Uint8Array }) => Promise<ManifoldToplevel>;
  wasm = await init({ wasmBinary: readFileSync(wasmPath) });
  wasm.setup();
}, 60_000);

const part = (features: Feature[]): Part => newPart('Pieza', 'pla', features);
const box = (patch: Partial<Feature> = {}) => newFeature('box', 'Caja', patch);
const hole = (patch: Partial<Feature> = {}) =>
  newFeature('hole', 'Taladro', {
    position: [0, 0, 20],
    params: { ...newFeature('hole', 'x').params, size: 'M4' },
    ...patch,
  });

describe('CAD 3D · núcleo geométrico (Manifold)', () => {
  it('una caja tiene el volumen exacto y su caja envolvente', () => {
    const k = new CadKernel(wasm);
    const mesh = k.partMesh(part([box()]), 'normal');
    expect(mesh.stats.volume).toBeCloseTo(40 * 30 * 20, 3);
    expect(mesh.stats.bbox?.min).toEqual([-20, -15, 0]);
    expect(mesh.stats.bbox?.max).toEqual([20, 15, 20]);
    expect(mesh.stats.centroid?.[2]).toBeCloseTo(10, 3);
    // 12 aristas vivas de la caja.
    expect(mesh.edges.length / 6).toBe(12);
    expect(mesh.positions.length).toBe(mesh.stats.triangles * 9);
    k.dispose();
  });

  it('un taladro pasante M4 resta un cilindro de Ø4,5 y los triángulos saben de qué operación son', () => {
    const k = new CadKernel(wasm);
    const b = box();
    const h = hole();
    const mesh = k.partMesh(part([b, h]), 'high');
    const cyl = Math.PI * 2.25 ** 2 * 20;
    expect(mesh.stats.volume).toBeLessThan(24000 - cyl * 0.98);
    expect(mesh.stats.volume).toBeGreaterThan(24000 - cyl * 1.02);
    const owners = new Set(Array.from(mesh.triFeature).map((i) => mesh.featureIds[i]));
    expect(owners).toEqual(new Set([b.id, h.id]));
    expect(mesh.issues).toEqual({});
    k.dispose();
  });

  it('marca operaciones sin efecto o inválidas sin romper la pieza', () => {
    const k = new CadKernel(wasm);
    const far = hole({ position: [500, 500, 20] });
    const bad = newFeature('linearPattern', 'Patrón', {
      params: { ...newFeature('linearPattern', 'x').params, source: 'nope' },
    });
    const mesh = k.partMesh(part([box(), far, bad]), 'draft');
    expect(mesh.issues[far.id]).toBe('noEffect');
    expect(mesh.issues[bad.id]).toBe('sourceMissing');
    expect(mesh.stats.volume).toBeCloseTo(24000, 3);
    k.dispose();
  });

  it('las operaciones suprimidas no cuentan', () => {
    const k = new CadKernel(wasm);
    const mesh = k.partMesh(part([box(), hole({ suppressed: true })]), 'draft');
    expect(mesh.stats.volume).toBeCloseTo(24000, 3);
    k.dispose();
  });

  it('patrón lineal 3×2 de taladros y patrón circular', () => {
    const k = new CadKernel(wasm);
    const plate = box({ params: { ...box().params, width: 100, depth: 60, height: 5 } });
    const h = hole({ position: [-30, -15, 5] });
    const lin = newFeature('linearPattern', 'Patrón', {
      params: {
        ...newFeature('linearPattern', 'x').params,
        source: h.id,
        count: 3,
        spacing: 30,
        count2: 2,
        spacing2: 30,
      },
    });
    const one = k.partMesh(part([plate, h]), 'normal').stats.volume;
    const six = k.partMesh(part([plate, h, lin]), 'normal').stats.volume;
    expect((30000 - six) / (30000 - one)).toBeCloseTo(6, 1);

    const disc = newFeature('cylinder', 'Disco', {
      params: { radius: 40, height: 5, shell: 0, openTop: true },
    });
    const hc = hole({ position: [30, 0, 5] });
    const circ = newFeature('circularPattern', 'Circular', {
      params: { ...newFeature('circularPattern', 'x').params, source: hc.id, count: 8 },
    });
    const d1 = k.partMesh(part([disc, hc]), 'normal').stats.volume;
    const d0 = k.partMesh(part([disc]), 'normal').stats.volume;
    const d8 = k.partMesh(part([disc, hc, circ]), 'normal').stats.volume;
    expect((d0 - d8) / (d0 - d1)).toBeCloseTo(8, 1);
    k.dispose();
  });

  it('extrusión de un croquis con ventana, revolución, vaciado y redondeos', () => {
    const k = new CadKernel(wasm);
    const ext = newFeature('extrude', 'Extrusión', {
      params: { depth: 10, symmetric: false, topScale: 100, twist: 0 },
      profile: { shapes: [newShape('rect', { w: 40, h: 20 }), newShape('circle', { op: 'cut', r: 5 })] },
    });
    const v = k.partMesh(part([ext]), 'high').stats.volume;
    expect(v).toBeCloseTo((800 - Math.PI * 25) * 10, -1);

    const rev = newFeature('revolve', 'Revolución', {
      params: { angle: 360 },
      profile: { shapes: [newShape('rect', { x: 15, y: 5, w: 10, h: 10 })] },
    });
    // Anillo: π(20² − 10²)·10, con el facetado de la calidad alta (< 0,2 %).
    const ring = Math.PI * 300 * 10;
    expect(Math.abs(k.partMesh(part([rev]), 'high').stats.volume - ring) / ring).toBeLessThan(0.002);

    const shell = box({ params: { ...box().params, shell: 2, openTop: true } });
    expect(k.partMesh(part([shell]), 'draft').stats.volume).toBeCloseTo(24000 - 36 * 26 * 18, 3);

    const rounded = box({ params: { ...box().params, edgeRadius: 4, edgeMode: 'all' } });
    const vr = k.partMesh(part([rounded]), 'normal').stats.volume;
    // Caja redondeada exacta: núcleo + 3 pares de losas + cuartos de cilindro + esfera.
    const [a, b, c, r] = [32, 22, 12, 4];
    const exact =
      a * b * c +
      2 * r * (a * b + a * c + b * c) +
      Math.PI * r * r * (a + b + c) +
      (4 / 3) * Math.PI * r ** 3;
    expect(Math.abs(vr - exact) / exact).toBeLessThan(0.003);
    k.dispose();
  });

  it('croquis sobre XZ, extrusión invertida, corte pasante y revolución desde un croquis', () => {
    const k = new CadKernel(wasm);
    const rect = (patch = {}) => newShape('rect', { w: 40, h: 20, ...patch });
    const bb = (features: Feature[]) => k.partMesh(part(features), 'normal').stats.bbox!;
    // Plano XZ (normal −Y): el perfil queda en X·Z y la extrusión avanza hacia −Y.
    const onXz = newFeature('extrude', 'E', {
      ...originPlacement('xz'),
      sketch: { name: 'Croquis 1' },
      params: { depth: 10 },
      profile: { shapes: [rect()] },
    });
    let b = bb([onXz]);
    expect(b.min.map((v) => Math.round(v))).toEqual([-20, -10, -10]);
    expect(b.max.map((v) => Math.round(v))).toEqual([20, 0, 10]);
    // Invertida: hacia +Y; simétrica: mitad a cada lado.
    b = bb([{ ...onXz, params: { ...onXz.params, flip: true } }]);
    expect([Math.round(b.min[1]), Math.round(b.max[1])]).toEqual([0, 10]);
    b = bb([{ ...onXz, params: { ...onXz.params, symmetric: true } }]);
    expect([Math.round(b.min[1]), Math.round(b.max[1])]).toEqual([-5, 5]);

    // «A través de todo» corta la caja entera aunque la distancia sea corta.
    const through = newFeature('extrude', 'Corte', {
      ...placementOnPlane([0, 0, 20], [0, 0, 1]),
      op: 'cut',
      sketch: { name: 'Croquis 2' },
      params: { depth: 1, extent: 'through', flip: true },
      profile: { shapes: [newShape('circle', { r: 5 })] },
    });
    const v = k.partMesh(part([box(), through]), 'high').stats.volume;
    expect(Math.abs(v - (24000 - Math.PI * 25 * 20)) / 24000).toBeLessThan(0.002);

    // Revolución de un croquis XY: gira alrededor del eje Y del croquis (anillo en el plano XZ).
    const rev = newFeature('revolve', 'R', {
      sketch: { name: 'Croquis 3' },
      params: { angle: 360 },
      profile: { shapes: [newShape('rect', { x: 15, y: 0, w: 10, h: 10 })] },
    });
    b = bb([rev]);
    expect([Math.round(b.min[1]), Math.round(b.max[1])]).toEqual([-5, 5]);
    expect(Math.round(b.max[0])).toBe(20);
    expect(Math.round(b.max[2])).toBe(20);
    k.dispose();
  });

  it('el engranaje de evolvente es un contorno válido y su volumen queda entre los círculos de fondo y exterior', () => {
    const params = { module: 2, teeth: 20, thickness: 8, pressureAngle: 20, bore: 0 };
    expect(signedArea(gearContour(params))).toBeGreaterThan(0);
    const k = new CadKernel(wasm);
    const v = k.partMesh(part([newFeature('gear', 'Engranaje', { params })]), 'normal').stats.volume;
    expect(v).toBeGreaterThan(Math.PI * 17.5 ** 2 * 8);
    expect(v).toBeLessThan(Math.PI * 22 ** 2 * 8);
    k.dispose();
  });

  it('la caché reutiliza los pasos: el mismo árbol devuelve la misma huella y renombrar no recalcula', () => {
    const k = new CadKernel(wasm);
    const p = part([box(), hole()]);
    const a = k.partMesh(p, 'normal');
    const size = k.cacheSize;
    const renamed = { ...p, features: p.features.map((f) => ({ ...f, name: f.name + ' bis' })) };
    const b = k.partMesh(renamed, 'normal');
    expect(b.key).toBe(a.key);
    expect(k.cacheSize).toBe(size);
    const edited = {
      ...p,
      features: [p.features[0]!, { ...p.features[1]!, position: [5, 0, 20] as [number, number, number] }],
    };
    expect(k.partMesh(edited, 'normal').key).not.toBe(a.key);
    k.dispose();
  });

  it('detecta interferencias entre componentes y exporta una malla indexada cerrada', () => {
    const k = new CadKernel(wasm);
    const p = part([box()]);
    const base = { partId: p.id, rotation: [0, 0, 0] as [number, number, number], hidden: false, name: 'x' };
    const motion = { type: 'none' as const, axis: 'z' as const, speed: 0, range: 0, phase: 0 };
    const found = k.interferences(
      [p],
      [
        { ...base, id: 'a', position: [0, 0, 0], motion },
        { ...base, id: 'b', position: [30, 0, 0], motion },
        { ...base, id: 'c', position: [200, 0, 0], motion },
      ],
      'draft',
    );
    expect(found).toHaveLength(1);
    expect(found[0]!.volume).toBeCloseTo(10 * 30 * 20, 3);
    const idx = k.indexedMesh(p, 'high');
    expect(idx.triangles.length).toBe(36);
    expect(idx.vertices.length).toBe(24);
    k.dispose();
  });
});
