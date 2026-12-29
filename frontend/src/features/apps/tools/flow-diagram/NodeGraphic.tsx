import { linkBadge, nodeTexts, shapeOf, toSvgPath } from './lib/geometry';
import { DEVICE_FRAME, nodeSize, type Device, type FlowNode } from './lib/model';
import styles from './FlowDiagramApp.module.css';

/*
 * Dibujo de una forma (contorno, detalle, textos y distintivo de enlace) centrada en 0,0. Lo usan el
 * lienzo, la simulación y las miniaturas: se ve igual en todas partes y en los archivos.
 */

export function NodeGraphic({
  node,
  halo = false,
  linked = Boolean(node.link),
}: {
  readonly node: FlowNode;
  readonly halo?: boolean;
  readonly linked?: boolean;
}) {
  const shape = shapeOf(node.kind, nodeSize(node), node.label);
  const outline = toSvgPath(shape.outline);
  return (
    <>
      {halo && <path d={outline} className={styles.halo} />}
      <path d={outline} className={styles.shape} data-fill={shape.fill} />
      {shape.detail && (
        <path d={toSvgPath(shape.detail)} className={styles.shapeDetail} data-fill={shape.fill} />
      )}
      {nodeTexts(node).map((t, i) => (
        <text
          key={i}
          x={t.x}
          y={t.y}
          className={styles.label}
          data-role={t.role}
          style={{ fontSize: t.size, fontWeight: t.bold ? 700 : 500 }}
          textAnchor={t.anchor}
          dominantBaseline="central"
        >
          {t.text}
        </text>
      ))}
      {linked && <LinkBadge node={node} />}
    </>
  );
}

function LinkBadge({ node }: { readonly node: FlowNode }) {
  const badge = linkBadge(node);
  return (
    <g className={styles.linkBadge} aria-hidden="true">
      <path d={toSvgPath(badge.circle)} />
      <path d={toSvgPath(badge.arrow)} className={styles.linkArrow} />
    </g>
  );
}

/** Marco del dispositivo de una pantalla (esquina superior izquierda en 0,0). */
export function DeviceFrame({ device }: { readonly device: Device }) {
  const { w, h } = DEVICE_FRAME[device];
  return (
    <g className={styles.deviceFrame} aria-hidden="true">
      <rect width={w} height={h} rx={device === 'web' ? 10 : 36} />
      {device === 'mobile' ? (
        <rect x={w / 2 - 52} y={10} width={104} height={22} rx={11} className={styles.deviceNotch} />
      ) : (
        <>
          <line x1={0} y1={36} x2={w} y2={36} className={styles.deviceBar} />
          {[20, 38, 56].map((x) => (
            <circle key={x} cx={x} cy={18} r={5} className={styles.deviceDot} />
          ))}
        </>
      )}
    </g>
  );
}
