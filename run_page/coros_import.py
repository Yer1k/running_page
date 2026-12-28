"""
Add downloaded Coros FIT files to the existing activity history.

A Coros activity is skipped when it is already there, matched by ID or by time
(Strava and Coros use different IDs). The only change made to existing activities
is to their titles, from Coros and from the optional STRAVA_TITLES list.
"""

import datetime
import json
import os
import re
from zoneinfo import ZoneInfo

import polyline
from config import FIT_FOLDER, JSON_FILE, SQL_FILE, run_map, start_point
from db_from_json import load_json_activities, parse_duration, restore_db
from fix_location import fix_locations
from generator import Generator
from generator.db import Activity, update_or_create_activity
from gpxtrackposter import track_loader
from polyline_processor import filter_out
from tzfpy import get_tz

# Used for activities without GPS, such as treadmill runs
DEFAULT_TIMEZONE = os.getenv("RUNNING_PAGE_TIMEZONE") or "America/Chicago"
# Older ones without GPS were recorded while living in Eastern time
OLD_TIMEZONE = "America/New_York"
OLD_BEFORE = datetime.datetime(2026, 12, 27, tzinfo=ZoneInfo("America/Chicago"))
# Exceptions for activities without GPS, by UTC date
TIMEZONE_EXCEPTIONS = {datetime.date(2026, 11, 9): "America/Chicago"}

# FIT sport names to the types already in the history
TYPE_DICT = {
    "Run": "Run",
    "cycling": "Ride",
    "walking": "Walk",
    "hiking": "Hike",
    "swimming": "Swim",
    "training": "Workout",
    "fitness_equipment": "Workout",
    "generic": "Workout",
}

SAME_START = datetime.timedelta(minutes=2)

# Coros names an activity "<place> <sport>", such as "Frisco Run". Those are not
# titles, so the site keeps making its own. A typed title ending the same way is
# skipped too.
DEFAULT_TITLE = re.compile(
    r"(^|\s)(Run|Hike|Walk|Bike|Ride|Swim|Climb|Bouldering|Flatwater|Wakesurfing|Cardio|Strength)$"
)


def parse_start(value):
    start = datetime.datetime.fromisoformat(value)
    return start if start.tzinfo else start.replace(tzinfo=datetime.UTC)


# A default name that was filled in as a title before it was ignored
WRONG_TITLE = "Gym Cardio"


def timed_titles(titles):
    """Turn (timestamp, title) pairs into (start time, title), dropping blanks."""
    return [
        (datetime.datetime.fromtimestamp(timestamp, datetime.UTC), title.strip())
        for timestamp, title in titles
        if timestamp and title and title.strip()
    ]


def title_at(start, titles):
    if not titles:
        return None
    nearest, title = min(titles, key=lambda item: abs(item[0] - start))
    return title if abs(nearest - start) <= SAME_START else None


def fill_titles(activities, titles, strava_titles=()):
    """
    Fill empty titles from (timestamp, title) pairs. Return the count.

    Strava titles come first, and also replace a title taken from Coros.
    """
    coros = [item for item in timed_titles(titles) if not DEFAULT_TITLE.search(item[1])]
    strava = timed_titles(strava_titles)

    filled = 0
    for activity in activities:
        start = parse_start(activity.start_date)
        if activity.name == WRONG_TITLE:
            activity.name = ""
        from_coros = title_at(start, coros)
        title = title_at(start, strava)
        if title and activity.name in ("", None, from_coros):
            new = title
        else:
            new = activity.name or from_coros
        if new and new != activity.name:
            activity.name = new
            filled += 1
    return filled


def existing_intervals(activities):
    intervals = []
    for item in activities:
        start = parse_start(item["start_date"])
        intervals.append((start, start + parse_duration(item["moving_time"])))
    return intervals


def is_duplicate(start, end, intervals):
    return any(
        abs(start - other_start) <= SAME_START
        or (start < other_end and other_start < end)
        for other_start, other_end in intervals
    )


def to_activity(track):
    """Convert a FIT track to match the existing history."""
    activity = track.to_namedtuple(run_from="fit")
    sport = TYPE_DICT.get(track.type, track.type.title().replace("_", ""))

    # Use the offset on the activity's own date, so daylight saving is right
    zone = OLD_TIMEZONE if track.start_time < OLD_BEFORE else DEFAULT_TIMEZONE
    zone = TIMEZONE_EXCEPTIONS.get(track.start_time.date(), zone)
    if track.start_latlng:
        zone = get_tz(lng=track.start_latlng.lon, lat=track.start_latlng.lat) or zone
    local = track.start_time.astimezone(ZoneInfo(zone))

    # Privacy trim happens once, here. It is not repeated on export.
    route = filter_out(track.polyline_str) or ""
    # Look up the location from the trimmed route, not the real start point
    points = polyline.decode(route) if route else []

    return activity._replace(
        type=sport,
        subtype=sport,
        start_date=track.start_time.strftime("%Y-%m-%d %H:%M:%S+00:00"),
        start_date_local=local.strftime("%Y-%m-%d %H:%M:%S"),
        map=run_map(route),
        start_latlng=start_point(*points[0]) if points else None,
    )


def find_new_activities(data_dir=FIT_FOLDER, json_file=JSON_FILE):
    history = load_json_activities(json_file)
    known_ids = {item["run_id"] for item in history}
    intervals = existing_intervals(history)

    new, skipped = [], 0
    for track in track_loader.TrackLoader(keep_short=True).load_tracks(
        data_dir, file_suffix="fit"
    ):
        end = track.start_time + track.moving_dict["elapsed_time"]
        if track.run_id in known_ids or is_duplicate(track.start_time, end, intervals):
            skipped += 1
        else:
            new.append(to_activity(track))
    return sorted(new, key=lambda a: a.start_date), skipped


def import_coros(dry_run=False, sql_file=SQL_FILE, json_file=JSON_FILE, titles=()):
    new, skipped = find_new_activities(json_file=json_file)
    print(f"{len(new)} new activities, {skipped} already in the history")
    for a in new:
        print(f"  + {a.start_date_local}  {a.type:<8} {a.distance / 1000:.2f} km")
    if dry_run:
        print("Dry run: nothing was written")
        return

    restore_db(sql_file, json_file)
    generator = Generator(sql_file)
    # Stored routes are already trimmed
    generator.filter_on_export = False
    generator.keep_short = True
    for activity in new:
        if not update_or_create_activity(generator.session, activity):
            raise RuntimeError(f"Could not add activity {activity.id}")
    # A JSON list of [timestamp, title], kept in a secret rather than in the repo
    strava_titles = json.loads(os.getenv("STRAVA_TITLES") or "[]")
    filled = fill_titles(generator.session.query(Activity), titles, strava_titles)
    print(f"Filled in {filled} titles")
    generator.session.commit()

    # Lookups can fail during the sync, so retry any activity still without one
    fixed, checked = fix_locations(generator.session)
    print(f"Filled in {fixed} of {checked} missing locations")

    activities = generator.load()
    with open(json_file, "w") as f:
        json.dump(activities, f)
