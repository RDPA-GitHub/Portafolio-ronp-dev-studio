const { chromium } = require('/tmp/ronp-p003-browser/node_modules/playwright-core');
const fs = require('fs');
const path = require('path');
const BASE = 'http://127.0.0.1:8323';
const OUT = process.argv[2];
const OUTBOX = path.join(process.env.HOME, '.local/share/ronp-dev-studio/outbox');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
const results = [];
const check = (name, ok, extra = '') => { results.push({ name, ok: !!ok }); console.log(`${ok ? 'OK ' : 'FALLA'} ${name} ${extra}`); };
const latestToken = (to, since) => {
  const files = fs.readdirSync(OUTBOX).map((f) => path.join(OUTBOX, f))
    .filter((f) => fs.statSync(f).mtimeMs >= since).sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    if (!text.includes(to)) continue;
    const m = /#token=([A-Za-z0-9_-]{20,64})/.exec(text);
    if (m) return m[1];
  }
  return null;
};
async function signUp(browser, email, name) {
  const ctx = await browser.newContext({ userAgent: UA, viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const since = Date.now() - 1000;
  await page.goto(`${BASE}/cuenta/registro`);
  await page.getByLabel('Nombre').fill(name);
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('Una frase de prueba 2026');
  await page.getByLabel('Repite la contraseña').fill('Una frase de prueba 2026');
  return { ctx, page, since };
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  const stamp = Date.now();
  const a = `ana.${stamp}@ejemplo.test`;
  const b = `beto.${stamp}@ejemplo.test`;

  // 1. Sin sesión: catálogo y aplicación bloqueados
  const anon = await browser.newContext({ userAgent: UA, viewport: { width: 1440, height: 900 } });
  const p0 = await anon.newPage();
  const errors = [];
  p0.on('pageerror', (e) => errors.push(e.message));
  await p0.goto(`${BASE}/aplicaciones`);
  await p0.getByText('Las aplicaciones están bloqueadas').waitFor();
  check('catálogo bloqueado sin sesión', await p0.getByText('Requiere cuenta').count() >= 2);
  await p0.screenshot({ path: `${OUT}/01-catalogo-bloqueado.png` });
  await p0.goto(`${BASE}/aplicaciones/diagramas-de-flujo`);
  await p0.getByRole('heading', { name: 'Ingresa para usar esta aplicación' }).waitFor();
  check('app bloqueada sin sesión', await p0.getByRole('group', { name: 'Lienzo del diagrama' }).count() === 0);
  await p0.screenshot({ path: `${OUT}/02-app-bloqueada.png` });
  const projects = await p0.request.get(`${BASE}/api/v1/apps/flowDiagram/projects`);
  check('API de proyectos pide sesión', projects.status() === 401, String(projects.status()));

  // 2. Registro → correo → confirmar → aplicaciones desbloqueadas
  const A = await signUp(browser, a, 'Ana Prueba');
  await A.page.screenshot({ path: `${OUT}/03-registro.png` });
  await A.page.getByRole('button', { name: 'Crear cuenta' }).click();
  await A.page.getByRole('heading', { name: 'Revisa tu correo' }).waitFor();
  await A.page.waitForTimeout(800);
  const tokenA = latestToken(a, A.since);
  check('correo de confirmación en la bandeja local', !!tokenA);
  await A.page.goto(`${BASE}/cuenta/verificar#token=${tokenA}`);
  await A.page.getByRole('button', { name: 'Confirmar mi correo' }).waitFor();
  check('el código se borra de la URL', !A.page.url().includes('token'));
  await A.page.getByRole('button', { name: 'Confirmar mi correo' }).click();
  await A.page.waitForURL(`${BASE}/aplicaciones`);
  check('catálogo desbloqueado con sesión', await A.page.getByText('Requiere cuenta').count() === 0);
  await A.page.screenshot({ path: `${OUT}/04-catalogo-con-sesion.png` });

  // 3. Diagramador: nuevo sin guardar → guardar → historial
  await A.page.goto(`${BASE}/aplicaciones/diagramas-de-flujo`);
  await A.page.getByText('Nuevo · sin guardar').waitFor();
  const before = await (await A.page.request.get(`${BASE}/api/v1/apps/flowDiagram/projects`)).json();
  check('nada se guarda solo', Array.isArray(before) && before.length === 0);
  await A.page.getByRole('button', { name: 'Guardar en mi historial' }).click();
  await A.page.getByText(/^Guardado /).waitFor();
  await A.page.getByRole('button', { name: 'Agregar Proceso' }).click();
  await A.page.getByText('Cambios sin guardar').waitFor();
  await A.page.keyboard.press('Control+s');
  await A.page.getByText(/^Guardado /).waitFor();
  const after = await (await A.page.request.get(`${BASE}/api/v1/apps/flowDiagram/projects`)).json();
  check('guardar y Ctrl+S actualizan un solo proyecto', after.length === 1 && after[0].version === 2, JSON.stringify(after.map((p) => p.version)));
  await A.page.screenshot({ path: `${OUT}/05-diagramador-guardado.png` });
  await A.page.getByRole('button', { name: /Mis diagramas/ }).click();
  await A.page.getByRole('dialog', { name: 'Mis diagramas' }).waitFor();
  await A.page.screenshot({ path: `${OUT}/06-mis-diagramas.png` });
  await A.page.keyboard.press('Escape');

  // 4. Markdown: guardar documento
  await A.page.goto(`${BASE}/aplicaciones/markdown-a-pdf`);
  await A.page.getByRole('button', { name: 'Guardar en mi historial' }).click();
  await A.page.getByText(/^Guardado /).waitFor();
  await A.page.screenshot({ path: `${OUT}/07-markdown-guardado.png` });

  // 5. Mi cuenta y menú
  await A.page.goto(`${BASE}/cuenta`);
  await A.page.getByRole('heading', { name: 'Mi cuenta' }).waitFor();
  await A.page.screenshot({ path: `${OUT}/08-mi-cuenta.png`, fullPage: true });
  await A.page.getByRole('button', { name: /Menú de la cuenta/ }).click();
  await A.page.screenshot({ path: `${OUT}/09-menu-cuenta.png` });
  const rates = await A.page.request.get(`${BASE}/api/v1/rates`);
  check('tasas con sesión', [200, 503].includes(rates.status()), String(rates.status()));
  if (rates.status() === 200) {
    const r = await rates.json();
    check('tasas incluyen CLP y UF', !!(r.rates && r.rates.CLP && r.rates.CLF), Object.keys(r.rates || {}).length + ' monedas');
  }

  // 6. Aislamiento: otro usuario no ve los proyectos de Ana
  const B = await signUp(browser, b, 'Beto Prueba');
  await B.page.getByRole('button', { name: 'Crear cuenta' }).click();
  await B.page.getByRole('heading', { name: 'Revisa tu correo' }).waitFor();
  await B.page.waitForTimeout(800);
  const tokenB = latestToken(b, B.since);
  await B.page.goto(`${BASE}/cuenta/verificar#token=${tokenB}`);
  await B.page.getByRole('button', { name: 'Confirmar mi correo' }).click();
  await B.page.waitForURL(`${BASE}/aplicaciones`);
  const listB = await (await B.page.request.get(`${BASE}/api/v1/apps/flowDiagram/projects`)).json();
  check('cada usuario ve solo sus proyectos', listB.length === 0);
  const steal = await B.page.request.get(`${BASE}/api/v1/apps/flowDiagram/projects/${after[0].id}`);
  check('no puede abrir el proyecto de otro', steal.status() === 404, String(steal.status()));

  // 7. Cerrar sesión vuelve a bloquear
  await A.page.goto(`${BASE}/aplicaciones`);
  await A.page.getByRole('button', { name: /Menú de la cuenta/ }).click();
  const logoutResp = A.page.waitForResponse((r) => r.url().includes('/auth/logout'));
  await A.page.getByRole('button', { name: 'Cerrar sesión' }).click();
  const lr = await logoutResp;
  check('cierre de sesión aceptado', lr.status() === 204, String(lr.status()));
  await A.page.waitForURL(`${BASE}/`);
  await A.page.goto(`${BASE}/aplicaciones`);
  await A.page.getByText('Las aplicaciones están bloqueadas').waitFor({ timeout: 8000 }).catch(() => undefined);
  check('al cerrar sesión se bloquean de nuevo', await A.page.getByText('Requiere cuenta').count() >= 2);

  // 8. Móvil
  const mob = await browser.newContext({ userAgent: UA, viewport: { width: 390, height: 844 } });
  const pm = await mob.newPage();
  await pm.goto(`${BASE}/cuenta/ingresar`);
  await pm.getByRole('heading', { name: 'Ingresar' }).waitFor();
  await pm.screenshot({ path: `${OUT}/10-ingresar-movil.png`, fullPage: true });
  check('sin errores de JavaScript', errors.length === 0, errors.join(' | '));
  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} verificaciones correctas`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
