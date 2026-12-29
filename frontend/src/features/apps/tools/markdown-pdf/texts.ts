import type { Locale } from '../../../../i18n/config';

/*
 * Textos de «Markdown a PDF». Viven en el fragmento de la aplicación (no en i18n/locales/common)
 * para no engordar el paquete principal: solo se descargan al abrirla.
 */
const es = {
  toolbarLabel: 'Acciones del documento',
  open: 'Abrir archivo',
  save: 'Descargar .md',
  noun: 'documentos',
  openFailed: 'No se pudo abrir el documento guardado.',
  example: 'Ejemplo',
  clear: 'Limpiar',
  exportPdf: 'Exportar a PDF',
  exportHint: 'Se abre el diálogo de impresión: elige «Guardar como PDF».',
  formatLabel: 'Formato del PDF',
  pageSize: 'Tamaño',
  sizes: { a4: 'A4', letter: 'Carta' },
  margins: 'Márgenes',
  marginOptions: { normal: 'Normales', narrow: 'Estrechos' },
  font: 'Letra',
  fonts: { sans: 'Sans', serif: 'Serif' },
  viewLabel: 'Vista',
  views: { edit: 'Editor', preview: 'Vista previa' },
  editorLabel: 'Texto en Markdown',
  editorPlaceholder: '# Título\n\nEscribe aquí o arrastra un archivo .md',
  previewLabel: 'Vista previa del documento',
  emptyPreview: 'La vista previa aparece aquí mientras escribes.',
  stats: '{words} palabras · {characters} caracteres',
  privacy:
    'La vista previa y el PDF se generan en tu navegador. Solo lo que guardas queda en tu historial personal, asociado a tu cuenta y visible solo para ti.',
  confirmReplace: '¿Reemplazar el texto actual? Lo que no hayas guardado se perderá.',
  loaded: 'Archivo «{name}» abierto.',
  fileTooLarge: 'El archivo supera el máximo de {max} KB.',
  fileInvalid: 'Solo se pueden abrir archivos de texto Markdown (.md, .markdown o .txt).',
  fileError: 'No se pudo leer el archivo.',
  defaultTitle: 'Documento',
  guideTitle: 'Guía rápida de Markdown',
  guide: [
    { syntax: '# Título · ## Subtítulo', result: 'Encabezados (el primer # da nombre al PDF)' },
    { syntax: '**negrita** · *cursiva* · ~~tachado~~', result: 'Énfasis' },
    { syntax: '- elemento · 1. elemento · - [x] tarea', result: 'Listas y listas de tareas' },
    { syntax: '[texto](https://…)', result: 'Enlaces' },
    { syntax: '| A | B |  +  |---|---|', result: 'Tablas' },
    { syntax: '```  código  ```', result: 'Bloques de código' },
    { syntax: '> cita', result: 'Citas' },
    { syntax: '\\newpage', result: 'Salto de página en el PDF (en una línea propia)' },
  ],
  sample: `# Informe de ejemplo

Este documento muestra lo que puedes convertir a **PDF** desde *Markdown*, sin instalar nada.

## Lista de verificación

- [x] Escribir en Markdown
- [x] Revisar la vista previa
- [ ] Exportar a PDF

## Tabla

| Formato | Uso habitual | Ventaja |
|---|---|---|
| Markdown | Notas y documentación | Texto plano, fácil de versionar |
| PDF | Compartir e imprimir | Se ve igual en cualquier equipo |

## Código

\`\`\`ts
function saludar(nombre: string): string {
  return \`Hola, \${nombre}\`;
}
\`\`\`

> Consejo: el primer título del documento se usa como nombre del PDF.

\\newpage

## Segunda página

Una línea con \`\\newpage\` fuerza un salto de página en el PDF.
`,
};

export type MarkdownPdfTexts = typeof es;

const en: MarkdownPdfTexts = {
  toolbarLabel: 'Document actions',
  open: 'Open file',
  save: 'Download .md',
  noun: 'documents',
  openFailed: 'The saved document could not be opened.',
  example: 'Example',
  clear: 'Clear',
  exportPdf: 'Export to PDF',
  exportHint: 'The print dialog opens: choose “Save as PDF”.',
  formatLabel: 'PDF format',
  pageSize: 'Size',
  sizes: { a4: 'A4', letter: 'Letter' },
  margins: 'Margins',
  marginOptions: { normal: 'Normal', narrow: 'Narrow' },
  font: 'Font',
  fonts: { sans: 'Sans', serif: 'Serif' },
  viewLabel: 'View',
  views: { edit: 'Editor', preview: 'Preview' },
  editorLabel: 'Markdown text',
  editorPlaceholder: '# Title\n\nType here or drop a .md file',
  previewLabel: 'Document preview',
  emptyPreview: 'The preview appears here as you type.',
  stats: '{words} words · {characters} characters',
  privacy:
    'The preview and the PDF are generated in your browser. Only what you save is kept in your personal history, tied to your account and visible only to you.',
  confirmReplace: 'Replace the current text? Anything you have not saved will be lost.',
  loaded: 'File “{name}” opened.',
  fileTooLarge: 'The file exceeds the {max} KB limit.',
  fileInvalid: 'Only Markdown text files can be opened (.md, .markdown or .txt).',
  fileError: 'The file could not be read.',
  defaultTitle: 'Document',
  guideTitle: 'Markdown quick guide',
  guide: [
    { syntax: '# Title · ## Subtitle', result: 'Headings (the first # names the PDF)' },
    { syntax: '**bold** · *italic* · ~~strikethrough~~', result: 'Emphasis' },
    { syntax: '- item · 1. item · - [x] task', result: 'Lists and task lists' },
    { syntax: '[text](https://…)', result: 'Links' },
    { syntax: '| A | B |  +  |---|---|', result: 'Tables' },
    { syntax: '```  code  ```', result: 'Code blocks' },
    { syntax: '> quote', result: 'Quotes' },
    { syntax: '\\newpage', result: 'Page break in the PDF (on its own line)' },
  ],
  sample: `# Sample report

This document shows what you can turn into a **PDF** from *Markdown*, without installing anything.

## Checklist

- [x] Write in Markdown
- [x] Check the preview
- [ ] Export to PDF

## Table

| Format | Typical use | Advantage |
|---|---|---|
| Markdown | Notes and documentation | Plain text, easy to version |
| PDF | Sharing and printing | Looks the same on any device |

## Code

\`\`\`ts
function greet(name: string): string {
  return \`Hello, \${name}\`;
}
\`\`\`

> Tip: the document's first heading is used as the PDF name.

\\newpage

## Second page

A line with \`\\newpage\` forces a page break in the PDF.
`,
};

export const MARKDOWN_PDF_TEXTS: Record<Locale, MarkdownPdfTexts> = { es, en };
