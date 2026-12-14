# Yayın ve lansman rehberi (Türkçe)

## 1. İlk yayın (bir kez)

Depo bağlantıları ve kullanıcı adı (`recepbilgin2002-prog`) dosyalara işlendi; ek bir değişiklik gerekmiyor.

Depo GitHub'da oluşturuldu ve kod 11 fazlı commit geçmişiyle push edildi (`scripts/commit-history.sh` bu geçmişi üretti; tekrar çalıştırmana gerek yok).

Geriye iki adım kaldı; ikisi de kendi bilgisayarında, kendi hesaplarınla yapılır:

```bash
git clone https://github.com/recepbilgin2002-prog/adsense-guard
cd adsense-guard

# 1) Sürüm etiketleri (GitHub Action'ın @v0 ile kullanılabilmesi için gerekli)
git tag v0.1.0 && git tag v0
git push origin v0.1.0 v0

# 2) npm yayını
npm ci
npm login
npm publish --access public   # "adsense-guard" adı yayın tarihinde boştu
```

Sonra GitHub'da: Releases > "Draft a new release" > v0.1.0. Repo ayarlarında topics: `adsense`, `seo`, `cli`, `github-action`, `turkish`, `kvkk`.

Aksiyonun marketplace'te görünmesi için release sayfasında "Publish this Action to the GitHub Marketplace" kutusunu işaretle.

## 2. Lansmandan önce

- [ ] Kendi sitelerinde çalıştır (SRC Magazin dahil), düzelt, yeniden çalıştır. README'ye gerçek "önce/sonra" skorunu ekle.
- [ ] Terminal çıktısının ekran görüntüsü veya GIF'ini README'nin en üstüne koy.
- [ ] `good first issue` etiketli 3-5 issue aç: yeni dil paketi (Almanca `datenschutz`, İspanyolca `politica-de-privacidad`), yeni CMP imzası, yeni kontrol fikri.
- [ ] CI yeşil olsun.

## 3. Duyuru metinleri

### X / Twitter (Türkçe)

> AdSense reddi yemeden önce siteni tarayan açık kaynak bir araç yazdım: `npx adsense-guard https://siten.com`
>
> Gizlilik/Hakkımızda/İletişim/KVKK sayfaları, ince içerik, robots.txt, sitemap, çerez onayı (CMP), kırık linkler → 100 üzerinden hazırlık skoru + "en çok puan kazandıran 5 düzeltme".
>
> Türkçe sayfa adlarını tanıyor. GitHub Action'ı da var. 🛡️
> [repo linki]

### X / Twitter (English)

> I built an open-source CLI that audits your site for AdSense readiness before you apply.
>
> `npx adsense-guard https://yoursite.com`
>
> Policy pages, thin content, robots.txt (incl. Mediapartners-Google), CMP, broken links → readiness score + top fixes. Also a GitHub Action to gate deploys. TR/EN. [link]

### Show HN

Başlık: `Show HN: adsense-guard – check AdSense readiness from the CLI or in CI`

Metin:
> I kept seeing people get AdSense rejections for fixable reasons (missing privacy page, thin content, a robots.txt blocking the AdSense crawler, no CMP for EU traffic). adsense-guard crawls a site and checks those things, then prints a readiness score and the five fixes that would gain the most points.
>
> It's deliberately honest about what it is: Google's decision is opaque, so the score measures readiness against documented requirements, not approval odds. Blockers cap the score. Runs with `npx`, no keys needed; PageSpeed and an LLM content review are optional. Also a GitHub Action with a `min-score` gate.
>
> Rules are plain JSON so you can add languages (Turkish and English ship by default). Feedback on false positives very welcome. [repo]

### LinkedIn (Türkçe)

> Müşteri siteleri için AdSense başvurusu öncesi hep aynı kontrolleri elle yapıyordum. Bunu açık kaynak bir araca çevirdim: adsense-guard.
>
> Tek komut: npx adsense-guard https://siteadi.com
> Çıktı: hazırlık skoru, engelleyiciler ve en çok puan kazandıran düzeltmeler. CI'da `--min-score 70` ile deploy kapısı olarak da çalışıyor.
>
> Türkçe yasal sayfaları (gizlilik-politikasi, hakkimizda, iletisim, KVKK) tanıyor. Katkı ve geri bildirime açık. [repo]

### Reddit (r/SEO, r/webdev, r/opensource)

Her subreddit'in kendi tanıtım kurallarını oku; çoğunda öz tanıtım için haftalık başlık ya da belirli etiket var. Aynı metni kopyalayıp her yere atma. Hikâye anlat ("şunu çözmeye çalışırken yaptım"), ürün satışı yapma.

## 4. İlk haftalar

- Gelen issue ve yorumlara hızlı yanıt ver; ilk iki hafta en çok bu sayılır.
- Haftada bir küçük sürüm çıkar (v0.1.1, v0.2.0), release notları yaz.
- Gelen "yanlış uyarı" raporlarından kural/test üret.
- Yapay yıldız, satın alınmış indirme veya sahte hesap kullanma; hem topluluklarda hem program başvurularında zarar verir.

## 5. Codex for Open Source başvurusu

Program, yaygın kullanılan projelerin bakımcılarına ve ekosistemde önemli rol oynayan projelere yönelik; net bir yıldız/indirme eşiği yayınlanmıyor. Başvuruyu proje gerçek kullanıcı toplayınca yap (4-8 hafta sonra, indirme sayısı, yıldız, kapanan issue'lar ve sürüm geçmişiyle). Başvuruda dürüst ol: tek bakımcı olduğunu, projenin ne işe yaradığını, kaç kişinin kullandığını ve Codex'i bakımda nasıl kullanacağını yaz (PR inceleme, issue triage, sürüm otomasyonu).

Güncel şartlar: https://developers.openai.com/codex/community/codex-for-oss
