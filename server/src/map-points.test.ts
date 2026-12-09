import { describe, expect, it } from 'vitest';
import { mapPointUrl } from '@uzn/shared';
import { MemoryStore } from './gateway/memory-store.js';
import {
  GREEN_ZONES_SEED,
  GREEN_ZONES_SEED_ID,
  MAP_POINTS_GREEN_ZONES,
  MAP_POINTS_GREEN_ZONES_ID,
} from './gateway/initial-data.js';
import { seedKindOnce } from './domain/content-seed.js';
import { applyMapPoints } from './domain/map-points.js';

const seeded = new Date('2026-11-30T10:00:00Z');
const now = new Date('2026-12-09T08:00:00Z');

async function zonesStore() {
  const store = new MemoryStore();
  await seedKindOnce(store, GREEN_ZONES_SEED_ID, 'green-zones', GREEN_ZONES_SEED.items, seeded);
  return store;
}

const zone = async (store: MemoryStore, key: string) =>
  (await store.listContent('green-zones')).find((r) => r.key === key)!;

describe('applyMapPoints (решение 083)', () => {
  it('builds a Google Maps pin with an encoded comma', () => {
    expect(mapPointUrl(50.50780279625418, 30.596785694216216)).toBe(
      'https://www.google.com/maps/search/?api=1&query=50.507803%2C30.596786',
    );
  });

  it('sets 18 points once, leaves the other 8 zones on name search', async () => {
    const store = await zonesStore();
    const out = await applyMapPoints(store, MAP_POINTS_GREEN_ZONES, now, MAP_POINTS_GREEN_ZONES_ID);
    expect(out).toEqual({ fixed: 18, skipped: [] });
    const desna = await zone(store, 'park-desnianskyi');
    expect(desna.data['mapUrl']).toBe(mapPointUrl(50.507803, 30.596786));
    expect(desna.updatedAt).toEqual(now);
    const kioto = await zone(store, 'park-kioto');
    expect(kioto.data['mapUrl']).toMatch(/query=%D0%9F/u);
    const log = await store.listLog({ action: 'content.fix', skip: 0, limit: 50 });
    expect(log.total).toBe(18);
    expect(
      await applyMapPoints(store, MAP_POINTS_GREEN_ZONES, now, MAP_POINTS_GREEN_ZONES_ID),
    ).toBeUndefined();
  });

  it('keeps a link changed in the admin', async () => {
    const store = await zonesStore();
    const target = await zone(store, 'skver-po-vul-liskivska');
    const own = 'https://maps.app.goo.gl/own';
    await store.replaceContent(
      { ...target, data: { ...target.data, mapUrl: own } },
      target.updatedAt,
    );
    const out = await applyMapPoints(store, MAP_POINTS_GREEN_ZONES, now, MAP_POINTS_GREEN_ZONES_ID);
    expect(out).toEqual({ fixed: 17, skipped: ['skver-po-vul-liskivska'] });
    expect((await zone(store, 'skver-po-vul-liskivska')).data['mapUrl']).toBe(own);
  });

  it('waits for the seed when there are no zones yet', async () => {
    const store = new MemoryStore();
    const out = await applyMapPoints(store, MAP_POINTS_GREEN_ZONES, now, MAP_POINTS_GREEN_ZONES_ID);
    expect(out).toEqual({ fixed: 0, skipped: [] });
    expect(await store.listBackfills()).not.toContain(MAP_POINTS_GREEN_ZONES_ID);
  });
});
