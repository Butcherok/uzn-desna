import type { PageCopy } from './types';

/** «Про підприємство» (ТЗ 4.2) */
export interface AboutCopy {
  description: string;
  whatTitle: string;
  factsTitle: string;
  staffLabel: string;
  areaLabel: string;
  areasTitle: string;
  colCategory: string;
  colCount: string;
  colArea: string;
  noData: string;
  total: string;
  historyTitle: string;
  requisitesTitle: string;
  fullName: string;
  edrpou: string;
  legalForm: string;
  registeredAt: string;
  owner: string;
  governedBy: string;
  coordinatedBy: string;
  kved: string;
  legalBasisTitle: string;
  leadersTitle: string;
  moreTitle: string;
  /**
   * «Докладніше» — ссылки на подразделы (ТЗ 4.2, п. 5). Пути без языка:
   * страница ставит префикс сама и не выводит ссылку, у которой в сборке
   * нет страницы на этом языке (английские «Jobs» — только при вакансиях).
   */
  more: readonly { path: string; label: string; text: string }[];
}

export const ABOUT_COPY: PageCopy<AboutCopy> = {
  uk: {
    description:
      'КП УЗН Деснянського району: чим займається підприємство, реквізити, правова основа та керівництво підприємства.',
    whatTitle: 'Чим займається підприємство',
    factsTitle: 'У цифрах',
    staffLabel: 'Працівники',
    areaLabel: 'Площа під доглядом, га',
    areasTitle: 'Що доглядаємо',
    colCategory: 'Категорія',
    colCount: 'Кількість',
    colArea: 'Площа, га',
    noData: 'немає даних',
    total: 'Разом',
    historyTitle: 'Історія підприємства',
    requisitesTitle: 'Реквізити',
    fullName: 'Повна назва',
    edrpou: 'Код ЄДРПОУ',
    legalForm: 'Організаційно-правова форма',
    registeredAt: 'Дата реєстрації',
    owner: 'Власник',
    governedBy: 'Підпорядкування',
    coordinatedBy: 'Координуючий орган',
    kved: 'Види діяльності (КВЕД)',
    legalBasisTitle: 'Правова основа',
    leadersTitle: 'Керівництво',
    moreTitle: 'Докладніше',
    more: [
      {
        path: '/about/public-info/',
        label: 'Публічна інформація',
        text: '— документи підприємства та перелік відомостей, які оприлюднюються за законом.',
      },
      {
        path: '/tenders/',
        label: 'Наші закупівлі',
        text: '— закупівлі підприємства в системі Prozorro.',
      },
      {
        path: '/jobs/',
        label: 'Вакансії',
        text: '— відкриті вакансії і телефон відділу кадрів.',
      },
    ],
  },
  en: {
    description:
      'Desnianskyi Green Spaces: what the enterprise does, company details, legal basis and management.',
    whatTitle: 'What we do',
    factsTitle: 'In figures',
    staffLabel: 'Staff',
    areaLabel: 'Area in our care, ha',
    areasTitle: 'What we look after',
    colCategory: 'Category',
    colCount: 'Number',
    colArea: 'Area, ha',
    noData: 'no data',
    total: 'Total',
    historyTitle: 'History of the enterprise',
    requisitesTitle: 'Company details',
    fullName: 'Full name',
    edrpou: 'EDRPOU code',
    legalForm: 'Legal form',
    registeredAt: 'Registered on',
    owner: 'Owner',
    governedBy: 'Reports to',
    coordinatedBy: 'Coordinating body',
    kved: 'Activities (KVED)',
    legalBasisTitle: 'Legal basis',
    leadersTitle: 'Management',
    moreTitle: 'More',
    more: [
      {
        path: '/about/public-info/',
        label: 'Public information',
        text: '— documents of the enterprise and the information it publishes by law.',
      },
      {
        path: '/tenders/',
        label: 'Procurement',
        text: '— our procurement in the Prozorro system.',
      },
      {
        path: '/jobs/',
        label: 'Jobs',
        text: '— open vacancies and the HR department phone number.',
      },
    ],
  },
};
