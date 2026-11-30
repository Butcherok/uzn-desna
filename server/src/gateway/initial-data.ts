/**
 * Файлы данных версии 1 для однократной загрузки в БД (решение 038).
 * `esbuild` вшивает их в `dist/index.js`: от рабочего каталога Render
 * загрузка не зависит.
 */
import contacts from '../../../data/contacts.json';
import enterprise from '../../../data/enterprise.json';
import feedRules from '../../../data/feed-rules.json';
import leaders from '../../../data/leaders.json';
import publicDocs from '../../../data/public-docs.json';
import services from '../../../data/services.json';
import staticBlocks from '../../../data/static-blocks.json';
import vacancies from '../../../data/vacancies.json';
import enContent from '../../../data/seed/en-content.json';
import { translationSeedSchema, type TranslationSeed } from '@uzn/shared';
import type { InitialData } from '../domain/content-seed.js';

export const INITIAL_DATA: InitialData = {
  contacts,
  enterprise,
  'feed-rules': feedRules,
  leaders,
  'public-docs': publicDocs,
  services,
  'static-blocks': staticBlocks,
  vacancies,
};

/**
 * Утверждённые английские тексты (решение 059). Разбор схемой при загрузке:
 * неверный файл роняет сборку сервера в тестах, а не подставляет мусор.
 */
export const EN_CONTENT: TranslationSeed = translationSeedSchema.parse(enContent);
