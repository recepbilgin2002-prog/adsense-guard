import type { Report } from '../core/types.js';

export function renderJson(r: Report): string {
  return JSON.stringify(r, null, 2) + '\n';
}
