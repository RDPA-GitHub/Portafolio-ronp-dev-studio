import {
  FEATURE_SPECS,
  newDocument,
  newFeature,
  newInstance,
  newPart,
  newShape,
  type CadDocument,
  type Feature,
  type FeatureKind,
  type Params,
} from './model';

/*
 * Plantillas de ejemplo: piezas reales de diseño mecánico, construidas con el mismo árbol paramétrico
 * que usa el usuario (se pueden editar operación por operación).
 */

export type TemplateId = 'blank' | 'bracket' | 'flange' | 'gear' | 'gearbox';
export const TEMPLATE_IDS: readonly TemplateId[] = ['blank', 'bracket', 'flange', 'gear', 'gearbox'];

export interface TemplateNames {
  readonly part: string;
  readonly kinds: Readonly<Record<FeatureKind, string>>;
  readonly templates: Readonly<Record<TemplateId, { readonly name: string }>>;
  readonly parts: {
    readonly bracket: string;
    readonly flange: string;
    readonly gear: string;
    readonly plate: string;
    readonly pinion: string;
    readonly wheel: string;
    readonly shaft: string;
  };
  readonly rib: string;
  readonly hub: string;
  readonly bore: string;
}

const f = (
  kind: FeatureKind,
  name: string,
  params: Partial<Record<string, number | boolean | string>>,
  patch: Partial<Feature> = {},
) => newFeature(kind, name, { params: { ...FEATURE_SPECS[kind].defaults, ...params } as Params, ...patch });

function bracket(n: TemplateNames): CadDocument {
  const k = n.kinds;
  const base = f('box', `${k.box} 1`, { width: 60, depth: 40, height: 5, edgeRadius: 5 });
  const wall = f('box', `${k.box} 2`, { width: 60, depth: 5, height: 45 }, { position: [0, -17.5, 0] });
  const rib = f(
    'extrude',
    n.rib,
    { depth: 5, symmetric: true },
    {
      rotation: [90, 0, 90],
      profile: {
        shapes: [
          newShape('poly', {
            points: [
              [-15, 5],
              [12, 5],
              [-15, 32],
            ],
          }),
        ],
      },
    },
  );
  const h1 = f('hole', `${k.hole} 1`, { size: 'M5', head: 'counterbore' }, { position: [-18, 8, 5] });
  const p1 = f('linearPattern', `${k.linearPattern} 1`, { source: h1.id, axis: 'x', count: 2, spacing: 36 });
  const h2 = f('hole', `${k.hole} 2`, { size: 'M4', direction: '+y' }, { position: [-18, -20, 30] });
  const p2 = f('linearPattern', `${k.linearPattern} 2`, { source: h2.id, axis: 'x', count: 2, spacing: 36 });
  const part = newPart(n.parts.bracket, 'aluminum', [base, wall, rib, h1, p1, h2, p2]);
  return newDocument(n.templates.bracket.name, [part]);
}

function flange(n: TemplateNames): CadDocument {
  const k = n.kinds;
  const disc = f('cylinder', `${k.cylinder} 1`, { radius: 45, height: 10 });
  const hub = f('cylinder', n.hub, { radius: 22, height: 26 });
  const bore = f('cylinder', n.bore, { radius: 12.5, height: 40 }, { op: 'cut', position: [0, 0, -5] });
  const bolt = f('hole', `${k.hole} 1`, { size: 'M8', head: 'counterbore' }, { position: [34, 0, 10] });
  const ring = f('circularPattern', `${k.circularPattern} 1`, { source: bolt.id, axis: 'z', count: 6 });
  const ch = f(
    'torus',
    `${k.torus} 1`,
    { majorRadius: 45, minorRadius: 2 },
    { op: 'cut', position: [0, 0, 10] },
  );
  const part = newPart(n.parts.flange, 'steel', [disc, hub, bore, bolt, ring, ch]);
  return newDocument(n.templates.flange.name, [part]);
}

function gearPart(n: TemplateNames, name: string, teeth: number, material: 'pla' | 'petg' = 'pla') {
  const k = n.kinds;
  const gear = f('gear', `${k.gear} 1`, { module: 2, teeth, thickness: 8, bore: 0 });
  const hub = f('cylinder', n.hub, { radius: 9, height: 14 });
  const bore = f('hole', n.bore, { size: 'custom', diameter: 8, through: true }, { position: [0, 0, 14] });
  return newPart(name, material, [gear, hub, bore]);
}

function gear(n: TemplateNames): CadDocument {
  return newDocument(n.templates.gear.name, [gearPart(n, n.parts.gear, 24)]);
}

function gearbox(n: TemplateNames): CadDocument {
  const k = n.kinds;
  // Módulo 2: distancia entre centros = m·(z₁ + z₂)/2 = 2·(20 + 40)/2 = 60 mm.
  const plate = newPart(n.parts.plate, 'aluminum', [
    f('box', `${k.box} 1`, { width: 150, depth: 100, height: 6, edgeRadius: 8 }),
    f('hole', `${k.hole} 1`, { size: 'custom', diameter: 8.2, through: true }, { position: [-30, 0, 6] }),
    f('hole', `${k.hole} 2`, { size: 'custom', diameter: 8.2, through: true }, { position: [30, 0, 6] }),
    f('hole', `${k.hole} 3`, { size: 'M5', head: 'countersink' }, { position: [-65, -40, 6] }),
    f('linearPattern', `${k.linearPattern} 1`, {
      source: '',
      axis: 'x',
      count: 2,
      spacing: 130,
      axis2: 'y',
      count2: 2,
      spacing2: 80,
    }),
  ]);
  // El patrón apunta al agujero de esquina (los id se generan al crear la pieza).
  const corner = plate.features[3]!;
  const plateFixed = {
    ...plate,
    features: plate.features.map((feat, i) =>
      i === 4 ? { ...feat, params: { ...feat.params, source: corner.id } } : feat,
    ),
  };
  const pinion = gearPart(n, n.parts.pinion, 20, 'pla');
  const wheel = { ...gearPart(n, n.parts.wheel, 40, 'petg') };
  const shaft = newPart(n.parts.shaft, 'stainless', [
    f('cylinder', `${k.cylinder} 1`, { radius: 3.95, height: 34 }),
  ]);
  const rpm = 30;
  const instances = [
    newInstance(plateFixed, `${n.parts.plate} 1`),
    newInstance(shaft, `${n.parts.shaft} 1`, {
      position: [-30, 0, -4],
      motion: { type: 'rotate', axis: 'z', speed: rpm, range: 0, phase: 0 },
    }),
    newInstance(shaft, `${n.parts.shaft} 2`, {
      position: [30, 0, -4],
      motion: { type: 'rotate', axis: 'z', speed: -rpm / 2, range: 0, phase: 0 },
    }),
    newInstance(pinion, `${n.parts.pinion} 1`, {
      position: [-30, 0, 9],
      motion: { type: 'rotate', axis: 'z', speed: rpm, range: 0, phase: 0 },
    }),
    // Medio paso (360/40/2 = 4,5°) de desfase: un hueco de la rueda queda frente a un diente del piñón.
    newInstance(wheel, `${n.parts.wheel} 1`, {
      position: [30, 0, 9],
      motion: { type: 'rotate', axis: 'z', speed: -rpm / 2, range: 0, phase: 4.5 },
    }),
  ];
  return newDocument(n.templates.gearbox.name, [plateFixed, pinion, wheel, shaft], instances);
}

export function templateDocument(id: TemplateId, names: TemplateNames): CadDocument {
  switch (id) {
    case 'bracket':
      return bracket(names);
    case 'flange':
      return flange(names);
    case 'gear':
      return gear(names);
    case 'gearbox':
      return gearbox(names);
    default:
      return newDocument(names.templates.blank.name, [newPart(`${names.part} 1`)]);
  }
}
