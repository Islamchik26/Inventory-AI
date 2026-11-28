# Inventory AI

University AI/ML project by team **Gentlewomen**. Retailers lose sales when items run out and waste money when they hold too much stock. We forecast daily demand per item and store with ML/DL models, then turn the forecasts into shortage warnings and reorder quantities for a person to review.

- **Data:** [M5 Walmart dataset](https://www.kaggle.com/competitions/m5-forecasting-accuracy): state CA, stores CA_1–CA_4, category FOODS, top 300 items (1,200 item-store series)
- **Models** (trained in Google Colab, see [`notebooks/`](notebooks/)): 28-day moving average, seasonal naive, XGBoost, LSTM (PyTorch, item and store embeddings), DeepAR and Temporal Fusion Transformer (neuralforecast), plus bias-corrected TFT and DeepAR
- **Web app** ([`web/`](web/)): a static dashboard that recomputes reorder recommendations in the browser

| Model | Test WAPE (daily) | 7-day totals | Lost sales (simulation) | Fill rate |
|---|---|---|---|---|
| TFT | **48.2%** | 28.8% | 16,277 | 91.4% |
| TFT (bias-corrected) | 48.6% | **28.3%** | 13,558 | 92.9% |
| LSTM | 50.2% | 28.6% | **12,244** | **93.6%** |
| XGBoost (picked by validation) | 51.0% | 30.4% | 12,613 | 93.4% |
| Moving average (28d) | 53.1% | 29.9% | 13,942 | 92.7% |

TFT has the best daily accuracy, but LSTM's nearly unbiased forecasts gave the fewest lost sales. The app's Models page explains the findings in full.

## Repository layout

```
app_data/     Exported results from Colab: the web app's only data source (do not edit by hand)
notebooks/    Colab notebooks: data prep, training, evaluation, export
web/          Vite + React + TypeScript dashboard
docs/         Project proposal
vercel.json   Vercel deployment config
netlify.toml  Netlify deployment config
```

## The web app

The app is a **retrospective demo**: "today" is **Sun, 24 Apr 2016**. Forecasts cover the 28 days after that (25 Apr – 22 May 2016). That period has already happened, so you can reveal what actually sold and see how good the forecasts were.

**Stock levels are simulated.** M5 has no stock data, so starting stock was drawn at random (7–21 days of demand). The app labels stock as simulated wherever it appears.

**Pages**

- **Overview (`/`):** state KPIs, the state total chart (history + forecast, optional actuals), store cards, and items by status per store
- **Store (`/store/CA_1`):** KPIs and chart, a sortable and filterable recommendations table, transfers between stores, and an "Export purchase order" CSV
- **Item (`/store/CA_1/item/FOODS_3_090`):** compare several models, 80%/95% range bands (TFT/DeepAR), an inventory panel with the reasoning behind its status, a hindsight check, and the same item in other stores
- **Models (`/models`):** accuracy tables, accuracy by aggregation level, the inventory simulation, a stock vs lost-sales scatter, and the key findings

**Global controls** (in the header, kept in the URL so links can be shared): forecast model (default: the validation pick), service level (90 / 95 / 97.5 / 99%), and lead time (1–14 days). Every recommendation, KPI and transfer is recomputed in the browser when these change.

**Inventory logic** ([`web/src/lib/inventory.ts`](web/src/lib/inventory.ts)), the same as the notebook. For each series, with the model's 28-day forecast `f`, its validation error `σ`, lead time `L`, review period `R = 7` and safety factor `Z`:

```
safety stock = Z · σ · √(L + R)
target       = sum(f[0 .. L+R-1]) + safety stock
order        = ceil(max(target − stock, 0))
status       = stock < sum(f[0 .. L-1]) + Z · σ · √L  → Shortage risk
               otherwise order > 0                    → Reorder
               otherwise                              → OK
```

The 95% service level uses the notebook's `Z = 1.65` so results match the Python export. The other levels use the exact normal quantile.

## Run locally

Requires **Node.js 22.12 or newer** (see [`web/.nvmrc`](web/.nvmrc)).

```bash
cd web
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | Copies `app_data/` into `web/public/data/` and starts the dev server |
| `npm test` | Runs the unit tests, including the acceptance check below |
| `npm run build` | Copies the data, type-checks and builds the static site into `web/dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run ci` | `npm test` then `npm run build` (what the deployments run) |
| `npm run sync-data` | Only copies `app_data/` into `web/public/data/` |

`web/public/data/` is generated and git-ignored. After re-exporting results from Colab into `app_data/`, restart `npm run dev` or run `npm run sync-data`.

### Acceptance test

[`web/src/lib/acceptance.test.ts`](web/src/lib/acceptance.test.ts) runs the JavaScript inventory logic with the notebook's settings (XGBoost, L = 7, R = 7, Z = 1.65) and compares it with the Python export:

- `recommendations.csv`: same status for **1,200 / 1,200** rows, suggested order within ±1 unit for **1,200 / 1,200** (1,194 exact; exported forecasts are rounded to 2 decimals)
- `store_summary.csv`: identical status counts and stock per store
- `transfers.csv`: **100 / 100** transfer suggestions reproduced exactly

## Deploy

The site is fully static (about 10 MB of CSV data, no backend). Both configs live at the repository root, because the build reads `app_data/` from outside `web/`. Both run the tests before building, so a broken inventory calculation never deploys.

### Vercel

1. Import the GitHub repository in Vercel.
2. Keep **Root Directory** as the repository root. [`vercel.json`](vercel.json) sets the install command (`npm ci --prefix web`), the build command (`npm run ci --prefix web`), the output (`web/dist`) and the SPA fallback.
3. Under Settings → General, set the Node.js version to 22.x or newer.

Or from the command line, in the repository root: `npx vercel` (preview) or `npx vercel --prod`.

### Netlify

1. Add a new site from the GitHub repository. [`netlify.toml`](netlify.toml) sets base `web`, command `npm run ci`, publish `dist`, Node 24 and the SPA fallback.

Or from the command line, in the repository root: `npx netlify-cli deploy --build` (add `--prod` for production).

### Other static hosts

Run `npm run build` in `web/` and upload `web/dist/`. Configure a single-page-app fallback that serves `index.html` for unknown paths, so links like `/store/CA_1` work on reload.

## Notes

- **Windows:** `npm test` runs Vitest through [`web/scripts/vitest.mjs`](web/scripts/vitest.mjs). Some shells (e.g. Git Bash in VS Code) start Node with a lowercase drive letter (`c:\`), which makes Vitest load itself twice and fail. The wrapper avoids that.
- **Optional data:** `app_data/intervals_series.csv` is optional. Without it, the item page simply hides the range bands.
- **Out of scope for now:** a backend that runs the saved models live (e.g. price what-ifs). The model files are in Google Drive, not in this repo.

## License

[MIT](LICENSE)
