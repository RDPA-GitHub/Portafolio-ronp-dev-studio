import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it } from 'vitest';
import { mateFaces } from '../../src/features/apps/tools/cad-3d/lib/mate';
import { newShape, type Vec3 } from '../../src/features/apps/tools/cad-3d/lib/model';
import {
  originPlacement,
  placementOnPlane,
  rotate,
  sketchToWorld,
  worldToSketch,
} from '../../src/features/apps/tools/cad-3d/lib/planes';
import {
  applyDim,
  cleanDims,
  dimValue,
  isDimmed,
  missingDims,
  sizeKeys,
} from '../../src/features/apps/tools/cad-3d/lib/sketch';
import { CAD_TEXTS } from '../../src/features/apps/tools/cad-3d/texts';
import { memoryProjectsApi } from '../fakeServices';
import { renderApp } from '../renderApp';

const es = CAD_TEXTS.es;
const close = (a: readonly number[], b: readonly number[]) => {
  a.forEach((v, i) => {
    expect(v).toBeCloseTo(b[i] ?? NaN, 3);
  });
};

describe('Modelado 3D · medida exacta de cada lado', () => {
  it('el lado de un polígono se acota y deja todos los lados iguales', () => {
    const hex = newShape('polygon', { r: 15, sides: 6 });
    expect(sizeKeys(hex)).toEqual(['side', 'd']);
    // En un hexágono el lado mide lo mismo que el radio.
    expect(dimValue(hex, 'side')).toBeCloseTo(15, 9);
    const exact = applyDim(newShape('polygon', { r: 10, sides: 5 }), 'side', 24);
    expect(dimValue(exact, 'side')).toBeCloseTo(24, 9);
  });

  it('lado y diámetro del polígono cuentan como una sola cota', () => {
    const hex = newShape('polygon');
    const dims = cleanDims(
      [hex],
      [
        { id: 'nueva', shape: hex.id, key: 'side' },
        { id: 'vieja', shape: hex.id, key: 'd' },
      ],
    );
    expect(dims.map((d) => d.id)).toEqual(['nueva']);
    expect(isDimmed(dims, hex, 'd')).toBe(true);
    expect(missingDims([hex], dims)).toBe(2); // solo falta la posición
  });
});

describe('Modelado 3D · la pieza detrás del croquis', () => {
  it('proyectar sobre el plano es la inversa de dibujar en él', () => {
    for (const p of [originPlacement('xy'), originPlacement('xz'), originPlacement('yz')])
      close(worldToSketch(sketchToWorld([12, -7], p), p), [12, -7]);
    const side = placementOnPlane([20, 4, 5], [1, 0, 0]);
    close(worldToSketch([99, 4, 5], side), [4, 5]);
  });
});

describe('Modelado 3D · unir caras', () => {
  const top: Vec3 = [0, 0, 1];
  const face = { point: [5, 5, 10] as Vec3, normal: top };
  const target = { point: [100, 0, 40] as Vec3, normal: [1, 0, 0] as Vec3 };
  const at = { position: [0, 0, 0] as Vec3, rotation: [0, 0, 0] as Vec3 };
  /** Punto y normal de la cara después de colocar el componente (partía sin girar en el origen). */
  const moved = (p: { position: Vec3; rotation: Vec3 }) => {
    const r = rotate(face.point, p.rotation);
    return {
      point: r.map((v, i) => v + (p.position[i] ?? 0)),
      normal: rotate(face.normal, p.rotation),
    };
  };

  it('cara contra cara: normales opuestas y mismo plano, con separación', () => {
    const a = moved(mateFaces(at, face, target, 'against'));
    close(a.normal, [-1, 0, 0]);
    expect(a.point[0]).toBeCloseTo(100, 3);
    expect(moved(mateFaces(at, face, target, 'against', 2.5)).point[0]).toBeCloseTo(102.5, 3);
  });

  it('niveladas: misma dirección; y funciona con caras ya paralelas u opuestas', () => {
    close(moved(mateFaces(at, face, target, 'flush')).normal, [1, 0, 0]);
    const same = mateFaces(at, face, { point: [0, 0, 30], normal: top }, 'flush');
    close(same.rotation, [0, 0, 0]);
    close(same.position, [0, 0, 20]);
    const over = moved(mateFaces(at, face, { point: [0, 0, 30], normal: top }, 'against'));
    close(over.normal, [0, 0, -1]);
    expect(over.point[2]).toBeCloseTo(30, 3);
  });
});

describe('Modelado 3D · pieza desde cero en la página', () => {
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

  it('en blanco pide el plano de inmediato; Control + clic abre el menú y un lado se escribe exacto', async () => {
    const user = userEvent.setup();
    renderApp('/aplicaciones/modelado-3d', undefined, { user: true, projectsApi: memoryProjectsApi() });
    const dialog = await screen.findByRole('dialog', { name: es.templates.title }, { timeout: 20_000 });
    await user.click(within(dialog).getByRole('button', { name: new RegExp(es.templates.items.blank.name) }));
    // Sin pulsar nada más: aviso para elegir el plano, y los planos también en el árbol.
    expect(await screen.findByRole('dialog', { name: es.planes.prompt })).toBeVisible();
    const tree = screen.getByRole('navigation', { name: es.tree.label });
    await user.click(within(tree).getByRole('button', { name: es.planes.xz }));

    const canvas = await screen.findByRole('application', { name: es.sketch.canvas });
    const at = (x: number, y: number, more = {}) => ({
      clientX: x,
      clientY: y,
      button: 0,
      pointerId: 1,
      ...more,
    });
    // Clic derecho como se hace en Mac: Control + clic → menú con las herramientas de dibujo.
    fireEvent.pointerDown(canvas, at(300, 200, { ctrlKey: true }));
    fireEvent.pointerUp(canvas, at(300, 200, { ctrlKey: true }));
    const menu = await screen.findByRole('menu', { name: es.menu.label });
    await user.click(within(menu).getByRole('menuitem', { name: new RegExp(`^${es.sketch.rect}`) }));

    fireEvent.pointerDown(canvas, at(300, 200));
    fireEvent.pointerMove(canvas, at(480, 300));
    fireEvent.pointerUp(canvas, at(480, 300));
    // Cada lado muestra su medida; clic, valor exacto y Tab al lado siguiente.
    await waitFor(() => {
      expect(canvas.querySelectorAll('[data-ghost]')).toHaveLength(2);
    });
    const label = canvas.querySelector('[data-ghost="w"] rect');
    if (!label) throw new Error('sin medida en el lado');
    fireEvent.pointerDown(label, at(390, 320));
    const edit = await screen.findByRole('textbox', { name: es.sketch.dimEdit });
    await user.clear(edit);
    await user.type(edit, '62,5{Tab}');
    await user.clear(edit);
    await user.type(edit, '31{Enter}');
    await waitFor(() => {
      expect([...canvas.querySelectorAll('[data-dim]')].map((d) => d.textContent)).toEqual(['62.5', '31']);
    });
    expect(canvas.querySelectorAll('[data-ghost]')).toHaveLength(0);
  }, 60_000);
});
