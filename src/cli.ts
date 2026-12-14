#!/usr/bin/env node
import { readFile, writeFile } from 'node:fs/promises';
import { Command, InvalidArgumentError } from 'commander';
import ora from 'ora';
import { audit, defaultOptions } from './index.js';
import { VERSION } from './core/version.js';
import type { AiProviderName, AuditOptions, DeepPartial, Rules } from './core/types.js';
import { renderConsole } from './reporters/console.js';
import { renderJson } from './reporters/json.js';
import { renderMarkdown } from './reporters/markdown.js';

function int(name: string, min: number, max: number) {
  return (v: string) => {
    const n = Number.parseInt(v, 10);
    if (Number.isNaN(n) || n < min || n > max) throw new InvalidArgumentError(`${name} must be ${min}-${max}`);
    return n;
  };
}

function oneOf<T extends string>(name: string, values: readonly T[]) {
  return (v: string): T => {
    if (!values.includes(v as T)) throw new InvalidArgumentError(`${name} must be one of: ${values.join(', ')}`);
    return v as T;
  };
}

interface CliOptions {
  maxPages: number;
  lang: 'tr' | 'en' | 'auto';
  rules?: string;
  ai?: AiProviderName;
  aiModel?: string;
  aiKey?: string;
  psi: boolean;
  render: boolean;
  format: 'console' | 'json' | 'markdown';
  out?: string;
  jsonOut?: string;
  minScore?: number;
  quiet: boolean;
}

const program = new Command();
program
  .name('adsense-guard')
  .description('Audit a website for Google AdSense readiness (policy pages, content depth, technical hygiene).')
  .version(VERSION)
  .argument('<url>', 'site to audit, e.g. https://example.com')
  .option('--max-pages <n>', 'maximum pages to crawl', int('max-pages', 1, 200), defaultOptions.maxPages)
  .option('--lang <lang>', 'report language: tr | en | auto', oneOf('lang', ['tr', 'en', 'auto'] as const), 'auto')
  .option('--rules <file>', 'custom rules JSON file (merged over the defaults)')
  .option('--ai <provider>', 'optional AI content review: openai | gemini | anthropic', oneOf('ai', ['openai', 'gemini', 'anthropic'] as const))
  .option('--ai-model <model>', 'override the AI model name')
  .option('--ai-key <key>', 'AI API key (prefer the OPENAI_API_KEY / GEMINI_API_KEY / ANTHROPIC_API_KEY env vars)')
  .option('--psi', 'run the PageSpeed Insights check (set PSI_API_KEY to avoid rate limits)', false)
  .option('--render', 'render pages with Playwright (for JavaScript-only sites)', false)
  .option('--format <fmt>', 'stdout format: console | json | markdown', oneOf('format', ['console', 'json', 'markdown'] as const), 'console')
  .option('--out <file>', 'also write the chosen format to this file')
  .option('--json-out <file>', 'also write the JSON report to this file')
  .option('--min-score <n>', 'exit with code 1 if the score is below this value', int('min-score', 0, 100))
  .option('--quiet', 'no spinner or progress output (the report is still printed)', false)
  .action(async (url: string, opts: CliOptions) => {
    const spinner =
      !opts.quiet && opts.format === 'console' && process.stderr.isTTY
        ? ora({ text: `Auditing ${url}…`, stream: process.stderr }).start()
        : null;
    try {
      let rules: DeepPartial<Rules> | undefined;
      if (opts.rules) rules = JSON.parse(await readFile(opts.rules, 'utf8')) as DeepPartial<Rules>;

      const options: Partial<AuditOptions> = {
        maxPages: opts.maxPages,
        lang: opts.lang,
        rules,
        ai: opts.ai,
        aiModel: opts.aiModel,
        aiKey: opts.aiKey,
        psi: opts.psi,
        render: opts.render,
      };
      const report = await audit(url, options);
      spinner?.stop();

      const render =
        opts.format === 'json' ? renderJson : opts.format === 'markdown' ? renderMarkdown : renderConsole;
      const text = render(report);
      process.stdout.write(text);
      if (opts.out) await writeFile(opts.out, opts.format === 'console' ? stripAnsi(text) : text, 'utf8');
      if (opts.jsonOut) await writeFile(opts.jsonOut, renderJson(report), 'utf8');

      const blocked = report.blockers.length > 0;
      const below = opts.minScore !== undefined && report.score < opts.minScore;
      process.exitCode = blocked || below ? 1 : 0;
    } catch (e) {
      spinner?.stop();
      process.stderr.write(`adsense-guard: ${e instanceof Error ? e.message : String(e)}\n`);
      process.exitCode = 2;
    }
  });

function stripAnsi(s: string): string {
  // eslint-disable-next-line no-control-regex
  return s.replace(/\u001B\[[0-9;]*m/g, '');
}

program.parseAsync(process.argv);
