// Copia a public/ los recursos de marca generados, para que el prototipo los sirva.
import { cpSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const studio = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const repo = resolve(studio, '../../../..');
const pub = `${studio}/public`;
mkdirSync(`${pub}/brand/ref`, { recursive: true }); mkdirSync(`${pub}/brand/evidencias`, { recursive: true });
cpSync(`${repo}/docs/design/branding/logos/svg`, `${pub}/brand/svg`, { recursive: true });
cpSync(`${repo}/docs/design/branding/logos/png`, `${pub}/brand/png`, { recursive: true });
cpSync(`${repo}/docs/design/references/REF-001-logo-original.png`, `${pub}/brand/ref/REF-001-logo-original.png`);
cpSync(`${repo}/docs/design/prototypes/evidencias/geometria-superposicion.png`, `${pub}/brand/evidencias/geometria-superposicion.png`);
for (const [a, b] of [['svg/favicon.svg', 'favicon.svg'], ['png/favicon.ico', 'favicon.ico'], ['png/apple-touch-icon.png', 'apple-touch-icon.png']])
  cpSync(`${repo}/docs/design/branding/logos/${a}`, `${pub}/${b}`);
console.log('recursos copiados a public/');
