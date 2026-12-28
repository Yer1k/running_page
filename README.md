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

Synced with [yihong0618/running_page](https://github.com/yihong0618/running_page) at `5108667` (2026-12-22). Newer upstream changes are not covered.

This site defaults to the upstream **dashboard** theme (`theme_preset: dashboard` in `config.yml`). The **classic** theme is still selectable, and most of the features below exist only there.

**Rule for updating from upstream: keep everything under "Custom features" and "Personal configuration".** Merge shared files change by change. Do not replace a file with the upstream version, or keep the whole fork version and drop the upstream changes.

### Custom features (do not overwrite)

| Feature                                                                                                                                                                                                                                                                                            | Where                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| US locations: Chinese-to-English state and city names, state inferred from city, parks and trails mapped to a nearby city, town or county for places outside the city list, national and state parks matched by coordinates                                                                        | `src/static/us_locations.ts`, `src/static/us_parks.ts`, `extractUSCity` in `src/themes/classic/utils/utils.ts`                                                                                                                                         |
| US state boundaries and highlighting on the zoomed-out map                                                                                                                                                                                                                                         | `src/static/us_states.json`, `geoJsonForMap` in `src/themes/classic/utils/geoUtils.ts`                                                                                                                                                                 |
| Location view for non-Chinese sites (`ENABLE_LOCATION_FEATURES`, separate from `IS_CHINESE`), also shown during the city tour                                                                                                                                                                      | `src/themes/classic/utils/const.ts`, `src/themes/classic/components/RunMap`, `src/themes/classic/pages/index.tsx`                                                                                                                                      |
| Theme-aware province/state fill color                                                                                                                                                                                                                                                              | `src/themes/classic/components/RunMap`                                                                                                                                                                                                                 |
| Cities grouped by country, with a distance total per country; clicking a city filters by the parsed city                                                                                                                                                                                           | `src/themes/classic/components/LocationStat/CitiesStat.tsx`, `countryCities` in `src/themes/classic/hooks/useActivities.ts`                                                                                                                            |
| English display names for Chinese cities and countries, including city tour labels                                                                                                                                                                                                                 | `src/themes/classic/utils/cityTranslation.ts`, `src/themes/classic/utils/geoUtils.ts`                                                                                                                                                                  |
| English location summary, messages and Summary page hints                                                                                                                                                                                                                                          | `src/themes/classic/components/LocationStat`, `src/themes/classic/components/ActivityList`, `src/themes/classic/utils/const.ts`                                                                                                                        |
| Time-of-day periods (Dawn, Morning, Midday, Afternoon, Evening, Night) with a "Peak" label and click-to-filter                                                                                                                                                                                     | `timeOfDayForRun` in `src/themes/classic/utils/utils.ts`, `PeriodStat.tsx`                                                                                                                                                                             |
| Location parsing fixes: semicolon variants, country name spacing, international cities, municipalities kept as one city                                                                                                                                                                            | `src/themes/classic/utils/utils.ts`, `src/themes/classic/hooks/useActivities.ts`, `src/themes/classic/static/city.ts`                                                                                                                                  |
| Coros sync for a US account that keeps older history: `data.db` is rebuilt from `activities.json`, duplicates are skipped by time, types match the old ones, and activities without GPS use `America/New_York` before 2026-12-27 and `America/Chicago` after. Each sync fills in missing locations | `run_page/coros_sync.py`, `run_page/coros_import.py`, `run_page/db_from_json.py`, `run_page/fix_location.py`, `filter_on_export` in `run_page/generator/__init__.py`                                                                                   |
| City tour stops are numbered by first visit in every view, including single years                                                                                                                                                                                                                  | `groupRunsByCityAnchor` in `src/themes/classic/utils/geoUtils.ts`                                                                                                                                                                                      |
| Single-year city tour follows each trip, including returns; cities within 80 km count as one place                                                                                                                                                                                                 | `groupTrips` in `src/themes/classic/utils/geoUtils.ts`, `src/themes/classic/components/RunMap`                                                                                                                                                         |
| Total view merges map markers too close to tell apart (count and summed distance); click one to zoom in                                                                                                                                                                                            | `mergeStops` in `src/themes/classic/components/RunMap/tourLayout.ts`, `CityTour.tsx`                                                                                                                                                                   |
| Dashboard theme footprint map shows US states (upstream shows China provinces), with country and state counts from the fork's location parsing                                                                                                                                                     | `src/components/StateMap.tsx`, route map opening on US routes with labels in the selected language in `src/components/RouteMapCanvas.tsx` and `src/core/mapStyle.ts`, `usMapPathsPlugin` in `plugins/viteBuildPlugins.ts`, `src/core/activityIndex.ts` |
| Dashboard theme streak card counts weeks, not days                                                                                                                                                                                                                                                 | `src/components/StatsCards.tsx`                                                                                                                                                                                                                        |
| Dashboard theme header GitHub button links to this fork                                                                                                                                                                                                                                            | `src/components/Header.tsx`                                                                                                                                                                                                                            |
| Custom intro text on the yearly stats panel                                                                                                                                                                                                                                                        | `src/themes/classic/components/YearsStat`, `ENGLISH_INFO_MESSAGE` in `src/themes/classic/utils/const.ts`                                                                                                                                               |

### Personal configuration (do not overwrite)

- **Dashboard header** (`src/components/Header.tsx`): a notebook mark and "yer1k’s activity notebook".
- **Site** (`src/static/site-metadata.ts`, `public/images/favicon.png`): title, URL `running.yer1k.com`, avatar, Strava and About links.
- **Frontend settings** (`config.yml`): English, dashboard theme, avatar. (`src/themes/classic/utils/const.ts`): MapTiler `dataviz-light` / `dataviz-dark` and token, `IS_CHINESE = false`, lights on, elevation gain, rich titles, grid animation. (`src/themes/classic/utils/analytics.ts`): Google Analytics, used by both themes. The dashboard theme sends its own pageviews and loads Vercel Analytics (`src/themes/dashboard/index.tsx`).
- **Data sync** (`.github/workflows/run_data_sync.yml`): Coros (`teamapi.coros.com`), daily at 14:00 UTC, name and birth month, GitHub cache and save-to-parqent on, 21.1 km highlight thresholds, frontend paths trigger a run.
- **Custom domain** (`.github/workflows/gh-pages.yml`, `public/404.html`): the site is served from `/`, not `/<repo name>`.
- **Data and generated files:** `src/static/activities.json` and `assets/*.svg`. Never take these from upstream.
- **This README.** `README-CN.md` is intentionally absent.

### Acknowledgement

Running page is based on @[yihong0618](https://github.com/yihong0618)'s [running_page](https://github.com/yihong0618/running_page).
