"""Write the channel's latest videos to videos.json, from YouTube's public feed.

The feed needs the channel ID, not the @handle. An earlier version looked the ID up by reading the
channel page, and failed on every run once YouTube renamed the field it searched for. The ID never
changes, so it is written down here.

If the feed cannot be reached the script leaves videos.json as it is and exits normally with a warning,
so a bad day at YouTube does not send a failure email.
"""
import json
import time
import urllib.request
import xml.etree.ElementTree as ET

CHANNEL_ID = "UCWRTqq6-EvvaPQrSLl8cbZQ"  # youtube.com/@GeoeconomicStrategyUnit
VIDEO_COUNT = 3
CLIPS = {"RyjxXA02vO4"}  # cut from a longer video and not tagged with a hashtag; also listed in assets/site.js
FEED = f"https://www.youtube.com/feeds/videos.xml?channel_id={CHANNEL_ID}"
NS = {"atom": "http://www.w3.org/2005/Atom", "yt": "http://www.youtube.com/xml/schemas/2015"}


def fetch(url, attempts=3):
    for n in range(attempts):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            return urllib.request.urlopen(request, timeout=20).read()
        except OSError as error:
            last = error
            time.sleep(5 * (n + 1))
    raise last


def latest_videos():
    videos = []
    for entry in ET.fromstring(fetch(FEED)).findall("atom:entry", NS):
        title = entry.find("atom:title", NS).text
        if "#" in title or entry.find("yt:videoId", NS).text in CLIPS:  # short clips are tagged with hashtags
            continue
        videos.append({
            "id": entry.find("yt:videoId", NS).text,
            "title": title,
            "published": entry.find("atom:published", NS).text,
        })
    return sorted(videos, key=lambda v: v["published"], reverse=True)[:VIDEO_COUNT]


if __name__ == "__main__":
    try:
        videos = latest_videos()
    except (OSError, ET.ParseError) as error:
        print(f"::warning::YouTube feed not available, videos.json left unchanged ({error})")
        raise SystemExit(0)
    if not videos:
        print("::warning::The YouTube feed was empty, videos.json left unchanged")
        raise SystemExit(0)
    with open("videos.json", "w", encoding="utf-8") as f:
        json.dump(videos, f, indent=2, ensure_ascii=False)
        f.write("\n")
    for v in videos:
        print(v["published"][:10], v["id"], v["title"])
