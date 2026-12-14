import { useEffect, useState, type ComponentType } from 'react';
import { ClipboardCheck, Component, Gauge, Grid3x3, Home, Menu, MonitorSmartphone, Palette, Accessibility, Sparkles, Type, X } from 'lucide-react';
import { Isotipo } from './brand/Isotipo';
import { ThemeSelector } from './ds/navigation';
import { ToastProvider } from './ds/feedback';
import { useTheme } from './lib/theme';
import { Revision } from './pages/Revision';
import { Marca } from './pages/Marca';
import { Color } from './pages/Color';
import { Tipografia } from './pages/Tipografia';
import { Layout } from './pages/Layout';
import { Componentes } from './pages/Componentes';
import { Movimiento } from './pages/Movimiento';
import { Accesibilidad } from './pages/Accesibilidad';
import { Inicio, HomeConcept } from './pages/Inicio';
import { Responsive } from './pages/Responsive';

const PAGES: { id: string; label: string; icon: ComponentType<{ 'aria-hidden'?: boolean }>; C: ComponentType }[] = [
  { id: 'revision', label: 'Revisión', icon: ClipboardCheck, C: Revision },
  { id: 'inicio', label: 'Inicio (concepto)', icon: Home, C: Inicio },
  { id: 'marca', label: 'Marca y logotipo', icon: Sparkles, C: Marca },
  { id: 'color', label: 'Color', icon: Palette, C: Color },
  { id: 'tipografia', label: 'Tipografía', icon: Type, C: Tipografia },
  { id: 'layout', label: 'Espaciado y layout', icon: Grid3x3, C: Layout },
  { id: 'componentes', label: 'Componentes', icon: Component, C: Componentes },
  { id: 'movimiento', label: 'Movimiento', icon: Gauge, C: Movimiento },
  { id: 'responsive', label: 'Responsive', icon: MonitorSmartphone, C: Responsive },
  { id: 'accesibilidad', label: 'Accesibilidad', icon: Accessibility, C: Accesibilidad },
];

const route = () => window.location.hash.replace(/^#\/?/, '') || 'revision';

export function App() {
  const [r, setR] = useState(route);
  const [menu, setMenu] = useState(false);
  const theme = useTheme();
  useEffect(() => {
    const on = () => { setR(route()); setMenu(false); window.scrollTo({ top: 0 }); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  // Control de calidad: marca en <html> si hay desbordamiento horizontal (lo leen las pruebas con --dump-dom).
  useEffect(() => {
    // Se quita temporalmente el recorte (overflow-x: clip) para que no oculte un desbordamiento real.
    const check = () => {
      const clipped = [document.body, ...document.querySelectorAll<HTMLElement>('[data-clip-x]')];
      clipped.forEach((el) => { el.style.overflowX = 'visible'; });
      const over = document.documentElement.scrollWidth > window.innerWidth + 1;
      clipped.forEach((el) => { el.style.overflowX = ''; });
      document.documentElement.dataset.overflowX = String(over);
    };
    const t = window.setTimeout(check, 1500);
    window.addEventListener('resize', check);
    return () => { window.clearTimeout(t); window.removeEventListener('resize', check); };
  }, [r]);

  // Vista a pantalla completa del concepto (también la usan los iframes de Responsive).
  if (r.startsWith('inicio-full')) return <ToastProvider><HomeConcept standalone /></ToastProvider>;

  const page = PAGES.find((p) => p.id === r) ?? PAGES[0];
  return (
    <ToastProvider>
      <a className="skip-link" href="#studio-main" onClick={(e) => { e.preventDefault(); document.getElementById('studio-main')?.focus(); }}>Saltar al contenido</a>
      <div className="studio">
        <header className="studio__bar">
          <button className="studio__menu" aria-label={menu ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={menu} aria-controls="studio-nav" onClick={() => setMenu(!menu)}>
            {menu ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
          <a href="#/revision" className="studio__brand">
            <Isotipo height={26} />
            <span><strong>RONP Dev Studio</strong><small>Design Studio · P001</small></span>
          </a>
          <span className="studio__status" title="La aprobación corresponde al propietario">Pendiente de aprobación</span>
          <ThemeSelector value={theme.pref} onChange={theme.setPref} labels={{ theme: 'Tema', light: 'Claro', dark: 'Oscuro', system: 'Sistema' }} />
        </header>
        <nav id="studio-nav" className="studio__nav" data-open={menu || undefined} aria-label="Secciones del Design Studio">
          <ul>
            {PAGES.map((p) => (
              <li key={p.id}><a href={`#/${p.id}`} aria-current={p.id === page.id ? 'page' : undefined}><p.icon aria-hidden />{p.label}</a></li>
            ))}
          </ul>
          <p className="studio__nav-foot">Prototipo aislado y reversible.<br />No es el frontend definitivo.</p>
        </nav>
        <main id="studio-main" className="studio__main" tabIndex={-1}>
          <page.C />
        </main>
      </div>
    </ToastProvider>
  );
}
