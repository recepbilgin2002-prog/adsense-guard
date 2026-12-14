import type { Category, Lang } from '../core/types.js';

export const CATEGORY_LABELS: Record<Category, Record<Lang, string>> = {
  legal: { tr: 'Yasal ve güven sayfaları', en: 'Legal & trust pages' },
  content: { tr: 'İçerik hacmi ve derinliği', en: 'Content volume & depth' },
  technical: { tr: 'Teknik', en: 'Technical' },
  navigation: { tr: 'Gezinme ve UX', en: 'Navigation & UX' },
  performance: { tr: 'Performans', en: 'Performance' },
  consent: { tr: 'Çerez onayı (CMP)', en: 'Consent (CMP)' },
  originality: { tr: 'Özgünlük', en: 'Originality' },
  ai: { tr: 'AI içerik kalitesi', en: 'AI content quality' },
};

export const UI = {
  title: { tr: 'AdSense Hazırlık Raporu', en: 'AdSense Readiness Report' },
  score: { tr: 'Hazırlık skoru', en: 'Readiness score' },
  blockers: { tr: 'Engelleyiciler', en: 'Blockers' },
  categories: { tr: 'Kategoriler', en: 'Categories' },
  topFixes: { tr: 'En çok puan kazandıracak düzeltmeler', en: 'Top fixes by score gain' },
  details: { tr: 'Tüm kontroller', en: 'All checks' },
  pages: { tr: 'taranan sayfa', en: 'pages crawled' },
  capped: {
    tr: 'Engelleyici nedeniyle skor sınırlandı',
    en: 'Score capped because of a blocker',
  },
  skipped: { tr: 'atlandı', en: 'skipped' },
  qualityNotMeasured: {
    tr: 'Uyarı: İçerik KALİTESİ (özgünlük, derinlik, E-E-A-T) ölçülmedi. AdSense reddinin en sık nedeni budur. Bu skor yalnızca otomatik denetlenebilen kontrolleri kapsar; yüksek olması onayı göstermez. İçerik incelemesi için --ai gemini|openai|anthropic ekleyin.',
    en: 'Warning: content QUALITY (originality, depth, E-E-A-T) was NOT measured. It is the most common reason for AdSense rejections. This score only covers automatically checkable items; a high score does not indicate approval. Add --ai gemini|openai|anthropic for a content review.',
  },
  none: { tr: 'Engelleyici yok', en: 'No blockers' },
} as const;

export function ui(key: keyof typeof UI, lang: Lang): string {
  return UI[key][lang];
}
