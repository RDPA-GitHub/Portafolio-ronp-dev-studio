// Verificación de P005 («Sobre mí») en un navegador real: Chromium del sistema + playwright-core,
// instalado FUERA del repositorio (/tmp/ronp-p003-browser). Contra la vista previa de producción (:8323).
// Uso: node verificacion-navegador.cjs  → capturas en OUT y resultados en OUT/../resultados-navegador.json
const fs = require('fs');
const { chromium } = require('/tmp/ronp-p003-browser/node_modules/playwright-core');
const AXE = fs.readFileSync('/srv/ronp/proyectos/propios/ronp-dev-studio/frontend/node_modules/axe-core/axe.min.js', 'utf8');
const BASE = 'http://127.0.0.1:8323';
const OUT = '/tmp/ronp-p005/shots';
fs.mkdirSync(OUT, { recursive: true });
const R = { overflow: [], consoleErrors: [], axe: [], checks: [], perf: [], legibility: [] };
const check = (name, ok, detail = '') => { R.checks.push({ name, ok: !!ok, detail: String(detail) }); console.log(ok ? 'OK  ' : 'FALLA', name, detail); };
const WIDTHS = [2560, 1920, 1440, 1366, 1280, 1024, 900, 768, 600, 430, 390, 360, 320];
const ABOUT = '/sobre-mi';

async function open(browser, opts, path = ABOUT) {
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

const region = (page, name) => page.getByRole('region', { name, exact: true });

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });

  // 1. Desbordamiento horizontal por ancho, tema e idioma; legibilidad de los nodos del DNA.
  for (const scheme of ['dark', 'light']) {
    for (const path of [ABOUT, '/en' + ABOUT]) {
      for (const w of WIDTHS) {
        const { ctx, page } = await open(browser, { viewport: { width: w, height: 900 }, colorScheme: scheme, reducedMotion: 'reduce' }, path);
        const o = await page.evaluate(() => {
          const over = [...document.querySelectorAll('main *')].filter((el) => {
            const r = el.getBoundingClientRect();
            return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1) && !el.closest('[aria-hidden="true"]');
          }).map((el) => el.className?.baseVal ?? el.className ?? el.tagName).slice(0, 3);
          // Nodos del DNA: tamaño de letra, área táctil y que no se tapen entre sí.
          const nodes = [...document.querySelectorAll('[aria-label*="DNA"] button, [aria-label*="ADN"] button')].map((b) => b.getBoundingClientRect());
          const overlap = nodes.some((a, i) => nodes.some((b, j) => i < j && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1));
          const btn = document.querySelector('[aria-label*="DNA"] button, [aria-label*="ADN"] button');
          return { scroll: document.documentElement.scrollWidth - innerWidth, over, dna: { font: btn ? parseFloat(getComputedStyle(btn).fontSize) : 0, minH: Math.min(...nodes.map((n) => n.height)), overlap } };
        });
        if (o.scroll > 0 || o.over.length) R.overflow.push({ scheme, path, w, scroll: o.scroll, over: o.over });
        R.legibility.push({ scheme, path, w, ...o.dna });
        await ctx.close();
      }
    }
  }
  check(`sin desbordamiento horizontal (${WIDTHS.length} anchos × 2 temas × ES/EN)`, R.overflow.length === 0, JSON.stringify(R.overflow.slice(0, 3)));
  const badLegibility = R.legibility.filter((l) => l.font < 12 || l.minH < 44 || l.overlap);
  check('DNA legible en todos los anchos: letra ≥ 12 px, nodos ≥ 44 px, sin solaparse', badLegibility.length === 0, JSON.stringify(badLegibility.slice(0, 3)));

  // 2. Orientación horizontal en móvil.
  {
    const { ctx, page } = await open(browser, { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, colorScheme: 'dark' });
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const h1 = await page.locator('h1').boundingBox();
    check('móvil horizontal 844×390: sin desborde y título visible', scroll === 0 && h1 && h1.y < 390, `scroll=${scroll} h1.y=${h1 && Math.round(h1.y)}`);
    await ctx.close();
  }

  // 3. Móvil vertical: orden, disposición de diagramas, táctil.
  {
    const { ctx, page } = await open(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: 'dark' });
    const layout = await page.evaluate(() => {
      const h1 = document.querySelector('h1').getBoundingClientRect().top;
      const portrait = document.querySelector('[data-kind]').getBoundingClientRect().top;
      const svg = document.querySelector('[aria-label*="ADN"]').parentElement.querySelector('svg');
      const tabs = [...document.querySelectorAll('[role="tab"]')].map((t) => t.getBoundingClientRect());
      const stages = [...document.querySelectorAll('#evolucion ol > li')].map((li) => li.getBoundingClientRect());
      return {
        presentationFirst: h1 < portrait,
        dnaLinesHidden: getComputedStyle(svg).display === 'none',
        methodVertical: tabs.every((t, i) => i === 0 || t.top > tabs[i - 1].top),
        journeyVertical: stages.every((s, i) => i === 0 || s.top > stages[i - 1].top),
      };
    });
    check('móvil: presentación antes del retrato; DNA en cuadrícula; metodología y evolución verticales', Object.values(layout).every(Boolean), JSON.stringify(layout));
    const targets = await page.evaluate(() => [...document.querySelectorAll('main a, main button, main summary, main [role="tab"]')]
      .filter((el) => el.getBoundingClientRect().width > 0 && !el.closest('[aria-hidden="true"]'))
      .map((el) => { const r = el.getBoundingClientRect(); return { t: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24), w: Math.round(r.width), h: Math.round(r.height) }; })
      .filter((x) => x.h < 24 || x.w < 24));
    check('móvil: áreas táctiles ≥ 24 px (WCAG 2.5.8)', targets.length === 0, JSON.stringify(targets.slice(0, 4)));
    // Selección táctil de un nodo y de una fase.
    const node = page.getByRole('group', { name: 'Disciplinas del ADN profesional' }).getByRole('button', { name: 'Seguridad' });
    await node.scrollIntoViewIfNeeded();
    await node.tap();
    const pressed = await node.getAttribute('aria-pressed');
    const panelTitle = await page.locator('[aria-live="polite"] h3').textContent();
    const tab = page.getByRole('tab', { name: /Desplegar/ });
    await tab.scrollIntoViewIfNeeded();
    await tab.tap();
    const tabSel = await tab.getAttribute('aria-selected');
    check('táctil: tocar un nodo y una fase los selecciona', pressed === 'true' && panelTitle === 'Seguridad' && tabSel === 'true', JSON.stringify({ pressed, panelTitle, tabSel }));
    await ctx.close();
  }

  // 4. Escritorio: DNA con mouse y teclado, metodología con teclado, foco visible, pausa de la escena.
  {
    const { ctx, page } = await open(browser, { colorScheme: 'dark' });
    const group = page.getByRole('group', { name: 'Disciplinas del ADN profesional' });
    await group.getByRole('button', { name: 'Arquitectura' }).click();
    const dna = await page.evaluate(() => {
      const root = document.getElementById('adn-profesional');
      return { activeLines: root.querySelectorAll('line[data-active]').length, related: root.querySelectorAll('button[data-state="related"]').length, title: root.querySelector('[aria-live] h3').textContent };
    });
    check('DNA: clic en «Arquitectura» resalta sus 5 conexiones + su radio y 5 nodos relacionados', dna.activeLines === 6 && dna.related === 5 && dna.title === 'Arquitectura de software', JSON.stringify(dna));
    await page.keyboard.press('ArrowRight');
    const focusNode = await page.evaluate(() => {
      const el = document.activeElement; const cs = getComputedStyle(el);
      return { t: el.textContent.trim(), pressed: el.getAttribute('aria-pressed'), outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 };
    });
    check('DNA: flecha → siguiente nodo seleccionado con foco visible', focusNode.t === 'Infraestructura' && focusNode.pressed === 'true' && focusNode.outline, JSON.stringify(focusNode));
    const firstTab = page.getByRole('tab', { name: /Entender/ });
    await firstTab.focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    const method = await page.evaluate(() => {
      const el = document.activeElement; const cs = getComputedStyle(el);
      return { t: el.textContent.replace(/^\d+/, ''), selected: el.getAttribute('aria-selected'), panel: document.querySelector('[role="tabpanel"] h3').textContent, outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 };
    });
    check('metodología: flechas recorren las fases, el panel cambia, foco visible', method.t === 'Arquitectar' && method.selected === 'true' && method.panel === 'Arquitectar' && method.outline, JSON.stringify(method));

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    const running = await page.evaluate(() => document.querySelector('main section').getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation && a.playState === 'running').length);
    await page.evaluate(() => window.scrollTo(0, 3000));
    await page.waitForTimeout(300);
    const paused = await page.evaluate(() => {
      const hero = document.querySelector('main section');
      const anims = hero.getAnimations({ subtree: true }).filter((a) => a instanceof CSSAnimation);
      return { flag: 'paused' in hero.dataset, running: anims.filter((a) => a.playState === 'running').length };
    });
    check('cabecera fuera de pantalla: animaciones decorativas en pausa', paused.flag && paused.running === 0 && running > 0, JSON.stringify({ visibleRunning: running, ...paused }));

    // Aparición progresiva: al recorrer la página todo el contenido termina 100 % visible.
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y <= h; y += 400) { await page.evaluate((v) => window.scrollTo(0, v), y); await page.waitForTimeout(40); }
    await page.waitForTimeout(300);
    const hidden = await page.evaluate(() => [...document.querySelectorAll('[data-reveal]')].map((el) => {
      // Solo cuenta lo que quedó por encima del borde inferior (ya «entró»).
      const r = el.getBoundingClientRect();
      return { top: r.top, op: Number(getComputedStyle(el).opacity) };
    }).filter((x) => x.top < innerHeight * 0.6 && x.op < 0.99));
    check('aparición progresiva: tras desplazarse, ningún bloque queda atenuado', hidden.length === 0, JSON.stringify(hidden));

    await ctx.close();
  }

  // Teclado desde el salto al contenido (página recién cargada): primeros focos de la página.
  {
    const { ctx, page } = await open(browser, { colorScheme: 'dark' });
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    const seq = [];
    for (let i = 0; i < 5; i += 1) {
      await page.keyboard.press('Tab');
      seq.push(await page.evaluate(() => {
        const el = document.activeElement; const cs = getComputedStyle(el);
        return { t: (el.textContent || '').trim().slice(0, 30), outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 };
      }));
    }
    check('teclado: salto al contenido → «Ver proyectos» → «Hablemos» → Skills/Experiencia/Tech Lab, con foco visible', seq.map((s) => s.t).join('|') === 'Ver proyectos|Hablemos|Skills|Experiencia|Tech Lab' && seq.every((s) => s.outline), JSON.stringify(seq));
    await ctx.close();
  }

  // 5. Movimiento reducido: ninguna animación en curso y todo visible.
  {
    const { ctx, page } = await open(browser, { colorScheme: 'light', reducedMotion: 'reduce' });
    const r = await page.evaluate(() => ({
      running: document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getTiming().duration > 1).length,
      dim: [...document.querySelectorAll('[data-reveal]')].filter((el) => Number(getComputedStyle(el).opacity) < 0.99).length,
    }));
    check('movimiento reducido: sin animaciones en curso ni contenido atenuado', r.running === 0 && r.dim === 0, JSON.stringify(r));
    await ctx.close();
  }

  // 6. Rendimiento: LCP y CLS en /sobre-mi (carga directa).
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
    await page.goto(BASE + ABOUT, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForTimeout(6000);
    await page.mouse.click(5, 5);
    const m = await page.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: Number(window.__cls.toFixed(4)), el: window.__lcpEl, transfer: Math.round(performance.getEntriesByType('resource').reduce((s, r) => s + r.transferSize, 0) / 1024) }));
    R.perf.push({ label, ...m });
    console.log('rendimiento', label, JSON.stringify(m));
    await ctx.close();
  }
  check('CLS ≤ 0,1 en las tres condiciones', R.perf.every((p) => p.cls <= 0.1), JSON.stringify(R.perf.map((p) => p.cls)));
  for (const p of R.perf) check(`LCP ≤ 2,5 s · ${p.label}`, p.lcp > 0 && p.lcp <= 2500, `${p.lcp} ms (${p.el})`);

  // 7. axe en ambos temas, escritorio y móvil, ES y EN; además con un nodo activo y la versión en texto abierta.
  for (const scheme of ['dark', 'light']) {
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      for (const path of [ABOUT, '/en' + ABOUT]) {
        const { ctx, page } = await open(browser, { viewport: { width: w, height: h }, colorScheme: scheme, reducedMotion: 'reduce' }, path);
        await axe(page, `${scheme} ${w}px ${path}`);
        await ctx.close();
      }
    }
    const { ctx, page } = await open(browser, { colorScheme: scheme, reducedMotion: 'reduce' });
    await page.getByRole('group', { name: 'Disciplinas del ADN profesional' }).getByRole('button', { name: 'Seguridad' }).click();
    await page.getByText('Ver el diagrama como texto').click();
    await page.getByRole('tab', { name: /Evolucionar/ }).click();
    await axe(page, `${scheme} interacción (nodo, texto del diagrama, última fase)`);
    await ctx.close();
  }
  // Regresión P003/P004: portada y una sección provisional.
  for (const [path, w] of [['/', 1440], ['/skills', 1440], ['/en', 320], ['/', 320]]) {
    const { ctx, page } = await open(browser, { viewport: { width: w, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' }, path);
    await axe(page, `regresión light ${w}px ${path}`);
    const scroll = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    const over = await page.evaluate(() => [...document.querySelectorAll('main *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1) && !el.closest('[aria-hidden="true"]'); }).length);
    check(`regresión ${path} a ${w}px: sin desbordamiento`, scroll === 0 && over === 0, `scroll=${scroll} elementos=${over}`);
    await ctx.close();
  }
  const axeViolations = R.axe.flatMap((a) => a.violations);
  check(`axe: ${R.axe.length} análisis sin infracciones (incluye regresión de portada y sección)`, axeViolations.length === 0, axeViolations.slice(0, 4).join(' | '));

  // 8. Navegación SPA desde la portada (sin recarga completa).
  {
    const { ctx, page } = await open(browser, { colorScheme: 'dark' }, '/');
    await page.evaluate(() => { window.__marker = 1; });
    await page.getByRole('navigation', { name: 'Navegación principal' }).first().getByRole('link', { name: 'Sobre mí' }).click();
    await page.waitForSelector('h1:has-text("Ingeniería, tecnología e innovación.")');
    const r = await page.evaluate(() => ({ marker: window.__marker, path: location.pathname, current: document.querySelector('header a[aria-current="page"]')?.textContent, title: document.title }));
    check('navegación SPA: portada → Sobre mí sin recarga, enlace activo y título propio', r.marker === 1 && r.path === ABOUT && r.current === 'Sobre mí' && r.title.startsWith('Sobre mí |'), JSON.stringify(r));
    await ctx.close();
  }

  // 9. Capturas de evidencia (movimiento reducido: el contenido bajo el pliegue no está atenuado).
  const shots = [
    ['desktop-dark', 1440, 900, 'dark', { fullPage: true }], ['desktop-light', 1440, 900, 'light', { fullPage: true }],
    ['tablet-dark', 768, 1024, 'dark', { fullPage: true }], ['tablet-light', 768, 1024, 'light', { fullPage: true }],
    ['mobile-dark', 390, 844, 'dark', { fullPage: true }], ['mobile-light', 390, 844, 'light', { fullPage: true }],
    ['about-hero', 1440, 900, 'dark'], ['about-hero-light', 1440, 900, 'light'], ['about-hero-en-2560', 2560, 1300, 'dark', {}, '/en' + ABOUT],
  ];
  for (const [name, w, h, scheme, opt = {}, path = ABOUT] of shots) {
    const { ctx, page } = await open(browser, { viewport: { width: w, height: h }, colorScheme: scheme, reducedMotion: 'reduce' }, path);
    await page.screenshot({ path: `${OUT}/${name}.png`, ...opt });
    await ctx.close();
  }
  const sections = [
    ['professional-dna-dark', 'Disciplinas que se conectan', 'dark', 1440, async (p) => p.getByRole('group', { name: 'Disciplinas del ADN profesional' }).getByRole('button', { name: 'Seguridad' }).click()],
    ['professional-dna-light', 'Disciplinas que se conectan', 'light', 1440, async (p) => p.getByRole('group', { name: 'Disciplinas del ADN profesional' }).getByRole('button', { name: 'Backend' }).click()],
    ['professional-dna-mobile', 'Disciplinas que se conectan', 'dark', 390, async () => undefined],
    ['engineering-journey', 'Mapa de evolución tecnológica', 'light', 1440, async () => undefined],
    ['engineering-journey-mobile', 'Mapa de evolución tecnológica', 'dark', 390, async () => undefined],
    ['specialization-areas', 'Áreas de especialización', 'dark', 1440, async () => undefined],
    ['specialization-areas-light', 'Áreas de especialización', 'light', 1440, async () => undefined],
    ['development-methodology', 'Del problema a la evolución', 'light', 1440, async (p) => p.getByRole('tab', { name: /Evolucionar/ }).click()],
    ['development-methodology-dark', 'Del problema a la evolución', 'dark', 1440, async (p) => p.getByRole('tab', { name: /Validar/ }).click()],
    ['ronp-vision', 'RONP Dev Studio', 'dark', 1440, async () => undefined],
    ['professional-objectives', 'Objetivos profesionales', 'light', 1440, async () => undefined],
  ];
  for (const [name, title, scheme, w, act] of sections) {
    const { ctx, page } = await open(browser, { viewport: { width: w, height: 900 }, colorScheme: scheme, reducedMotion: 'reduce', deviceScaleFactor: w < 500 ? 2 : 1 });
    await act(page);
    // Captura por sección: el encabezado fijo y el salto al contenido no tapan la sección.
    await page.addStyleTag({ content: 'body > div header, [role="banner"] { position: relative !important; } a[href^="#"]:first-child:focus { display: none !important; }' });
    await page.evaluate(() => { document.querySelectorAll('a').forEach((a) => { if (a.textContent.trim() === 'Saltar al contenido') a.style.display = 'none'; }); });
    await page.waitForTimeout(150);
    await region(page, title).screenshot({ path: `${OUT}/${name}.png` });
    await ctx.close();
  }

  check('consola sin errores ni avisos', R.consoleErrors.length === 0, R.consoleErrors.slice(0, 3).join(' | '));
  fs.writeFileSync(`${OUT}/../resultados-navegador.json`, JSON.stringify(R, null, 2));
  console.log(`\n${R.checks.filter((c) => c.ok).length}/${R.checks.length} comprobaciones OK`);
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
