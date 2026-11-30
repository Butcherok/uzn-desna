import { describe, expect, it } from 'vitest';
import type { GreenZone } from '@uzn/shared';
import { areaLabel, photoAlt, splitDescription, zonePath, zonesOf } from './green-zones';

const zone = (slug: string, kind: GreenZone['kind'], order: number): GreenZone => ({
  slug,
  kind,
  title: { uk: slug },
  address: { uk: 'вул. Тестова, 1' },
  order,
});

describe('green zones', () => {
  it('filters by kind in admin order', () => {
    const all = [zone('b', 'square', 2), zone('a', 'park', 3), zone('c', 'park', 1)];
    expect(zonesOf(all, 'all').map((z) => z.slug)).toEqual(['c', 'b', 'a']);
    expect(zonesOf(all, 'park').map((z) => z.slug)).toEqual(['c', 'a']);
    expect(zonesOf(all, 'square').map((z) => z.slug)).toEqual(['b']);
  });

  it('builds the object path', () => {
    expect(zonePath({ slug: 'park-kioto' })).toBe('/green-zones/park-kioto/');
  });

  it('formats the area as in the source', () => {
    expect(areaLabel({ areaHa: 9.87 })).toBe('9,87 га');
    expect(areaLabel({ areaHa: 0.70542 })).toBe('0,70542 га');
    expect(areaLabel({})).toBeUndefined();
  });

  it('falls back to a numbered alt text', () => {
    expect(photoAlt('Парк Кіото', undefined, 2, 12)).toBe('Парк Кіото — фото 3 з 12');
    expect(photoAlt('Парк Кіото', '  ', 0, 1)).toBe('Парк Кіото');
    expect(photoAlt('Парк Кіото', 'Пагода', 0, 12)).toBe('Пагода');
  });

  it('keeps whole paragraphs up to the limit', () => {
    const a = 'а'.repeat(600);
    const b = 'б'.repeat(500);
    const c = 'в'.repeat(300);
    expect(splitDescription([a, b, c].join('\n'), 1200)).toEqual({
      lead: `${a}\n${b}`,
      rest: c,
    });
  });

  it('shows at least one paragraph even when it is longer than the limit', () => {
    const long = 'х'.repeat(1500);
    expect(splitDescription(`${long}\nкінець`, 1200)).toEqual({ lead: long, rest: 'кінець' });
  });

  it('has no rest for a short text', () => {
    expect(splitDescription('один\n\nдва', 1200)).toEqual({ lead: 'один\nдва', rest: '' });
  });
});
