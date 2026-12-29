import { fileBase, toDrawio, toFlowJson, toPdf, toSvg, type ExportTexts } from './exporters';
import type { Diagram } from './model';
import { asProject, projectName, type FlowProject } from './project';
import { createZip } from './zip';

export type ExportKind = 'package' | 'pdf' | 'drawio';

export interface Download {
  readonly name: string;
  readonly type: string;
  readonly data: Uint8Array | string;
}

/**
 * Paquete descargable de un proyecto de diagramas, en una carpeta con su nombre:
 *   <nombre>.pdf         para leer, imprimir o enviar (con índice y enlaces entre páginas);
 *   <nombre>.drawio      editable en diagrams.net (draw.io), gratis y sin cuenta;
 *   <nombre>.flujo.json  para volver a abrirlo aquí con todo (colores, etiquetas);
 *   <nombre>.svg         imagen vectorial de la página principal;
 *   LEEME.txt            qué es cada archivo.
 */
export function buildDownload(
  kind: ExportKind,
  input: FlowProject | Diagram,
  texts: ExportTexts,
  now = Date.now(),
): Download {
  const project = asProject(input);
  const main = project.pages[0];
  const base = fileBase(projectName(project));
  if (kind === 'pdf')
    return { name: `${base}.pdf`, type: 'application/pdf', data: toPdf(project, texts, now) };
  if (kind === 'drawio')
    return { name: `${base}.drawio`, type: 'application/xml', data: toDrawio(project, now) };
  const zip = createZip(
    [
      { name: `${base}/${base}.pdf`, data: toPdf(project, texts, now) },
      { name: `${base}/${base}.drawio`, data: toDrawio(project, now) },
      { name: `${base}/${base}.flujo.json`, data: toFlowJson(project) },
      ...(main ? [{ name: `${base}/${base}.svg`, data: toSvg(main) }] : []),
      { name: `${base}/LEEME.txt`, data: texts.readme.replaceAll('{name}', base) },
    ],
    new Date(now),
  );
  return { name: `${base}.zip`, type: 'application/zip', data: zip };
}

export function saveDownload(download: Download): void {
  const part: BlobPart = typeof download.data === 'string' ? download.data : new Uint8Array(download.data);
  const url = URL.createObjectURL(new Blob([part], { type: download.type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = download.name;
  link.click();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
