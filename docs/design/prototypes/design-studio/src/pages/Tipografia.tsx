const SCALE = [
  ['display', 'Display', 'Ronald Peña'], ['h1', 'H1', 'Engineering ideas.'], ['h2', 'H2', 'Proyectos destacados'], ['h3', 'H3', 'Arquitectura hexagonal'],
  ['h4', 'H4', 'Problema que resuelve'], ['h5', 'H5', 'Tecnologías'], ['h6', 'H6', 'Estado real'],
  ['subtitle', 'Subtítulo', 'Backend & Full-Stack Developer'], ['body-lg', 'Texto destacado', 'Desarrollo soluciones web y móviles robustas, seguras y escalables.'],
  ['body', 'Texto principal', 'La plataforma separa el sitio público, rápido e indexable, del portal administrativo privado.'],
  ['body-sm', 'Texto secundario', 'Contenido pendiente de validación por el propietario.'], ['label', 'Etiqueta', 'Correo electrónico'],
  ['button', 'Botón', 'Explorar proyectos'], ['overline', 'Sobretítulo', 'Software Engineering'], ['code', 'Código', 'GET /api/v1/public/projects'], ['meta', 'Metadatos', '14 DIC 2026 · v1.0'],
] as const;

const FAMILIES = [
  ['Manrope', 'var(--font-display)', 'Títulos y marca', 'Geométrica, técnica y cálida; buena lectura en negrita grande. OFL 1.1.'],
  ['Inter', 'var(--font-body)', 'Lectura y componentes', 'Diseñada para pantalla; cifras tabulares y gran legibilidad en tamaños pequeños. OFL 1.1.'],
  ['JetBrains Mono', 'var(--font-mono)', 'Contenido técnico', 'Monoespaciada para código, rutas y metadatos. OFL 1.1.'],
] as const;

export function Tipografia() {
  return (
    <div className="sd-page">
      <header className="sd-head">
        <span className="t-overline">Sistema tipográfico</span>
        <h1 className="t-h1">Tipografía</h1>
        <p className="t-body-lg">Tres familias libres (OFL), autoalojadas como fuentes variables en WOFF2: sin servicios externos, mejor privacidad y rendimiento. Tamaños fluidos con <code className="sd-code">clamp()</code> entre 320 y 1440 px.</p>
      </header>
      <section className="sd-section" aria-labelledby="fam">
        <h2 id="fam">Familias</h2>
        <div className="sd-grid" style={{ ['--min' as string]: '280px' }}>
          {FAMILIES.map(([n, f, r, d]) => (
            <div key={n} className="sd-panel" style={{ display: 'grid', gap: 10 }}>
              <span className="sd-label">{r}</span>
              <span style={{ font: `700 2.75rem/1 ${f}`, letterSpacing: '-.02em' }}>Aa Ññ 0123</span>
              <strong style={{ font: `650 1.125rem/1.3 ${f}` }}>{n}</strong>
              <p className="t-body-sm">{d}</p>
            </div>
          ))}
        </div>
        <div className="sd-note">Evaluada y descartada: <strong>Space Grotesk</strong>: tiene carácter, pero sus formas excéntricas (G, a, t) compiten con el isotipo y envejecen rápido en títulos largos. Se reserva como alternativa si se busca un tono más experimental.</div>
      </section>
      <section className="sd-section" aria-labelledby="esc">
        <h2 id="esc">Escala</h2>
        <div className="sd-panel" style={{ display: 'grid', gap: 22, overflow: 'hidden' }}>
          {SCALE.map(([k, n, ex]) => (
            <div key={k} style={{ display: 'grid', gridTemplateColumns: 'minmax(120px, 160px) minmax(0, 1fr)', gap: 16, alignItems: 'baseline' }}>
              <div style={{ display: 'grid', gap: 2 }}><span className="sd-label">{n}</span><code className="sd-code" style={{ fontSize: '.6875rem' }}>--type-{k}</code></div>
              <div className={`t-${k}`} style={{ overflowWrap: 'anywhere', ...(k === 'button' ? { font: 'var(--type-button-weight) var(--type-button-size)/1.3 var(--type-button-family)' } : {}) }}>
                {k === 'display' ? <>Ronald <span className="t-gradient">Peña</span></> : ex}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
