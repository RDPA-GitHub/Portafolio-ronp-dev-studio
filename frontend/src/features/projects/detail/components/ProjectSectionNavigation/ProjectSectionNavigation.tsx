import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { scrollToSection } from '../../../../../utils/motion';
import styles from './ProjectSectionNavigation.module.css';
import { useCaseStudyText } from '../../i18n/useCaseStudyText';

export type SectionAnchor =
  | 'resumen'
  | 'problema'
  | 'funcionalidades'
  | 'arquitectura'
  | 'flujos'
  | 'tecnologias'
  | 'interfaces'
  | 'decisiones'
  | 'retos'
  | 'seguridad'
  | 'rendimiento'
  | 'evolucion'
  | 'evidencias'
  | 'demos'
  | 'relacionados';

/**
 * Navegación contextual (§30): barra fija bajo el encabezado con las secciones presentes, la
 * activa marcada (IntersectionObserver) y anclas estables. Sin secuestro del desplazamiento: el
 * visitante decide adónde ir. En móvil es una fila desplazable.
 */
export function ProjectSectionNavigation({ sections }: { readonly sections: readonly SectionAnchor[] }) {
  const cst = useCaseStudyText();
  const [active, setActive] = useState<SectionAnchor | null>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) visible.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0);
        const current = sections.find((id) => (visible.get(id) ?? 0) > 0);
        if (current) setActive(current);
      },
      { rootMargin: '-30% 0px -60% 0px', threshold: [0, 0.01] },
    );
    for (const id of sections) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => {
      observer.disconnect();
    };
  }, [sections]);

  // La sección activa queda visible dentro de la fila desplazable (móvil), sin mover la página.
  useEffect(() => {
    const link = list.current?.querySelector<HTMLElement>('[aria-current="true"]');
    const row = list.current;
    if (!link || !row) return;
    const left = link.offsetLeft - row.clientWidth / 2 + link.clientWidth / 2;
    row.scrollTo({ left: Math.max(0, left) });
  }, [active]);

  if (sections.length < 2) return null;
  return (
    <nav className={styles.nav} aria-label={cst.sectionsLabel}>
      <ul ref={list} className={styles.list}>
        {sections.map((id) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className={styles.link}
              aria-current={active === id ? 'true' : undefined}
              onClick={(event: MouseEvent<HTMLAnchorElement>) => {
                event.preventDefault();
                setActive(id);
                scrollToSection(id);
              }}
            >
              {cst.nav[id]}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
