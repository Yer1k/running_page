<p align="center">
  <img width="150" src="https://github.com/Yer1k/running_page/blob/master/public/images/favicon.png?raw=true" />
</p>

<h3 align="center">
  <a href="https://yer1k.github.io/running_page/"> Dingkun's running home page </a>
</h3>

<p align="center">
  <a href="https://github.com/Yer1k/running_page/actions/workflows/ci.yml"><img src="https://github.com/Yer1k/running_page/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/Yer1k/running_page/actions"><img src="https://github.com/Yer1k/running_page/actions/workflows/run_data_sync.yml/badge.svg" alt="Github Action"></a>

<p align="center">
  <img src="https://user-images.githubusercontent.com/15976103/98808834-c02f1d80-2457-11eb-9a7c-70e91faa5e30.gif" alt="demo" width="800">
</p>

## How it works

![image](https://github.com/yihong0618/running_page/assets/15976103/85d8d59d-2639-431e-8406-9d818afbd4ab)

## Features

1. GitHub Actions automatically synchronizes running data and generates page displays
2. Support for GitHub Pages and Vercel automated deployment
3. React Hooks
4. Mapbox for map display
5. Supports most sports apps such as nike strava...
6. Support for iOS shortcuts to automate data synchronization

## What's different in this fork

Compared with [yihong0618/running_page](https://github.com/yihong0618/running_page) at `32286c2` (2026-02-13), the last upstream commit merged in full. Newer upstream changes are not covered.

The backend (`run_page/`, Python dependencies and tests, `ci.yml`, new sync workflow steps) has since been synced to `5108667` (2026-12-22). The frontend has not.

**Rule for updating from upstream: keep everything under "Custom features" and "Personal configuration".** Merge shared files change by change. Do not replace a file with the upstream version, or keep the whole fork version and drop the upstream changes.

### Custom features (do not overwrite)

| Feature | Where |
| --- | --- |
| US locations: Chinese-to-English state and city names, state inferred from city, parks and trails mapped to a nearby city | `src/static/us_locations.ts`, `extractUSCity` in `src/utils/utils.ts` |
| US state boundaries and highlighting on the zoomed-out map | `src/static/us_states.json`, `geoJsonForMap` in `src/utils/utils.ts` |
| Location view for non-Chinese sites (`ENABLE_LOCATION_FEATURES`, separate from `IS_CHINESE`) | `src/utils/const.ts`, `src/components/RunMap`, `src/pages/index.tsx` |
| Theme-aware province/state fill color | `getRuntimeProvinceFillColor` in `src/utils/const.ts`, `src/components/RunMap` |
| Cities grouped by country, with a distance total per country | `src/components/LocationStat/CitiesStat.tsx`, `countryCities` in `src/hooks/useActivities.ts` |
| English display names for Chinese cities and countries | `src/utils/cityTranslation.ts` |
| English location summary and messages | `src/components/LocationStat`, `src/utils/const.ts` |
| Time-of-day periods (Dawn, Morning, Midday, Afternoon, Evening, Night) with a "Peak" label | `timeOfDayForRun` in `src/utils/utils.ts`, `PeriodStat.tsx` |
| Location parsing fixes: semicolon variants, country name spacing, international cities, municipalities kept as one city | `src/utils/utils.ts`, `src/hooks/useActivities.ts` |
| Coros sync for a US account that keeps older history: `data.db` is rebuilt from `activities.json`, duplicates are skipped by time, types match the old ones, and activities without GPS use `America/New_York` before 2026-12-27 and `America/Chicago` after | `run_page/coros_sync.py`, `run_page/coros_import.py`, `run_page/db_from_json.py`, `filter_on_export` in `run_page/generator/__init__.py` |
| Strava titles for activities that have none (from Coros). Add them with `python run_page/strava_titles.py activities.csv` from a Strava export. `run_page/coros_titles.py` writes them back to Coros | `run_page/coros_titles.py`, `run_page/strava_titles.py`, `run_page/strava_titles.json`, `run_page/coros_import.py` |
| Custom intro text on the yearly stats panel | `src/components/YearsStat`, `ENGLISH_INFO_MESSAGE` in `src/utils/const.ts` |

### Personal configuration (do not overwrite)

- **Site** (`src/static/site-metadata.ts`, `public/images/favicon.png`): title, URL `running.yer1k.com`, avatar, Strava and About links.
- **Frontend settings** (`src/utils/const.ts`): MapTiler `dataviz-light` / `dataviz-dark` and tokens, Google Analytics, `IS_CHINESE = false`, lights on, elevation gain, rich titles, grid animation.
- **Data sync** (`.github/workflows/run_data_sync.yml`): Coros (`teamapi.coros.com`), daily at 14:00 UTC, name and birth month, GitHub cache and save-to-parqent on, 21.1 km highlight thresholds, frontend paths trigger a run.
- **Custom domain** (`.github/workflows/gh-pages.yml`, `public/404.html`): the site is served from `/`, not `/<repo name>`.
- **Data and generated files:** `src/static/activities.json` and `assets/*.svg`. Never take these from upstream.
- **This README.** `README-CN.md` is intentionally absent.

### Upstream features missing here (not intentional customizations unless noted)

These exist upstream at `32286c2`, but the merge in `2da967c` kept the older fork files, so they are absent. They are safe to bring back, as long as the features above survive.

- Miles/feet units (`VITE_USE_IMPERIAL`)
- MapCN free map provider, its config checks, and the map load error notice
- Year summary view in the Life tab (the Python drawer is here; the UI and workflow step are not)
- Per-year GitHub heatmap shown when hovering a year
- Strava activity type colors (`Ride`, `Hike`, `Walk`, `Swim`)
- English "No route data" / "Invalid route data" messages (Chinese is hardcoded here)

### Acknowledgement

Running page is based on @[yihong0618](https://github.com/yihong0618)'s [running_page](https://github.com/yihong0618/running_page).
