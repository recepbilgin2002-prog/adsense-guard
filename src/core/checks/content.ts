import type { Check } from '../types.js';
import { urlKey } from '../util.js';
import { contentPages, isArchiveUrl, isLegalUrl, result, skip } from './helpers.js';

export const contentChecks: Check[] = [
  {
    id: 'content-page-count',
    category: 'content',
    weight: 3,
    async run(ctx) {
      const t = ctx.t;
      const crawled = contentPages(ctx).length;
      const homeKey = urlKey(ctx.baseUrl.toString());
      const fromSitemap = ctx.sitemapUrls.filter(
        (u) => urlKey(u) !== homeKey && !isLegalUrl(u, ctx) && !isArchiveUrl(u),
      ).length;
      const est = Math.max(crawled, fromSitemap);
      const min = ctx.rules.content.minPages;
      const score = Math.min(1, est / min);
      const msg = t(`Yaklaşık ${est} içerik sayfası (hedef ${min}+)`, `About ${est} content pages (target ${min}+)`);
      const fix = t(
        `Onaydan önce en az ${min} özgün, derinlemesine yazı yayınlayın`,
        `Publish at least ${min} original, in-depth articles before applying`,
      );
      if (est >= min) return result('pass', 1, msg);
      if (est >= Math.ceil(min / 2)) return result('warn', score, msg, fix);
      return result('fail', score, msg, fix);
    },
  },
  {
    id: 'content-avg-words',
    category: 'content',
    weight: 3,
    async run(ctx) {
      const t = ctx.t;
      const pages = contentPages(ctx);
      if (pages.length === 0) {
        return result(
          'fail',
          0,
          t('Taranan içerik sayfası yok', 'No content pages were found'),
          t(
            'İçerik sayfalarının ana sayfadan veya sitemap.xml\'den ulaşılabilir olduğundan emin olun (JS ile render ediliyorsa --render deneyin)',
            'Make sure content pages are reachable from the home page or sitemap.xml (try --render for JS-rendered sites)',
          ),
        );
      }
      const avg = Math.round(pages.reduce((s, p) => s + p.wordCount, 0) / pages.length);
      const min = ctx.rules.content.minAvgWords;
      const msg = t(`Ortalama ${avg} kelime/sayfa (hedef ${min}+)`, `Average ${avg} words/page (target ${min}+)`);
      const fix = t(
        'Yazıları daha derin ve faydalı hale getirin; ince sayfaları birleştirin veya genişletin',
        'Make articles deeper and more useful; merge or expand thin pages',
      );
      const score = Math.min(1, avg / min);
      if (avg >= min) return result('pass', 1, msg);
      if (avg >= min * 0.6) return result('warn', score, msg, fix);
      return result('fail', score, msg, fix);
    },
  },
  {
    id: 'content-thin-ratio',
    category: 'content',
    weight: 3,
    async run(ctx) {
      const t = ctx.t;
      const pages = contentPages(ctx);
      if (pages.length === 0) return skip(t('İçerik sayfası yok', 'No content pages'));
      const thin = pages.filter((p) => p.wordCount < ctx.rules.content.thinWords);
      const ratio = thin.length / pages.length;
      const max = ctx.rules.content.maxThinRatio;
      const pct = Math.round(ratio * 100);
      const msg = t(
        `${thin.length}/${pages.length} sayfa ince içerik (<${ctx.rules.content.thinWords} kelime, %${pct})`,
        `${thin.length}/${pages.length} pages are thin (<${ctx.rules.content.thinWords} words, ${pct}%)`,
      );
      const fix = t(
        'İnce sayfaları genişletin, birleştirin veya yayından kaldırın',
        'Expand, merge or unpublish the thin pages',
      );
      const evidence = thin.slice(0, 8).map((p) => p.url);
      if (ratio <= max) return result('pass', 1, msg, undefined, evidence);
      const score = Math.max(0, 1 - (ratio - max) / (1 - max));
      return result(ratio <= 0.4 ? 'warn' : 'fail', score, msg, fix, evidence);
    },
  },
  {
    id: 'content-dates',
    category: 'content',
    weight: 1,
    async run(ctx) {
      const t = ctx.t;
      const pages = contentPages(ctx);
      if (pages.length === 0) return skip(t('İçerik sayfası yok', 'No content pages'));
      const share = pages.filter((p) => p.hasDate).length / pages.length;
      const msg = t(
        `Sayfaların %${Math.round(share * 100)}'inde yayın tarihi var`,
        `${Math.round(share * 100)}% of pages show a publish date`,
      );
      if (share >= 0.5) return result('pass', 1, msg);
      return result(
        share >= 0.2 ? 'warn' : 'warn',
        Math.min(1, share / 0.5),
        msg,
        t('Yazılara görünür yayın/güncelleme tarihi ekleyin', 'Show publish/update dates on articles'),
      );
    },
  },
];
