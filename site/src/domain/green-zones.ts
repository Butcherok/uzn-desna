/**
 * «Зелені зони району» (ТЗ 4.11; решение 060): перечень, деление на «Парки» и
 * «Сквери», описание с раскрытием и подписи фото. Слой domain — чистые
 * функции над данными, без чтения файлов.
 */
import {
  GREEN_ZONE_DESCRIPTION_PREVIEW,
  formatHectaresExact,
  type GreenZone,
  type GreenZoneKind,
} from '@uzn/shared';

/** Страница перечня: «Усі», «Парки», «Сквери» — отдельные адреса без JavaScript. */
export interface ZoneFilter {
  key: 'all' | GreenZoneKind;
  label: string;
  path: string;
}

export const ZONES_PATH = '/green-zones/';

export const ZONE_FILTERS: readonly ZoneFilter[] = [
  { key: 'all', label: 'Усі', path: ZONES_PATH },
  { key: 'park', label: 'Парки', path: `${ZONES_PATH}parky/` },
  { key: 'square', label: 'Сквери', path: `${ZONES_PATH}skvery/` },
];

/** Объекты в порядке, заданном в админке. */
export function sortedZones(zones: readonly GreenZone[]): GreenZone[] {
  return [...zones].sort((a, b) => a.order - b.order);
}

export function zonesOf(zones: readonly GreenZone[], key: ZoneFilter['key']): GreenZone[] {
  return sortedZones(zones).filter((z) => key === 'all' || z.kind === key);
}

export const zonePath = (zone: Pick<GreenZone, 'slug'>): string => `${ZONES_PATH}${zone.slug}/`;

/** «9,87 га»; площади нет — `undefined`. */
export function areaLabel(
  zone: Pick<GreenZone, 'areaHa'>,
  lang: 'uk' | 'en' = 'uk',
): string | undefined {
  if (zone.areaHa === undefined) return undefined;
  return `${formatHectaresExact(zone.areaHa, lang)} ${lang === 'uk' ? 'га' : 'ha'}`;
}

/**
 * Текст для незрячих: свой у снимка или «<Назва> — фото N з M» (решение
 * Заказчика 30.11.2026: подписей у фото нет).
 */
export function photoAlt(
  title: string,
  own: string | undefined,
  index: number,
  total: number,
  lang: 'uk' | 'en' = 'uk',
) {
  const text = own?.trim();
  if (text) return text;
  if (total <= 1) return title;
  return lang === 'uk'
    ? `${title} — фото ${index + 1} з ${total}`
    : `${title} — photo ${index + 1} of ${total}`;
}

/**
 * Делит описание (строки — абзацы, разметка 047) на видимую часть и остаток
 * под «Читати повністю»: целые абзацы, пока набирается не больше `limit`
 * знаков, но не меньше одного абзаца. Остаток пуст — кнопки нет.
 */
export function splitDescription(
  text: string,
  limit = GREEN_ZONE_DESCRIPTION_PREVIEW,
): { lead: string; rest: string } {
  const paras = text
    .split('\n')
    .map((p) => p.trim())
    .filter(Boolean);
  let used = 0;
  let n = 0;
  for (const p of paras) {
    if (n > 0 && used + p.length > limit) break;
    used += p.length;
    n += 1;
  }
  return { lead: paras.slice(0, n).join('\n'), rest: paras.slice(n).join('\n') };
}
