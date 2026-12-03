/**
 * `robots.txt` и `sitemap.xml` из собранных страниц (ТЗ 11.4, пп. 1–3; решение 068).
 *
 * Источник — сама разметка, а не второй перечень адресов:
 * - страница в индексе, если у неё нет `<meta name="robots">` с `noindex`
 *   (настройку держит `INDEXING_ENABLED`, исключения — `indexable={false}`);
 * - адрес в `sitemap.xml` — её канонический адрес, абсолютный;
 * - `lastmod` — дата «Оновлено» из подвала: та же дата значимой правки данных,
 *   что видит посетитель (решение 050). `priority` и `changefreq` не выводятся:
 *   Google их не использует.
 * Нет ни одной страницы в индексе — сайт закрыт: запрет обхода, `sitemap.xml` нет.
 */

export interface SitemapEntry {
  loc: string;
  lastmod?: string;
}

export interface SeoFiles {
  robots: string;
  sitemap: string | null;
}

const ROBOTS_CLOSED = [
  '# Сайт закрыт от поисковиков до решения руководства (ТЗ 3.3).',
  'User-agent: *',
  'Disallow: /',
  '',
].join('\n');

function tags(html: string, name: string): string[] {
  return html.match(new RegExp(`<${name}\\b[^>]*>`, 'gi')) ?? [];
}

function attr(tag: string, name: string): string | undefined {
  return new RegExp(`\\s${name}="([^"]*)"`, 'i').exec(tag)?.[1];
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** Запись `sitemap.xml` для страницы или `null`, если страница вне индекса. */
export function sitemapEntry(html: string): SitemapEntry | null {
  const robots = tags(html, 'meta').find((t) => attr(t, 'name')?.toLowerCase() === 'robots');
  if (robots && /noindex/i.test(attr(robots, 'content') ?? '')) return null;
  const canonical = tags(html, 'link').find((t) => attr(t, 'rel') === 'canonical');
  const loc = canonical ? attr(canonical, 'href') : undefined;
  if (!loc) return null;
  const footerAt = html.search(/<footer\b/i);
  const footer = footerAt >= 0 ? html.slice(footerAt) : '';
  const time = tags(footer, 'time')
    .map((t) => attr(t, 'datetime'))
    .find((d) => d !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(d));
  return time ? { loc, lastmod: time } : { loc };
}

export function seoFiles(pages: readonly string[], sitemapUrl: string): SeoFiles {
  const byLoc = new Map<string, SitemapEntry>();
  for (const html of pages) {
    const entry = sitemapEntry(html);
    if (entry) byLoc.set(entry.loc, entry);
  }
  if (byLoc.size === 0) return { robots: ROBOTS_CLOSED, sitemap: null };

  const urls = [...byLoc.values()]
    .sort((a, b) => a.loc.localeCompare(b.loc))
    .map((e) =>
      [
        '  <url>',
        `    <loc>${xmlEscape(e.loc)}</loc>`,
        ...(e.lastmod ? [`    <lastmod>${e.lastmod}</lastmod>`] : []),
        '  </url>',
      ].join('\n'),
    );
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
  const robots = [
    '# Обход разрешён (ТЗ 11.4, решение 068). Вне индекса страницы держит noindex.',
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${sitemapUrl}`,
    '',
  ].join('\n');
  return { robots, sitemap };
}
