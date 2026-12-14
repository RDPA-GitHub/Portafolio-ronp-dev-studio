# Design Studio (prototipo P001)

Presentación navegable del sistema de diseño de RONP Dev Studio. **Aislado y reversible**: no es la arquitectura definitiva del frontend (esa nace en P002 en `web/`). Borrar esta carpeta no afecta a nada más.

## Uso (en el Folio)

```bash
cd docs/design/prototypes/design-studio
npm ci                       # dependencias exactas (package-lock.json)
npm run build                # tokens → recursos → verificación de tipos → build
npm run preview              # sirve dist/ en :8321 (DS_ALLOWED_HOSTS="host1,host2" para nombres extra)
npm run logos                # regenera todas las variantes del logo (SVG + PNG)
scripts/capturas.sh          # capturas de evidencia con Chromium headless (con la vista previa activa)
```

La vista previa que se usó en P001 corre como unidad temporal de usuario (no es un servicio instalado):
`systemctl --user stop ronp-design-studio-preview` la detiene.

## Contenido

| Ruta | Qué es |
|---|---|
| `scripts/tokens.source.mjs` | **Fuente única** de los design tokens |
| `scripts/build-tokens.mjs` | Genera `DESIGN_TOKENS.json`, `tokens.css` y el informe de contraste (falla si un par no cumple) |
| `scripts/mascara-ref001.py`, `scripts/vectorizar.mjs` | Vectorización del isotipo desde REF-001 |
| `scripts/verificar-geometria.py` | Coincidencia de silueta vector vs. REF-001 (IoU) + imagen de superposición |
| `scripts/build-logos.mjs` | Variantes del logo (texto convertido a trazos con Manrope) |
| `scripts/sync-assets.mjs` | Copia los recursos de marca a `public/` |
| `src/ds/` | Componentes (React + CSS Modules, solo tokens) |
| `src/pages/` | Secciones del estudio + concepto de inicio |

Rutas: `#/revision`, `#/inicio`, `#/inicio-full` (pantalla completa), `#/marca`, `#/color`, `#/tipografia`, `#/layout`, `#/componentes`, `#/movimiento`, `#/responsive`, `#/accesibilidad`.

## Dependencias y licencias

react, react-dom (MIT) · vite, @vitejs/plugin-react (MIT) · typescript (Apache-2.0) · lucide-react (ISC) · simple-icons (CC0-1.0) · @fontsource-variable/{inter,manrope,jetbrains-mono} y @fontsource/manrope (SIL OFL 1.1) · opentype.js (MIT, desarrollo) · potrace (GPL-2.0, **solo herramienta de desarrollo**: no se distribuye en el producto y su salida —el SVG— no queda sujeta a la GPL).
