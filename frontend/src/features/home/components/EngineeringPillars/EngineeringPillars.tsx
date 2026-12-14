import { BadgeCheck, Layers, ShieldCheck, TrendingUp, type LucideIcon } from 'lucide-react';
import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { useI18n } from '../../../../i18n/i18n-context';
import type { EngineeringPillar, PillarId } from '../../types/home.types';
import styles from './EngineeringPillars.module.css';

const ICONS: Record<PillarId, LucideIcon> = {
  architecture: Layers,
  security: ShieldCheck,
  quality: BadgeCheck,
  scalability: TrendingUp,
};

/** Banda de principios de ingeniería (reemplaza las cifras no verificadas de las referencias). */
export function EngineeringPillars({ items }: { readonly items: readonly EngineeringPillar[] }) {
  const { t } = useI18n();
  return (
    <SectionContainer spacing="compact" eyebrow={t.home.pillarsEyebrow} title={t.home.pillarsTitle}>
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
    </SectionContainer>
  );
}
