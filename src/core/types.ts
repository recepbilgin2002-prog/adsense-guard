export type Status = 'pass' | 'warn' | 'fail' | 'skip';

export type Category =
  | 'legal'
  | 'content'
  | 'technical'
  | 'navigation'
  | 'performance'
  | 'consent'
  | 'originality'
  | 'ai';

export type Lang = 'tr' | 'en';
export type AiProviderName = 'openai' | 'gemini' | 'anthropic';

export interface LinkInfo {
  href: string;
  text: string;
}

export interface PageData {
  url: string;
  status: number;
  title: string;
  metaDescription: string;
  canonical: string | null;
  viewport: boolean;
  h1Count: number;
  text: string;
  wordCount: number;
  links: LinkInfo[];
  navLinkCount: number;
  hasDate: boolean;
  htmlLang: string;
  html: string;
}

export interface FetchResult {
  url: string;
  finalUrl: string;
  status: number;
  ok: boolean;
  body: string;
  contentType: string;
  error?: string;
}

export interface Fetcher {
  /** Fetch a document. In render mode HTML pages are rendered with a headless browser. */
  get(url: string, opts?: { page?: boolean }): Promise<FetchResult>;
  /** Return only the HTTP status (0 = network error). */
  head(url: string): Promise<number>;
  close(): Promise<void>;
}

export interface LegalDef {
  slugs: string[];
  keywords: string[];
}

export interface Rules {
  legal: {
    privacy: LegalDef;
    about: LegalDef;
    contact: LegalDef;
    cookie: LegalDef;
    /** Other policy-like pages (terms, disclaimer). Not scored, but excluded from content statistics. */
    otherSlugs: string[];
    /** Minimum words for a legal page to count as real content, per page type. */
    minWords: Record<'privacy' | 'about' | 'contact' | 'cookie', number>;
  };
  content: {
    minPages: number;
    minAvgWords: number;
    thinWords: number;
    maxThinRatio: number;
  };
  technical: {
    titleMin: number;
    titleMax: number;
    descMin: number;
    descMax: number;
  };
  underConstruction: string[];
  suspiciousScripts: string[];
  cmpSignatures: string[];
  genericConsentMarkers: string[];
  weights: Record<Category, number>;
  blockerCap: number;
  shingleThreshold: number;
}

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends (infer U)[]
    ? U[]
    : T[K] extends object
      ? DeepPartial<T[K]>
      : T[K];
};

export interface AuditOptions {
  maxPages: number;
  lang: Lang | 'auto';
  rules?: DeepPartial<Rules>;
  ai?: AiProviderName;
  aiModel?: string;
  aiKey?: string;
  psi: boolean;
  render: boolean;
  timeoutMs: number;
  concurrency: number;
  cacheDir: string;
}

export interface CheckResult {
  status: Status;
  score: number; // 0..1
  message: string;
  fix?: string;
  evidence?: string[];
}

export interface AuditContext {
  baseUrl: URL;
  home: PageData | null;
  pages: PageData[]; // crawled pages including home
  robotsTxt: string | null;
  adsTxt: string | null;
  sitemapUrls: string[];
  sitemapFound: boolean;
  rules: Rules;
  options: AuditOptions;
  lang: Lang;
  t: (tr: string, en: string) => string;
  fetchText: (url: string) => Promise<FetchResult>;
  head: (url: string) => Promise<number>;
}

export interface Check {
  id: string;
  category: Category;
  weight: number;
  blocker?: boolean;
  run(ctx: AuditContext): Promise<CheckResult>;
}

export interface CheckReport extends CheckResult {
  id: string;
  category: Category;
  weight: number;
  blocker: boolean;
}

export interface CategoryReport {
  id: Category;
  weight: number;
  score: number | null; // 0..1, null when every check was skipped
  points: number;
  max: number;
}

export interface Suggestion {
  id: string;
  gain: number;
  message: string;
  fix: string;
}

export interface Report {
  schemaVersion: 1;
  tool: string;
  version: string;
  url: string;
  generatedAt: string;
  lang: Lang;
  score: number;
  uncappedScore: number;
  capped: boolean;
  blockers: CheckReport[];
  categories: CategoryReport[];
  checks: CheckReport[];
  suggestions: Suggestion[];
  pagesCrawled: number;
  disclaimer: string;
}
