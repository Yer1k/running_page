"""
Add downloaded Coros FIT files to the existing activity history.

A Coros activity is skipped when it is already there, matched by ID or by time
(Strava and Coros use different IDs). The only change made to existing activities
is filling an empty title with the one typed in Coros.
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
    r"(^|\s)(Run|Hike|Walk|Bike|Ride|Swim|Climb|Bouldering|Flatwater|Wakesurfing)$"
)


def parse_start(value):
    start = datetime.datetime.fromisoformat(value)
    return start if start.tzinfo else start.replace(tzinfo=datetime.UTC)


def fill_titles(activities, titles):
    """Fill empty titles from Coros (start time, title) pairs. Return the count."""
    typed = []
    for timestamp, title in titles:
        title = (title or "").strip()
        if timestamp and title and not DEFAULT_TITLE.search(title):
            start = datetime.datetime.fromtimestamp(timestamp, datetime.UTC)
            typed.append((start, title))

    filled = 0
    for activity in activities:
        if activity.name or not typed:
            continue
        start = parse_start(activity.start_date)
        nearest, title = min(typed, key=lambda item: abs(item[0] - start))
        if abs(nearest - start) <= SAME_START:
            activity.name = title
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
    for track in track_loader.TrackLoader().load_tracks(data_dir, file_suffix="fit"):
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
    for activity in new:
        if not update_or_create_activity(generator.session, activity):
            raise RuntimeError(f"Could not add activity {activity.id}")
    filled = fill_titles(generator.session.query(Activity), titles)
    print(f"Filled in {filled} titles from Coros")
    generator.session.commit()

    # Lookups can fail during the sync, so retry any activity still without one
    fixed, checked = fix_locations(generator.session)
    print(f"Filled in {fixed} of {checked} missing locations")

    activities = generator.load()
    with open(json_file, "w") as f:
        json.dump(activities, f)
