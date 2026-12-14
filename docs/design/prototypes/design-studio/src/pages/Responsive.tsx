import { useState } from 'react';
import { Segmented } from '../ds/navigation';

const SIZES = [
  { w: 1920, h: 1080, n: 'Desktop amplio' }, { w: 1440, h: 900, n: 'Desktop' }, { w: 1280, h: 800, n: 'Laptop' },
  { w: 1024, h: 768, n: 'Tablet horizontal' }, { w: 768, h: 1024, n: 'Tablet vertical' }, { w: 390, h: 844, n: 'Móvil' }, { w: 320, h: 640, n: 'Móvil compacto' },
];

export function Responsive() {
  const [scale, setScale] = useState<'fit' | 'half'>('fit');
  return (
    <div className="sd-page">
      <header className="sd-head">
        <span className="t-overline">Experiencia responsive</span>
        <h1 className="t-h1">Responsive</h1>
        <p className="t-body-lg">La página de inicio real cargada en las 7 resoluciones de referencia (cada marco es la aplicación funcionando, no una captura). Puedes desplazarte e interactuar dentro de cada una.</p>
        <Segmented label="Escala" value={scale} onChange={setScale} options={[{ value: 'fit', label: 'Ajustar al ancho' }, { value: 'half', label: '50 %' }]} />
      </header>
      <div style={{ display: 'grid', gap: 32 }}>
        {SIZES.map((s) => {
          const k = scale === 'half' ? 0.5 : Math.min(1, 1100 / s.w);
          return (
            <figure key={s.w} style={{ margin: 0, display: 'grid', gap: 10 }}>
              <figcaption className="sd-row"><strong>{s.n}</strong><code className="sd-code">{s.w} × {s.h}</code></figcaption>
              <div style={{ width: s.w * k, height: s.h * k, maxWidth: '100%', overflow: 'hidden', borderRadius: 14, border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-md)' }}>
                <iframe title={`Inicio a ${s.w} px`} src="./#/inicio-full" loading="lazy" style={{ width: s.w, height: s.h, border: 0, transform: `scale(${k})`, transformOrigin: '0 0' }} />
              </div>
            </figure>
          );
        })}
      </div>
      <section className="sd-section" aria-labelledby="reg">
        <h2 id="reg">Reglas por componente</h2>
        <div className="sd-scroll"><table className="sd-table"><thead><tr><th>Elemento</th><th>≥ 1180 px</th><th>768–1179 px</th><th>&lt; 768 px</th></tr></thead>
          <tbody>
            <tr><td>Navegación</td><td>Píldoras completas + GitHub/LinkedIn + idioma + tema</td><td>Botón menú + herramientas</td><td>Solo botón menú → hoja inferior con todo</td></tr>
            <tr><td>Hero</td><td>2 columnas (texto | composición)</td><td>1 columna, composición arriba</td><td>1 columna; composición reducida; tecnologías en 3×2</td></tr>
            <tr><td>Logotipo</td><td>Horizontal 34 px</td><td>Horizontal 34 px</td><td>Horizontal 34 px (isotipo solo si &lt; 340 px de ancho útil)</td></tr>
            <tr><td>Tipografía</td><td colSpan={3}>Fluida con clamp(): el Display va de 44 px (320) a 88 px (≥ 1440)</td></tr>
            <tr><td>Tarjetas</td><td>3 por fila</td><td>2 por fila</td><td>1 por fila, área táctil completa</td></tr>
            <tr><td>Galerías</td><td colSpan={2}>Imagen grande + miniaturas</td><td>Deslizar con el dedo; miniaturas con scroll horizontal</td></tr>
            <tr><td>Formularios</td><td>2 columnas</td><td>2 columnas</td><td>1 columna, controles de 52 px de alto</td></tr>
            <tr><td>Modales</td><td colSpan={2}>Centrados, máx. 560 px</td><td>Ancho completo menos 16 px; menús como hoja inferior</td></tr>
            <tr><td>Animaciones</td><td>Completas</td><td>Completas</td><td>Sin flotación del hero (ahorro de batería)</td></tr>
            <tr><td>Riel de secciones</td><td>Visible (≥ 1280)</td><td colSpan={2}>Oculto</td></tr>
          </tbody></table></div>
      </section>
    </div>
  );
}
