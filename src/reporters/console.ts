import chalk from 'chalk';
import type { Report, Status } from '../core/types.js';
import { CATEGORY_LABELS, ui } from './labels.js';

function icon(s: Status): string {
  switch (s) {
    case 'pass':
      return chalk.green('✔');
    case 'warn':
      return chalk.yellow('▲');
    case 'fail':
      return chalk.red('✖');
    default:
      return chalk.gray('–');
  }
}

function colorScore(n: number, text: string): string {
  return n >= 70 ? chalk.green.bold(text) : n >= 50 ? chalk.yellow.bold(text) : chalk.red.bold(text);
}

export function renderConsole(r: Report): string {
  const L = r.lang;
  const out: string[] = [];
  out.push('');
  out.push(chalk.bold(`${ui('title', L)} — ${r.url}`));
  out.push(chalk.gray(`${r.pagesCrawled} ${ui('pages', L)} · adsense-guard v${r.version}`));
  out.push('');
  out.push(`${ui('score', L)}: ${colorScore(r.score, `${r.score}/100`)}`);
  if (r.capped) out.push(chalk.red(`  ${ui('capped', L)} (${r.uncappedScore} → ${r.score})`));
  if (r.categories.find((c) => c.id === 'ai')?.score === null) {
    out.push(chalk.yellow(`  ${ui('qualityNotMeasured', L)}`));
  }
  out.push('');

  out.push(chalk.bold(ui('blockers', L)));
  if (r.blockers.length === 0) out.push(`  ${chalk.green(ui('none', L))}`);
  for (const b of r.blockers) {
    out.push(`  ${chalk.red('✖')} ${b.message}`);
    if (b.fix) out.push(`    ${chalk.gray('→ ' + b.fix)}`);
  }
  out.push('');

  out.push(chalk.bold(ui('categories', L)));
  for (const c of r.categories) {
    const label = CATEGORY_LABELS[c.id][L].padEnd(30);
    if (c.score === null) out.push(`  ${chalk.gray(label)} ${chalk.gray(ui('skipped', L))}`);
    else out.push(`  ${label} ${colorScore(c.score * 100, `${c.points}/${c.max}`)}`);
  }
  out.push('');

  if (r.suggestions.length) {
    out.push(chalk.bold(ui('topFixes', L)));
    r.suggestions.slice(0, 5).forEach((s, i) => {
      out.push(`  ${i + 1}. ${chalk.cyan(`+${s.gain}`)}  ${s.fix}`);
    });
    out.push('');
  }

  out.push(chalk.bold(ui('details', L)));
  for (const c of r.checks) {
    out.push(`  ${icon(c.status)} ${c.message}`);
    for (const e of c.evidence?.slice(0, 3) ?? []) out.push(`      ${chalk.gray(e)}`);
  }
  out.push('');
  out.push(chalk.gray(r.disclaimer));
  out.push('');
  return out.join('\n');
}
