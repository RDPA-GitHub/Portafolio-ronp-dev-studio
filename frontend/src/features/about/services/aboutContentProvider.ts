import { contentPolicy, type ContentPolicy } from '../../../app/config/contentPolicy';
import type { Locale } from '../../../i18n/config';
import { ABOUT_CONTENT } from '../data/aboutContent';
import type { AboutContent, ContentRecord } from '../types/about.types';

/**
 * Contenido de «Sobre mí» listo para mostrar: ya filtrado por la política de publicación y
 * ordenado. Un bloque único que no se puede publicar llega como null y su sección no se muestra.
 */
export interface PublishedAboutContent {
  readonly locale: Locale;
  readonly hero: AboutContent['hero'] | null;
  readonly profile: AboutContent['profile'] | null;
  readonly journey: AboutContent['journey'];
  readonly dna: AboutContent['dna'];
  readonly areas: AboutContent['areas'];
  readonly principles: AboutContent['principles'];
  readonly methodology: AboutContent['methodology'];
  readonly vision: AboutContent['vision'] | null;
  readonly objectives: AboutContent['objectives'];
  readonly cta: AboutContent['cta'] | null;
}

/** ¿Se puede mostrar este registro con esta política? «unpublishable» nunca. */
export function isPublishable(record: ContentRecord, policy: ContentPolicy): boolean {
  if (!record.visible) return false;
  switch (record.verification) {
    case 'verified':
      return true;
    case 'pending':
      return policy.includePending;
    case 'devOnly':
      return policy.includeDevOnly;
    case 'unpublishable':
      return false;
  }
}

const listOf = <T extends ContentRecord>(items: readonly T[], policy: ContentPolicy): readonly T[] =>
  items.filter((item) => isPublishable(item, policy)).sort((a, b) => a.order - b.order);

const single = <T extends ContentRecord>(item: T, policy: ContentPolicy): T | null =>
  isPublishable(item, policy) ? item : null;

export function publishAboutContent(content: AboutContent, policy: ContentPolicy): PublishedAboutContent {
  const nodes = listOf(content.dna.nodes, policy);
  const visible = new Set(nodes.map((node) => node.id));
  return {
    locale: content.locale,
    hero: single(content.hero, policy),
    profile: single(content.profile, policy),
    journey: listOf(content.journey, policy),
    // Una conexión solo se dibuja si sus dos extremos se publican.
    dna: {
      nodes,
      connections: content.dna.connections.filter((c) => visible.has(c.from) && visible.has(c.to)),
    },
    areas: listOf(content.areas, policy),
    principles: listOf(content.principles, policy),
    methodology: listOf(content.methodology, policy),
    vision: single(content.vision, policy),
    objectives: listOf(content.objectives, policy),
    cta: single(content.cta, policy),
  };
}

/**
 * Origen del contenido. Hoy local (sin red); con la API (P012–P015) un proveedor remoto cumplirá
 * el mismo contrato. Un error de la API se mostrará como error, nunca se cae al contenido local.
 */
export interface AboutContentProvider {
  readonly kind: 'local' | 'api';
  getAboutContent(locale: Locale): PublishedAboutContent;
}

export function createLocalAboutProvider(
  source: Record<Locale, AboutContent> = ABOUT_CONTENT,
  policy: ContentPolicy = contentPolicy,
): AboutContentProvider {
  return { kind: 'local', getAboutContent: (locale) => publishAboutContent(source[locale], policy) };
}

export const localAboutContentProvider = createLocalAboutProvider();
