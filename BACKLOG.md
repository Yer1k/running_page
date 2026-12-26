# Backlog

## Show activities without distance

I would love the website to show activities that have no distance, such as yoga,
strength training, cardio, pilates and indoor cycling.

They are dropped today in two places:

- `run_page/gpxtrackposter/track_loader.py`: files under 100 m are not loaded
  (`min_length`)
- `run_page/generator/__init__.py`: `load()` only exports activities with
  `distance > 0.1`

Removing those filters is not enough on its own:

- `run_page/coros_import.py` needs types for them. Today they would all become
  `Workout`.
- Lists, totals, charts and SVGs are built around distance, so these activities
  need to be shown by duration instead.

As of 2026-12-26 there were 59 such activities in Coros. They stay there, so a
later sync can add them.

## Use Strava titles for Coros activities

Activities synced from Coros have no title of their own, so the site shows a
generic one. Where the same activity is on Strava, I would like to use its
Strava title.

- Match by start time, as `run_page/coros_import.py` does for duplicates. IDs
  differ between Strava and Coros.
- Only fill in empty titles. Keep the titles already in the history.
- Titles could come from the Strava API or from `activities.csv` in a Strava
  data export.
- The titles must end up in the data the sync keeps (the GitHub cache), and
  survive a rebuild after the cache is lost.

### Where this stands (2026-12-26)

Paused. No titles have been filled or renamed yet.

**Built on branch `strava-titles`, not run against real data:**

- `run_page/strava_titles.py`: turns `activities.csv` into
  `run_page/strava_titles.json`, which `run_page/coros_import.py` uses to fill
  empty titles on each sync. Tested with a made-up export only.
- `run_page/coros_titles.py`: renames Coros activities to their Strava titles,
  using the unofficial `POST /activity/update`. Previews unless given
  `--apply`. The request has never been sent from this repo.

**Next, once the Strava data export (requested 2026-12-26) arrives:**

1. Run `python run_page/strava_titles.py activities.csv`. Look through the JSON
   before committing it: the repo is public, and the export may include titles
   of private activities.
2. Preview with `python run_page/coros_titles.py <account> activities.csv`, then
   rename one with `--apply --limit 1`, check it in the Coros app, then run with
   `--apply`.

**Keeping titles in step later.** My routine: record on the Coros watch, Strava
pulls it from Coros, then I edit the title and add photos in the Strava app. I
never edit titles in Coros.

- Titling in Coros first is not practical: Strava usually has the activity
  before I can rename it, and later renames do not reliably carry over (from
  forum reports, not tested).
- Strava API in the daily sync: needs a Strava subscription, which I do not
  have.
- Periodic export and the two scripts above: free and official, but manual.
- Not tried: read titles from the Strava website with a login cookie, as
  `run_page/strava_web_sync.py` does, then update the site and Coros in the
  daily sync. To check first: whether it works without a subscription, how long
  the cookie lasts, storing it as a GitHub secret (it is effectively my Strava
  login), and Strava's terms on automated access. Start with a local test that
  only prints recent titles.

## Total view: points are off at the map zoom

On the Total view, the points do not line up with the map's zoom setting.

Reported on 2026-12-26. Not reproduced or investigated yet.

Likely places to start: the city tour in
`src/themes/classic/pages/index.tsx`, and `groupRunsByCityAnchor` in
`src/themes/classic/utils/geoUtils.ts`, which sets each stop's position and zoom.

## Improve the mobile layout

The site needs a better layout on phones, especially the classic theme
(`?theme=classic`). The dashboard theme, now the default, needs a check too.
