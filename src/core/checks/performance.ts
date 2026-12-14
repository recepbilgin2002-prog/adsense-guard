import type { Check } from '../types.js';
import { result, skip } from './helpers.js';

const PSI = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';

export const performanceChecks: Check[] = [
  {
    id: 'perf-psi-mobile',
    category: 'performance',
    weight: 10,
    async run(ctx) {
      const t = ctx.t;
      if (!ctx.options.psi) return skip(t('PageSpeed kontrolü kapalı (--psi)', 'PageSpeed check disabled (--psi)'));
      if (!ctx.home) return skip(t('Ana sayfa alınamadı', 'Home page unavailable'));

      const params = new URLSearchParams({
        url: ctx.baseUrl.toString(),
        strategy: 'mobile',
        category: 'performance',
      });
      const key = process.env.PSI_API_KEY;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 90_000);
      try {
        const res = await fetch(`${PSI}?${params}`, {
          signal: ctrl.signal,
          headers: key ? { 'x-goog-api-key': key } : {},
        });
        if (res.status === 429) {
          return skip(
            t(
              'PageSpeed API kota sınırı (PSI_API_KEY ortam değişkeni tanımlayın)',
              'PageSpeed API rate limit hit (set the PSI_API_KEY environment variable)',
            ),
          );
        }
        if (!res.ok) {
          return skip(t(`PageSpeed API hatası (HTTP ${res.status})`, `PageSpeed API error (HTTP ${res.status})`));
        }
        const data = (await res.json()) as any;
        const perf: number | undefined = data?.lighthouseResult?.categories?.performance?.score;
        if (typeof perf !== 'number') return skip(t('PageSpeed sonucu okunamadı', 'Could not read PageSpeed result'));
        const lcp = data?.lighthouseResult?.audits?.['largest-contentful-paint']?.displayValue;
        const cls = data?.lighthouseResult?.audits?.['cumulative-layout-shift']?.displayValue;
        const detail = [lcp ? `LCP ${lcp}` : '', cls ? `CLS ${cls}` : ''].filter(Boolean).join(', ');
        const pct = Math.round(perf * 100);
        const msg = t(
          `Mobil performans skoru ${pct}/100${detail ? ` (${detail})` : ''}`,
          `Mobile performance score ${pct}/100${detail ? ` (${detail})` : ''}`,
        );
        const fix = t(
          'Görselleri sıkıştırın, kullanılmayan JS/CSS\'i azaltın, önbellek ve CDN kullanın',
          'Compress images, cut unused JS/CSS, enable caching and a CDN',
        );
        if (perf >= 0.8) return result('pass', perf, msg);
        return result(perf >= 0.5 ? 'warn' : 'fail', perf, msg, fix);
      } catch {
        return skip(t('PageSpeed API\'ye ulaşılamadı', 'Could not reach the PageSpeed API'));
      } finally {
        clearTimeout(timer);
      }
    },
  },
];
