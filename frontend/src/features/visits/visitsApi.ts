import { config } from '../../app/config/env';
import { createHttpClient, type HttpClient } from '../../services/api/httpClient';
import type { VisitSection } from './visitTracking';

/** Vistas de página y visitantes (únicos por día) de un ámbito. */
export interface VisitCounts {
  readonly views: number;
  readonly visitors: number;
}

export interface SectionCounts extends VisitCounts {
  readonly key: string;
}

export interface DayCounts extends VisitCounts {
  /** Fecha ISO (AAAA-MM-DD) en la zona horaria del servidor. */
  readonly date: string;
}

/** Resumen público que entrega `GET /api/v1/visits/summary`. */
export interface VisitSummary extends VisitCounts {
  readonly today: VisitCounts;
  readonly since: string;
  readonly sections: readonly SectionCounts[];
  readonly days: readonly DayCounts[];
}

export interface VisitPayload {
  readonly section: VisitSection;
  readonly newVisitorToday: boolean;
  readonly newSectionVisitorToday: boolean;
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;
const SECTION_KEY = /^[A-Za-z]{1,24}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isCount = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;

function counts(value: unknown): VisitCounts | null {
  if (!isRecord(value) || !isCount(value.views) || !isCount(value.visitors)) return null;
  return { views: value.views, visitors: value.visitors };
}

/** Valida la respuesta de la API: lo que no cumple el contrato se descarta (null). */
export function parseSummary(raw: unknown): VisitSummary | null {
  const total = counts(raw);
  if (!total || !isRecord(raw)) return null;
  const today = counts(raw.today);
  if (!today || typeof raw.since !== 'string' || !ISO_DAY.test(raw.since)) return null;
  if (!Array.isArray(raw.sections) || !Array.isArray(raw.days)) return null;

  const sections: SectionCounts[] = [];
  for (const item of raw.sections as unknown[]) {
    const c = counts(item);
    if (!c || !isRecord(item) || typeof item.key !== 'string' || !SECTION_KEY.test(item.key)) return null;
    sections.push({ key: item.key, ...c });
  }
  const days: DayCounts[] = [];
  for (const item of raw.days as unknown[]) {
    const c = counts(item);
    if (!c || !isRecord(item) || typeof item.date !== 'string' || !ISO_DAY.test(item.date)) return null;
    days.push({ date: item.date, ...c });
  }
  return { ...total, today, since: raw.since, sections, days };
}

let client: HttpClient | null = null;
const http = () =>
  (client ??= createHttpClient({ baseUrl: config.apiBaseUrl, timeoutMs: config.requestTimeoutMs }));

export async function fetchVisitSummary(signal?: AbortSignal): Promise<VisitSummary> {
  const summary = parseSummary(await http().get<unknown>('/visits/summary', { signal }));
  if (!summary) throw new Error('Respuesta de visitas con formato inesperado');
  return summary;
}

export async function postVisit(payload: VisitPayload): Promise<void> {
  await http().post<undefined>('/visits', payload);
}
