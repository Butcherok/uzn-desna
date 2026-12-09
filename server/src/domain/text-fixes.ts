/**
 * Утверждённые правки текстов (решение 064; английских — решение 082), по образцу
 * дозаполнения переводов (решение 059):
 *
 * - текст меняется, только если в БД он совпадает с утверждённым `old`:
 *   правка, сделанная в админке позже, не затирается, такое поле — в `skipped`;
 * - запись получает `updatedAt` = сейчас: на сайт правка уходит обычной
 *   публикацией из админки;
 * - в журнал — `content.fix` по каждой записи;
 * - отметка `id` ставится, когда пройдены все записи.
 */
import type { TextFixSeed } from '@uzn/shared';
import { kindDef } from './content-kinds.js';
import type { Store } from './model.js';

export interface FixOutcome {
  fixed: Record<string, number>;
  skipped: string[];
}

function langAt(
  data: unknown,
  path: readonly (string | number)[],
): Record<string, unknown> | undefined {
  let node: unknown = data;
  for (const step of path) {
    if (node === null || typeof node !== 'object') return undefined;
    node = (node as Record<string | number, unknown>)[step];
  }
  return node !== null && typeof node === 'object' ? (node as Record<string, unknown>) : undefined;
}

export async function applyTextFixes(
  store: Store,
  seed: TextFixSeed,
  now: Date,
  id: string,
): Promise<FixOutcome | undefined> {
  if ((await store.listBackfills()).includes(id)) return undefined;
  const outcome: FixOutcome = { fixed: {}, skipped: [] };
  let complete = true;
  for (const item of seed.items) {
    const lang = item.lang;
    const label = `${item.kind}/${item.key}/${item.path.join('.')}${lang === 'uk' ? '' : `.${lang}`}`;
    const records = await store.listContent(item.kind);
    const record = records.find((r) => r.key === item.key && r.deletedAt === null);
    if (!record) {
      if (records.length === 0) complete = false;
      else outcome.skipped.push(label);
      continue;
    }
    const data = structuredClone(record.data);
    const text = langAt(data, item.path);
    if (!text || text[lang] === item.new) continue; // уже исправлено
    if (text[lang] !== item.old) {
      outcome.skipped.push(label);
      continue;
    }
    text[lang] = item.new;
    kindDef(item.kind).schema.parse(data);
    const ok = await store.replaceContent({ ...record, data, updatedAt: now }, record.updatedAt);
    if (!ok) {
      complete = false;
      continue;
    }
    outcome.fixed[item.kind] = (outcome.fixed[item.kind] ?? 0) + 1;
    const field = kindDef(item.kind).titleField;
    const title = field ? (record.data[field] as { uk?: unknown } | undefined)?.uk : undefined;
    await store.appendLog({
      at: now,
      userId: null,
      action: 'content.fix',
      entity: item.kind,
      entityId: record.id,
      result: 'ok',
      details: { ...(typeof title === 'string' ? { title } : {}), fields: item.path.join('.') },
    });
  }
  if (complete) await store.markBackfillApplied(id);
  return outcome;
}
