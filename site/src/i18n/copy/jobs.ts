import type { PageCopy } from './types';

/** «Вакансії» (ТЗ 4.10; английская версия — решение 063) */
export interface JobsCopy {
  description: string;
  empty: string;
  hrNote: string;
  open: string;
  phone: string;
}

export const JOBS_COPY: PageCopy<JobsCopy> = {
  uk: {
    description: 'Відкриті вакансії КП УЗН Деснянського району м. Києва і телефон відділу кадрів.',
    empty: 'Відкритих вакансій зараз немає.',
    hrNote: 'Про роботу на підприємстві — відділ кадрів.',
    open: 'Відкриті вакансії',
    phone: 'Телефон',
  },
  en: {
    description:
      'Current vacancies at Desnianskyi Green Spaces, Kyiv, and the HR department’s phone number.',
    empty: 'There are no vacancies at the moment.',
    hrNote: 'For questions about working with us, contact the HR department.',
    open: 'Current vacancies',
    phone: 'Phone',
  },
};
