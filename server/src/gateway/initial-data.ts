/**
 * Файлы данных версии 1 для однократной загрузки в БД (решение 038).
 * `esbuild` вшивает их в `dist/index.js`: от рабочего каталога Render
 * загрузка не зависит.
 */
import contacts from '../../../data/contacts.json';
import enterprise from '../../../data/enterprise.json';
import feedRules from '../../../data/feed-rules.json';
import greenZones from '../../../data/green-zones.json';
import leaders from '../../../data/leaders.json';
import publicDocs from '../../../data/public-docs.json';
import services from '../../../data/services.json';
import staticBlocks from '../../../data/static-blocks.json';
import vacancies from '../../../data/vacancies.json';
import enContent from '../../../data/seed/en-content.json';
import enPages from '../../../data/seed/en-pages.json';
import enGreenZones from '../../../data/seed/en-green-zones.json';
import ukFixesGreenZones from '../../../data/seed/uk-fixes-green-zones.json';
import fixes2GreenZones from '../../../data/seed/fixes-2-green-zones.json';
import mapPointsGreenZones from '../../../data/seed/map-points-green-zones.json';
import greenZonesSeed from '../../../data/seed/green-zones.json';
import {
  greenZonesSeedSchema,
  mapPointSeedSchema,
  textFixSeedSchema,
  translationSeedSchema,
  type GreenZonesSeed,
  type MapPointSeed,
  type TextFixSeed,
  type TranslationSeed,
} from '@uzn/shared';
import type { InitialData } from '../domain/content-seed.js';

export const INITIAL_DATA: InitialData = {
  contacts,
  enterprise,
  'feed-rules': feedRules,
  'green-zones': greenZones,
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

/**
 * Английские тексты «Новин», закупок, вакансий, публичной информации
 * (решение 063): тот же порядок, своя отметка однократного внесения.
 */
export const EN_PAGES_CONTENT: TranslationSeed = translationSeedSchema.parse(enPages);
export const EN_PAGES_BACKFILL_ID = '2026-11-en-pages';

/**
 * «Зелені зони» (решения 063, 064): сначала правки украинских описаний,
 * затем английские тексты — их `uk` уже исправленный.
 */
export const UK_FIXES_GREEN_ZONES: TextFixSeed = textFixSeedSchema.parse(ukFixesGreenZones);
export const UK_FIXES_GREEN_ZONES_ID = '2026-12-uk-fixes-green-zones';
/** Однородность текстов зон: подзаголовки, адреса с заглавной (решение 082). */
export const FIXES_2_GREEN_ZONES: TextFixSeed = textFixSeedSchema.parse(fixes2GreenZones);
export const FIXES_2_GREEN_ZONES_ID = '2026-12-fixes-2-green-zones';
/** Точки на мапі вместо поиска по названию (решение 083). */
export const MAP_POINTS_GREEN_ZONES: MapPointSeed = mapPointSeedSchema.parse(mapPointsGreenZones);
export const MAP_POINTS_GREEN_ZONES_ID = '2026-12-map-points-green-zones';
export const EN_GREEN_ZONES_CONTENT: TranslationSeed = translationSeedSchema.parse(enGreenZones);
export const EN_GREEN_ZONES_BACKFILL_ID = '2026-12-en-green-zones';

/**
 * Утверждённый перечень «Зелених зон» (решение 060): вносится один раз при
 * запуске, если объектов ещё нет. Фото лежат в `main` (`media/green-zones/`).
 */
export const GREEN_ZONES_SEED: GreenZonesSeed = greenZonesSeedSchema.parse(greenZonesSeed);
export const GREEN_ZONES_SEED_ID = '2026-11-green-zones';
