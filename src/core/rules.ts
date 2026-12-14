import type { DeepPartial, Rules } from './types.js';

/**
 * Default rule pack. Turkish and English slugs/keywords are merged on purpose so one run
 * works for both. Everything here can be overridden with `--rules my-rules.json`.
 * Slugs and keywords are matched after normalisation (lowercase, no diacritics).
 */
export const defaultRules: Rules = {
  legal: {
    privacy: {
      slugs: ['gizlilik', 'privacy', 'kvkk', 'aydinlatma'],
      keywords: ['gizlilik politikasi', 'gizlilik', 'privacy policy', 'privacy', 'kvkk', 'aydinlatma metni'],
    },
    about: {
      slugs: ['hakkimizda', 'about', 'about-us', 'biz-kimiz'],
      keywords: ['hakkimizda', 'biz kimiz', 'about us', 'about'],
    },
    contact: {
      slugs: ['iletisim', 'contact', 'bize-ulasin'],
      keywords: ['iletisim', 'bize ulasin', 'contact us', 'contact'],
    },
    cookie: {
      slugs: ['cerez', 'cookie', 'kvkk', 'gdpr'],
      keywords: ['cerez politikasi', 'cerez', 'cookie policy', 'cookies', 'kvkk', 'gdpr'],
    },
    otherSlugs: [
      'kullanim-kosullari',
      'kullanim-sartlari',
      'terms',
      'terms-and-conditions',
      'terms-of-service',
      'sartlar',
      'sozlesme',
      'sorumluluk-reddi',
      'disclaimer',
    ],
    minWords: { privacy: 150, about: 120, contact: 40, cookie: 100 },
  },
  content: {
    minPages: 15,
    minAvgWords: 500,
    thinWords: 300,
    maxThinRatio: 0.2,
  },
  technical: {
    titleMin: 15,
    titleMax: 70,
    descMin: 50,
    descMax: 170,
  },
  underConstruction: [
    'coming soon',
    'under construction',
    'yapim asamasinda',
    'cok yakinda',
    'site bakimda',
    'yakinda hizmetinizde',
  ],
  suspiciousScripts: [
    'popunder',
    'pop-under',
    'popads',
    'propellerads',
    'adcash.com',
    'exoclick',
    'clickadu',
    'juicyads',
  ],
  cmpSignatures: [
    'fundingchoicesmessages.google.com',
    'cookiebot.com',
    'consent.cookiebot',
    'complianz',
    'didomi',
    'usercentrics',
    'onetrust',
    'cookielaw.org',
    'quantcast',
    'termly.io',
    'iubenda',
    'cookieyes',
    'osano',
    'trustarc',
  ],
  genericConsentMarkers: ['cookie-consent', 'cookieconsent', 'cc-window', 'cookie-notice', 'cookie-banner', 'gdpr'],
  weights: {
    legal: 20,
    content: 25,
    technical: 15,
    navigation: 10,
    performance: 10,
    consent: 5,
    originality: 5,
    ai: 10,
  },
  blockerCap: 40,
  shingleThreshold: 0.5,
};

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function merge(base: unknown, over: unknown): unknown {
  if (over === undefined) return base;
  if (isPlainObject(base) && isPlainObject(over)) {
    const out: Record<string, unknown> = { ...base };
    for (const k of Object.keys(over)) out[k] = merge(base[k], over[k]);
    return out;
  }
  return over;
}

export function mergeRules(base: Rules, override?: DeepPartial<Rules>): Rules {
  if (!override) return base;
  return merge(base, override) as Rules;
}
