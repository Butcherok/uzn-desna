/**
 * Правила страницы «Вакансії» (ТЗ 4.10). Слой domain: чистые функции
 * над переданными данными, без чтения файлов и сети.
 */
import type { Contact, Vacancy } from '@uzn/shared';
import { contactBySlug } from './contacts';

/** Слаг контактной точки отдела кадров в `data/contacts.json`. */
export const HR_CONTACT_SLUG = 'viddil-kadriv';

export interface VacancyCard {
  slug: string;
  position: string;
  unit: string | undefined;
  requirements: string;
  phone: string;
}

/**
 * Видна ли карточка в день сборки `today` (`ГГГГ-ММ-ДД`, киевская дата):
 * переключатель включён и «Актуально до» ещё не наступило (решение 026).
 */
export function isVisible(
  vacancy: Pick<Vacancy, 'status' | 'validThrough'>,
  today: string,
): boolean {
  return vacancy.status === 'published' && !isExpired(vacancy.validThrough, today);
}

/**
 * Наступило ли «Актуально до» на `today`: с этого дня включительно карточка не
 * выводится (решение 026). Админка называет это причиной в предпросмотре
 * (решение 046).
 */
export function isExpired(validThrough: string | undefined, today: string): boolean {
  return validThrough !== undefined && today >= validThrough;
}

/** Киевская дата `ГГГГ-ММ-ДД` для момента `now`. */
export function kyivDate(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Kyiv' }).format(now);
}

/**
 * Текст на языке страницы. Английская страница собирается только при полном
 * переводе (`domain/translation`), поэтому пустой `en` — ошибка сборки.
 */
function text(t: { uk: string; en?: string | undefined }, lang: 'uk' | 'en'): string {
  if (lang === 'uk') return t.uk;
  if (!t.en?.trim()) throw new Error(`Вакансия без английского текста: «${t.uk.slice(0, 40)}»`);
  return t.en;
}

/**
 * Видимые на `today` карточки в порядке `order` (ТЗ 6.1, п. 6).
 *
 * Вакансия со ссылкой на отсутствующую или неподтверждённую контактную точку
 * роняет сборку: телефон — обязательное поле карточки (ТЗ 4.10), а карточку
 * без него выводить нельзя и молча прятать тоже.
 */
export function vacancyCards(
  vacancies: readonly Vacancy[],
  contacts: readonly Contact[],
  today: string,
  lang: 'uk' | 'en' = 'uk',
): VacancyCard[] {
  return vacancies
    .filter((vacancy) => isVisible(vacancy, today))
    .sort((a, b) => a.order - b.order)
    .map((vacancy) => {
      const contact = contactBySlug(contacts, vacancy.contactId);
      if (contact === undefined) {
        throw new Error(
          `Вакансия ${vacancy.slug}: контактная точка «${vacancy.contactId}» не найдена или не подтверждена (ТЗ 4.10)`,
        );
      }
      return {
        slug: vacancy.slug,
        position: text(vacancy.position, lang),
        unit: vacancy.unit ? text(vacancy.unit, lang) : undefined,
        requirements: text(vacancy.requirements, lang),
        phone: contact.phone,
      };
    });
}
