import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { createProvider, resolveKey } from '../ai/provider.js';
import type { Check } from '../types.js';
import { contentPages, result, skip } from './helpers.js';

const schema = z.object({
  originality: z.number().min(0).max(10),
  depth: z.number().min(0).max(10),
  eeat: z.number().min(0).max(10),
  lowValueRisk: z.enum(['low', 'medium', 'high']),
  issues: z.array(z.string()).default([]),
  suggestions: z.array(z.string()).default([]),
});

const SYSTEM = `You are a strict reviewer who checks whether a website's content is likely to be considered "valuable inventory" for Google AdSense.
You receive excerpts of several pages from one website. Judge ONLY what you see.
Score from 0 to 10: originality (not generic, not scraped or spun), depth (specific, useful, complete), eeat (visible experience, expertise, authorship, trust signals).
Set lowValueRisk to "low", "medium" or "high" (thin, repetitive, auto-generated, or purely affiliate/aggregated content is high).
Reply with ONE JSON object only: {"originality":n,"depth":n,"eeat":n,"lowValueRisk":"low|medium|high","issues":["..."],"suggestions":["..."]}.
Keep issues and suggestions short (max 5 each) and write them in the requested language.`;

export const aiChecks: Check[] = [
  {
    id: 'ai-content-quality',
    category: 'ai',
    weight: 1,
    async run(ctx) {
      const t = ctx.t;
      const providerName = ctx.options.ai;
      if (!providerName) return skip(t('AI incelemesi kapalı (--ai)', 'AI review disabled (--ai)'));
      const key = resolveKey(providerName, ctx.options.aiKey);
      if (!key) {
        return skip(
          t(
            `AI anahtarı bulunamadı (${providerName}); ortam değişkeni tanımlayın`,
            `No API key found for ${providerName}; set the matching environment variable`,
          ),
        );
      }
      const pages = contentPages(ctx)
        .filter((p) => p.wordCount >= 100)
        .sort((a, b) => b.wordCount - a.wordCount)
        .slice(0, 4);
      if (pages.length === 0) return skip(t('İncelenecek içerik sayfası yok', 'No content pages to review'));

      const provider = createProvider(providerName, key, ctx.options.aiModel);
      const language = ctx.lang === 'tr' ? 'Turkish' : 'English';
      const user =
        `Language for issues/suggestions: ${language}\n\n` +
        pages
          .map((p, i) => `### PAGE ${i + 1}: ${p.title}\nURL: ${p.url}\nWords: ${p.wordCount}\n${p.text.slice(0, 3000)}`)
          .join('\n\n');

      const cacheKey = createHash('sha256')
        .update(`${provider.name}|${provider.model}|${language}|${user}`)
        .digest('hex')
        .slice(0, 32);
      const cacheFile = path.join(ctx.options.cacheDir, `ai-${cacheKey}.json`);

      let raw: string | null = null;
      try {
        raw = await readFile(cacheFile, 'utf8');
      } catch {
        /* cache miss */
      }
      if (!raw) {
        try {
          raw = await provider.complete(SYSTEM, user);
        } catch (e) {
          return skip(
            t(
              `AI isteği başarısız: ${e instanceof Error ? e.message : 'bilinmeyen hata'}`,
              `AI request failed: ${e instanceof Error ? e.message : 'unknown error'}`,
            ),
          );
        }
        try {
          await mkdir(ctx.options.cacheDir, { recursive: true });
          await writeFile(cacheFile, raw, 'utf8');
        } catch {
          /* cache is best-effort */
        }
      }

      let parsed: z.infer<typeof schema>;
      try {
        const json = raw.match(/\{[\s\S]*\}/)?.[0] ?? raw;
        parsed = schema.parse(JSON.parse(json));
      } catch {
        return skip(t('AI yanıtı geçerli JSON değil', 'AI reply was not valid JSON'));
      }

      const avg = (parsed.originality + parsed.depth + parsed.eeat) / 30;
      const penalty = parsed.lowValueRisk === 'high' ? 0.3 : parsed.lowValueRisk === 'medium' ? 0.1 : 0;
      const score = Math.max(0, avg - penalty);
      const msg = t(
        `AI incelemesi: özgünlük ${parsed.originality}/10, derinlik ${parsed.depth}/10, E-E-A-T ${parsed.eeat}/10, düşük değer riski: ${parsed.lowValueRisk}`,
        `AI review: originality ${parsed.originality}/10, depth ${parsed.depth}/10, E-E-A-T ${parsed.eeat}/10, low-value risk: ${parsed.lowValueRisk}`,
      );
      const fix = parsed.suggestions.slice(0, 3).join(' · ') || undefined;
      const evidence = parsed.issues.slice(0, 5);
      if (score >= 0.7) return result('pass', score, msg, undefined, evidence);
      return result(score >= 0.45 ? 'warn' : 'fail', score, msg, fix, evidence);
    },
  },
];
