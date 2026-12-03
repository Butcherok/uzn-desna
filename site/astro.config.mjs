import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import { seoFiles } from './src/domain/seo-files.ts';

/**
 * `robots.txt` и `sitemap.xml` после сборки — из разметки собранных страниц
 * (ТЗ 11.4, пп. 2–3; решение 068): в `sitemap.xml` попадает только то, что
 * страница сама объявила индексируемым.
 */
function seoFilesIntegration() {
  let sitemapUrl = '';
  return {
    name: 'uzn-seo-files',
    hooks: {
      'astro:config:done': ({ config }) => {
        sitemapUrl = new URL(`${config.base.replace(/\/?$/, '/')}sitemap.xml`, config.site).href;
      },
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = (await readdir(root, { recursive: true })).filter((f) => f.endsWith('.html'));
        const pages = await Promise.all(files.map((f) => readFile(join(root, f), 'utf8')));
        const out = seoFiles(pages, sitemapUrl);
        await writeFile(join(root, 'robots.txt'), out.robots);
        if (out.sitemap) await writeFile(join(root, 'sitemap.xml'), out.sitemap);
        const count = out.sitemap ? (out.sitemap.match(/<loc>/g) ?? []).length : 0;
        logger.info(out.sitemap ? `sitemap.xml: ${count} адресов` : 'сайт закрыт: sitemap.xml нет');
      },
    },
  };
}

/**
 * Базовый путь и адрес сайта берутся из переменных окружения (ТЗ 3.2, п. 1):
 * смена адреса не требует правок в коде страниц.
 */
const base = process.env.PUBLIC_BASE_PATH ?? '/uzn-desna';
const site = process.env.PUBLIC_SITE_ORIGIN ?? 'https://butcherok.github.io';

export default defineConfig({
  site,
  base,
  trailingSlash: 'always',
  build: {
    format: 'directory',
    inlineStylesheets: 'never',
  },
  // Интеграция React включается в задаче, где появится первый остров:
  // предпросмотр карточек в админке (ТЗ 9.3). В версии 1 островов нет, а
  // включённая интеграция кладёт в сборку клиентский рантайм React (220 КБ),
  // который ни одна страница не запрашивает. Зависимости уже установлены.
  integrations: [seoFilesIntegration()],
  i18n: {
    defaultLocale: 'uk',
    locales: ['uk', 'en'],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  devToolbar: {
    enabled: false,
  },
  vite: {
    build: {
      // Скрипт страницы — отдельным файлом, а не встроенным в HTML: политика
      // содержимого разрешает только `script-src 'self'` (ТЗ 11.5, п. 5). Astro
      // встраивает скрипты меньше 4 КБ; остальное (картинки) — как прежде.
      assetsInlineLimit: (filePath) => (filePath.endsWith('.js') ? false : undefined),
    },
  },
});
