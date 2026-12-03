/**
 * Единый объект настроек сайта (ТЗ 10.2, слой config).
 * Сведения о предприятии — только подтверждённые (ТЗ 4.6, паспорт, раздел 1).
 *
 * Телефоны и часы ответа здесь не хранятся: они живут в `data/contacts.json`
 * (сущность `Contact`, ТЗ 6.2), иначе один и тот же номер правился бы в двух
 * местах (ТЗ 10.2, слой `config`: «значения, разбросанные по файлам»).
 */
export const BASE_URL: string = import.meta.env.BASE_URL;

export function withBase(path: string): string {
  const base = BASE_URL.endsWith('/') ? BASE_URL.slice(0, -1) : BASE_URL;
  const tail = path.startsWith('/') ? path : `/${path}`;
  return `${base}${tail}`;
}

export const ENTERPRISE = {
  /**
   * Короткое название — в шапке, подвале и метаданных всех страниц.
   * Полного названия здесь нет: оно живёт в `data/enterprise.json`
   * (сущность `Enterprise`, ТЗ 13.1) и выводится на «Про підприємство».
   */
  nameShort: 'КП УЗН Деснянського району',
  edrpou: '04589645',
  address: '02232, м. Київ, вул. Героїв Енергетиків, 26',
  /** Та же адреса по частям — для разметки Schema.org (решение 039) */
  postalAddress: {
    postalCode: '02232',
    locality: 'Київ',
    streetAddress: 'вул. Героїв Енергетиків, 26',
  },
  facebook: 'https://www.facebook.com/kpuzndesn',
  /**
   * Точка на карте по документированному формату Google Maps URLs: поиск по
   * адресу, без названия предприятия (по названию Google показывает точку
   * устаревшего адреса). Ориентиры на странице не выводятся — решение
   * Заказчика 16.11.2026. Встроенной карты нет (ТЗ 4.6).
   */
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=%D0%B2%D1%83%D0%BB.%20%D0%93%D0%B5%D1%80%D0%BE%D1%97%D0%B2%20%D0%95%D0%BD%D0%B5%D1%80%D0%B3%D0%B5%D1%82%D0%B8%D0%BA%D1%96%D0%B2%2C%2026%2C%20%D0%9A%D0%B8%D1%97%D0%B2%2C%2002232',
} as const;

/**
 * Индексация поисковиками (ТЗ 3.3, 11.4). Включена решением руководства
 * 03.12.2026 (решение 068): `<meta name="robots">` выводится только у страниц с
 * `indexable={false}` (404, «Новини», `/admin`) — `noindex, follow`. По этой же
 * разметке после сборки пишутся `robots.txt` и `sitemap.xml`. `false` снова
 * закрывает сайт целиком: `noindex, nofollow` везде, запрет обхода, без `sitemap.xml`.
 */
export const INDEXING_ENABLED = true;

/**
 * Адрес сервиса на Render (ТЗ 10.5: не секрет; решения 036, 040). Страница
 * `/admin` будит его и переводит браузер на админку по этому адресу.
 */
export const API_ORIGIN: string = new URL(
  import.meta.env.PUBLIC_API_BASE || 'https://uzn-desna-api.onrender.com',
).origin;

/**
 * Дата последней проверки доступности для «Заяви про доступність»
 * (решение 054). Меняется вместе с повторной проверкой, а не сборкой.
 */
export const A11Y_REVIEWED_AT = '2026-11-26';

/** Название сайта для `og:site_name` и разметки Schema.org (решение 039). */
export const SITE_NAME = 'КП УЗН Деснянського району';

/**
 * Описание картинки `og:image` (решение 054): это кадр дневного баннера
 * главной, поэтому текст тот же, что у `alt` баннера.
 */
export const OG_IMAGE_ALT =
  'Парк Деснянського району: алеї з лавками й ліхтарями між деревами ведуть до будівлі районної адміністрації та кінотеатру, позаду житлові багатоповерхівки';

export const NETWORK_LINKS = [
  { label: 'Київзеленбуд', href: 'https://kyivzelenbud.com/' },
  { label: 'Чинна сторінка підприємства', href: 'https://desna.kyivzelenbud.com/' },
] as const;

export type NavItem = {
  readonly label: string;
  readonly path: string;
  readonly children?: readonly NavItem[];
};

/**
 * Верхнее меню (ТЗ 3.1): версия 1, пункты версии 2 — «Вакансії», «Новини» и
 * версии 3 — «Зелені зони» (решение 060; при пустом перечне шапка пункт не
 * выводит, ТЗ 4.11).
 */
export const NAV: readonly NavItem[] = [
  {
    label: 'Про підприємство',
    path: '/about/',
    children: [
      { label: 'Публічна інформація', path: '/about/public-info/' },
      { label: 'Наші закупівлі', path: '/tenders/' },
      { label: 'Вакансії', path: '/jobs/' },
    ],
  },
  { label: 'Послуги', path: '/services/' },
  { label: 'Зелені зони', path: '/green-zones/' },
  { label: 'Контакти', path: '/contacts/' },
  { label: 'Новини', path: '/news/' },
];
