# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Fork customizations: read before changing anything

This repo is a customized fork. Before building a feature or bringing in upstream changes, read "What's different in this fork" in `README.md`. Do not overwrite or remove the custom features or personal configuration listed there.

**Every time you add something that differs from upstream, document it** in that section, in the same change: a new feature, a changed behavior or a personal setting, however small. Update or remove its entry when the difference changes or goes away.

## Project Overview

This is a running activity tracking and visualization web application based on yihong0618's running_page. It consists of:
- **Frontend**: React + TypeScript + Vite application with Mapbox/MapTiler for map visualization
- **Backend**: Python scripts for syncing data from various fitness platforms (Strava, Garmin, Nike, Keep, Coros, Codoon, etc.)
- **Data Storage**: SQLite database (`run_page/data.db`) and JSON (`src/static/activities.json`)
- **Deployment**: GitHub Actions for automated data sync, supports GitHub Pages and Vercel

## Common Commands

### Frontend Development
```bash
# Install dependencies
pnpm install

# Development server
pnpm dev

# Build for production
vite build

# Lint and format
pnpm lint          # ESLint with auto-fix
pnpm check         # Check formatting
pnpm format        # Format code with Prettier
pnpm ci            # Run format, lint, and build
```

### Python Data Sync
```bash
# Install Python dependencies
pip install -r requirements.txt

# Sync data from platforms (examples)
python run_page/strava_sync.py <client_id> <client_secret> <refresh_token>
python run_page/garmin_sync.py <secret_string>
python run_page/gpx_sync.py    # Sync from GPX_OUT directory
python run_page/fit_sync.py    # Sync from FIT_OUT directory

# Generate SVG visualizations
python run_page/gen_svg.py --from-db --type github --output assets/github.svg
python run_page/gen_svg.py --from-db --type grid --output assets/grid.svg
python run_page/gen_svg.py --from-db --type circular --use-localtime

# Clean data
pnpm data:clean    # Remove database, activities, and generated files
```

## Architecture

### Data Flow
1. **Sync Scripts** (`run_page/*_sync.py`) fetch activities from fitness platforms
2. **Database** (`run_page/data.db`) stores normalized activity data via SQLAlchemy
3. **Generator** (`run_page/generator/`) exports activities to `src/static/activities.json`
4. **Frontend** loads activities.json and renders interactive visualizations

### Key Backend Components

**`run_page/*_sync.py`**: Platform-specific sync scripts that:
- Authenticate with fitness platforms
- Fetch activity data (distance, time, polyline, heart rate, etc.)
- Store in SQLite database via `run_page/generator/db.py`
- Support various output formats (GPX, TCX, FIT)

**`run_page/gen_svg.py`**: Generates SVG visualizations:
- `--type github`: GitHub contribution-style activity calendar
- `--type grid`: Distance-based grid visualization
- `--type circular`: Circular/radial activity visualization
- `--type monthoflife`: Life calendar showing activity across lifetime
- Uses `gpxtrackposter` library for rendering

**`run_page/generator/db.py`**: Database abstraction layer
- SQLAlchemy models for activities
- Handles activity normalization and deduplication
- Exports to JSON for frontend consumption

### Frontend Architecture

Upstream 3.0 layout. `src/App.tsx` loads a theme; `config.yml` picks the default, which is `dashboard` here.

- `src/themes/classic/`: the previous default, still selectable; holds most fork features
  - `pages/index.tsx`: main page with map, activity list and statistics
  - `components/`: `RunMap/` (MapLibre map and city tour), `ActivityList/` (summary page), `RunTable/`, `LocationStat/`, `YearsStat/`, `YearStat/`
  - `utils/utils.ts`: location parsing, titles, time of day, filters
  - `utils/geoUtils.ts`: polylines, GeoJSON, map styles, city clustering
  - `utils/const.ts`: map vendor, language and display settings
- `src/themes/dashboard/` and `src/components/`: upstream's dashboard theme, the default here
- `src/core/`: shared hooks, theme, i18n and data loading

### Map Integration

The classic theme renders with MapLibre GL, using the vendor set in `src/themes/classic/utils/const.ts` (`MAP_TILE_STYLES`).

### GitHub Actions Workflows

**`.github/workflows/run_data_sync.yml`**:
- Runs daily (cron) or on push to master
- Syncs data from configured platform (set via `RUN_TYPE` env var)
- Generates SVG visualizations
- Caches activities in GitHub Cache or commits to repo
- Triggers GitHub Pages build

**Configuration via env vars**:
- `RUN_TYPE`: Platform to sync (strava/garmin/nike/keep/coros/etc.)
- `ATHLETE`, `TITLE`: Display names
- `SAVE_DATA_IN_GITHUB_CACHE`: Use GitHub cache vs. git commits
- `BUILD_GH_PAGES`: Enable GitHub Pages deployment

## Important Patterns

### Adding New Activity Sources
1. Create `run_page/<platform>_sync.py` following existing patterns
2. Use `run_page/generator/db.py` to save activities
3. Update `.github/workflows/run_data_sync.yml` with new RUN_TYPE
4. Handle polyline encoding (Strava polyline format standard)

### Frontend Data Schema
Activities in `src/static/activities.json` must include:
- `run_id`: Unique identifier
- `name`, `distance`, `moving_time`, `start_date_local`
- `type`: Activity type (Run, cycling, hiking, walking, swimming)
- `subtype`: Run subtype (generic, trail, treadmill)
- `summary_polyline`: Encoded polyline for map rendering
- Optional: `average_heartrate`, `elevation_gain`, `location_country`

### Coordinate Systems
- **Chinese services** (Keep, Codoon): Use GCJ02 coordinate system
- **International services** (Strava, Garmin): Use WGS84
- Set `NEED_FIX_MAP` in `src/themes/classic/utils/const.ts` to enable coordinate transformation
- Transformation handled in `pathForRun()` (`utils/geoUtils.ts`) via `gcoord` library

### Styling and Theming
- Uses Tailwind CSS v4 with `@tailwindcss/vite` plugin
- SVG color mapping in `vite.config.ts` converts fill colors to CSS classes
- Theme switching updates both UI and map styles synchronously

## Configuration Files

- `config.yaml`: Optional sync configuration (copy from `config-example.yaml`)
- `vite.config.ts`: Frontend build configuration, SVG processing
- `pyproject.toml`: Python dependencies and package metadata
- `package.json`: Node.js dependencies and scripts
- Environment variables in GitHub Actions for API credentials
