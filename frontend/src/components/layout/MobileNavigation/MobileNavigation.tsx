import { ChevronRight, Menu, X } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router';
import { NAV_ITEMS } from '../../../app/navigation';
import { localePath } from '../../../i18n/config';
import { useI18n } from '../../../i18n/i18n-context';
import { BrandLogo } from '../../brand/BrandLogo/BrandLogo';
import { IconButton } from '../../ui/IconButton/IconButton';
import { LanguageSwitcher } from '../../ui/LanguageSwitcher/LanguageSwitcher';
import { SocialLinks } from '../../ui/SocialLink/SocialLinks';
import { ThemeSwitcher } from '../../ui/ThemeSwitcher/ThemeSwitcher';
import styles from './MobileNavigation.module.css';
import { cx } from '../../../utils/cx';

/** Ancho desde el que se muestra la navegación de escritorio (igual que en Header.module.css). */
const DESKTOP_QUERY = '(min-width: 1180px)';
/** Respaldo si no llega animationend (pestaña en segundo plano, navegador sin animaciones). */
const CLOSE_FALLBACK_MS = 450;

/**
 * Menú para pantallas táctiles y estrechas: panel lateral sobre un <dialog> modal nativo.
 * El navegador aporta la captura del foco, el fondo inerte y Escape; aquí se añaden la animación
 * de salida, el cierre al navegar o al pasar a escritorio, y la devolución del foco al botón.
 */
export function MobileNavigation({ className }: { readonly className?: string | undefined }) {
  const { locale, t } = useI18n();
  const { pathname } = useLocation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const dialogId = useId();
  const titleId = useId();

  const finishClose = useCallback((restoreFocus: boolean) => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    delete dialog.dataset.closing;
    if (dialog.open) dialog.close();
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  /** Cierre animado (botón, Escape, clic en el fondo): al terminar, el foco vuelve al botón del menú. */
  const close = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog?.open || dialog.dataset.closing) return;
    dialog.dataset.closing = 'true';
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      dialog.removeEventListener('animationend', onEnd);
      window.clearTimeout(timer);
      finishClose(true);
    };
    const onEnd = (event: AnimationEvent) => {
      if (event.target === dialog) finish();
    };
    dialog.addEventListener('animationend', onEnd);
    const timer = window.setTimeout(finish, CLOSE_FALLBACK_MS);
  }, [finishClose]);

  const openMenu = () => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
    setOpen(true);
  };

  // Cualquier otra navegación (atrás/adelante) también cierra el menú.
  useEffect(() => {
    finishClose(false);
  }, [pathname, finishClose]);

  // Si la ventana pasa a escritorio con el menú abierto, se cierra (la navegación completa ya es visible).
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(DESKTOP_QUERY);
    const onChange = () => {
      if (query.matches) finishClose(false);
    };
    query.addEventListener('change', onChange);
    return () => {
      query.removeEventListener('change', onChange);
    };
  }, [finishClose]);

  return (
    <>
      <IconButton
        ref={triggerRef}
        className={className}
        variant="secondary"
        label={open ? t.header.closeMenu : t.header.openMenu}
        icon={<Menu aria-hidden="true" />}
        aria-expanded={open}
        aria-controls={dialogId}
        aria-haspopup="dialog"
        onClick={openMenu}
      />
      <dialog
        ref={dialogRef}
        id={dialogId}
        className={styles.dialog}
        aria-labelledby={titleId}
        onCancel={(event) => {
          // Escape: se reemplaza el cierre instantáneo por el animado.
          event.preventDefault();
          close();
        }}
        onClick={(event) => {
          // Un clic en el fondo oscurecido (fuera del panel) llega al propio <dialog>.
          if (event.target === event.currentTarget) close();
        }}
      >
        <div className={styles.panel}>
          <div className={styles.top}>
            <BrandLogo
              variant="compact"
              className={styles.brand}
              onClick={() => {
                finishClose(false);
              }}
            />
            <h2 id={titleId} className="visually-hidden">
              {t.header.menuTitle}
            </h2>
            <IconButton label={t.header.closeMenu} icon={<X aria-hidden="true" />} onClick={close} />
          </div>

          <nav aria-label={t.nav.label}>
            <ul className={styles.list}>
              {NAV_ITEMS.map(({ id, path }, index) => (
                <li key={id}>
                  <NavLink
                    to={localePath(locale, path)}
                    end={path === ''}
                    className={cx(styles.link)}
                    onClick={() => {
                      // Se cierra ANTES de navegar: así el foco puede pasar al contenido nuevo.
                      finishClose(false);
                    }}
                  >
                    <span className={styles.index} aria-hidden="true">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className={styles.label}>{t.nav[id]}</span>
                    <ChevronRight className={styles.chevron} aria-hidden="true" />
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>

          <section className={styles.preferences} aria-labelledby={`${titleId}-prefs`}>
            <h3 id={`${titleId}-prefs`} className={styles.sectionTitle}>
              {t.header.preferences}
            </h3>
            <LanguageSwitcher placement="menu" large />
            <ThemeSwitcher showLabels />
          </section>

          <SocialLinks variant="labeled" className={styles.social} />

          <p className={styles.slogan} lang="en">
            Engineering ideas. Building solutions.
          </p>
        </div>
      </dialog>
    </>
  );
}
