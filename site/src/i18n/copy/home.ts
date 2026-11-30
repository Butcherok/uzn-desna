import type { PageCopy } from './types';

/** «Головна» (ТЗ 4.1) */
export interface HomeCopy {
  /** Полный `<title>` главной (решение 039) */
  title: string;
  description: string;
  slogan: string;
  bannerAlt: string;
  sectionsLabel: string;
  /**
   * Карточки разделов (ТЗ 4.1; решение 052). На английской главной карточки
   * «Новини» нет: новости не переводятся (ТЗ 4.13). Карточка страницы без
   * английской версии на английской главной не выводится (решение 056).
   */
  cards: readonly { path: string; title: string; text: string }[];
  /** Блок «Новини» — только на украинской главной (ТЗ 4.13) */
  newsTitle?: string;
  newsAllBefore?: string;
  newsLink?: string;
  contactsTitle: string;
  contactsAllBefore: string;
}

export const HOME_COPY: PageCopy<HomeCopy> = {
  uk: {
    title: 'КП УЗН Деснянського району — озеленення й догляд',
    description:
      'КП УЗН Деснянського району: озеленення й догляд за зеленими насадженнями району. Послуги, контакти, новини.',
    slogan: 'Озеленення й догляд — наша щоденна робота',
    bannerAlt:
      'Парк Деснянського району: алеї з лавками й ліхтарями між деревами ведуть до будівлі районної адміністрації та кінотеатру, позаду житлові багатоповерхівки, біля кінотеатру люди',
    sectionsLabel: 'Розділи сайту',
    cards: [
      {
        path: '/services/',
        title: 'Послуги',
        text: 'Озеленення, догляд за насадженнями, ландшафтні роботи, вирощування розсади.',
      },
      {
        path: '/contacts/',
        title: 'Контакти',
        text: 'Адреса, графік роботи й телефони підрозділів підприємства.',
      },
      {
        path: '/about/',
        title: 'Про підприємство',
        text: 'Чим займається підприємство, керівництво, реквізити та публічна інформація.',
      },
      {
        path: '/news/',
        title: 'Новини',
        text: 'Новини підприємства й галузі: парки, сквери, озеленення в Києві та світі.',
      },
    ],
    newsTitle: 'Новини',
    newsAllBefore: 'Усі новини — на сторінці',
    newsLink: 'Новини',
    contactsTitle: 'Контакти',
    contactsAllBefore: 'Усі телефони підрозділів — на сторінці',
  },
  en: {
    title: 'Desnianskyi Green Spaces — planting and care',
    description:
      'Desnianskyi Green Spaces: planting and care of green spaces in Desnianskyi District, Kyiv. Services and contacts.',
    slogan: 'Planting and care — our everyday work',
    bannerAlt:
      'A park in Desnianskyi District: tree-lined paths with benches and street lamps lead to the district administration building and a cinema, with blocks of flats behind and people near the cinema',
    sectionsLabel: 'Site sections',
    cards: [
      {
        path: '/services/',
        title: 'Services',
        text: 'Planting, care of green spaces, landscaping, growing seedlings.',
      },
      {
        path: '/contacts/',
        title: 'Contact us',
        text: 'Address, opening hours and phone numbers of our departments.',
      },
      {
        path: '/about/',
        title: 'About us',
        text: 'What the enterprise does, its management and company details.',
      },
    ],
    contactsTitle: 'Contact us',
    contactsAllBefore: 'Phone numbers for all departments are listed under',
  },
};
