import report from '../styles/contrast-report.json';
import { Badge } from '../ds/special';

const PRIM: [string, string[]][] = [
  ['ocean', ['950', '925', '900', '850', '800', '750', '700', '600', '550', '400', '300']],
  ['mist', ['200', '150', '100', '50', '0']],
  ['ink', ['900', '700', '600', '500', '400', '300']],
  ['cyan', ['300', '400', '600', '700', '800']],
  ['blue', ['400', '500', '550', '600', '700', '800']],
  ['green', ['400', '700']], ['amber', ['400', '800']], ['red', ['400', '700']], ['sky', ['400', '700']],
];

const SEM = ['background', 'background-secondary', 'surface', 'surface-elevated', 'border', 'border-strong', 'text-primary', 'text-secondary', 'text-tertiary',
  'accent', 'accent-emphasis', 'text-link', 'action-primary', 'focus', 'success', 'warning', 'error', 'info', 'disabled-bg', 'disabled-text', 'state-selected', 'loading-base'];

const STATES = [
  ['Éxito', 'success', 'Mensaje enviado correctamente'], ['Advertencia', 'warning', 'Revisa los campos marcados'],
  ['Error', 'error', 'No se pudo enviar el formulario'], ['Información', 'info', 'Contenido pendiente de validación'],
] as const;

function Swatch({ v, name, sub }: { v: string; name: string; sub?: string }) {
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <span style={{ height: 56, borderRadius: 12, background: `var(${v})`, boxShadow: 'inset 0 0 0 1px var(--color-border)' }} />
      <span style={{ font: '600 .8125rem/1.2 var(--font-body)' }}>{name}</span>
      {sub && <code className="sd-code" style={{ fontSize: '.6875rem' }}>{sub}</code>}
    </div>
  );
}

export function Color() {
  return (
    <div className="sd-page">
      <header className="sd-head">
        <span className="t-overline">Sistema cromático</span>
        <h1 className="t-h1">Color</h1>
        <p className="t-body-lg">Tres niveles: primitivos (valores) → semánticos (intención, uno por tema) → componentes. Los componentes solo usan semánticos. El modo claro no es una inversión del oscuro: tiene sus propios valores.</p>
      </header>

      <section className="sd-section" aria-labelledby="sem">
        <h2 id="sem">Semánticos por tema</h2>
        <div className="sd-themes">
          {(['dark', 'light'] as const).map((t) => (
            <div key={t} data-theme={t}>
              <div className="sd-label" style={{ marginBottom: 14 }}>{t === 'dark' ? 'Oscuro' : 'Claro'}</div>
              <div className="sd-grid" style={{ ['--min' as string]: '120px' }}>
                {SEM.map((k) => <Swatch key={k} v={`--color-${k}`} name={k} sub={`--color-${k}`} />)}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="sd-section" aria-labelledby="est">
        <h2 id="est">Estados y retroalimentación</h2>
        <p>El estado nunca depende solo del color: siempre va acompañado de ícono y texto.</p>
        <div className="sd-themes">
          {(['dark', 'light'] as const).map((t) => (
            <div key={t} data-theme={t} style={{ display: 'grid', gap: 10 }}>
              {STATES.map(([l, k, txt]) => (
                <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderRadius: 12, background: `var(--color-${k}-subtle)`, border: `1px solid color-mix(in srgb, var(--color-${k}) 40%, transparent)` }}>
                  <strong style={{ color: `var(--color-${k})`, minWidth: 110 }}>{l}</strong><span style={{ fontSize: '.875rem' }}>{txt}</span>
                </div>
              ))}
              <div className="sd-row">
                <span style={{ padding: '8px 12px', borderRadius: 10, outline: '2px solid var(--color-focus)', outlineOffset: 3 }}>Foco de teclado</span>
                <span style={{ padding: '8px 12px', borderRadius: 10, background: 'var(--color-state-selected)' }}>Activo / seleccionado</span>
                <span style={{ padding: '8px 12px', borderRadius: 10, background: 'var(--color-disabled-bg)', color: 'var(--color-disabled-text)' }}>Deshabilitado</span>
                <span style={{ width: 90, height: 12, borderRadius: 6, background: 'var(--gradient-brand)' }} aria-label="Indicador de carga" />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="sd-section" aria-labelledby="prim">
        <h2 id="prim">Primitivos</h2>
        {PRIM.map(([fam, shades]) => (
          <div key={fam} style={{ display: 'grid', gap: 8 }}>
            <span className="sd-label">{fam}</span>
            <div className="sd-grid" style={{ ['--min' as string]: '96px' }}>
              {shades.map((s) => <Swatch key={s} v={`--color-${fam}-${s}`} name={s} />)}
            </div>
          </div>
        ))}
      </section>

      <section className="sd-section" aria-labelledby="con">
        <h2 id="con">Contraste verificado (WCAG 2.2)</h2>
        <p>Calculado por <code className="sd-code">scripts/build-tokens.mjs</code> en cada generación: {report.length} pares, {report.filter((r) => r.ok).length} cumplen. Texto ≥ 4,5:1; componentes y foco ≥ 3:1.</p>
        <div className="sd-scroll" style={{ maxHeight: 460, overflowY: 'auto', border: '1px solid var(--color-border)', borderRadius: 14 }}>
          <table className="sd-table">
            <thead><tr><th>Tema</th><th>Primer plano</th><th>Fondo</th><th>Muestra</th><th>Ratio</th><th>Mín.</th><th>Estado</th></tr></thead>
            <tbody>
              {report.map((r, i) => (
                <tr key={i}>
                  <td>{r.theme}</td><td><code className="sd-code">{r.fg}</code></td><td><code className="sd-code">{r.bg}</code></td>
                  <td><span style={{ display: 'inline-block', padding: '4px 10px', borderRadius: 8, background: r.bgHex, color: r.fgHex, fontWeight: 600 }}>Aa</span></td>
                  <td>{r.ratio.toFixed(2)}:1</td><td>{r.min}:1</td><td><Badge tone={r.ok ? 'success' : 'error'}>{r.ok ? 'Cumple' : 'No cumple'}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
