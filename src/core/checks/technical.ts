import type { AuditContext, Check } from '../types.js';
import { isAllowed, parseRobots } from '../crawler/robots.js';
import { norm } from '../util.js';
import { result, skip } from './helpers.js';

function isLocal(ctx: AuditContext): boolean {
  const h = ctx.baseUrl.hostname;
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h.endsWith('.localhost');
}

const noHome = (ctx: AuditContext) =>
  skip(ctx.t('Ana sayfa alınamadı, kontrol atlandı', 'Home page unavailable, check skipped'));

export const technicalChecks: Check[] = [
  {
    id: 'tech-home-reachable',
    category: 'technical',
    weight: 2,
    blocker: true,
    async run(ctx) {
      const t = ctx.t;
      if (ctx.home && ctx.home.status < 400) {
        return result('pass', 1, t('Ana sayfa erişilebilir', 'Home page is reachable'));
      }
      return result(
        'fail',
        0,
        t('Ana sayfaya ulaşılamadı veya HTML dönmedi', 'Home page is unreachable or did not return HTML'),
        t(
          'URL\'yi, DNS\'i ve sunucuyu kontrol edin (botları engelleyen güvenlik duvarı olabilir)',
          'Check the URL, DNS and server (a firewall may be blocking bots)',
        ),
      );
    },
  },
  {
    id: 'tech-https',
    category: 'technical',
    weight: 2,
    blocker: true,
    async run(ctx) {
      const t = ctx.t;
      if (ctx.baseUrl.protocol === 'https:') return result('pass', 1, t('Site HTTPS kullanıyor', 'Site uses HTTPS'));
      if (isLocal(ctx)) {
        return result('warn', 0.8, t('Yerel geliştirme adresi (HTTP)', 'Local development address (HTTP)'));
      }
      return result(
        'fail',
        0,
        t('Site HTTPS kullanmıyor', 'Site is not served over HTTPS'),
        t('SSL sertifikası kurun ve HTTP\'yi HTTPS\'e yönlendirin', 'Install an SSL certificate and redirect HTTP to HTTPS'),
      );
    },
  },
  {
    id: 'tech-robots-allows',
    category: 'technical',
    weight: 2,
    blocker: true,
    async run(ctx) {
      const t = ctx.t;
      if (!ctx.robotsTxt) {
        return result(
          'warn',
          0.8,
          t('robots.txt bulunamadı (her şey taranabilir)', 'No robots.txt found (everything is crawlable)'),
          t('Bir robots.txt ve sitemap satırı ekleyin', 'Add a robots.txt with a Sitemap line'),
        );
      }
      const robots = parseRobots(ctx.robotsTxt);
      const adsBlocked = !isAllowed(robots, 'Mediapartners-Google', '/', false);
      const googleBlocked = !isAllowed(robots, 'Googlebot', '/', true);
      if (adsBlocked) {
        return result(
          'fail',
          0,
          t('robots.txt Mediapartners-Google\'ı engelliyor', 'robots.txt blocks Mediapartners-Google'),
          t(
            'AdSense tarayıcısına izin verin: "User-agent: Mediapartners-Google" altında "Disallow:" boş olmalı',
            'Allow the AdSense crawler: use an empty "Disallow:" under "User-agent: Mediapartners-Google"',
          ),
        );
      }
      if (googleBlocked) {
        return result(
          'fail',
          0,
          t('robots.txt Googlebot\'u tüm siteden engelliyor', 'robots.txt blocks Googlebot from the whole site'),
          t('Ana dizin için Disallow: / kuralını kaldırın', 'Remove the site-wide Disallow: / rule'),
        );
      }
      return result('pass', 1, t('robots.txt Google tarayıcılarına izin veriyor', 'robots.txt allows Google crawlers'));
    },
  },
  {
    id: 'tech-not-under-construction',
    category: 'technical',
    weight: 2,
    blocker: true,
    async run(ctx) {
      const t = ctx.t;
      if (!ctx.home) return noHome(ctx);
      const text = norm(`${ctx.home.title} ${ctx.home.text}`);
      const hit = ctx.rules.underConstruction.some((p) => text.includes(norm(p)));
      if (hit && ctx.home.wordCount < 250) {
        return result(
          'fail',
          0,
          t('Ana sayfa "yapım aşamasında" gibi görünüyor', 'Home page looks like a "coming soon" placeholder'),
          t('Siteyi gerçek içerikle yayına alın, ardından başvurun', 'Launch the site with real content before applying'),
        );
      }
      return result('pass', 1, t('Yer tutucu sayfa değil', 'Not a placeholder page'));
    },
  },
  {
    id: 'tech-title-description',
    category: 'technical',
    weight: 2,
    async run(ctx) {
      const t = ctx.t;
      if (ctx.pages.length === 0) return noHome(ctx);
      const r = ctx.rules.technical;
      const bad = ctx.pages.filter(
        (p) =>
          p.title.length < r.titleMin ||
          p.title.length > r.titleMax ||
          p.metaDescription.length < r.descMin ||
          p.metaDescription.length > r.descMax,
      );
      const ok = ctx.pages.length - bad.length;
      const share = ok / ctx.pages.length;
      const msg = t(
        `${ok}/${ctx.pages.length} sayfada uygun title ve meta description var`,
        `${ok}/${ctx.pages.length} pages have a well-sized title and meta description`,
      );
      if (share >= 0.9) return result('pass', 1, msg);
      return result(
        share >= 0.6 ? 'warn' : 'fail',
        share,
        msg,
        t(
          `Her sayfaya benzersiz title (${r.titleMin}-${r.titleMax} karakter) ve description (${r.descMin}-${r.descMax}) ekleyin`,
          `Give each page a unique title (${r.titleMin}-${r.titleMax} chars) and description (${r.descMin}-${r.descMax})`,
        ),
        bad.slice(0, 8).map((p) => p.url),
      );
    },
  },
  {
    id: 'tech-viewport',
    category: 'technical',
    weight: 1,
    async run(ctx) {
      const t = ctx.t;
      if (!ctx.home) return noHome(ctx);
      if (ctx.home.viewport) return result('pass', 1, t('Viewport meta etiketi var', 'Viewport meta tag present'));
      return result(
        'fail',
        0,
        t('Viewport meta etiketi yok (mobil uyumsuz olabilir)', 'No viewport meta tag (may not be mobile friendly)'),
        t('<meta name="viewport" content="width=device-width, initial-scale=1"> ekleyin', 'Add <meta name="viewport" content="width=device-width, initial-scale=1">'),
      );
    },
  },
  {
    id: 'tech-canonical',
    category: 'technical',
    weight: 1,
    async run(ctx) {
      const t = ctx.t;
      if (ctx.pages.length === 0) return noHome(ctx);
      const share = ctx.pages.filter((p) => p.canonical).length / ctx.pages.length;
      const msg = t(
        `Sayfaların %${Math.round(share * 100)}'inde canonical var`,
        `${Math.round(share * 100)}% of pages declare a canonical URL`,
      );
      if (share >= 0.8) return result('pass', 1, msg);
      return result('warn', share, msg, t('Sayfalara canonical link ekleyin', 'Add canonical links to your pages'));
    },
  },
  {
    id: 'tech-h1',
    category: 'technical',
    weight: 1,
    async run(ctx) {
      const t = ctx.t;
      if (ctx.pages.length === 0) return noHome(ctx);
      const share = ctx.pages.filter((p) => p.h1Count === 1).length / ctx.pages.length;
      const msg = t(
        `Sayfaların %${Math.round(share * 100)}'inde tam bir H1 var`,
        `${Math.round(share * 100)}% of pages have exactly one H1`,
      );
      if (share >= 0.8) return result('pass', 1, msg);
      return result('warn', share, msg, t('Her sayfada tek bir H1 başlığı kullanın', 'Use exactly one H1 heading per page'));
    },
  },
  {
    id: 'tech-sitemap',
    category: 'technical',
    weight: 2,
    async run(ctx) {
      const t = ctx.t;
      if (ctx.sitemapFound && ctx.sitemapUrls.length > 0) {
        return result('pass', 1, t(`Sitemap bulundu (${ctx.sitemapUrls.length} URL)`, `Sitemap found (${ctx.sitemapUrls.length} URLs)`));
      }
      return result(
        'warn',
        0.4,
        t('sitemap.xml bulunamadı', 'No sitemap.xml found'),
        t('sitemap.xml oluşturun ve robots.txt\'e "Sitemap:" satırı ekleyin', 'Create a sitemap.xml and reference it in robots.txt'),
      );
    },
  },
  {
    id: 'tech-ads-txt',
    category: 'technical',
    weight: 1,
    async run(ctx) {
      const t = ctx.t;
      if (!ctx.adsTxt) {
        return result(
          'warn',
          0.7,
          t('ads.txt yok (onaydan sonra gerekli)', 'No ads.txt (needed after approval)'),
          t('Onaydan sonra AdSense\'in verdiği satırla /ads.txt yayınlayın', 'After approval, publish /ads.txt with the line AdSense gives you'),
        );
      }
      const valid = ctx.adsTxt
        .split(/\r?\n/)
        .map((l) => l.replace(/#.*/, '').trim())
        .filter(Boolean)
        .some((l) => /^[^,\s]+\s*,\s*[^,\s]+\s*,\s*(direct|reseller)\b/i.test(l));
      return valid
        ? result('pass', 1, t('ads.txt geçerli görünüyor', 'ads.txt looks valid'))
        : result('warn', 0.5, t('ads.txt biçimi hatalı olabilir', 'ads.txt format may be invalid'), t('Satırlar "alan_adı, yayıncı_id, DIRECT, id" biçiminde olmalı', 'Lines must look like "domain, publisher-id, DIRECT, id"'));
    },
  },
];
