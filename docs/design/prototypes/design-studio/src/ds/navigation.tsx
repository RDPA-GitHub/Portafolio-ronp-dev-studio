import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronRight, Monitor, Moon, Sun } from 'lucide-react';
import type { ThemePref } from '../lib/theme';
import type { Lang } from '../lib/i18n';
import s from './ds.module.css';

/** Navegación en píldora con indicador animado que se desplaza hasta la sección activa. */
export function NavPills({ items, active, onSelect, label = 'Principal' }:
  { items: readonly string[]; active: number; onSelect?: (i: number) => void; label?: string }) {
  const listRef = useRef<HTMLDivElement>(null);
  const [ind, setInd] = useState({ x: 0, w: 0 });
  const [ready, setReady] = useState(false); // sin transición en la primera colocación
  useLayoutEffect(() => {
    const measure = () => {
      const el = listRef.current?.querySelectorAll<HTMLElement>('[data-nav-item]')[active];
      if (el) setInd({ x: el.offsetLeft, w: el.offsetWidth });
    };
    measure();
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    const ro = new ResizeObserver(measure); if (listRef.current) ro.observe(listRef.current);
    document.fonts?.ready.then(measure);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); };
  }, [active, items]);
  return (
    <nav aria-label={label}>
      <div className={s.nav} ref={listRef}>
        <span className={s.navIndicator} style={{ transform: `translateX(${ind.x}px)`, width: ind.w, transition: ready ? undefined : 'none', opacity: ind.w ? 1 : 0 }} aria-hidden="true" />
        {items.map((it, i) => (
          <a key={it} href="#" data-nav-item className={s.navItem} aria-current={i === active ? 'page' : undefined}
             onClick={(e) => { e.preventDefault(); onSelect?.(i); }}>{it}</a>
        ))}
      </div>
    </nav>
  );
}

export function Breadcrumbs({ items }: { items: string[] }) {
  return (
    <nav aria-label="Ruta de navegación" className={s.breadcrumbs}>
      <ol>
        {items.map((it, i) => (
          <li key={it}>
            {i < items.length - 1 ? <><a href="#">{it}</a><ChevronRight aria-hidden="true" /></> : <span aria-current="page">{it}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange }:
  { label: string; value: T; options: { value: T; label: string; icon?: ReactNode; hideLabel?: boolean }[]; onChange: (v: T) => void }) {
  return (
    <div className={s.segmented} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}
                aria-label={o.hideLabel ? o.label : undefined} title={o.hideLabel ? o.label : undefined}>
          {o.icon}{!o.hideLabel && o.label}
        </button>
      ))}
    </div>
  );
}

export function ThemeSelector({ value, onChange, labels, compact = true }:
  { value: ThemePref; onChange: (v: ThemePref) => void; labels: { theme: string; light: string; dark: string; system: string }; compact?: boolean }) {
  return (
    <Segmented label={labels.theme} value={value} onChange={onChange} options={[
      { value: 'light', label: labels.light, icon: <Sun aria-hidden="true" />, hideLabel: compact },
      { value: 'dark', label: labels.dark, icon: <Moon aria-hidden="true" />, hideLabel: compact },
      { value: 'system', label: labels.system, icon: <Monitor aria-hidden="true" />, hideLabel: compact },
    ]} />
  );
}

export function LanguageSelector({ value, onChange, label }: { value: Lang; onChange: (v: Lang) => void; label: string }) {
  return (
    <Segmented label={label} value={value} onChange={onChange} options={[
      { value: 'es', label: 'ES' }, { value: 'en', label: 'EN' },
    ]} />
  );
}
