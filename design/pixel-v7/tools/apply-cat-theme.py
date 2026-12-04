"""Idempotent scoped migration of pixel presentation literals; no business edits."""
from pathlib import Path
changes={'#F4F2E7':'#F8F2E8','#FFFCF3':'#FFF9EF','#49372D':'#493A35','#6D604F':'#695C52','#526C46':'#40634F','#405736':'#2D4B3A','#E5EACF':'#DDE7D6','#C6C6B2':'#CBC9B7','#704B36':'#7A4B36','#ADC5AD':'#B2C9BF','#C6D3B7':'#CCDCC7','#B77A4D':'#D79A5F','#93B9BF':'#B7D6CB','#C5D2A0':'#DDE7D6','#F5E8C9':'#F8F2E8','#FFF9EB':'#FFF9EF','#74614E':'#695C52'}
for f in ['components/pixel/PixelPrimitives.tsx','components/pixel/PixelArtwork.tsx','scripts/pixel-baseline.cjs','design/pixel-v7/style.css','design/pixel-v7/refinements.css']:
    p=Path(f); s=p.read_text(encoding='utf8')
    for a,b in changes.items(): s=s.replace(a,b)
    if f.endswith('PixelPrimitives.tsx'):
        s=s.replace("flexWrap: 'wrap', alignItems: 'center'", "flexWrap: 'nowrap', alignItems: 'center'")
        if "name === 'userBio'" not in s: s=s.replace("    if (name === 'userName')", "    if (name === 'userBio') Object.assign(s, { marginTop: 0, marginBottom: 8, marginHorizontal: 16, fontSize: 14, color: M.muted });\n    if (name === 'userName')")
    if f.endswith('pixel-baseline.cjs') and "text.replace('          <Text style={s.userBio}" not in s:
        s=s.replace("    text = text.replace('size={88}'", "    text = text.replace('          <Text style={s.userBio}>每天坚持学习 5 分钟</Text>\\n        </View>', '        </View>\\n        <Text style={s.userBio}>每天坚持学习 5 分钟</Text>');\n    text = text.replace('size={88}'")
    p.write_text(s,encoding='utf8')
p=Path('scripts/generate-pixel-art.cjs'); s=p.read_text(encoding='utf8')
if 'execFileSync' not in s: s=s.replace("const fs = require('node:fs');", "const fs = require('node:fs');\nrequire('node:child_process').execFileSync('python', ['-X', 'utf8', 'design/pixel-v7/tools/refine-art.py'], { stdio: 'inherit' });")
p.write_text(s,encoding='utf8')
for f in ['design/pixel-v7/app.js','design/pixel-v7/tools/refine-prototype.cjs']:
    p=Path(f); s=p.read_text(encoding='utf8').replace('电台与卷触角双足吉祥物','晴日窗边的橘白猫与学习书桌').replace('电台与粉色双触角吉祥物','晴日窗边的橘白猫与学习书桌'); p.write_text(s,encoding='utf8')
