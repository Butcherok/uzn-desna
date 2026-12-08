import { describe, expect, it } from 'vitest';
import { numLength, numSize, numSizesByRow } from './nums';

describe('numLength', () => {
  it('ignores regular, no-break and narrow no-break spaces', () => {
    expect(numLength('1 116,6')).toBe(6);
    expect(numLength('1 116,6')).toBe(6);
    expect(numLength('1 250')).toBe(4);
    expect(numLength('1,116.6')).toBe(7);
  });
});

describe('numSize', () => {
  it('maps length to a size class', () => {
    expect(numSize(3)).toBe('');
    expect(numSize(4)).toBe('num__v--m');
    expect(numSize(5)).toBe('num__v--m');
    expect(numSize(6)).toBe('num__v--l');
    expect(numSize(9)).toBe('num__v--l');
  });
});

describe('numSizesByRow', () => {
  it('uses the longest number of each row of two', () => {
    expect(numSizesByRow(['223', '1 116,6', '45', '12', '1 250'])).toEqual([
      'num__v--l',
      'num__v--l',
      '',
      '',
      'num__v--m',
    ]);
  });
  it('returns an empty list for no values', () => {
    expect(numSizesByRow([])).toEqual([]);
  });
});
