import {
  BadgeCheck,
  CalendarClock,
  CircleDashed,
  FolderGit2,
  GraduationCap,
  Microscope,
  type LucideIcon,
} from 'lucide-react';
import { useI18n } from '../../../../i18n/i18n-context';
import type { TechnologyKnowledgeStatus } from '../../../technology/types/technology.types';
import styles from './StatusBadge.module.css';

const ICONS: Record<TechnologyKnowledgeStatus, LucideIcon> = {
  professionalVerified: BadgeCheck,
  ownProjects: FolderGit2,
  learning: GraduationCap,
  research: Microscope,
  planned: CalendarClock,
  pendingValidation: CircleDashed,
};

/** Estado de conocimiento: ícono + texto (nunca solo color), sin porcentajes ni niveles. */
export function StatusBadge({ status }: { readonly status: TechnologyKnowledgeStatus }) {
  const { t } = useI18n();
  const Icon = ICONS[status];
  return (
    <span className={styles.badge} data-status={status}>
      <Icon aria-hidden="true" focusable="false" />
      {t.skills.status[status]}
    </span>
  );
}
