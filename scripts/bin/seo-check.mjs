/**
 * Шаг `seo:check` (ТЗ 11.4, решение 039): метаданные собранных страниц
 * сверяются с правилами ТЗ. До шага превышения длины `description` проходили
 * приёмку незамеченными: проверять было нечем.
 *
 * Правила:
 * 1. `title` — один, не длиннее 60 знаков; `description` — одно, до 160 знаков.
 *    Знаки считаются по кодовым точкам, а не по байтам UTF-8.
 * 2. `title` и `description` не повторяются на разных страницах.
 * 3. `og:title` и `og:description` совпадают с `title` и `description`.
 * 4. Канонический адрес — один, абсолютный, `https`, со слешем в конце, и
 *    совпадает с `og:url`. У 404 нет ни канонического адреса, ни `og:url`:
 *    GitHub Pages отдаёт её на любой адрес.
 * 5. Пока `INDEXING_ENABLED` в `site/src/config/site.ts` равен `false`, на
 *    каждой странице `noindex, nofollow` (ТЗ 3.3). После снятия закрытия
 *    `noindex` остаётся у 404 и у всех страниц «Новин».
 * 6. `application/ld+json` разбирается как JSON; на главной он есть.
 * 7. `robots.txt` и `sitemap.xml` (ТЗ 11.4, пп. 2–3; решение 068). Сайт закрыт —
 *    `Disallow: /`, `sitemap.xml` нет. Открыт — обход разрешён, строка `Sitemap:`
 *    с абсолютным адресом, в `sitemap.xml` ровно канонические адреса страниц в
 *    индексе, без `priority` и `changefreq`.
 */
import { access, readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

const DIST = 'site/dist';
const CONFIG = 'site/src/config/site.ts';
const TITLE_MAX = 60;
const DESCRIPTION_MAX = 160;
/** Страницы вне индекса и после снятия закрытия (решения 039, 040, 068) */
const NOT_INDEXABLE = new Set([
  '404.html',
  'news/index.html',
  'en/news/index.html',
  'admin/index.html',
]);
/** Страницы «Новин» после первой (решение 055), обе языковые версии */
const NEWS_PAGE = /^(en\/)?news\/\d+\/index\.html$/;

async function htmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await htmlFiles(full)));
    else if (entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", apos: "'" };
const decode = (text) =>
  text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&(amp|lt|gt|quot|#39|apos);/g, (_, name) => ENTITIES[name]);

function attrs(tag) {
  const result = {};
  for (const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    result[m[1].toLowerCase()] = decode(m[2] ?? m[3] ?? '');
  }
  return result;
}

const length = (text) => [...text].length;

function inspect(html) {
  const head = html.slice(0, html.indexOf('</head>') + 1 || html.length);
  const titles = [...head.matchAll(/<title>([\s\S]*?)<\/title>/g)].map((m) => decode(m[1]));
  const metas = [...head.matchAll(/<meta\s[^>]*>/g)].map((m) => attrs(m[0]));
  const links = [...head.matchAll(/<link\s[^>]*>/g)].map((m) => attrs(m[0]));
  const named = (name) => metas.filter((m) => m.name === name).map((m) => m.content);
  const prop = (name) => metas.filter((m) => m.property === name).map((m) => m.content);
  const jsonLd = [
    ...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g),
  ].map((m) => m[1]);
  return {
    titles,
    descriptions: named('description'),
    robots: named('robots'),
    ogTitle: prop('og:title'),
    ogDescription: prop('og:description'),
    ogUrl: prop('og:url'),
    canonicals: links.filter((l) => l.rel === 'canonical').map((l) => l.href),
    jsonLd,
  };
}

const config = await readFile(CONFIG, 'utf8');
const flag = /export const INDEXING_ENABLED\s*=\s*(true|false)/.exec(config);
if (!flag) {
  console.error(`seo:check: в ${CONFIG} не найдена строка INDEXING_ENABLED`);
  process.exit(1);
}
const indexing = flag[1] === 'true';

const errors = [];
const seenTitles = new Map();
const seenDescriptions = new Map();
/** Канонические адреса страниц в индексе — сверяются с `sitemap.xml` */
const indexed = new Set();
const files = (await htmlFiles(DIST)).sort();
if (files.length === 0) {
  console.error(`seo:check: в ${DIST} нет страниц — сначала npm run build`);
  process.exit(1);
}

for (const file of files) {
  const page = relative(DIST, file).split(sep).join('/');
  const fail = (message) => errors.push(`${page}: ${message}`);
  const m = inspect(await readFile(file, 'utf8'));

  if (m.titles.length !== 1) fail(`title: ${m.titles.length} шт., нужен один`);
  const title = m.titles[0] ?? '';
  if (length(title) > TITLE_MAX) fail(`title ${length(title)} знаков > ${TITLE_MAX}: «${title}»`);

  if (m.descriptions.length !== 1) fail(`description: ${m.descriptions.length} шт., нужно одно`);
  const description = m.descriptions[0] ?? '';
  if (length(description) > DESCRIPTION_MAX) {
    fail(`description ${length(description)} знаков > ${DESCRIPTION_MAX}`);
  }
  if (description === title) fail('description повторяет title');

  for (const [seen, value, what] of [
    [seenTitles, title, 'title'],
    [seenDescriptions, description, 'description'],
  ]) {
    if (seen.has(value)) fail(`${what} совпадает с ${seen.get(value)}`);
    else seen.set(value, page);
  }

  if (m.ogTitle.length !== 1 || m.ogTitle[0] !== title) fail('og:title не равен title');
  if (m.ogDescription.length !== 1 || m.ogDescription[0] !== description) {
    fail('og:description не равен description');
  }

  if (page === '404.html') {
    if (m.canonicals.length > 0) fail('у 404 не должно быть canonical');
    if (m.ogUrl.length > 0) fail('у 404 не должно быть og:url');
  } else {
    if (m.canonicals.length !== 1) fail(`canonical: ${m.canonicals.length} шт., нужен один`);
    const canonical = m.canonicals[0] ?? '';
    if (!/^https:\/\/[^/]+\/.*\/$|^https:\/\/[^/]+\/$/.test(canonical)) {
      fail(`canonical не абсолютный https со слешем: ${canonical}`);
    }
    if (m.ogUrl.length !== 1 || m.ogUrl[0] !== canonical) fail('og:url не равен canonical');
  }

  const robots = m.robots[0];
  if (m.robots.length > 1) fail('robots meta больше одной');
  if (!indexing) {
    if (robots !== 'noindex, nofollow') fail(`сайт закрыт, а robots = ${robots ?? 'нет'}`);
  } else if (NOT_INDEXABLE.has(page) || NEWS_PAGE.test(page)) {
    if (!robots?.includes('noindex')) fail('страница вне индекса без noindex');
  } else if (robots?.includes('noindex')) {
    fail('индексация включена, а у страницы noindex');
  } else if (m.canonicals[0]) {
    indexed.add(m.canonicals[0]);
  }

  for (const block of m.jsonLd) {
    try {
      JSON.parse(block);
    } catch (err) {
      fail(`application/ld+json не разбирается: ${err.message}`);
    }
  }
  if (page === 'index.html' && m.jsonLd.length === 0) fail('на главной нет разметки организации');
}

const robotsTxt = await readFile(join(DIST, 'robots.txt'), 'utf8').catch(() => null);
const sitemapPath = join(DIST, 'sitemap.xml');
const hasSitemap = await access(sitemapPath).then(
  () => true,
  () => false,
);
if (robotsTxt === null) errors.push('robots.txt: нет в сборке');
else if (!indexing) {
  if (!/^Disallow: \/$/m.test(robotsTxt)) errors.push('robots.txt: сайт закрыт, а Disallow: / нет');
  if (hasSitemap) errors.push('sitemap.xml: сайт закрыт, а файл есть');
} else {
  if (/^Disallow: \/$/m.test(robotsTxt))
    errors.push('robots.txt: индексация включена, а обход запрещён');
  if (!/^Sitemap: https:\/\/\S+\/sitemap\.xml$/m.test(robotsTxt)) {
    errors.push('robots.txt: нет строки Sitemap: с абсолютным адресом');
  }
  if (!hasSitemap) errors.push('sitemap.xml: индексация включена, а файла нет');
  else {
    const xml = await readFile(sitemapPath, 'utf8');
    if (/<priority>|<changefreq>/.test(xml))
      errors.push('sitemap.xml: priority и changefreq не выводятся');
    const locs = [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((x) => x[1].replace(/&amp;/g, '&'));
    const listed = new Set(locs);
    if (listed.size !== locs.length) errors.push('sitemap.xml: адрес повторяется');
    for (const loc of indexed) if (!listed.has(loc)) errors.push(`sitemap.xml: нет ${loc}`);
    for (const loc of listed) if (!indexed.has(loc)) errors.push(`sitemap.xml: лишний ${loc}`);
  }
}

if (errors.length > 0) {
  console.error(`seo:check: ${errors.length} нарушений`);
  for (const e of errors) console.error(`  ${e}`);
  process.exit(1);
}
console.log(
  `seo:check: ${files.length} страниц, нарушений нет (индексация ${indexing ? `включена, в sitemap.xml ${indexed.size}` : 'закрыта'})`,
);
