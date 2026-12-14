import { describe, expect, it } from 'vitest';
import { defaultRules, mergeRules } from '../src/core/rules.js';
import { computeScore, type Entry } from '../src/core/scoring/engine.js';

const meta = { url: 'https://x.test/', lang: 'en' as const, pagesCrawled: 3 };

function entry(
  id: string,
  category: Entry['check']['category'],
  weight: number,
  status: 'pass' | 'warn' | 'fail' | 'skip',
  score: number,
  blocker = false,
  fix?: string,
): Entry {
  return { check: { id, category, weight, blocker }, result: { status, score, message: id, fix } };
}

describe('scoring engine', () => {
  it('gives 100 when everything passes', () => {
    const r = computeScore(
      [entry('a', 'legal', 1, 'pass', 1), entry('b', 'content', 1, 'pass', 1)],
      defaultRules,
      meta,
    );
    expect(r.score).toBe(100);
    expect(r.capped).toBe(false);
  });

  it('normalises over the categories that actually ran', () => {
    const r = computeScore(
      [
        entry('a', 'legal', 1, 'pass', 1),
        entry('b', 'content', 1, 'fail', 0),
        entry('p', 'performance', 1, 'skip', 0),
        entry('ai', 'ai', 1, 'skip', 0),
      ],
      defaultRules,
      meta,
    );
    // legal 20 + content 25 are active -> legal contributes 20/45
    expect(r.score).toBe(Math.round((20 / 45) * 100));
    expect(r.categories.find((c) => c.id === 'performance')?.score).toBeNull();
  });

  it('caps the score at the blocker cap when a blocker fails', () => {
    const r = computeScore(
      [
        entry('a', 'legal', 5, 'fail', 0, true, 'add a privacy policy'),
        entry('b', 'content', 1, 'pass', 1),
        entry('c', 'technical', 1, 'pass', 1),
        entry('d', 'navigation', 1, 'pass', 1),
      ],
      defaultRules,
      meta,
    );
    expect(r.uncappedScore).toBeGreaterThan(40);
    expect(r.score).toBe(40);
    expect(r.capped).toBe(true);
    expect(r.blockers).toHaveLength(1);
  });

  it('ranks suggestions by score gain', () => {
    const r = computeScore(
      [
        entry('small', 'technical', 1, 'warn', 0.5, false, 'fix small'),
        entry('big', 'content', 3, 'fail', 0, false, 'fix big'),
        entry('ok', 'legal', 1, 'pass', 1),
      ],
      defaultRules,
      meta,
    );
    expect(r.suggestions[0]?.id).toBe('big');
    expect(r.suggestions.map((s) => s.id)).not.toContain('ok');
  });

  it('merges custom rules over the defaults', () => {
    const merged = mergeRules(defaultRules, { content: { minPages: 5 }, weights: { legal: 40 } });
    expect(merged.content.minPages).toBe(5);
    expect(merged.content.minAvgWords).toBe(defaultRules.content.minAvgWords);
    expect(merged.weights.legal).toBe(40);
    expect(merged.weights.content).toBe(defaultRules.weights.content);
  });
});
