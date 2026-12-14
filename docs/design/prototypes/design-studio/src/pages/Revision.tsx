import { Isotipo } from '../brand/Isotipo';
import { Badge } from '../ds/special';
import { Callout } from '../ds/feedback';

// Una sola revisión para todas las decisiones visuales de P001.
const DECISIONES = [
  ['D1', 'Geometría del isotipo', 'Re-vectorizado directamente desde REF-001 (coincidencia de silueta 98,8 %). El vector anterior del panel difería (88 %): se reemplaza.', 'Marca y logotipo'],
  ['D2', 'Degradado azul', '#67E8F9 → #06D5F5 → #008BFF → #0057D9 → #123BBF, diagonal arriba-izquierda → abajo-derecha. Variantes para fondo oscuro y claro.', 'Marca y logotipo'],
  ['D3', 'Logotipo', '«RONP» Manrope 800 + «DEV STUDIO» espaciado en cyan. Firma: «by Ronald Peña».', 'Marca y logotipo'],
  ['D4', 'Paleta', 'Valores del prompt conservados salvo 3 ajustes por contraste: botón primario oscuro #0066E0→#0057D9 (texto blanco 5,3:1), énfasis claro #0075BE→#006AAD, advertencia clara #A14A08.', 'Color'],
  ['D5', 'Tipografía', 'Manrope (títulos) + Inter (lectura y UI) + JetBrains Mono (técnico). Todas OFL, autoalojadas. Space Grotesk evaluada y descartada.', 'Tipografía'],
  ['D6', 'Escena del hero', 'Isotipo con anillo y luz ambiental + tarjeta de editor de código + tarjeta de arquitectura real. Sin personas, sin fotos, sin WebGL.', 'Inicio (concepto)'],
  ['D7', 'Movimiento', 'Solo transform/opacity; 150/240/320/420 ms; movimiento ambiental mínimo y desactivable; sin Three.js ni librerías de animación.', 'Movimiento'],
  ['D8', 'Iconografía', 'Lucide (ISC) para la interfaz, Simple Icons (CC0) para tecnologías, glifo propio para LinkedIn.', 'Componentes'],
] as const;

export function Revision() {
  return (
    <div className="sd-page">
      <header className="sd-head">
        <span className="t-overline">P001 · Identidad visual y sistema de diseño</span>
        <h1 className="t-h1">Deep Ocean Studio</h1>
        <p className="t-body-lg">Esta es la revisión única de P001. Recorre las secciones del menú; cada una muestra el diseño funcionando en los temas claro y oscuro. La aprobación definitiva corresponde a Ronald Peña.</p>
      </header>

      <div className="sd-themes">
        {(['dark', 'light'] as const).map((t) => (
          <div key={t} data-theme={t} style={{ display: 'grid', placeItems: 'center', gap: 18, padding: 40, background: 'radial-gradient(120% 90% at 80% 10%, var(--color-ambient-1), transparent 60%), var(--color-background)' }}>
            <Isotipo height={140} title="Isotipo RONP" />
            <div style={{ textAlign: 'center' }}>
              <div className="logotipo__main" style={{ fontSize: '1.75rem' }}>RONP</div>
              <div className="logotipo__sub" style={{ fontSize: '.75rem', marginTop: 8 }}>DEV STUDIO</div>
            </div>
            <span className="t-meta">{t === 'dark' ? 'Tema oscuro (nativo)' : 'Tema claro (independiente)'}</span>
          </div>
        ))}
      </div>

      <section className="sd-section" aria-labelledby="dec">
        <h2 id="dec">Decisiones a aprobar</h2>
        <p>Si apruebas todo, se marca P001 como aprobado y P002 parte de estos tokens y componentes. Puedes pedir cambios puntuales por número.</p>
        <div className="sd-scroll">
          <table className="sd-table">
            <thead><tr><th>#</th><th>Decisión</th><th>Propuesta</th><th>Dónde verla</th></tr></thead>
            <tbody>{DECISIONES.map(([n, d, p, w]) => <tr key={n}><td><Badge tone="accent" plain>{n}</Badge></td><td><strong>{d}</strong></td><td>{p}</td><td className="t-muted">{w}</td></tr>)}</tbody>
          </table>
        </div>
      </section>

      <section className="sd-section" aria-labelledby="ref">
        <h2 id="ref">Referencias</h2>
        <div className="sd-grid" style={{ ['--min' as string]: '300px' }}>
          <Callout tone="success" title="Analizadas: REF-001 y REF-002">Logotipo original y propuesta inicial del portafolio.</Callout>
          <Callout tone="warning" title="No recibidas: REF-003, REF-004 y REF-005">Identidad corporativa, modo oscuro y modo claro. No se afirma haberlas analizado; el concepto se construyó desde REF-002 y las especificaciones del prompt. Al recibirlas se comparan y se ajusta.</Callout>
          <Callout tone="info" title="Contenido provisional">Textos y proyectos son marcadores pendientes de validación. No hay cifras, años de experiencia, clientes ni certificaciones.</Callout>
        </div>
      </section>
    </div>
  );
}
