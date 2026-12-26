"""
Restore data.db from activities.json.

Only activities missing from the database are added, so this is safe to run
before every sync, including when data.db does not exist yet.
"""

import datetime
import json
import os

from config import JSON_FILE, SQL_FILE
from generator.db import ACTIVITY_KEYS, Activity, init_db


def parse_duration(value):
    """Parse str(timedelta), e.g. "0:30:02" or "1 day, 2:03:04"."""
    days = 0
    if "day" in value:
        day_part, value = value.split(", ")
        days = int(day_part.split()[0])
    hours, minutes, seconds = value.split(":")
    return datetime.timedelta(
        days=days, hours=int(hours), minutes=int(minutes), seconds=float(seconds)
    )


def load_json_activities(json_file=JSON_FILE):
    if not os.path.exists(json_file):
        return []
    with open(json_file) as f:
        return json.load(f)


def restore_db(sql_file=SQL_FILE, json_file=JSON_FILE):
    session = init_db(sql_file)
    known_ids = {run_id for (run_id,) in session.query(Activity.run_id)}
    added = 0
    for item in load_json_activities(json_file):
        if item["run_id"] in known_ids:
            continue
        values = {key: item.get(key) for key in ACTIVITY_KEYS}
        values["moving_time"] = parse_duration(item["moving_time"])
        # elapsed_time is not exported to JSON, moving_time is the closest value
        values["elapsed_time"] = values["moving_time"]
        session.add(Activity(**values))
        added += 1
    session.commit()
    session.close()
    print(f"Restored {added} activities from {os.path.basename(json_file)}")


if __name__ == "__main__":
    restore_db()
