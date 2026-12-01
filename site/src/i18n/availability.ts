/**
 * Какие английские страницы есть в этой сборке (решение 056). Одно место на
 * весь сайт: его читают маршрут `/en/…`, меню, переключатель языка и
 * `hreflang`, поэтому ссылки на несобранную страницу не бывает.
 */
import {
  contacts,
  enterprise,
  greenZones,
  leaders,
  publicDocs,
  services,
  staticBlockText,
  vacancies,
} from '../gateway/data';
import { isVisible, kyivDate } from '../domain/vacancies';
import { englishPages } from '../domain/translation';
import type { NavItem } from '../config/site';
import { EN_SECTIONS, localizedPath, sectionOf, type EnSection, type Lang } from './lang';
import { ABOUT_COPY } from './copy/about';
import { CONTACTS_COPY } from './copy/contacts';
import { HOME_COPY } from './copy/home';
import { SERVICES_COPY } from './copy/services';
import { NEWS_COPY } from './copy/news';
import { TENDERS_COPY } from './copy/tenders';
import { JOBS_COPY } from './copy/jobs';
import { PUBLIC_INFO_COPY } from './copy/public-info';
import { GREEN_ZONES_COPY } from './copy/green-zones';

export const EN_PAGES: ReadonlySet<EnSection> = englishPages(EN_SECTIONS, {
  contacts,
  enterprise,
  leaders,
  services,
  history: staticBlockText('about.history'),
  // День сборки — как у страницы «Вакансії» (решение 026)
  vacancies: vacancies.filter((v) => isVisible(v, kyivDate(new Date()))),
  publicDocs,
  greenZones,
  notes: {
    news: staticBlockText('news.feed.note'),
    publicInfo: staticBlockText('public-info.note'),
    tenders: staticBlockText('tenders.note'),
  },
  copy: {
    '/': HOME_COPY.en !== undefined,
    '/about/': ABOUT_COPY.en !== undefined,
    '/about/public-info/': PUBLIC_INFO_COPY.en !== undefined,
    '/tenders/': TENDERS_COPY.en !== undefined,
    '/jobs/': JOBS_COPY.en !== undefined,
    '/services/': SERVICES_COPY.en !== undefined,
    '/contacts/': CONTACTS_COPY.en !== undefined,
    '/news/': NEWS_COPY.en !== undefined,
    // Пустой перечень — пункта нет и на украинском (ТЗ 4.11)
    '/green-zones/': GREEN_ZONES_COPY.en !== undefined && greenZones.length > 0,
    // Тексты заявы — в разметке `views/AccessibilityView` на обоих языках
    '/accessibility/': true,
  },
});

/** Есть ли у страницы (путь без языка) английская версия */
export function hasEnglish(path: string): boolean {
  return (EN_PAGES as ReadonlySet<string>).has(sectionOf(path));
}

/** Есть ли английская версия вообще: без неё переключателя нет */
export const ENGLISH_ENABLED = EN_PAGES.size > 0;

/**
 * Куда ведёт переключатель на язык `target` со страницы `path` (путь без
 * языка). Украинская версия есть у каждой страницы; английской нет —
 * на английскую главную (ТЗ 3.2, п. 6); английской версии нет вовсе — `undefined`.
 */
export function switchTarget(path: string, target: Lang): string | undefined {
  if (target === 'uk') return localizedPath(path, 'uk');
  if (!ENGLISH_ENABLED) return undefined;
  return localizedPath(hasEnglish(path) ? path : '/', 'en');
}

/**
 * Английское меню (решение 063): дерево украинского меню, только собранные
 * английские страницы, названия — из словаря. Подпункты без перевода не
 * выводятся; раздел без перевода — вместе с подпунктами.
 */
export function englishNav(
  nav: readonly NavItem[],
  labels: Readonly<Record<EnSection, string>>,
): NavItem[] {
  const label = (path: string): string => labels[path as EnSection];
  return nav
    .filter((item) => hasEnglish(item.path))
    .map((item) => {
      const children = (item.children ?? [])
        .filter((child) => hasEnglish(child.path))
        .map((child) => ({ label: label(child.path), path: child.path }));
      return children.length > 0
        ? { label: label(item.path), path: item.path, children }
        : { label: label(item.path), path: item.path };
    });
}
