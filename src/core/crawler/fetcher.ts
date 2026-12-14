import type { FetchResult, Fetcher } from '../types.js';
import { VERSION } from '../version.js';

export interface FetcherOptions {
  timeoutMs: number;
  userAgent?: string;
}

export const DEFAULT_UA = `adsense-guard/${VERSION} (+https://github.com/recepbilgin2002-prog/adsense-guard)`;

export function createFetcher(opts: FetcherOptions): Fetcher {
  const userAgent = opts.userAgent ?? DEFAULT_UA;

  async function request(url: string, method: 'GET' | 'HEAD', attempt = 0): Promise<FetchResult> {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs);
    try {
      const res = await fetch(url, {
        method,
        redirect: 'follow',
        signal: ctrl.signal,
        headers: {
          'user-agent': userAgent,
          accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,text/plain;q=0.8,*/*;q=0.5',
        },
      });
      const contentType = res.headers.get('content-type') ?? '';
      let body = '';
      if (method === 'GET') {
        body = await res.text();
        if (body.length > 2_000_000) body = body.slice(0, 2_000_000);
      }
      if (res.status >= 500 && attempt < 1) {
        clearTimeout(timer);
        return request(url, method, attempt + 1);
      }
      return { url, finalUrl: res.url || url, status: res.status, ok: res.ok, body, contentType };
    } catch (e) {
      if (attempt < 1) {
        clearTimeout(timer);
        return request(url, method, attempt + 1);
      }
      return {
        url,
        finalUrl: url,
        status: 0,
        ok: false,
        body: '',
        contentType: '',
        error: e instanceof Error ? e.message : String(e),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    get: (url) => request(url, 'GET'),
    async head(url) {
      let r = await request(url, 'HEAD');
      if (r.status === 0 || [400, 403, 405, 501].includes(r.status)) r = await request(url, 'GET');
      return r.status;
    },
    async close() {},
  };
}

/**
 * Optional JS-rendering fetcher backed by Playwright (not a hard dependency).
 * Install with: npm i -D playwright && npx playwright install chromium
 */
export async function createRenderFetcher(opts: FetcherOptions): Promise<Fetcher> {
  const plain = createFetcher(opts);
  const moduleName = 'playwright';
  let pw: any;
  try {
    pw = await import(moduleName);
  } catch {
    throw new Error(
      '--render needs Playwright. Install it with: npm i -D playwright && npx playwright install chromium',
    );
  }
  const browser = await pw.chromium.launch();
  const context = await browser.newContext({ userAgent: opts.userAgent ?? DEFAULT_UA });

  return {
    async get(url, o) {
      if (!o?.page) return plain.get(url);
      const page = await context.newPage();
      try {
        const res = await page.goto(url, { waitUntil: 'networkidle', timeout: Math.max(opts.timeoutMs, 20_000) });
        const body: string = await page.content();
        const status: number = res?.status() ?? 0;
        return {
          url,
          finalUrl: page.url(),
          status,
          ok: status >= 200 && status < 400,
          body,
          contentType: 'text/html',
        };
      } catch (e) {
        return {
          url,
          finalUrl: url,
          status: 0,
          ok: false,
          body: '',
          contentType: '',
          error: e instanceof Error ? e.message : String(e),
        };
      } finally {
        await page.close();
      }
    },
    head: plain.head,
    async close() {
      await browser.close();
    },
  };
}
