import { afterEach, describe, expect, it } from 'vitest';
import { audit } from '../src/index.js';
import { renderConsole } from '../src/reporters/console.js';
import { renderJson } from '../src/reporters/json.js';
import { renderMarkdown } from '../src/reporters/markdown.js';
import { serveSite, type TestSite } from './helpers/site.js';

let site: TestSite | undefined;
afterEach(async () => {
  await site?.close();
  site = undefined;
});

const find = (r: Awaited<ReturnType<typeof audit>>, id: string) => r.checks.find((c) => c.id === id)!;

describe('audit (integration, local fixture sites)', () => {
  it('scores a healthy site high with no blockers', async () => {
    site = await serveSite();
    const r = await audit(site.url, { lang: 'tr' });
    expect(r.blockers).toHaveLength(0);
    expect(r.score).toBeGreaterThanOrEqual(80);
    expect(find(r, 'legal-privacy').status).toBe('pass');
    expect(find(r, 'legal-about').status).toBe('pass');
    expect(find(r, 'legal-contact').status).toBe('pass');
    expect(find(r, 'tech-sitemap').status).toBe('pass');
    expect(find(r, 'content-page-count').status).toBe('pass');
    expect(r.pagesCrawled).toBeGreaterThan(10);
  });

  it('flags a missing privacy policy as a blocker and caps the score', async () => {
    site = await serveSite({ privacy: false });
    const r = await audit(site.url, { lang: 'en' });
    expect(find(r, 'legal-privacy').status).toBe('fail');
    expect(r.blockers.map((b) => b.id)).toContain('legal-privacy');
    expect(r.score).toBeLessThanOrEqual(40);
    expect(r.capped).toBe(true);
  });

  it('does not mistake a long article for the Contact or About page', async () => {
    site = await serveSite({ about: false, contact: false, trapArticle: true });
    const r = await audit(site.url, { lang: 'en' });
    expect(find(r, 'legal-contact').status).toBe('fail');
    expect(find(r, 'legal-about').status).toBe('fail');
  });

  it('reports the real legal page URL as evidence', async () => {
    site = await serveSite({ trapArticle: true });
    const r = await audit(site.url, { lang: 'en' });
    expect(find(r, 'legal-contact').evidence?.[0]).toMatch(/\/iletisim$/);
    expect(find(r, 'legal-about').evidence?.[0]).toMatch(/\/hakkimizda$/);
    expect(find(r, 'legal-privacy').evidence?.[0]).toMatch(/\/gizlilik-politikasi$/);
  });

  it('accepts a short but real contact page, warns on a near-empty one', async () => {
    site = await serveSite({ contactWords: 60 });
    const ok = await audit(site.url, { lang: 'en' });
    expect(find(ok, 'legal-contact').status).toBe('pass');
    await site.close();

    site = await serveSite({ contactWords: 15 });
    const thin = await audit(site.url, { lang: 'en' });
    expect(find(thin, 'legal-contact').status).toBe('warn');
  });

  it('warns that content quality was not measured when AI review is off', async () => {
    site = await serveSite();
    const r = await audit(site.url, { lang: 'tr' });
    expect(renderConsole(r)).toContain('KALİTESİ');
    expect(renderMarkdown(r)).toContain('KALİTESİ');
  });

  it('keeps terms pages out of the thin-content statistics', async () => {
    site = await serveSite({ termsPage: true });
    const r = await audit(site.url, { lang: 'en' });
    expect(find(r, 'content-thin-ratio').status).toBe('pass');
    expect(find(r, 'content-thin-ratio').evidence ?? []).toHaveLength(0);
  });

  it('flags robots.txt blocking Mediapartners-Google', async () => {
    site = await serveSite({ robots: 'User-agent: Mediapartners-Google\nDisallow: /\n' });
    const r = await audit(site.url, { lang: 'en' });
    expect(find(r, 'tech-robots-allows').status).toBe('fail');
    expect(r.blockers.map((b) => b.id)).toContain('tech-robots-allows');
  });

  it('penalises thin content', async () => {
    site = await serveSite({ articleWords: 90 });
    const r = await audit(site.url, { lang: 'en' });
    expect(find(r, 'content-thin-ratio').status).toBe('fail');
    expect(find(r, 'content-avg-words').status).toBe('fail');
    const content = r.categories.find((c) => c.id === 'content')!;
    expect(content.score!).toBeLessThan(0.6);
  });

  it('detects duplicated articles', async () => {
    site = await serveSite({ duplicate: true });
    const r = await audit(site.url, { lang: 'en' });
    expect(find(r, 'orig-duplicates').status).toBe('fail');
  });

  it('reports broken internal links', async () => {
    site = await serveSite({ brokenLink: true });
    const r = await audit(site.url, { lang: 'en' });
    const c = find(r, 'nav-broken-links');
    expect(c.status).not.toBe('pass');
    expect(c.evidence?.join(' ')).toContain('/olmayan-sayfa');
  });

  it('treats a "coming soon" home page as a blocker', async () => {
    site = await serveSite({ underConstruction: true });
    const r = await audit(site.url, { lang: 'en' });
    expect(r.blockers.map((b) => b.id)).toContain('tech-not-under-construction');
  });

  it('survives an unreachable site with a blocker, not a crash', async () => {
    const r = await audit('http://127.0.0.1:9', { lang: 'en', timeoutMs: 1500 });
    expect(r.blockers.map((b) => b.id)).toContain('tech-home-reachable');
    expect(r.score).toBeLessThanOrEqual(40);
  });

  it('skips PSI and AI checks by default and renders every format', async () => {
    site = await serveSite();
    const r = await audit(site.url, { lang: 'en' });
    expect(find(r, 'perf-psi-mobile').status).toBe('skip');
    expect(find(r, 'ai-content-quality').status).toBe('skip');
    expect(renderConsole(r)).toContain('Readiness');
    expect(renderMarkdown(r)).toContain('Readiness score');
    expect(JSON.parse(renderJson(r)).schemaVersion).toBe(1);
  });

  it('localises the report', async () => {
    site = await serveSite();
    const r = await audit(site.url, { lang: 'tr' });
    expect(renderMarkdown(r)).toContain('Hazırlık skoru');
  });
});
