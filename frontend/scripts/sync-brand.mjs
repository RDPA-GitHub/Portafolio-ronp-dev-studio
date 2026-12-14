// Copia los recursos de marca aprobados en P001 (fuente única: docs/design/branding/logos)
// a public/branding/. El destino está en .gitignore: no se duplican binarios en Git.
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const logos = resolve(root, '../docs/design/branding/logos');
const out = resolve(root, 'public/branding');
mkdirSync(out, { recursive: true });

const files = [
  'svg/favicon.svg',
  'png/favicon.ico',
  'png/apple-touch-icon.png',
  'png/icon-192.png',
  'png/icon-512.png',
  'png/icon-maskable-512.png',
  'png/og-image.png',
];
for (const file of files) copyFileSync(resolve(logos, file), resolve(out, file.split('/')[1]));
console.log(`marca: ${files.length} recursos copiados a public/branding`);
