/**
 * Даты хранятся строкой ISO 8601 (ТЗ 6.1, п. 3), выводятся как `ДД.ММ.РРРР`
 * (ТЗ 5.1, п. 6). Приведение к формату — при сборке, не при хранении.
 */
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/u;

const MONTHS_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * `lang: 'en'` — `4 Dec 2026` (решение 076, QA 11): запись `ДД/ММ/РРРР`
 * (решение 056) американский читатель понимал как месяц/день.
 */
export function formatDate(isoDate: string, lang: 'uk' | 'en' = 'uk'): string {
  const match = ISO_DATE.exec(isoDate.slice(0, 10));
  if (match === null) {
    throw new Error(`Дата не в формате ISO 8601: ${isoDate}`);
  }
  const [, year, month, day] = match;
  return lang === 'en'
    ? `${Number(day)} ${MONTHS_EN[Number(month) - 1]} ${year}`
    : `${day}.${month}.${year}`;
}
