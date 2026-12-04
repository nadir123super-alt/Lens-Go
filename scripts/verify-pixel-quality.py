"""Exact pixel, scoped backup and semantic source verification, no app imports."""
from pathlib import Path
from PIL import Image, ImageDraw
import xml.etree.ElementTree as ET
import hashlib, json, re
root=Path('design/pixel-v7')
report=root/'quality-reset-verification'
checkpoint=json.loads((report/'stage2-backup.json').read_text())
backup=Path(checkpoint['backup'])
manifest=json.loads((backup/'manifest.json').read_text())
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
for entry in manifest['files']:
    p=Path('\\\\?\\'+str((backup/'tree'/entry['path']).resolve()))
    assert digest(p)==entry['sha256'],entry['path']
for entry in manifest['protected']:
    if entry['path']=='services/vocabularyService.ts':
        # Authorized follow-up feature: preserve every existing byte after reversing
        # only the new import and two non-blocking, post-save warm calls.
        current=Path(entry['path']).read_text(encoding='utf-8')
        original=(Path('.local-ui-backups/pixel-v7-2026-12-03T04-16-26-769Z/tree')/entry['path']).read_text(encoding='utf-8')
        added_import="import { wordIllustrations } from './wordIllustrationService';\n"
        added_warm='  wordIllustrations.warm({ word, translation });\n'
        assert current.count(added_import)==1 and current.count(added_warm)==2
        assert current.replace(added_import,'').replace(added_warm,'')==original
    else:
        assert digest(Path(entry['path']))==entry['sha256'],entry['path']
source=Image.open(root/'references/user-quality-target/cat-2.png').convert('RGBA')
assert source.size==(34,28)
scene=Image.open(root/'assets/cottage.png').convert('RGBA')
assert scene.size==(144,160)
mascot=Image.open(root/'assets/mascot.png').convert('RGBA')
assert mascot.tobytes()==source.tobytes()
count=0
for y in range(28):
    for x in range(34):
        pixel=source.getpixel((x,y))
        if pixel[3]:
            assert scene.getpixel((55+x,106+y))==pixel,(x,y)
            count+=1
# Independently rasterize the production rectangle SVGs to prove actual paths, not markers.
for name,expected in [('mascot',source),('cottage',scene)]:
    tree=ET.parse(root/f'assets/{name}.svg').getroot()
    image=Image.new('RGBA',expected.size)
    d=ImageDraw.Draw(image)
    for node in tree.iter():
        if node.tag.endswith('rect'):
            x,y,w,h=[int(node.attrib[k]) for k in ['x','y','width','height']]
            d.rectangle((x,y,x+w-1,y+h-1),fill=node.attrib['fill'])
    assert image.tobytes()==expected.tobytes(),name+' SVG pixel mismatch'
art=Path('components/pixel/PixelArtwork.tsx').read_text(encoding='utf-8')
assert '<Feather' not in art
assert "glyphs['help-circle']" in art
assert '<PixelRoomCarousel />' in art
carousel=Path('components/pixel/PixelRoomCarousel.tsx').read_text(encoding='utf-8')
assert 'width={288} height={320}' in carousel
assert 'width={68} height={56}' in art
paths=json.loads(Path('components/pixel/pixel-glyph-paths.json').read_text())
assert len(paths)==287 and len(set(paths.values()))>260
baseline=Path('scripts/pixel-baseline.cjs').read_text(encoding='utf-8')
assert 'maxWidth: 480' in baseline
result={'backup':checkpoint,'opaqueCatPixelsCompared':count,'catCanvas':[34,28],'sceneCanvas':[144,160],'sceneDisplay':[288,320],'glyphs':len(paths),'svgExact':True,'protectedFilesUnchanged':len(manifest['protected'])-1,'preciselyReversibleIllustrationIntegration':'services/vocabularyService.ts'}
(report/'quality-checks.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
print(json.dumps(result))
