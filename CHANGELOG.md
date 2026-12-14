# Changelog

## 0.1.1

Fixes found by running v0.1.0 on a real Turkish magazine site:

- **Legal page detection no longer matches article slugs.** A long article URL such as `/icerik/...-iletisimi-nasil-etkiliyor-...` was accepted as the Contact page (and another as About) because the slug was matched anywhere in the path. Matching now looks at the last URL segment only, rejects long slugs, ranks exact matches first, and the report shows the real page as evidence. The generic `hakkinda` slug was removed from the About defaults.
- **Publish dates in words are recognised**: `20 Ekim 2026`, `October 5, 2026`, `2 saat önce`, `3 days ago`. Before, only numeric dates (`12.10.2026`, `2026-10-12`) counted, so Turkish sites showed a false "few pages have dates" warning.
- **Terms / disclaimer pages are excluded from content statistics** (`legal.otherSlugs`), so a short Terms of Use page no longer counts as thin content.

## 0.1.0

First release: crawler, legal/content/technical/navigation/originality checks, consent (CMP) detection, optional PageSpeed and AI review, scoring with blockers, console/markdown/JSON reports, CLI and GitHub Action.
