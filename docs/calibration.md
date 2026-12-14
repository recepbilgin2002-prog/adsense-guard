# Calibration (planned for v0.2)

The default weights in `src/core/rules.ts` are a starting point based on publicly documented AdSense requirements and common rejection reasons. **They are not yet validated against real approval outcomes**, so this project makes no accuracy claim.

## Method

1. Collect 30-50 real sites with a known outcome (approved or rejected on a first application), with the owner's permission.
2. Run `adsense-guard <url> --format json` on each and store the reports in `calibration/data/`.
3. Compare the score and the individual checks with the outcome; tune weights and blockers to separate the two groups.
4. Publish the dataset summary (no private URLs) and the results here, including where the tool is wrong.

## Results

_Not available yet._ Contributions of anonymised `{ report, outcome }` pairs are welcome via an issue.
