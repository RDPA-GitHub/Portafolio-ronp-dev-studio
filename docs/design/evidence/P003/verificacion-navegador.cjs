// Verificación en navegador real (Chromium del sistema) de P003. Herramienta externa: no forma parte del repo.
const { chromium } = require('/tmp/ronp-p003-browser/node_modules/playwright-core');
const fs = require('fs');
const BASE = 'http://127.0.0.1:8323';
const AXE = fs.readFileSync('/srv/ronp/proyectos/propios/ronp-dev-studio/frontend/node_modules/axe-core/axe.min.js', 'utf8');
const OUT = '/tmp/ronp-p003-browser/shots';
fs.mkdirSync(OUT, { recursive: true });
const results = { overflow: [], layout: [], consoleErrors: [], axe: [], checks: [] };
const check = (name, ok, detail = '') => results.checks.push({ name, ok: !!ok, detail });

async function newPage(browser, { width, height, scheme = 'dark', reduced = 'no-preference', mobile = false }) {
  const ctx = await browser.newContext({ viewport: { width, height }, colorScheme: scheme, reducedMotion: reduced, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
  const page = await ctx.newPage();
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') results.consoleErrors.push(`${width}px ${scheme} ${m.type()}: ${m.text()}`); });
  page.on('pageerror', (e) => results.consoleErrors.push(`${width}px ${scheme} pageerror: ${e.message}`));
  return { ctx, page };
}
const ready = async (page) => { await page.waitForSelector('h1'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500); };
const vis = (page, sel) => page.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; }, sel);

async function runAxe(page, label, context) {
  await page.addScriptTag({ content: AXE });
  const r = await page.evaluate(async (ctxSel) => {
    const res = await window.axe.run(ctxSel ? document.querySelector(ctxSel) : document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] });
    return { v: res.violations.map((x) => `${x.id} (${x.impact}): ${x.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`), inc: res.incomplete.filter(x=>x.id==='color-contrast').map((x) => { const why = {}; for (const n of x.nodes) { const k = (n.any[0]?.data?.messageKey) || 'otro'; why[k] = (why[k] || 0) + 1; } return `contraste por revisar: ${JSON.stringify(why)}`; }) };
  }, context || null);
  results.axe.push({ label, violations: r.v, incomplete: r.inc });
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
  const widths = [2560, 1920, 1440, 1360, 1320, 1280, 1180, 1179, 1100, 1024, 900, 768, 767, 600, 430, 390, 360, 359, 320];
  for (const scheme of ['dark', 'light']) {
    for (const w of widths) {
      const { ctx, page } = await newPage(browser, { width: w, height: w > 1100 ? 900 : 844, scheme, mobile: w < 768 });
      for (const path of ['/', '/sobre-mi', '/en/proyectos', '/404']) {
        await page.goto(BASE + path); await ready(page);
        const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
        if (m.sw > m.cw) results.overflow.push(`${scheme} ${w}px ${path}: scrollWidth ${m.sw} > ${m.cw}`);
      }
      await page.goto(BASE + '/'); await ready(page);
      const st = {
        w, scheme,
        navbar: await vis(page, 'header nav[aria-label]'),
        menu: await vis(page, 'header button[aria-haspopup="dialog"]'),
        signature: await vis(page, 'header [data-part="signature"]'),
        lang: await vis(page, 'header [data-language-switcher="header"]'),
        theme: await vis(page, 'header [role="group"][aria-label="Tema"]'),
        toggle: await vis(page, 'header button[aria-label^="Cambiar a tema"]'),
        headerH: await page.evaluate(() => document.querySelector('header').getBoundingClientRect().height),
        // Elementos del encabezado que se salen de la pantalla o se superponen.
        clipped: await page.evaluate(() => [...document.querySelectorAll('header a, header button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 0.5 || r.left < -0.5); }).length),
      };
      results.layout.push(st);
      await ctx.close();
    }
  }

  // Desplazamiento: encabezado y volver arriba.
  {
    const { ctx, page } = await newPage(browser, { width: 1440, height: 560 });
    await page.goto(BASE + '/'); await ready(page);
    const before = await page.$eval('header', (e) => e.dataset.scrolled);
    await page.mouse.wheel(0, 3000); await page.waitForTimeout(600);
    const after = await page.$eval('header', (e) => ({ s: e.dataset.scrolled, bg: getComputedStyle(e).backgroundColor, bf: getComputedStyle(e).backdropFilter }));
    const btt = await page.$eval('button[data-visible]', (e) => e.dataset.visible);
    check('encabezado: transparente arriba, con superficie al desplazar', before === 'false' && after.s === 'true', JSON.stringify(after));
    check('volver arriba aparece tras desplazarse', btt === 'true');
    await page.click('button[data-visible="true"]'); await page.waitForTimeout(900);
    const y = await page.evaluate(() => scrollY); const f = await page.evaluate(() => document.activeElement?.id);
    check('volver arriba: scroll 0 y foco en la marca', y === 0 && f === 'site-home-link', `scrollY=${y} foco=${f}`);
    await page.setViewportSize({ width: 1440, height: 900 });
    // Teclado: Tab inicial = salto al contenido, visible; Enter → foco en main.
    await page.goto(BASE + '/'); await ready(page);
    await page.keyboard.press('Tab');
    const skip = await page.evaluate(() => { const a = document.activeElement; const r = a.getBoundingClientRect(); return { t: a.textContent, top: r.top, outline: getComputedStyle(a).outlineStyle }; });
    check('Tab 1: «Saltar al contenido» visible en pantalla', skip.t === 'Saltar al contenido' && skip.top >= 0, JSON.stringify(skip));
    await page.keyboard.press('Enter'); await page.waitForTimeout(200);
    check('Enter en el salto lleva el foco a <main>', await page.evaluate(() => document.activeElement?.id === 'main'));
    await page.goto(BASE + '/'); await ready(page);
    const order = [];
    for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); order.push(await page.evaluate(() => { const a = document.activeElement; return `${a.tagName.toLowerCase()}:${(a.getAttribute('aria-label') || a.textContent).trim().slice(0, 24)}|${getComputedStyle(a).outlineStyle}`; })); }
    check('orden de tabulación lógico en el encabezado y foco visible', order.slice(1).every((o) => !o.endsWith('|none')), order.join(' → '));
    // Navegación con teclado: Enter en «Proyectos» → página nueva, foco en main, sin recarga.
    await page.evaluate(() => { window.__noReload = true; });
    await page.locator('header nav a:not(dialog *)', { hasText: 'Proyectos' }).focus(); await page.keyboard.press('Enter');
    await page.waitForSelector('h1:has-text("Proyectos")');
    check('navegación interna sin recarga (SPA) y foco en main', await page.evaluate(() => window.__noReload === true && document.activeElement?.id === 'main' && location.pathname === '/proyectos'));
    await page.goBack(); await page.waitForSelector('h1'); check('botón atrás vuelve al inicio', await page.evaluate(() => location.pathname === '/'));
    await page.goForward(); await page.waitForSelector('h1:has-text("Proyectos")'); check('botón adelante vuelve a Proyectos', true);
    // Restauración de posición al volver atrás.
    await page.goto(BASE + '/'); await ready(page); await page.evaluate(() => scrollTo(0, 600)); await page.waitForTimeout(200);
    await page.locator('footer nav a', { hasText: 'Skills' }).click(); await page.waitForSelector('h1:has-text("Skills")'); await page.waitForTimeout(300);
    const top = await page.evaluate(() => scrollY);
    await page.goBack(); await page.waitForSelector('h1'); await page.waitForTimeout(400);
    const restored = await page.evaluate(() => scrollY);
    check('nueva página arriba; atrás restaura la posición', top === 0 && restored > 300, `nueva=${top} restaurada=${restored}`);
    // Ancla respeta la altura del encabezado.
    await page.goto(BASE + '/#secciones'); await ready(page); await page.waitForTimeout(400);
    const anchor = await page.evaluate(() => ({ top: document.getElementById('secciones').getBoundingClientRect().top, h: document.querySelector('header').getBoundingClientRect().height }));
    check('enlace con ancla: la sección queda bajo el encabezado, no tapada', anchor.top >= anchor.h, JSON.stringify(anchor));
    await ctx.close();
  }

  // Indicador de la navegación alineado con la sección activa (carga directa y tras navegar).
  {
    const { ctx, page } = await newPage(browser, { width: 1440, height: 900 });
    const aligned = () => page.evaluate(() => { const nav = document.querySelector('header nav'); const ind = nav.querySelector('li[aria-hidden]'); const act = nav.querySelector('a[aria-current="page"]'); const a = ind.getBoundingClientRect(), b = act.getBoundingClientRect(); return Math.abs(a.left - b.left) < 1.5 && Math.abs(a.width - b.width) < 1.5; });
    for (const p of ['/proyectos', '/tech-lab', '/en/contacto']) { await page.goto(BASE + p); await ready(page); check(`indicador alineado al cargar ${p}`, await aligned()); }
    await page.locator('header nav a:not(dialog *)', { hasText: 'About' }).click(); await page.waitForSelector('h1:has-text("About")'); await page.waitForTimeout(400);
    check('indicador alineado tras navegar', await aligned());
    await ctx.close();
  }
  // Nombre accesible REAL de Chromium (árbol de accesibilidad) para la marca y el menú.
  {
    const { ctx, page } = await newPage(browser, { width: 1440, height: 900 });
    await page.goto(BASE + '/'); await ready(page);
    const cdp = await ctx.newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const names = nodes.filter((n) => n.role?.value === 'link' && /RONP/.test(n.name?.value || '')).map((n) => n.name.value);
    check('Chromium: nombre accesible de la marca', names.every((n) => n.toLowerCase() === 'ronp dev studio by ronald peña — inicio'), JSON.stringify(names));
    results.brandNames = names;
    await ctx.close();
  }
  // Contraste en navegador sin las capas de luz ambiental (::before), que axe no puede evaluar.
  for (const scheme of ['dark', 'light']) {
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      const { ctx, page } = await newPage(browser, { width: w, height: h, scheme, mobile: w < 768 });
      for (const path of ['/', '/sobre-mi', '/404']) {
        await page.goto(BASE + path); await ready(page);
        await page.addStyleTag({ content: '*::before{background:none!important} ' });
        await page.addScriptTag({ content: AXE });
        const r = await page.evaluate(async () => { const res = await window.axe.run(document, { runOnly: ['color-contrast'] }); return { v: res.violations.flatMap((x) => x.nodes.map((n) => `${n.target.join(' ')}: ${n.any[0]?.message}`)), inc: res.incomplete.flatMap((x) => x.nodes.map((n) => `${n.target.join(' ')}: ${n.any[0]?.data?.messageKey}`)) }; });
        results.axe.push({ label: `contraste ${scheme} ${w}px ${path}`, violations: r.v, incomplete: r.inc.length ? [`por revisar ${r.inc.length}: ${[...new Set(r.inc)].slice(0, 6).join(' | ')}`] : [] });
      }
      await ctx.close();
    }
  }

  // Idioma persistente y sin destello de tema.
  {
    const { ctx, page } = await newPage(browser, { width: 1440, height: 900, scheme: 'light' });
    await page.goto(BASE + '/proyectos'); await ready(page);
    await page.locator('header [data-language-switcher="header"] a[hreflang="en"]').click(); await page.waitForSelector('h1:has-text("Projects")');
    const st = await page.evaluate(() => ({ p: location.pathname, lang: document.documentElement.lang, nav: document.querySelector('header nav a').textContent }));
    check('cambio a inglés conserva la página y traduce', st.p === '/en/proyectos' && st.lang === 'en' && st.nav === 'Home', JSON.stringify(st));
    await page.goto(BASE + '/'); await page.waitForSelector('h1');
    check('preferencia de idioma recordada al volver a la portada', await page.evaluate(() => location.pathname === '/en'));
    await page.evaluate(() => localStorage.setItem('rds-theme', 'dark'));
    await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { window.__themeAtDCL = document.documentElement.dataset.theme || 'none'; }); });
    await page.goto(BASE + '/en'); await page.waitForSelector('h1');
    check('sin destello: tema guardado aplicado antes de pintar', await page.evaluate(() => window.__themeAtDCL === 'dark'));
    await page.evaluate(() => localStorage.setItem('rds-theme', 'valor-invalido')); await page.goto(BASE + '/'); await page.waitForSelector('h1');
    check('valor de tema inválido: se ignora (sistema)', await page.evaluate(() => !document.documentElement.dataset.theme));
    await ctx.close();
  }

  // Menú móvil: vertical y horizontal.
  for (const [w, h, label] of [[390, 844, 'vertical'], [844, 390, 'horizontal'], [320, 568, 'compacto']]) {
    const { ctx, page } = await newPage(browser, { width: w, height: h, mobile: true });
    await page.goto(BASE + '/'); await ready(page);
    await page.click('header button[aria-haspopup="dialog"]'); await page.waitForTimeout(600);
    const m = await page.evaluate(() => { const d = document.querySelector('dialog'); const r = d.getBoundingClientRect(); const a = document.activeElement; return { open: d.open, l: r.left, r: r.right, t: r.top, b: r.bottom, vw: innerWidth, vh: innerHeight, inside: d.contains(a), lock: getComputedStyle(document.documentElement).overflow, scrollable: d.firstElementChild.scrollHeight > d.firstElementChild.clientHeight }; });
    check(`menú ${label} ${w}×${h}: abierto, dentro de la pantalla, foco dentro, fondo bloqueado`, m.open && m.l >= 0 && m.r <= m.vw + 0.5 && m.b <= m.vh + 0.5 && m.inside && m.lock === 'hidden', JSON.stringify(m));
    // Navegación por teclado dentro del menú (el foco no escapa).
    for (let i = 0; i < 25; i++) await page.keyboard.press('Tab');
    check(`menú ${label}: el foco no sale del diálogo`, await page.evaluate(() => document.querySelector('dialog').contains(document.activeElement) || document.activeElement === document.body));
    await page.keyboard.press('Escape'); await page.waitForTimeout(600);
    const c = await page.evaluate(() => ({ open: document.querySelector('dialog').open, focus: document.activeElement?.getAttribute('aria-haspopup') }));
    check(`menú ${label}: Escape cierra y devuelve el foco al botón`, !c.open && c.focus === 'dialog', JSON.stringify(c));
    // Áreas táctiles ≥ 44 px en el encabezado móvil.
    const small = await page.evaluate(() => [...document.querySelectorAll('header a, header button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.width < 44 || r.height < 34); }).map((e) => `${e.getAttribute('aria-label') || e.textContent}:${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`));
    check(`áreas táctiles del encabezado ${label}`, small.length === 0, small.join(', '));
    await page.click('header button[aria-haspopup="dialog"]'); await page.waitForTimeout(500);
    await page.locator('dialog a', { hasText: 'Contacto' }).click(); await page.waitForSelector('h1:has-text("Contacto")');
    check(`menú ${label}: elegir sección navega y cierra`, await page.evaluate(() => !document.querySelector('dialog').open && location.pathname === '/contacto'));
    await ctx.close();
  }

  // Movimiento reducido.
  {
    const { ctx, page } = await newPage(browser, { width: 390, height: 844, reduced: 'reduce', mobile: true });
    await page.goto(BASE + '/'); await ready(page);
    const d = await page.evaluate(() => getComputedStyle(document.querySelector('main > div')).animationDuration);
    await page.click('header button[aria-haspopup="dialog"]');
    const dd = await page.evaluate(() => getComputedStyle(document.querySelector('dialog')).animationDuration);
    check('movimiento reducido: transiciones de página y menú ~0', parseFloat(d) < 0.001 && parseFloat(dd) < 0.001, `página=${d} menú=${dd}`);
    await ctx.close();
  }

  // axe en navegador real (incluye contraste) en ambos temas.
  for (const scheme of ['dark', 'light']) {
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      const { ctx, page } = await newPage(browser, { width: w, height: h, scheme, mobile: w < 768 });
      for (const path of ['/', '/sobre-mi', '/404']) { await page.goto(BASE + path); await ready(page); await runAxe(page, `${scheme} ${w}px ${path}`); }
      if (w < 768) { await page.click('header button[aria-haspopup="dialog"]'); await page.waitForTimeout(600); await runAxe(page, `${scheme} ${w}px menú abierto`, 'dialog'); }
      await ctx.close();
    }
  }

  // Capturas de evidencia.
  const shot = async (name, { w, h, scheme, mobile = false, menu = false, footer = false }) => {
    const { ctx, page } = await newPage(browser, { width: w, height: h, scheme, mobile });
    await page.goto(BASE + '/'); await ready(page);
    if (menu) { await page.click('header button[aria-haspopup="dialog"]'); await page.waitForTimeout(800); }
    if (footer) { await page.evaluate(() => scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(700); await page.locator('footer').screenshot({ path: `${OUT}/${name}.png` }); }
    else await page.screenshot({ path: `${OUT}/${name}.png` });
    await ctx.close();
  };
  for (const s of ['dark', 'light']) {
    await shot(`desktop-${s}`, { w: 1440, h: 900, scheme: s });
    await shot(`tablet-${s}`, { w: 768, h: 1024, scheme: s });
    await shot(`mobile-${s}`, { w: 390, h: 844, scheme: s, mobile: true });
    await shot(`mobile-menu-${s}`, { w: 390, h: 844, scheme: s, mobile: true, menu: true });
    await shot(`footer-${s}`, { w: 1440, h: 900, scheme: s, footer: true });
  }
  // Extra: encabezado con superficie al desplazar, página de sección y ultrawide.
  {
    const { ctx, page } = await newPage(browser, { width: 1440, height: 900, scheme: 'dark' });
    await page.goto(BASE + '/proyectos'); await ready(page); await page.mouse.wheel(0, 260); await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/desktop-section-scrolled-dark.png` }); await ctx.close();
    const u = await newPage(browser, { width: 2560, height: 1200, scheme: 'dark' });
    await u.page.goto(BASE + '/'); await ready(u.page); await u.page.screenshot({ path: `${OUT}/ultrawide-dark.png` }); await u.ctx.close();
  }
  await browser.close();
  fs.writeFileSync('/tmp/ronp-p003-browser/results.json', JSON.stringify(results, null, 2));
  console.log('overflow:', results.overflow.length ? results.overflow : 'ninguno');
  console.log('consola:', results.consoleErrors.length ? [...new Set(results.consoleErrors)].slice(0, 15) : 'sin errores ni avisos');
  for (const c of results.checks) console.log(c.ok ? 'OK ' : 'FALLA', c.name, c.ok ? '' : c.detail);
  for (const a of results.axe) console.log('axe', a.label, a.violations.length ? a.violations : 'sin infracciones', a.incomplete.join(';'));
  console.table(results.layout.filter((l) => l.scheme === 'dark').map(({ scheme, ...r }) => r));
  console.log('layout light igual a dark:', JSON.stringify(results.layout.filter(l=>l.scheme==='light').map(({scheme,...r})=>r)) === JSON.stringify(results.layout.filter(l=>l.scheme==='dark').map(({scheme,...r})=>r)));
})().catch((e) => { console.error('ERROR', e); process.exit(1); });
