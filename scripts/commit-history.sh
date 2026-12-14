#!/usr/bin/env bash
# Creates a clean, phased commit history (run once, in an empty repo, after `git init`).
# Commits are authored by YOUR git identity (git config user.name / user.email).
set -euo pipefail

git add package.json package-lock.json tsconfig.json tsup.config.ts .gitignore LICENSE .github/workflows/ci.yml
git commit -m "chore: scaffold project (TypeScript, tsup, vitest, CI)"

git add src/core/types.ts src/core/util.ts src/core/version.ts src/core/rules.ts src/core/crawler
git commit -m "feat: crawler with robots.txt, sitemap and ads.txt support"

git add src/core/checks/helpers.ts src/core/checks/legal.ts src/core/checks/content.ts
git commit -m "feat: add multilingual legal page and thin content checks"

git add src/core/checks/technical.ts src/core/checks/navigation.ts src/core/checks/originality.ts
git commit -m "feat: add technical, navigation and duplicate-content checks"

git add src/core/scoring src/reporters
git commit -m "feat: scoring engine with blockers and console/markdown/json reporters"

git add src/core/checks/performance.ts src/core/checks/consent.ts
git commit -m "feat: add optional PageSpeed check and CMP detection"

git add src/core/ai src/core/checks/ai.ts src/core/checks/index.ts
git commit -m "feat: add pluggable AI content review (openai, gemini, anthropic)"

git add src/index.ts src/cli.ts
git commit -m "feat: add CLI with --min-score exit codes and programmatic audit()"

git add tests
git commit -m "test: integration tests against local fixture sites"

git add action.yml
git commit -m "feat: add GitHub Action with PR comment and min-score gate"

git add -A
git commit -m "docs: README, contributing guide, rules reference and launch guide"

echo "Done. Next: gh repo create adsense-guard --public --source=. --push"
