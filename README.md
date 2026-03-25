# Drop Afterlife Monitor (GitHub Pages)

Single-page static UI (no build step) that renders:

- Exchange rate per section
- Dasset converted (displayed as an SVG pie chart)
- Balance left per section

The sections are hardcoded in `js/script.js` using:

- `smartContractAddress`
- `dassetDenom`
- `assetDenom`

Right now the computed numbers are demo-derived deterministically from those inputs. If you want real on-chain values, replace `computeSectionMetrics()` with the appropriate RPC/LCD queries.
