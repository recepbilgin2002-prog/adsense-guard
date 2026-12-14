import type {
  AuditContext,
  Category,
  CategoryReport,
  Check,
  CheckReport,
  CheckResult,
  Lang,
  Report,
  Rules,
  Suggestion,
} from '../types.js';
import { TOOL_NAME, VERSION } from '../version.js';

export interface Entry {
  check: Pick<Check, 'id' | 'category' | 'weight' | 'blocker'>;
  result: CheckResult;
}

const DISCLAIMER = {
  en: 'This is a readiness score based on publicly known requirements and best practices. Google decides AdSense approval and does not publish its criteria; a high score does not guarantee approval.',
  tr: 'Bu skor, herkese açık gereklilikler ve en iyi uygulamalara göre hazırlık durumunu ölçer. AdSense onayına Google karar verir ve ölçütlerini yayınlamaz; yüksek skor onayı garanti etmez.',
};

const ORDER: Category[] = [
  'legal',
  'content',
  'technical',
  'navigation',
  'performance',
  'consent',
  'originality',
  'ai',
];

/** Pure scoring: weighted categories, skipped checks drop out, blockers cap the total. */
export function computeScore(
  entries: Entry[],
  rules: Rules,
  meta: { url: string; lang: Lang; pagesCrawled: number },
): Report {
  const checks: CheckReport[] = entries.map((e) => ({
    ...e.result,
    id: e.check.id,
    category: e.check.category,
    weight: e.check.weight,
    blocker: !!e.check.blocker,
  }));

  const active = checks.filter((c) => c.status !== 'skip');
  const categories: CategoryReport[] = [];
  let totalWeight = 0;

  for (const id of ORDER) {
    const inCat = active.filter((c) => c.category === id);
    const catWeight = rules.weights[id] ?? 0;
    if (inCat.length === 0 || catWeight <= 0) {
      categories.push({ id, weight: catWeight, score: null, points: 0, max: 0 });
      continue;
    }
    const sumW = inCat.reduce((s, c) => s + c.weight, 0);
    const score = inCat.reduce((s, c) => s + c.weight * c.score, 0) / sumW;
    totalWeight += catWeight;
    categories.push({ id, weight: catWeight, score, points: 0, max: 0 });
  }

  for (const c of categories) {
    if (c.score === null) continue;
    c.max = round1((c.weight / totalWeight) * 100);
    c.points = round1(c.score * c.max);
  }

  const raw = totalWeight === 0 ? 0 : categories.reduce((s, c) => s + (c.score === null ? 0 : c.score * c.weight), 0) / totalWeight * 100;
  const uncappedScore = Math.round(raw);
  const blockers = checks.filter((c) => c.blocker && c.status === 'fail');
  const capped = blockers.length > 0 && uncappedScore > rules.blockerCap;
  const score = blockers.length > 0 ? Math.min(uncappedScore, rules.blockerCap) : uncappedScore;

  const suggestions: Suggestion[] = [];
  for (const c of active) {
    if (c.status === 'pass' || !c.fix) continue;
    const cat = categories.find((x) => x.id === c.category);
    if (!cat || cat.score === null) continue;
    const sumW = active.filter((x) => x.category === c.category).reduce((s, x) => s + x.weight, 0);
    const gain = (1 - c.score) * (c.weight / sumW) * (cat.weight / totalWeight) * 100;
    suggestions.push({ id: c.id, gain: Math.max(0.1, round1(gain)), message: c.message, fix: c.fix });
  }
  suggestions.sort((a, b) => b.gain - a.gain);

  return {
    schemaVersion: 1,
    tool: TOOL_NAME,
    version: VERSION,
    url: meta.url,
    generatedAt: new Date().toISOString(),
    lang: meta.lang,
    score,
    uncappedScore,
    capped,
    blockers,
    categories,
    checks,
    suggestions,
    pagesCrawled: meta.pagesCrawled,
    disclaimer: DISCLAIMER[meta.lang],
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export async function runChecks(ctx: AuditContext, checks: Check[]): Promise<Report> {
  const entries: Entry[] = [];
  // Without a home page nothing else is measurable; report only reachability and HTTPS.
  const alwaysRun = new Set(['tech-home-reachable', 'tech-https']);
  for (const check of checks) {
    let result: CheckResult;
    if (!ctx.home && !alwaysRun.has(check.id)) {
      entries.push({
        check,
        result: {
          status: 'skip',
          score: 0,
          message: ctx.t('Ana sayfa alınamadı, kontrol atlandı', 'Home page unavailable, check skipped'),
        },
      });
      continue;
    }
    try {
      result = await check.run(ctx);
    } catch (e) {
      result = {
        status: 'skip',
        score: 0,
        message: ctx.t(
          `Kontrol çalıştırılamadı: ${e instanceof Error ? e.message : 'hata'}`,
          `Check could not run: ${e instanceof Error ? e.message : 'error'}`,
        ),
      };
    }
    entries.push({ check, result });
  }
  return computeScore(entries, ctx.rules, {
    url: ctx.baseUrl.toString(),
    lang: ctx.lang,
    pagesCrawled: ctx.pages.length,
  });
}
