# Evidencia · Diagramas de varias páginas (29 dic 2026)

Verificación en Chromium real contra la API de desarrollo y PostgreSQL de prueba, con una cuenta
ficticia (`@ejemplo.test`). Script: `verificacion-multipagina.cjs` (16/16 comprobaciones).

| Captura | Qué muestra |
|---|---|
| 01-flujo-con-subproceso.png | «Compra en línea» con el subproceso «Pagar el pedido» enlazado (distintivo azul) |
| 02-subproceso.png | Página hija del subproceso con migas de pan |
| 03-modelo-base-de-datos.png | Modelo de una tienda: tablas con PK/FK, cardinalidad 1:N y nota |
| 04-modelo-columnas.png | Columna nueva agregada desde el inspector |
| 05-pantalla-movil.png | Pantalla móvil, árbol de páginas y botón enlazado |
| 06/07-simulacion-*.png | «Simular»: recorrido con clics entre pantallas |
| 08-pantalla-web.png | Pantalla web con elementos apilados y botón enlazado a «Carro» |
| 09-paginas-guardadas.png | Proyecto de 6 páginas reabierto desde el historial |
| 10/11-*-oscuro.png | Tema oscuro |
| 12-simulacion-movil.png | Simulación en un teléfono (390 px) |
| pdf-p1.png, pdf-p3.png | PDF exportado (índice enlazado y una pantalla), dibujado con PDFKit |

Enlaces del PDF comprobados con PDFKit (`revisar-pdf.swift`): el índice lleva a las 6 páginas, cada
botón o lista a su pantalla y «Volver a…» a la página anterior; los marcadores siguen el árbol.
