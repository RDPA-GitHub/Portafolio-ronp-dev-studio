import { FileText, Loader2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Locale } from '../../../../../i18n/config';
import {
  layoutDrawing,
  VIEW_KEYS,
  type DrawingInput,
  type Layout,
  type ViewImage,
  type ViewKey,
} from '../lib/drawing';
import { placementMatrix, transformPoint } from '../lib/exporters';
import { must } from '../lib/document';
import type { PartMesh } from '../lib/kernel';
import { MATERIALS, type CadDocument, type Vec3 } from '../lib/model';
import type { CadViewer, SceneSpec } from '../lib/viewer';
import type { CadTexts } from '../texts';
import { formatNumber } from '../lib/numbers';
import styles from '../Cad3dApp.module.css';

export interface DrawingResult {
  readonly layout: Layout;
  readonly images: Partial<Record<ViewKey, HTMLCanvasElement>>;
}

interface Props {
  readonly tx: CadTexts;
  readonly locale: Locale;
  readonly doc: CadDocument;
  readonly meshes: ReadonlyMap<string, PartMesh>;
  readonly viewer: CadViewer | null;
  readonly onResult: (result: DrawingResult | null) => void;
}

interface Box {
  min: Vec3;
  max: Vec3;
}

function targetBox(doc: CadDocument, meshes: ReadonlyMap<string, PartMesh>, target: string): Box | null {
  if (target !== 'assembly') return meshes.get(target)?.stats.bbox ?? null;
  let out: Box | null = null;
  for (const inst of doc.instances) {
    const b = meshes.get(inst.partId)?.stats.bbox;
    if (!b || inst.hidden) continue;
    const m = placementMatrix(inst.position, inst.rotation);
    for (const x of [b.min[0], b.max[0]])
      for (const y of [b.min[1], b.max[1]])
        for (const z of [b.min[2], b.max[2]]) {
          const p = transformPoint(m, x, y, z);
          if (!out) out = { min: [...p], max: [...p] };
          else
            out = {
              min: [Math.min(out.min[0], p[0]), Math.min(out.min[1], p[1]), Math.min(out.min[2], p[2])],
              max: [Math.max(out.max[0], p[0]), Math.max(out.max[1], p[1]), Math.max(out.max[2], p[2])],
            };
        }
  }
  return out;
}

export function DrawingView({ tx, locale, doc, meshes, viewer, onResult }: Props) {
  const target =
    doc.drawing.target &&
    (doc.drawing.target === 'assembly'
      ? doc.instances.length > 0
      : doc.parts.some((p) => p.id === doc.drawing.target))
      ? doc.drawing.target
      : must(doc.parts[0]).id;
  const box = targetBox(doc, meshes, target);
  const size: [number, number, number] | null = box
    ? [box.max[0] - box.min[0], box.max[1] - box.min[1], box.max[2] - box.min[2]]
    : null;
  const [computed, setComputed] = useState<{ key: string; result: DrawingResult } | null>(null);

  const part = doc.parts.find((p) => p.id === target);
  const massG = useMemo(() => {
    const massOf = (partId: string) => {
      const p = doc.parts.find((x) => x.id === partId);
      const v = meshes.get(partId)?.stats.volume ?? 0;
      return p ? (v / 1000) * MATERIALS[p.material].density : 0;
    };
    if (target !== 'assembly') return massOf(target);
    return doc.instances.filter((i) => !i.hidden).reduce((n, i) => n + massOf(i.partId), 0);
  }, [doc, meshes, target]);

  const spec: SceneSpec | null = useMemo(
    () =>
      target === 'assembly'
        ? { mode: 'assembly', instances: doc.instances, explode: 0 }
        : { mode: 'part', partId: target },
    [target, doc.instances],
  );
  const geometryKey = useMemo(
    () =>
      target === 'assembly'
        ? doc.instances
            .map(
              (i) =>
                `${i.id}:${meshes.get(i.partId)?.key}:${i.position.join(',')}:${i.rotation.join(',')}:${i.hidden}`,
            )
            .join('|')
        : (meshes.get(target)?.key ?? ''),
    [target, doc.instances, meshes],
  );

  const input = (views: Record<ViewKey, ViewImage>): DrawingInput | null =>
    size && {
      sheet: doc.drawing.sheet,
      projection: doc.drawing.projection,
      scale: doc.drawing.scale,
      dimensions: doc.drawing.dimensions,
      size,
      views,
      title: doc.name,
      partName: target === 'assembly' ? tx.drawing.assembly : (part?.name ?? ''),
      material: target === 'assembly' ? '—' : part ? tx.materials[part.material] : '—',
      mass: massG >= 1000 ? `${formatNumber(massG / 1000, 3)} kg` : `${formatNumber(massG, 1)} g`,
      author: doc.drawing.author,
      number: doc.drawing.number,
      date: new Date().toLocaleDateString(locale === 'es' ? 'es-CL' : 'en-US'),
      texts: tx.drawing,
    };

  // Las vistas se regeneran solo cuando cambia la geometría, la escala o la hoja (con una pausa breve).
  const requestKey =
    viewer && size
      ? [geometryKey, JSON.stringify(doc.drawing), doc.name, size.join(','), locale, massG].join('|')
      : null;
  const result = requestKey ? (computed?.result ?? null) : null;
  const working = requestKey !== null && computed?.key !== requestKey;
  useEffect(() => {
    if (!viewer || !size || !requestKey) return;
    const timer = window.setTimeout(() => {
      // 1.ª pasada: escala con vistas aproximadas por la caja de la pieza.
      const approx: Record<ViewKey, ViewImage> = {
        front: { widthMm: size[0], heightMm: size[2] },
        top: { widthMm: size[0], heightMm: size[1] },
        right: { widthMm: size[1], heightMm: size[2] },
        iso: { widthMm: Math.max(size[0], size[1]) * 1.2, heightMm: Math.max(size[2], 1) * 1.2 },
      };
      const first = input(approx);
      if (!first) return;
      const scale = layoutDrawing(first).scale;
      const images: Partial<Record<ViewKey, HTMLCanvasElement>> = {};
      const views = { ...approx };
      for (const key of VIEW_KEYS) {
        const shot = viewer.technicalView(spec, key, Math.max(3, Math.min(24, 11 * scale)));
        if (!shot) continue;
        images[key] = shot.canvas;
        views[key] = { widthMm: shot.widthMm, heightMm: shot.heightMm };
      }
      const final = input(views);
      if (!final) return;
      setComputed({ key: requestKey, result: { layout: layoutDrawing(final), images } });
    }, 220);
    return () => {
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewer, spec, requestKey]);

  useEffect(() => {
    onResult(result);
  }, [result, onResult]);

  const urls = useMemo(() => {
    const out: Partial<Record<ViewKey, string>> = {};
    for (const key of VIEW_KEYS) {
      const c = result?.images[key];
      if (c) out[key] = c.toDataURL('image/png');
    }
    return out;
  }, [result]);

  if (!viewer)
    return (
      <div className={styles.drawingEmpty} role="status">
        <FileText aria-hidden="true" />
        <p>{tx.drawing.unavailable}</p>
      </div>
    );
  if (!size)
    return (
      <div className={styles.drawingEmpty} role="status">
        <FileText aria-hidden="true" />
        <p>{tx.drawing.emptyTarget}</p>
      </div>
    );

  const layout = result?.layout;
  return (
    <div className={styles.drawingStage}>
      {working && (
        <div className={styles.busyChip} role="status">
          <Loader2 aria-hidden="true" className={styles.spin} />
          {tx.drawing.generating}
        </div>
      )}
      {layout && (
        <svg
          className={styles.sheet}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          role="img"
          aria-label={tx.drawing.sheetLabel}
        >
          <rect width={layout.width} height={layout.height} fill="#fff" />
          {layout.items.map((it, i) => {
            switch (it.t) {
              case 'line':
                return (
                  <line
                    key={i}
                    x1={it.x1}
                    y1={it.y1}
                    x2={it.x2}
                    y2={it.y2}
                    stroke="#000"
                    strokeWidth={it.w}
                    strokeLinecap="round"
                  />
                );
              case 'rect':
                return (
                  <rect
                    key={i}
                    x={it.x}
                    y={it.y}
                    width={it.w}
                    height={it.h}
                    fill="none"
                    stroke="#000"
                    strokeWidth={it.lw}
                  />
                );
              case 'poly':
                return (
                  <polygon
                    key={i}
                    points={it.points.map((p) => p.join(',')).join(' ')}
                    fill={it.fill ? '#000' : 'none'}
                    stroke="#000"
                    strokeWidth={it.lw}
                  />
                );
              case 'circle':
                return (
                  <circle
                    key={i}
                    cx={it.cx}
                    cy={it.cy}
                    r={it.r}
                    fill="none"
                    stroke="#000"
                    strokeWidth={it.lw}
                  />
                );
              case 'text':
                return (
                  <text
                    key={i}
                    x={it.x}
                    y={it.y}
                    fontSize={it.size * 1.38}
                    fontFamily="Helvetica, Arial, sans-serif"
                    fontWeight={it.bold ? 700 : 400}
                    textAnchor={it.anchor}
                    fill="#000"
                    transform={it.vertical ? `rotate(-90 ${it.x} ${it.y})` : undefined}
                  >
                    {it.text}
                  </text>
                );
              case 'image':
                return urls[it.key] ? (
                  <image
                    key={i}
                    href={urls[it.key]}
                    x={it.x}
                    y={it.y}
                    width={it.w}
                    height={it.h}
                    preserveAspectRatio="none"
                  />
                ) : null;
            }
          })}
        </svg>
      )}
    </div>
  );
}
