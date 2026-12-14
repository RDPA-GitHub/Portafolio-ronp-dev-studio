import { useState } from 'react';
import { Play } from 'lucide-react';
import { Button } from '../ds/actions';
import { Badge } from '../ds/special';
import { usePrefersReducedMotion } from '../lib/theme';

const DUR = [
  ['--motion-duration-micro', '150 ms', 'Microinteracciones: hover, press, toggles, tooltips'],
  ['--motion-duration-component', '240 ms', 'Componentes: tarjetas, indicador de navegación, acordeones'],
  ['--motion-duration-panel', '320 ms', 'Modales, drawers, cambio de tema'],
  ['--motion-duration-page', '420 ms', 'Aparición progresiva y transiciones de página'],
  ['--motion-duration-ambient', '14 s +', 'Fondos ambientales (anillo, flotación): lentos y discretos'],
];
const EASE = [
  ['--motion-easing-standard', 'cubic-bezier(.2,0,0,1)', 'Cambios de estado'],
  ['--motion-easing-out', 'cubic-bezier(.16,1,.3,1)', 'Entradas: llegan rápido y se asientan suave'],
  ['--motion-easing-in', 'cubic-bezier(.4,0,1,1)', 'Salidas'],
  ['--motion-easing-inout', 'cubic-bezier(.65,0,.35,1)', 'Movimiento ambiental continuo'],
];

export function Movimiento() {
  const reduced = usePrefersReducedMotion();
  const [k, setK] = useState(0);
  return (
    <div className="sd-page">
      <header className="sd-head">
        <span className="t-overline">Lenguaje de movimiento</span>
        <h1 className="t-h1">Movimiento</h1>
        <p className="t-body-lg">Preciso y sereno, como un instrumento: el movimiento explica cambios, nunca decora por decorar. Solo se animan <code className="sd-code">transform</code> y <code className="sd-code">opacity</code> (aceleradas por composición). Sin librerías de animación ni WebGL: CSS y unas pocas líneas de React bastan.</p>
        <div className="sd-row">{reduced ? <Badge tone="warning">Tu sistema pide movimiento reducido: las animaciones están desactivadas</Badge> : <Badge tone="success">Movimiento completo</Badge>}</div>
      </header>

      <section className="sd-section" aria-labelledby="dem">
        <h2 id="dem">Demostración</h2>
        <Button variant="primary" iconStart={<Play aria-hidden="true" />} onClick={() => setK(k + 1)}>Reproducir entrada</Button>
        <div key={k} className="sd-grid" style={{ ['--min' as string]: '200px' }}>
          {DUR.slice(0, 4).map(([v, d, u], i) => (
            <div key={v} className="sd-panel" style={{ animation: `demoIn var(${v}) var(--motion-easing-out) both`, animationDelay: `${i * 70}ms` }}>
              <span className="sd-label">{d}</span><p className="t-body-sm" style={{ marginTop: 6 }}>{u}</p>
            </div>
          ))}
        </div>
        <style>{`@keyframes demoIn { from { opacity: 0; transform: translateY(16px) scale(.98); } }`}</style>
      </section>

      <section className="sd-section" aria-labelledby="tok">
        <h2 id="tok">Duraciones y curvas</h2>
        <div className="sd-scroll"><table className="sd-table"><thead><tr><th>Token</th><th>Valor</th><th>Uso</th></tr></thead>
          <tbody>{[...DUR, ...EASE].map(([a, b, c]) => <tr key={a}><td><code className="sd-code">{a}</code></td><td>{b}</td><td>{c}</td></tr>)}</tbody></table></div>
      </section>

      <section className="sd-section" aria-labelledby="cat">
        <h2 id="cat">Catálogo</h2>
        <div className="sd-scroll"><table className="sd-table"><thead><tr><th>Patrón</th><th>Cómo</th><th>Con movimiento reducido</th></tr></thead>
          <tbody>
            <tr><td>Aparición progresiva</td><td>translateY 14 px + opacidad, 420 ms, escalonado 40–80 ms, una sola vez al entrar en pantalla</td><td>Contenido visible de inmediato</td></tr>
            <tr><td>Botones</td><td>Brillo + halo en hover (150 ms); press 1 px; ícono que se desplaza</td><td>Sin desplazamiento; color sí</td></tr>
            <tr><td>Tarjetas</td><td>Elevación −3 px, borde luminoso y flecha +3 px (240 ms)</td><td>Solo cambio de borde</td></tr>
            <tr><td>Indicador de navegación</td><td>La píldora se desliza hasta la sección activa (240 ms)</td><td>Salta sin animación</td></tr>
            <tr><td>Logotipo</td><td>Flotación de 10 px en 8 s; anillo que gira en 48 s</td><td>Estático</td></tr>
            <tr><td>Cambio de tema</td><td>Transición solo de colores, 320 ms</td><td>Instantáneo</td></tr>
            <tr><td>Modal / drawer</td><td>Fundido + 12 px (modal) o deslizamiento lateral/inferior (drawer), 320 ms</td><td>Solo fundido mínimo</td></tr>
            <tr><td>Galería</td><td>Fundido cruzado 240 ms entre imágenes</td><td>Corte directo</td></tr>
            <tr><td>Carga</td><td>Skeleton con brillo, spinner, barra indeterminada</td><td>Skeleton estático, spinner lento</td></tr>
            <tr><td>Fondos</td><td>Luz radial y rejilla de puntos estáticas; ondas SVG fijas</td><td>Igual (ya son estáticos)</td></tr>
          </tbody></table></div>
        <div className="sd-note">Prohibido: scroll hijacking, parallax agresivo, destellos, animaciones que bloqueen contenido o la navegación y efectos permanentes que distraigan. Three.js/WebGL queda fuera salvo que se demuestre su valor y se mida su costo (no se propone en P001).</div>
      </section>
    </div>
  );
}
