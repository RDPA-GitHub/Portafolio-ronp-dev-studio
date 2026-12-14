import { Ban, Check } from 'lucide-react';
import { Isotipo } from '../brand/Isotipo';
import { Badge } from '../ds/special';

// Los SVG/PNG de marca se sirven desde public/brand (copiados por scripts/sync-assets.mjs).
const L = (n: string) => `./brand/svg/${n}.svg`;

const tile = (bg: string, children: React.ReactNode, label: string, dark = false) => (
  <figure style={{ margin: 0, display: 'grid', gap: 8 }}>
    <div style={{ display: 'grid', placeItems: 'center', minHeight: 180, padding: 24, borderRadius: 16, background: bg, border: '1px solid var(--color-border)' }}>{children}</div>
    <figcaption className="t-meta" style={{ color: dark ? undefined : undefined }}>{label}</figcaption>
  </figure>
);

const MAL = [
  ['Deformar o estirar', { transform: 'scaleX(1.35)' }],
  ['Rotar o inclinar', { transform: 'rotate(-14deg)' }],
  ['Cambiar colores fuera de la paleta', { filter: 'hue-rotate(150deg) saturate(1.6)' }],
  ['Sombras o efectos agresivos', { filter: 'drop-shadow(6px 6px 0 #F87171) drop-shadow(-4px -4px 0 #FBBF24)' }],
  ['Poco contraste con el fondo', { opacity: .18 }],
  ['Recortar o tapar piezas', { clipPath: 'inset(0 38% 0 0)' }],
] as const;

export function Marca() {
  return (
    <div className="sd-page">
      <header className="sd-head">
        <span className="t-overline">Identidad corporativa</span>
        <h1 className="t-h1">Marca y logotipo</h1>
        <p className="t-body-lg">Jerarquía: <strong>RONP Dev Studio</strong> (identidad tecnológica) → <strong>Ronald Peña</strong> (autor, fundador y desarrollador) → <em>Engineering ideas. Building solutions.</em> (eslogan).</p>
      </header>

      <section className="sd-section" aria-labelledby="geo">
        <h2 id="geo">Geometría: original vs. versión azul</h2>
        <p>La forma se vectorizó directamente desde REF-001 y solo se reemplazó el color. Superposición: verde = coincide, rojo/azul = diferencias de borde (≤ 1 px).</p>
        <div className="sd-grid" style={{ ['--min' as string]: '240px' }}>
          {tile('#000', <img src="./brand/ref/REF-001-logo-original.png" alt="REF-001: logotipo original con degradado rojo, magenta e índigo" style={{ maxHeight: 150 }} />, 'REF-001 · original')}
          {tile('#050D19', <Isotipo variant="principal" height={130} title="Isotipo azul" />, 'Isotipo principal · degradado azul')}
          {tile('#050D19', <img src="./brand/evidencias/geometria-superposicion.png" alt="Superposición de siluetas: casi todo en verde, coincidencia del 98,8 %" style={{ maxHeight: 150 }} />, 'Superposición · IoU 0,988')}
        </div>
        <div className="sd-row">
          {['#67E8F9', '#06D5F5', '#008BFF', '#0057D9', '#123BBF'].map((c) => (
            <span key={c} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}><span style={{ width: 28, height: 28, borderRadius: 8, background: c, boxShadow: 'inset 0 0 0 1px rgb(255 255 255 / .15)' }} /><code className="sd-code">{c}</code></span>
          ))}
        </div>
      </section>

      <section className="sd-section" aria-labelledby="var">
        <h2 id="var">Variantes</h2>
        <div className="sd-grid" style={{ ['--min' as string]: '260px' }}>
          {tile('#050D19', <img src={L('ronp-isotipo-oscuro')} alt="Isotipo para fondo oscuro" style={{ height: 110 }} />, 'Isotipo · fondo oscuro')}
          {tile('#F5F8FC', <img src={L('ronp-isotipo-claro')} alt="Isotipo para fondo claro" style={{ height: 110 }} />, 'Isotipo · fondo claro')}
          {tile('#0057D9', <img src={L('ronp-isotipo-blanco')} alt="Isotipo monocromo blanco" style={{ height: 110 }} />, 'Monocromo blanco')}
          {tile('#FFFFFF', <img src={L('ronp-isotipo-negro')} alt="Isotipo monocromo oscuro" style={{ height: 110 }} />, 'Monocromo oscuro')}
          {tile('#050D19', <img src={L('ronp-horizontal-oscuro')} alt="Logotipo horizontal RONP Dev Studio, fondo oscuro" style={{ width: '100%', maxWidth: 300 }} />, 'Horizontal · oscuro')}
          {tile('#F5F8FC', <img src={L('ronp-horizontal-claro')} alt="Logotipo horizontal RONP Dev Studio, fondo claro" style={{ width: '100%', maxWidth: 300 }} />, 'Horizontal · claro')}
          {tile('#050D19', <img src={L('ronp-vertical-oscuro')} alt="Logotipo vertical, fondo oscuro" style={{ height: 160 }} />, 'Vertical · oscuro')}
          {tile('#F5F8FC', <img src={L('ronp-vertical-claro')} alt="Logotipo vertical, fondo claro" style={{ height: 160 }} />, 'Vertical · claro')}
          {tile('#050D19', <img src={L('ronp-firma-oscuro')} alt="Logotipo con firma by Ronald Peña, fondo oscuro" style={{ width: '100%', maxWidth: 380 }} />, 'Con firma del autor · oscuro')}
          {tile('#F5F8FC', <img src={L('ronp-firma-claro')} alt="Logotipo con firma by Ronald Peña, fondo claro" style={{ width: '100%', maxWidth: 380 }} />, 'Con firma del autor · claro')}
          {tile('#050D19', <div style={{ display: 'flex', alignItems: 'end', gap: 18 }}><img src={L('ronp-app-icon')} alt="Ícono de aplicación" style={{ width: 120 }} /><img src={L('ronp-app-icon')} alt="" style={{ width: 48 }} /><img src={L('favicon')} alt="Favicon" style={{ width: 32 }} /><img src={L('favicon')} alt="" style={{ width: 16 }} /></div>, 'Ícono móvil 120/48 · favicon 32/16')}
          {tile('linear-gradient(135deg,#0C1C30,#050D19)', <div style={{ position: 'relative', width: '100%', height: 140, display: 'grid', placeItems: 'center' }}><img src={L('ronp-marca-agua-sobre-oscuro')} alt="Marca de agua" style={{ height: 130, position: 'absolute' }} /><span className="t-meta" style={{ position: 'relative' }}>contenido sobre marca de agua</span></div>, 'Marca de agua discreta (6 %)')}
        </div>
        {tile('#050D19', <img src="./brand/png/og-image.png" alt="Imagen para compartir en redes (Open Graph)" style={{ width: '100%', maxWidth: 720, borderRadius: 10 }} />, 'Imagen Open Graph 1200×630')}
      </section>

      <section className="sd-section" aria-labelledby="pro">
        <h2 id="pro">Área de protección y tamaños mínimos</h2>
        <p>Unidad <strong>X</strong> = grosor de la barra superior del isotipo (≈ 23 % de su altura). Alrededor del logotipo se deja libre al menos 1X.</p>
        <div className="sd-grid" style={{ ['--min' as string]: '300px' }}>
          <div className="sd-panel" style={{ display: 'grid', placeItems: 'center', background: '#050D19' }}>
            <div style={{ position: 'relative', padding: 34, outline: '1px dashed #06D5F5', outlineOffset: 0 }}>
              <div style={{ outline: '1px solid rgb(6 213 245 / .35)' }}><img src={L('ronp-horizontal-oscuro')} alt="Logotipo con área de protección marcada" style={{ height: 80, display: 'block' }} /></div>
              <span className="t-meta" style={{ position: 'absolute', top: 8, left: '50%', translate: '-50% 0', color: '#67E8F9' }}>1X</span>
              <span className="t-meta" style={{ position: 'absolute', left: 6, top: '50%', translate: '0 -50%', color: '#67E8F9' }}>1X</span>
            </div>
          </div>
          <div className="sd-panel">
            <table className="sd-table"><thead><tr><th>Pieza</th><th>Digital</th><th>Impreso</th></tr></thead>
              <tbody>
                <tr><td>Isotipo</td><td>16 px (favicon) · 24 px en UI</td><td>8 mm</td></tr>
                <tr><td>Horizontal</td><td>120 px de ancho</td><td>30 mm</td></tr>
                <tr><td>Vertical</td><td>80 px de ancho</td><td>20 mm</td></tr>
                <tr><td>Con firma</td><td>220 px de ancho</td><td>55 mm</td></tr>
              </tbody></table>
          </div>
        </div>
      </section>

      <section className="sd-section" aria-labelledby="mal">
        <h2 id="mal">Usos incorrectos</h2>
        <div className="sd-grid" style={{ ['--min' as string]: '180px' }}>
          {MAL.map(([t, st]) => (
            <figure key={t} style={{ margin: 0, display: 'grid', gap: 8 }}>
              <div style={{ position: 'relative', display: 'grid', placeItems: 'center', height: 130, borderRadius: 14, background: t.startsWith('Poco') ? '#0B47C9' : 'var(--color-surface)', border: '1px solid var(--color-border)', overflow: 'hidden' }}>
                <div style={st}><Isotipo variant="principal" height={70} /></div>
                <Ban aria-hidden="true" style={{ position: 'absolute', top: 8, right: 8, width: 20, color: 'var(--color-error)' }} />
              </div>
              <figcaption className="t-body-sm">{t}</figcaption>
            </figure>
          ))}
        </div>
        <div className="sd-row"><Check aria-hidden="true" style={{ color: 'var(--color-success)' }} /><span className="t-body-sm">Siempre: geometría intacta, colores de la paleta, contraste suficiente y área de protección.</span> <Badge tone="info">Ver BRAND_GUIDELINES.md</Badge></div>
      </section>
    </div>
  );
}
