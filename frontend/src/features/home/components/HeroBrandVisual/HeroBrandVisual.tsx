import { Database, Globe, Server } from 'lucide-react';
import { Isotipo } from '../../../../components/brand/Isotipo';
import { useI18n } from '../../../../i18n/i18n-context';
import styles from './HeroBrandVisual.module.css';

/**
 * Experiencia visual de marca: el isotipo original (geometría de REF-001, sin cambios) con halo,
 * órbitas, reflejo y dos piezas técnicas ilustrativas (un fragmento de código genérico y la
 * arquitectura real de este sitio). Todo decorativo: aria-hidden. Capas con profundidad (--depth-*),
 * un acercamiento lento de la escena, un destello de luz que cruza el isotipo y un pulso que recorre
 * la arquitectura (web → api → data).
 */
export function HeroBrandVisual() {
  const { t } = useI18n();
  return (
    <div className={styles.visual} aria-hidden="true">
      <div className={styles.halo} />
      <svg className={styles.orbits} viewBox="0 0 400 400" focusable="false">
        <defs>
          <linearGradient id="hero-orbit-arc" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--color-hero-orbit)" />
            <stop offset="0.55" stopColor="var(--color-accent)" />
            <stop offset="1" stopColor="var(--color-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <circle className={styles.track} cx="200" cy="200" r="188" />
        <g className={styles.spin}>
          <circle className={styles.arc} cx="200" cy="200" r="188" stroke="url(#hero-orbit-arc)" />
          <circle className={styles.node} cx="388" cy="200" r="4" />
        </g>
        <circle className={styles.dashed} cx="200" cy="200" r="150" />
        <g className={styles.spinReverse}>
          <circle className={styles.nodeSoft} cx="200" cy="50" r="3" />
          <circle className={styles.nodeSoft} cx="70" cy="275" r="2.5" />
        </g>
      </svg>
      <div className={styles.logo}>
        <Isotipo height="100%" />
      </div>
      <div className={styles.glint} />
      <div className={styles.reflection} />

      <div className={styles.code}>
        <div className={styles.codeHead}>
          <i />
          <i />
          <i />
          <span>ProjectService.java</span>
        </div>
        <pre>
          <span className={styles.ln}>1</span>
          <span className={styles.annotation}>@Service</span>
          {'\n'}
          <span className={styles.ln}>2</span>
          <span className={styles.keyword}>public class</span>{' '}
          <span className={styles.type}>ProjectService</span> {'{'}
          {'\n'}
          <span className={styles.ln}>3</span>
          {'  '}
          <span className={styles.comment}>{t.home.codeComment}</span>
          {'\n'}
          <span className={styles.ln}>4</span>
          {'  '}
          <span className={styles.type}>List</span>&lt;<span className={styles.type}>Project</span>&gt;{' '}
          <span className={styles.fn}>published</span>() {'{'}
          {'\n'}
          <span className={styles.ln}>5</span>
          {'    '}
          <span className={styles.keyword}>return</span> repository.
          <span className={styles.fn}>findPublic</span>();
          {'\n'}
          <span className={styles.ln}>6</span>
          {'  }'}
          {'\n'}
          <span className={styles.ln}>7</span>
          {'}'}
        </pre>
      </div>

      <div className={styles.arch}>
        <div className={styles.archRow}>
          <Globe />
          React
          <small>web</small>
        </div>
        <div className={styles.archLine} />
        <div className={styles.archRow}>
          <Server />
          Spring Boot
          <small>api</small>
        </div>
        <div className={styles.archLine} />
        <div className={styles.archRow}>
          <Database />
          PostgreSQL
          <small>data</small>
        </div>
      </div>
    </div>
  );
}
