// Verificación en Chromium real con API simulada (sin cuentas ni datos reales).
const { chromium } = require('/tmp/ronp-p003-browser/node_modules/playwright-core');
const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8323';
const OUT = process.env.OUT || 'docs/design/evidence/bienvenida'; fs.mkdirSync(OUT, { recursive: true });
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
let fail = 0; const check = (n, v, e = '') => { if (!v) fail++; console.log(`${v ? 'OK   ' : 'FALLA'} ${n} ${e}`); };
const USER = { id: '00000000-0000-4000-8000-000000000001', email: 'usuaria@ejemplo.test', displayName: 'Usuaria Ejemplo', role: 'USER', plan: 'free', locale: 'es', createdAt: '2026-12-01T12:00:00Z' };
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  const caso = async (nombre, opts, desde, fn) => {
    const ctx = await browser.newContext({ userAgent: UA, viewport: { width: 1360, height: 860 }, ...opts });
    let dentro = false; const errores = [];
    await ctx.route('**/api/v1/**', (r) => {
      const u = r.request().url();
      if (u.includes('/auth/login')) dentro = true;
      if (u.includes('/auth/logout')) dentro = false;
      if (u.includes('/auth/')) return r.fulfill({ json: dentro ? { authenticated: true, user: USER } : { authenticated: false, user: null } });
      if (u.includes('/projects')) return r.fulfill({ json: [] });
      return r.fulfill({ status: 404, json: { status: 404, code: 'x', title: 'x' } });
    });
    const page = await ctx.newPage(); page.on('pageerror', (e) => errores.push(e.message));
    const en = desde.startsWith('/en');
    await page.goto(`${BASE}${en ? '/en' : ''}/cuenta/ingresar?volver=${encodeURIComponent(desde)}`);
    await page.locator('input[name=email]').fill(USER.email);
    await page.locator('input[name=password]').fill('frase-ficticia-larga');
    await page.locator('form button[type=submit]').click();
    const card = page.locator('[data-kind=welcome],[data-kind=farewell]');
    await card.waitFor({ timeout: 20000 });
    check(`${nombre}: saluda en ${desde}`, new URL(page.url()).pathname === desde, await card.locator('p').nth(1).textContent());
    await fn(page, card);
    check(`${nombre}: sin errores de JavaScript`, errores.length === 0, errores.join(' | '));
    await ctx.close();
  };
  const dentroDePantalla = (page) => page.evaluate(() => { const r = document.querySelector('[data-kind=welcome],[data-kind=farewell]').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth; });
  await Promise.all([
    caso('escritorio', { colorScheme: 'dark' }, '/aplicaciones', async (page, card) => {
      await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/01-bienvenida-animacion.png` });
      await page.waitForTimeout(1300); await page.screenshot({ path: `${OUT}/02-bienvenida.png` });
      const t = Date.now(); await card.waitFor({ state: 'detached', timeout: 12000 });
      check('escritorio: se va sola', true, `${Date.now() - t} ms después`);
      await page.getByRole('button', { name: /Menú de la cuenta/ }).click();
      await page.getByRole('button', { name: 'Cerrar sesión' }).click();
      await page.getByText('¡Nos vemos pronto, Usuaria!').waitFor({ timeout: 8000 });
      await page.waitForTimeout(700); await page.screenshot({ path: `${OUT}/03-despedida.png` });
      check('despedida en la portada', new URL(page.url()).pathname === '/');
      await card.waitFor({ state: 'detached', timeout: 9000 }); check('despedida: se va sola', true);
    }),
    caso('móvil claro', { viewport: { width: 360, height: 740 }, colorScheme: 'light' }, '/servicios', async (page, card) => {
      await page.waitForTimeout(1500); check('móvil: cabe en 360 px', await dentroDePantalla(page));
      await page.screenshot({ path: `${OUT}/04-movil-claro.png` });
      await card.getByRole('button').click(); await card.waitFor({ state: 'detached', timeout: 2000 }); check('móvil: se cierra a mano', true);
    }),
    caso('movimiento reducido', { reducedMotion: 'reduce' }, '/en/aplicaciones/conversor-de-unidades', async (page, card) => {
      check('reducido: tarjeta sin animación', await card.evaluate((e) => getComputedStyle(e).animationName) === 'none');
      await page.waitForTimeout(2500); check('reducido: sigue visible para leerla', await card.isVisible());
      await page.reload(); await page.waitForTimeout(2500); check('recargar no vuelve a saludar', await card.count() === 0);
    }),
  ]);
  await browser.close(); console.log(fail ? `FALLAS: ${fail}` : 'TODO OK'); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
