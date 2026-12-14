import * as cheerio from 'cheerio';
import type { LinkInfo, PageData } from '../types.js';
import { countWords, normalizeUrl } from '../util.js';

const DATE_RE = /\b(\d{1,2}[./]\d{1,2}[./]\d{4}|\d{4}-\d{2}-\d{2})\b/;

export function parsePage(html: string, url: string, status: number): PageData {
  const $ = cheerio.load(html);

  const links: LinkInfo[] = [];
  $('a[href]').each((_, el) => {
    const raw = $(el).attr('href');
    if (!raw) return;
    const href = normalizeUrl(raw, url);
    if (!href) return;
    links.push({ href, text: $(el).text().replace(/\s+/g, ' ').trim() });
  });

  const navLinkCount = $('nav a[href], header a[href]').length;
  const h1Count = $('h1').length;
  const title = $('title').first().text().replace(/\s+/g, ' ').trim();
  const metaDescription = ($('meta[name="description"]').attr('content') ?? '').trim();
  const canonical = $('link[rel="canonical"]').attr('href')?.trim() || null;
  const viewport = $('meta[name="viewport"]').length > 0;
  const htmlLang = ($('html').attr('lang') ?? '').trim().toLowerCase();

  const bodyText = $('body').text();
  const hasDate =
    $('time[datetime]').length > 0 ||
    $('meta[property="article:published_time"], meta[itemprop="datePublished"], [itemprop="datePublished"]').length >
      0 ||
    DATE_RE.test(bodyText.slice(0, 20_000));

  $('script, style, noscript, svg, nav, header, footer, aside, form').remove();
  const main = $('main, article').first();
  const root = main.length && main.text().trim() ? main : $('body');
  const text = root.text().replace(/\s+/g, ' ').trim();

  return {
    url,
    status,
    title,
    metaDescription,
    canonical,
    viewport,
    h1Count,
    text,
    wordCount: countWords(text),
    links,
    navLinkCount,
    hasDate,
    htmlLang,
    html,
  };
}
