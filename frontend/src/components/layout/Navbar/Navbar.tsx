import { useLayoutEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { NAV_ITEMS } from '../../../app/navigation';
import { localePath } from '../../../i18n/config';
import { useI18n } from '../../../i18n/i18n-context';
import styles from './Navbar.module.css';
import { cx } from '../../../utils/cx';

interface Indicator {
  readonly x: number;
  readonly w: number;
}

/**
 * Navegación principal de escritorio. La sección activa se marca con aria-current="page"
 * (NavLink) y con una píldora que se desliza hasta ella: superficie + borde + color, no solo color.
 */
export function Navbar({ className }: { readonly className?: string | undefined }) {
  const { locale, t } = useI18n();
  const { pathname } = useLocation();
  const listRef = useRef<HTMLUListElement>(null);
  const [indicator, setIndicator] = useState<Indicator | null>(null);
  const [animate, setAnimate] = useState(false);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      // Se mide el <li> (su offsetParent es la lista); el enlace se mediría respecto de su propio <li>.
      const active = list.querySelector('[aria-current="page"]')?.closest('li');
      setIndicator(active ? { x: active.offsetLeft, w: active.offsetWidth } : null);
    };
    measure();
    // Sin transición en la primera colocación; después, la píldora se desliza.
    const frame = requestAnimationFrame(() => {
      setAnimate(true);
    });
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(list);
    void document.fonts.ready.then(measure);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
    };
  }, [pathname, locale]);

  return (
    <nav className={cx(styles.nav, className)} aria-label={t.nav.label}>
      <ul className={styles.list} ref={listRef}>
        {indicator && (
          <li
            className={styles.indicator}
            data-animate={animate}
            aria-hidden="true"
            style={{ transform: `translateX(${indicator.x}px)`, width: indicator.w }}
          />
        )}
        {NAV_ITEMS.map(({ id, path }) => (
          <li key={id} className={styles.item}>
            <NavLink to={localePath(locale, path)} end={path === ''} className={cx(styles.link)}>
              {t.nav[id]}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
