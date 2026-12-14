import { useState, type ReactNode } from 'react';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Copy, ImageOff } from 'lucide-react';
import { TECH, TechIcon, type Tech } from './icons';
import s from './ds.module.css';

type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'info' | 'error';
export const Badge = ({ tone = 'neutral', children, plain }: { tone?: Tone; children: ReactNode; plain?: boolean }) =>
  <span className={s.badge} data-tone={tone} data-plain={plain || undefined}>{children}</span>;

export const Tag = ({ tech, children }: { tech?: Tech; children?: ReactNode }) =>
  <span className={s.tag}>{tech && <TechIcon tech={tech} />}{children ?? tech?.label}</span>;

export const TechCard = ({ tech, force }: { tech: Tech; force?: 'hover' }) => (
  <div className={s.techCard} style={{ ['--brand' as string]: tech.brand }} data-force={force}>
    <TechIcon tech={tech} /><span>{tech.label}</span>
  </div>
);

export interface Project {
  name: string; category: string; summary: string; status: { label: string; tone: Tone }; tech: string[]; icon: ReactNode;
}
export function ProjectCard({ p, force, viewLabel = 'Ver detalle' }: { p: Project; force?: 'hover'; viewLabel?: string }) {
  return (
    <article className={`${s.card} ${s.cardInteractive} ${s.projectCard}`} data-force={force}>
      <div className={s.projectHead}>
        <span className={s.iconTile}>{p.icon}</span>
        <div style={{ minWidth: 0 }}>
          <span className="t-meta">{p.category}</span>
          <h3><a href="#" className={s.stretched} style={{ color: 'inherit', textDecoration: 'none' }}>{p.name}</a></h3>
        </div>
      </div>
      <p className="t-body-sm">{p.summary}</p>
      <div className={s.tags}>{p.tech.map((t) => <Tag key={t} tech={TECH[t]} >{TECH[t] ? undefined : t}</Tag>)}</div>
      <div className={s.projectFoot}>
        <Badge tone={p.status.tone}>{p.status.label}</Badge>
        <span className={s.arrowBtn} aria-hidden="true" title={viewLabel}><ArrowRight /></span>
      </div>
    </article>
  );
}

export interface TimelineItem { title: string; org: string; period: string; text: string; current?: boolean; tags?: string[] }
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <ol className={s.timeline}>
      {items.map((it) => (
        <li key={it.title} data-current={it.current || undefined}>
          <div className={s.timeHead}><h4>{it.title}</h4><span className="t-meta">{it.period}</span></div>
          <div className="t-body-sm" style={{ color: 'var(--color-accent-emphasis)', fontWeight: 600 }}>{it.org}</div>
          <p className="t-body-sm" style={{ marginTop: 6 }}>{it.text}</p>
          {it.tags && <div className={s.tags} style={{ marginTop: 8 }}>{it.tags.map((t) => <Tag key={t} tech={TECH[t]} />)}</div>}
        </li>
      ))}
    </ol>
  );
}

/** Pantalla abstracta (no es una captura real): sirve como marcador hasta tener capturas autorizadas. */
export function MockScreen({ hue = 0, label }: { hue?: number; label: string }) {
  return (
    <svg viewBox="0 0 320 180" role="img" aria-label={label} preserveAspectRatio="xMidYMid slice">
      <defs><linearGradient id={`ms${hue}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0C1C30" /><stop offset="1" stopColor="#081524" /></linearGradient></defs>
      <rect width="320" height="180" fill={`url(#ms${hue})`} />
      <rect x="0" y="0" width="320" height="18" fill="#122740" />
      <circle cx="10" cy="9" r="3" fill="#F87171" /><circle cx="20" cy="9" r="3" fill="#FBBF24" /><circle cx="30" cy="9" r="3" fill="#34D399" />
      <rect x="12" y="30" width="60" height="138" rx="6" fill="#122740" />
      {[0, 1, 2, 3, 4].map((i) => <rect key={i} x="20" y={42 + i * 18} width={i === hue % 5 ? 44 : 36} height="7" rx="3" fill={i === hue % 5 ? '#06D5F5' : '#2A4868'} />)}
      <rect x="84" y="30" width="224" height="52" rx="8" fill="#122740" />
      <rect x="96" y="42" width="90" height="9" rx="4" fill="#A8BCD2" opacity=".8" /><rect x="96" y="58" width="140" height="7" rx="3" fill="#3A5878" />
      {[0, 1, 2].map((i) => <rect key={i} x={84 + i * 76} y="92" width="68" height="76" rx="8" fill="#122740" />)}
      <path d={`M92 150 ${[0, 1, 2, 3, 4, 5, 6].map((i) => `L${100 + i * 30} ${140 - ((i * 37 + hue * 13) % 40)}`).join(' ')}`} stroke="#008BFF" strokeWidth="2" fill="none" opacity=".9" />
    </svg>
  );
}

export function Gallery({ count = 4, name }: { count?: number; name: string }) {
  const [i, setI] = useState(0);
  const go = (d: number) => setI((x) => (x + d + count) % count);
  return (
    <div className={s.gallery} role="region" aria-roledescription="galería" aria-label={`Capturas de ${name}`}
         onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}>
      <div className={s.galleryMain}>
        <div key={i}><MockScreen hue={i} label={`${name}: pantalla ${i + 1} de ${count} (marcador, captura pendiente)`} /></div>
        <button className={s.galleryNav} style={{ left: 10 }} onClick={() => go(-1)} aria-label="Anterior"><ChevronLeft aria-hidden="true" /></button>
        <button className={s.galleryNav} style={{ right: 10 }} onClick={() => go(1)} aria-label="Siguiente"><ChevronRight aria-hidden="true" /></button>
      </div>
      <div className={s.galleryThumbs}>
        {Array.from({ length: count }, (_, k) => (
          <button key={k} aria-current={k === i} aria-label={`Ver pantalla ${k + 1}`} onClick={() => setI(k)}><MockScreen hue={k} label="" /></button>
        ))}
      </div>
    </div>
  );
}

export function Filters({ options, value, onChange, label }: { options: string[]; value: string[]; onChange: (v: string[]) => void; label: string }) {
  return (
    <div className={s.filters} role="group" aria-label={label}>
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button key={o} type="button" className={s.chip} aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}>
            {on && <Check aria-hidden="true" />}{o}
          </button>
        );
      })}
    </div>
  );
}

export function CodeBlock({ file, lang, children, raw }: { file: string; lang: string; children: ReactNode; raw: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <figure className={s.code} style={{ margin: 0 }}>
      <figcaption className={s.codeHead}>
        <span>{file} · {lang}</span>
        <button type="button" onClick={() => { navigator.clipboard?.writeText(raw); setCopied(true); setTimeout(() => setCopied(false), 1600); }}>
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{copied ? 'Copiado' : 'Copiar'}
        </button>
      </figcaption>
      <pre tabIndex={0}><code>{children}</code></pre>
    </figure>
  );
}

// Arquitectura REAL propuesta para este proyecto (P000 · 02-arquitectura.md), saneada.
const NODES = [
  { id: 'web', x: 20, y: 70, t: 'Navegador', sub: 'React · prerender', info: 'La SPA React prerenderizada: HTML indexable por ruta e idioma, hidratada en el navegador.' },
  { id: 'nginx', x: 210, y: 70, t: 'Nginx', sub: 'HTTPS · caché', info: 'Sirve los estáticos con caché inmutable y hace de proxy hacia la API. Aplica límites de peticiones.' },
  { id: 'api', x: 400, y: 20, t: 'API Spring Boot', sub: '/api/v1 · hexagonal', info: 'Monolito modular: perfil, proyectos, skills, trayectoria, contacto, medios, identidad y auditoría.' },
  { id: 'static', x: 400, y: 125, t: 'Sitio estático', sub: 'Vite build', info: 'Recursos con hash y HTML prerenderizado; sin servidor Node en producción.' },
  { id: 'db', x: 590, y: 20, t: 'PostgreSQL', sub: 'solo localhost', info: 'Base y roles propios, migraciones con Flyway; nunca expuesta a la red.' },
];
const EDGES = [['web', 'nginx'], ['nginx', 'api'], ['nginx', 'static'], ['api', 'db']] as const;
export function ArchitectureViewer() {
  const [act, setAct] = useState('api');
  const n = (id: string) => NODES.find((x) => x.id === id)!;
  return (
    <div>
      <svg className={s.arch} viewBox="0 0 750 185" role="group" aria-label="Arquitectura de RONP Dev Studio">
        <defs><marker id="archArrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="currentColor" style={{ color: 'var(--color-border-strong)' }} /></marker></defs>
        {EDGES.map(([a, b]) => {
          const A = n(a), B = n(b);
          return <path key={a + b} className={s.archEdge} data-active={act === a || act === b} d={`M${A.x + 140} ${A.y + 24} C ${A.x + 165} ${A.y + 24}, ${B.x - 25} ${B.y + 24}, ${B.x - 4} ${B.y + 24}`} />;
        })}
        {NODES.map((nd) => (
          <g key={nd.id} className={s.archNode} data-active={act === nd.id} tabIndex={0} role="button" aria-pressed={act === nd.id} aria-label={`${nd.t}: ${nd.info}`}
             onMouseEnter={() => setAct(nd.id)} onFocus={() => setAct(nd.id)} onClick={() => setAct(nd.id)}>
            <rect x={nd.x} y={nd.y} width="140" height="48" rx="10" />
            <text x={nd.x + 14} y={nd.y + 21}>{nd.t}</text>
            <text className={s.sub} x={nd.x + 14} y={nd.y + 37}>{nd.sub}</text>
          </g>
        ))}
      </svg>
      <p className={s.archInfo} aria-live="polite"><strong>{n(act).t}.</strong> {n(act).info}</p>
    </div>
  );
}

export function ProjectDetail({ p }: { p: Project }) {
  return (
    <section className={`${s.card} ${s.detail}`} aria-labelledby="pd-title">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <span className={s.iconTile}>{p.icon}</span>
          <div><span className="t-meta">{p.category}</span><h3 id="pd-title" className="t-h3">{p.name}</h3></div>
        </div>
        <Badge tone={p.status.tone}>{p.status.label}</Badge>
      </div>
      <div className={s.detailGrid}>
        <div style={{ display: 'grid', gap: 16 }}>
          <Gallery name={p.name} />
          <div><h4 className="t-h6">Problema</h4><p className="t-body-sm">[[PENDIENTE: el propietario describe el problema real que resuelve]]</p></div>
          <div><h4 className="t-h6">Solución</h4><p className="t-body-sm">{p.summary}</p></div>
        </div>
        <dl className={s.facts}>
          <div><dt>Categoría</dt><dd>{p.category}</dd></div>
          <div><dt>Estado real</dt><dd>{p.status.label}</dd></div>
          <div><dt>Tecnologías</dt><dd><div className={s.tags}>{p.tech.map((t) => <Tag key={t} tech={TECH[t]}>{TECH[t] ? undefined : t}</Tag>)}</div></dd></div>
          <div><dt>Enlace público</dt><dd className="t-muted">Solo si se autoriza</dd></div>
          <div><dt>Repositorio</dt><dd className="t-muted">Privado</dd></div>
          <div><dt>Capturas</dt><dd className="t-muted"><ImageOff size={14} aria-hidden="true" style={{ verticalAlign: '-2px' }} /> Marcadores: capturas reales pendientes</dd></div>
        </dl>
      </div>
    </section>
  );
}
