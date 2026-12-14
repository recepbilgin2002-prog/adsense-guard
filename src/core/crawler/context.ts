import type { AuditContext, AuditOptions, Fetcher, Lang, PageData, Rules } from '../types.js';
import {
  ARCHIVE_RE,
  ASSET_EXT,
  isHtmlish,
  mapLimit,
  norm,
  sameSite,
  slugScore,
  urlKey,
} from '../util.js';
import { createFetcher, createRenderFetcher } from './fetcher.js';
import { parsePage } from './page.js';
import { isAllowed, parseRobots } from './robots.js';
import { loadSitemap } from './sitemap.js';

export function parseInputUrl(input: string): URL {
  const withProto = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  const u = new URL(withProto);
  u.hash = '';
  return u;
}

function looksLegal(url: string, rules: Rules): boolean {
  let path = '';
  try {
    path = new URL(url).pathname;
  } catch {
    return false;
  }
  const l = rules.legal;
  const slugs = [...l.privacy.slugs, ...l.about.slugs, ...l.contact.slugs, ...l.cookie.slugs, ...l.otherSlugs];
  return slugs.some((s) => slugScore(path, norm(s)) > 0);
}

function detectLang(opt: AuditOptions['lang'], home: PageData | null): Lang {
  if (opt === 'tr' || opt === 'en') return opt;
  if (!home) return 'en';
  if (home.htmlLang.startsWith('tr')) return 'tr';
  if (home.htmlLang.startsWith('en')) return 'en';
  return /[çğıöşüÇĞİÖŞÜ]/.test(home.text.slice(0, 3000)) ? 'tr' : 'en';
}

function plainText(body: string, ok: boolean): string | null {
  if (!ok || !body.trim() || isHtmlish(body)) return null;
  return body;
}

export async function buildContext(
  input: string,
  options: AuditOptions,
  rules: Rules,
): Promise<AuditContext & { close: () => Promise<void> }> {
  const startUrl = parseInputUrl(input);
  const fetcher: Fetcher = options.render
    ? await createRenderFetcher({ timeoutMs: options.timeoutMs })
    : createFetcher({ timeoutMs: options.timeoutMs });

  let baseUrl = startUrl;
  const homeRes = await fetcher.get(startUrl.toString(), { page: true });
  if (homeRes.ok) {
    try {
      baseUrl = new URL(homeRes.finalUrl);
      baseUrl.hash = '';
    } catch {
      /* keep start URL */
    }
  }
  const origin = baseUrl.origin;

  const [robotsRes, adsRes] = await Promise.all([
    fetcher.get(`${origin}/robots.txt`),
    fetcher.get(`${origin}/ads.txt`),
  ]);
  const robotsTxt = plainText(robotsRes.body, robotsRes.ok);
  const adsTxt = plainText(adsRes.body, adsRes.ok);
  const robots = robotsTxt ? parseRobots(robotsTxt) : null;

  const home =
    homeRes.ok && homeRes.body && /html/i.test(homeRes.contentType || 'text/html')
      ? parsePage(homeRes.body, baseUrl.toString(), homeRes.status)
      : null;

  const sitemapCandidates = [...(robots?.sitemaps ?? []), `${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`];
  const sitemap = await loadSitemap(fetcher, sitemapCandidates, Math.max(options.maxPages * 5, 100));
  const sitemapUrls = sitemap.urls.filter((u) => sameSite(u, baseUrl));

  // Pick the pages to crawl: legal-looking links first, then sitemap, then other internal links.
  const homeKey = urlKey(baseUrl.toString());
  const seen = new Set<string>([homeKey]);
  const queue: string[] = [];
  const push = (u: string) => {
    if (!sameSite(u, baseUrl)) return;
    const key = urlKey(u);
    if (seen.has(key)) return;
    let path = '/';
    try {
      path = new URL(u).pathname;
    } catch {
      return;
    }
    if (ASSET_EXT.test(path)) return;
    if (robots && !isAllowed(robots, 'adsense-guard', path)) return;
    seen.add(key);
    queue.push(u);
  };
  const homeInternal = (home?.links ?? []).map((l) => l.href).filter((h) => sameSite(h, baseUrl));
  homeInternal.filter((u) => looksLegal(u, rules)).forEach(push);
  sitemapUrls.forEach(push);
  homeInternal.forEach(push);

  const pages: PageData[] = home ? [home] : [];
  const toFetch = queue.slice(0, Math.max(0, options.maxPages - 1));
  const fetched = await mapLimit(toFetch, options.concurrency, async (u) => {
    const r = await fetcher.get(u, { page: true });
    if (!r.ok || !r.body || !/html/i.test(r.contentType || 'text/html')) return null;
    return parsePage(r.body, r.finalUrl || u, r.status);
  });
  for (const p of fetched) if (p) pages.push(p);

  const lang = detectLang(options.lang, home);
  const t = (tr: string, en: string) => (lang === 'tr' ? tr : en);

  return {
    baseUrl,
    home,
    pages,
    robotsTxt,
    adsTxt,
    sitemapUrls,
    sitemapFound: sitemap.found,
    rules,
    options,
    lang,
    t,
    fetchText: (url) => fetcher.get(url, { page: true }),
    head: (url) => fetcher.head(url),
    close: () => fetcher.close(),
  };
}
