"""Create a review-only page. Audio streams from the credited source; nothing is bundled."""

import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
data = json.loads((ROOT / "candidates.json").read_text(encoding="utf-8"))
picked = {
    "sleep": [561004, 196255, 844716],
    "lie": [485373, 213347, 130968],
    "meow": [362953, 256452, 110010, 451250],
    "laser": [658429, 386908, 859799],
    "ball": [460174, 861361, 655837],
    "wand": [30158, 877976, 837145],
    "box": [562393, 562394, 562395],
    "eat": [423479, 157571, 162822, 744580],
    "room": [73263, 810328, 125958],
    "pour": [721760, 823855, 721387],
    "chest": [806793, 445149, 445150],
    "brush": [791893, 754324, 542207],
}
notes = {
    "sleep": "睡着时的轻鼾与呼噜。较长录音只需听前几秒，最终会裁成轻短片段。",
    "lie": "趴着休息时的低声呼噜；应比睡觉更轻。",
    "meow": "猫叫备选：短叫、普通叫、带一点鸟鸣似的咕噜叫。",
    "laser": "追光点时可用轻脚步和落地声，猫叫只是可选点缀。",
    "ball": "毛球滚动、轻弹与软碰撞；最终可按动作分段组合。",
    "wand": "逗猫棒摆动或铃铛声，不使用猫叫也能表现玩耍。",
    "box": "纸箱摩擦、钻入时的窸窣声；三段是不同力度。",
    "eat": "真实猫进食与短促卡通咀嚼都有。卡通方向参考星露谷的节奏，不复制游戏原声。",
    "room": "房间切换可选轻滑动，也可选轻木门声。",
    "pour": "颗粒倒入碗的声音。试听是完整录音，最终只截取落入的短段。",
    "chest": "储物柜打开与关上的木质声。较长录音会截取开合瞬间。",
    "brush": "梳毛时的轻刷动，避免用尖锐的刷牙声。",
}

cards = []
for key, ids in picked.items():
    group = data[key]
    by_id = {int(re.search(r"/sounds/(\d+)/", x["source"]).group(1)): x for x in group["items"]}
    rows = []
    for index, sound_id in enumerate(ids, 1):
        item = by_id[sound_id]
        title = html.escape(item["title"].split(" — ")[0])
        source = html.escape(item["source"], quote=True)
        preview = html.escape(item["preview"], quote=True)
        license_url = html.escape(item["license_url"], quote=True)
        license_name = html.escape(item["license"])
        duration = f'{item["duration"]:g} 秒' if item["duration"] is not None else "时长未标注"
        rows.append(f'''<article class="candidate">
          <label class="choice"><input type="radio" name="{key}" value="{sound_id}" data-title="{title}"><span>选这个</span></label>
          <div class="body"><div class="line"><strong>{index}. {title}</strong><span class="pill">{duration}</span><span class="pill">{license_name}</span></div>
          <audio controls preload="none" src="{preview}">浏览器不支持音频播放</audio>
          <div class="links"><a href="{source}" target="_blank" rel="noreferrer">来源与原始描述</a><a href="{license_url}" target="_blank" rel="noreferrer">许可说明</a></div></div>
        </article>''')
    cards.append(f'''<section id="{key}"><div class="section-head"><h2>{html.escape(group["label"])}</h2><span>{len(rows)} 段</span></div>
      <p class="note">{html.escape(notes[key])}</p>{''.join(rows)}</section>''')

nav = "".join(f'<a href="#{key}">{html.escape(data[key]["label"].split("：")[0].split(" / ")[0])}</a>' for key in picked)
page = f'''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Lens Go · 小咪音效试听</title><style>
:root{{font-family:system-ui,-apple-system,"Microsoft YaHei",sans-serif;color:#382c35;background:#fff8ee}}
*{{box-sizing:border-box}}body{{margin:0}}header{{background:#f6dfb8;border-bottom:3px solid #9b6841;padding:22px 20px}}.wrap{{max-width:900px;margin:auto}}
h1{{margin:0 0 8px;font-size:27px}}h2{{font-size:21px;margin:0}}p{{line-height:1.65}}.muted{{color:#695b61}}nav{{display:flex;flex-wrap:wrap;gap:8px;padding:16px 0 8px}}
nav a{{color:#603b41;background:#fff;border:1px solid #dcb58c;padding:7px 10px;border-radius:10px;text-decoration:none;font-size:13px}}
main{{padding:0 18px 100px}}section{{margin:18px auto 26px;background:#fff;border:2px solid #dcb58c;border-radius:18px;padding:16px;box-shadow:0 4px 0 #ead3b6}}
.section-head{{display:flex;align-items:center;justify-content:space-between}}.section-head span,.pill{{font-size:12px;color:#76545c;background:#fff1dc;padding:4px 8px;border-radius:30px;white-space:nowrap}}
.note{{margin:6px 0 14px;color:#6f5a5d;font-size:14px}}.candidate{{display:flex;gap:12px;padding:12px 0;border-top:1px dashed #e2cbb0}}.choice{{display:flex;align-items:center;gap:5px;min-width:72px;font-size:13px;cursor:pointer}}
.choice input{{accent-color:#ad705d}}.body{{min-width:0;flex:1}}.line{{display:flex;flex-wrap:wrap;align-items:center;gap:7px}}.line strong{{font-size:15px}}audio{{width:100%;height:34px;margin:8px 0 3px}}
.links{{display:flex;gap:16px;flex-wrap:wrap;font-size:12px}}a{{color:#8d4f46}}footer{{position:sticky;bottom:0;background:#fff5e7;border-top:2px solid #dcb58c;padding:10px 18px;text-align:center}}
button{{background:#9c6055;color:white;border:0;border-radius:10px;padding:10px 18px;font-size:15px;cursor:pointer}}#status{{font-size:13px;margin-left:8px}}
</style></head><body><header><div class="wrap"><h1>小咪音效试听</h1><p class="muted">每个动作先听几段，再勾选你喜欢的版本。所有音频只供比较，尚未加入 App；声音由 Freesound 原站提供。</p><nav>{nav}</nav></div></header>
<main class="wrap">{''.join(cards)}</main><footer><button onclick="copyPicks()">复制我的选择</button><span id="status">选好后点这里，把结果发给我</span></footer>
<script>
document.querySelectorAll('audio').forEach(audio=>audio.addEventListener('play',()=>{{document.querySelectorAll('audio').forEach(other=>{{if(other!==audio)other.pause()}})}}));
function copyPicks(){{const rows=[...document.querySelectorAll('section')].map(s=>{{const input=s.querySelector('input:checked');return input?`${{s.querySelector('h2').textContent}}：${{input.value}} ${{input.dataset.title}}`:null}}).filter(Boolean);
 const text=rows.join('\\n');if(!text){{document.querySelector('#status').textContent='请先勾选音效';return}}navigator.clipboard.writeText(text).then(()=>document.querySelector('#status').textContent='已复制，直接粘贴发给我').catch(()=>{{prompt('复制以下选择',text)}})}}
</script></body></html>'''
(ROOT / "index.html").write_text(page, encoding="utf-8")
print(ROOT / "index.html", "groups", len(picked), "sounds", sum(len(x) for x in picked.values()))
