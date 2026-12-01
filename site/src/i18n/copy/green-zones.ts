import type { PageCopy } from './types';

/** «Зелені зони» (ТЗ 4.11; английская версия — решение 063) */
export interface GreenZonesCopy {
  lead: string;
  filterLabel: string;
  filters: Record<'all' | 'park' | 'square', string>;
  kind: Record<'park' | 'square', string>;
  empty: string;
  allZones: string;
  descriptions: Record<'all' | 'park' | 'square', string>;
  back: string;
  onMap: string;
  photosOf: (title: string) => string;
  trackLabel: (count: number) => string;
  photo: string;
  prev: string;
  next: string;
  dotsLabel: string;
  dot: (n: number) => string;
  readMore: string;
  showLess: string;
}

export const GREEN_ZONES_COPY: PageCopy<GreenZonesCopy> = {
  uk: {
    lead: 'Парки й сквери Деснянського району, які доглядає підприємство.',
    filterLabel: 'Тип об’єкта',
    filters: { all: 'Усі', park: 'Парки', square: 'Сквери' },
    kind: { park: 'Парк', square: 'Сквер' },
    empty: 'У цьому переліку поки немає об’єктів.',
    allZones: 'Усі зелені зони',
    descriptions: {
      all: 'Парки й сквери Деснянського району, які доглядає КП УЗН: адреси, площі, історія та фото.',
      park: 'Парки Деснянського району, які доглядає КП УЗН: адреси, площі, історія та фото.',
      square:
        'Сквери й паркові зони Деснянського району, які доглядає КП УЗН: адреси, площі, історія та фото.',
    },
    back: 'Повернутися',
    onMap: 'На мапі',
    photosOf: (title) => `Фото: ${title}`,
    trackLabel: (n) => `Фото, ${n} шт. Гортайте стрілками або пальцем`,
    photo: 'Фото',
    prev: 'Попереднє фото',
    next: 'Наступне фото',
    dotsLabel: 'Перейти до фото',
    dot: (n) => `Фото ${n}`,
    readMore: 'Читати повністю',
    showLess: 'Згорнути',
  },
  en: {
    lead: 'Parks and public gardens of Desnianskyi District looked after by the enterprise.',
    filterLabel: 'Type of site',
    filters: { all: 'All', park: 'Parks', square: 'Squares' },
    kind: { park: 'Park', square: 'Square' },
    empty: 'There are no sites in this list yet.',
    allZones: 'All green spaces',
    descriptions: {
      all: 'Parks and squares of Desnianskyi District looked after by Desnianskyi Green Spaces: addresses, areas, history and photos.',
      park: 'Parks of Desnianskyi District looked after by Desnianskyi Green Spaces: addresses, areas, history and photos.',
      square:
        'Squares and park areas of Desnianskyi District looked after by Desnianskyi Green Spaces: addresses, areas, history and photos.',
    },
    back: 'Back',
    onMap: 'On the map',
    photosOf: (title) => `Photos: ${title}`,
    trackLabel: (n) => `${n} photos. Scroll with the arrows or swipe`,
    photo: 'Photo',
    prev: 'Previous photo',
    next: 'Next photo',
    dotsLabel: 'Go to photo',
    dot: (n) => `Photo ${n}`,
    readMore: 'Read more',
    showLess: 'Show less',
  },
};
