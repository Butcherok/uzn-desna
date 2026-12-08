/**
 * Правила страницы «Наші закупівлі», версия 2 (ТЗ 4.9). Слой domain:
 * чистые функции над переданными данными.
 */
import { formatDate } from '@uzn/shared';
import type { Tender, TendersFile } from '@uzn/shared';

/** Выводится 10 из 20 хранимых, остальное — по ссылке на Prozorro (ТЗ 6.3). */
export const TENDERS_SHOWN = 10;

/**
 * Статус словами — названия из документации API Prozorro, раздел «Tender»,
 * поле `status`, украинская версия:
 * https://prozorro-api-docs.readthedocs.io/uk/master/standard/tender.html
 * Взята основная часть названия, без пояснения в скобках. Сверено 19.11.2026.
 */
export const STATUS_LABELS: Readonly<Record<string, string>> = {
  'active.enquiries': 'Період уточнень',
  'active.tendering': 'Очікування пропозицій',
  'active.pre-qualification': 'Перед-кваліфікаційний період',
  'active.pre-qualification.stand-still': 'Блокування перед аукціоном',
  'active.auction': 'Період аукціону',
  'active.qualification': 'Кваліфікація переможця',
  'active.awarded': 'Пропозиції розглянуто',
  active: 'Активний тендер',
  unsuccessful: 'Закупівля не відбулась',
  complete: 'Завершена закупівля',
  cancelled: 'Відмінена закупівля',
};

/**
 * Статус, которого нет в перечне (документация не даёт ему украинского
 * названия или Prozorro добавит новый), не выдумывается: карточка отсылает
 * к странице закупки.
 */
export const STATUS_UNKNOWN = 'Статус — на сторінці закупівлі';

/**
 * Статусы для английской страницы (решение 063): перевод украинских названий
 * выше, утверждён Заказчиком построчно 30.11.2026.
 */
export const STATUS_LABELS_EN: Readonly<Record<string, string>> = {
  'active.enquiries': 'Clarification period',
  'active.tendering': 'Accepting bids',
  'active.pre-qualification': 'Pre-qualification',
  'active.pre-qualification.stand-still': 'Standstill before auction',
  'active.auction': 'Auction',
  'active.qualification': 'Qualification of the winner',
  'active.awarded': 'Bids evaluated',
  active: 'Active tender',
  unsuccessful: 'Unsuccessful',
  complete: 'Completed',
  cancelled: 'Cancelled',
};

export const STATUS_UNKNOWN_EN = 'Status — see the tender page';

export type TenderLang = 'uk' | 'en';

export function statusLabel(status: string, lang: TenderLang = 'uk'): string {
  return lang === 'uk'
    ? (STATUS_LABELS[status] ?? STATUS_UNKNOWN)
    : (STATUS_LABELS_EN[status] ?? STATUS_UNKNOWN_EN);
}

/** Дата на языке страницы: `ДД.ММ.РРРР` / `4 Dec 2026` (`formatDate`, ТЗ 5.1). */
const dateFor = (iso: string, lang: TenderLang): string => formatDate(iso, lang);

const NBSP = ' ';

/** Сумма с пробелом между тысячами и «грн» после числа (ТЗ 5.1, п. 6). */
export function formatAmount(
  amount: number | null,
  currency: string | null,
  lang: TenderLang = 'uk',
): string | null {
  if (amount === null) return null;
  const [whole = '0', fraction = '00'] = amount.toFixed(2).split('.');
  if (lang === 'en') {
    // Английская запись: запятая между тысячами, точка перед копейками, «UAH».
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/gu, ',');
    return `${grouped}.${fraction}${NBSP}${currency ?? 'UAH'}`;
  }
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/gu, NBSP);
  const unit = currency === null || currency === 'UAH' ? 'грн' : currency;
  return `${grouped},${fraction}${NBSP}${unit}`;
}

/** Срок подачи: дата и время по часовому поясу, в котором его отдал Prozorro. */
export function formatDeadline(iso: string | null, lang: TenderLang = 'uk'): string | null {
  if (iso === null) return null;
  return `${dateFor(iso, lang)}, ${iso.slice(11, 16)}`;
}

export interface TenderCard {
  tenderID: string;
  title: string;
  status: string;
  amount: string | null;
  published: string;
  deadline: string | null;
  url: string;
}

export function tenderCards(items: readonly Tender[], lang: TenderLang = 'uk'): TenderCard[] {
  return items.slice(0, TENDERS_SHOWN).map((tender) => ({
    tenderID: tender.tenderID,
    title: tender.title,
    status: statusLabel(tender.status, lang),
    amount: formatAmount(tender.amount, tender.currency, lang),
    published: dateFor(tender.datePublished, lang),
    deadline: formatDeadline(tender.tenderEndDate, lang),
    url: tender.url,
  }));
}

/** Что выводит блок по правилу трёх состояний (ТЗ 3.3, 6.5). */
export type TendersView =
  | { kind: 'cards'; cards: TenderCard[]; stale: string | null }
  | { kind: 'empty' }
  | { kind: 'unavailable' };

export function tendersView(file: TendersFile, lang: TenderLang = 'uk'): TendersView {
  if (file.state === 'empty') return { kind: 'empty' };
  if (file.items.length === 0) return { kind: 'unavailable' };
  const stale =
    file.state === 'unknown' && file.fetchedAt !== null ? dateFor(file.fetchedAt, lang) : null;
  return { kind: 'cards', cards: tenderCards(file.items, lang), stale };
}
