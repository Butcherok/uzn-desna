import type { PageCopy } from './types';

/** «Новини» (ТЗ 4.8; английская версия — решение 063) */
export interface NewsCopy {
  description: string;
  /** Описание страницы 2 и дальше */
  descriptionPage: (page: number, total: number) => string;
  /** Заголовок вкладки страницы 2 и дальше, без названия сайта */
  titlePage: (page: number) => string;
  /** Скрытая часть `h1` страницы 2 и дальше */
  h1Page: (page: number) => string;
  empty: string;
  /** Карточка */
  photo: string;
  machineTranslation: string;
  more: string;
  langLabels: Record<'uk' | 'en', string>;
  /** Переключение страниц */
  pagerLabel: string;
  newer: string;
  older: string;
  pageWord: string;
}

export const NEWS_COPY: PageCopy<NewsCopy> = {
  uk: {
    description:
      'Новини про парки, сквери, озеленення й міські зелені зони — від підприємства, мережі «Київзеленбуд» та інших джерел.',
    descriptionPage: (page, total) =>
      `Новини про парки, сквери й озеленення, сторінка ${page} з ${total}.`,
    titlePage: (page) => `Новини, сторінка ${page}`,
    h1Page: (page) => `, сторінка ${page}`,
    empty: 'Новин поки немає.',
    photo: 'Фото',
    machineTranslation: 'Машинний переклад (Google)',
    more: 'Детальніше',
    langLabels: { uk: 'Українською', en: 'Англійською' },
    pagerLabel: 'Сторінки новин',
    newer: 'Новіші',
    older: 'Старіші',
    pageWord: 'Сторінка',
  },
  en: {
    description:
      'News about parks, public gardens, greening and urban green spaces — from the enterprise, the Kyivzelenbud network and other sources.',
    descriptionPage: (page, total) =>
      `News about parks, public gardens and greening, page ${page} of ${total}.`,
    titlePage: (page) => `News, page ${page}`,
    h1Page: (page) => `, page ${page}`,
    empty: 'No news yet.',
    photo: 'Photo',
    machineTranslation: 'Machine translation (Google)',
    more: 'Read more',
    langLabels: { uk: 'In Ukrainian', en: 'In English' },
    pagerLabel: 'News pages',
    newer: 'Newer',
    older: 'Older',
    pageWord: 'Page',
  },
};
