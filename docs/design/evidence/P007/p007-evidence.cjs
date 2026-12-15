// P007 · evidencias y verificación en Chromium real (vista previa de la build en :8323).
const { chromium } = require('/tmp/ronp-p003-browser/node_modules/playwright-core');
const fs = require('fs');
const OUT = '/tmp/ronp-p007/evidence'; fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:8323';
const AXE = fs.readFileSync('/srv/ronp/proyectos/propios/ronp-dev-studio/frontend/node_modules/axe-core/axe.min.js', 'utf8');
const results = { checks: [], console: [], overflow: [], axe: [], perf: [], images: [] };
const check = (name, ok, detail = '') => { results.checks.push({ name, ok, detail }); console.log(ok ? 'OK ' : 'FAIL', name, detail); };

async function open(b, { w = 1440, h = 900, scheme = 'dark', path = '/proyectos', reduced = true } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: w < 800 ? 2 : 1, reducedMotion: reduced ? 'reduce' : 'no-preference', hasTouch: w < 800, isMobile: w < 800 });
  const p = await ctx.newPage();
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) results.console.push(`${path} ${w}: ${m.text()}`); });
  p.on('pageerror', (e) => results.console.push(`${path} ${w}: ${e.message}`));
  await p.goto(BASE + path); await p.waitForSelector('h1'); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  return { ctx, p };
}
const hideChrome = (p) => p.addStyleTag({ content: 'header[role=banner],[class*=skip]{visibility:hidden!important}' });
const scrollTo = async (p, id, offset = 80) => { await p.evaluate(([id, o]) => { const el = document.getElementById(id); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - o); }, [id, offset]); await p.waitForTimeout(400); };
async function axeRun(p, label) {
  await p.addScriptTag({ content: AXE });
  const r = await p.evaluate(async () => { const x = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }); return x.violations.map((v) => ({ id: v.id, n: v.nodes.length, t: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) })); });
  results.axe.push({ label, violations: r }); check(`axe ${label}`, r.length === 0, JSON.stringify(r));
}

async function perf(b) {
  // 9. Rendimiento y peso de imágenes (sin movimiento reducido: animaciones reales).
  for (const cpu of [1, 4]) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
    const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    const images = [];
    p.on('response', async (r) => { if (r.request().resourceType() === 'image') { const len = (await r.body().catch(() => Buffer.alloc(0))).length; images.push({ url: new URL(r.url()).pathname, bytes: len }); } });
    await p.addInitScript(() => { window.__lcp = 0; window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    await p.goto(BASE + '/proyectos', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500);
    const m = await p.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: Number(window.__cls.toFixed(4)) }));
    // Tiempo de filtrar (clic → tarjetas actualizadas y pintadas)
    await p.waitForSelector('#galeria article'); await p.evaluate(() => document.getElementById('galeria').scrollIntoView()); await p.waitForTimeout(300);
    const filterMs = await p.evaluate(async () => { const times = []; for (let i = 0; i < 6; i++) { const btn = [...document.querySelectorAll('#galeria [role=group] button')].find((x) => x.textContent.startsWith(i % 2 ? 'Todos' : 'SaaS')); const t0 = performance.now(); btn.click(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); times.push(Math.round(performance.now() - t0)); await new Promise((r) => setTimeout(r, 200)); } return times; });
    results.perf.push({ cpu, ...m, filterToPaintMs: filterMs, initialImages: images.slice() });
    console.log('perf', cpu, m, filterMs, images);
    await ctx.close();
  }
}

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
  let s;
  if (process.env.PERF_ONLY) { await perf(b); await b.close(); return; }
  // 1. Primera pantalla escritorio (cabecera + destacados), oscuro y claro.
  for (const scheme of ['dark', 'light']) {
    s = await open(b, { scheme });
    await s.p.screenshot({ path: `${OUT}/showcase-desktop-${scheme}.png` });
    await axeRun(s.p, `página ${scheme}`);
    await scrollTo(s.p, 'galeria');
    await hideChrome(s.p);
    if (scheme === 'dark') {
      await s.p.locator('#galeria li:has(> article[data-project="ronp-dev-studio"])').screenshot({ path: `${OUT}/project-card.png` });
    }
    // Vista previa
    await s.p.locator('article[data-project="ronp-dev-studio"] h3 button').click();
    await s.p.getByRole('dialog').waitFor(); await s.p.waitForTimeout(400);
    await s.p.screenshot({ path: `${OUT}/project-preview-${scheme}.png` });
    await axeRun(s.p, `vista previa ${scheme}`);
    if (scheme === 'dark') {
      const focused = await s.p.evaluate(() => document.activeElement?.tagName + ':' + document.activeElement?.textContent);
      check('vista previa: el foco entra al título', focused.startsWith('H2:RONP Dev Studio'), focused);
      const inert = await s.p.evaluate(() => document.getElementById('root').hasAttribute('inert'));
      check('vista previa: fondo inerte', inert);
      await s.p.getByRole('button', { name: 'Imagen siguiente' }).click(); await s.p.waitForTimeout(300);
      await s.p.getByRole('button', { name: 'Ampliar' }).click(); await s.p.waitForTimeout(400);
      await s.p.screenshot({ path: `${OUT}/project-media-gallery.png` });
      await s.p.keyboard.press('Escape'); await s.p.waitForTimeout(200);
      check('Escape cierra primero la vista ampliada', await s.p.getByRole('dialog').isVisible());
      await s.p.keyboard.press('Escape'); await s.p.waitForTimeout(300);
      const back = await s.p.evaluate(() => document.activeElement?.textContent);
      check('Escape cierra y el foco vuelve a la tarjeta', (await s.p.getByRole('dialog').count()) === 0 && back === 'RONP Dev Studio', back);
    } else {
      await s.p.keyboard.press('Escape');
    }
    // Ecosystem
    await s.p.getByRole('button', { name: 'Ecosystem' }).click();
    await s.p.getByRole('group', { name: 'Ecosistema de proyectos' }).waitFor(); await s.p.waitForTimeout(300);
    await s.p.getByRole('group', { name: 'Ecosistema de proyectos' }).getByRole('button', { name: 'RONP Gym' }).click(); await s.p.waitForTimeout(300);
    await s.p.evaluate(() => { const el = document.querySelector('[aria-label="Ecosistema de proyectos"]'); window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 150); }); await s.p.waitForTimeout(300);
    await s.p.screenshot({ path: `${OUT}/ecosystem-${scheme}.png` });
    await axeRun(s.p, `ecosystem ${scheme}`);
    // Solapamiento de nodos del ecosistema
    const overlap = await s.p.evaluate(() => {
      const els = [...document.querySelectorAll('[aria-label="Ecosistema de proyectos"] button')].map((e) => e.getBoundingClientRect());
      let n = 0; for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) { const a = els[i], c = els[j]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) n++; }
      return n;
    });
    check(`ecosystem ${scheme}: nodos sin solaparse (1440)`, overlap === 0, `solapes ${overlap}`);
    await s.ctx.close();
  }
  // 2. Destacado (segunda diapositiva) y teclado en el carrusel.
  s = await open(b);
  await s.p.getByRole('button', { name: 'Proyecto siguiente' }).first().click(); await s.p.waitForTimeout(300);
  await scrollTo(s.p, 'destacados-title', 120); await hideChrome(s.p);
  await s.p.screenshot({ path: `${OUT}/featured-project.png` });
  await s.p.getByRole('button', { name: 'Proyecto siguiente' }).first().focus(); await s.p.keyboard.press('ArrowRight'); await s.p.waitForTimeout(200);
  const slide = await s.p.locator('[aria-roledescription="proyecto"]').getAttribute('aria-label');
  check('carrusel: flechas del teclado', slide === '3 de 3: RONP Gym', slide);
  await s.p.waitForTimeout(6000);
  check('carrusel: sin reproducción automática', (await s.p.locator('[aria-roledescription="proyecto"]').getAttribute('aria-label')) === slide);
  // 3. Búsqueda y filtros
  await scrollTo(s.p, 'galeria');
  await s.p.getByRole('searchbox', { name: 'Buscar proyectos' }).fill('spring'); await s.p.waitForTimeout(300);
  check('búsqueda: «spring» → 4 proyectos', (await s.p.locator('#galeria article').count()) === 4);
  check('búsqueda: la URL refleja la consulta', s.p.url().includes('q=spring'), s.p.url());
  await s.p.screenshot({ path: `${OUT}/project-search.png` });
  await s.p.getByRole('searchbox', { name: 'Buscar proyectos' }).fill('');
  if ((await s.p.getByRole('button', { name: 'Filtros' }).getAttribute('aria-expanded')) !== 'true') await s.p.getByRole('button', { name: 'Filtros' }).click();
  await s.p.getByRole('checkbox', { name: 'Claude Code' }).check();
  await s.p.getByRole('group', { name: 'Categoría' }).getByRole('button', { name: /^Herramientas de desarrollo/ }).click(); await s.p.waitForTimeout(300);
  await s.p.screenshot({ path: `${OUT}/project-filters.png` });
  await axeRun(s.p, 'filtros abiertos');
  const shared = s.p.url();
  await s.ctx.close();
  // 4. URL compartida (otra sesión) restaura la vista filtrada.
  s = await open(b, { path: new URL(shared).pathname + new URL(shared).search });
  check('URL compartida restaura filtros', (await s.p.locator('#galeria article').count()) === 2, new URL(shared).search);
  await s.ctx.close();
  // 5. Integración con Technology Universe (Skills → Proyectos).
  s = await open(b, { path: '/skills?tecnologia=spring-boot' });
  await scrollTo(s.p, 'universo'); await hideChrome(s.p); await s.p.waitForTimeout(500);
  await s.p.screenshot({ path: `${OUT}/technology-integration.png` });
  const link = s.p.getByRole('link', { name: 'Ver proyectos con Spring Boot' });
  check('Skills abre la tecnología pedida y enlaza a la galería', (await link.count()) === 1);
  await link.click(); await s.p.waitForSelector('#galeria article'); await s.p.waitForTimeout(300);
  check('Skills → galería filtrada sin recarga', (await s.p.locator('#galeria article').count()) === 4 && s.p.url().includes('tecnologia=spring-boot'), s.p.url());
  await s.ctx.close();
  // 6. Tablet y móvil
  s = await open(b, { w: 768, h: 1024 }); await s.p.screenshot({ path: `${OUT}/showcase-tablet.png` }); await s.ctx.close();
  for (const scheme of ['dark', 'light']) {
    s = await open(b, { w: 390, h: 844, scheme });
    await s.p.screenshot({ path: `${OUT}/showcase-mobile-${scheme}.png` });
    if (scheme === 'dark') {
      await axeRun(s.p, 'móvil');
      await scrollTo(s.p, 'galeria', 60);
      await s.p.locator('article[data-project="ronp-gym"] h3 button').click(); await s.p.getByRole('dialog').waitFor(); await s.p.waitForTimeout(300);
      const box = await s.p.getByRole('dialog').boundingBox();
      check('móvil: vista previa a pantalla completa', Math.round(box.width) === 390 && Math.round(box.height) >= 840, JSON.stringify(box));
      await axeRun(s.p, 'vista previa móvil');
      await s.p.keyboard.press('Escape');
      await s.p.getByRole('button', { name: 'Ecosystem' }).click(); await s.p.waitForTimeout(500);
      check('móvil: ecosistema simplificado (lista)', (await s.p.getByRole('group', { name: 'Ecosistema de proyectos' }).count()) === 0 && (await s.p.locator('#galeria li button[aria-haspopup="dialog"]').count()) === 5);
    }
    await s.ctx.close();
  }
  // 7. Desbordes horizontales: 9 anchos × 2 temas × 2 idiomas × 2 vistas; también horizontal móvil.
  const widths = [2560, 1920, 1440, 1280, 1024, 768, 430, 390, 320];
  let bad = 0;
  for (const w of widths) for (const scheme of ['dark', 'light']) for (const lang of ['', '/en']) for (const view of ['', '?vista=ecosystem']) {
    s = await open(b, { w, h: 900, scheme, path: `${lang}/proyectos${view}` });
    await s.p.waitForTimeout(view ? 400 : 0);
    const o = await s.p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    results.overflow.push({ w, scheme, lang: lang || '/es', view: view ? 'ecosystem' : 'showcase', overflow: o });
    if (o > 0) bad++;
    await s.ctx.close();
  }
  check('sin desborde horizontal (72 combinaciones)', bad === 0, `con desborde: ${bad}`);
  s = await open(b, { w: 844, h: 390 }); 
  check('móvil horizontal (844×390) sin desborde', (await s.p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)) === 0);
  await s.ctx.close();
  // 7b. Ecosistema sin solapes en anchos de escritorio y tableta (el escenario más estrecho).
  for (const w of [1024, 1280, 1920]) for (const scheme of ['dark', 'light']) {
    s = await open(b, { w, h: 900, scheme, path: '/proyectos?vista=ecosystem' });
    await s.p.getByRole('group', { name: 'Ecosistema de proyectos' }).waitFor(); await s.p.waitForTimeout(400);
    const r = await s.p.evaluate(() => {
      const stage = document.querySelector('[aria-label="Ecosistema de proyectos"]').getBoundingClientRect();
      const els = [...document.querySelectorAll('[aria-label="Ecosistema de proyectos"] button')].map((e) => e.getBoundingClientRect());
      let n = 0; for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) { const a = els[i], c = els[j]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) n++; }
      const out = els.filter((e) => e.left < stage.left - 1 || e.right > stage.right + 1 || e.top < stage.top - 1 || e.bottom > stage.bottom + 1).length;
      return { overlaps: n, outside: out, nodes: els.length };
    });
    check(`ecosystem ${w} ${scheme}: sin solapes ni nodos cortados`, r.overlaps === 0 && r.outside === 0, JSON.stringify(r));
    await s.ctx.close();
  }
  // 8. Detalle /proyectos/:slug
  s = await open(b, { path: '/proyectos/ronp-gym' });
  const robots = await s.p.locator('meta[name="robots"]').evaluateAll((m) => m.map((x) => x.content)); check('detalle: una sola etiqueta robots con noindex', robots.length === 1 && robots[0].includes('noindex'), JSON.stringify(robots));
  await axeRun(s.p, 'detalle temporal');
  await s.ctx.close();
  await perf(b);
  check('consola sin errores ni advertencias', results.console.length === 0, results.console.slice(0, 5).join(' | '));
  fs.writeFileSync('/tmp/ronp-p007/resultados-navegador.json', JSON.stringify(results, null, 2));
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
