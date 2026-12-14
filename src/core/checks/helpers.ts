import type { AuditContext, CheckResult, LegalDef, PageData, Status } from '../types.js';
import { ARCHIVE_RE, norm, sameSite, slugScore, urlKey } from '../util.js';
import { parsePage } from '../crawler/page.js';

export function result(
  status: Status,
  score: number,
  message: string,
  fix?: string,
  evidence?: string[],
): CheckResult {
  return { status, score: Math.max(0, Math.min(1, score)), message, fix, evidence };
}

export function skip(message: string): CheckResult {
  return { status: 'skip', score: 0, message };
}

export function isLegalUrl(url: string, ctx: AuditContext): boolean {
  let path = '';
  try {
    path = new URL(url).pathname;
  } catch {
    return false;
  }
  const r = ctx.rules.legal;
  const slugs = [...r.privacy.slugs, ...r.about.slugs, ...r.contact.slugs, ...r.cookie.slugs, ...r.otherSlugs];
  return slugs.some((s) => slugScore(path, norm(s)) > 0);
}

export function isArchiveUrl(url: string): boolean {
  try {
    return ARCHIVE_RE.test(new URL(url).pathname);
  } catch {
    return false;
  }
}

/** Pages that count as real content: not the home page, not legal pages, not tag/category listings. */
export function contentPages(ctx: AuditContext): PageData[] {
  const homeKey = urlKey(ctx.baseUrl.toString());
  return ctx.pages.filter(
    (p) => urlKey(p.url) !== homeKey && !isLegalUrl(p.url, ctx) && !isArchiveUrl(p.url),
  );
}

export interface LegalFound {
  url: string;
  words: number;
}

/** Find a legal page by link (href or anchor text) and, failing that, by probing common slugs. */
export async function findLegal(ctx: AuditContext, def: LegalDef): Promise<LegalFound | null> {
  const slugs = def.slugs.map(norm);
  const keywords = def.keywords.map(norm);

  // Candidate -> match quality. A URL whose last segment is the slug beats a loose text match.
  const candidates = new Map<string, number>();
  const add = (u: string, quality: number) => {
    const key = urlKey(u);
    const prev = candidates.get(key) ?? 0;
    if (quality > prev) candidates.set(key, quality);
    if (!urls.has(key)) urls.set(key, u);
  };
  const urls = new Map<string, string>();

  for (const l of ctx.pages.flatMap((p) => p.links)) {
    if (!sameSite(l.href, ctx.baseUrl)) continue;
    let path = '';
    try {
      path = new URL(l.href).pathname;
    } catch {
      continue;
    }
    const hrefQuality = Math.max(0, ...slugs.map((s) => slugScore(path, s)));
    const text = norm(l.text);
    // Link text must be about as short as the keyword itself ("Hakkımızda"), never a whole article title.
    const textHit = keywords.some((k) => text.length > 0 && text.length <= k.length + 12 && text.includes(k));
    if (hrefQuality > 0) add(l.href, hrefQuality + 1);
    else if (textHit) add(l.href, 1);
  }
  if (candidates.size === 0) {
    for (const s of def.slugs.slice(0, 6)) add(`${ctx.baseUrl.origin}/${s}`, 1);
  }

  const ranked = [...candidates.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
  let best: (LegalFound & { quality: number }) | null = null;
  for (const [key, quality] of ranked) {
    const url = urls.get(key)!;
    const known = ctx.pages.find((p) => urlKey(p.url) === key);
    let words = 0;
    if (known) {
      if (known.status >= 400) continue;
      words = known.wordCount;
    } else {
      const res = await ctx.fetchText(url);
      if (!res.ok || !res.body) continue;
      words = parsePage(res.body, res.finalUrl || url, res.status).wordCount;
    }
    if (!best || quality > best.quality || (quality === best.quality && words > best.words)) {
      best = { url, words, quality };
    }
  }
  return best ? { url: best.url, words: best.words } : null;
}
