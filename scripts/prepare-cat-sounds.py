"""Trim the user-selected previews into bundled cat SFX.

Run after design/cat-audio-candidates/originals/*.mp3 have been downloaded.
The source IDs and license details remain in assets/sounds/cat/CREDITS.md.
"""

import json
import re
import subprocess
from pathlib import Path
from urllib.request import urlretrieve

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "design/cat-audio-candidates"
TARGET = ROOT / "assets/sounds/cat"
TARGET.mkdir(parents=True, exist_ok=True)

# Start and duration in seconds; short clips retain their complete sound.
SELECTED = {
    "sleep-purr": (561004, 0, 4.4),
    "lie-purr": (485373, 0, 6.0),
    "meow": (362953, 0, 0.7),
    "laser-steps": (658429, 20.0, 3.2),
    "fur-ball": (861361, 0, 1.1),
    "teaser-wand": (837145, 0, 2.0),
    "cardboard-box": (562394, 0, 2.1),
    "eat": (162822, 0.6, 2.0),
    "food-pour": (721760, 1.0, 2.5),
    "brush": (791893, 0, 3.2),
}

# The room and chest sounds selected from the second listening round.
# Keep the source previews locally so this build step is reproducible.
MIXKIT_SELECTED = {
    "room-turn": (1106, 0, 0.85, "Page turn chime"),
    "storage-chest": (195, 0.08, 1.45, "Creaky door open"),
}

catalog = json.loads((SOURCE / "candidates.json").read_text(encoding="utf-8"))
by_id = {int(re.search(r"/sounds/(\d+)/", item["source"]).group(1)): item
         for group in catalog.values() for item in group["items"]}
credits = ["# 小咪音效来源", "", "以下音效已按动作裁剪并转换格式。CC BY 和 Mixkit 音效在 App 的‘音效来源’页面列出。", ""]
for name, (sound_id, start, duration) in SELECTED.items():
    item = by_id[sound_id]
    original = SOURCE / "originals" / f"{sound_id}.mp3"
    target = TARGET / f"{name}.mp3"
    if not original.exists():
        raise FileNotFoundError(original)
    fade_out = max(0, duration - min(0.1, duration / 3))
    fade_in_duration = min(0.035, duration / 6)
    filter_chain = (
        "highpass=f=70,"
        "loudnorm=I=-21:TP=-3:LRA=10,"
        f"afade=t=in:st=0:d={fade_in_duration:.3f},"
        f"afade=t=out:st={fade_out:.3f}:d={duration-fade_out:.3f}"
    )
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                    "-ss", str(start), "-i", str(original), "-t", str(duration),
                    "-af", filter_chain, "-ac", "1", "-ar", "22050", "-b:a", "96k",
                    str(target)], check=True)
    credits.append(f"- **{name}.mp3** — {item['title']} ([原始页面]({item['source']}), "
                   f"[{item['license']}]({item['license_url']}), ID {sound_id})")
    print(name, target.stat().st_size)

for name, (sound_id, start, duration, title) in MIXKIT_SELECTED.items():
    original = SOURCE / "originals" / f"mixkit-{sound_id}.mp3"
    target = TARGET / f"{name}.mp3"
    if not original.exists():
        original.parent.mkdir(parents=True, exist_ok=True)
        urlretrieve(f"https://assets.mixkit.co/active_storage/sfx/{sound_id}/{sound_id}-preview.mp3", original)
    filter_chain = (
        "highpass=f=70,loudnorm=I=-21:TP=-3:LRA=10,"
        "afade=t=in:st=0:d=0.015,"
        f"afade=t=out:st={duration - 0.09:.3f}:d=0.09"
    )
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                    "-ss", str(start), "-i", str(original), "-t", str(duration),
                    "-af", filter_chain, "-ac", "1", "-ar", "22050", "-b:a", "96k",
                    str(target)], check=True)
    credits.append(f"- **{name}.mp3** — {title} ([Mixkit 原始音效]"
                   f"(https://assets.mixkit.co/active_storage/sfx/{sound_id}/{sound_id}-preview.mp3), "
                   f"[Mixkit 音效许可](https://mixkit.co/license/), ID {sound_id})")
    print(name, target.stat().st_size)

(TARGET / "CREDITS.md").write_text("\n".join(credits) + "\n", encoding="utf-8")
