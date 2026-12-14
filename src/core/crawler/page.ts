import * as cheerio from 'cheerio';
import type { LinkInfo, PageData } from '../types.js';
import { countWords, norm, normalizeUrl } from '../util.js';

const DATE_RE = /\b(\d{1,2}[./]\d{1,2}[./]\d{4}|\d{4}-\d{2}-\d{2})\b/;

// Matched against norm()-ed text (lowercase, no diacritics): "20 Ekim 2026", "Oct 5, 2026", "2 saat önce", "3 days ago".
const MONTHS =
  'ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik|' +
  'january|february|march|april|may|june|july|august|september|october|november|december|' +
  'jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec';
const WORD_DATE_RE = new RegExp(
  `\\b\\d{1,2}\\s+(?:${MONTHS})\\.?,?\\s+\\d{4}\\b|\\b(?:${MONTHS})\\.?\\s+\\d{1,2},?\\s+\\d{4}\\b`,
);
const RELATIVE_DATE_RE = /\b\d+\s+(?:dakika|saat|gun|hafta|ay|minutes?|hours?|days?|weeks?|months?)\s+(?:once|ago)\b/;

export function hasDateSignal(text: string): boolean {
  const head = text.slice(0, 20_000);
  if (DATE_RE.test(head)) return true;
  const n = norm(head);
  return WORD_DATE_RE.test(n) || RELATIVE_DATE_RE.test(n);
}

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
    hasDateSignal(bodyText);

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
