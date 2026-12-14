import { useEffect, useRef, useState } from 'react';
import { ChevronsDown, Code2, Cpu, Database, Download, Globe, Layers, Maximize2, Menu, Rocket, Server, ShieldCheck } from 'lucide-react';
import { Isotipo, Logotipo } from '../brand/Isotipo';
import { Button, ButtonLink, IconButton, LinkArrow } from '../ds/actions';
import { LanguageSelector, NavPills, ThemeSelector } from '../ds/navigation';
import { Drawer } from '../ds/feedback';
import { ProjectCard, TechCard } from '../ds/special';
import { GithubIcon, LinkedinIcon, TECH } from '../ds/icons';
import { HERO_STACK, PROJECTS } from '../lib/data';
import { useLang } from '../lib/i18n';
import { useTheme } from '../lib/theme';
import ds from '../ds/ds.module.css';
import s from './home.module.css';

const QUALITY_ICONS = [Layers, Code2, ShieldCheck, Cpu];

/** Activa .is-in en los elementos .reveal al entrar en pantalla (aparición progresiva). */
function useReveal(root: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const els = root.current?.querySelectorAll('.reveal') ?? [];
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { threshold: .15 });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [root]);
}

function HeroVisual() {
  return (
    <div className={s.visual} aria-hidden="true">
      <div className={s.ring}>
        <svg viewBox="0 0 400 400">
          <defs>
            <linearGradient id="ringG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#67E8F9" /><stop offset=".5" stopColor="#008BFF" /><stop offset="1" stopColor="#123BBF" stopOpacity="0" /></linearGradient>
          </defs>
          <circle cx="200" cy="200" r="188" fill="none" stroke="var(--color-border-subtle)" strokeWidth="1" />
          <g className={s.ringSpin}>
            <circle cx="200" cy="200" r="188" fill="none" stroke="url(#ringG)" strokeWidth="3" strokeLinecap="round" strokeDasharray="520 660" />
            <circle cx="388" cy="200" r="4" fill="#67E8F9" />
          </g>
          <circle cx="200" cy="200" r="150" fill="none" stroke="var(--color-border-subtle)" strokeDasharray="2 8" />
        </svg>
      </div>
      <div className={`${s.logoWrap} ${s.float}`}><Isotipo height="100%" /></div>
      <div className={`${s.editor} ${s.float}`}>
        <div className={s.edHead}><i /><i /><i /><span>ProjectService.java</span></div>
        <pre>
          <span className={s.ln}>1</span><span className={ds.tkA}>@Service</span>{'\n'}
          <span className={s.ln}>2</span><span className={ds.tkK}>class</span> <span className={ds.tkT}>ProjectService</span> {'{'}{'\n'}
          <span className={s.ln}>3</span>  <span className={ds.tkC}>// arquitectura hexagonal</span>{'\n'}
          <span className={s.ln}>4</span>  <span className={ds.tkT}>Page</span>&lt;<span className={ds.tkT}>Project</span>&gt; <span className={ds.tkF}>published</span>() {'{'}{'\n'}
          <span className={s.ln}>5</span>    <span className={ds.tkK}>return</span> repo.<span className={ds.tkF}>findPublic</span>();{'\n'}
          <span className={s.ln}>6</span>  {'}'}{'\n'}
          <span className={s.ln}>7</span>{'}'}
        </pre>
      </div>
      <div className={`${s.archCard} ${s.floatB}`}>
        <div className={s.archRow}><Globe />React<small>prerender</small></div><div className={s.archLine} />
        <div className={s.archRow}><Server />Spring Boot<small>/api/v1</small></div><div className={s.archLine} />
        <div className={s.archRow}><Database />PostgreSQL<small>privada</small></div>
      </div>
    </div>
  );
}

export function HomeConcept({ standalone = false }: { standalone?: boolean }) {
  const { lang, setLang, t } = useLang();
  const theme = useTheme();
  const ref = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [active, setActive] = useState(0);
  useReveal(ref);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const labels = { theme: t.theme, light: t.light, dark: t.dark, system: t.system };

  return (
    <div ref={ref} className={`${s.page} ${standalone ? '' : s.framed}`} lang={lang} data-clip-x>
      <a className="skip-link" href="#home-main">{t.skip}</a>
      <div className={s.ambient}>
        <div className={s.dots} />
        <svg className={s.wave} viewBox="0 0 600 260" preserveAspectRatio="none">
          {Array.from({ length: 9 }, (_, i) => (
            <path key={i} d={`M0 ${150 + i * 9} C 150 ${70 + i * 14}, 330 ${250 - i * 6}, 600 ${110 + i * 11}`} fill="none" stroke="var(--color-accent)" strokeOpacity={0.05 + i * 0.018} strokeWidth="1" />
          ))}
        </svg>
      </div>

      <header className={s.header} data-scrolled={scrolled || undefined}>
        <div className={`container ${s.headerIn}`}>
          <a className={s.brandLink} href="#home-main" aria-label="RONP Dev Studio, inicio"><Logotipo /></a>
          <div className={s.navDesk}><NavPills items={t.nav} active={active} onSelect={setActive} /></div>
          <div className={s.tools}>
            <IconButton label="GitHub" href="#" variant="ghost"><GithubIcon /></IconButton>
            <IconButton label="LinkedIn" href="#" variant="ghost"><LinkedinIcon /></IconButton>
            <LanguageSelector value={lang} onChange={setLang} label={t.language} />
            <ThemeSelector value={theme.pref} onChange={theme.setPref} labels={labels} />
          </div>
          <span className={s.menuBtn}><IconButton label={t.menu} tooltip={false} onClick={() => setMenu(true)} aria-haspopup="dialog"><Menu aria-hidden="true" /></IconButton></span>
          {!standalone && <ButtonLink href="#/inicio-full" size="sm" variant="ghost" iconStart={<Maximize2 aria-hidden="true" />} aria-label="Ver a pantalla completa" />}
        </div>
      </header>

      <main id="home-main">
        <section className={`container ${s.hero}`} aria-labelledby="hero-name">
          <div className={s.copy}>
            <span className={`${s.prompt} hero-in`}><b>&gt;_</b>{t.hello}<span className={s.caret} /></span>
            <h1 id="hero-name" className={`t-display ${s.name}`}>Ronald <span className="t-gradient">Peña</span></h1>
            <p className={`${s.roles} hero-in`} style={{ ['--reveal-delay' as string]: '120ms' }}><span>{t.role}</span><i aria-hidden="true" /><span>{t.role2}</span></p>
            <span className={`${s.tagline} hero-in`} style={{ ['--reveal-delay' as string]: '160ms' }}>{t.tagline}</span>
            <p className={`t-body-lg ${s.desc} hero-in`} style={{ ['--reveal-delay' as string]: '200ms' }}>{t.desc}</p>
            <div className={`${s.ctas} hero-in`} style={{ ['--reveal-delay' as string]: '260ms' }}>
              <Button variant="primary" size="lg" iconStart={<Rocket aria-hidden="true" />}>{t.explore}</Button>
              <Button variant="outline" size="lg" iconStart={<Download aria-hidden="true" />}>{t.cv}</Button>
            </div>
            <span className={`t-overline ${s.stackLabel} hero-in`} style={{ ['--reveal-delay' as string]: '300ms', color: 'var(--color-text-tertiary)' }}>{t.stack}</span>
            <ul className={`${s.stack} hero-in`} style={{ ['--reveal-delay' as string]: '340ms', listStyle: 'none', margin: 0, padding: 0 }}>
              {HERO_STACK.map((k) => <li key={k}><TechCard tech={TECH[k]} /></li>)}
            </ul>
          </div>
          <HeroVisual />
          <ol className={s.rail} aria-label={t.sections}>
            {t.nav.slice(0, 5).map((n, i) => <li key={n}><a href="#" aria-label={n} aria-current={i === active ? 'true' : undefined} onClick={(e) => { e.preventDefault(); setActive(i); }} /></li>)}
          </ol>
        </section>

        <section className="container" aria-label={t.qualities.map((q) => q[0]).join(', ')}>
          <div className={`${ds.card} ${s.band} reveal`}>
            {t.qualities.map(([a, b], i) => { const I = QUALITY_ICONS[i]; return <div key={a} className={s.quality}><I aria-hidden="true" /><div><strong>{a}</strong><span>{b}</span></div></div>; })}
          </div>
        </section>

        <section className="container" style={{ marginTop: 'clamp(40px, 6vw, 72px)' }} aria-labelledby="feat">
          <div className={s.sectionHead}>
            <div><span className="t-overline">{t.featuredLead}</span><h2 id="feat" className="t-h2" style={{ marginTop: 8 }}>{t.featured}</h2></div>
            <LinkArrow>{t.allProjects}</LinkArrow>
          </div>
          <div className={s.projects}>
            {PROJECTS.map((p, i) => <div key={p.name} className="reveal" style={{ ['--reveal-delay' as string]: `${i * 80}ms` }}><ProjectCard p={p} viewLabel={t.viewDetail} /></div>)}
          </div>
          <a href="#feat" className={s.scrollCue} aria-label={t.scroll}><ChevronsDown aria-hidden="true" /></a>
        </section>
      </main>

      <footer className={s.footer}>
        <div className={`container ${s.footIn}`}>
          <div style={{ display: 'grid', gap: 12 }}>
            <Logotipo />
            <p className="t-body-sm" style={{ maxWidth: '40ch' }}><em>Engineering ideas. Building solutions.</em></p>
          </div>
          <nav aria-label="Pie de página" className={s.footNav}>{t.nav.map((n) => <a key={n} href="#">{n}</a>)}</nav>
          <div className="sd-row">
            <IconButton label="GitHub" href="#"><GithubIcon /></IconButton>
            <IconButton label="LinkedIn" href="#"><LinkedinIcon /></IconButton>
          </div>
        </div>
        <div className={`container ${s.footBottom}`}><span>© 2026 RONP Dev Studio</span><span>{t.rights}</span></div>
      </footer>

      <Drawer open={menu} side="bottom" onClose={() => setMenu(false)} title={t.menu}>
        <nav aria-label={t.menu} style={{ display: 'grid', gap: 4 }}>
          {t.nav.map((n, i) => <a key={n} href="#" className={ds.navItem} aria-current={i === active ? 'page' : undefined} style={{ height: 48, fontSize: '1.0625rem' }} onClick={(e) => { e.preventDefault(); setActive(i); setMenu(false); }}>{n}</a>)}
          <div className="sd-row" style={{ marginTop: 12 }}>
            <ThemeSelector value={theme.pref} onChange={theme.setPref} labels={labels} compact={false} />
            <LanguageSelector value={lang} onChange={setLang} label={t.language} />
          </div>
          <div className="sd-row" style={{ marginTop: 8 }}>
            <IconButton label="GitHub" href="#" tooltip={false}><GithubIcon /></IconButton>
            <IconButton label="LinkedIn" href="#" tooltip={false}><LinkedinIcon /></IconButton>
          </div>
        </nav>
      </Drawer>
      {standalone && <span className={s.provisional} role="note">Concepto P001 · contenido provisional</span>}
    </div>
  );
}

export function Inicio() {
  return (
    <div className="sd-page">
      <header className="sd-head">
        <span className="t-overline">Diseño conceptual</span>
        <h1 className="t-h1">Página de inicio</h1>
        <p className="t-body-lg">Reconstrucción de REF-002 con componentes reales: marca RONP Dev Studio, sin cifras no verificadas y con proyectos reales en su estado real. Usa el selector de tema e idioma del propio header. <a className={ds.link} href="#/inicio-full">Abrir a pantalla completa</a>.</p>
      </header>
      <HomeConcept />
    </div>
  );
}
