/**
 * Размер числа в плитках «У цифрах» (решение 076, Д 25; решение 081, п. 4).
 *
 * Считается при сборке по числу знаков без пробелов (обычных и неразрывных):
 * 4–5 знаков — `num__v--m`, 6 и больше — `num__v--l`, иначе без класса.
 * Кегль общий для ряда — по самому длинному числу ряда, чтобы числа и подписи
 * в ряду стояли на одной высоте. Ряд блока `.nums--2` — две плитки.
 */
export type NumSize = '' | 'num__v--m' | 'num__v--l';

export function numLength(value: string): number {
  return value.replace(/\s/gu, '').length;
}

export function numSize(length: number): NumSize {
  if (length >= 6) return 'num__v--l';
  if (length >= 4) return 'num__v--m';
  return '';
}

export function numSizesByRow(values: readonly string[], perRow = 2): NumSize[] {
  return values.map((_, i) => {
    const start = i - (i % perRow);
    const row = values.slice(start, start + perRow);
    return numSize(Math.max(...row.map(numLength)));
  });
}
