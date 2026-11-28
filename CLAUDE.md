# Inventory AI: web app brief

This file tells Claude Code what this project is and what to build. Read it fully before starting.

## 1. The project

University ML project (team Gentlewomen). **Problem:** retailers lose sales when items run out and waste money when they hold too much stock.
**Solution:** forecast daily demand per item and store with ML/DL models, then turn the forecasts into shortage warnings and reorder quantities for a human to review.

- **Data:** the M5 Walmart dataset (Kaggle). The scope is **state CA, all 4 stores (CA_1–CA_4), category FOODS, top 300 items** = 1,200 item-store series.
- **Models:** all trained in Google Colab (see `notebooks/`):
  - Baselines: 28-day moving average, seasonal naive
  - XGBoost
  - LSTM (custom PyTorch, item and store embeddings)
  - DeepAR (StudentT) and Temporal Fusion Transformer (TFT), both via neuralforecast
  - Bias-corrected versions of TFT and DeepAR (forecasts scaled by their validation under-forecast)
- **Dates:**
  - Train: until 2016-03-27
  - Validation: 2016-03-28 → 2016-04-24
  - **Test (the 28 days the app shows as "the future"): 2016-04-25 → 2016-05-22**

**The app is a retrospective demo.** "Today" in the app is **2016-04-24**: forecasts start the next day. Because the period is historical, the app can also reveal what actually happened (the `actual` column) to show how good the forecasts were. Make the simulated "today" date visible in the UI.

**Stock levels are simulated.** M5 has no stock or lead-time data, so starting stock was drawn randomly (7–21 days of demand). Label this clearly wherever stock is shown (e.g. a small "simulated stock" badge or tooltip).

## 2. The data (`app_data/`, exported from Colab; never edit by hand)

Copy it into the app with a script (e.g. `npm run sync-data` copies `../app_data/*` to `web/public/data/`), so `app_data/` stays the single source.
**Inspect the real files first.** The schemas below are what the notebook writes, but verify column names and row counts before coding against them.

| File | Rows (approx.) | Columns |
|---|---|---|
| `meta.json` | – | `state`, `stores` (comma-separated), `category`, `n_items`, `best_model`, `lead_time`, `review`, `z`, `test_start`, `test_end` |
| `forecast_series.csv` | 1,200 × 28 | `store_id, item_id, date, actual`, then **one column per model** (names contain spaces/parentheses, e.g. `Moving average (28d)`, `TFT (bias-corrected)`). Test period only |
| `history_series.csv` | 1,200 × 112 | `store_id, item_id, date, sales`. The 112 days before the test period |
| `forecast_store.csv` | 4 × 28 | `store_id, date, actual, <model columns>`. Sums over the store's items |
| `forecast_state.csv` | 28 | `date, actual, <model columns>`. Sums over all series |
| `inventory_inputs.csv` | 1,200 | `store_id, item_id, stock_now, sigma_<model>` for each model (σ = std of daily forecast error on validation) |
| `recommendations.csv` | 1,200 | `store_id, item_id, dept_id, stock_now, forecast_next_7d, forecast_next_14d, safety_stock, target_level, days_of_cover, status, suggested_order`. Computed in Python with `best_model` and the defaults in `meta.json`. `status` is one of `⚠️ Shortage risk`, `🟡 Reorder`, `✅ OK` |
| `store_summary.csv` | 5 | `store_id` (4 stores + `CA total`), `items, shortage_risk, reorder, ok, stock_now_units, forecast_next_7d_units, suggested_order_units` |
| `transfers.csv` | varies | `item_id, from_store, to_store, units` (may be empty) |
| `model_comparison.csv` | 8 | `model`, `MAE/RMSE/WAPE valid`, `MAE/RMSE/WAPE test`, `WAPE 7-day test`, `WAPE 14-day test`, `bias test`, `train time (s)`, `WAPE gain vs baseline`. WAPE and bias are **fractions** (0.482); the gain is a **percent number** (9.3) |
| `accuracy_by_level.csv` | 8 | model (first column, may have an empty header), `item-store, daily`, `item-store, 7-day`, `store total, daily`, `state total, daily` (fractions) |
| `inventory_simulation.csv` | 9 | model (first column, may have an empty header), `stockout item-days`, `lost sales (units)`, `fill rate` (fraction), `avg stock (units/series)` |
| `intervals_series.csv` | 1,200 × 28 | **Optional, may not exist.** `store_id, item_id, date`, then `<model>|lo80`, `<model>|hi80`, `<model>|lo95`, `<model>|hi95` for TFT/DeepAR (and their bias-corrected versions). If the file is missing, hide the range band without errors |

Parse the CSVs once at startup (e.g. PapaParse with `dynamicTyping`). Index series by `store_id|item_id` in a `Map`. The total data is a few MB, so no backend is needed.

## 3. Inventory logic (must match the Python notebook exactly)

Per series, using the chosen model's 28-day forecast `f[0..27]` (`f[0]` = 2016-04-25), its `σ` and `stock_now`:

```
L = lead time (default meta.lead_time = 7), R = review period (default meta.review = 7), Z = meta.z (1.65)
D_L    = sum(f[0 .. L-1])                    # demand until a new order can arrive
D_LR   = sum(f[0 .. L+R-1])                  # demand until the next order after that arrives
SS     = Z * σ * sqrt(L + R)                 # safety stock
target = D_LR + SS
order  = ceil(max(target - stock_now, 0))
risk   = stock_now < D_L + Z * σ * sqrt(L)
status = risk ? "Shortage risk" : (order > 0 ? "Reorder" : "OK")
days_of_cover = stock_now / max(mean(f), 1e-6)
```
- **Lead time limit:** require L + R ≤ 28 (the forecast horizon).
- **Service level → Z:** use the inverse normal CDF (90% → 1.2816, 95% → 1.6449, 99% → 2.3263). Note that `meta.z` = 1.65 exactly, so use 1.65 when reproducing the Python results.

**Transfers between stores** (same item, greedy), same as the notebook:
- `need = target − stock` for series at shortage risk
- `have = stock − target` for series with stock above target
- For each needing store (largest need first), take from the stores with the most surplus first. Transfer `floor(min(need, have))` if it's ≥ 1 unit.

**Acceptance check (required):** with `model = meta.best_model`, L = 7, R = 7, Z = 1.65, the JS implementation must reproduce `recommendations.csv`:
- the same `status` for ≥ 99% of rows
- `suggested_order` within ±1 unit (exported forecasts are rounded to 2 decimals and σ to 3, so tiny differences are expected)

Write this as an automated test (Vitest) and report the match rate.

## 4. What to build

**Stack:** Vite + React + TypeScript, React Router, Tailwind CSS, Recharts, PapaParse, Vitest.
**Deployment:** static site (Vercel or Netlify). The data is served from `public/data/`.

**Global controls** (header, apply to every page, kept in the URL or a context):
- **Model selector:** default `meta.best_model` with a "selected by validation" badge; all models available
- **Service level:** 90 / 95 / 97.5 / 99%
- **Lead time:** 1–14 days

All recommendations, KPIs and transfers are **recomputed live in the browser** from `forecast_series` + `inventory_inputs` when these change. Use `recommendations.csv` only for the acceptance test, not for display.

### Pages
1. **State overview (`/`)**
   - KPI cards: forecast units next 7 days, items at shortage risk, units to order, selected model
   - State total chart: last 56 days of history + 28-day forecast, with a toggle "show what actually happened" that adds the `actual` line
   - One card per store (key numbers, link to the store page)
   - A small bar chart comparing stores
2. **Store page (`/store/:storeId`)**
   - KPIs and the store total chart (same chart style)
   - **Recommendations table:** sortable; filter by status and department; item search; status shown as colored badges; rows link to the item page
   - **Transfers in/out** for this store
   - **"Export purchase order"** button: downloads a CSV of items with order > 0
3. **Item page (`/store/:storeId/item/:itemId`)**
   - Chart: history + forecasts. Multi-select which models to draw; the 80%/95% range band if `intervals_series.csv` exists for the selected model; `actual` toggle
   - Inventory panel: stock now (simulated badge), forecast for 7/14 days, safety stock, target, suggested order, status. It updates with the global controls
   - **"Same item in other stores":** a small table of stock/status/order in the other 3 stores
4. **Models page (`/models`)**
   - The comparison table (formatted %, best values highlighted)
   - Accuracy by level
   - The simulation table and a scatter of avg stock vs. lost sales per model
   - A short "What we found" text built from §5

**UX:**
- Clean, professional dashboard look; works on a laptop screen
- Loading state while the data parses
- Clear empty and error states
- Number formatting with thousands separators
- No emoji in the UI: map the status strings to colored badges

## 5. Results to present (final whole-state run)

| Model | Test WAPE daily | 7-day totals | 14-day totals | Bias | Lost sales (sim) | Fill rate |
|---|---|---|---|---|---|---|
| TFT | **48.2%** | 28.8% | 25.4% | 86.0% | 16,277 | 91.4% |
| TFT (bias-corrected) | 48.6% | **28.3%** | **24.7%** | 94.2% | 13,558 | 92.9% |
| LSTM | 50.2% | 28.6% | 24.9% | 97.3% | **12,244** | **93.6%** |
| DeepAR | 50.3% | 29.7% | 26.3% | 87.4% | 16,752 | 91.2% |
| XGBoost | 51.0% | 30.4% | 26.7% | 96.9% | 12,613 | 93.4% |
| Moving average (28d) | 53.1% | 29.9% | 26.4% | 97.0% | 13,942 | 92.7% |

**Key findings** (use these on the Models page):
1. **Best daily accuracy:** TFT, 9.3% lower WAPE than the moving-average baseline.
2. **Best for inventory decisions:** the LSTM had the fewest lost sales and the highest fill rate. Orders depend on demand summed over several days, and the LSTM's forecasts are nearly unbiased.
3. **Median-forecast bias:** TFT and DeepAR use median forecasts, which run about 13% too low for skewed sales data and lead to under-ordering. Bias correction (scaling by the validation under-forecast) cut TFT's lost sales by 17%.
4. **Model selection:** the validation-based selection picked XGBoost. On the test period LSTM did better, so a single 28-day validation window is an imperfect guide.
5. **More data:** training on all 4 stores vs. one store gave no accuracy gain on CA_1 when each was tuned to its best setting (7-day WAPE 28.2% vs. 27.8%). The whole-state model is still useful in practice: one model serves all stores, and it enables store dashboards and transfers.

## 6. Build phases (commit after each)

1. **Scaffold + data layer:** Vite/React/TS/Tailwind setup, the `sync-data` script, typed loaders, the inventory logic module + transfer algorithm, and the **acceptance test** from §3. Report the match rate.
2. **Layout + global controls + State overview**
3. **Store page** (table, filters, transfers, CSV export)
4. **Item page** (multi-model chart, ranges, inventory panel, other stores)
5. **Models page**, then polish (loading/empty states, formatting, responsive check)
6. **Deployment:** build passes, a README with run/deploy instructions, and deployment config

**After each phase:** `npm run build` and `npm test` must pass. Keep components small. Put the inventory math in pure functions with tests, separate from the UI.

## 7. Out of scope for now (possible later)

A Python FastAPI backend that runs the saved models live (e.g. "what if the price drops 20%?"). Model files are in Google Drive (`outputs_state/`), not in this repo. Don't start this unless asked.
