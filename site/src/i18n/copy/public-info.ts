import type { PublishedWhere } from '@uzn/shared';
import { PLACE_LABELS, PLACE_TAGS } from '../../domain/public-docs';
import type { PageCopy } from './types';

/** «Публічна інформація» (ТЗ 4.3; английская версия — решение 063) */
export interface PublicInfoCopy {
  description: string;
  featured: string;
  procurement: string;
  norms: string;
  requestLink: string;
  updated: string;
  /**
   * Место публикации: полная формулировка (перечень ч. 8 ст. 60-2) и
   * короткая метка карточки (решение 017). Украинские — `domain/public-docs`.
   */
  placeLabels: Record<PublishedWhere, string>;
  placeTags: Record<PublishedWhere, string>;
}

export const PUBLIC_INFO_COPY: PageCopy<PublicInfoCopy> = {
  uk: {
    description:
      'Де оприлюднено документи КП УЗН Деснянського району: фінансова звітність, оплата праці, стратегічний план, закупівлі у Prozorro та договори на Є-data.',
    featured: 'Документи підприємства',
    procurement: 'Закупівлі та договори',
    norms: 'Перелік відомостей за частиною 8 статті 60-2',
    requestLink: 'як надіслати запит',
    updated: 'оновлено',
    placeLabels: PLACE_LABELS,
    placeTags: PLACE_TAGS,
  },
  en: {
    description:
      'Where the documents of Desnianskyi Green Spaces are published: financial statements, pay, the strategic plan, procurement in Prozorro and contracts on E-data.',
    featured: 'Enterprise documents',
    procurement: 'Procurement and contracts',
    norms: 'Information required by Article 60-2(8)',
    requestLink: 'how to send a request',
    updated: 'updated',
    placeLabels: {
      own: 'On this website',
      parent: 'On the enterprise’s current page (in Ukrainian)',
      balans: 'In the “Balans” system of the governing body (in Ukrainian)',
      prozorro: 'In Prozorro (in Ukrainian)',
      edata: 'On the E-data portal (in Ukrainian)',
      request: 'Available on request for information',
    },
    placeTags: {
      own: 'This website',
      parent: 'Current page',
      balans: 'Balans system',
      prozorro: 'Prozorro',
      edata: 'E-data',
      request: 'On request',
    },
  },
};
