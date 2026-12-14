# adsense-guard

[![CI](https://github.com/recepbilgin2002-prog/adsense-guard/actions/workflows/ci.yml/badge.svg)](https://github.com/recepbilgin2002-prog/adsense-guard/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/adsense-guard.svg)](https://www.npmjs.com/package/adsense-guard)
[![license: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

**Check whether your site is ready for Google AdSense before you apply** and keep it that way on every deploy.
Runs as a CLI (`npx`, no install) and as a GitHub Action. Reports in **English and Turkish** (Türkçe KVKK / gizlilik-politikasi / hakkimizda pages are detected out of the box).

```bash
npx adsense-guard https://your-site.com
```

```
AdSense Readiness Report — https://your-site.com/
17 pages crawled · adsense-guard v0.1.0

Readiness score: 86/100

Blockers
  No blockers

Categories
  Legal & trust pages            21.2/25
  Content volume & depth         27.6/31.3
  Technical                      17.2/18.8
  ...

Top fixes by score gain
  1. +4.4  Add a Google-certified CMP for visitors from the EEA, UK and Switzerland
  2. +3.8  Add a Cookie Policy or data-protection (GDPR/KVKK) notice
  3. +1.9  Publish at least 15 original, in-depth articles before applying
```

> **What this score is, and is not.** Google decides AdSense approval and does not publish its criteria.
> adsense-guard measures *readiness*: the publicly documented requirements and widely accepted best practices.
> A high score does not guarantee approval, and a low score tells you exactly what to fix first.
>
> **Real-world note:** a Turkish magazine site scored 88/100 on the automatic checks and was still rejected. Volume, structure and policy pages are measurable; content *quality* (original value, rewritten or aggregated news, thin automated text) mostly is not. Run with `--ai` for a second opinion on quality, and treat the AdSense rejection reason as the ground truth.

## What it checks

| Category | Weight | Examples |
|---|---:|---|
| Legal & trust pages | 20 | Privacy policy, About, Contact, Cookie/KVKK notice (TR + EN slugs, must have real content) |
| Content volume & depth | 25 | Page count, average words, thin-page ratio, visible publish dates |
| Technical | 15 | HTTPS, robots.txt (Googlebot and Mediapartners-Google), sitemap, title/description, viewport, canonical, H1, ads.txt, "coming soon" placeholder |
| Navigation & UX | 10 | Menu, broken links, pop-under / aggressive ad scripts |
| Performance | 10 | PageSpeed Insights mobile score (`--psi`) |
| Consent (CMP) | 5 | Detects Google Funding Choices, Cookiebot, Complianz, Didomi, Usercentrics, OneTrust and more |
| Originality | 5 | Near-duplicate pages (5-gram shingle similarity) |
| AI content review | 10 | Optional: OpenAI, Gemini or Claude rates originality, depth and E-E-A-T on sampled pages (`--ai`) |

**Blockers** (no HTTPS, unreachable home page, robots.txt blocking Googlebot or Mediapartners-Google, missing privacy policy, "coming soon" home page) cap the score at 40 and are listed first.
Checks that did not run (PageSpeed, AI) are left out and the score is normalised over the rest.

## Usage

```bash
npx adsense-guard <url> [options]
```

| Option | Description |
|---|---|
| `--max-pages <n>` | Pages to crawl (default 20) |
| `--lang tr\|en\|auto` | Report language (default: detected from the site) |
| `--rules <file>` | Custom rules JSON merged over the defaults ([docs](docs/rules.md)) |
| `--psi` | Run the PageSpeed Insights check (set `PSI_API_KEY` to avoid rate limits) |
| `--ai openai\|gemini\|anthropic` | Optional AI content review. Key from `OPENAI_API_KEY`, `GEMINI_API_KEY` or `ANTHROPIC_API_KEY` |
| `--ai-model <name>` | Override the AI model |
| `--render` | Render pages with Playwright (for JavaScript-only sites) |
| `--format console\|json\|markdown` | Output format |
| `--out <file>` / `--json-out <file>` | Also write the report to a file |
| `--min-score <n>` | Exit with code 1 if the score is lower (for CI) |

Exit codes: `0` ok · `1` below `--min-score` or a blocker found · `2` tool error (bad URL, network, bad rules file).

### Programmatic use

```ts
import { audit } from 'adsense-guard';

const report = await audit('https://your-site.com', { maxPages: 30, lang: 'en' });
console.log(report.score, report.blockers, report.suggestions);
```

## GitHub Action

Fail a deploy (or comment on a PR) when your site drops below a score:

```yaml
name: AdSense readiness
on:
  pull_request:
  schedule:
    - cron: '0 6 * * 1'

permissions:
  contents: read
  pull-requests: write

jobs:
  adsense-guard:
    runs-on: ubuntu-latest
    steps:
      - uses: recepbilgin2002-prog/adsense-guard@v0
        with:
          url: https://staging.your-site.com
          min-score: 70
```

The report is added to the job summary and, on pull requests, posted as a comment.
Inputs: `url`, `min-score`, `max-pages`, `lang`, `rules`, `ai`, `ai-key`, `psi`, `comment-on-pr`, `version`.

## Limitations

- Pages are fetched as HTML. Client-side-rendered (SPA) sites look empty unless you use `--render` (needs `npm i -D playwright`).
- "Mobile friendly" is approximated (viewport tag, optional PageSpeed score), not a real device test.
- Duplicate detection compares pages **within** your site, not against the wider web.
- The AI review is a second opinion on a few sampled pages; it can be wrong. It is optional and never decides blockers.
- The tool only reads public pages, respects `robots.txt`, rate-limits itself and sends no telemetry.

## Türkçe özet

`npx adsense-guard https://siteniz.com` komutu sitenizi AdSense başvurusu öncesi tarar: Gizlilik Politikası, Hakkımızda, İletişim, Çerez/KVKK sayfaları, içerik hacmi, ince içerik, robots.txt (Mediapartners-Google dahil), sitemap, ads.txt, kırık linkler, çerez onay aracı (CMP) ve isteğe bağlı PageSpeed / yapay zeka incelemesi.
Sonuç 100 üzerinden bir **hazırlık skoru** ve "en çok puan kazandıran düzeltmeler" listesidir. Onay kararını Google verir; bu araç onayı garanti etmez, neyi düzeltmeniz gerektiğini gösterir.
`--lang tr` ile rapor Türkçe olur (site dili Türkçe ise otomatik).

## Development

```bash
npm install
npm test         # unit + integration tests against local fixture sites
npm run build
node dist/cli.js https://example.com
```

See [CONTRIBUTING.md](CONTRIBUTING.md). Adding a rule or a language pack is the easiest first contribution.

## License

MIT
