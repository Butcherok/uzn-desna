/**
 * Чтение данных сборки (ТЗ 6.6). Слой gateway: весь ввод-вывод здесь,
 * страницы и компоненты к файлам не обращаются.
 *
 * Файл, не прошедший проверку схемой, роняет сборку с внятной ошибкой —
 * пустой блок молча не собирается (ТЗ 6.6, п. 3).
 */
import {
  contactsFileSchema,
  enterpriseFileSchema,
  feedFileSchema,
  leadersFileSchema,
  moderationFileSchema,
  publicDocsFileSchema,
  servicesFileSchema,
  staticBlocksFileSchema,
  tendersFileSchema,
  vacanciesFileSchema,
  greenZonesFileSchema,
  SCHEMA_VERSION,
} from '@uzn/shared';
import type {
  PublicDoc,
  BlockKey,
  Contact,
  Enterprise,
  FeedFile,
  LangText,
  Leader,
  Service,
  TendersFile,
  Vacancy,
  GreenZone,
} from '@uzn/shared';
import contactsRaw from '../../../data/contacts.json';
import enterpriseRaw from '../../../data/enterprise.json';
import leadersRaw from '../../../data/leaders.json';
import moderationRaw from '../../../data/moderation.json';
import publicDocsRaw from '../../../data/public-docs.json';
import servicesRaw from '../../../data/services.json';
import staticBlocksRaw from '../../../data/static-blocks.json';
import vacanciesRaw from '../../../data/vacancies.json';
import greenZonesRaw from '../../../data/green-zones.json';
// Файл синхронизации (ТЗ 6.3). В `main` — заготовка; при деплое его
// подменяет версия из ветки `sync-data` (решение 023).
import tendersRaw from '../../../data/sync/tenders.json';
import feedRaw from '../../../data/sync/feed.json';

function parseFile<T>(name: string, schema: { parse: (input: unknown) => T }, raw: unknown): T {
  try {
    return schema.parse(raw);
  } catch (error) {
    throw new Error(
      `data/${name} не прошёл проверку схемой (ТЗ 6.6, п. 3): ${(error as Error).message}`,
      { cause: error },
    );
  }
}

const contactsFile = parseFile('contacts.json', contactsFileSchema, contactsRaw);
const enterpriseFile = parseFile('enterprise.json', enterpriseFileSchema, enterpriseRaw);
const leadersFile = parseFile('leaders.json', leadersFileSchema, leadersRaw);
const moderationFile = parseFile('moderation.json', moderationFileSchema, moderationRaw);
const publicDocsFile = parseFile('public-docs.json', publicDocsFileSchema, publicDocsRaw);
const servicesFile = parseFile('services.json', servicesFileSchema, servicesRaw);
const staticBlocksFile = parseFile('static-blocks.json', staticBlocksFileSchema, staticBlocksRaw);
const vacanciesFile = parseFile('vacancies.json', vacanciesFileSchema, vacanciesRaw);
const greenZonesFile = parseFile('green-zones.json', greenZonesFileSchema, greenZonesRaw);
const tendersFile = parseFile('sync/tenders.json', tendersFileSchema, tendersRaw);
const feedFile = parseFile('sync/feed.json', feedFileSchema, feedRaw);

for (const [name, file] of [
  ['contacts.json', contactsFile],
  ['enterprise.json', enterpriseFile],
  ['leaders.json', leadersFile],
  ['moderation.json', moderationFile],
  ['public-docs.json', publicDocsFile],
  ['services.json', servicesFile],
  ['static-blocks.json', staticBlocksFile],
  ['vacancies.json', vacanciesFile],
  ['green-zones.json', greenZonesFile],
  ['sync/tenders.json', tendersFile],
  ['sync/feed.json', feedFile],
] as const) {
  if (file.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(
      `data/${name}: schemaVersion ${file.schemaVersion}, сборка знает ${SCHEMA_VERSION}`,
    );
  }
}

/**
 * Дата последней правки содержимого для подвала (решение 050): самая поздняя
 * `generatedAt` среди файлов, которые выгружает админка. Файлы синхронизации
 * (лента, закупки) не считаются: они обновляются сами по расписанию, и дата
 * менялась бы каждый день без правок предприятия.
 */
export const contentUpdatedAt: string = [
  contactsFile,
  enterpriseFile,
  leadersFile,
  moderationFile,
  publicDocsFile,
  servicesFile,
  staticBlocksFile,
  vacanciesFile,
  greenZonesFile,
]
  .map((file) => file.generatedAt)
  .reduce((latest, date) => (Date.parse(date) > Date.parse(latest) ? date : latest));

export const publicDocs: readonly PublicDoc[] = publicDocsFile.items;
export const contacts: readonly Contact[] = contactsFile.items;
export const leaders: readonly Leader[] = leadersFile.items;
export const services: readonly Service[] = servicesFile.items;
export const tenders: TendersFile = tendersFile;
export const feed: FeedFile = feedFile;
/**
 * Ключи карточек ленты, скрытых в админке (ТЗ 9.5; решение 043). Файл
 * приходит из `content-data` вместе с остальной выгрузкой.
 */
export const hiddenFeedKeys: ReadonlySet<string> = new Set(
  moderationFile.items.map((i) => i.urlKey),
);
export const vacancies: readonly Vacancy[] = vacanciesFile.items;
/** «Зелені зони» (ТЗ 4.11; решение 060). Пустой перечень — раздела в меню нет. */
export const greenZones: readonly GreenZone[] = greenZonesFile.items;

/** `Enterprise` — синглтон (ТЗ 6.2): количество записей проверено схемой файла. */
const [enterpriseRecord] = enterpriseFile.items;
if (enterpriseRecord === undefined) {
  throw new Error('data/enterprise.json: синглтон Enterprise без записи (ТЗ 6.2)');
}
export const enterprise: Enterprise = enterpriseRecord;

/** Текст блока страницы. Блока нет — возвращается `undefined`, блок скрывается. */
export function staticBlockText(key: BlockKey): LangText | undefined {
  return staticBlocksFile.items.find((block) => block.blockKey === key)?.text;
}
