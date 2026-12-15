import {
  Archive,
  CircleCheck,
  CircleDashed,
  ClipboardList,
  CloudOff,
  FlaskConical,
  Globe,
  Hammer,
  Lightbulb,
  Lock,
  PenTool,
  Rocket,
  TestTube,
  Users,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { useI18n } from '../../../../i18n/i18n-context';
import type { ProjectDeploymentStatus, ProjectDevelopmentStatus } from '../../types/project.types';
import styles from './ProjectStatus.module.css';
import { cx } from '../../../../utils/cx';

const DEVELOPMENT: Record<ProjectDevelopmentStatus, LucideIcon> = {
  concept: Lightbulb,
  planning: ClipboardList,
  design: PenTool,
  prototype: FlaskConical,
  inDevelopment: Hammer,
  testing: TestTube,
  beta: Rocket,
  production: Globe,
  maintenance: Wrench,
  completed: CircleCheck,
  archived: Archive,
  unconfirmed: CircleDashed,
};

const DEPLOYMENT: Record<ProjectDeploymentStatus, LucideIcon> = {
  notDeployed: CloudOff,
  privatePreview: Lock,
  internalUse: Users,
  staging: FlaskConical,
  production: Globe,
  unconfirmed: CircleDashed,
};

interface Props {
  readonly development: ProjectDevelopmentStatus;
  readonly deployment?: ProjectDeploymentStatus | undefined;
  readonly size?: 'sm' | 'md';
  readonly className?: string | undefined;
}

/**
 * Estado real del proyecto en dos dimensiones separadas (§12): desarrollo y despliegue. Siempre
 * ícono + texto (nunca solo color) y con el nombre de la dimensión para lectores de pantalla.
 */
export function ProjectStatus({ development, deployment, size = 'md', className }: Props) {
  const { t } = useI18n();
  const Dev = DEVELOPMENT[development];
  const Dep = deployment ? DEPLOYMENT[deployment] : null;
  return (
    <ul className={cx(styles.list, className)} data-size={size}>
      <li className={styles.badge} data-kind="development" data-status={development}>
        <Dev aria-hidden="true" focusable="false" />
        <span className="visually-hidden">{t.projects.statusDevelopment}: </span>
        {t.projects.development[development]}
      </li>
      {deployment && Dep && (
        <li className={styles.badge} data-kind="deployment" data-status={deployment}>
          <Dep aria-hidden="true" focusable="false" />
          <span className="visually-hidden">{t.projects.statusDeployment}: </span>
          {t.projects.deployment[deployment]}
        </li>
      )}
    </ul>
  );
}
