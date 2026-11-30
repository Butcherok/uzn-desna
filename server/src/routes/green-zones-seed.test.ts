import { describe, expect, it } from 'vitest';
import { GREEN_ZONES_SEED, GREEN_ZONES_SEED_ID, INITIAL_DATA } from '../gateway/initial-data.js';
import { MemoryStore } from '../gateway/memory-store.js';
import { mediaPathsIn, seedContent, seedKindOnce } from '../domain/content-seed.js';
import { filesOf } from '../domain/uploads.js';

const now = new Date('2026-12-01T10:00:00Z');

describe('green zones seed (decision 060)', () => {
  it('the approved list passes the schema: 26 objects, every photo under media/green-zones', () => {
    expect(GREEN_ZONES_SEED.items).toHaveLength(26);
    const paths = mediaPathsIn({ 'green-zones': GREEN_ZONES_SEED });
    expect(paths.size).toBe(187);
    for (const p of paths) expect(p.startsWith('media/green-zones/')).toBe(true);
  });

  it('inserts once into a database seeded before version 3', async () => {
    const store = new MemoryStore();
    await seedContent(store, INITIAL_DATA, now);
    const first = await seedKindOnce(
      store,
      GREEN_ZONES_SEED_ID,
      'green-zones',
      GREEN_ZONES_SEED.items,
      now,
    );
    expect(first).toBe(26);
    const records = await store.listContent('green-zones');
    expect(records).toHaveLength(26);
    expect(records.every((r) => r.status === 'published' && r.firstPublishedAt === null)).toBe(
      true,
    );
    // Правка, ожидающая публикации: одна кнопка «Опублікувати зміни».
    expect(await store.countContentChangedSince(null)).toBeGreaterThanOrEqual(26);
    const again = await seedKindOnce(
      store,
      GREEN_ZONES_SEED_ID,
      'green-zones',
      GREEN_ZONES_SEED.items,
      now,
    );
    expect(again).toBeNull();
    expect(await store.listContent('green-zones')).toHaveLength(26);
  });

  it('does not touch a section the editor already filled', async () => {
    const store = new MemoryStore();
    const [one] = GREEN_ZONES_SEED.items;
    await store.insertContent({
      kind: 'green-zones',
      key: one!.slug,
      data: one!,
      status: 'draft',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      firstPublishedAt: null,
    });
    expect(
      await seedKindOnce(store, GREEN_ZONES_SEED_ID, 'green-zones', GREEN_ZONES_SEED.items, now),
    ).toBe(0);
    expect(await store.listContent('green-zones')).toHaveLength(1);
  });

  it('lists every gallery photo as a file of the record', () => {
    const zone = GREEN_ZONES_SEED.items.find((z) => (z.gallery ?? []).length === 12)!;
    expect(filesOf('green-zones', zone)).toHaveLength(12);
    expect(filesOf('green-zones', { gallery: [] })).toEqual([]);
  });
});
