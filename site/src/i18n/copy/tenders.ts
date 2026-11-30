import type { PageCopy } from './types';

/** «Наші закупівлі» (ТЗ 4.9; английская версия — решение 063) */
export interface TendersCopy {
  description: string;
  latest: string;
  /** Пометка над списком: названия закупок — на языке Prozorro; у украинской нет */
  sourceNote?: string | undefined;
  unavailable: string;
  empty: string;
  /** «Дані отримано <дата>. …» — текст до и после даты */
  staleBefore: string;
  staleAfter: string;
  id: string;
  published: string;
  amount: string;
  deadline: string;
  whereToFind: string;
  otherDocs: string;
  /** «… на сторінці «Публічна інформація».» — до и после ссылки */
  otherDocsBefore: string;
  otherDocsAfter: string;
}

export const TENDERS_COPY: PageCopy<TendersCopy> = {
  uk: {
    description:
      'Закупівлі КП УЗН Деснянського району: пошук у Prozorro за ЄДРПОУ 04589645, реєстри договорів і трансакцій підприємства на порталі Є-data.',
    latest: 'Останні закупівлі',
    unavailable: 'Дані тимчасово недоступні.',
    empty: 'Закупівель поки немає.',
    staleBefore: 'Дані отримано',
    staleAfter: '. Оновити їх зараз не вдалося — актуальний стан дивіться в Prozorro.',
    id: 'Номер',
    published: 'Оголошено',
    amount: 'Очікувана вартість',
    deadline: 'Подання пропозицій до',
    whereToFind: 'Де дивитися закупівлі підприємства',
    otherDocs: 'Інші документи підприємства',
    otherDocsBefore:
      'Фінансова звітність, оплата праці, статут і стратегічний план — на сторінці «',
    otherDocsAfter: '».',
  },
  en: {
    description:
      'Procurement by Desnianskyi Green Spaces: Prozorro search by EDRPOU code 04589645, and the enterprise’s contract and transaction registers on the E-data portal.',
    latest: 'Latest tenders',
    sourceNote: 'Tender titles are published in Ukrainian in Prozorro.',
    unavailable: 'Data is temporarily unavailable.',
    empty: 'No tenders yet.',
    staleBefore: 'Data retrieved on',
    staleAfter: '. It could not be updated just now — see Prozorro for the current status.',
    id: 'Tender ID',
    published: 'Published',
    amount: 'Expected value',
    deadline: 'Bids due by',
    whereToFind: 'Where to find our procurement',
    otherDocs: 'Other documents',
    otherDocsBefore: 'Financial statements, pay, the statute and the strategic plan are on the “',
    otherDocsAfter: '” page.',
  },
};
