const { chromium } = require('playwright-core');
const fs = require('fs');
const OUT = '/tmp/ronp-motion/evidence'; fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:8323';
const axeSrc = fs.readFileSync('/srv/ronp/proyectos/propios/ronp-dev-studio/frontend/node_modules/axe-core/axe.min.js', 'utf8');
const res = { checks: [], perf: [], console: [] };
const check = (name, ok, info = '') => { res.checks.push({ name, ok: !!ok, info }); console.log((ok ? 'OK  ' : 'FAIL ') + name + (info ? ' ' + info : '')); };
async function open(b, { w = 1440, h = 900, scheme = 'dark', reduced = false, path = '/' } = {}) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  p.on('console', (m) => { if (m.type() === 'error') res.console.push(m.text()); });
  p.on('pageerror', (e) => res.console.push(String(e)));
  await p.goto(BASE + path); await p.waitForLoadState('networkidle').catch(() => {});
  return { ctx, p };
}
const running = (p, sel) => p.evaluate((sel) => [...document.querySelectorAll(sel)].flatMap((e) => e.getAnimations({ subtree: true })).filter((a) => a.playState === 'running').length, sel);
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  // 1. Secuencia del héroe (barrido del nombre y destello del botón)
  for (const scheme of ['dark', 'light']) {
    const s = await open(b, { scheme });
    for (const t of [700, 1500, 2300, 3000]) { await s.p.waitForTimeout(t === 700 ? 700 : 800); await s.p.screenshot({ path: `${OUT}/hero-${scheme}-${t}ms.png`, clip: { x: 0, y: 0, width: 1440, height: 900 } }); }
    const h1 = await s.p.evaluate(() => document.querySelector('h1').innerText.replace(/\s+/g, ' ').trim());
    const name = await s.p.getByRole('heading', { level: 1 }).evaluate((e) => e.textContent.replace(/\s+/g, ' ').trim());
    const snap = await s.p.accessibility?.snapshot?.().catch(() => null);
    const axName = await (async () => { const c = await s.p.context().newCDPSession(s.p); const { nodes } = await c.send('Accessibility.getFullAXTree'); const n = nodes.find((x) => x.role?.value === 'heading' && /Ronald/.test(x.name?.value || '')); return n?.name?.value; })();
    check(`h1 ${scheme}: nombre accesible sin duplicar el apellido`, axName && (axName.match(/Peña/g) || []).length === 1, JSON.stringify(axName));
    const anim = await s.p.evaluate(() => document.getAnimations().map((a) => a.animationName).filter(Boolean));
    check(`hero ${scheme}: animaciones activas`, anim.length > 5, [...new Set(anim)].slice(0, 12).join(','));
    await s.ctx.close();
  }
  // 2. Movimiento reducido: nada animado
  for (const path of ['/', '/proyectos']) {
    const s = await open(b, { reduced: true, path }); await s.p.waitForTimeout(1500);
    const n = await s.p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a instanceof CSSAnimation).length);
    const btn = await s.p.locator('text=Pausar animación').count() ? await s.p.locator('text=Pausar animación').isVisible() : false;
    check(`movimiento reducido ${path}: 0 animaciones`, n === 0, `running=${n}`);
    if (path === '/') check('movimiento reducido: sin botón de pausa', !btn);
    await s.ctx.close();
  }
  // 3. Pilares: recorrido, pausa por botón, por cursor y fuera de pantalla
  {
    const s = await open(b);
    const pillars = s.p.getByRole('region', { name: 'Principios de ingeniería' });
    await s.p.waitForTimeout(500);
    const pausedOff = await s.p.evaluate(() => document.querySelector('[data-stopped], [class*="scene"]')?.hasAttribute('data-paused'));
    check('pilares fuera de pantalla: en pausa', pausedOff === true);
    await pillars.scrollIntoViewIfNeeded(); await s.p.waitForTimeout(800);
    check('pilares visibles: recorrido en marcha', (await running(s.p, '[class*="scene"]')) > 0);
    for (const t of [0, 2100, 4100, 6100]) { if (t) await s.p.waitForTimeout(2000); await pillars.screenshot({ path: `${OUT}/pillars-step-${t / 2000 | 0}.png` }); }
    await pillars.getByRole('button', { name: 'Pausar animación' }).click(); await s.p.waitForTimeout(300);
    check('pilares: botón de pausa detiene el recorrido', (await running(s.p, '[class*="scene"]')) === 0);
    await pillars.getByRole('button', { name: 'Reanudar animación' }).click(); await s.p.waitForTimeout(300);
    check('pilares: reanudar', (await running(s.p, '[class*="scene"]')) > 0);
    await pillars.locator('li').nth(1).hover(); await s.p.waitForTimeout(500);
    await pillars.screenshot({ path: `${OUT}/pillars-hover.png` });
    const glow = await pillars.locator('li').nth(1).evaluate((e) => getComputedStyle(e, '::before').opacity);
    check('pilares: el pilar bajo el cursor queda encendido', glow === '1', glow);
    await s.ctx.close();
  }
  // 4. Cifras de Proyectos: anillo y conteo terminan en el valor real
  for (const scheme of ['dark', 'light']) {
    const s = await open(b, { scheme, path: '/proyectos' });
    await s.p.waitForTimeout(600); await s.p.locator('dl').first().screenshot({ path: `${OUT}/stats-${scheme}-counting.png` });
    await s.p.waitForTimeout(1800); await s.p.locator('dl').first().screenshot({ path: `${OUT}/stats-${scheme}-final.png` });
    const vals = await s.p.locator('dl dd').allTextContents();
    check(`cifras ${scheme}: texto real en el DOM`, vals.every((v) => /^\d+$/.test(v.trim())), vals.join(','));
    await s.ctx.close();
  }
  // 5. Ecosistema: pulso sobre las líneas señaladas
  {
    const s = await open(b, { path: '/proyectos?vista=ecosystem' });
    const stage = s.p.getByRole('group', { name: 'Ecosistema de proyectos' }); await stage.waitFor(); await s.p.waitForTimeout(500);
    check('ecosistema: sin pulso en reposo', (await s.p.locator('svg path[class*="pulse"]').count()) === 0);
    await stage.getByRole('button', { name: /RONP Dev Studio/ }).hover(); await s.p.waitForTimeout(700);
    const n = await s.p.locator('svg path[class*="pulse"]').count();
    check('ecosistema: pulso al señalar un proyecto', n > 0, `pulsos=${n}`);
    await s.p.screenshot({ path: `${OUT}/ecosystem-pulse.png` });
    await s.ctx.close();
  }
  // 6. axe (con contraste) y desborde
  for (const [path, scheme] of [['/', 'dark'], ['/', 'light'], ['/proyectos', 'dark'], ['/proyectos', 'light']]) {
    const s = await open(b, { scheme, path }); await s.p.waitForTimeout(3500);
    await s.p.addScriptTag({ content: axeSrc });
    const r = await s.p.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations.map((v) => v.id + ':' + v.nodes.length));
    check(`axe ${path} ${scheme}`, r.length === 0, r.join(' '));
    await s.ctx.close();
  }
  for (const w of [360, 390, 768, 1024, 1440, 1920]) for (const path of ['/', '/proyectos']) {
    const s = await open(b, { w, h: 900, path }); await s.p.waitForTimeout(800);
    const o = await s.p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    check(`sin desborde ${path} ${w}`, o <= 0, String(o)); await s.ctx.close();
  }
  // 7. Rendimiento de la portada (LCP, CLS, tareas largas)
  for (const cpu of [1, 4]) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' }); const p = await ctx.newPage();
    const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    await p.addInitScript(() => { window.__lcp = 0; window.__cls = 0; window.__long = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long += e.duration; }).observe({ type: 'longtask', buffered: true }); });
    await p.goto(BASE + '/'); await p.waitForTimeout(5000);
    const m = await p.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: +window.__cls.toFixed(4), longTasksMs: Math.round(window.__long) }));
    res.perf.push({ cpu, ...m }); console.log('perf', cpu, JSON.stringify(m)); await ctx.close();
  }
  check('consola sin errores', res.console.length === 0, res.console.slice(0, 3).join(' | '));
  fs.writeFileSync('/tmp/ronp-motion/resultados-navegador.json', JSON.stringify(res, null, 2));
  await b.close();
})();
