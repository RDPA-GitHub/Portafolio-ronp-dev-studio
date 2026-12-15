import { Container, FlaskConical, GitBranch, Lock, Server, Workflow } from 'lucide-react';
import { SectionContainer } from '../../../../components/layout/SectionContainer/SectionContainer';
import { ButtonLink } from '../../../../components/ui/Button/Button';
import { localePath } from '../../../../i18n/config';
import { useI18n } from '../../../../i18n/i18n-context';
import styles from '../SkillsSections.module.css';

const ICONS = [Server, Container, GitBranch, Lock, Workflow, FlaskConical] as const;

/**
 * Infraestructura y herramientas (§23): solo conceptos. Nunca nombres de equipos, direcciones,
 * puertos, topologías, usuarios ni configuraciones de red privada.
 */
export function InfrastructureTools() {
  const { locale, t } = useI18n();
  return (
    <SectionContainer
      variant="subtle"
      eyebrow={t.skills.infraEyebrow}
      title={t.skills.infraTitle}
      description={t.skills.infraLead}
      actions={
        <ButtonLink to={localePath(locale, 'tech-lab')} variant="secondary">
          {t.skills.infraTechLab}
        </ButtonLink>
      }
    >
      <ul className={styles.infra}>
        {t.skills.infraItems.map((item, i) => {
          const Icon = ICONS[i] ?? Server;
          return (
            <li key={item.title} className={styles.infraItem} data-reveal="">
              <Icon aria-hidden="true" className={styles.infraIcon} />
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </li>
          );
        })}
      </ul>
    </SectionContainer>
  );
}
