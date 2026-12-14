import http from 'node:http';
import type { AddressInfo } from 'node:net';

export interface Route {
  status?: number;
  type?: string;
  body: string;
}

export interface TestSite {
  url: string;
  close: () => Promise<void>;
}

export async function serve(routes: Record<string, Route>): Promise<TestSite> {
  const server = http.createServer((req, res) => {
    const path = (req.url ?? '/').split('?')[0]!;
    const route = routes[path];
    if (!route) {
      res.writeHead(404, { 'content-type': 'text/html' });
      res.end('<html><body>Not found</body></html>');
      return;
    }
    res.writeHead(route.status ?? 200, { 'content-type': route.type ?? 'text/html; charset=utf-8' });
    res.end(req.method === 'HEAD' ? undefined : route.body);
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const { port } = server.address() as AddressInfo;
  return {
    url: `http://127.0.0.1:${port}`,
    close: () => new Promise<void>((r) => server.close(() => r())),
  };
}

const VOCAB = (
  'cay kahve ev bahce yemek tarif zaman yol hava deniz gunes ruzgar kitap film muzik spor oyun teknoloji saglik ' +
  'okul calisma para fiyat urun hizmet musteri deneyim ipucu rehber adim yontem sonuc ornek neden nasil bilgi ' +
  'sistem uygulama telefon bilgisayar internet site sayfa yazi haber gelisme proje plan hedef basari fikir ' +
  'dikkat onemli kolay hizli guvenli temiz yeni eski buyuk kucuk uzun kisa iyi guzel ozel genel yerel'
).split(' ');

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Deterministic pseudo-text with low overlap between different seeds. */
export function words(n: number, seed: number): string {
  const r = rng(seed * 7919 + 13);
  const out: string[] = [];
  for (let i = 0; i < n; i++) out.push(VOCAB[Math.floor(r() * VOCAB.length)]!);
  return out.join(' ');
}

export interface SiteOptions {
  articles?: number;
  articleWords?: number;
  privacy?: boolean;
  about?: boolean;
  contact?: boolean;
  robots?: string | null;
  sitemap?: boolean;
  duplicate?: boolean;
  brokenLink?: boolean;
  underConstruction?: boolean;
  /** Adds a long article whose slug contains "iletisimi" and "hakkinda" (must never count as Contact/About). */
  trapArticle?: boolean;
  /** Adds a terms page that is short (must not be counted as thin content). */
  termsPage?: boolean;
  /** Word count of the contact page (default 260). */
  contactWords?: number;
}

const TRAP_PATH = '/icerik/iliskilerde-iletisimi-nasil-etkiliyor-uzman-hakkinda-bilgi-verdi';

const head = (title: string, desc: string) =>
  `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${title}</title>` +
  `<meta name="viewport" content="width=device-width, initial-scale=1">` +
  `<meta name="description" content="${desc}"></head>`;

const DESC = 'Bu sayfa AdSense hazirlik denetimi icin hazirlanmis ornek bir test sayfasidir ve yeterince uzundur.';

/** Builds the route table of a small, realistic site for tests. */
export function buildSite(o: SiteOptions = {}): Record<string, Route> {
  const n = o.articles ?? 16;
  const aw = o.articleWords ?? 650;
  const routes: Record<string, Route> = {};

  const nav =
    '<nav><a href="/">Anasayfa</a> <a href="/hakkimizda">Hakkımızda</a> <a href="/iletisim">İletişim</a> ' +
    '<a href="/kategori/genel">Genel</a> <a href="/yazi-1">Yazılar</a></nav>';
  const footer =
    `<footer>${o.privacy === false ? '' : '<a href="/gizlilik-politikasi">Gizlilik Politikası</a>'}</footer>`;

  if (o.underConstruction) {
    routes['/'] = {
      body: head('Yakında', DESC) + '<body><h1>Çok yakında</h1><p>Site yapım aşamasında.</p></body></html>',
    };
    return routes;
  }

  const links = Array.from({ length: n }, (_, i) => `<li><a href="/yazi-${i + 1}">Yazı ${i + 1}</a></li>`).join('');
  routes['/'] = {
    body:
      head('Örnek Blog Ana Sayfa Başlığı', DESC) +
      `<body>${nav}<main><h1>Örnek Blog</h1><p>${words(120, 999)}</p><ul>${links}</ul>` +
      `${o.brokenLink ? '<a href="/olmayan-sayfa">kırık</a>' : ''}` +
      `${o.trapArticle ? `<a href="${TRAP_PATH}">İlişkilerde iletişimi nasıl etkiliyor, uzman hakkında bilgi verdi</a>` : ''}` +
      `${o.termsPage ? '<a href="/kullanim-kosullari">Kullanım Koşulları</a>' : ''}` +
      `</main>${footer}</body></html>`,
  };
  if (o.trapArticle) {
    routes[TRAP_PATH] = {
      body:
        head('İlişkilerde iletişim uzman değerlendirmesi', DESC) +
        `<body>${nav}<main><article><h1>İlişkilerde iletişim</h1><time datetime="2026-10-20">20 Ekim 2026</time>` +
        `<p>${words(1500, 777)}</p></article></main>${footer}</body></html>`,
    };
  }
  if (o.termsPage) {
    routes['/kullanim-kosullari'] = {
      body: head('Kullanım Koşulları - Örnek Blog', DESC) + `<body>${nav}<main><h1>Kullanım Koşulları</h1><p>${words(60, 778)}</p></main>${footer}</body></html>`,
    };
  }

  const legalBody = (title: string, seed: number) =>
    head(`${title} - Örnek Blog`, DESC) +
    `<body>${nav}<main><h1>${title}</h1><p>${words(260, seed)}</p></main>${footer}</body></html>`;
  if (o.privacy !== false) routes['/gizlilik-politikasi'] = { body: legalBody('Gizlilik Politikası', 301) };
  if (o.about !== false) routes['/hakkimizda'] = { body: legalBody('Hakkımızda', 302) };
  if (o.contact !== false) {
    routes['/iletisim'] =
      o.contactWords === undefined
        ? { body: legalBody('İletişim', 303) }
        : {
            body:
              head('İletişim - Örnek Blog', DESC) +
              `<body>${nav}<main><h1>İletişim</h1><p>${words(o.contactWords, 303)}</p></main>${footer}</body></html>`,
          };
  }
  routes['/kategori/genel'] = {
    body: head('Genel kategorisi - Örnek Blog', DESC) + `<body>${nav}<main><h1>Genel</h1><p>${words(60, 304)}</p></main></body></html>`,
  };

  const shared = words(aw, 5);
  for (let i = 1; i <= n; i++) {
    const text = o.duplicate ? shared : words(aw, 100 + i);
    routes[`/yazi-${i}`] = {
      body:
        head(`Örnek yazı başlığı numara ${i} rehber`, DESC) +
        `<body>${nav}<main><article><h1>Yazı ${i}</h1><time datetime="2026-0${(i % 9) + 1}-1${i % 9}">1 Ocak 2026</time>` +
        `<p>${text}</p></article></main>${footer}</body></html>`,
    };
  }

  const robots =
    o.robots === undefined ? `User-agent: *\nAllow: /\nSitemap: SITE/sitemap.xml\n` : o.robots;
  if (robots !== null) routes['/robots.txt'] = { type: 'text/plain', body: robots };
  routes['/ads.txt'] = { type: 'text/plain', body: 'google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0\n' };

  if (o.sitemap !== false) {
    const urls = Array.from({ length: n }, (_, i) => `<url><loc>SITE/yazi-${i + 1}</loc></url>`).join('');
    routes['/sitemap.xml'] = {
      type: 'application/xml',
      body: `<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
    };
  }
  return routes;
}

/** Replaces the SITE placeholder in robots/sitemap bodies once the server port is known. */
export async function serveSite(o: SiteOptions = {}): Promise<TestSite> {
  const routes = buildSite(o);
  const holder: Record<string, Route> = routes;
  const site = await serve(holder);
  for (const r of Object.values(holder)) r.body = r.body.replaceAll('SITE', site.url);
  return site;
}
