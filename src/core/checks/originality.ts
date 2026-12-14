import type { Check } from '../types.js';
import { norm } from '../util.js';
import { contentPages, result, skip } from './helpers.js';

const SHINGLE = 5;
const MAX_SHINGLES = 3000;

function shingles(text: string): Set<string> {
  const words = norm(text).split(/[^a-z0-9]+/).filter(Boolean);
  const set = new Set<string>();
  for (let i = 0; i + SHINGLE <= words.length && set.size < MAX_SHINGLES; i++) {
    set.add(words.slice(i, i + SHINGLE).join(' '));
  }
  return set;
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  const [small, big] = a.size <= b.size ? [a, b] : [b, a];
  for (const s of small) if (big.has(s)) inter++;
  return inter / (a.size + b.size - inter);
}

export const originalityChecks: Check[] = [
  {
    id: 'orig-duplicates',
    category: 'originality',
    weight: 1,
    async run(ctx) {
      const t = ctx.t;
      const pages = contentPages(ctx).filter((p) => p.wordCount >= 100);
      if (pages.length < 2) return skip(t('Karşılaştırmak için yeterli sayfa yok', 'Not enough pages to compare'));
      const sets = pages.map((p) => shingles(p.text));
      const dupes: string[] = [];
      const flagged = new Set<number>();
      for (let i = 0; i < pages.length; i++) {
        for (let j = i + 1; j < pages.length; j++) {
          const sim = jaccard(sets[i]!, sets[j]!);
          if (sim >= ctx.rules.shingleThreshold) {
            dupes.push(`${pages[i]!.url} ~ ${pages[j]!.url} (${Math.round(sim * 100)}%)`);
            flagged.add(i);
            flagged.add(j);
          }
        }
      }
      if (dupes.length === 0) {
        return result('pass', 1, t('Sayfalar arasında kopya içerik bulunmadı', 'No duplicated content between pages'));
      }
      const score = Math.max(0, 1 - flagged.size / pages.length);
      return result(
        flagged.size / pages.length > 0.3 ? 'fail' : 'warn',
        score,
        t(`${dupes.length} sayfa çifti çok benzer`, `${dupes.length} page pairs are highly similar`),
        t('Tekrarlayan sayfaları özgünleştirin, birleştirin veya kaldırın', 'Rewrite, merge or remove the duplicated pages'),
        dupes.slice(0, 8),
      );
    },
  },
];
