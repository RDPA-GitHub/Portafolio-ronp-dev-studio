import { Badge } from '../ds/special';
import { Button } from '../ds/actions';

const ITEMS = [
  ['Contraste', 'Texto ≥ 4,5:1 y componentes/foco ≥ 3:1 en ambos temas, verificado por script (100/100 pares).', 'Verificado en tokens'],
  ['Reflujo', 'Sin desplazamiento horizontal de 320 a 1920 px: medido en 7 anchos × 3 páginas.', 'Verificado por medición'],
  ['Teclado', 'Todo es alcanzable con Tab; orden lógico; Esc cierra modales y drawers; flechas en la galería.', 'Diseñado, probar en P019'],
  ['Foco visible', 'Anillo de 2 px con 3 px de separación, cian en oscuro y azul en claro; nunca se elimina.', 'Implementado'],
  ['Semántica', 'Landmarks (header, nav, main, footer), un h1 por página, listas reales, <dialog> nativo, role="switch".', 'Implementado'],
  ['Lectores de pantalla', 'Botones de ícono con nombre accesible; errores con role="alert"; toasts en región aria-live; decorados con aria-hidden.', 'Implementado, sin prueba con lector'],
  ['Estados sin depender del color', 'Error, éxito y estado de proyecto llevan ícono y texto.', 'Implementado'],
  ['Áreas táctiles', 'Todos ≥ 24 px (mínimo AA); botones, campos, casillas e interruptores ≥ 44 px; navegación y chips 36 px; segmentados 32 px.', 'Implementado'],
  ['Movimiento reducido', 'Con prefers-reduced-motion se desactivan flotación, rotación, apariciones y desplazamiento suave.', 'Implementado'],
  ['Idioma', 'lang en el documento y en el bloque de contenido al cambiar ES/EN.', 'Implementado'],
  ['Saltar al contenido', 'Primer elemento enfocable de cada página.', 'Implementado'],
] as const;

export function Accesibilidad() {
  return (
    <div className="sd-page">
      <header className="sd-head">
        <span className="t-overline">WCAG 2.2 · nivel AA (objetivo)</span>
        <h1 className="t-h1">Accesibilidad</h1>
        <p className="t-body-lg">Objetivo AA. <strong>No se declara conformidad</strong>: el contraste está medido; el resto está diseñado e implementado en el prototipo y se validará con axe, teclado y lector de pantalla en las fases de pruebas.</p>
      </header>
      <div className="sd-scroll"><table className="sd-table"><thead><tr><th>Criterio</th><th>Cómo se cumple</th><th>Estado</th></tr></thead>
        <tbody>{ITEMS.map(([a, b, c]) => <tr key={a}><td><strong>{a}</strong></td><td>{b}</td><td><Badge tone={c.startsWith('Verificado') ? 'success' : c.startsWith('Implementado') ? 'info' : 'warning'}>{c}</Badge></td></tr>)}</tbody></table></div>
      <section className="sd-section" aria-labelledby="foc">
        <h2 id="foc">Prueba el foco</h2>
        <p>Pulsa Tab sobre estos controles.</p>
        <div className="sd-themes">
          {(['dark', 'light'] as const).map((t) => <div key={t} data-theme={t} className="sd-row"><Button variant="primary">Primario</Button><Button variant="outline">Outline</Button><a href="#" style={{ color: 'var(--color-text-link)' }}>Enlace</a></div>)}
        </div>
      </section>
    </div>
  );
}
