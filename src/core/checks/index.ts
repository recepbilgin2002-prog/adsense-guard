import type { Check } from '../types.js';
import { aiChecks } from './ai.js';
import { consentChecks } from './consent.js';
import { contentChecks } from './content.js';
import { legalChecks } from './legal.js';
import { navigationChecks } from './navigation.js';
import { originalityChecks } from './originality.js';
import { performanceChecks } from './performance.js';
import { technicalChecks } from './technical.js';

export const allChecks: Check[] = [
  ...technicalChecks,
  ...legalChecks,
  ...contentChecks,
  ...navigationChecks,
  ...performanceChecks,
  ...consentChecks,
  ...originalityChecks,
  ...aiChecks,
];
