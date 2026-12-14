// Vectoriza la máscara de REF-001 con potrace (herramienta de desarrollo; su salida no queda sujeta a la GPL).
// Uso: node scripts/vectorizar.mjs <mascara.png> <salida.svg>
import { readFileSync, writeFileSync } from 'node:fs';
import potrace from 'potrace';

const [, , input, output] = process.argv;
const S = 4; // la máscara está ampliada ×4

potrace.trace(readFileSync(input), {
  turdSize: 400,       // ignora manchas
  alphaMax: 1.0,       // equilibrio entre esquinas y curvas
  optCurve: true,
  optTolerance: 0.15,
  threshold: 128,
  blackOnWhite: true,
}, (err, svg) => {
  if (err) throw err;
  const d = svg.match(/ d="([^"]+)"/)[1];
  const [, w, h] = svg.match(/width="(\d+(?:\.\d+)?)" height="(\d+(?:\.\d+)?)"/);
  // Escala a coordenadas del original (÷4) con 1 decimal.
  const scaled = d.replace(/-?\d+(\.\d+)?/g, (n) => (Number(n) / S).toFixed(1).replace(/\.0$/, ''));
  const vw = (w / S).toFixed(0), vh = (h / S).toFixed(0);
  writeFileSync(output, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vw} ${vh}">
<!-- RONP · geometría maestra del isotipo R, vectorizada directamente desde REF-001 (P001, 14 dic 2026).
     2 piezas: cuerpo (ala + barra + lóbulo + pierna) y pierna suelta. NO MODIFICAR la forma. -->
<path fill-rule="evenodd" d="${scaled}"/>
</svg>
`);
  console.log(`viewBox 0 0 ${vw} ${vh} · ${scaled.length} caracteres`);
});
