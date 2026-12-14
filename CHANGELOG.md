# Changelog

## 0.1.1

Fixes and honesty improvements after running v0.1.0 on a real Turkish magazine site that scored 88-91 and was still rejected by AdSense:

- **The report now says what it did not measure.** When the AI review is off, the console and markdown reports start with a warning that content *quality* (originality, depth, E-E-A-T) was not measured. That is the most common reason for AdSense rejections, and the volume/structure checks alone cannot detect it. A high score without it is not a sign of approval.
- **Legal page detection no longer matches article slugs.** A long article URL such as `/icerik/...-iletisimi-nasil-etkiliyor-...` was accepted as the Contact page (and another as About) because the slug was matched anywhere in the path. Matching now looks at the last URL segment only, rejects long slugs, ranks exact matches first, and the report shows the real page as evidence. The generic `hakkinda` slug was removed from the About defaults.
- **Publish dates in words are recognised**: `20 Ekim 2026`, `October 5, 2026`, `2 saat önce`, `3 days ago`. Before, only numeric dates counted, so Turkish sites showed a false "few pages have dates" warning.
- **Terms / disclaimer pages are excluded from content statistics** (`legal.otherSlugs`), so a short Terms of Use page no longer counts as thin content.
- **Minimum words per legal page type** (`legal.minWords`: privacy 150, about 120, contact 40, cookie 100). A short but real contact page is no longer flagged.

## 0.1.0

First release: crawler, legal/content/technical/navigation/originality checks, consent (CMP) detection, optional PageSpeed and AI review, scoring with blockers, console/markdown/JSON reports, CLI and GitHub Action.
