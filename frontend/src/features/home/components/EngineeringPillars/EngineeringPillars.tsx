import { BadgeCheck, Layers, Pause, Play, ShieldCheck, TrendingUp, type LucideIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { useSceneActivity } from '../../../../hooks/useSceneActivity';
import { useI18n } from '../../../../i18n/i18n-context';
import type { EngineeringPillar, PillarId } from '../../types/home.types';
import styles from './EngineeringPillars.module.css';

const ICONS: Record<PillarId, LucideIcon> = {
  architecture: Layers,
  security: ShieldCheck,
  quality: BadgeCheck,
  scalability: TrendingUp,
};

/**
 * Banda de principios de ingeniería (reemplaza las cifras no verificadas de las referencias).
 * Recorrido de luz: cada pilar se ilumina por turno y una onda luminosa viaja bajo la banda (ciclo
 * de 8 s). Se detiene al pasar el cursor o enfocar un pilar (que queda iluminado), fuera de pantalla,
 * con la pestaña oculta y con el botón de pausa (WCAG 2.2.2: movimiento de más de 5 s). Con
 * movimiento reducido no hay recorrido ni botón.
 */
export function EngineeringPillars({ items }: { readonly items: readonly EngineeringPillar[] }) {
  const { t } = useI18n();
  const scene = useRef<HTMLDivElement>(null);
  const [stopped, setStopped] = useState(false);
  useSceneActivity(scene);
  return (
    <SectionContainer spacing="compact" eyebrow={t.home.pillarsEyebrow} title={t.home.pillarsTitle}>
      <div ref={scene} className={styles.scene} data-stopped={stopped || undefined}>
        <ul className={styles.band}>
          {items.map((pillar) => {
            const Icon = ICONS[pillar.id];
            return (
              <li key={pillar.id} className={styles.pillar}>
                <span className={styles.icon}>
                  <Icon aria-hidden="true" />
                </span>
                <div>
                  <h3 className={styles.title}>{pillar.title}</h3>
                  <p className={styles.points}>{pillar.points.join(' · ')}</p>
                </div>
              </li>
            );
          })}
        </ul>
        <svg
          className={styles.wave}
          viewBox="0 0 1000 24"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <path
            className={styles.waveTrack}
            d="M0 12 C 125 -4, 125 28, 250 12 S 375 -4, 500 12 S 625 28, 750 12 S 875 -4, 1000 12"
          />
          <path
            className={styles.wavePulse}
            pathLength={100}
            d="M0 12 C 125 -4, 125 28, 250 12 S 375 -4, 500 12 S 625 28, 750 12 S 875 -4, 1000 12"
          />
        </svg>
        <button
          type="button"
          className={styles.toggle}
          aria-pressed={stopped}
          onClick={() => {
            setStopped((v) => !v);
          }}
        >
          {stopped ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          {stopped ? t.home.pillarsResume : t.home.pillarsPause}
        </button>
      </div>
    </SectionContainer>
  );
}
