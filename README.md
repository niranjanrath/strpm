# Stock Research Desk (PWA)

A local-first stock research dashboard. Import stock research JSON, inspect a rule-based assessment and long trade-plan illustration, compare stocks, maintain a trade journal, and export backups.

## Run locally

IndexedDB and service workers require a secure context. The easiest option is to serve this folder over localhost:

```bash
python -m http.server 8000
```

Then open http://localhost:8000. You can also deploy the static files to any HTTPS static host. Opening `index.html` directly with `file://` may allow parts of the app to work, but PWA installation/offline caching will not work reliably.

## Use

1. Open **Import JSON**.
2. Paste a single JSON object or a JSON array of stock objects, or upload a `.json` file.
3. Validate and import. Existing ticker records are updated; each import is also retained as a research snapshot.
4. Select a stock to view its analysis.
5. Set capital and maximum risk in Settings.
6. Record completed trades in Trade Journal.
7. Export a backup regularly.

A sample NVDA record is available via **Load sample NVDA**. Its figures and sources are illustrative and are not live market data.

## JSON schema

Required: `ticker`, `company`. Other fields are optional. Numeric indicator fields should be numbers or `null`.

Supported fields include:
- `schema_version`, `ticker`, `company`, `why_today`
- `catalyst_type`, `catalyst`, `analyst`, `sector`, `sector_bias`
- `market`, `market_bias`, `data_as_of`, `data_delay`, `data_source`
- `price`, `vwap`, `ema9`, `ema20`, `rsi`, `rvol`, `support`, `resistance`
- `sources` (array of `{ "url": "...", "note": "..." }`)
- `interpretation`, `daily_trend`, `intraday_trend`, `volume_read`
- `assessment`, `assessment_reason`, `plan`, `suggested_decision`

You may import one object or an array of objects. `ticker` is normalised to uppercase.

## Important limitations

- No live market-data API, news retrieval, AI service or broker integration is included.
- Imported facts are not independently verified by the app.
- The rule engine is deliberately transparent and simple; it is not a validated trading strategy.
- Entry, stop and target levels are illustrative calculations from imported support/resistance and configured risk/reward. They are not trading instructions. Validate live quotes, spreads, liquidity, session conditions and currency conversion yourself.
- Indicator timeframes are not calculated or verified. Keep VWAP, EMA and RSI timeframe metadata consistent in the source JSON.
- Position sizing uses the configured capital and risk currency as if it matched the stock quote currency. For US stocks with EUR account capital, apply a verified EUR/USD conversion before relying on the result.
- Local data is stored in this browser profile. Export backups to protect it.

## Data stores

IndexedDB stores:
- `stocks`: latest record per ticker
- `researchSnapshots`: each import event
- `settings`: trading configuration
- `trades`: journal entries

## Mobile layout update
The interface includes responsive layouts for narrow phone screens: horizontally scrollable navigation, stacked content sections, compact metric cards, mobile-friendly action buttons, and contained horizontal scrolling for wide data tables. After deploying an update, close and reopen the installed PWA or refresh the site so the new service-worker cache is applied.


## Prompt template
The **Template v1.0** menu contains a copyable legacy research prompt for 5-minute day-trading analysis using EMA 9 and EMA 20. It is intentionally separate from newer 1H workflows. Public 5-minute data may be unavailable or delayed; the prompt instructs the research model to mark unavailable values rather than invent them.

## Dynamic Version 1.0 prompt lookbacks

The Template v1.0 page now lets you adjust the research prompt before copying it:
- Technical history: 50, 75, 100 or 150 completed 5-minute candles.
- Support/resistance structure: 20, 30, 50 or 75 completed 5-minute candles.
- RVOL comparison: 10, 20 or 30 prior regular sessions.

Changing a setting regenerates the prompt preview. Copy prompt copies the current configuration; Reset defaults restores 50 / 30 / 20. The original EMA 9 / EMA 20 and 5-minute methodology remains unchanged. These lookback settings request more historical context; they do not guarantee that public sources expose that data. Missing data must still be reported rather than fabricated.
