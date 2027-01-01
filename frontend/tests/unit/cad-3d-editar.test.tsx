import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  newFeature,
  newPart,
  type EdgeRef,
  type FaceRef,
} from '../../src/features/apps/tools/cad-3d/lib/model';
import { blankDocument } from '../../src/features/apps/tools/cad-3d/lib/document';
import {
  applyDraft,
  circleCenter,
  draftReady,
  holePlacement,
  previewDraft,
  type FeatureDraft,
} from '../../src/features/apps/tools/cad-3d/lib/workflow';
import { CAD_TEXTS } from '../../src/features/apps/tools/cad-3d/texts';
import { memoryProjectsApi } from '../fakeServices';
import { renderApp } from '../renderApp';

const es = CAD_TEXTS.es;
const edge: EdgeRef = { p: [0, -15, 20], n1: [0, 0, 1], n2: [0, -1, 0] };

describe('Modelado 3D · operaciones sobre el sólido (sin interfaz)', () => {
  const box = newFeature('box', 'Caja');
  const chamfer = newFeature('chamfer', 'Chaflán', { edges: [edge] });
  const hole = newFeature('hole', 'Taladro');
  const base = blankDocument('M', 'P');
  const doc = { ...base, parts: [newPart('P', 'pla', [box, chamfer, hole])] };
  const id = doc.parts[0]!.id;
  const draft: FeatureDraft = {
    kind: 'chamfer',
    mode: 'edit',
    targetId: chamfer.id,
    name: 'Chaflán',
    op: 'add',
    params: { distance: 3 },
    directionSet: true,
    edges: [],
  };

  it('al editar se ve la pieza hasta esa operación; al aceptar se conserva todo', () => {
    expect(draftReady(draft)).toBe(false);
    const d = { ...draft, edges: [edge] };
    expect(draftReady(d)).toBe(true);
    expect(previewDraft(doc, id, d).parts[0]!.features).toHaveLength(2);
    const done = applyDraft(doc, id, d).parts[0]!.features;
    expect(done).toHaveLength(3);
    expect(done[1]!.params.distance).toBe(3);
  });

  it('una operación nueva se agrega al final', () => {
    const fresh = newFeature('fillet', 'Redondeo');
    const next = applyDraft(doc, id, {
      ...draft,
      kind: 'fillet',
      mode: 'create',
      fresh,
      targetId: fresh.id,
      edges: [edge],
    });
    expect(next.parts[0]!.features.at(-1)).toMatchObject({ kind: 'fillet', edges: [edge] });
  });

  it('el taladro entra por el punto tocado, o por el centro de una cara redonda', () => {
    const face: FaceRef = { p: [20, 4.23, 7.9], n: [1, 0, 0] };
    expect(holePlacement(face, null).position).toEqual([20, 4, 8]);
    expect(holePlacement(face, [20, 1, 1]).position).toEqual([20, 1, 1]);
    const ring = Array.from({ length: 24 }, (_, i) => {
      const at = (k: number) => [
        3 + 5 * Math.cos((k * Math.PI) / 12),
        2 + 5 * Math.sin((k * Math.PI) / 12),
        9,
      ];
      return [...at(i), ...at(i + 1)];
    }).flat();
    expect(circleCenter(ring)).toEqual([3, 2, 9]);
  });
});

describe('Modelado 3D · editar la pieza en la página', () => {
  beforeAll(() => {
    const proto = Element.prototype as unknown as Record<string, unknown>;
    proto.setPointerCapture ??= () => undefined;
    const g = globalThis as unknown as Record<string, unknown>;
    const noop = () => undefined;
    g.ResizeObserver ??= class {
      observe = noop;
      unobserve = noop;
      disconnect = noop;
    };
  });
  const at = (x: number, y: number) => ({ clientX: x, clientY: y, button: 0, pointerId: 1 });
  const open = async () => {
    const user = userEvent.setup();
    renderApp('/aplicaciones/modelado-3d', undefined, { user: true, projectsApi: memoryProjectsApi() });
    const dialog = await screen.findByRole('dialog', { name: es.templates.title }, { timeout: 45_000 });
    await user.click(within(dialog).getByRole('button', { name: new RegExp(es.templates.items.blank.name) }));
    return user;
  };
  const command = (name: string) =>
    within(screen.getByRole('toolbar', { name: es.modes.part })).getByRole('button', {
      name: new RegExp(`^${name}`),
    });

  it('el redondeo avisa si no hay sólido; con él, abre su panel y espera aristas', async () => {
    const user = await open();
    await user.click(command(es.kinds.fillet));
    expect(await screen.findByText(es.modify.needSolid)).toBeVisible();
    await user.click(command(es.kinds.box));
    await user.click(command(es.kinds.fillet));
    const panel = await screen.findByRole('form', { name: /Redondeo/ });
    expect(within(panel).getByText(es.modify.none)).toBeVisible();
    expect(within(panel).getByRole('button', { name: es.featureDialog.ok })).toBeDisabled();
  }, 60_000);

  it('se dibuja encima de una cota, y Enter deja una línea suelta', async () => {
    const user = await open();
    const tree = screen.getByRole('navigation', { name: es.tree.label });
    await user.click(within(tree).getByRole('button', { name: es.planes.xz }));
    const canvas = await screen.findByRole('application', { name: es.sketch.canvas });
    const shapes = () => canvas.querySelectorAll('path[data-shape]');
    const click = (el: Element, x: number, y: number) => {
      fireEvent.pointerDown(el, at(x, y));
      fireEvent.pointerUp(el, at(x, y));
    };
    await user.keyboard('c');
    click(canvas, 300, 200);
    fireEvent.pointerMove(canvas, at(340, 200));
    await user.keyboard('60{Enter}');
    expect(shapes()).toHaveLength(1);
    // La línea de la cota Ø60 pasa por el centro: el clic cae sobre ella.
    const cota = canvas.querySelector('[data-dim] line, [data-dim] path');
    expect(cota).not.toBeNull();
    click(cota!, 300, 200);
    fireEvent.pointerMove(canvas, at(330, 200));
    await user.keyboard('40{Enter}');
    expect(shapes()).toHaveLength(2);

    await user.keyboard('l');
    click(canvas, 100, 100);
    fireEvent.pointerMove(canvas, at(200, 160));
    click(canvas, 200, 160);
    await user.keyboard('{Enter}');
    expect(shapes()).toHaveLength(3);
  }, 60_000);
});
