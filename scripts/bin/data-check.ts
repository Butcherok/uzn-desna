/**
 * Шаг `data:check` (ТЗ 10.4): каждый файл `data/*.json` проверяется
 * конвертом и схемой. Непрохождение роняет проверку — пустой блок молча
 * не собирается (ТЗ 6.6, п. 3).
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ZodType } from 'zod';
import {
  contactSchema,
  enterpriseSchema,
  envelopeSchema,
  feedFileSchema,
  feedRulesSchema,
  greenZoneSchema,
  greenZonesSeedSchema,
  leaderSchema,
  moderationItemSchema,
  publicDocSchema,
  serviceSchema,
  staticBlockSchema,
  syncStateFileSchema,
  tendersFileSchema,
  textFixSeedSchema,
  mapPointSeedSchema,
  translationSeedSchema,
  vacancySchema,
  SCHEMA_VERSION,
} from '@uzn/shared';

const DATA_DIR = 'data';

/**
 * Схема записи по имени файла. Файл без схемы в этой таблице проверяется
 * только конвертом: так добавление файла не роняет шаг раньше времени,
 * но файл с известным именем обязан пройти проверку полей (ТЗ 6.6, п. 3).
 */
const ITEM_SCHEMAS: Record<string, ZodType> = {
  'contacts.json': contactSchema,
  'enterprise.json': enterpriseSchema,
  'feed-rules.json': feedRulesSchema,
  'green-zones.json': greenZoneSchema,
  'leaders.json': leaderSchema,
  'moderation.json': moderationItemSchema,
  'public-docs.json': publicDocSchema,
  'services.json': serviceSchema,
  'static-blocks.json': staticBlockSchema,
  'vacancies.json': vacancySchema,
};

/**
 * Файлы синхронизации (ТЗ 6.3, 7.1) лежат в `data/sync/` и проверяются
 * схемой файла целиком: у `sync-state.json` нет поля `state`, у
 * `tenders.json` оно обязательно вместе с `fetchedAt` и `sourceErrors` (ТЗ 6.5).
 */
const SYNC_DIR = join(DATA_DIR, 'sync');
const SYNC_FILE_SCHEMAS: Record<string, ZodType> = {
  'tenders.json': tendersFileSchema,
  'feed.json': feedFileSchema,
  'sync-state.json': syncStateFileSchema,
};

async function checkSyncFiles(problems: string[]): Promise<void> {
  const entries = await readdir(SYNC_DIR).catch(() => [] as string[]);
  for (const name of entries.filter((entry) => entry.endsWith('.json')).sort()) {
    const schema = SYNC_FILE_SCHEMAS[name];
    if (schema === undefined) {
      problems.push(`sync/${name}: файл синхронизации без схемы`);
      continue;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(await readFile(join(SYNC_DIR, name), 'utf8'));
    } catch (error) {
      problems.push(`sync/${name}: не разбирается как JSON (${(error as Error).message})`);
      continue;
    }
    const result = schema.safeParse(parsed);
    if (!result.success) {
      const issue = result.error.issues[0];
      problems.push(`sync/${name}: ${issue?.path.join('.') || 'файл'} — ${issue?.message}`);
      continue;
    }
    console.log(`data:check — sync/${name}: ок`);
  }
}

/** Утверждённые правки украинских текстов (решение 064): файл обязан пройти схему. */
/** Возвращает новые тексты правок: перевод сверяется уже с ними. */
const FIX_FILES = ['uk-fixes-green-zones.json', 'fixes-2-green-zones.json'] as const;

async function checkTextFixes(problems: string[]): Promise<Set<string>> {
  const texts = new Set<string>();
  for (const name of FIX_FILES) {
    let raw: string;
    try {
      raw = await readFile(join(DATA_DIR, 'seed', name), 'utf8');
    } catch {
      continue;
    }
    const result = textFixSeedSchema.safeParse(JSON.parse(raw));
    if (!result.success) {
      const issue = result.error.issues[0];
      problems.push(`seed/${name}: ${issue?.path.join('.') || 'файл'} — ${issue?.message}`);
      continue;
    }
    console.log(`data:check — seed/${name}: ок, ${result.data.items.length} правок`);
    for (const item of result.data.items) if (item.lang === 'uk') texts.add(item.new);
  }
  return texts;
}

/**
 * Точки на мапі (решение 083): файл проходит схему, ключи — из перечня зон,
 * без повторов, `old` совпадает с `mapUrl` перечня (иначе сервер точку не поставит).
 */
async function checkMapPoints(problems: string[]): Promise<void> {
  const name = 'map-points-green-zones.json';
  let raw: string;
  try {
    raw = await readFile(join(DATA_DIR, 'seed', name), 'utf8');
  } catch {
    return;
  }
  const result = mapPointSeedSchema.safeParse(JSON.parse(raw));
  if (!result.success) {
    const issue = result.error.issues[0];
    problems.push(`seed/${name}: ${issue?.path.join('.') || 'файл'} — ${issue?.message}`);
    return;
  }
  const zones = JSON.parse(await readFile(join(DATA_DIR, 'seed', 'green-zones.json'), 'utf8')) as {
    items: { slug: string; mapUrl?: string }[];
  };
  const urls = new Map(zones.items.map((z) => [z.slug, z.mapUrl]));
  const seen = new Set<string>();
  for (const item of result.data.items) {
    if (seen.has(item.key)) problems.push(`seed/${name}: ${item.key} — повтор`);
    seen.add(item.key);
    if (!urls.has(item.key)) problems.push(`seed/${name}: ${item.key} — нет в перечне зон`);
    else if (urls.get(item.key) !== item.old)
      problems.push(`seed/${name}: ${item.key} — old не совпадает с mapUrl перечня`);
  }
  console.log(`data:check — seed/${name}: ок, ${result.data.items.length} точек`);
}

/**
 * Утверждённые английские тексты (решения 059, 063): файлы обязаны пройти схему —
 * их читает сервер при запуске. Расхождение `uk` с текущими данными — не
 * ошибка, а предупреждение: украинский текст поменяли после утверждения, такой
 * перевод сервер не подставит, его вводят в админке.
 */
const SEED_FILES = ['en-content.json', 'en-pages.json', 'en-green-zones.json'] as const;

async function checkTranslationSeed(
  name: string,
  problems: string[],
  fixedTexts: ReadonlySet<string> = new Set(),
): Promise<void> {
  let raw: string;
  try {
    raw = await readFile(join(DATA_DIR, 'seed', name), 'utf8');
  } catch {
    return; // файла нет — нечего проверять
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    problems.push(`seed/${name}: не разбирается как JSON (${(error as Error).message})`);
    return;
  }
  const result = translationSeedSchema.safeParse(parsed);
  if (!result.success) {
    const issue = result.error.issues[0];
    problems.push(`seed/${name}: ${issue?.path.join('.') || 'файл'} — ${issue?.message}`);
    return;
  }
  const cache = new Map<string, Record<string, unknown>[]>();
  let drift = 0;
  let absent = 0;
  for (const item of result.data.items) {
    if (!cache.has(item.kind)) {
      const file = JSON.parse(await readFile(join(DATA_DIR, `${item.kind}.json`), 'utf8')) as {
        items: Record<string, unknown>[];
      };
      cache.set(item.kind, file.items);
    }
    const items = cache.get(item.kind) ?? [];
    let node: unknown =
      item.key === 'singleton'
        ? items[0]
        : items.find((r) => r['slug'] === item.key || r['blockKey'] === item.key);
    for (const step of item.path)
      node = (node as Record<string | number, unknown> | undefined)?.[step];
    const current = (node as { uk?: unknown } | undefined)?.uk;
    // Записи нет в данных `main` (объекты внесены только в БД, решение 060) — сверять не с чем.
    if (current === undefined) {
      absent += 1;
      continue;
    }
    if (current !== item.uk && !fixedTexts.has(item.uk)) {
      drift += 1;
      console.log(
        `data:check — seed/${name}: украинский текст изменился, перевод не подставится: ${item.kind}/${item.key}/${item.path.join('.')}`,
      );
    }
  }
  console.log(
    `data:check — seed/${name}: ок, ${result.data.items.length} полей, расхождений ${drift}` +
      (absent > 0 ? `, нет в данных main — ${absent}` : ''),
  );
}

/**
 * Утверждённый перечень «Зелених зон» (решение 060): схема и наличие каждого
 * снимка в `media/` — сервер вносит записи как есть, а проверка перед
 * публикацией принимает эти файлы как лежащие в `main`.
 */
const GREEN_SEED_FILE = join(DATA_DIR, 'seed', 'green-zones.json');

async function checkGreenZonesSeed(problems: string[]): Promise<void> {
  let raw: string;
  try {
    raw = await readFile(GREEN_SEED_FILE, 'utf8');
  } catch {
    return;
  }
  const result = greenZonesSeedSchema.safeParse(JSON.parse(raw));
  if (!result.success) {
    const issue = result.error.issues[0];
    problems.push(`seed/green-zones.json: ${issue?.path.join('.') || 'файл'} — ${issue?.message}`);
    return;
  }
  let photos = 0;
  for (const zone of result.data.items) {
    for (const p of zone.gallery ?? []) {
      photos += 1;
      try {
        await readFile(p.photoPath);
      } catch {
        problems.push(`seed/green-zones.json: ${zone.slug} — нет файла ${p.photoPath}`);
      }
    }
  }
  console.log(
    `data:check — seed/green-zones.json: ок, ${result.data.items.length} объектов, ${photos} фото`,
  );
}

/** Сущности-синглтоны (ТЗ 6.2, кардинальность): ровно одна запись в файле. */
const SINGLETON_FILES = new Set(['enterprise.json', 'feed-rules.json']);

async function main(): Promise<void> {
  const entries = await readdir(DATA_DIR).catch(() => [] as string[]);
  const files = entries.filter((name) => name.endsWith('.json')).sort();

  if (files.length === 0) {
    console.log('data:check — файлов данных пока нет, проверять нечего');
    return;
  }

  const problems: string[] = [];

  for (const name of files) {
    const path = join(DATA_DIR, name);
    const raw = await readFile(path, 'utf8');

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch (error) {
      problems.push(`${name}: не разбирается как JSON (${(error as Error).message})`);
      continue;
    }

    const result = envelopeSchema.safeParse(parsed);
    if (!result.success) {
      problems.push(`${name}: конверт не прошёл проверку — ${result.error.issues[0]?.message}`);
      continue;
    }

    if (result.data.schemaVersion !== SCHEMA_VERSION) {
      problems.push(
        `${name}: schemaVersion ${result.data.schemaVersion}, сборка знает ${SCHEMA_VERSION}`,
      );
      continue;
    }

    if (result.data.source === 'sync' && result.data.state === undefined) {
      problems.push(`${name}: файл синхронизации без поля state (ТЗ 6.5)`);
      continue;
    }

    if (SINGLETON_FILES.has(name) && result.data.items.length !== 1) {
      problems.push(
        `${name}: синглтон — ожидается ровно одна запись, в файле ${result.data.items.length}`,
      );
      continue;
    }

    const itemSchema = ITEM_SCHEMAS[name];
    if (itemSchema !== undefined) {
      let failed = false;
      result.data.items.forEach((item, index) => {
        const itemResult = itemSchema.safeParse(item);
        if (!itemResult.success) {
          failed = true;
          const issue = itemResult.error.issues[0];
          problems.push(
            `${name}: запись ${index + 1} — ${issue?.path.join('.') || 'поле'}: ${issue?.message}`,
          );
        }
      });
      if (failed) continue;
    }

    console.log(`data:check — ${name}: ок, записей ${result.data.items.length}`);
  }

  await checkSyncFiles(problems);
  const fixed = await checkTextFixes(problems);
  for (const name of SEED_FILES) await checkTranslationSeed(name, problems, fixed);
  await checkGreenZonesSeed(problems);
  await checkMapPoints(problems);

  if (problems.length > 0) {
    console.error('data:check — не пройдено:');
    for (const problem of problems) console.error(`  ${problem}`);
    process.exit(1);
  }
}

await main();
