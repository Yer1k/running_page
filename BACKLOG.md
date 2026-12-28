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

## Improve the mobile layout

Done (2026-12-27). Both themes were adjusted for narrow screens; see "What's
different in this fork" in `README.md`.
