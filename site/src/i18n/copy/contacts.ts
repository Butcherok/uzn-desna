import type { PageCopy } from './types';

/** «Контакти» (ТЗ 4.6; `claude/12_kontent-4-5-4-6.md`, раздел 4) */
export interface ContactsCopy {
  description: string;
  emailTitle: string;
  emailNote: string;
  routeTitle: string;
  addressLabel: string;
  mapLink: string;
  newTab: string;
  facebookLink: string;
}

export const CONTACTS_COPY: PageCopy<ContactsCopy> = {
  uk: {
    description:
      'Адреса, телефони та графік роботи КП УЗН Деснянського району: приймальня, бухгалтерія, відділ кадрів, оперативний черговий. Як дістатися та сторінка у Facebook.',
    emailTitle: 'Електронна пошта',
    emailNote: '— для звернень і запитів на інформацію.',
    routeTitle: 'Як дістатися',
    addressLabel: 'Адреса:',
    mapLink: 'Показати на карті Google',
    newTab: '(відкриється в новій вкладці)',
    facebookLink: 'Сторінка підприємства у Facebook',
  },
  en: {
    description:
      'Address, phone numbers and opening hours of Desnianskyi Green Spaces: front office, accounts department, human resources, duty officer. How to get here and our Facebook page.',
    emailTitle: 'Email',
    emailNote: '— for enquiries and information requests.',
    routeTitle: 'How to get here',
    addressLabel: 'Address:',
    mapLink: 'Show on Google Maps',
    newTab: '(opens in a new tab)',
    facebookLink: 'Our Facebook page (in Ukrainian)',
  },
};
