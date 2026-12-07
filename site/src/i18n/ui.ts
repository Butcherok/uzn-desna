/**
 * Словарь подписей оболочки (ТЗ 4.13, 12.4: «непереведённых подписей
 * интерфейса нет»; решение 056). Ключ без перевода не проходит проверку
 * типов: у обоих языков один и тот же тип `UiStrings`.
 *
 * Украинские строки — прежние строки оболочки, слово в слово. Английские
 * утверждены Заказчиком построчно 30.11.2026 (ТЗ 4.13, В4; решение 059).
 * Английское название утверждено 27.11.2026 (решение 056, п. 10): меняется
 * здесь, одной строкой на язык.
 */
import type { EnSection, Lang } from './lang';

export interface UiStrings {
  /** Название в шапке: крупная строка и подпись под ней */
  brandMain: string;
  brandSub: string;
  /** Короткое название: `title`, подвал, метаданные */
  nameShort: string;
  /** Окончание подписи ссылки-логотипа: «…, головна» */
  brandHome: string;
  skip: string;
  /** Плавающая кнопка «Нагору» на всех страницах (решение 061) */
  toTop: string;
  navLabel: string;
  menuButton: string;
  /** Кнопка-раскрывашка подпунктов в шапке от 1024 px: «<это>: <пункт>» (решение 077) */
  subMenuButton: string;
  crumbsLabel: string;
  /** Подпись блока переключателя языка */
  langNav: string;
  /** Подпись ссылки на этот язык — на самом этом языке */
  langLink: string;
  /** Буквы переключателя */
  langCode: string;
  /** Переключатель темы (решение 058): видимая подпись строки в меню телефона */
  themeLabel: string;
  /** Имя группы кнопок темы — на десктопе видимой подписи нет */
  themeGroup: string;
  /** Имена кнопок: значки видимого текста не имеют */
  themeLight: string;
  themeDark: string;
  address: string;
  edrpou: string;
  /**
   * Описание картинки `og:image` на английских страницах. Украинское —
   * `OG_IMAGE_ALT` в `config/site.ts` (решение 054).
   */
  ogImageAlt: string;
  /** Пункты меню и карточки по пути страницы */
  sections: Record<EnSection, string>;
  footer: {
    networkTitle: string;
    /** Подписи ссылок «Підприємства мережі», в порядке `NETWORK_LINKS` */
    networkLinks: readonly [string, string];
    facebookTitle: string;
    facebookLink: string;
    rights: string;
    updated: string;
    accessibility: string;
    developer: string;
    /** Неприметная ссылка на страницу-будильник `/admin/` (ТЗ 3.1, подвал, п. 5) */
    editorLogin: string;
  };
}

export const UI: Record<Lang, UiStrings> = {
  uk: {
    brandMain: 'КП УЗН',
    brandSub: 'Деснянського району',
    nameShort: 'КП УЗН Деснянського району',
    brandHome: 'головна',
    skip: 'Перейти до вмісту',
    toTop: 'Нагору',
    navLabel: 'Розділи сайту',
    menuButton: 'Меню розділів',
    subMenuButton: 'Розділи',
    crumbsLabel: 'Ви тут',
    langNav: 'Мова сайту',
    langLink: 'українська версія',
    langCode: 'UA',
    themeLabel: 'Тема',
    themeGroup: 'Тема оформлення',
    themeLight: 'Світла тема',
    themeDark: 'Темна тема',
    address: '02232, м. Київ, вул. Героїв Енергетиків, 26',
    edrpou: 'ЄДРПОУ',
    ogImageAlt:
      'Парк Деснянського району: алеї з лавками й ліхтарями між деревами ведуть до будівлі районної адміністрації та кінотеатру, позаду житлові багатоповерхівки',
    sections: {
      '/': 'Головна',
      '/about/': 'Про підприємство',
      '/about/public-info/': 'Публічна інформація',
      '/tenders/': 'Наші закупівлі',
      '/jobs/': 'Вакансії',
      '/services/': 'Послуги',
      '/contacts/': 'Контакти',
      '/news/': 'Новини',
      '/green-zones/': 'Зелені зони',
      '/accessibility/': 'Заява про доступність',
    },
    footer: {
      networkTitle: 'Підприємства мережі',
      networkLinks: ['Київзеленбуд', 'Чинна сторінка підприємства'],
      facebookTitle: 'Facebook',
      facebookLink: 'Сторінка підприємства',
      rights: 'Усі права захищено.',
      updated: 'Оновлено',
      accessibility: 'Заява про доступність',
      developer: 'Розробка — S#RP',
      editorLogin: 'Вхід для редакторів',
    },
  },
  en: {
    brandMain: 'Desnianskyi',
    brandSub: 'Green Spaces',
    nameShort: 'Desnianskyi Green Spaces',
    brandHome: 'home',
    skip: 'Skip to content',
    toTop: 'Back to top',
    navLabel: 'Site sections',
    menuButton: 'Sections menu',
    subMenuButton: 'Sections',
    crumbsLabel: 'You are here',
    langNav: 'Site language',
    langLink: 'English version',
    langCode: 'EN',
    themeLabel: 'Theme',
    themeGroup: 'Colour theme',
    themeLight: 'Light theme',
    themeDark: 'Dark theme',
    address: '26 Heroiv Enerhetykiv St, Kyiv 02232, Ukraine',
    edrpou: 'EDRPOU code',
    ogImageAlt:
      'A park in Desnianskyi District: tree-lined paths with benches and street lamps lead to the district administration building and a cinema, with blocks of flats behind',
    sections: {
      '/': 'Home',
      '/about/': 'About us',
      '/about/public-info/': 'Public information',
      '/tenders/': 'Procurement',
      '/jobs/': 'Jobs',
      '/services/': 'Services',
      '/contacts/': 'Contact us',
      '/news/': 'News',
      '/green-zones/': 'Green spaces',
      '/accessibility/': 'Accessibility statement',
    },
    footer: {
      networkTitle: 'Our network',
      networkLinks: [
        'Kyivzelenbud (in Ukrainian)',
        'Our page on the Kyivzelenbud website (in Ukrainian)',
      ],
      facebookTitle: 'Facebook',
      facebookLink: 'Our Facebook page (in Ukrainian)',
      rights: 'All rights reserved.',
      updated: 'Updated',
      accessibility: 'Accessibility statement',
      developer: 'Website by S#RP',
      editorLogin: 'Editor sign-in',
    },
  },
};
