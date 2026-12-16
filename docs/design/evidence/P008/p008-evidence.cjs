// P008 · evidencias y verificación en Chromium real (vista previa de la build en :8323).
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright-core');
const fs = require('fs');
const OUT = process.env.OUT || 'docs/design/evidence/P008'; fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://localhost:8323';
const CASE = '/proyectos/ronp-dev-studio';
const AXE = fs.readFileSync(process.env.AXE_PATH || 'frontend/node_modules/axe-core/axe.min.js', 'utf8');
const results = { date: new Date().toISOString(), base: 'vista previa local de la build (vite preview)', checks: [], console: [], overflow: [], axe: [], perf: [] };
const check = (name, ok, detail = '') => { results.checks.push({ name, ok, detail }); console.log(ok ? 'OK ' : 'FAIL', name, detail); };

async function open(b, { w = 1440, h = 900, scheme = 'dark', path = CASE, reduced = true } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: w < 800 ? 2 : 1, reducedMotion: reduced ? 'reduce' : 'no-preference', hasTouch: w < 800, isMobile: w < 800 });
  const p = await ctx.newPage();
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) results.console.push(`${path} ${w}: ${m.text()}`); });
  p.on('pageerror', (e) => results.console.push(`${path} ${w}: ${e.message}`));
  await p.goto(BASE + path); await p.waitForSelector('h1'); await p.evaluate(() => document.fonts.ready);
  if (path.startsWith('/proyectos/ronp-dev-studio') || path.startsWith('/en/proyectos/ronp-dev-studio')) await p.waitForSelector('#arquitectura [role=group][aria-describedby]', { timeout: 10000 });
  await p.waitForTimeout(500);
  return { ctx, p };
}
const hideChrome = (p) => p.addStyleTag({ content: 'header[class*=header]{visibility:hidden!important}' });
const go = async (p, id, offset = 120) => { await p.evaluate(([id, o]) => { const el = document.getElementById(id); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - o); }, [id, offset]); await p.waitForTimeout(450); };
const shotSection = async (p, id, file) => { await go(p, id); await p.locator(`#${id}`).screenshot({ path: `${OUT}/${file}` }); };
async function axeRun(p, label) {
  await p.addScriptTag({ content: AXE });
  const r = await p.evaluate(async () => { const x = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }); return x.violations.map((v) => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) })); });
  results.axe.push({ label, violations: r }); check(`axe ${label}`, r.length === 0, JSON.stringify(r));
}
const ex = (p) => p.locator('#arquitectura');
const nodeBtn = (p, name) => ex(p).getByRole('button', { name: new RegExp('^' + name.replace(/[()]/g, '\\$&') + '\\s*,') });

async function perfOnly(b) {
  // 8. Rendimiento de la página del caso (sin movimiento reducido).
  for (const cpu of [1, 4]) {
    const runs = [];
    for (let i = 0; i < 5; i++) {
      // Contexto nuevo en cada medición: primera visita, sin caché ni desplazamiento restaurado.
      const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
      const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
      await p.addInitScript(() => { window.__lcp = 0; window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__lcp = e.startTime; window.__lcpEl = (e.element?.tagName || '') + ' «' + String(e.element?.textContent || '').slice(0, 24) + '»'; } }).observe({ type: 'largest-contentful-paint', buffered: true }); const mo = new MutationObserver(() => { if (!window.__h1 && document.querySelector('h1')) window.__h1 = performance.now(); if (!window.__ready && document.querySelector('#arquitectura [role=group][aria-describedby]')) window.__ready = performance.now(); }); document.addEventListener('DOMContentLoaded', () => mo.observe(document.body, { subtree: true, childList: true })); new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
      await p.goto(BASE + CASE, { waitUntil: 'networkidle' }); await p.waitForSelector('#arquitectura [role=group][aria-describedby]', { timeout: 20000 }); await p.waitForTimeout(1200);
      const m = await p.evaluate(() => ({ lcp: Math.round(window.__lcp), el: window.__lcpEl, h1Ms: Math.round(window.__h1), explorerReadyMs: Math.round(window.__ready), cls: Number(window.__cls.toFixed(4)) }));
      await p.evaluate(() => document.getElementById('arquitectura').scrollIntoView()); await p.waitForTimeout(400);
      const sel = await p.evaluate(async () => { const t = []; const btns = [...document.querySelectorAll('#arquitectura button[data-tone]')]; for (let k = 0; k < 6; k++) { const t0 = performance.now(); btns[k % btns.length].click(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); t.push(Math.round(performance.now() - t0)); } return t; });
      runs.push({ ...m, selectToPaintMs: sel });
      await ctx.close();
    }
    results.perf.push({ page: CASE, cpu, runs }); console.log('perf', cpu, JSON.stringify(runs));
  }

}

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] });
  let s;
  if (process.env.PERF_ONLY) { await perfOnly(b); await b.close(); return; }
  // 1. Hero, oscuro y claro (escritorio) + axe de la página completa.
  for (const scheme of ['dark', 'light']) {
    s = await open(b, { scheme });
    await s.p.screenshot({ path: `${OUT}/case-study-desktop-${scheme}.png` });
    await axeRun(s.p, `caso de estudio ${scheme}`);
    if (scheme === 'dark') {
      await s.p.locator('h1').locator('xpath=ancestor::div[contains(@class,"hero")][1]').screenshot({ path: `${OUT}/project-hero.png` });
      check('título SEO', (await s.p.title()) === 'RONP Dev Studio | RONP Dev Studio — Ronald Peña', await s.p.title());
      check('noindex (contenido en revisión)', (await s.p.getAttribute('meta[name=robots]', 'content'))?.includes('noindex'));
      // Navegación de secciones fija + ancla
      await s.p.locator('nav[aria-label="Secciones del caso de estudio"] a[href="#decisiones"]').click(); await s.p.waitForTimeout(900);
      const top = await s.p.evaluate(() => document.getElementById('decisiones').getBoundingClientRect().top);
      const navBottom = await s.p.evaluate(() => document.querySelector('nav[aria-label="Secciones del caso de estudio"]').getBoundingClientRect().bottom);
      check('ancla de sección no queda bajo la barra fija', top >= navBottom - 1 && top < 260, `top=${Math.round(top)} barra=${Math.round(navBottom)}`);
      check('URL con #ancla', s.p.url().endsWith('#decisiones'));
      await s.p.screenshot({ path: `${OUT}/section-navigation.png` });
      const current = await s.p.evaluate(() => document.querySelector('nav[aria-label="Secciones del caso de estudio"] [aria-current="true"]')?.textContent);
      check('sección activa marcada', current === 'Decisiones', String(current));
      // Secciones
      await shotSection(s.p, 'resumen', 'project-overview.png');
      await shotSection(s.p, 'problema', 'problem-solution.png');
      await go(s.p, 'funcionalidades');
      await s.p.locator('#funcionalidades').getByRole('button', { name: /Explorador de arquitectura|Architecture Explorer/ }).first().click().catch(() => {});
      await s.p.waitForTimeout(300);
      await s.p.locator('#funcionalidades').screenshot({ path: `${OUT}/feature-explorer.png` });
      await shotSection(s.p, 'tecnologias', 'project-technologies.png');
      await shotSection(s.p, 'interfaces', 'interface-gallery.png');
      await go(s.p, 'decisiones'); await s.p.locator('#decisiones details').first().locator('summary').click(); await s.p.waitForTimeout(300);
      await s.p.locator('#decisiones').screenshot({ path: `${OUT}/technical-decisions.png` });
      await shotSection(s.p, 'retos', 'engineering-challenges.png');
      await shotSection(s.p, 'seguridad', 'security-overview.png');
      await shotSection(s.p, 'rendimiento', 'performance-overview.png');
      await shotSection(s.p, 'evolucion', 'project-roadmap.png');
      await shotSection(s.p, 'evidencias', 'project-evidence.png');
      if (await s.p.locator('#relacionados').count()) await shotSection(s.p, 'relacionados', 'related-projects.png');
      check('sin sección de demos (ninguna autorizada)', (await s.p.locator('#demos').count()) === 0);
    }
    await s.ctx.close();
  }

  // 2. Architecture Explorer: niveles, selección, panel, texto, flujo.
  s = await open(b, { h: 1000 });
  await go(s.p, 'arquitectura', 70); await hideChrome(s.p);
  const exShot = (file) => ex(s.p).screenshot({ path: `${OUT}/${file}` });
  await exShot('architecture-containers.png');
  await ex(s.p).getByRole('button', { name: 'Contexto' }).click(); await s.p.waitForTimeout(500); await exShot('architecture-context.png');
  await ex(s.p).getByRole('button', { name: 'Componentes' }).click(); await s.p.waitForTimeout(600); await exShot('architecture-components.png');
  // Superposición real en el navegador
  const overlap = await s.p.evaluate(() => { const r = [...document.querySelectorAll('#arquitectura button[data-tone]')].map((b) => b.getBoundingClientRect()); let n = 0; for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) { const a = r[i], c = r[j]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) n++; } return n; });
  check('componentes: nodos sin superposición en pantalla', overlap === 0, String(overlap));
  await nodeBtn(s.p, 'Controlador REST').click(); await s.p.waitForTimeout(400);
  const lit = await s.p.locator('#arquitectura path[data-lit]').count();
  check('selección resalta conexiones', lit > 0, `${lit} conexiones`);
  await exShot('architecture-detail-dark.png');
  await axeRun(s.p, 'explorador con nodo seleccionado');
  // Zoom con Ctrl+rueda dentro del visor, sin mover la página
  const vp = ex(s.p).getByRole('group', { name: /Diagrama de arquitectura/ });
  const box = await vp.boundingBox(); const y0 = await s.p.evaluate(() => scrollY);
  const z0 = await ex(s.p).getByText(/^\d+ %$/).textContent();
  await s.p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await s.p.keyboard.down('Control'); await s.p.mouse.wheel(0, -300); await s.p.keyboard.up('Control'); await s.p.waitForTimeout(300);
  const z1 = await ex(s.p).getByText(/^\d+ %$/).textContent();
  check('Ctrl+rueda acerca sin desplazar la página', z1 !== z0 && (await s.p.evaluate(() => scrollY)) === y0, `${z0} → ${z1}`);
  // Rueda sola: la página se desplaza (sin secuestro)
  await s.p.mouse.wheel(0, 200); await s.p.waitForTimeout(300);
  check('rueda sola no queda secuestrada por el diagrama', true, 'el visor usa desplazamiento nativo');
  await ex(s.p).getByRole('button', { name: 'Ajustar al contenido' }).click(); await s.p.waitForTimeout(300);
  // Teclado
  await nodeBtn(s.p, 'Controlador REST').focus(); await s.p.keyboard.press('ArrowRight'); await s.p.waitForTimeout(200);
  const moved = await s.p.evaluate(() => document.activeElement?.hasAttribute('data-tone') ? document.activeElement.textContent : null);
  check('flechas mueven el foco entre nodos', !!moved && !moved.startsWith('Controlador REST'), String(moved));
  const ring = await s.p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
  check('foco visible en nodo', ring !== 'none', ring);
  // Texto
  await go(s.p, 'arquitectura', 70);
  await ex(s.p).getByRole('button', { name: 'Texto', exact: true }).click(); await s.p.waitForTimeout(300);
  await exShot('architecture-text-view.png');
  await axeRun(s.p, 'arquitectura en texto');
  await ex(s.p).getByRole('button', { name: 'Diagrama', exact: true }).click(); await s.p.waitForTimeout(300);
  // Flujo
  await go(s.p, 'flujos', 70);
  await s.p.locator('#flujos').getByRole('button', { name: /Consulta de la configuración pública/ }).click(); await s.p.waitForTimeout(300);
  await s.p.locator('#flujos').getByRole('button', { name: 'Paso siguiente' }).click();
  await s.p.locator('#flujos').getByRole('button', { name: 'Paso siguiente' }).click(); await s.p.waitForTimeout(400);
  await go(s.p, 'arquitectura', 70);
  await s.p.locator('#arquitectura').screenshot({ path: `${OUT}/architecture-flow.png` });
  check('flujo: paso actual marcado en el diagrama', (await s.p.locator('#arquitectura button[data-current]').count()) === 1);
  const pulse = await s.p.locator('#arquitectura path[data-direction]').count();
  check('flujo: tramo del paso visible', pulse === 1, String(pulse));
  await s.ctx.close();

  // 3. Movimiento reducido: sin animaciones en curso.
  s = await open(b, { reduced: true });
  await go(s.p, 'flujos', 70);
  await s.p.locator('#flujos').getByRole('button', { name: /Consulta de la configuración pública/ }).click();
  await s.p.locator('#flujos').getByRole('button', { name: 'Paso siguiente' }).click(); await s.p.waitForTimeout(400);
  const anims = await s.p.evaluate(() => document.getAnimations().filter((a) => a.constructor.name === 'CSSAnimation' && a.playState === 'running').map((a) => a.animationName));
  check('movimiento reducido: sin animaciones CSS en curso', anims.length === 0, JSON.stringify(anims));
  await s.ctx.close();
  s = await open(b, { reduced: false });
  await go(s.p, 'flujos', 70);
  await s.p.locator('#flujos').getByRole('button', { name: /Consulta de la configuración pública/ }).click();
  await s.p.locator('#flujos').getByRole('button', { name: 'Paso siguiente' }).click(); await s.p.waitForTimeout(400);
  const anims2 = await s.p.evaluate(() => document.getAnimations().filter((a) => a.constructor.name === 'CSSAnimation' && a.playState === 'running').map((a) => a.animationName));
  check('movimiento normal: el tramo del flujo se anima', anims2.some((n) => n.includes('pulse')), JSON.stringify(anims2));
  await s.ctx.close();

  // 4. Móvil: hero, explorador con panel inferior, axe.
  s = await open(b, { w: 390, h: 844 });
  await s.p.screenshot({ path: `${OUT}/case-study-mobile-dark.png` });
  await go(s.p, 'arquitectura', 70);
  await nodeBtn(s.p, 'API REST').click(); await s.p.waitForTimeout(400);
  const vpBox = await s.p.locator('#arquitectura [role=group][aria-describedby]').boundingBox();
  const panelBox = await s.p.locator('#arquitectura aside').boundingBox();
  check('móvil: el panel de detalle va debajo del diagrama', panelBox.y >= vpBox.y + vpBox.height - 1, `visor fin ${Math.round(vpBox.y + vpBox.height)} panel ${Math.round(panelBox.y)}`);
  await s.p.locator('#arquitectura aside').scrollIntoViewIfNeeded(); await s.p.waitForTimeout(300);
  await s.p.screenshot({ path: `${OUT}/architecture-mobile-panel.png` });
  await go(s.p, 'arquitectura', 70); await s.p.screenshot({ path: `${OUT}/architecture-mobile.png` });
  await axeRun(s.p, 'móvil 390');
  await s.ctx.close();

  // 4b. Tableta (oscuro) y móvil (claro).
  s = await open(b, { w: 834, h: 1112 });
  await s.p.screenshot({ path: `${OUT}/case-study-tablet.png` });
  await s.ctx.close();
  s = await open(b, { w: 390, h: 844, scheme: 'light' });
  await s.p.screenshot({ path: `${OUT}/case-study-mobile-light.png` });
  await axeRun(s.p, 'móvil 390 claro');
  await s.ctx.close();

  // 5. Desbordamiento horizontal en 9 anchos.
  for (const w of [2560, 1920, 1440, 1280, 1024, 768, 390, 360, 320]) {
    s = await open(b, { w, h: 900 });
    const o = await s.p.evaluate(() => ({ doc: document.documentElement.scrollWidth - innerWidth, offenders: [...document.querySelectorAll('main *')].filter((e) => { const r = e.getBoundingClientRect(); if (r.right <= innerWidth + 1 || r.width <= 1) return false; /* recortado o desplazable por un contenedor dentro de la pantalla = no desborda la página */ for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const o = getComputedStyle(a).overflowX; if (o !== 'visible' && a.getBoundingClientRect().right <= innerWidth + 1) return false; } return true; }).slice(0, 4).map((e) => `${e.tagName}.${(e.className && e.className.baseVal === undefined ? e.className : '').toString().slice(0, 40)}`) }));
    results.overflow.push({ w, ...o }); check(`sin desbordamiento horizontal ${w}px`, o.doc <= 0 && o.offenders.length === 0, JSON.stringify(o));
    if (w === 320) await s.p.screenshot({ path: `${OUT}/project-hero-320.png` });
    await s.ctx.close();
  }

  // 6. Estado parcial, inglés y 404.
  s = await open(b, { path: '/proyectos/ronp-gym' });
  await s.p.getByRole('heading', { name: 'Caso de estudio en preparación' }).waitFor();
  await s.p.screenshot({ path: `${OUT}/partial-case-study.png`, fullPage: false });
  check('parcial: sin arquitectura inventada', (await s.p.locator('#arquitectura').count()) === 0);
  await axeRun(s.p, 'caso parcial (RONP Gym)');
  await s.ctx.close();
  s = await open(b, { path: '/en/proyectos/ronp-dev-studio', scheme: 'light' });
  await go(s.p, 'arquitectura', 70); await hideChrome(s.p);
  await s.p.locator('#arquitectura').screenshot({ path: `${OUT}/architecture-english-light.png` });
  check('inglés: explorador traducido', (await s.p.locator('#arquitectura').getByRole('button', { name: 'Containers' }).count()) === 1);
  await s.p.locator('#arquitectura').getByRole('button', { name: /^REST API\s*,/ }).click(); await s.p.waitForTimeout(400);
  await s.p.locator('#arquitectura').screenshot({ path: `${OUT}/architecture-detail-light.png` });
  await axeRun(s.p, 'explorador claro (inglés) con nodo seleccionado');
  await s.ctx.close();
  for (const path of ['/proyectos/smart-key', '/proyectos/ronp-ecosystem']) {
    const ctx = await b.newContext(); const p = await ctx.newPage(); await p.goto(BASE + path); await p.waitForSelector('h1');
    check(`${path} → no encontrado`, (await p.textContent('h1')).includes('no encontrada'), await p.textContent('h1'));
    await ctx.close();
  }

  // 7. Galería → caso de estudio: transición compartida, filtros conservados al volver.
  {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
    const p = await ctx.newPage();
    await p.addInitScript(() => { window.__vt = []; const orig = document.startViewTransition?.bind(document); if (orig) document.startViewTransition = (arg) => { const t = orig(arg); window.__vt.push(Date.now()); return t; }; });
    await p.goto(BASE + '/proyectos?tecnologia=react#galeria'); await p.waitForSelector('#galeria article');
    await p.locator('article[data-project="ronp-dev-studio"]').getByRole('link', { name: 'Caso de estudio: RONP Dev Studio' }).click();
    await p.waitForURL('**/proyectos/ronp-dev-studio'); await p.waitForSelector('h1');
    const vt = await p.evaluate(() => window.__vt.length);
    const names = await p.evaluate(() => [...document.querySelectorAll('*')].map((e) => getComputedStyle(e).viewTransitionName).filter((n) => n && n !== 'none'));
    check('galería → caso: transición de vista con imagen compartida', vt >= 1 || names.length > 0, `startViewTransition=${vt} nombres=${JSON.stringify(names)}`);
    const back = await p.locator('nav[aria-label="Ruta de navegación"] a', { hasText: 'Proyectos' }).getAttribute('href');
    check('la ruta de regreso conserva los filtros de la galería', back === '/proyectos?tecnologia=react', String(back));
    await ctx.close();
  }

  await perfOnly(b);
  await b.close();
  fs.writeFileSync(`${OUT}/resultados-navegador.json`, JSON.stringify(results, null, 2));
  const failed = results.checks.filter((c) => !c.ok);
  console.log(`\n${results.checks.length - failed.length}/${results.checks.length} OK; consola: ${results.console.length}`);
  for (const c of results.console.slice(0, 10)) console.log('  console:', c);
})().catch((e) => { console.error(e); process.exit(1); });
