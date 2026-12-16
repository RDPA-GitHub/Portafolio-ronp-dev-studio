import { ImageOff } from 'lucide-react';
import { useState } from 'react';
import { Isotipo } from '../../../../components/brand/Isotipo';
import { useI18n } from '../../../../i18n/i18n-context';
import { brandStyle } from '../../lib/branding';
import type { ProjectBranding, ProjectMediaView } from '../../types/project.types';
import styles from './ProjectVisual.module.css';
import { cx } from '../../../../utils/cx';

interface Props {
  readonly name: string;
  readonly branding: ProjectBranding;
  /** Imagen a mostrar; sin ella (o si falla), composición de marca rotulada. */
  readonly media?: ProjectMediaView | undefined;
  /** card: miniatura; stage: presentación destacada; preview: vista previa. */
  readonly size: 'card' | 'stage' | 'preview';
  /** Solo la imagen principal visible al cargar (no diferida). */
  readonly priority?: boolean;
  readonly className?: string | undefined;
}

/**
 * Presentación visual de un proyecto con proporción fija (16:10), sin saltos de diseño:
 * - captura real: miniatura liviana en tarjetas, imagen completa solo donde se ve grande; marco de
 *   ventana neutro; los colores de la captura nunca se filtran;
 * - sin capturas autorizadas: composición de marca con el logotipo o monograma del producto y su
 *   degradado, rotulada como tal (no es una captura);
 * - recurso que no carga: la misma composición con el aviso «Imagen no disponible».
 */
export function ProjectVisual({ name, branding, media, size, priority = false, className }: Props) {
  const { t } = useI18n();
  const [failed, setFailed] = useState<string | null>(null);
  const image = media?.format === 'image' && failed !== media.id ? media : undefined;
  const small = size === 'card';

  if (image) {
    const src = small ? image.thumbnail : image.source;
    return (
      <div className={cx(styles.frame, className)} data-size={size} style={brandStyle(branding)}>
        <span className={styles.chrome} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <img
          className={styles.image}
          src={src.src}
          srcSet={`${image.thumbnail.src} ${String(image.thumbnail.width)}w, ${image.source.src} ${String(image.source.width)}w`}
          sizes={small ? '(min-width: 1024px) 30vw, 100vw' : '(min-width: 1024px) 50vw, 100vw'}
          width={src.width}
          height={src.height}
          alt={image.alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          {...(priority ? { fetchPriority: 'high' as const } : {})}
          onError={() => {
            setFailed(image.id);
          }}
        />
        {/* Siempre se rotula qué es la imagen: una captura real nunca se confunde con un prototipo. */}
        <span className={styles.kind} data-kind={image.mediaType}>
          {t.projects.mediaType[image.mediaType]}
        </span>
      </div>
    );
  }

  const unavailable = failed !== null && media?.id === failed;
  return (
    <div
      className={cx(styles.composition, className)}
      data-size={size}
      style={brandStyle(branding)}
      role="img"
      aria-label={`${name}: ${unavailable ? t.projects.mediaUnavailable : t.projects.brandComposition}`}
    >
      <span className={styles.mesh} aria-hidden="true" />
      <span className={styles.mark} aria-hidden="true">
        {branding.logo === 'ronp-isotype' ? (
          <Isotipo variant="oscuro" height="100%" />
        ) : (
          <span className={styles.monogram}>{branding.monogram}</span>
        )}
      </span>
      {!small && (
        <span className={styles.name} aria-hidden="true">
          {name}
        </span>
      )}
      <span className={styles.kind} aria-hidden="true">
        {unavailable ? (
          <>
            <ImageOff focusable="false" /> {t.projects.mediaUnavailable}
          </>
        ) : (
          t.projects.brandCompositionShort
        )}
      </span>
    </div>
  );
}
