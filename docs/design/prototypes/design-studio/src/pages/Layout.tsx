const SPACE = ['1', '2', '3', '4', '5', '6', '8', '10', '12', '16', '20', '24', '32'];
const RADII = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', 'pill'];
const SHADOWS = ['sm', 'md', 'elevated', 'glow'];
const Z = [['base', 0], ['raised', 1], ['sticky', 100], ['header', 200], ['dropdown', 300], ['drawer', 400], ['overlay', 500], ['modal', 600], ['toast', 700], ['tooltip', 800], ['skip-link', 900]];

export function Layout() {
  return (
    <div className="sd-page">
      <header className="sd-head">
        <span className="t-overline">Composición</span>
        <h1 className="t-h1">Espaciado y layout</h1>
        <p className="t-body-lg">Base de 4 px con ritmo de 8 px. Cuadrícula de 12 columnas en escritorio, 8 en tablet y 4 en móvil, con ancho máximo de contenido de 1320 px para que las pantallas grandes no separen demasiado los bloques.</p>
      </header>

      <section className="sd-section" aria-labelledby="grid">
        <h2 id="grid">Cuadrícula (redimensiona la ventana)</h2>
        <div className="grid-12" style={{ padding: 12, borderRadius: 14, background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}>
          {Array.from({ length: 12 }, (_, i) => <div key={i} style={{ height: 64, borderRadius: 6, background: 'var(--color-accent-subtle)', boxShadow: 'inset 0 0 0 1px var(--color-border-subtle)', display: 'grid', placeItems: 'center', font: '500 .75rem var(--font-mono)', color: 'var(--color-text-tertiary)' }}>{i + 1}</div>)}
        </div>
        <div className="sd-scroll"><table className="sd-table">
          <thead><tr><th>Rango</th><th>Columnas</th><th>Medianil</th><th>Margen lateral</th><th>Alto de navegación</th></tr></thead>
          <tbody>
            <tr><td>320–767 px</td><td>4</td><td>16 px</td><td>16–30 px (4vw)</td><td>64 px</td></tr>
            <tr><td>768–1023 px</td><td>8</td><td>20 px</td><td>31–41 px</td><td>64 px</td></tr>
            <tr><td>1024–1439 px</td><td>12</td><td>24 px</td><td>41–48 px</td><td>72 px</td></tr>
            <tr><td>≥ 1440 px</td><td>12 (contenido ≤ 1320 px, centrado)</td><td>24 px</td><td>48 px + espacio sobrante</td><td>72 px</td></tr>
          </tbody></table></div>
      </section>

      <section className="sd-section" aria-labelledby="esp">
        <h2 id="esp">Escala de espaciado</h2>
        <div style={{ display: 'grid', gap: 8 }}>
          {SPACE.map((k) => (
            <div key={k} style={{ display: 'grid', gridTemplateColumns: '90px 1fr', alignItems: 'center', gap: 12 }}>
              <code className="sd-code">--space-{k}</code>
              <span style={{ height: 14, width: `var(--space-${k})`, borderRadius: 4, background: 'var(--gradient-brand)' }} />
            </div>
          ))}
        </div>
        <p className="t-body-sm">Alias semánticos: <code className="sd-code">--spacing-3xs…3xl</code>, y fluidos: <code className="sd-code">--spacing-section</code> (64→128 px entre secciones), <code className="sd-code">--spacing-gutter</code> y <code className="sd-code">--spacing-page-margin</code>.</p>
      </section>

      <section className="sd-section" aria-labelledby="rad">
        <h2 id="rad">Radios, elevación y capas</h2>
        <div className="sd-grid" style={{ ['--min' as string]: '120px' }}>
          {RADII.map((r) => <div key={r} style={{ display: 'grid', gap: 8 }}><span style={{ height: 72, borderRadius: `var(--radius-${r})`, background: 'var(--color-surface-elevated)', border: '1px solid var(--color-border)' }} /><code className="sd-code">--radius-{r}</code></div>)}
        </div>
        <div className="sd-themes">
          {(['dark', 'light'] as const).map((t) => (
            <div key={t} data-theme={t} className="sd-grid" style={{ ['--min' as string]: '120px', gap: 20 }}>
              {SHADOWS.map((s) => <div key={s} style={{ display: 'grid', gap: 10 }}><span style={{ height: 80, borderRadius: 16, background: 'var(--color-surface)', boxShadow: `var(--shadow-${s})` }} /><code className="sd-code">--shadow-{s}</code></div>)}
              <div style={{ display: 'grid', gap: 10 }}><span style={{ height: 80, borderRadius: 16, background: 'var(--color-surface-glass)', backdropFilter: 'blur(16px)', border: '1px solid var(--color-border-subtle)', backgroundImage: 'radial-gradient(circle at 30% 30%, var(--color-ambient-1), transparent 60%)' }} /><code className="sd-code">--color-surface-glass</code></div>
            </div>
          ))}
        </div>
        <div className="sd-scroll"><table className="sd-table"><thead><tr><th>Capa (z-index)</th><th>Valor</th></tr></thead>
          <tbody>{Z.map(([k, v]) => <tr key={k}><td><code className="sd-code">--z-{k}</code></td><td>{v}</td></tr>)}</tbody></table></div>
      </section>
    </div>
  );
}
