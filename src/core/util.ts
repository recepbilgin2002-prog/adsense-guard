/** Lowercase, strip diacritics and map Turkish dotless i, so "Gizlilik Politikası" matches "gizlilik politikasi". */
export function norm(s: string): string {
  return s
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ı/g, 'i');
}

export function normalizeUrl(href: string, base: string): string | null {
  try {
    const u = new URL(href, base);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    u.hash = '';
    return u.toString();
  } catch {
    return null;
  }
}

/** Stable key for de-duplicating URLs (no hash, no trailing slash except root). */
export function urlKey(url: string): string {
  try {
    const u = new URL(url);
    u.hash = '';
    let p = u.pathname;
    if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
    return `${u.protocol}//${u.host.toLowerCase()}${p}${u.search}`;
  } catch {
    return url;
  }
}

function stripWww(host: string): string {
  return host.toLowerCase().replace(/^www\./, '');
}

export function sameSite(a: string | URL, b: string | URL): boolean {
  try {
    const ua = typeof a === 'string' ? new URL(a) : a;
    const ub = typeof b === 'string' ? new URL(b) : b;
    return stripWww(ua.hostname) === stripWww(ub.hostname);
  } catch {
    return false;
  }
}

export const ASSET_EXT = /\.(pdf|jpe?g|png|gif|webp|svg|css|js|zip|mp4|mp3|xml|ico|woff2?|txt|json|rss)$/i;
export const ARCHIVE_RE =
  /\/(tag|tags|category|categories|kategori|etiket|page|sayfa|author|yazar|arsiv|archive|search|ara)(\/|$)/i;

export function countWords(text: string): number {
  const m = text.trim().match(/\S+/g);
  return m ? m.length : 0;
}

export function isHtmlish(body: string): boolean {
  return /^\s*<(!doctype|html|head|body)/i.test(body);
}

export async function mapLimit<T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (true) {
      const i = next++;
      if (i >= items.length) return;
      results[i] = await fn(items[i] as T);
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));
  return results;
}
