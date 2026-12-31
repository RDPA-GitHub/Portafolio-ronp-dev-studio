// Verificación del modelado en Chromium real, con API simulada (sin cuentas ni datos reales).
const { chromium } = require('/tmp/ronp-p003-browser/node_modules/playwright-core');
const fs = require('fs');
const BASE = process.env.BASE || 'http://127.0.0.1:8329';
const OUT = process.env.OUT || '/tmp/rds-cad/ev'; fs.mkdirSync(OUT, { recursive: true });
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
let fail = 0; const check = (n, v, e = '') => { if (!v) fail++; console.log(`${v ? 'OK   ' : 'FALLA'} ${n} ${e}`); };
const USER = { id: '00000000-0000-4000-8000-000000000001', email: 'usuaria@ejemplo.test', displayName: 'Usuaria Ejemplo', role: 'USER', plan: 'free', locale: 'es', createdAt: '2026-12-01T12:00:00Z' };
const sola = process.env.CASO;
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const abrir = async (plantilla, dark) => {
    const ctx = await browser.newContext({ userAgent: UA, viewport: { width: 1180, height: 740 }, colorScheme: dark ? 'dark' : 'light', reducedMotion: 'reduce' });
    await ctx.route('**/api/v1/**', (r) => r.request().url().includes('/auth/') ? r.fulfill({ json: { authenticated: true, user: USER } }) : r.request().url().includes('/projects') ? r.fulfill({ json: [] }) : r.fulfill({ status: 404, json: { status: 404, code: 'x', title: 'x' } }));
    const page = await ctx.newPage(); page.setDefaultTimeout(40000);
    page.errores = []; page.on('pageerror', (e) => page.errores.push(e.message));
    await page.goto(`${BASE}/aplicaciones/modelado-3d`);
    await page.locator(`[data-template=${plantilla}]`).dispatchEvent('click', {}, { timeout: 45000 });
    await page.waitForTimeout(1500);
    return page;
  };
  const foto = (page, n) => page.locator('[data-mode]').screenshot({ path: `${OUT}/${n}.png`, timeout: 30000 }).catch((e) => console.log('sin foto', n, e.message.split('\n')[0]));
  const pieza = async () => {
    const page = await abrir('blank', true);
    check('en blanco: pide el plano sin pulsar nada', await page.getByRole('dialog', { name: 'Selecciona el plano del croquis' }).isVisible());
    await foto(page, '01-planos');
    // clic sobre un plano en la vista 3D
    const vista = await page.getByRole('region', { name: /Vista 3D/i }).boundingBox();
    const c = [vista.x + vista.width / 2, vista.y + vista.height / 2];
    await page.mouse.click(c[0] + 40, c[1] + 12);
    const lienzo = page.locator('svg[role=application]'); await lienzo.waitFor();
    check('clic en un plano de la vista: abre el croquis', true, await page.locator('text=/^Plano: /').textContent());
    await page.waitForTimeout(700);
    // clic derecho → herramienta polígono
    const b = await lienzo.boundingBox(); const m = [b.x + b.width / 2, b.y + b.height / 2];
    await page.mouse.click(m[0] + 120, m[1] + 90, { button: 'right' });
    await page.getByRole('menu').waitFor(); await foto(page, '02-menu-croquis');
    await page.getByRole('menuitem', { name: /^Rectángulo/ }).click();
    await page.mouse.click(m[0] - 130, m[1] + 80); await page.mouse.move(m[0] + 100, m[1] - 70, { steps: 4 });
    await foto(page, '03-medidas-en-los-lados');
    await page.keyboard.type('80'); await page.keyboard.press('Tab'); await page.keyboard.type('50'); await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    const cotas = () => page.locator('[data-dim]').allTextContents();
    check('rectángulo 80 × 50 exacto', (await cotas()).join() === '80,50', (await cotas()).join());
    await page.getByRole('button', { name: /^Terminar croquis/ }).click();
    await page.getByRole('button', { name: /^Extruir/ }).click(); await page.waitForTimeout(1200);
    await foto(page, '04-extrusion');
    await page.getByRole('button', { name: /^Aceptar/ }).first().click(); await page.waitForTimeout(1200);
    const vol = async () => (await page.locator('footer').last().isVisible(), (await page.locator('[data-mode] footer').textContent()));
    check('sólido creado: 80 × 50 × 10 = 40 cm³', /40(,0+)? cm³/.test(await vol()), await vol());
    // croquis en la cara: clic derecho sobre la pieza
    await page.mouse.click(c[0], c[1], { button: 'right' }); await page.getByRole('menu').waitFor();
    await foto(page, '05-menu-pieza');
    await page.getByRole('menuitem', { name: /cara/i }).click(); await lienzo.waitFor(); await page.waitForTimeout(900);
    await page.locator('[data-tool=polygon]').first().click();
    await page.mouse.click(m[0], m[1]); await page.mouse.move(m[0] + 60, m[1], { steps: 3 }); await page.mouse.click(m[0] + 60, m[1]);
    await page.locator('[data-ghost=side] rect').click(); await page.keyboard.type('12'); await page.keyboard.press('Enter');
    await page.waitForTimeout(300); await foto(page, '06-poligono-sobre-la-cara');
    check('lado del polígono = 12', (await cotas()).includes('12'), (await cotas()).join());
    check('pieza: sin errores', page.errores.length === 0, page.errores.join('|'));
  };
  const menus = async () => {
    const page = await abrir('bracket', false);
    await page.getByRole('button', { name: /pantalla completa/i }).click(); await page.waitForTimeout(700);
    const v = await page.getByRole('region', { name: /Vista 3D/i }).boundingBox();
    const at = [v.x + v.width / 2, v.y + v.height / 2];
    const visible = async () => { const i = page.getByRole('menuitem').first(); if (!(await i.count())) return false; const r = await i.boundingBox(); return page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('[data-marking-menu]'), [r.x + r.width / 2, r.y + r.height / 2]); };
    await page.mouse.click(at[0], at[1], { button: 'right' }); await page.waitForTimeout(300);
    check('pantalla completa: el menú se ve', (await page.evaluate(() => !!document.fullscreenElement)) && await visible());
    await foto(page, '07-menu-pantalla-completa');
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await page.keyboard.down('Control'); await page.mouse.click(at[0], at[1]); await page.keyboard.up('Control'); await page.waitForTimeout(300);
    check('Control + clic (Mac) abre el menú', await visible());
    check('menús: sin errores', page.errores.length === 0, page.errores.join('|'));
  };
  const unir = async () => {
    const page = await abrir('blank', true);
    await page.getByRole('button', { name: /^Caja/ }).click(); await page.waitForTimeout(1200);
    check('agregar un sólido cierra el aviso del plano', !(await page.getByRole('dialog', { name: 'Selecciona el plano del croquis' }).count()));
    await page.getByRole('tab', { name: 'Ensamblaje' }).click(); await page.waitForTimeout(800);
    await page.getByRole('button', { name: /^Insertar/ }).first().click(); await page.getByRole('menuitem').first().click();
    await page.waitForTimeout(1000);
    await page.getByRole('button', { name: /^Unir caras/ }).click(); await page.waitForTimeout(500);
    await foto(page, '08-unir-antes');
    const v = await page.getByRole('region', { name: /Vista 3D/i }).boundingBox();
    const pts = (process.env.PTS || '').split(';').filter(Boolean).map((s) => s.split(',').map(Number));
    for (const [x, y] of pts) { await page.mouse.click(v.x + x, v.y + y); await page.waitForTimeout(700); console.log('paso:', (await page.getByRole('dialog', { name: 'Unir caras' }).innerText()).replace(/\n/g, ' | ')); }
    await foto(page, '09-unir-despues');
    console.log('aviso:', (await page.locator('[data-kind=ok],[data-kind=error]').allInnerTexts()).join('|'));
    check('ensamblaje: sin errores', page.errores.length === 0, page.errores.join('|'));
  };
  for (const [n, f] of Object.entries({ pieza, menus, unir })) if (!sola || sola === n) await f().catch((e) => { fail++; console.log('FALLA', n, e.message.split('\n').slice(0, 4).join(' ')); });
  await browser.close(); console.log(fail ? `FALLAS: ${fail}` : 'TODO OK');
})();
