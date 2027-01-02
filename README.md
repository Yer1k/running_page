<p align="center">
  <img width="150" src="https://github.com/Yer1k/running_page/blob/master/public/images/favicon.png?raw=true" />
</p>

<h3 align="center">
  <a href="https://running.yer1k.com/"> Dingkun's running home page </a>
</h3>

<p align="center">
  <a href="https://github.com/Yer1k/running_page/actions/workflows/ci.yml"><img src="https://github.com/Yer1k/running_page/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/Yer1k/running_page/actions"><img src="https://github.com/Yer1k/running_page/actions/workflows/run_data_sync.yml/badge.svg" alt="Github Action"></a>

My running and activity log since 2018, built on [yihong0618/running_page](https://github.com/yihong0618/running_page) and reworked for runs in the US and abroad. Activities sync from Coros every day.

## Two views

The button with the grid or map icon in the header switches between them. `?theme=dashboard` and `?theme=classic` link to one directly.

### Dashboard (default)

Yearly, monthly and weekly goals, a weekly streak, an activity heatmap, the activity log, a US footprint map, a route map, personal bests and a calendar.

![Dashboard view: switching heatmap years and scrolling to the activity log](docs/readme/dashboard.gif)

### Classic: follow a year of trips

Pick a year and the map replays it trip by trip, with numbered stops and distances for each place.

![Classic view: the map replaying the 2026 trips across the US](docs/readme/classic-tour.gif)

### Classic: places and times of day

Cities and parks are grouped by country. Click a time of day to filter the map and the list, or click a merged marker on the all-time map to zoom in.

![Classic view: filtering by morning runs, then zooming into a cluster of places](docs/readme/classic-places.gif)

## On a phone

| Classic                                                                                                                   | Dashboard                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| <img src="docs/readme/mobile-classic.gif" width="300" alt="Classic view on a phone: map first, then 7 recent activities"> | <img src="docs/readme/mobile-dashboard.gif" width="300" alt="Dashboard view on a phone: goals, heatmap and activity log"> |

## How it works

1. A GitHub Action runs daily and pulls new activities from Coros.
2. It fills in locations and writes `src/static/activities.json` and the SVGs in `assets/`.
3. The React and Vite frontend is built and deployed to GitHub Pages.

To run the site locally:

```bash
pnpm install
pnpm dev
```

For setting up your own copy, including other data sources, see the [original project](https://github.com/yihong0618/running_page).

## What's different in this fork

Synced with [yihong0618/running_page](https://github.com/yihong0618/running_page) at `5108667` (2026-12-22). Newer upstream changes are not covered.

This site defaults to the upstream **dashboard** theme (`theme_preset: dashboard` in `config.yml`). The **classic** theme is still selectable, and most of the features below exist only there.

**Rule for updating from upstream: keep everything under "Custom features" and "Personal configuration".** Merge shared files change by change. Do not replace a file with the upstream version, or keep the whole fork version and drop the upstream changes.

### Custom features (do not overwrite)

| Feature                                                                                                                                                                                                                                                                                                                                | Where                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| US locations: Chinese-to-English state and city names, state inferred from city, parks and trails mapped to a nearby city, town or county for places outside the city list, national and state parks matched by coordinates                                                                                                            | `src/static/us_locations.ts`, `src/static/us_parks.ts`, `extractUSCity` in `src/themes/classic/utils/utils.ts`                                                                                                                                         |
| US state boundaries and highlighting on the zoomed-out map                                                                                                                                                                                                                                                                             | `src/static/us_states.json`, `geoJsonForMap` in `src/themes/classic/utils/geoUtils.ts`                                                                                                                                                                 |
| Location view for non-Chinese sites (`ENABLE_LOCATION_FEATURES`, separate from `IS_CHINESE`), also shown during the city tour                                                                                                                                                                                                          | `src/themes/classic/utils/const.ts`, `src/themes/classic/components/RunMap`, `src/themes/classic/pages/index.tsx`                                                                                                                                      |
| Theme-aware province/state fill color                                                                                                                                                                                                                                                                                                  | `src/themes/classic/components/RunMap`                                                                                                                                                                                                                 |
| Cities grouped by country, with a distance total per country; clicking a city filters by the parsed city                                                                                                                                                                                                                               | `src/themes/classic/components/LocationStat/CitiesStat.tsx`, `countryCities` in `src/themes/classic/hooks/useActivities.ts`                                                                                                                            |
| English display names for Chinese cities and countries, including city tour labels                                                                                                                                                                                                                                                     | `src/themes/classic/utils/cityTranslation.ts`, `src/themes/classic/utils/geoUtils.ts`                                                                                                                                                                  |
| English location summary, messages and Summary page hints                                                                                                                                                                                                                                                                              | `src/themes/classic/components/LocationStat`, `src/themes/classic/components/ActivityList`, `src/themes/classic/utils/const.ts`                                                                                                                        |
| Time-of-day periods (Dawn, Morning, Midday, Afternoon, Evening, Night) with a "Peak" label and click-to-filter                                                                                                                                                                                                                         | `timeOfDayForRun` in `src/themes/classic/utils/utils.ts`, `PeriodStat.tsx`                                                                                                                                                                             |
| Location parsing fixes: semicolon variants, country name spacing, international cities, municipalities kept as one city                                                                                                                                                                                                                | `src/themes/classic/utils/utils.ts`, `src/themes/classic/hooks/useActivities.ts`, `src/themes/classic/static/city.ts`                                                                                                                                  |
| Coros sync for a US account that keeps older history: `data.db` is rebuilt from `activities.json`, duplicates are skipped by time, types match the old ones, and activities without GPS use `America/New_York` before 2026-12-27 and `America/Chicago` after. Each sync fills in missing locations                                     | `run_page/coros_sync.py`, `run_page/coros_import.py`, `run_page/db_from_json.py`, `run_page/fix_location.py`, `filter_on_export` in `run_page/generator/__init__.py`                                                                                   |
| Activities without a distance (strength, climbing and other indoor sessions) are kept (upstream drops them)                                                                                                                                                                                                                            | `load_fit` and `_load_fit_data` in `run_page/gpxtrackposter/track.py`, `keep_short` in `run_page/gpxtrackposter/track_loader.py` and `run_page/generator/__init__.py`                                                                                  |
| Titles typed in Coros show on the site (upstream drops them): they fill empty titles only, and default names like "Frisco Run" are ignored                                                                                                                                                                                             | `fill_titles` in `run_page/coros_import.py`, `run_page/coros_sync.py`                                                                                                                                                                                  |
| Older Strava titles are read from the optional `STRAVA_TITLES` secret, so they are not stored in the repo                                                                                                                                                                                                                              | `run_page/coros_import.py`, `.github/workflows/run_data_sync.yml`                                                                                                                                                                                      |
| City tour stops are numbered by first visit in every view, including single years                                                                                                                                                                                                                                                      | `groupRunsByCityAnchor` in `src/themes/classic/utils/geoUtils.ts`                                                                                                                                                                                      |
| Single-year city tour follows each trip, including returns; cities within 80 km count as one place                                                                                                                                                                                                                                     | `groupTrips` in `src/themes/classic/utils/geoUtils.ts`, `src/themes/classic/components/RunMap`                                                                                                                                                         |
| Total view merges map markers too close to tell apart (count and summed distance); click one to zoom in                                                                                                                                                                                                                                | `mergeStops` in `src/themes/classic/components/RunMap/tourLayout.ts`, `CityTour.tsx`                                                                                                                                                                   |
| Dashboard theme footprint map shows US states (upstream shows China provinces), with country and state counts from the fork's location parsing                                                                                                                                                                                         | `src/components/StateMap.tsx`, route map opening on US routes with labels in the selected language in `src/components/RouteMapCanvas.tsx` and `src/core/mapStyle.ts`, `usMapPathsPlugin` in `plugins/viteBuildPlugins.ts`, `src/core/activityIndex.ts` |
| Dashboard theme streak card counts weeks, not days, Monday to Sunday as Strava does. **Differs from upstream**, which also shows the longest streak in days and uses Sunday-to-Saturday weeks: keep the fork's version when syncing                                                                                                    | `src/components/StatsCards.tsx`, `weekIndexFromEpochDay` in `src/core/activityIndex.ts`                                                                                                                                                                |
| Dashboard theme activity log filters by type, with a count on each button, names for the less common types, an "Any distance" label, and a Year dropdown with its arrow inset from the border                                                                                                                                          | `src/components/ActivityLog.tsx`                                                                                                                                                                                                                       |
| Dashboard theme heatmap year and ALL buttons set the year for the whole page, so the activity log and its type counts follow them, and the log's Year dropdown moves the heatmap too (upstream's buttons only change the heatmap). On first load the heatmap and activity log show the latest year and the rest shows all years        | `src/components/ContributionHeatmap.tsx`, `src/themes/dashboard/index.tsx`                                                                                                                                                                             |
| Dashboard theme heatmap, activity log and summary page share four type groups: Run, Ride, Hike and Workout (upstream's catch-all is called Training). Walks and minor sports count as Workout                                                                                                                                          | `src/core/activityTypes.ts`, `src/components/ContributionHeatmap.tsx`, `src/components/ActivityLog.tsx`, `src/components/SummaryPage.tsx`                                                                                                              |
| Dashboard theme light mode heatmap shows Ride in rust, not blue, so it stands apart from Run. Dark mode is unchanged                                                                                                                                                                                                                   | `src/components/ContributionHeatmap.tsx`                                                                                                                                                                                                               |
| Dashboard theme header GitHub button links to this fork                                                                                                                                                                                                                                                                                | `src/components/Header.tsx`                                                                                                                                                                                                                            |
| Custom intro text on the yearly stats panel, counting calendar years so the number matches the dashboard theme                                                                                                                                                                                                                         | `src/themes/classic/components/YearsStat`, `ENGLISH_INFO_MESSAGE` in `src/themes/classic/utils/const.ts`                                                                                                                                               |
| Classic theme on narrow screens (below 1024px): the map sits above the stats, and the activity table shows 7 rows until "Show all" is pressed                                                                                                                                                                                          | `src/themes/classic/pages/index.tsx`, `src/themes/classic/components/RunTable`, `src/core/hooks/useIsNarrow.ts`                                                                                                                                        |
| Dashboard theme on narrow screens: the activity log has 7 activities per page (16 on wider screens), hides the time of day, and shows the type as an icon beside the name so date, name and distance fit; the heatmap opens the current year at this week, with its title and year buttons staying put; the header has tighter spacing | `src/components/ActivityLog.tsx`, `src/components/ContributionHeatmap.tsx`, `src/components/Header.tsx`, `src/themes/dashboard/index.css`, `src/core/hooks/useIsNarrow.ts`                                                                             |

### Personal configuration (do not overwrite)

- **Dashboard header** (`src/components/Header.tsx`): a notebook mark and "yer1k’s activity notebook".
- **Site** (`src/static/site-metadata.ts`, `public/images/favicon.png`): title, URL `running.yer1k.com`, avatar, Strava and About links. The browser tab title in `index.html` is "Activity Notebook".
- **Frontend settings** (`config.yml`): English, dashboard theme, avatar. (`src/themes/classic/utils/const.ts`): MapTiler `dataviz-light` / `dataviz-dark` and token, `IS_CHINESE = false`, lights on, elevation gain, rich titles, grid animation. (`src/themes/classic/utils/analytics.ts`): Google Analytics, used by both themes. The dashboard theme sends its own pageviews and loads Vercel Analytics (`src/themes/dashboard/index.tsx`).
- **Data sync** (`.github/workflows/run_data_sync.yml`): Coros (`teamapi.coros.com`), daily at 15:27 UTC (9:27 AM Chicago time, 10:27 AM in daylight saving time), name and birth month, GitHub cache and save-to-parqent on, 21.1 km highlight thresholds, frontend paths trigger a run.
- **Custom domain** (`.github/workflows/gh-pages.yml`, `public/404.html`): the site is served from `/`, not `/<repo name>`.
- **Data and generated files:** `src/static/activities.json` and `assets/*.svg`. Never take these from upstream.
- **No Dependabot:** `.github/dependabot.yml` is removed. Do not bring it back from upstream.
- **This README and its GIFs** (`docs/readme/`). `README-CN.md` is intentionally absent.

### Acknowledgement

Running page is based on @[yihong0618](https://github.com/yihong0618)'s [running_page](https://github.com/yihong0618/running_page).
