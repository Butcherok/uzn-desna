import { describe, expect, it } from 'vitest';
import { seoFiles, sitemapEntry } from './seo-files';

const SITEMAP_URL = 'https://example.org/site/sitemap.xml';

function page(opts: { canonical?: string; robots?: string; updated?: string; bodyTime?: string }) {
  return [
    '<!doctype html><html><head>',
    opts.robots ? `<meta name="robots" content="${opts.robots}">` : '',
    opts.canonical ? `<link rel="canonical" href="${opts.canonical}">` : '',
    '</head><body><main>',
    opts.bodyTime ? `<time datetime="${opts.bodyTime}">x</time>` : '',
    '</main><footer class="f">',
    opts.updated ? `Оновлено <time datetime="${opts.updated}">1 грудня</time>` : '',
    '</footer></body></html>',
  ].join('');
}

describe('sitemapEntry', () => {
  it('takes canonical and footer date of an indexable page', () => {
    const html = page({
      canonical: 'https://example.org/site/a/',
      updated: '2026-11-30',
      bodyTime: '2020-01-01',
    });
    expect(sitemapEntry(html)).toEqual({
      loc: 'https://example.org/site/a/',
      lastmod: '2026-11-30',
    });
  });

  it('skips pages with noindex in any form', () => {
    expect(
      sitemapEntry(page({ canonical: 'https://e.org/', robots: 'noindex, follow' })),
    ).toBeNull();
    expect(
      sitemapEntry(page({ canonical: 'https://e.org/', robots: 'noindex, nofollow' })),
    ).toBeNull();
  });

  it('skips pages without canonical (404)', () => {
    expect(sitemapEntry(page({ updated: '2026-11-30' }))).toBeNull();
  });

  it('omits lastmod when the footer has no date', () => {
    expect(sitemapEntry(page({ canonical: 'https://e.org/', bodyTime: '2026-01-01' }))).toEqual({
      loc: 'https://e.org/',
    });
  });
});

describe('seoFiles', () => {
  it('keeps the site closed when no page is indexable', () => {
    const out = seoFiles(
      [page({ canonical: 'https://e.org/', robots: 'noindex, nofollow' })],
      SITEMAP_URL,
    );
    expect(out.sitemap).toBeNull();
    expect(out.robots).toContain('Disallow: /');
    expect(out.robots).not.toContain('Sitemap:');
  });

  it('lists indexable canonicals once, sorted, escaped, without priority and changefreq', () => {
    const out = seoFiles(
      [
        page({ canonical: 'https://e.org/b/', updated: '2026-11-30' }),
        page({ canonical: 'https://e.org/a/?x=1&y=2', updated: '2026-11-30' }),
        page({ canonical: 'https://e.org/b/', updated: '2026-11-30' }),
        page({ canonical: 'https://e.org/news/', robots: 'noindex, follow' }),
      ],
      SITEMAP_URL,
    );
    expect(out.sitemap).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(out.sitemap?.match(/<loc>/g)).toHaveLength(2);
    expect(out.sitemap).toContain('<loc>https://e.org/a/?x=1&amp;y=2</loc>');
    expect(out.sitemap?.indexOf('/a/')).toBeLessThan(out.sitemap?.indexOf('/b/') ?? 0);
    expect(out.sitemap).not.toContain('/news/');
    expect(out.sitemap).not.toMatch(/priority|changefreq/);
    expect(out.robots).toContain('Allow: /');
    expect(out.robots).not.toContain('Disallow');
    expect(out.robots).toContain(`Sitemap: ${SITEMAP_URL}`);
  });
});
