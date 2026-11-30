import { describe, expect, it } from 'vitest';
import type { TranslationSeed } from '@uzn/shared';
import { MemoryStore } from './gateway/memory-store.js';
import {
  EN_CONTENT,
  EN_PAGES_BACKFILL_ID,
  EN_PAGES_CONTENT,
  INITIAL_DATA,
} from './gateway/initial-data.js';
import { seedContent } from './domain/content-seed.js';
import { TRANSLATION_BACKFILL_ID, backfillTranslations } from './domain/translation-backfill.js';

const seeded = new Date('2026-11-25T10:00:00Z');
const now = new Date('2026-11-30T08:00:00Z');

async function seededStore() {
  const store = new MemoryStore();
  await seedContent(store, INITIAL_DATA, seeded);
  return store;
}

async function record(
  store: MemoryStore,
  kind: 'services' | 'leaders' | 'enterprise' | 'contacts',
  key: string,
) {
  return (await store.listContent(kind)).find((r) => r.key === key)!;
}

describe('backfillTranslations', () => {
  it('fills the 33 approved page texts (решение 063) under its own mark, static blocks by blockKey', async () => {
    const store = await seededStore();
    await backfillTranslations(store, EN_CONTENT, now);
    const out = await backfillTranslations(store, EN_PAGES_CONTENT, now, EN_PAGES_BACKFILL_ID);
    expect(out).toEqual({
      filled: { 'public-docs': 24, vacancies: 7, 'static-blocks': 2 },
      skipped: [],
    });
    const note = (await store.listContent('static-blocks')).find(
      (r) => r.key === 'news.feed.note',
    )!;
    expect((note.data.text as { en?: string }).en).toMatch(/^News from the enterprise/);
    expect(await store.listBackfills()).toEqual(
      expect.arrayContaining([TRANSLATION_BACKFILL_ID, EN_PAGES_BACKFILL_ID]),
    );
    expect(
      await backfillTranslations(store, EN_PAGES_CONTENT, now, EN_PAGES_BACKFILL_ID),
    ).toBeUndefined();
  });

  it('fills all 115 approved English fields once, logs each record, leaves unpublished changes', async () => {
    const store = await seededStore();
    const out = await backfillTranslations(store, EN_CONTENT, now);
    expect(out).toEqual({
      filled: { enterprise: 19, contacts: 1, services: 75, leaders: 20 },
      skipped: [],
    });

    const karp = await record(store, 'leaders', 'karp-ye-a');
    expect(karp.data.fullName).toEqual({
      uk: 'Карп Євген Анатолійович',
      en: 'Yevhen Anatoliiovych Karp',
    });
    expect(karp.updatedAt).toEqual(now);
    const ent = await record(store, 'enterprise', 'singleton');
    expect((ent.data.kved as { title: { en: string } }[])[1]!.title.en).toBe(
      'Landscape service activities',
    );
    // Опубликованный перевод (часы, назначение) не трогается.
    const office = await record(store, 'contacts', 'pryimalnia');
    expect(office.updatedAt).toEqual(seeded);

    const log = await store.listLog({ skip: 0, limit: 100 });
    const translate = log.items.filter((e) => e.action === 'content.translate');
    expect(translate).toHaveLength(1 + 1 + 25 + 5);
    expect(translate.every((e) => e.userId === null && e.result === 'ok')).toBe(true);
    // У записи есть название для «Що саме»; у «Підприємства» (синглтон) — нет.
    expect(translate.filter((e) => typeof e.details['title'] === 'string')).toHaveLength(31);
    expect(await store.listBackfills()).toContain(TRANSLATION_BACKFILL_ID);

    // Повторный запуск — ничего.
    expect(await backfillTranslations(store, EN_CONTENT, now)).toBeUndefined();
    expect((await store.listLog({ skip: 0, limit: 100 })).total).toBe(log.total);
  });

  it('keeps English entered in the admin and skips text changed after approval', async () => {
    const store = await seededStore();
    const hazony = await record(store, 'services', 'hazony');
    const title = hazony.data.title as { uk: string };
    await store.replaceContent(
      {
        ...hazony,
        data: {
          ...hazony.data,
          title: { ...title, en: 'Lawns by the editor' },
          summary: { uk: 'Новий опис газонів.' },
        },
      },
      hazony.updatedAt,
    );

    const out = await backfillTranslations(store, EN_CONTENT, now);
    expect(out?.skipped).toEqual(['services/hazony/summary']);
    const got = await record(store, 'services', 'hazony');
    expect(got.data.title).toEqual({ ...title, en: 'Lawns by the editor' });
    expect(got.data.summary).toEqual({ uk: 'Новий опис газонів.' });
    expect(got.data.group).toEqual({
      uk: 'Озеленення та квітники',
      en: 'Planting and flower beds',
    });
    const entry = (await store.listLog({ skip: 0, limit: 100 })).items.find(
      (e) => e.action === 'content.translate' && e.entityId === got.id,
    );
    expect(entry?.details).toEqual({
      title: 'Влаштування та відновлення газонів',
      fields: 'group',
      skipped: 'summary',
    });
  });

  it('waits for the next start on an empty database or a concurrent edit', async () => {
    const empty = new MemoryStore();
    expect(await backfillTranslations(empty, EN_CONTENT, now)).toEqual({ filled: {}, skipped: [] });
    expect(await empty.listBackfills()).toEqual([]);

    const store = await seededStore();
    const original = store.replaceContent.bind(store);
    let first = true;
    store.replaceContent = async (rec, at) => {
      if (first) {
        first = false;
        return false; // запись поменяли в админке между чтением и записью
      }
      return original(rec, at);
    };
    await backfillTranslations(store, EN_CONTENT, now);
    expect(await store.listBackfills()).not.toContain(TRANSLATION_BACKFILL_ID);
    store.replaceContent = original;
    const again = await backfillTranslations(store, EN_CONTENT, now);
    expect(Object.values(again?.filled ?? {}).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
    expect(await store.listBackfills()).toContain(TRANSLATION_BACKFILL_ID);
  });

  it('rejects a translation over the field limit instead of storing it', async () => {
    const store = await seededStore();
    const seed: TranslationSeed = {
      ...EN_CONTENT,
      items: [
        {
          kind: 'services',
          key: 'hazony',
          path: ['title'],
          uk: 'Влаштування та відновлення газонів',
          en: 'x'.repeat(5000),
        },
      ],
    };
    await expect(backfillTranslations(store, seed, now)).rejects.toThrow();
  });
});
