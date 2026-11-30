import type { PageCopy } from './types';

/** «Послуги» (ТЗ 4.4) */
export interface ServicesCopy {
  description: string;
  lead: string;
  orderNote: string;
  /** Абзац об аварийных случаях: текст до ссылки на «Контакти» */
  emergencyBefore: string;
}

export const SERVICES_COPY: PageCopy<ServicesCopy> = {
  uk: {
    description:
      'Роботи КП УЗН Деснянського району: озеленення, газони, квітники, догляд за насадженнями, обрізка та знесення дерев, корчування пнів, автовишка.',
    lead: 'Роботи, які виконує підприємство.',
    orderNote: 'Замовлення і уточнення — приймальня підприємства.',
    emergencyBefore:
      'Якщо дерево впало або може впасти, зламані лавки чи огорожа — це не замовлення послуги, а звернення до оперативного чергового. Його номер і решта телефонів — на сторінці',
  },
  en: {
    description:
      'Work carried out by Desnianskyi Green Spaces: planting, lawns, flower beds, care of plantings, tree pruning and felling, stump removal, cherry picker.',
    lead: 'Work carried out by the enterprise.',
    orderNote: 'To order a service or ask about one, contact our front office.',
    emergencyBefore:
      'A fallen tree or one that may fall, a broken bench or fence is not a service order: call the duty officer. That number and all other phone numbers are listed under',
  },
};
