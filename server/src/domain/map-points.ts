/**
 * Точки «Зелених зон» на мапі (решение 083), по образцу правок текстов (064):
 *
 * - `mapUrl` меняется, только если в БД он совпадает с утверждённым `old`:
 *   ссылка, вставленная в админке позже, не затирается — такая запись в `skipped`;
 * - запись получает `updatedAt` = сейчас: на сайт точка уходит обычной
 *   публикацией из админки;
 * - в журнал — `content.fix` по каждой записи;
 * - отметка `id` ставится, когда пройдены все записи.
 */
import { mapPointUrl, type MapPointSeed } from '@uzn/shared';
import { kindDef } from './content-kinds.js';
import type { Store } from './model.js';

export interface MapPointsOutcome {
  fixed: number;
  skipped: string[];
}

const KIND = 'green-zones';

export async function applyMapPoints(
  store: Store,
  seed: MapPointSeed,
  now: Date,
  id: string,
): Promise<MapPointsOutcome | undefined> {
  if ((await store.listBackfills()).includes(id)) return undefined;
  const outcome: MapPointsOutcome = { fixed: 0, skipped: [] };
  let complete = true;
  const records = await store.listContent(KIND);
  for (const item of seed.items) {
    const record = records.find((r) => r.key === item.key && r.deletedAt === null);
    if (!record) {
      if (records.length === 0) complete = false;
      else outcome.skipped.push(item.key);
      continue;
    }
    const url = mapPointUrl(item.lat, item.lng);
    const current = record.data['mapUrl'];
    if (current === url) continue; // уже стоит
    if (current !== item.old) {
      outcome.skipped.push(item.key);
      continue;
    }
    const data = { ...structuredClone(record.data), mapUrl: url };
    kindDef(KIND).schema.parse(data);
    const ok = await store.replaceContent({ ...record, data, updatedAt: now }, record.updatedAt);
    if (!ok) {
      complete = false;
      continue;
    }
    outcome.fixed += 1;
    const title = (record.data['title'] as { uk?: unknown } | undefined)?.uk;
    await store.appendLog({
      at: now,
      userId: null,
      action: 'content.fix',
      entity: KIND,
      entityId: record.id,
      result: 'ok',
      details: { ...(typeof title === 'string' ? { title } : {}), fields: 'mapUrl' },
    });
  }
  if (complete) await store.markBackfillApplied(id);
  return outcome;
}
