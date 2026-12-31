import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it } from 'vitest';
import { blankDocument, parseDocument } from '../../src/features/apps/tools/cad-3d/lib/document';
import { DEAD_ZONE, sectorOf } from '../../src/features/apps/tools/cad-3d/lib/marking';
import { newFeature, newShape, openSketches } from '../../src/features/apps/tools/cad-3d/lib/model';
import {
  matchOriginPlane,
  originPlacement,
  placementOnPlane,
  sketchNormal,
  sketchToWorld,
} from '../../src/features/apps/tools/cad-3d/lib/planes';
import {
  applyDim,
  cleanDims,
  cloneProfile,
  dimKeys,
  dimValue,
  missingDims,
} from '../../src/features/apps/tools/cad-3d/lib/sketch';
import {
  applyDraft,
  cutFlip,
  extrudeManipulator,
  type FeatureDraft,
} from '../../src/features/apps/tools/cad-3d/lib/workflow';
import { CAD_TEXTS } from '../../src/features/apps/tools/cad-3d/texts';
import { memoryProjectsApi } from '../fakeServices';
import { renderApp } from '../renderApp';

const es = CAD_TEXTS.es;
const close = (a: readonly number[], b: readonly number[]) => {
  a.forEach((v, i) => {
    expect(v).toBeCloseTo(b[i] ?? NaN, 6);
  });
};

describe('Modelado 3D · croquis acotado', () => {
  it('cada figura tiene sus cotas y aplicarlas cambia la geometría', () => {
    const rect = newShape('rect', { w: 40, h: 20 });
    expect(dimKeys(rect)).toEqual(['w', 'h', 'x', 'y']);
    expect(dimValue(applyDim(rect, 'w', 55), 'w')).toBe(55);
    const circle = newShape('circle', { r: 5 });
    expect(dimValue(circle, 'd')).toBe(10);
    expect(applyDim(circle, 'd', 30).r).toBe(15);
    // Una cota negativa o nula no deja la figura sin tamaño.
    expect(applyDim(rect, 'h', 0).h).toBeGreaterThan(0);
  });

  it('las cotas de una polilínea estiran el tramo y arrastran los vértices siguientes', () => {
    const poly = newShape('poly', {
      x: 0,
      y: 0,
      points: [
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
      ],
    });
    expect(dimKeys(poly)).toEqual(['seg0', 'seg1', 'seg2', 'seg3', 'x', 'y']);
    const wide = applyDim(poly, 'seg0', 25);
    expect(dimValue(wide, 'seg0')).toBeCloseTo(25, 9);
    expect(wide.points[2]).toEqual([25, 10]);
    expect(wide.points[3]).toEqual([15, 10]);
    expect(wide.points[0]).toEqual([0, 0]);
  });

  it('cuenta las cotas que faltan y limpia las que ya no sirven', () => {
    const rect = newShape('rect');
    const dims = [
      { id: 'a', shape: rect.id, key: 'w' },
      { id: 'b', shape: rect.id, key: 'w' },
      { id: 'c', shape: rect.id, key: 'd' },
      { id: 'd', shape: 'otra', key: 'w' },
    ];
    const clean = cleanDims([rect], dims);
    expect(clean.map((d) => d.id)).toEqual(['a']);
    expect(missingDims([rect], clean)).toBe(3);
    expect(
      missingDims([rect], [...clean, ...['h', 'x', 'y'].map((key) => ({ id: key, shape: rect.id, key }))]),
    ).toBe(0);
  });

  it('duplicar un perfil le da ids nuevos y conserva sus cotas', () => {
    const rect = newShape('rect');
    const copy = cloneProfile({ shapes: [rect], dims: [{ id: 'k', shape: rect.id, key: 'w' }] });
    expect(copy.shapes[0]!.id).not.toBe(rect.id);
    expect(copy.dims).toHaveLength(1);
    expect(copy.dims![0]!.shape).toBe(copy.shapes[0]!.id);
  });

  it('las cotas y el croquis de origen sobreviven a guardar y abrir', () => {
    const doc = blankDocument('Modelo', 'Pieza 1');
    const rect = newShape('rect');
    const ext = newFeature('extrude', 'Extrusión 1', {
      profile: { shapes: [rect], dims: [{ id: 'k', shape: rect.id, key: 'w' }] },
      sketch: { name: 'Croquis 1' },
    });
    const part = doc.parts[0]!;
    const raw = JSON.parse(JSON.stringify({ ...doc, parts: [{ ...part, features: [ext] }] })) as unknown;
    const back = parseDocument(raw, 'x')!.parts[0]!.features[0]!;
    expect(back.sketch).toEqual({ name: 'Croquis 1' });
    expect(back.profile?.dims?.map((d) => d.key)).toEqual(['w']);
  });
});

describe('Modelado 3D · planos de croquis', () => {
  it('XY, XZ e YZ con sus normales y nombres', () => {
    expect(originPlacement('xy').rotation).toEqual([0, 0, 0]);
    expect(originPlacement('xz').rotation).toEqual([90, 0, 0]);
    expect(originPlacement('yz').rotation).toEqual([90, 0, 90]);
    close(sketchNormal(originPlacement('xz')), [0, -1, 0]);
    close(sketchNormal(originPlacement('yz')), [1, 0, 0]);
    for (const plane of ['xy', 'xz', 'yz'] as const)
      expect(matchOriginPlane(originPlacement(plane))).toBe(plane);
  });

  it('un croquis sobre una cara queda en ese plano y conserva las coordenadas de la pieza', () => {
    const top = placementOnPlane([7, -3, 12], [0, 0, 1]);
    close(top.position, [0, 0, 12]);
    close(sketchToWorld([7, -3], top), [7, -3, 12]);
    expect(matchOriginPlane(top)).toBeNull();
    const side = placementOnPlane([20, 4, 5], [1, 0, 0]);
    close(sketchNormal(side), [1, 0, 0]);
    close(sketchToWorld([0, 0], side), [20, 0, 0]);
  });
});

describe('Modelado 3D · extrusión desde un croquis', () => {
  const sketchDoc = () => {
    const doc = blankDocument('Modelo', 'Pieza 1');
    const sk = newFeature('sketch', 'Croquis 1', {
      profile: { shapes: [newShape('rect', { w: 40, h: 20 })] },
    });
    const part = { ...doc.parts[0]!, features: [sk] };
    return { doc: { ...doc, parts: [part] }, part, sk };
  };

  it('al aceptar, el croquis pasa a ser la extrusión y queda anidado', () => {
    const { doc, part, sk } = sketchDoc();
    expect(openSketches(part.features).map((f) => f.id)).toEqual([sk.id]);
    const draft: FeatureDraft = {
      kind: 'extrude',
      mode: 'create',
      targetId: sk.id,
      name: 'Extrusión 1',
      op: 'add',
      params: { depth: 15 },
      directionSet: false,
    };
    const f = applyDraft(doc, part.id, draft).parts[0]!.features[0]!;
    expect(f).toMatchObject({
      id: sk.id,
      kind: 'extrude',
      name: 'Extrusión 1',
      sketch: { name: 'Croquis 1' },
    });
    expect(f.params.depth).toBe(15);
    expect(f.params.extent).toBe('distance');
    expect(openSketches([f])).toHaveLength(0);
    // Editar solo cambia la operación; el croquis de origen sigue igual.
    const edited = applyDraft({ ...doc, parts: [{ ...part, features: [f] }] }, part.id, {
      ...draft,
      mode: 'edit',
      op: 'cut',
    }).parts[0]!.features[0]!;
    expect(edited.op).toBe('cut');
    expect(edited.sketch).toEqual({ name: 'Croquis 1' });
  });

  it('el corte se orienta hacia la pieza y la flecha sale del centro del perfil', () => {
    const face = placementOnPlane([0, 0, 10], [0, 0, 1]);
    const bbox = {
      min: [-20, -20, 0] as [number, number, number],
      max: [20, 20, 10] as [number, number, number],
    };
    expect(cutFlip(face, bbox)).toBe(true);
    expect(cutFlip(placementOnPlane([0, 0, 0], [0, 0, -1]), bbox)).toBe(true);
    expect(cutFlip(placementOnPlane([0, 0, -5], [0, 0, 1]), bbox)).toBe(false);

    const sk = newFeature('sketch', 'C', {
      ...face,
      profile: { shapes: [newShape('rect', { x: 5, y: 2, w: 10, h: 4 })] },
    });
    const m = extrudeManipulator(sk, { depth: 8, flip: true })!;
    close(m.origin, [5, 2, 10]);
    close(m.direction, [0, 0, -1]);
    expect(m.length).toBe(8);
    expect(extrudeManipulator(sk, { depth: 8, symmetric: true })!.length).toBe(4);
    expect(extrudeManipulator(sk, { extent: 'through' })).toBeNull();
  });
});

describe('Modelado 3D · menú circular', () => {
  it('ocho sectores en sentido horario desde el norte y una zona muerta', () => {
    expect(sectorOf(0, 0)).toBe(-1);
    expect(sectorOf(DEAD_ZONE - 1, 0)).toBe(-1);
    expect(sectorOf(0, -80)).toBe(0);
    expect(sectorOf(60, -60)).toBe(1);
    expect(sectorOf(80, 0)).toBe(2);
    expect(sectorOf(0, 80)).toBe(4);
    expect(sectorOf(-80, 0)).toBe(6);
    expect(sectorOf(-60, -60)).toBe(7);
  });
});

describe('Modelado 3D · flujo croquis → extrusión en la página', () => {
  beforeAll(() => {
    // jsdom no implementa la captura del puntero que usa el editor de croquis.
    const proto = Element.prototype as unknown as Record<string, unknown>;
    proto.setPointerCapture ??= () => undefined;
    proto.releasePointerCapture ??= () => undefined;
    proto.hasPointerCapture ??= () => false;
    // Ni ResizeObserver: el editor usa su tamaño por defecto.
    const g = globalThis as unknown as Record<string, unknown>;
    const noop = () => undefined;
    g.ResizeObserver ??= class {
      observe = noop;
      unobserve = noop;
      disconnect = noop;
    };
  });

  it('S → plano XY → rectángulo → Terminar croquis → Extruir → Aceptar', async () => {
    const user = userEvent.setup();
    renderApp('/aplicaciones/modelado-3d', undefined, { user: true, projectsApi: memoryProjectsApi() });
    const dialog = await screen.findByRole('dialog', { name: es.templates.title }, { timeout: 20_000 });
    await user.click(within(dialog).getByRole('button', { name: new RegExp(es.templates.items.blank.name) }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: es.templates.title })).toBeNull();
    });

    // S (como Inventor): primero se elige el plano del croquis.
    await user.keyboard('s');
    const prompt = await screen.findByRole('dialog', { name: es.planes.prompt });
    await user.click(within(prompt).getByRole('button', { name: es.planes.xy }));
    const finish = await screen.findByRole('button', { name: new RegExp(es.sketch.exit) });

    await user.keyboard('r');
    const canvas = screen.getByRole('application', { name: es.sketch.canvas });
    fireEvent.pointerDown(canvas, { clientX: 300, clientY: 200, button: 0, pointerId: 1 });
    fireEvent.pointerMove(canvas, { clientX: 480, clientY: 300, button: 0, pointerId: 1 });
    fireEvent.pointerUp(canvas, { clientX: 480, clientY: 300, button: 0, pointerId: 1 });
    await user.click(finish);

    // Aviso «croquis terminado» con el siguiente paso.
    await user.click(
      await screen.findByRole('button', { name: new RegExp(`^${es.featureDialog.extrudeNow}`) }),
    );

    // Panel de propiedades con vista previa: Distancia, dirección, salida; nada entra al historial hasta Aceptar.
    await waitFor(() => {
      expect(document.querySelector('[data-feature-dialog]')).not.toBeNull();
    });
    const panel = document.querySelector<HTMLElement>('[data-feature-dialog]')!;
    const distance = within(panel).getByRole('textbox', { name: es.featureDialog.distance });
    await user.clear(distance);
    await user.type(distance, '12{enter}');
    await user.click(within(panel).getByRole('button', { name: new RegExp(`^${es.featureDialog.ok}`) }));
    await waitFor(() => {
      expect(document.querySelector('[data-feature-dialog]')).toBeNull();
    });

    const tree = screen.getByRole('navigation', { name: es.tree.label });
    expect(await within(tree).findByText(`${es.kinds.extrude} 1`)).toBeVisible();
    expect(within(tree).getByText(`${es.planes.name} 1`)).toBeVisible();
  }, 60_000);

  it('un croquis vacío se descarta al terminarlo', async () => {
    const user = userEvent.setup();
    renderApp('/aplicaciones/modelado-3d', undefined, { user: true, projectsApi: memoryProjectsApi() });
    const dialog = await screen.findByRole('dialog', { name: es.templates.title }, { timeout: 20_000 });
    await user.click(within(dialog).getByRole('button', { name: new RegExp(es.templates.items.blank.name) }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: es.templates.title })).toBeNull();
    });
    await user.click(screen.getByRole('button', { name: new RegExp(`^${es.kinds.sketch}`) }));
    const prompt = await screen.findByRole('dialog', { name: es.planes.prompt });
    await user.click(within(prompt).getByRole('button', { name: es.planes.xz }));
    await user.click(await screen.findByRole('button', { name: new RegExp(es.sketch.exit) }));
    expect(await screen.findByText(es.sketch.emptyRemoved)).toBeVisible();
    expect(screen.getByText(es.tree.empty)).toBeVisible();
  }, 60_000);
});
