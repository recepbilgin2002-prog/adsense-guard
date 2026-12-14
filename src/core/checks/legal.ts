import type { AuditContext, Check, CheckResult, LegalDef } from '../types.js';
import { findLegal, result, skip } from './helpers.js';

function legalCheck(opts: {
  kind: 'privacy' | 'about' | 'contact' | 'cookie';
  id: string;
  weight: number;
  blocker?: boolean;
  pick: (ctx: AuditContext) => LegalDef;
  nameTr: string;
  nameEn: string;
  fixTr: string;
  fixEn: string;
  /** Status used when the page is missing. Optional pages only warn. */
  missing?: 'fail' | 'warn';
}): Check {
  return {
    id: opts.id,
    category: 'legal',
    weight: opts.weight,
    blocker: opts.blocker,
    async run(ctx): Promise<CheckResult> {
      const t = ctx.t;
      if (!ctx.home) return skip(t('Ana sayfa alınamadı, kontrol atlandı', 'Home page unavailable, check skipped'));
      const found = await findLegal(ctx, opts.pick(ctx));
      const name = t(opts.nameTr, opts.nameEn);
      if (!found) {
        return result(
          opts.missing ?? 'fail',
          0,
          t(`${name} bulunamadı`, `${name} not found`),
          t(opts.fixTr, opts.fixEn),
        );
      }
      const minWords = ctx.rules.legal.minWords[opts.kind];
      if (found.words < minWords) {
        return result(
          'warn',
          0.5,
          t(
            `${name} bulundu ama çok kısa (${found.words} kelime)`,
            `${name} found but very short (${found.words} words)`,
          ),
          t(
            `${name} sayfasını en az ${minWords} kelimelik gerçek içerikle zenginleştirin`,
            `Expand the ${name} page to at least ${minWords} words of real content`,
          ),
          [found.url],
        );
      }
      return result('pass', 1, t(`${name} mevcut`, `${name} present`), undefined, [found.url]);
    },
  };
}

export const legalChecks: Check[] = [
  legalCheck({
    kind: 'privacy',
    id: 'legal-privacy',
    weight: 5,
    blocker: true,
    pick: (c) => c.rules.legal.privacy,
    nameTr: 'Gizlilik politikası',
    nameEn: 'Privacy policy',
    fixTr: 'Reklam/çerez kullanımını ve Google AdSense\'i açıklayan bir Gizlilik Politikası sayfası ekleyin ve menüden/footer\'dan linkleyin',
    fixEn: 'Add a Privacy Policy page that explains cookie/ad usage including Google AdSense, and link it from the footer',
  }),
  legalCheck({
    kind: 'about',
    id: 'legal-about',
    weight: 3,
    pick: (c) => c.rules.legal.about,
    nameTr: 'Hakkımızda sayfası',
    nameEn: 'About page',
    fixTr: 'Siteyi kimin yaptığını ve neden var olduğunu anlatan gerçek bir Hakkımızda sayfası ekleyin',
    fixEn: 'Add a real About page explaining who runs the site and why it exists',
  }),
  legalCheck({
    kind: 'contact',
    id: 'legal-contact',
    weight: 3,
    pick: (c) => c.rules.legal.contact,
    nameTr: 'İletişim sayfası',
    nameEn: 'Contact page',
    fixTr: 'E-posta adresi veya iletişim formu içeren bir İletişim sayfası ekleyin',
    fixEn: 'Add a Contact page with an email address or contact form',
  }),
  legalCheck({
    kind: 'cookie',
    id: 'legal-cookie',
    weight: 2,
    missing: 'warn',
    pick: (c) => c.rules.legal.cookie,
    nameTr: 'Çerez / KVKK sayfası',
    nameEn: 'Cookie / data-protection page',
    fixTr: 'Çerez Politikası veya KVKK aydınlatma metni ekleyin',
    fixEn: 'Add a Cookie Policy or data-protection (GDPR/KVKK) notice',
  }),
];
