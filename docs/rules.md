# Custom rules

Pass a JSON file with `--rules my-rules.json`. It is **deep-merged** over `src/core/rules.ts`, so you only write what you change. Arrays are replaced, not appended.

```json
{
  "content": { "minPages": 10, "minAvgWords": 400 },
  "weights": { "legal": 25, "content": 30 },
  "blockerCap": 35,
  "legal": {
    "privacy": { "slugs": ["gizlilik", "privacy", "datenschutz"] }
  }
}
```

| Key | Meaning |
|---|---|
| `legal.<type>.slugs` | URL fragments that identify a legal page (matched without diacritics, case-insensitive) |
| `legal.<type>.keywords` | Link-text phrases that identify a legal page |
| `legal.otherSlugs` | Slugs of other policy pages (terms, disclaimer): not scored, but kept out of content statistics |
| `legal.minWords` | Words a legal page needs to count as real content, per type: `privacy` 150, `about` 120, `contact` 40, `cookie` 100 |
| `content.minPages` | Target number of content pages (default 15) |
| `content.minAvgWords` | Target average words per page (default 500) |
| `content.thinWords` / `maxThinRatio` | A page below `thinWords` is thin; up to `maxThinRatio` of thin pages is tolerated |
| `technical.titleMin/Max`, `descMin/Max` | Accepted title and meta-description lengths |
| `underConstruction` | Phrases that mark a placeholder home page |
| `suspiciousScripts` | Substrings of aggressive ad scripts |
| `cmpSignatures` | Substrings that identify a consent management platform |
| `weights` | Category weights; categories that did not run are removed and the rest are normalised |
| `blockerCap` | Maximum total score while a blocker fails (default 40) |
| `shingleThreshold` | Similarity (0-1) above which two pages count as duplicates (default 0.5) |

Example file: [`examples/rules.example.json`](../examples/rules.example.json)
