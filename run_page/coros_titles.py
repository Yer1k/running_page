"""
Rename Coros activities to their Strava titles.

Takes activities.csv from a Strava data export. Without --apply it only lists
what would change.

    python run_page/coros_titles.py <coros account> path/to/activities.csv
"""

import argparse
import asyncio
import datetime
import getpass
import hashlib
import json
import os

from coros_sync import Coros
from strava_titles import read_export, title_for

LIST_URL = "https://teamapi.coros.com/activity/query"
UPDATE_URL = "https://teamapi.coros.com/activity/update"
BACKUP_FILE = "coros_old_titles.json"


async def list_activities(coros):
    activities, page = [], 1
    while True:
        response = await coros.req.get(f"{LIST_URL}?pageNumber={page}&size=100")
        data = response.json()
        if data.get("result") != "0000":
            raise RuntimeError(f"Coros activity list failed: {data.get('message')}")
        batch = data["data"].get("dataList")
        if not batch:
            return activities
        activities += batch
        page += 1


def plan_renames(activities, titles):
    """Return (activity, new title) for each activity whose title differs."""
    renames = []
    for activity in activities:
        start = datetime.datetime.fromtimestamp(activity["startTime"], datetime.UTC)
        title = title_for(start, titles)
        if title and title != activity.get("name"):
            renames.append((activity, title))
    return renames


async def rename(coros, label_id, name):
    body = {"type": 1, "labelId": label_id, "name": name}
    response = await coros.req.post(UPDATE_URL, json=body)
    return response.json().get("result") == "0000"


def save_old_titles(renames, backup_file=BACKUP_FILE):
    """Keep the old titles, in case they are wanted back."""
    old = {}
    if os.path.exists(backup_file):
        with open(backup_file, encoding="utf-8") as f:
            old = json.load(f)
    for activity, _ in renames:
        old.setdefault(activity["labelId"], activity.get("name"))
    with open(backup_file, "w", encoding="utf-8") as f:
        json.dump(old, f, ensure_ascii=False, indent=2)


async def main(account, password, csv_file, apply, limit):
    titles = read_export(csv_file)
    coros = Coros(account, password)
    await coros.init()
    try:
        activities = await list_activities(coros)
        renames = plan_renames(activities, titles)[:limit]
        for activity, title in renames:
            print(f"  {activity.get('name')!r} -> {title!r}")
        print(f"{len(renames)} of {len(activities)} Coros activities to rename")
        if not apply:
            print("Preview only: add --apply to rename them")
            return

        save_old_titles(renames)
        for activity, title in renames:
            # Stop at the first failure rather than repeat it for every activity
            if not await rename(coros, activity["labelId"], title):
                raise RuntimeError(f"Could not rename {activity['labelId']}")
        print(f"Renamed. Old titles are in {BACKUP_FILE}")
    finally:
        await coros.req.aclose()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("account", help="coros account")
    parser.add_argument("csv_file", help="activities.csv from a Strava export")
    parser.add_argument("--apply", action="store_true", help="rename on Coros")
    parser.add_argument("--limit", type=int, help="rename at most this many")
    options = parser.parse_args()
    password = hashlib.md5(getpass.getpass("Coros password: ").encode()).hexdigest()
    asyncio.run(
        main(
            options.account,
            password,
            options.csv_file,
            options.apply,
            options.limit,
        )
    )
