import { useState } from 'react';
import { ArrowRight, Download, FileText, Inbox, Mail, Rocket, Search, Send, ServerCrash } from 'lucide-react';
import { Button, IconButton, LinkArrow, TextLink, Tooltip } from '../ds/actions';
import { Breadcrumbs, LanguageSelector, NavPills, ThemeSelector } from '../ds/navigation';
import { Checkbox, Field, Input, Select, Switch, Textarea } from '../ds/forms';
import { Callout, Drawer, Modal, Progress, Skeleton, Spinner, StateView, StaticToast, useToast } from '../ds/feedback';
import { ArchitectureViewer, Badge, CodeBlock, Filters, Gallery, ProjectCard, ProjectDetail, TechCard, Timeline } from '../ds/special';
import { GithubIcon, LinkedinIcon, TECH } from '../ds/icons';
import { PROJECTS } from '../lib/data';
import { useTheme } from '../lib/theme';
import { useLang } from '../lib/i18n';
import s from '../ds/ds.module.css';

const VARIANTS = ['primary', 'secondary', 'outline', 'ghost'] as const;
const STATES = [
  ['Default', {}], ['Hover', { force: 'hover' }], ['Active', { force: 'active' }], ['Focus visible', { force: 'focus' }],
  ['Disabled', { disabled: true }], ['Loading', { loading: true }], ['Success', { status: 'success' }], ['Error', { status: 'error' }],
] as const;

function Section({ id, title, lead, children }: { id: string; title: string; lead?: string; children: React.ReactNode }) {
  return <section className="sd-section" aria-labelledby={id}><h2 id={id}>{title}</h2>{lead && <p>{lead}</p>}{children}</section>;
}

const JAVA = `@RestController
@RequestMapping("/api/v1/public/projects")
class ProjectController {
  private final ListProjects listProjects; // puerto de entrada

  @GetMapping
  List<ProjectView> list(@RequestParam(required = false) String tech) {
    return listProjects.execute(tech);
  }
}`;

export function Componentes() {
  const theme = useTheme();
  const { lang, setLang, t } = useLang();
  const toast = useToast();
  const [nav, setNav] = useState(3);
  const [modal, setModal] = useState(false);
  const [drawer, setDrawer] = useState<null | 'right' | 'bottom'>(null);
  const [filters, setFilters] = useState<string[]>(['Backend']);
  const [sending, setSending] = useState<'idle' | 'sending' | 'ok'>('idle');

  return (
    <div className="sd-page">
      <header className="sd-head">
        <span className="t-overline">Catálogo</span>
        <h1 className="t-h1">Componentes</h1>
        <p className="t-body-lg">Componentes reales en React + CSS Modules que solo consumen tokens. Cambia el tema arriba a la derecha para verlos en claro y oscuro. Los estados <em>hover</em>, <em>active</em> y <em>focus</em> se fuerzan para poder revisarlos sin interactuar.</p>
      </header>

      <Section id="acc" title="Acciones" lead="Botón primario, secundario, outline y ghost en sus ocho estados.">
        {VARIANTS.map((v) => (
          <div key={v} className="sd-panel">
            <h3 style={{ textTransform: 'capitalize' }}>{v}</h3>
            <div className="sd-states">
              {STATES.map(([l, p]) => (
                <div key={l}><span className="sd-label">{l}</span>
                  <Button variant={v} {...(p as object)} iconEnd={v === 'primary' ? <Rocket aria-hidden="true" /> : undefined}>{v === 'primary' ? 'Explorar' : 'Acción'}</Button>
                </div>
              ))}
            </div>
          </div>
        ))}
        <div className="sd-panel">
          <h3>Tamaños, íconos, descarga, enlaces y redes profesionales</h3>
          <div className="sd-row">
            <Button variant="primary" size="sm">Pequeño</Button><Button variant="primary">Mediano</Button><Button variant="primary" size="lg" iconEnd={<ArrowRight aria-hidden="true" />}>Grande</Button>
            <Button variant="outline" iconStart={<Download aria-hidden="true" />}>Descargar CV</Button>
            <Button variant="secondary" iconStart={<FileText aria-hidden="true" />} size="sm">PDF · 2 páginas</Button>
          </div>
          <div className="sd-row" style={{ marginTop: 16 }}>
            <IconButton label="GitHub" href="#"><GithubIcon /></IconButton>
            <IconButton label="LinkedIn" href="#"><LinkedinIcon /></IconButton>
            <IconButton label="Correo" variant="ghost"><Mail aria-hidden="true" /></IconButton>
            <Tooltip text="Tooltip visible (forzado)" open><Button variant="secondary" size="sm">Con tooltip</Button></Tooltip>
            <TextLink>Enlace de texto</TextLink><TextLink force="hover">Enlace hover</TextLink><LinkArrow>Ver todos los proyectos</LinkArrow>
          </div>
        </div>
      </Section>

      <Section id="nav" title="Navegación">
        <div className="sd-panel" style={{ display: 'grid', gap: 18, overflowX: 'auto' }}>
          <div><span className="sd-label">Navbar con indicador de sección activa (haz clic)</span><div style={{ marginTop: 8 }}><NavPills items={t.nav} active={nav} onSelect={setNav} /></div></div>
          <div><span className="sd-label">Breadcrumbs</span><div style={{ marginTop: 8 }}><Breadcrumbs items={['Inicio', 'Proyectos', 'RONP Gym']} /></div></div>
          <div className="sd-row">
            <div><span className="sd-label">Selector de tema</span><div style={{ marginTop: 8 }}><ThemeSelector value={theme.pref} onChange={theme.setPref} labels={t} compact={false} /></div></div>
            <div><span className="sd-label">Selector de idioma</span><div style={{ marginTop: 8 }}><LanguageSelector value={lang} onChange={setLang} label={t.language} /></div></div>
            <div><span className="sd-label">Menú móvil (hoja inferior)</span><div style={{ marginTop: 8 }}><Button variant="secondary" onClick={() => setDrawer('bottom')}>{t.menu}</Button></div></div>
          </div>
          <p className="t-body-sm">El footer completo se ve en <a className={s.link} href="#/inicio">Inicio (concepto)</a>.</p>
        </div>
      </Section>

      <Section id="cont" title="Contenedores">
        <div className="sd-grid" style={{ ['--min' as string]: '300px' }}>
          {PROJECTS.map((p, i) => <ProjectCard key={p.name} p={p} force={i === 1 ? 'hover' : undefined} />)}
        </div>
        <p className="t-body-sm">La segunda tarjeta muestra el estado hover (borde luminoso, elevación y flecha desplazada). Toda la tarjeta es clicable con un solo enlace accesible.</p>
        <div className="sd-row">{['java', 'spring', 'react', 'rn', 'postgres', 'docker'].map((k, i) => <TechCard key={k} tech={TECH[k]} force={i === 2 ? 'hover' : undefined} />)}</div>
        <div className="sd-grid" style={{ ['--min' as string]: '280px' }}>
          <Callout tone="info" title="Información">Contenido pendiente de validación.</Callout>
          <Callout tone="success" title="Éxito">Los cambios se guardaron.</Callout>
          <Callout tone="warning" title="Advertencia">Este proyecto requiere autorización del cliente.</Callout>
          <Callout tone="error" title="Error">No se pudo cargar la galería.</Callout>
        </div>
        <div className={s.card} style={{ background: 'radial-gradient(90% 120% at 100% 0%, var(--color-ambient-1), transparent 60%), var(--card-bg)' }}>
          <span className="t-overline">Sección destacada · Glass card</span>
          <h3 className="t-h3" style={{ marginTop: 8 }}>RONP Tech Lab</h3>
          <p className="t-body" style={{ color: 'var(--color-text-secondary)', marginTop: 8, maxWidth: '60ch' }}>Experimentos, infraestructura propia, automatización e IA, siempre con datos de infraestructura saneados.</p>
        </div>
      </Section>

      <Section id="form" title="Formularios" lead="Etiqueta visible, ayuda y error ligados con aria-describedby; el error se anuncia y lleva ícono y texto, no solo color.">
        <div className="sd-grid" style={{ ['--min' as string]: '280px' }}>
          <Field label="Nombre" hint="Como quieres que te llame.">{(a) => <Input id={a.id} aria-describedby={a.describedBy} placeholder="Tu nombre" autoComplete="name" />}</Field>
          <Field label="Correo" error="Ingresa un correo válido, por ejemplo nombre@dominio.cl.">{(a) => <Input id={a.id} aria-describedby={a.describedBy} aria-invalid={a.invalid} defaultValue="nombre@" type="email" icon={<Mail aria-hidden="true" />} />}</Field>
          <Field label="Empresa" optional="(opcional)" success="Se ve bien.">{(a) => <Input id={a.id} aria-describedby={a.describedBy} valid={a.valid} defaultValue="Empresa de ejemplo" />}</Field>
          <Field label="Búsqueda (foco)">{(a) => <Input id={a.id} force="focus" placeholder="Buscar proyectos…" icon={<Search aria-hidden="true" />} />}</Field>
          <Field label="Asunto">{(a) => <Select id={a.id} defaultValue="proyecto"><option value="proyecto">Propuesta de proyecto</option><option value="empleo">Oportunidad laboral</option><option value="otro">Otro</option></Select>}</Field>
          <Field label="Deshabilitado">{(a) => <Input id={a.id} disabled defaultValue="No editable" />}</Field>
        </div>
        <Field label="Mensaje" hint="Mínimo 20 caracteres.">{(a) => <Textarea id={a.id} aria-describedby={a.describedBy} placeholder="Cuéntame sobre tu proyecto…" />}</Field>
        <div className="sd-row">
          <Checkbox label="Acepto que mis datos se usen solo para responder este mensaje." defaultChecked />
          <Checkbox label="Casilla deshabilitada" disabled />
          <Switch label="Recibir copia por correo" defaultChecked />
          <Switch label="Interruptor deshabilitado" disabled />
        </div>
        <div className="sd-row">
          <Button variant="primary" loading={sending === 'sending'} status={sending === 'ok' ? 'success' : undefined} iconEnd={<Send aria-hidden="true" />}
                  onClick={() => { setSending('sending'); setTimeout(() => { setSending('ok'); toast({ tone: 'success', title: 'Mensaje enviado', text: 'Te responderé lo antes posible.' }); setTimeout(() => setSending('idle'), 2200); }, 1400); }}>
            {sending === 'ok' ? 'Enviado' : 'Enviar mensaje'}
          </Button>
          <span className="t-body-sm">Estados de envío: listo → enviando → confirmado (con aviso).</span>
        </div>
      </Section>

      <Section id="fb" title="Retroalimentación">
        <div className="sd-row">
          <Button variant="secondary" onClick={() => setModal(true)}>Abrir modal</Button>
          <Button variant="secondary" onClick={() => setDrawer('right')}>Abrir drawer</Button>
          <Button variant="secondary" onClick={() => toast({ tone: 'info', title: 'Aviso informativo', text: 'Los toasts se anuncian a lectores de pantalla.' })}>Mostrar toast</Button>
          <Button variant="secondary" onClick={() => toast({ tone: 'error', title: 'No se pudo enviar', text: 'Revisa tu conexión e inténtalo de nuevo.' })}>Toast de error</Button>
        </div>
        <div className="sd-grid" style={{ ['--min' as string]: '300px' }}>
          <StaticToast tone="success" title="Cambios guardados" text="El proyecto se publicó." />
          <StaticToast tone="warning" title="Contenido provisional" text="Pendiente de validación." />
        </div>
        <div className="sd-grid" style={{ ['--min' as string]: '280px' }}>
          <div className="sd-panel" style={{ display: 'grid', gap: 12 }} aria-label="Esqueleto de tarjeta cargando">
            <div style={{ display: 'flex', gap: 12 }}><Skeleton w={48} h={48} r={14} /><div style={{ flex: 1, display: 'grid', gap: 8 }}><Skeleton w="40%" h={10} /><Skeleton w="70%" h={16} /></div></div>
            <Skeleton h={10} /><Skeleton w="85%" h={10} /><div style={{ display: 'flex', gap: 6 }}><Skeleton w={70} h={24} r={99} /><Skeleton w={60} h={24} r={99} /></div>
          </div>
          <div className="sd-panel" style={{ display: 'grid', gap: 18, alignContent: 'center' }}>
            <Spinner />
            <Progress label="Subiendo imagen" value={64} />
            <Progress label="Procesando variantes" />
          </div>
        </div>
        <div className="sd-grid" style={{ ['--min' as string]: '280px' }}>
          <StateView icon={<Inbox aria-hidden="true" />} title="Aún no hay proyectos aquí" text="Prueba con otro filtro o vuelve a mostrar todos." action={<Button size="sm" variant="secondary" onClick={() => setFilters([])}>Quitar filtros</Button>} />
          <StateView tone="error" icon={<ServerCrash aria-hidden="true" />} title="No pudimos cargar el contenido" text="El servidor no respondió. Tu información no se perdió." action={<Button size="sm" variant="outline">Reintentar</Button>} />
        </div>
      </Section>

      <Section id="esp" title="Componentes especializados">
        <div className="sd-panel"><h3>Filtros de proyectos</h3><Filters label="Filtrar por categoría" options={['Backend', 'Frontend', 'Móvil', 'IA', 'Infraestructura']} value={filters} onChange={setFilters} /></div>
        <div className="sd-grid" style={{ ['--min' as string]: '340px' }}>
          <div className="sd-panel"><h3>Timeline profesional</h3>
            <Timeline items={[
              { title: '[[PENDIENTE: cargo]]', org: '[[PENDIENTE: organización]]', period: 'AAAA — Actual', text: 'Ejemplo de estructura: logros verificables en 1–2 líneas.', current: true, tags: ['java', 'spring'] },
              { title: 'Ingeniería Electrónica', org: '[[PENDIENTE: institución]]', period: 'AAAA — AAAA', text: 'Formación académica (fechas por validar).' },
            ]} />
          </div>
          <div className="sd-panel"><h3>Visualizador de arquitectura (pasa el cursor o usa Tab)</h3><ArchitectureViewer /></div>
        </div>
        <div className="sd-grid" style={{ ['--min' as string]: '340px' }}>
          <div className="sd-panel"><h3>Galería multimedia (flechas del teclado)</h3><Gallery name="RONP Gym" /></div>
          <div className="sd-panel"><h3>Bloque de código</h3>
            <CodeBlock file="ProjectController.java" lang="Java" raw={JAVA}>
              <span className="tkA">@RestController</span>{'\n'}<span className="tkA">@RequestMapping</span>(<span className="tkS">"/api/v1/public/projects"</span>){'\n'}<span className="tkK">class</span> <span className="tkT">ProjectController</span> {'{'}{'\n'}  <span className="tkK">private final</span> <span className="tkT">ListProjects</span> listProjects; <span className="tkC">// puerto de entrada</span>{'\n\n'}  <span className="tkA">@GetMapping</span>{'\n'}  <span className="tkT">List</span>&lt;<span className="tkT">ProjectView</span>&gt; <span className="tkF">list</span>(<span className="tkA">@RequestParam</span>(required = <span className="tkK">false</span>) <span className="tkT">String</span> tech) {'{'}{'\n'}    <span className="tkK">return</span> listProjects.<span className="tkF">execute</span>(tech);{'\n'}  {'}'}{'\n'}{'}'}
            </CodeBlock>
            <div className="sd-row" style={{ marginTop: 14 }}>{['java', 'spring', 'react', 'postgres'].map((k) => <Badge key={k} tone="neutral" plain>{TECH[k].label}</Badge>)}<Badge tone="success">Producción</Badge><Badge tone="info">En desarrollo</Badge><Badge tone="warning">Por autorizar</Badge></div>
          </div>
        </div>
        <div><span className="sd-label">Panel de detalle de proyecto</span><div style={{ marginTop: 10 }}><ProjectDetail p={PROJECTS[0]} /></div></div>
      </Section>

      <Modal open={modal} onClose={() => setModal(false)} title="¿Descargar el CV?"
             footer={<><Button variant="ghost" onClick={() => setModal(false)}>Cancelar</Button><Button variant="primary" iconStart={<Download aria-hidden="true" />} onClick={() => setModal(false)}>Descargar PDF</Button></>}>
        El modal usa el elemento &lt;dialog&gt; nativo: el foco queda atrapado, Esc lo cierra y el foco vuelve al botón que lo abrió.
      </Modal>
      <Drawer open={drawer !== null} side={drawer ?? 'right'} onClose={() => setDrawer(null)} title={drawer === 'bottom' ? t.menu : 'Filtros'}>
        {drawer === 'bottom' ? (
          <nav aria-label="Menú móvil" style={{ display: 'grid', gap: 4 }}>
            {t.nav.map((n, i) => <a key={n} href="#" className={s.navItem} aria-current={i === 0 ? 'page' : undefined} style={{ height: 48, fontSize: '1.0625rem' }}>{n}</a>)}
            <div className="sd-row" style={{ marginTop: 12 }}><ThemeSelector value={theme.pref} onChange={theme.setPref} labels={t} compact={false} /><LanguageSelector value={lang} onChange={setLang} label={t.language} /></div>
          </nav>
        ) : <Filters label="Filtrar" options={['Backend', 'Frontend', 'Móvil', 'IA']} value={filters} onChange={setFilters} />}
      </Drawer>
    </div>
  );
}
