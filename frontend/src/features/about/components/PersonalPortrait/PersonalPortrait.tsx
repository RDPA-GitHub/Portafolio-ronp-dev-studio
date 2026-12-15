import type { ProfilePortrait } from '../../../../app/config/profile';
import { Isotipo } from '../../../../components/brand/Isotipo';
import { useI18n } from '../../../../i18n/i18n-context';
import styles from './PersonalPortrait.module.css';

/**
 * Fotografía profesional autorizada o, si no existe, una composición de identidad (monograma RP,
 * isotipo y geometría de circuitos). Nunca un rostro generado ni imágenes de otras personas.
 * La foto llega por configuración/API: el componente no cambia al incorporarla.
 */
export function PersonalPortrait({ portrait }: { readonly portrait: ProfilePortrait | null }) {
  const { t } = useI18n();
  if (portrait) {
    return (
      <figure className={styles.frame} data-kind="photo">
        <img
          className={styles.photo}
          src={portrait.src}
          srcSet={portrait.srcSet}
          sizes="(min-width: 1024px) 40vw, 90vw"
          width={portrait.width}
          height={portrait.height}
          alt={portrait.alt}
          style={portrait.focus ? { objectPosition: portrait.focus } : undefined}
          decoding="async"
        />
      </figure>
    );
  }
  return (
    <div className={styles.frame} data-kind="identity" role="img" aria-label={t.about.portraitLabel}>
      <svg className={styles.circuit} viewBox="0 0 400 480" aria-hidden="true" focusable="false">
        <g className={styles.traces}>
          <path d="M40 90 H130 L160 120 V190" />
          <path d="M360 70 H290 L260 100 V170" />
          <path d="M30 330 H110 L150 290 H200" />
          <path d="M200 30 V80" />
          <path d="M60 220 H120" />
          <path d="M280 230 H350" />
        </g>
        <g className={styles.pads}>
          <circle cx="40" cy="90" r="5" />
          <circle cx="360" cy="70" r="5" />
          <circle cx="30" cy="330" r="5" />
          <circle cx="200" cy="30" r="5" />
          <circle cx="60" cy="220" r="4" />
          <circle cx="350" cy="230" r="4" />
        </g>
        <circle className={styles.ring} cx="200" cy="240" r="150" />
        <circle className={styles.ringInner} cx="200" cy="240" r="118" />
      </svg>
      <div className={styles.core}>
        <span className={styles.monogram} aria-hidden="true">
          RP
        </span>
        <Isotipo className={styles.isotipo} height="100%" />
      </div>
      <p className={styles.caption} aria-hidden="true">
        <span>RONP</span> · {t.about.portraitCaption}
      </p>
    </div>
  );
}
