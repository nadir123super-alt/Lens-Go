"""Collect licensed Freesound previews for a local cat sound audition board."""

import html
import json
import re
import time
from pathlib import Path
from urllib.parse import urljoin

import requests


ROOT = Path(__file__).resolve().parent
OUT = ROOT / "candidates.json"
SEARCHES = [
    ("sleep", "睡觉呼噜 / 轻鼾", "sleeping cat snoring"),
    ("lie", "趴卧轻呼噜", "cat purr soft"),
    ("meow", "各种猫叫", "short cat meow"),
    ("laser", "激光笔：轻脚步 / 扑跃", "small footsteps"),
    ("ball", "毛球：滚动 / 拍打", "ball rolling"),
    ("wand", "逗猫棒：摆动 / 小铃铛", "small bell jingle"),
    ("box", "纸箱：摩擦 / 钻入", "cardboard box rustle"),
    ("eat", "进食：咀嚼 / 游戏短音", "cartoon munch eating"),
    ("room", "房间切换：轻滑动 / 木门", "soft whoosh"),
    ("pour", "倒猫粮：颗粒落碗", "pouring dry food"),
    ("chest", "储物柜：木箱开合", "wooden chest"),
    ("brush", "梳毛：柔和刷动", "brushing"),
]
SESSION = requests.Session()
SESSION.headers.update({"User-Agent": "Mozilla/5.0 (compatible; LensGoSoundResearch/1.0)"})


def get(url, params=None):
    for attempt in range(4):
        try:
            response = SESSION.get(url, params=params, timeout=12)
            response.raise_for_status()
            response.encoding = "utf-8"
            return response.text
        except requests.RequestException:
            if attempt == 3:
                return None
            time.sleep(1.5 + attempt)
    return None


def match(pattern, text):
    found = re.search(pattern, text, re.IGNORECASE)
    return html.unescape(found.group(1)) if found else None


def details(url):
    page = get(url)
    if not page:
        return None
    license_url = match(r'href="(https?://creativecommons\.org/[^\"]+)"', page)
    if not license_url:
        return None
    if "/publicdomain/zero/" in license_url:
        license_name = "CC0"
    elif "/licenses/by/" in license_url and "/by-nc/" not in license_url and "/by-sa/" not in license_url:
        license_name = "CC BY"
    else:
        return None
    preview = match(r'data-static-file-url="([^\"]+\.mp3)"', page) or match(r'data-mp3="([^\"]+\.mp3)"', page)
    title = match(r'<meta property="og:title" content="([^"]+)"', page)
    duration = match(r'data-duration="([0-9.]+)"', page)
    if not preview or not title:
        return None
    return {"title": title.replace(" by ", " — "), "source": url, "preview": preview,
            "license": license_name, "license_url": license_url,
            "duration": round(float(duration), 1) if duration else None}


if __name__ == "__main__":
    data = json.loads(OUT.read_text(encoding="utf-8")) if OUT.exists() else {}
    for key, label, query in SEARCHES:
        if len(data.get(key, {}).get("items", [])) >= 3:
            print(f"cached {key}", flush=True)
            continue
        page = get("https://freesound.org/search/", {"q": query})
        if not page:
            print(f"search failed {key}", flush=True)
            continue
        links = list(dict.fromkeys(re.findall(r'/people/[^"\s<>]+/sounds/\d+/', page)))
        selected = data.get(key, {}).get("items", [])
        seen = {item["source"] for item in selected}
        for link in links[:30]:
            if len(selected) >= 3:
                break
            url = urljoin("https://freesound.org", link)
            if url in seen:
                continue
            item = details(url)
            if item:
                selected.append(item)
                seen.add(url)
                print(f"  {key}: {item['license']} {item['title'][:70]}", flush=True)
        data[key] = {"label": label, "query": query, "items": selected}
        OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"done {key}: {len(selected)}", flush=True)
