/**
 * Английские тексты из утверждённого файла (ТЗ 4.13; решение 059). Тот же
 * порядок, что у дозаполнения полей (решение 053):
 *
 * - `en` вписывается только в пустое английское поле — введённое в админке
 *   не трогается;
 * - и только если украинский текст в БД совпадает с утверждённым `uk`:
 *   перевод изменившегося текста не подставляется, такое поле — в `skipped`
 *   и в журнал, его переводят в админке;
 * - запись получает `updatedAt` = сейчас: на сайт тексты уходят обычной
 *   публикацией из админки;
 * - в журнал — `content.translate` по каждой записи;
 * - отметка `id` ставится, когда пройдены все записи: очищенный потом
 *   перевод не вернётся. Запись, изменённую в админке во время запуска,
 *   дозаполнит следующий запуск.
 */
import type { TranslationSeed, TranslationSeedItem } from '@uzn/shared';
import { kindDef } from './content-kinds.js';
import type { Store } from './model.js';

export const TRANSLATION_BACKFILL_ID = '2026-11-en-content';

export interface TranslationOutcome {
  /** Сколько полей заполнено, по виду данных */
  filled: Record<string, number>;
  /** Поля, у которых украинский текст изменился после утверждения */
  skipped: string[];
}

const label = (it: TranslationSeedItem): string => `${it.kind}/${it.key}/${it.path.join('.')}`;

/** Языковой объект по пути; `undefined`, если пути в данных нет. */
function langAt(
  data: unknown,
  path: readonly (string | number)[],
): Record<string, unknown> | undefined {
  let node: unknown = data;
  for (const step of path) {
    if (node === null || typeof node !== 'object') return undefined;
    node = (node as Record<string | number, unknown>)[step];
  }
  return node !== null &&
    typeof node === 'object' &&
    typeof (node as { uk?: unknown }).uk === 'string'
    ? (node as Record<string, unknown>)
    : undefined;
}

/** `{ title }` — украинское название записи по полю `titleField`; у синглтона его нет. */
function titleOf(
  kind: TranslationSeedItem['kind'],
  data: Record<string, unknown>,
): { title?: string } {
  const field = kindDef(kind).titleField;
  const title = field ? (data[field] as { uk?: unknown } | undefined)?.uk : undefined;
  return typeof title === 'string' ? { title } : {};
}

export async function backfillTranslations(
  store: Store,
  seed: TranslationSeed,
  now: Date,
  id = TRANSLATION_BACKFILL_ID,
): Promise<TranslationOutcome | undefined> {
  if ((await store.listBackfills()).includes(id)) return undefined;
  const outcome: TranslationOutcome = { filled: {}, skipped: [] };
  let complete = true;

  const groups = new Map<string, TranslationSeedItem[]>();
  for (const item of seed.items) {
    const k = `${item.kind}\u0000${item.key}`;
    groups.set(k, [...(groups.get(k) ?? []), item]);
  }

  for (const items of groups.values()) {
    const { kind, key } = items[0]!;
    const records = await store.listContent(kind);
    const record = records.find((r) => r.key === key && r.deletedAt === null);
    if (!record) {
      // Данных этого вида ещё нет — попробуем при следующем запуске; запись удалена — переводить нечего.
      if (records.length === 0) complete = false;
      else outcome.skipped.push(...items.map(label));
      continue;
    }
    const data = structuredClone(record.data);
    const fields: string[] = [];
    const skipped: string[] = [];
    for (const item of items) {
      const text = langAt(data, item.path);
      if (!text || text['uk'] !== item.uk) {
        skipped.push(label(item));
        continue;
      }
      if (typeof text['en'] === 'string' && text['en'].trim() !== '') continue;
      text['en'] = item.en;
      fields.push(item.path.join('.'));
    }
    outcome.skipped.push(...skipped);
    if (fields.length === 0 && skipped.length === 0) continue;

    if (fields.length > 0) {
      kindDef(kind).schema.parse(data); // перевод длиннее предела — исключение, как у загрузки
      const ok = await store.replaceContent({ ...record, data, updatedAt: now }, record.updatedAt);
      if (!ok) {
        complete = false;
        continue;
      }
      outcome.filled[kind] = (outcome.filled[kind] ?? 0) + fields.length;
    }
    await store.appendLog({
      at: now,
      userId: null,
      action: 'content.translate',
      entity: kind,
      entityId: record.id,
      result: 'ok',
      details: {
        // Название записи для «Що саме» в журнале (ТЗ 9.7, п. 4), как у правок из админки.
        ...titleOf(kind, record.data),
        fields: fields.join(', '),
        ...(skipped.length > 0 ? { skipped: skipped.map((l) => l.split('/')[2]).join(', ') } : {}),
      },
    });
  }

  if (complete) await store.markBackfillApplied(id);
  return outcome;
}
