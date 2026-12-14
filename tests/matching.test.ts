import { describe, expect, it } from 'vitest';
import { hasDateSignal } from '../src/core/crawler/page.js';
import { slugScore } from '../src/core/util.js';

describe('slugScore', () => {
  it('matches exact legal slugs', () => {
    expect(slugScore('/iletisim', 'iletisim')).toBe(3);
    expect(slugScore('/hakkimizda/', 'hakkimizda')).toBe(3);
    expect(slugScore('/Gizlilik-Politikası', 'gizlilik-politikasi')).toBe(3);
  });

  it('matches short compound slugs', () => {
    expect(slugScore('/gizlilik-cerez-kvkk', 'gizlilik')).toBe(2);
    expect(slugScore('/gizlilik-cerez-kvkk', 'cerez')).toBe(1);
    expect(slugScore('/about-us', 'about')).toBe(2);
  });

  it('never matches long article slugs', () => {
    const article =
      '/icerik/iliskilerde-ozguven-eksikligi-iletisimi-nasil-etkiliyor-psikiyatri-uzmani-dr-sema-baycin-degerlendirdi';
    expect(slugScore(article, 'iletisim')).toBe(0);
    expect(
      slugScore('/icerik/detoks-diyetleri-gercekten-ise-yariyor-mu-vucuttaki-toksik-yuk-hakkinda-bilinmesi-gerekenler', 'hakkinda'),
    ).toBe(0);
  });

  it('does not match a slug that is only a prefix of a word', () => {
    expect(slugScore('/iletisimi-guclendir', 'iletisim')).toBe(0);
  });
});

describe('hasDateSignal', () => {
  it('detects numeric dates', () => {
    expect(hasDateSignal('Yayın: 12.10.2026')).toBe(true);
    expect(hasDateSignal('published 2026-10-12')).toBe(true);
  });

  it('detects Turkish and English month-name dates', () => {
    expect(hasDateSignal('20 Ekim 2026')).toBe(true);
    expect(hasDateSignal('5 Şubat 2026 tarihinde')).toBe(true);
    expect(hasDateSignal('October 5, 2026')).toBe(true);
    expect(hasDateSignal('12 Aralık 2026')).toBe(true);
  });

  it('detects relative dates', () => {
    expect(hasDateSignal('2 saat önce')).toBe(true);
    expect(hasDateSignal('3 days ago')).toBe(true);
  });

  it('does not fire on plain text', () => {
    expect(hasDateSignal('Mart ayında hava güzel. 2026 hedefleri.')).toBe(false);
  });
});
