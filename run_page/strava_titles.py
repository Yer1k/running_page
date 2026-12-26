"""
Use Strava titles for activities that have none, such as those from Coros.

Run this with activities.csv from a Strava data export (in English) to add its
titles to strava_titles.json, then commit that file:

    python run_page/strava_titles.py path/to/activities.csv

coros_import.py applies the file on every sync.
"""

import argparse
import csv
import datetime
import json
import os

from config import JSON_FILE
from db_from_json import load_json_activities
from generator.db import Activity

TITLES_FILE = os.path.join(os.path.dirname(__file__), "strava_titles.json")

# Strava and Coros record start times a little apart
SAME_START = datetime.timedelta(minutes=2)


def parse_start(value):
    """Parse a stored start_date, which is UTC."""
    return datetime.datetime.fromisoformat(value).replace(tzinfo=datetime.UTC)


def load_titles(titles_file=TITLES_FILE):
    if not os.path.exists(titles_file):
        return {}
    with open(titles_file, encoding="utf-8") as f:
        return json.load(f)


def read_export(csv_file):
    """Return {start time in UTC: title} from a Strava export."""
    titles = {}
    with open(csv_file, newline="", encoding="utf-8-sig") as f:
        for row in csv.DictReader(f):
            name = row["Activity Name"].strip()
            if not name:
                continue
            start = datetime.datetime.strptime(
                row["Activity Date"], "%b %d, %Y, %I:%M:%S %p"
            )
            titles[str(start)] = name
    return titles


def title_for(start, titles):
    """Return the title of the activity that started closest to start."""
    matches = [
        (abs(start - parse_start(other)), name) for other, name in titles.items()
    ]
    close = [match for match in matches if match[0] <= SAME_START]
    return min(close)[1] if close else None


def fill_titles(session, titles):
    """Fill empty titles only. Return how many were filled."""
    filled = 0
    for activity in session.query(Activity):
        if activity.name:
            continue
        name = title_for(parse_start(activity.start_date), titles)
        if name:
            activity.name = name
            filled += 1
    session.commit()
    return filled


def update_titles_file(csv_file, titles_file=TITLES_FILE, json_file=JSON_FILE):
    # The titles file is public, so leave out activities that already have one
    named = {
        item["start_date"]: item["name"]
        for item in load_json_activities(json_file)
        if item["name"]
    }
    new = {
        start: name
        for start, name in read_export(csv_file).items()
        if not title_for(parse_start(start), named)
    }
    titles = {**load_titles(titles_file), **new}
    with open(titles_file, "w", encoding="utf-8") as f:
        json.dump(dict(sorted(titles.items())), f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"{len(titles)} titles in {os.path.basename(titles_file)}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("csv_file", help="activities.csv from a Strava export")
    update_titles_file(parser.parse_args().csv_file)
