import { allChecks } from './core/checks/index.js';
import { buildContext } from './core/crawler/context.js';
import { defaultRules, mergeRules } from './core/rules.js';
import { runChecks } from './core/scoring/engine.js';
import type { AuditOptions, Report } from './core/types.js';

export const defaultOptions: AuditOptions = {
  maxPages: 20,
  lang: 'auto',
  psi: false,
  render: false,
  timeoutMs: 10_000,
  concurrency: 4,
  cacheDir: '.adsense-guard-cache',
};

/** Audit a site and return a structured readiness report. */
export async function audit(url: string, options: Partial<AuditOptions> = {}): Promise<Report> {
  const opts: AuditOptions = { ...defaultOptions, ...options };
  const rules = mergeRules(defaultRules, opts.rules);
  const ctx = await buildContext(url, opts, rules);
  try {
    return await runChecks(ctx, allChecks);
  } finally {
    await ctx.close();
  }
}

export { defaultRules, mergeRules } from './core/rules.js';
export { computeScore } from './core/scoring/engine.js';
export { allChecks } from './core/checks/index.js';
export { renderConsole } from './reporters/console.js';
export { renderMarkdown } from './reporters/markdown.js';
export { renderJson } from './reporters/json.js';
export type * from './core/types.js';
