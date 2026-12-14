import type { Check } from '../types.js';
import { result, skip } from './helpers.js';

export const consentChecks: Check[] = [
  {
    id: 'consent-cmp',
    category: 'consent',
    weight: 1,
    async run(ctx) {
      const t = ctx.t;
      if (ctx.pages.length === 0) return skip(t('Sayfa taranamadı', 'No pages crawled'));
      const html = ctx.pages.map((p) => p.html.toLowerCase()).join('\n');
      const cmp = ctx.rules.cmpSignatures.find((s) => html.includes(s.toLowerCase()));
      if (cmp) {
        return result('pass', 1, t(`Çerez onay aracı (CMP) algılandı: ${cmp}`, `Consent management platform detected: ${cmp}`));
      }
      const generic = ctx.rules.genericConsentMarkers.find((s) => html.includes(s.toLowerCase()));
      if (generic) {
        return result(
          'warn',
          0.7,
          t('Çerez bildirimi var ama bilinen bir CMP değil', 'Cookie notice found, but not a recognised CMP'),
          t(
            'AEA/Birleşik Krallık/İsviçre trafiği için Google sertifikalı bir CMP kullanın (örn. Google Funding Choices)',
            'For EEA/UK/Swiss traffic use a Google-certified CMP (for example Google Funding Choices)',
          ),
        );
      }
      return result(
        'warn',
        0.3,
        t('Çerez onay aracı (CMP) algılanmadı', 'No consent management platform detected'),
        t(
          'AEA/Birleşik Krallık/İsviçre ziyaretçileri için Google sertifikalı bir CMP ekleyin',
          'Add a Google-certified CMP for visitors from the EEA, UK and Switzerland',
        ),
      );
    },
  },
];
