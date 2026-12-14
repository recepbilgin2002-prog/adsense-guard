import type { AuditContext, CheckResult, LegalDef, PageData, Status } from '../types.js';
import { ARCHIVE_RE, norm, sameSite, urlKey } from '../util.js';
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
  let p = '';
  try {
    p = norm(new URL(url).pathname);
  } catch {
    return false;
  }
  const r = ctx.rules.legal;
  return [r.privacy, r.about, r.contact, r.cookie].some((d) => d.slugs.some((s) => p.includes(norm(s))));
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
  const candidates: string[] = [];
  const add = (u: string) => {
    if (!candidates.includes(u)) candidates.push(u);
  };

  const pool = ctx.pages.flatMap((p) => p.links);
  for (const l of pool) {
    if (!sameSite(l.href, ctx.baseUrl)) continue;
    let path = '';
    try {
      path = norm(new URL(l.href).pathname);
    } catch {
      continue;
    }
    const text = norm(l.text);
    const hrefHit = slugs.some((s) => path.includes(s));
    const textHit = text.length > 0 && text.length < 60 && keywords.some((k) => text.includes(k));
    if (hrefHit || textHit) add(l.href);
  }
  if (candidates.length === 0) {
    for (const s of def.slugs.slice(0, 6)) add(`${ctx.baseUrl.origin}/${s}`);
  }

  let best: LegalFound | null = null;
  for (const url of candidates.slice(0, 4)) {
    const known = ctx.pages.find((p) => urlKey(p.url) === urlKey(url));
    let words = 0;
    if (known) {
      if (known.status >= 400) continue;
      words = known.wordCount;
    } else {
      const res = await ctx.fetchText(url);
      if (!res.ok || !res.body) continue;
      words = parsePage(res.body, res.finalUrl || url, res.status).wordCount;
    }
    if (!best || words > best.words) best = { url, words };
  }
  return best;
}
