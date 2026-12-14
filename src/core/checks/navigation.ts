import type { Check } from '../types.js';
import { mapLimit, sameSite, urlKey } from '../util.js';
import { result, skip } from './helpers.js';

const MAX_INTERNAL = 60;
const MAX_EXTERNAL = 20;

export const navigationChecks: Check[] = [
  {
    id: 'nav-menu',
    category: 'navigation',
    weight: 3,
    async run(ctx) {
      const t = ctx.t;
      if (!ctx.home) return skip(t('Ana sayfa alınamadı', 'Home page unavailable'));
      const n = ctx.home.navLinkCount;
      const msg = t(`Ana sayfada ${n} menü bağlantısı var`, `Home page has ${n} navigation links`);
      const fix = t(
        'Kategorilere ve önemli sayfalara giden net bir üst menü ekleyin',
        'Add a clear top menu linking to categories and key pages',
      );
      if (n >= 4) return result('pass', 1, msg);
      if (n >= 2) return result('warn', 0.6, msg, fix);
      return result('fail', 0.1, msg, fix);
    },
  },
  {
    id: 'nav-broken-links',
    category: 'navigation',
    weight: 5,
    async run(ctx) {
      const t = ctx.t;
      if (ctx.pages.length === 0) return skip(t('Sayfa taranamadı', 'No pages crawled'));
      const crawled = new Set(ctx.pages.map((p) => urlKey(p.url)));
      const internal = new Set<string>();
      const external = new Set<string>();
      for (const p of ctx.pages) {
        for (const l of p.links) {
          const key = urlKey(l.href);
          if (crawled.has(key)) continue;
          if (sameSite(l.href, ctx.baseUrl)) {
            if (internal.size < MAX_INTERNAL) internal.add(l.href);
          } else if (external.size < MAX_EXTERNAL) {
            external.add(l.href);
          }
        }
      }
      const targets = [...internal, ...external];
      const statuses = await mapLimit(targets, ctx.options.concurrency, async (u) => ({
        url: u,
        status: await ctx.head(u),
      }));
      // 401/403/429 on external sites usually means bot blocking, not a broken link.
      const broken = statuses.filter(
        (s) => s.status === 0 || s.status === 404 || s.status === 410 || (s.status >= 500 && s.status < 600),
      );
      const checked = statuses.length + crawled.size;
      const msg = t(
        `${broken.length} kırık bağlantı (${checked} bağlantı kontrol edildi)`,
        `${broken.length} broken links (${checked} links checked)`,
      );
      if (broken.length === 0) return result('pass', 1, msg);
      return result(
        broken.length <= 2 ? 'warn' : 'fail',
        Math.max(0, 1 - broken.length / 10),
        msg,
        t('Kırık bağlantıları düzeltin veya kaldırın', 'Fix or remove the broken links'),
        broken.slice(0, 10).map((b) => `${b.url} (${b.status || 'ERR'})`),
      );
    },
  },
  {
    id: 'nav-intrusive-ads',
    category: 'navigation',
    weight: 2,
    async run(ctx) {
      const t = ctx.t;
      if (ctx.pages.length === 0) return skip(t('Sayfa taranamadı', 'No pages crawled'));
      const sigs = ctx.rules.suspiciousScripts;
      const hits = new Set<string>();
      for (const p of ctx.pages) {
        const html = p.html.toLowerCase();
        for (const s of sigs) if (html.includes(s)) hits.add(s);
      }
      if (hits.size === 0) {
        return result('pass', 1, t('Agresif reklam/pop-under betiği bulunmadı', 'No pop-under or aggressive ad scripts found'));
      }
      return result(
        'fail',
        0,
        t('Agresif reklam ağı betikleri bulundu', 'Aggressive ad-network scripts detected'),
        t('Pop-under ve zorla yönlendirme yapan reklam betiklerini kaldırın', 'Remove pop-under and forced-redirect ad scripts'),
        [...hits],
      );
    },
  },
];
