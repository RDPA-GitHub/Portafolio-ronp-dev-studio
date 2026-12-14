import styles from './AmbientBackground.module.css';

const WAVES = Array.from({ length: 9 }, (_, i) => i);

/**
 * Fondo tecnológico del Hero: luces radiales, rejilla de puntos que se desvanece y ondas digitales.
 * Solo CSS y SVG (sin imágenes ni WebGL), detrás del contenido y fuera del árbol accesible.
 * Su movimiento es lento, y se detiene con la escena en pausa o con movimiento reducido.
 */
export function AmbientBackground() {
  return (
    <div className={styles.ambient} aria-hidden="true">
      <div className={styles.glow} />
      <div className={styles.dots} />
      <svg className={styles.waves} viewBox="0 0 600 260" preserveAspectRatio="none" focusable="false">
        <g className={styles.drift}>
          {WAVES.map((i) => (
            <path
              key={i}
              d={`M0 ${String(150 + i * 9)} C 150 ${String(70 + i * 14)}, 330 ${String(250 - i * 6)}, 600 ${String(110 + i * 11)}`}
              strokeOpacity={0.25 + i * 0.08}
            />
          ))}
        </g>
      </svg>
    </div>
  );
}
