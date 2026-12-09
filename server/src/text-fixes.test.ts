import { describe, expect, it } from 'vitest';
import { MemoryStore } from './gateway/memory-store.js';
import {
  EN_GREEN_ZONES_BACKFILL_ID,
  EN_GREEN_ZONES_CONTENT,
  FIXES_2_GREEN_ZONES,
  FIXES_2_GREEN_ZONES_ID,
  GREEN_ZONES_SEED,
  GREEN_ZONES_SEED_ID,
  UK_FIXES_GREEN_ZONES,
  UK_FIXES_GREEN_ZONES_ID,
} from './gateway/initial-data.js';
import { seedKindOnce } from './domain/content-seed.js';
import { applyTextFixes } from './domain/text-fixes.js';
import { backfillTranslations } from './domain/translation-backfill.js';

const seeded = new Date('2026-11-30T10:00:00Z');
const now = new Date('2026-12-01T08:00:00Z');

async function zonesStore() {
  const store = new MemoryStore();
  await seedKindOnce(store, GREEN_ZONES_SEED_ID, 'green-zones', GREEN_ZONES_SEED.items, seeded);
  return store;
}

const zone = async (store: MemoryStore, key: string) =>
  (await store.listContent('green-zones')).find((r) => r.key === key)!;

describe('applyTextFixes (решение 064)', () => {
  it('fixes 17 descriptions once, logs each, then 78 English texts fit the fixed Ukrainian', async () => {
    const store = await zonesStore();
    const out = await applyTextFixes(store, UK_FIXES_GREEN_ZONES, now, UK_FIXES_GREEN_ZONES_ID);
    expect(out).toEqual({ fixed: { 'green-zones': 17 }, skipped: [] });
    const bykova = await zone(store, 'skver-vysotskoho-bykova');
    expect((bykova.data.description as { uk: string }).uk).not.toMatch(/Маяковського/u);
    expect(bykova.updatedAt).toEqual(now);
    const log = await store.listLog({ skip: 0, limit: 100 });
    expect(log.items.filter((e) => e.action === 'content.fix')).toHaveLength(17);
    expect(await applyTextFixes(store, UK_FIXES_GREEN_ZONES, now, UK_FIXES_GREEN_ZONES_ID)).toBe(
      undefined,
    );

    const en = await backfillTranslations(
      store,
      EN_GREEN_ZONES_CONTENT,
      now,
      EN_GREEN_ZONES_BACKFILL_ID,
    );
    expect(en).toEqual({ filled: { 'green-zones': 78 }, skipped: [] });
    expect((await zone(store, 'park-kioto')).data.title).toEqual({
      uk: 'Парк Кіото',
      en: 'Kyoto Park',
    });
  });

  it('a text edited in the admin after approval is left alone', async () => {
    const store = await zonesStore();
    const rec = await zone(store, 'park-dshk');
    const item = UK_FIXES_GREEN_ZONES.items[0]!;
    const target = await zone(store, item.key);
    const data = structuredClone(target.data);
    (data.description as { uk: string }).uk = 'Змінено в адмінці';
    await store.replaceContent({ ...target, data }, target.updatedAt);
    const out = await applyTextFixes(store, UK_FIXES_GREEN_ZONES, now, UK_FIXES_GREEN_ZONES_ID);
    expect(out?.skipped).toEqual([`green-zones/${item.key}/description`]);
    expect(rec.key).toBe('park-dshk');
  });
});

describe('applyTextFixes, вторая серия (решение 082)', () => {
  it('after seed, first fixes and English backfill: 31 fixes, Ukrainian and English', async () => {
    const store = await zonesStore();
    await applyTextFixes(store, UK_FIXES_GREEN_ZONES, now, UK_FIXES_GREEN_ZONES_ID);
    await backfillTranslations(store, EN_GREEN_ZONES_CONTENT, now, EN_GREEN_ZONES_BACKFILL_ID);
    const out = await applyTextFixes(store, FIXES_2_GREEN_ZONES, now, FIXES_2_GREEN_ZONES_ID);
    expect(out).toEqual({ fixed: { 'green-zones': 31 }, skipped: [] });
    const vatutin = (await zone(store, 'park-imeni-romana-shukhevycha')).data.description as {
      uk: string;
      en: string;
    };
    expect(vatutin.uk).toMatch(/^\*\*Колишня назва:\*\* /u);
    expect(vatutin.en).toMatch(/^\*\*Former name:\*\* /u);
    const kyoto = (await zone(store, 'park-kioto')).data.address as { uk: string };
    expect(kyoto.uk).toMatch(/^Простягається/u);
    for (const rec of await store.listContent('green-zones')) {
      expect((rec.data.address as { uk: string }).uk).toMatch(/^\p{Lu}/u);
    }
  });
});
