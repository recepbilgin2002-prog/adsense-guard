import * as cheerio from 'cheerio';
import type { Fetcher } from '../types.js';
import { isHtmlish } from '../util.js';

export interface SitemapResult {
  found: boolean;
  urls: string[];
}

function extractLocs(xml: string): { isIndex: boolean; locs: string[] } {
  const $ = cheerio.load(xml, { xmlMode: true });
  const isIndex = $('sitemapindex').length > 0;
  const locs: string[] = [];
  $('loc').each((_, el) => {
    const v = $(el).text().trim();
    if (v) locs.push(v);
  });
  return { isIndex, locs };
}

export async function loadSitemap(
  fetcher: Fetcher,
  candidates: string[],
  limit: number,
): Promise<SitemapResult> {
  const urls: string[] = [];
  let found = false;
  const seen = new Set<string>();

  for (const candidate of candidates) {
    if (seen.has(candidate)) continue;
    seen.add(candidate);
    const res = await fetcher.get(candidate);
    if (!res.ok || !res.body || isHtmlish(res.body)) continue;
    const parsed = extractLocs(res.body);
    if (parsed.locs.length === 0) continue;
    found = true;

    if (parsed.isIndex) {
      for (const child of parsed.locs.slice(0, 3)) {
        const cr = await fetcher.get(child);
        if (!cr.ok || isHtmlish(cr.body)) continue;
        urls.push(...extractLocs(cr.body).locs);
        if (urls.length >= limit) break;
      }
    } else {
      urls.push(...parsed.locs);
    }
    if (urls.length >= limit) break;
  }
  return { found, urls: urls.slice(0, limit) };
}
