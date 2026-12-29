// Verificación en navegador real de los diagramas de varias páginas (API y PostgreSQL de prueba).
// Uso: node verificacion-multipagina.cjs <carpeta-de-salida>
const { chromium } = require('/tmp/ronp-p003-browser/node_modules/playwright-core');
const fs = require('fs');
const path = require('path');
const BASE = 'http://127.0.0.1:8323';
const OUT = process.argv[2];
const OUTBOX = path.join(process.env.HOME, '.local/share/ronp-dev-studio/outbox');
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
const results = [];
const check = (name, ok, extra = '') => {
  results.push({ name, ok: !!ok });
  console.log(`${ok ? 'OK ' : 'FALLA'} ${name} ${extra}`);
};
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

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium' });
  const ctx = await browser.newContext({ userAgent: UA, viewport: { width: 1440, height: 960 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => void d.accept());
  const email = `diagramas.${Date.now()}@ejemplo.test`;

  // Cuenta de prueba (correo ficticio, bandeja local de desarrollo).
  const since = Date.now() - 1000;
  await page.goto(`${BASE}/cuenta/registro`);
  await page.getByLabel('Nombre').fill('Diseño Prueba');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill('Una frase de prueba 2026');
  await page.getByLabel('Repite la contraseña').fill('Una frase de prueba 2026');
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await page.getByRole('heading', { name: 'Revisa tu correo' }).waitFor();
  await page.waitForTimeout(800);
  await page.goto(`${BASE}/cuenta/verificar#token=${latestToken(email, since)}`);
  await page.getByRole('button', { name: 'Confirmar mi correo' }).click();
  await page.waitForURL(`${BASE}/aplicaciones`);

  const canvas = () => page.getByRole('group', { name: 'Lienzo del diagrama' });
  const node = (name) => canvas().getByRole('button', { name });
  const crumbs = () => page.getByRole('navigation', { name: 'Ubicación' });
  const props = () => page.getByRole('region', { name: 'Propiedades' });

  // 1. Flujo con subproceso enlazado.
  await page.goto(`${BASE}/aplicaciones/diagramas-de-flujo`);
  await canvas().waitFor();
  await page.waitForTimeout(600);
  check('el ejemplo trae un subproceso enlazado', await node(/^Subproceso: Pagar el pedido\..*Lleva a Pago del pedido\./).count() === 1);
  check('migas de pan con 2 páginas', (await crumbs().textContent()).includes('Ver las 2 páginas'));
  await node(/^Subproceso: Pagar el pedido/).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/01-flujo-con-subproceso.png` });
  await props().getByRole('button', { name: 'Ir a la página' }).click();
  await page.waitForTimeout(600);
  check('abre la página del subproceso', (await page.getByRole('textbox', { name: 'Nombre de la página' }).inputValue()) === 'Pago del pedido');
  await page.screenshot({ path: `${OUT}/02-subproceso.png` });
  await crumbs().getByRole('button', { name: 'Compra en línea' }).click();

  // Crear un subproceso nuevo desde el inspector.
  await node(/^Proceso: Revisar el catálogo/).click();
  await props().getByRole('button', { name: 'Crear subproceso' }).click();
  await page.waitForTimeout(500);
  check('crear subproceso abre su página con Inicio → paso → Fin', (await canvas().getByRole('button').count()) === 3);
  await crumbs().getByRole('button', { name: 'Compra en línea' }).click();

  // 2. Modelo de base de datos.
  await page.getByRole('tab', { name: /Historial/ }).click();
  await page.getByRole('button', { name: 'Modelo de una tienda', exact: true }).click();
  await page.waitForTimeout(700);
  check('modelo: 4 tablas y una nota', (await canvas().getByRole('button').count()) === 5);
  await node(/^Tabla: pedidos\./).click();
  await page.getByRole('tab', { name: /Formas/ }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/03-modelo-base-de-datos.png` });
  const fields = props().getByRole('group', { name: 'Columnas' });
  await fields.getByRole('button', { name: 'Agregar columna' }).click();
  await fields.getByRole('textbox', { name: 'Columna 5: Nombre' }).fill('estado');
  await fields.getByRole('combobox', { name: 'Columna 5: Tipo' }).fill('varchar(20)');
  await page.keyboard.press('Tab');
  check('la columna nueva se dibuja en la tabla', (await canvas().getByText('estado', { exact: true }).count()) === 1);
  await page.screenshot({ path: `${OUT}/04-modelo-columnas.png` });

  // 3. App móvil: pantallas enlazadas.
  await page.getByRole('tab', { name: /Historial/ }).click();
  await page.getByRole('button', { name: 'App móvil de una tienda', exact: true }).click();
  await page.waitForTimeout(700);
  await page.getByRole('tab', { name: /Páginas/ }).click();
  await page.waitForTimeout(300);
  check('5 pantallas en el árbol', (await page.getByRole('list', { name: 'Páginas del proyecto' }).getByRole('listitem').count()) === 5);
  await node(/^Botón: Ver catálogo\./).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/05-pantalla-movil.png` });

  // 4. Simulación: recorrido completo con clics.
  await page.getByRole('button', { name: 'Simular' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.waitFor();
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/06-simulacion-inicio.png` });
  const title = async () => (await dialog.getByRole('heading', { level: 2 }).textContent()).trim();
  const journey = [
    ['Ver catálogo: ir a Catálogo', 'Catálogo'],
    [/^Zapatillas urbanas .*: ir a Detalle del producto$/, 'Detalle del producto'],
    ['Agregar al carro: ir a Carro', 'Carro'],
    ['Pagar: ir a Pago confirmado', 'Pago confirmado'],
    ['Volver al inicio: ir a App móvil de una tienda', 'App móvil de una tienda'],
  ];
  let ok = true;
  for (const [link, expected] of journey) {
    await dialog.getByRole('link', { name: link }).click();
    await page.waitForTimeout(250);
    if ((await title()) !== expected) ok = false;
    if (expected === 'Detalle del producto') await page.screenshot({ path: `${OUT}/07-simulacion-detalle.png` });
  }
  check('simulación: 5 pantallas recorridas con clics y vuelta al inicio', ok);
  await dialog.getByRole('button', { name: 'Atrás' }).click();
  await page.waitForTimeout(200);
  check('«Atrás» vuelve a la pantalla anterior', (await title()) === 'Pago confirmado');
  // Clic fuera de un elemento enlazado: resalta dónde se puede tocar.
  await dialog.locator('svg[role="group"]').click({ position: { x: 20, y: 20 } });
  check('un clic fuera resalta los elementos enlazados', (await dialog.locator('svg[data-flash]').count()) === 1);
  await dialog.getByRole('button', { name: 'Cerrar simulación' }).click();

  // 5. Pantalla web nueva enlazada desde un botón.
  await page.getByRole('button', { name: 'Pantalla web' }).click();
  await page.waitForTimeout(500);
  await page.getByRole('tab', { name: /Formas/ }).click();
  await page.getByRole('button', { name: 'Agregar Encabezado' }).click();
  await page.getByRole('button', { name: 'Agregar Imagen' }).click();
  await page.getByRole('button', { name: 'Agregar Botón' }).click();
  await props().getByRole('combobox', { name: 'Al hacer clic, ir a' }).selectOption({ label: 'Carro' });
  await page.waitForTimeout(400);
  check('botón web enlazado a «Carro»', await node(/^Botón: Continuar\..*Lleva a Carro\./).count() === 1);
  await page.screenshot({ path: `${OUT}/08-pantalla-web.png` });

  // 6. Guardar en el historial (varias páginas) y volver a abrir.
  await page.keyboard.press('Control+s');
  await page.getByText(/^Guardado /).waitFor();
  const list = await (await page.request.get(`${BASE}/api/v1/apps/flowDiagram/projects`)).json();
  const saved = await (await page.request.get(`${BASE}/api/v1/apps/flowDiagram/projects/${list[0].id}`)).json();
  check('se guarda el proyecto con sus 6 páginas', saved.content.pages && saved.content.pages.length === 6, `páginas=${saved.content.pages?.length}`);
  await page.reload();
  await canvas().waitFor();
  await page.getByRole('tab', { name: /Historial/ }).click();
  await page.getByRole('button', { name: 'Abrir «App móvil de una tienda»' }).click();
  await page.waitForTimeout(800);
  await page.getByRole('tab', { name: /Páginas/ }).click();
  check('al abrirlo vuelven las 6 páginas', (await page.getByRole('list', { name: 'Páginas del proyecto' }).getByRole('listitem').count()) === 6);
  await page.screenshot({ path: `${OUT}/09-paginas-guardadas.png` });

  // 7. Descargas: PDF con enlaces y .drawio de varias pestañas.
  const grab = async (button) => {
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: button }).click()]);
    const file = path.join(OUT, download.suggestedFilename());
    await download.saveAs(file);
    return file;
  };
  const pdfFile = await grab('Solo PDF');
  const pdf = fs.readFileSync(pdfFile, 'latin1');
  const links = (pdf.match(/\/Subtype \/Link/g) || []).length;
  check('PDF: 7 páginas (índice + 6) con enlaces internos', /\/Count 7 >>/.test(pdf) && links >= 15, `enlaces=${links}`);
  const drawio = fs.readFileSync(await grab('Solo editable'), 'utf8');
  check('.drawio: 6 pestañas y enlaces entre páginas', (drawio.match(/<diagram /g) || []).length === 6 && (drawio.match(/link="data:page\/id,/g) || []).length >= 6);

  // 8. Tema oscuro y móvil.
  const dark = await browser.newContext({ userAgent: UA, viewport: { width: 1440, height: 960 }, colorScheme: 'dark', storageState: await ctx.storageState() });
  const dp = await dark.newPage();
  dp.on('pageerror', (e) => errors.push(e.message));
  dp.on('dialog', (d) => void d.accept());
  await dp.goto(`${BASE}/aplicaciones/diagramas-de-flujo`);
  await dp.getByRole('group', { name: 'Lienzo del diagrama' }).waitFor();
  await dp.getByRole('tab', { name: /Historial/ }).click();
  await dp.getByRole('button', { name: 'Modelo de una tienda', exact: true }).click();
  await dp.waitForTimeout(700);
  await dp.screenshot({ path: `${OUT}/10-modelo-oscuro.png` });
  await dp.getByRole('button', { name: 'App móvil de una tienda', exact: true }).click();
  await dp.waitForTimeout(500);
  await dp.getByRole('button', { name: 'Simular' }).click();
  await dp.waitForTimeout(500);
  await dp.screenshot({ path: `${OUT}/11-simulacion-oscuro.png` });

  const mobile = await browser.newContext({ userAgent: UA, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, storageState: await ctx.storageState() });
  const mp = await mobile.newPage();
  mp.on('pageerror', (e) => errors.push(e.message));
  mp.on('dialog', (d) => void d.accept());
  await mp.goto(`${BASE}/aplicaciones/diagramas-de-flujo`);
  await mp.getByRole('group', { name: 'Lienzo del diagrama' }).waitFor();
  await mp.getByRole('tab', { name: /Historial/ }).click();
  await mp.getByRole('button', { name: 'App móvil de una tienda', exact: true }).click();
  await mp.waitForTimeout(500);
  await mp.getByRole('button', { name: 'Simular' }).click();
  await mp.waitForTimeout(500);
  await mp.screenshot({ path: `${OUT}/12-simulacion-movil.png` });

  check('sin errores de JavaScript', errors.length === 0, errors.join(' | '));
  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} verificaciones OK`);
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
