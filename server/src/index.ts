/**
 * Точка входа бэкенда (ТЗ 8, 10.5): Node.js и Fastify, только API.
 * Порядок запуска: разобрать окружение → начать слушать порт → в фоне
 * подключиться к БД, создать индексы и при необходимости первого владельца.
 * Порт открывается сразу, чтобы `/health` отвечал и при медленной БД.
 */
import { buildApp } from './app.js';
import { ConfigError, loadConfig } from './config/env.js';
import { BOOTSTRAP_MESSAGES, bootstrapOwner } from './domain/bootstrap.js';
import { backfillContent } from './domain/content-backfill.js';
import { backfillTranslations } from './domain/translation-backfill.js';
import { applyTextFixes } from './domain/text-fixes.js';
import { applyMapPoints } from './domain/map-points.js';
import { purgeRetiredContent } from './domain/content-retired.js';
import { mediaPathsIn, seedContent, seedKindOnce } from './domain/content-seed.js';
import {
  EN_CONTENT,
  EN_GREEN_ZONES_BACKFILL_ID,
  EN_GREEN_ZONES_CONTENT,
  UK_FIXES_GREEN_ZONES,
  FIXES_2_GREEN_ZONES,
  FIXES_2_GREEN_ZONES_ID,
  MAP_POINTS_GREEN_ZONES,
  MAP_POINTS_GREEN_ZONES_ID,
  UK_FIXES_GREEN_ZONES_ID,
  EN_PAGES_BACKFILL_ID,
  EN_PAGES_CONTENT,
  GREEN_ZONES_SEED,
  GREEN_ZONES_SEED_ID,
  INITIAL_DATA,
} from './gateway/initial-data.js';
import { MongoStore } from './gateway/mongo-store.js';
import { fileURLToPath } from 'node:url';
import { loadAdminAssets } from './gateway/admin-assets.js';
import { createRunner, looksLikeGitHubToken } from './gateway/github.js';
import { GitHubFeedSource, feedUrlOf } from './gateway/feed-source.js';
import { BACKUP_WORKFLOW } from './routes/backup.js';
import { GitHubSyncStatus } from './gateway/sync-status.js';

const RETRY_DELAYS_MS = [2_000, 5_000, 10_000, 30_000, 60_000];

async function main(): Promise<void> {
  let config;
  try {
    config = loadConfig();
  } catch (err) {
    if (err instanceof ConfigError) {
      console.error(err.message);
      process.exit(1);
    }
    throw err;
  }

  const store = new MongoStore({ uri: config.mongoUri, dbName: config.mongoDb });
  // `server/dist/index.js` и `server/src/index.ts` лежат на одной глубине:
  // сборка админки — `admin/dist` в корне репозитория (решение 040).
  const adminDir =
    config.adminDistDir ?? fileURLToPath(new URL('../../admin/dist/', import.meta.url));
  const adminAssets = await loadAdminAssets(adminDir);
  // Журнал появляется вместе с приложением; клиент GitHub создаётся раньше.
  let warn: (message: string) => void = (m) => console.warn(m);
  const app = await buildApp(
    {
      config,
      store,
      now: () => new Date(),
      startedAt: new Date(),
      adminAssets,
      runner: createRunner(config.publish, (m) => warn(m)),
      // Тот же токен: право Actions покрывает все рабочие процессы репозитория.
      backupRunner: createRunner({ ...config.publish, workflow: BACKUP_WORKFLOW }, (m) => warn(m)),
      repoMedia: mediaPathsIn({ ...INITIAL_DATA, 'green-zones': GREEN_ZONES_SEED }),
      feedSource: new GitHubFeedSource({
        url: feedUrlOf(config.publish.repository),
        warn: (m) => warn(m),
      }),
      syncStatus: new GitHubSyncStatus({
        repository: config.publish.repository,
        token: config.publish.githubToken ?? null,
        warn: (m) => warn(m),
      }),
    },
    {
      logger: {
        level: config.env === 'production' ? 'info' : 'debug',
        redact: {
          paths: ['req.headers.cookie', 'req.headers.authorization', 'res.headers["set-cookie"]'],
          censor: '[hidden]',
        },
      },
    },
  );

  const prepareDb = async (attempt = 0): Promise<void> => {
    try {
      await store.ensureIndexes();
      const outcome = await bootstrapOwner(store, config.bootstrap, new Date());
      const level = outcome === 'created' || outcome === 'skipped-users-exist' ? 'info' : 'warn';
      app.log[level]({ bootstrap: outcome }, BOOTSTRAP_MESSAGES[outcome]);
      const seed = await seedContent(store, INITIAL_DATA, new Date());
      app.log.info({ seed }, 'initial content');
      const retired = await purgeRetiredContent(store, new Date());
      if (Object.keys(retired).length > 0) app.log.info({ retired }, 'retired content purged');
      const backfilled = await backfillContent(store, INITIAL_DATA, new Date());
      if (Object.keys(backfilled).length > 0) app.log.info({ backfilled }, 'content backfilled');
      const translated = await backfillTranslations(store, EN_CONTENT, new Date());
      if (translated) app.log.info({ translated }, 'english texts backfilled');
      const pages = await backfillTranslations(
        store,
        EN_PAGES_CONTENT,
        new Date(),
        EN_PAGES_BACKFILL_ID,
      );
      if (pages) app.log.info({ translated: pages }, 'english page texts backfilled');
      const zones = await seedKindOnce(
        store,
        GREEN_ZONES_SEED_ID,
        'green-zones',
        GREEN_ZONES_SEED.items,
        new Date(),
      );
      if (zones !== null) app.log.info({ greenZones: zones }, 'green zones seeded');
      const fixed = await applyTextFixes(
        store,
        UK_FIXES_GREEN_ZONES,
        new Date(),
        UK_FIXES_GREEN_ZONES_ID,
      );
      if (fixed) app.log.info({ fixed }, 'ukrainian text fixes applied');
      const zonesEn = await backfillTranslations(
        store,
        EN_GREEN_ZONES_CONTENT,
        new Date(),
        EN_GREEN_ZONES_BACKFILL_ID,
      );
      if (zonesEn) app.log.info({ translated: zonesEn }, 'green zones english texts backfilled');
      // После перевода: правки 082 касаются и английских текстов.
      const fixed2 = await applyTextFixes(
        store,
        FIXES_2_GREEN_ZONES,
        new Date(),
        FIXES_2_GREEN_ZONES_ID,
      );
      if (fixed2) app.log.info({ fixed: fixed2 }, 'green zone text fixes applied');
      const points = await applyMapPoints(
        store,
        MAP_POINTS_GREEN_ZONES,
        new Date(),
        MAP_POINTS_GREEN_ZONES_ID,
      );
      if (points) app.log.info({ points }, 'green zone map points applied');
    } catch (err) {
      const delay = RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)] ?? 60_000;
      app.log.warn({ err, retryInMs: delay }, 'database preparation failed, will retry');
      setTimeout(() => void prepareDb(attempt + 1), delay).unref();
    }
  };

  const shutdown = async (signal: string): Promise<void> => {
    app.log.info({ signal }, 'shutting down');
    await app.close();
    await store.close();
    process.exit(0);
  };
  process.once('SIGTERM', () => void shutdown('SIGTERM'));
  process.once('SIGINT', () => void shutdown('SIGINT'));

  await app.listen({ host: config.host, port: config.port });
  if (!adminAssets) app.log.warn({ adminDir }, 'admin interface is not built');
  warn = (m) => app.log.warn({ github: m }, 'github request failed');
  if (!config.publish.githubToken) app.log.warn('publishing is not configured: no GitHub token');
  else if (!looksLikeGitHubToken(config.publish.githubToken)) {
    app.log.warn('GITHUB_DISPATCH_TOKEN does not look like a GitHub token (github_pat_…)');
  }
  if (!config.publish.exportToken) app.log.warn('export is closed: no export token');
  void prepareDb();
}

void main();
