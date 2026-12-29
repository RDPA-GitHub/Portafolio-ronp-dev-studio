/*
 * Verificación en navegador real de «Diagramas de flujo» y del buscador de Aplicaciones.
 * Uso: PLAYWRIGHT_CORE=<ruta> CHROMIUM=<binario> BASE_URL=<vista previa> OUT_DIR=<salida> node verificacion-diagramas.cjs
 * Comprueba: buscador, arrastrar formas, conectar desde los puntos del borde, soltar desde el panel,
 * editar en el lugar, zoom, modo Explorar (alcance y ruta con recorrido), historial tras recargar,
 * descargas (paquete, PDF y .drawio), movimiento reducido, temas, sin desbordes 360–1920 px y
 * consola limpia. Guarda capturas y las descargas.
 */
const { chromium } = require(process.env.PLAYWRIGHT_CORE ?? "playwright-core");
const fs = require("node:fs");
const BASE = process.env.BASE_URL ?? "http://127.0.0.1:8323";
const OUT = process.env.OUT_DIR ?? "evidencia";
const APP = "/aplicaciones/diagramas-de-flujo";

(async () => {
  fs.mkdirSync(`${OUT}/descargas`, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  const results = [];
  const ok = (check, pass, extra = {}) => results.push({ check, ok: !!pass, ...extra });
  const errors = [];
  const watch = (p) => {
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  };

  /* ── Buscador del catálogo ─────────────────────────────────────────────── */
  for (const scheme of ["dark", "light"]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: scheme });
    const p = await ctx.newPage();
    watch(p);
    await p.goto(BASE + "/aplicaciones", { waitUntil: "networkidle" });
    const box = p.getByRole("searchbox", { name: "Buscar aplicaciones" });
    const cards = p.getByRole("list", { name: "Aplicaciones disponibles" }).getByRole("heading", { level: 2 });
    if (scheme === "dark") {
      ok("catálogo: 2 aplicaciones", (await cards.count()) === 2);
      await p.screenshot({ path: `${OUT}/apps-01-catalogo.png` });
      await box.fill("diagráma");
      ok("buscar «diagráma» deja solo Diagramas de flujo", (await cards.allTextContents()).join() === "Diagramas de flujo");
      ok("la búsqueda queda en la URL", p.url().includes("?q="));
      await p.screenshot({ path: `${OUT}/apps-02-buscando.png` });
      await box.fill("zzz");
      const empty = p.getByText("Ninguna aplicación coincide con «zzz».");
      await empty.waitFor({ timeout: 5000 }).catch(() => undefined);
      ok("sin resultados muestra aviso", await empty.isVisible());
      await p.screenshot({ path: `${OUT}/apps-03-sin-resultados.png` });
      await box.press("Escape");
      await cards.first().waitFor();
      ok("Escape vuelve a todas", (await cards.count()) === 2 && (await box.inputValue()) === "");
    } else {
      await box.fill("pdf");
      await p.screenshot({ path: `${OUT}/apps-04-claro-pdf.png` });
      ok("tema claro: «pdf» encuentra ambas", (await cards.count()) === 2);
    }
    await ctx.close();
  }

  /* ── Diagramas: escritorio, tema oscuro ────────────────────────────────── */
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: "dark", acceptDownloads: true });
  const p = await ctx.newPage();
  watch(p);
  await p.goto(BASE + APP, { waitUntil: "networkidle" });
  const canvas = p.getByRole("group", { name: "Lienzo del diagrama" });
  const node = (re) => canvas.getByRole("button", { name: re });
  const nodes = canvas.getByRole("button");
  const app = p.getByRole("toolbar", { name: "Acciones del diagrama" }).locator("..");
  const toApp = async () => {
    await app.evaluate((el) => el.scrollIntoView({ block: "start" }));
    await p.waitForTimeout(500);
  };
  await toApp();
  ok("abre con el ejemplo (11 formas)", (await nodes.count()) === 11);
  await p.screenshot({ path: `${OUT}/flujo-01-editar.png` });

  // Arrastrar una forma con el mouse.
  const pay = node(/^Proceso: Pagar el pedido\./);
  const before = await pay.getAttribute("transform");
  const b1 = await pay.boundingBox();
  await p.mouse.move(b1.x + b1.width / 2, b1.y + b1.height / 2);
  await p.mouse.down();
  await p.mouse.move(b1.x + b1.width / 2 + 60, b1.y + b1.height / 2 + 10, { steps: 8 });
  await p.mouse.up();
  ok("arrastrar mueve la forma", (await pay.getAttribute("transform")) !== before);
  await p.getByRole("button", { name: "Deshacer" }).click();
  ok("deshacer la devuelve", (await pay.getAttribute("transform")) === before);

  // Conectar desde un punto del borde hasta otra forma.
  const signIn = node(/^Proceso: Iniciar sesión\./);
  await signIn.click();
  const handle = signIn.locator("circle").nth(1);
  const hb = await handle.boundingBox();
  const target = await node(/^Documento: Enviar comprobante/).boundingBox();
  const edgesBefore = await canvas.locator("path[pathLength='100']").count();
  await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await p.mouse.down();
  await p.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 12 });
  await p.screenshot({ path: `${OUT}/flujo-02-conectando.png` });
  await p.mouse.up();
  ok("conectar desde el borde crea la conexión", (await canvas.locator("path[pathLength='100']").count()) === edgesBefore + 1);
  const edgePanel = p.getByRole("region", { name: "Propiedades" });
  await edgePanel.getByRole("button", { name: "Rosa" }).click();
  await edgePanel.getByRole("textbox", { name: "Etiqueta de la conexión" }).fill("Atajo");
  await p.screenshot({ path: `${OUT}/flujo-03-conexion.png` });

  // Soltar una forma desde el panel.
  await p.getByRole("button", { name: "Agregar Base de datos" }).dragTo(canvas, { targetPosition: { x: 760, y: 220 } });
  ok("soltar desde el panel agrega la forma", (await nodes.count()) === 12);

  // Editar el texto en el lugar.
  const fresh = node(/^Base de datos: Base de datos\./);
  await fresh.dblclick();
  const inline = p.getByRole("textbox", { name: "Texto de la forma" });
  ok("doble clic abre el editor en el lugar", await inline.isVisible());
  await inline.fill("Inventario");
  await inline.press("Enter");
  ok("el texto se guarda", await node(/^Base de datos: Inventario\./).isVisible());

  // Zoom con Ctrl + rueda.
  const zoomGroup = () => p.locator("[role=group][aria-label^='Zoom']");
  const z0 = await zoomGroup().getAttribute("aria-label");
  const cb = await canvas.boundingBox();
  await p.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2);
  await p.keyboard.down("Control");
  await p.mouse.wheel(0, -300);
  await p.keyboard.up("Control");
  await p.waitForTimeout(200);
  ok("Ctrl + rueda acerca", (await zoomGroup().getAttribute("aria-label")) !== z0);
  await p.getByRole("button", { name: "Ajustar a la vista" }).click();

  // Explorar: alcance de una forma.
  await p.getByRole("button", { name: "Explorar" }).click();
  await pay.click();
  await p.waitForTimeout(600);
  const anim = await canvas.locator("path[pathLength='100']").evaluateAll((els) =>
    els.map((e) => getComputedStyle(e).animationName),
  );
  ok("explorar: las conexiones alcanzadas se animan", anim.includes("flow") || anim.some((a) => a.includes("flow")));
  ok("explorar: muestra el alcance", await p.getByText("7 pasos antes · 4 pasos después").isVisible());
  await toApp();
  await p.screenshot({ path: `${OUT}/flujo-04-explorar-alcance.png` });

  // Ruta trazada en el lienzo y recorrido.
  const panel = p.getByRole("region", { name: "Explorar el flujo" });
  await panel.getByRole("button", { name: "Trazar ruta en el lienzo" }).click();
  await node(/^Inicio: Inicio\./).click();
  await node(/^Fin: Fin\./).click();
  ok("ruta Inicio → Fin", await panel.getByText(/^Ruta de \d+ pasos$/).isVisible());
  await panel.getByRole("button", { name: "Recorrer ruta" }).click();
  await p.waitForTimeout(2900);
  await toApp();
  await p.screenshot({ path: `${OUT}/flujo-05-ruta-recorriendo.png` });
  await p.waitForTimeout(8000);
  ok("el recorrido termina", await panel.getByRole("button", { name: "Recorrer ruta" }).isVisible());

  // Lente de la leyenda.
  await panel.getByRole("button", { name: "Quitar ruta" }).click();
  await p.getByRole("button", { name: "Decisión", exact: true }).click();
  await toApp();
  await p.screenshot({ path: `${OUT}/flujo-06-leyenda-decisiones.png` });
  await p.getByRole("button", { name: "Decisión", exact: true }).click();

  // Descargas.
  const save = async (name) => {
    const [download] = await Promise.all([p.waitForEvent("download"), p.getByRole("button", { name }).click()]);
    const file = `${OUT}/descargas/${download.suggestedFilename()}`;
    await download.saveAs(file);
    return file;
  };
  const zip = await save("Descargar paquete");
  const pdf = await save("Solo PDF");
  const drawio = await save("Solo editable");
  ok("descargas: zip, pdf y drawio", [zip, pdf, drawio].every((f) => fs.statSync(f).size > 500), { zip, pdf, drawio });

  // Historial: nuevo en blanco, recargar y seguir ahí.
  await p.getByRole("tab", { name: /Historial/ }).click();
  await p.getByRole("button", { name: "Aprobación de solicitud" }).click();
  await p.waitForTimeout(800);
  await toApp();
  await p.screenshot({ path: `${OUT}/flujo-07-historial.png` });
  await p.reload({ waitUntil: "networkidle" });
  await p.getByRole("tab", { name: /Historial/ }).click();
  const items = p.getByRole("list", { name: "Tus diagramas" }).getByRole("listitem");
  ok("el historial sobrevive a la recarga (2 diagramas)", (await items.count()) === 2);
  ok("se reabre el último diagrama", (await p.getByRole("textbox", { name: "Nombre del diagrama" }).inputValue()) === "Aprobación de solicitud");
  await ctx.close();

  /* ── Tema claro, móvil, movimiento reducido ────────────────────────────── */
  {
    const c = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: "light" });
    const q = await c.newPage();
    watch(q);
    await q.goto(BASE + APP, { waitUntil: "networkidle" });
    await q.getByRole("button", { name: "Explorar" }).click();
    await q.getByRole("group", { name: "Lienzo del diagrama" }).getByRole("button", { name: /^Decisión: ¿Pago aprobado\?/ }).click();
    await q.getByRole("toolbar", { name: "Acciones del diagrama" }).evaluate((el) => el.scrollIntoView({ block: "start" }));
    await q.waitForTimeout(500);
    await q.screenshot({ path: `${OUT}/flujo-08-claro-explorar.png` });
    await c.close();
  }
  {
    const c = await browser.newContext({ viewport: { width: 1440, height: 1000 }, colorScheme: "dark", reducedMotion: "reduce" });
    const q = await c.newPage();
    await q.goto(BASE + APP, { waitUntil: "networkidle" });
    await q.waitForTimeout(1500);
    // Solo las del diagrama (la entrada de página del sitio tiene su propia regla de movimiento).
    const running = await q.evaluate(
      () => document.getAnimations().filter((a) => /flow|pulse/.test(a.animationName ?? "")).length,
    );
    ok("movimiento reducido: el diagrama no se anima", running === 0, { running });
    ok("movimiento reducido: «Flujo en vivo» apagado", !(await q.getByRole("checkbox", { name: "Flujo en vivo" }).isChecked()));
    await c.close();
  }
  for (const [w, h, name] of [[390, 844, "movil"], [820, 1180, "tablet"]]) {
    const c = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: "dark", hasTouch: true, isMobile: w < 500 });
    const q = await c.newPage();
    watch(q);
    await q.goto(BASE + APP, { waitUntil: "networkidle" });
    await q.getByRole("toolbar", { name: "Acciones del diagrama" }).evaluate((el) => el.scrollIntoView({ block: "start" }));
    await q.waitForTimeout(500);
    await q.screenshot({ path: `${OUT}/flujo-09-${name}.png`, fullPage: false });
    await c.close();
  }

  /* ── Sin desbordes horizontales ────────────────────────────────────────── */
  const widths = [360, 390, 768, 1024, 1280, 1440, 1920];
  const overflow = [];
  for (const locale of ["", "/en"]) {
    for (const path of [APP, "/aplicaciones"]) {
      for (const width of widths) {
        const c = await browser.newContext({ viewport: { width, height: 900 } });
        const q = await c.newPage();
        await q.goto(BASE + locale + path, { waitUntil: "networkidle" });
        const extra = await q.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (extra > 0) overflow.push({ path: locale + path, width, extra });
        await c.close();
      }
    }
  }
  ok("sin desbordes de 360 a 1920 px (es/en)", overflow.length === 0, { overflow });
  ok("consola sin errores", errors.length === 0, { errors });

  await browser.close();
  fs.writeFileSync(`${OUT}/resultados-diagramas.json`, JSON.stringify(results, null, 2));
  const failed = results.filter((r) => !r.ok);
  console.log(`${results.length - failed.length}/${results.length} comprobaciones OK`);
  for (const r of failed) console.log("FALLA:", JSON.stringify(r));
  process.exit(failed.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});
