import { describe, expect, it } from 'vitest';
import { greenZoneSchema } from './green-zone.js';

const base = {
  slug: 'park-kioto',
  kind: 'park',
  title: { uk: 'Парк Кіото' },
  address: { uk: 'вул. Кіото' },
  order: 1,
};

describe('greenZoneSchema', () => {
  it('accepts a minimal record', () => {
    expect(greenZoneSchema.safeParse(base).success).toBe(true);
  });

  it('keeps the gallery within 12 photos under media/green-zones', () => {
    const photo = (i: number) => ({ photoPath: `media/green-zones/park-kioto-${i}-0a1b2c3d.webp` });
    const twelve = Array.from({ length: 12 }, (_, i) => photo(i));
    expect(greenZoneSchema.safeParse({ ...base, gallery: twelve }).success).toBe(true);
    expect(greenZoneSchema.safeParse({ ...base, gallery: [...twelve, photo(12)] }).success).toBe(
      false,
    );
    expect(
      greenZoneSchema.safeParse({
        ...base,
        gallery: [{ photoPath: 'media/leaders/x.webp' }],
      }).success,
    ).toBe(false);
  });

  it('rejects the same photo twice', () => {
    const p = { photoPath: 'media/green-zones/a-0a1b2c3d.webp' };
    expect(greenZoneSchema.safeParse({ ...base, gallery: [p, p] }).success).toBe(false);
  });

  it('allows a description up to 4000 characters', () => {
    expect(
      greenZoneSchema.safeParse({ ...base, description: { uk: 'а'.repeat(4000) } }).success,
    ).toBe(true);
    expect(
      greenZoneSchema.safeParse({ ...base, description: { uk: 'а'.repeat(4001) } }).success,
    ).toBe(false);
  });

  it('accepts only park or square', () => {
    expect(greenZoneSchema.safeParse({ ...base, kind: 'forest' }).success).toBe(false);
  });
});
