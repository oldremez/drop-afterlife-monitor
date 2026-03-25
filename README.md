# Drop Afterlife Monitor (GitHub Pages)

Single-page static UI (no build step) that renders:

- Exchange rate per section
- Dasset converted (displayed as an SVG pie chart)
- Balance left per section

The sections are hardcoded in `js/script.js` using:

- `smartContractAddress`
- `dassetDenom`
- `assetDenom`

The page queries Neutron REST/LB (`rest-lb.neutron.org`) to fetch:

- `rate` from the contract raw storage key `rate`
- `dasset` total supply via the bank `supply/by_denom` endpoint
- contract `balance left` via the bank `balances/{address}/by_denom` endpoint

Then it computes:

- `dassetConverted = contract balance of dasset denom`
- `dassetLeft = dassetSupply - dassetConverted`
- consistency check: `dassetLeft * rate` (implied asset left) is compared to `balanceLeftAsset`

## Local testing

If your browser blocks the script when opening via `file://`, serve the folder over HTTP instead (GitHub Pages uses HTTP):

- Python: `python3 -m http.server 8000`
- Then open `http://localhost:8000`
