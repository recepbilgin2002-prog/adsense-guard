import { describe, expect, it } from 'vitest';
import { isAllowed, parseRobots } from '../src/core/crawler/robots.js';

describe('robots.txt', () => {
  it('allows everything when there is no matching rule', () => {
    const r = parseRobots('User-agent: *\nDisallow: /admin\n');
    expect(isAllowed(r, 'Googlebot', '/blog')).toBe(true);
    expect(isAllowed(r, 'Googlebot', '/admin/x')).toBe(false);
  });

  it('detects a site-wide block for Googlebot via the wildcard group', () => {
    const r = parseRobots('User-agent: *\nDisallow: /\n');
    expect(isAllowed(r, 'Googlebot', '/')).toBe(false);
  });

  it('detects an explicit Mediapartners-Google block', () => {
    const r = parseRobots('User-agent: Mediapartners-Google\nDisallow: /\n\nUser-agent: *\nAllow: /\n');
    expect(isAllowed(r, 'Mediapartners-Google', '/', false)).toBe(false);
  });

  it('ignores the global group for Mediapartners-Google', () => {
    const r = parseRobots('User-agent: *\nDisallow: /\n');
    expect(isAllowed(r, 'Mediapartners-Google', '/', false)).toBe(true);
  });

  it('uses the longest match and lets Allow win ties', () => {
    const r = parseRobots('User-agent: *\nDisallow: /private\nAllow: /private/public\n');
    expect(isAllowed(r, 'x', '/private/public/a')).toBe(true);
    expect(isAllowed(r, 'x', '/private/a')).toBe(false);
  });

  it('supports wildcards and end anchors', () => {
    const r = parseRobots('User-agent: *\nDisallow: /*.pdf$\n');
    expect(isAllowed(r, 'x', '/a/b.pdf')).toBe(false);
    expect(isAllowed(r, 'x', '/a/b.pdf?x=1')).toBe(true);
  });

  it('collects sitemap lines and treats empty Disallow as allow-all', () => {
    const r = parseRobots('User-agent: *\nDisallow:\nSitemap: https://a.com/s.xml\n');
    expect(r.sitemaps).toEqual(['https://a.com/s.xml']);
    expect(isAllowed(r, 'x', '/anything')).toBe(true);
  });
});
