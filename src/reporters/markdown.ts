import type { Report, Status } from '../core/types.js';
import { CATEGORY_LABELS, ui } from './labels.js';

const ICON: Record<Status, string> = { pass: '✅', warn: '⚠️', fail: '❌', skip: '➖' };

export function renderMarkdown(r: Report): string {
  const L = r.lang;
  const lines: string[] = [];
  lines.push(`## 🛡️ ${ui('title', L)}`);
  lines.push('');
  lines.push(`**${r.url}** · ${r.pagesCrawled} ${ui('pages', L)}`);
  lines.push('');
  lines.push(`### ${ui('score', L)}: **${r.score}/100**${r.capped ? ` (${ui('capped', L)})` : ''}`);
  lines.push('');
  if (r.categories.find((c) => c.id === 'ai')?.score === null) {
    lines.push(`> ⚠️ ${ui('qualityNotMeasured', L)}`);
    lines.push('');
  }

  lines.push(`#### ${ui('blockers', L)}`);
  if (r.blockers.length === 0) lines.push(`${ICON.pass} ${ui('none', L)}`);
  for (const b of r.blockers) {
    lines.push(`- ${ICON.fail} ${b.message}${b.fix ? ` — _${b.fix}_` : ''}`);
  }
  lines.push('');

  lines.push(`#### ${ui('categories', L)}`);
  lines.push('');
  lines.push('| | |');
  lines.push('|---|---|');
  for (const c of r.categories) {
    lines.push(`| ${CATEGORY_LABELS[c.id][L]} | ${c.score === null ? ui('skipped', L) : `${c.points}/${c.max}`} |`);
  }
  lines.push('');

  if (r.suggestions.length) {
    lines.push(`#### ${ui('topFixes', L)}`);
    r.suggestions.slice(0, 5).forEach((s, i) => lines.push(`${i + 1}. **+${s.gain}** — ${s.fix}`));
    lines.push('');
  }

  lines.push(`<details><summary>${ui('details', L)}</summary>`);
  lines.push('');
  for (const c of r.checks) {
    lines.push(`- ${ICON[c.status]} ${c.message}`);
    for (const e of c.evidence?.slice(0, 3) ?? []) lines.push(`  - \`${e}\``);
  }
  lines.push('');
  lines.push('</details>');
  lines.push('');
  lines.push(`<sub>${r.disclaimer}</sub>`);
  lines.push('');
  return lines.join('\n');
}
