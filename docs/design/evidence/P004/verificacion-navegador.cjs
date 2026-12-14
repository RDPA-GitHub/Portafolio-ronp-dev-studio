// Verificación de P004 (portada) en un navegador real: Chromium del sistema + playwright-core,
// instalado FUERA del repositorio (/tmp/ronp-p003-browser). Contra la vista previa de producción (:8323).
// Uso: node verificacion-navegador.cjs  → capturas en OUT y resultados en OUT/../resultados-navegador.json
const fs = require('fs');
const { chromium } = require('/tmp/ronp-p003-browser/node_modules/playwright-core');
const AXE = fs.readFileSync('/srv/ronp/proyectos/propios/ronp-dev-studio/frontend/node_modules/axe-core/axe.min.js', 'utf8');
const BASE = 'http://127.0.0.1:8323';
const OUT = '/tmp/ronp-p004/shots';
fs.mkdirSync(OUT, { recursive: true });
const R = { overflow: [], consoleErrors: [], axe: [], checks: [], perf: [], resources: [] };
const check = (name, ok, detail = '') => { R.checks.push({ name, ok: !!ok, detail: String(detail) }); console.log(ok ? 'OK  ' : 'FALLA', name, detail); };
const WIDTHS = [2560, 1920, 1440, 1366, 1280, 1180, 1024, 900, 768, 600, 430, 390, 360, 320];

async function open(browser, opts, path = '/') {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) R.consoleErrors.push(`${path}: ${m.text()}`); });
  page.on('pageerror', (e) => R.consoleErrors.push(`${path}: ${e.message}`));
  await page.goto(BASE + path);
  await page.waitForSelector('h1');
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(450);
  return { ctx, page };
}

async function axe(page, label) {
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] });
    return {
      v: res.violations.flatMap((x) => x.nodes.map((n) => `${x.id} ${n.target.join(' ')}`)),
      inc: [...new Set(res.incomplete.flatMap((x) => x.nodes.map((n) => `${x.id}:${n.any[0]?.data?.messageKey ?? ''}`)))],
    };
  });
  R.axe.push({ label, violations: r.v, incomplete: r.inc });
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });

  // 1. Desbordamiento horizontal por ancho, tema e idioma (EN tiene textos más largos).
  for (const scheme of ['dark', 'light']) {
    for (const path of ['/', '/en']) {
      for (const w of WIDTHS) {
        const { ctx, page } = await open(browser, { viewport: { width: w, height: 900 }, colorScheme: scheme, reducedMotion: 'reduce' }, path);
        const o = await page.evaluate(() => {
          const over = [...document.querySelectorAll('main *')].filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1) && !el.closest('[aria-hidden="true"]');
          }).map((el) => el.className || el.tagName).slice(0, 3);
          return { scroll: document.documentElement.scrollWidth - innerWidth, over };
        });
        if (o.scroll > 0 || o.over.length) R.overflow.push({ scheme, path, w, ...o });
        await ctx.close();
      }
    }
  }
  check('sin desbordamiento horizontal (14 anchos × 2 temas × ES/EN)', R.overflow.length === 0, JSON.stringify(R.overflow.slice(0, 3)));

  // 2. Orientación horizontal en móvil.
  {
    const { ctx, page } = await open(browser, { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, colorScheme: 'dark' });
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const h1 = await page.locator('h1').boundingBox();
    check('móvil horizontal 844×390: sin desborde y nombre visible', scroll === 0 && h1 && h1.y < 390, `scroll=${scroll} h1.y=${h1 && Math.round(h1.y)}`);
    await ctx.close();
  }

  // 3. Orden de contenido en móvil: presentación antes que la escena de marca.
  {
    const { ctx, page } = await open(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const order = await page.evaluate(() => {
      const h1 = document.querySelector('h1').getBoundingClientRect().top;
      const visual = document.querySelector('main section [aria-hidden="true"] svg').getBoundingClientRect().top;
      return { h1, visual };
    });
    check('móvil: la presentación profesional va primero', order.h1 < order.visual, JSON.stringify(order));
    const targets = await page.evaluate(() => [...document.querySelectorAll('main a, main button')]
      .filter((el) => el.getBoundingClientRect().width > 0 && !el.closest('[aria-hidden="true"]'))
      .map((el) => { const r = el.getBoundingClientRect(); return { t: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; })
      .filter((x) => x.h < 24 || x.w < 24));
    check('móvil: áreas táctiles ≥ 24 px (WCAG 2.5.8)', targets.length === 0, JSON.stringify(targets.slice(0, 4)));
    // Sin profundidad por puntero en pantallas táctiles.
    await page.touchscreen.tap(200, 400);
    const depth = await page.evaluate(() => document.querySelector('main section').style.getPropertyValue('--depth-x'));
    check('táctil: sin seguimiento del puntero', depth === '', `--depth-x="${depth}"`);
    await ctx.close();
  }

  // 4. Escritorio: profundidad con el mouse, pausa fuera de pantalla y en segundo plano, teclado.
  {
    const { ctx, page } = await open(browser, { colorScheme: 'dark' });
    await page.mouse.move(1300, 200);
    await page.waitForTimeout(120);
    const depth = await page.evaluate(() => document.querySelector('main section').style.getPropertyValue('--depth-x'));
    check('escritorio: profundidad con el puntero', Number(depth) > 0.5, `--depth-x=${depth}`);
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a instanceof CSSAnimation && a.playState === 'running').length);
    await page.evaluate(() => window.scrollTo(0, 2400));
    await page.waitForTimeout(300);
    const paused = await page.evaluate(() => {
      const hero = document.querySelector('main section');
      // Solo animaciones (las transiciones de la profundidad son finitas y no cuentan).
      const anims = hero.getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation);
      return { flag: 'paused' in hero.dataset, running: anims.filter((a) => a.playState === 'running').length, total: anims.length };
    });
    check('Hero fuera de pantalla: animaciones ambientales en pausa', paused.flag && paused.running === 0 && running > 0, JSON.stringify({ visibleRunning: running, ...paused }));
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    const resumed = await page.evaluate(() => document.querySelector('main section').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length);
    check('al volver al Hero, las animaciones se reanudan', resumed > 0, `running=${resumed}`);

    // Teclado: desde el salto al contenido, el primer foco del Hero es «Explorar proyectos», con foco visible.
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    const seq = [];
    for (let i = 0; i < 4; i += 1) {
      await page.keyboard.press('Tab');
      seq.push(await page.evaluate(() => {
        const el = document.activeElement; const cs = getComputedStyle(el);
        return { t: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30), outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 };
      }));
    }
    check('teclado: salto al contenido → «Explorar proyectos» con foco visible; CV deshabilitado se omite', seq[0]?.t === 'Explorar proyectos' && seq.every((s) => s.outline), JSON.stringify(seq));
    await ctx.close();
  }

  // 5. Movimiento reducido: ninguna animación en curso en la portada.
  {
    const { ctx, page } = await open(browser, { colorScheme: 'light', reducedMotion: 'reduce' });
    const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().duration > 1).length);
    check('movimiento reducido: sin animaciones en curso', running === 0, `running=${running}`);
    await ctx.close();
  }

  // 6. Rendimiento medido: LCP y CLS (sin limitación y con CPU ×4 + red «Fast 3G»), tamaños transferidos.
  // CPU del Folio (portátil de bajo consumo) = ×1; ×2 y ×4 la ralentizan aún más. Red: 1,6 Mb/s y 150 ms.
  const NET = { latency: 150, downloadThroughput: 200_000, uploadThroughput: 90_000 };
  for (const [label, cpu, net] of [['sin limitación', 1, null], ['CPU ×2 + red 1,6 Mb/s · 150 ms', 2, NET], ['CPU ×4 + red 1,6 Mb/s · 150 ms', 4, NET]]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    if (net) await cdp.send('Network.emulateNetworkConditions', { offline: false, ...net });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    await page.addInitScript(() => {
      window.__lcp = 0; window.__cls = 0; window.__lcpEl = '';
      new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__lcp = e.startTime; window.__lcpEl = e.element ? e.element.tagName + '.' + (e.element.className || '') : ''; } }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto(BASE + '/', { waitUntil: 'load', timeout: 60_000 });
    await page.waitForTimeout(6000);
    await page.mouse.click(5, 5); // finaliza el LCP
    const m = await page.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: Number(window.__cls.toFixed(4)), el: window.__lcpEl, transfer: Math.round(performance.getEntriesByType('resource').reduce((s, r) => s + r.transferSize, 0) / 1024) }));
    R.perf.push({ label, ...m });
    console.log('rendimiento', label, JSON.stringify(m));
    if (cpu === 1) {
      R.resources = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => ({ name: r.name.replace(location.origin, ''), kb: Math.round(r.transferSize / 1024) })).sort((a, b) => b.kb - a.kb).slice(0, 8));
    }
    await ctx.close();
  }
  check('CLS ≤ 0,1 en las tres condiciones', R.perf.every((p) => p.cls <= 0.1), JSON.stringify(R.perf.map((p) => p.cls)));
  for (const p of R.perf) check(`LCP ≤ 2,5 s · ${p.label}`, p.lcp > 0 && p.lcp <= 2500, `${p.lcp} ms (${p.el})`);

  // 7. axe en ambos temas, escritorio y móvil, ES y EN.
  for (const scheme of ['dark', 'light']) {
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      for (const path of ['/', '/en']) {
        const { ctx, page } = await open(browser, { viewport: { width: w, height: h }, colorScheme: scheme, reducedMotion: 'reduce' }, path);
        await axe(page, `${scheme} ${w}px ${path}`);
        await ctx.close();
      }
    }
  }
  const axeViolations = R.axe.flatMap((a) => a.violations);
  check(`axe: ${R.axe.length} análisis sin infracciones`, axeViolations.length === 0, axeViolations.slice(0, 4).join(' | '));

  // 8. Capturas de evidencia (estado final de las animaciones de entrada).
  const shots = [
    ['desktop-dark', 1440, 900, 'dark', { fullPage: true }], ['desktop-light', 1440, 900, 'light', { fullPage: true }],
    ['hero-dark', 1440, 900, 'dark'], ['hero-light', 1440, 900, 'light'],
    ['tablet-dark', 768, 1024, 'dark'], ['tablet-light', 768, 1024, 'light'],
    ['mobile-dark', 390, 844, 'dark'], ['mobile-light', 390, 844, 'light'],
    ['hero-en-light-1280', 1280, 800, 'light'], ['hero-dark-2560', 2560, 1300, 'dark'],
  ];
  for (const [name, w, h, scheme, opt = {}] of shots) {
    const { ctx, page } = await open(browser, { viewport: { width: w, height: h }, colorScheme: scheme, deviceScaleFactor: w < 500 ? 2 : 1, reducedMotion: 'reduce' }, name.includes('-en-') ? '/en' : '/');
    await page.screenshot({ path: `${OUT}/${name}.png`, ...opt });
    await ctx.close();
  }
  for (const [name, title, scheme] of [['technologies', 'Tecnologías principales', 'dark'], ['engineering-pillars', 'Principios de ingeniería', 'light'], ['featured-projects', 'Proyectos destacados', 'dark']]) {
    const { ctx, page } = await open(browser, { colorScheme: scheme, reducedMotion: 'reduce' });
    await page.getByRole('region', { name: title }).screenshot({ path: `${OUT}/${name}.png` });
    await ctx.close();
  }

  check('consola sin errores ni avisos', R.consoleErrors.length === 0, R.consoleErrors.slice(0, 3).join(' | '));
  fs.writeFileSync(`${OUT}/../resultados-navegador.json`, JSON.stringify(R, null, 2));
  console.log(`\n${R.checks.filter((c) => c.ok).length}/${R.checks.length} comprobaciones OK`);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
