"""Verify the actual emitted five-room artwork and this request's scope."""
from pathlib import Path
from PIL import Image, ImageDraw
import xml.etree.ElementTree as ET
import json
import hashlib
import statistics

project = Path.cwd()
design = project / 'design/pixel-v7'
evidence = design / 'five-rooms-verification'
pointer = json.loads((evidence/'material-backup.json').read_text(encoding='utf-8'))
backup = project/pointer['backup']
manifest = json.loads((backup/'manifest.json').read_text(encoding='utf-8'))
digest = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
for item in manifest['files']:
    assert digest(backup/'tree'/item['path']) == item['sha256'], 'Backup: '+item['path']
for item in manifest['protected']:
    assert digest(project/item['path']) == item['sha256'], 'Protected file: '+item['path']
# The later user reference explicitly authorizes recoloring the study and all UI.
# Keep the earlier snapshot; only generated palette literals may change in screens.
initial_pointer=json.loads((evidence/'backup.json').read_text(encoding='utf-8'))
initial_backup=project/initial_pointer['backup']
initial=json.loads((initial_backup/'manifest.json').read_text(encoding='utf-8'))
palette_outputs={'design/pixel-v7/theme-sunlit.json','components/pixel/screens/tabs-_layout.tsx','components/pixel/screens/camera.tsx'}
for item in initial['files']:
    assert digest(initial_backup/'tree'/item['path'])==item['sha256']
for item in initial['protected']:
    if item['path'] not in palette_outputs:
        assert digest(project/item['path'])==item['sha256'],item['path']
frozen = [item for item in manifest['files'] if item['path'] in ['design/pixel-v7/assets/mascot.png','design/pixel-v7/assets/mascot.svg']]
for item in frozen:
    assert digest(project/item['path']) == item['sha256'], 'Pre-existing asset: '+item['path']

cat = Image.open(design/'references/user-quality-target/cat-2.png').convert('RGBA')
assert cat.size == (34,28)
native = (project/'components/pixel/PixelAssets.tsx').read_text(encoding='utf-8')
page = json.loads((design/'theme-sunlit.json').read_text(encoding='utf-8'))['room']['page']
reports=[]
generated={entry['name']:entry for entry in json.loads((evidence/'generated-scenes.json').read_text(encoding='utf-8'))}

def lightness(pixel):
    linear = [v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in [n/255 for n in pixel[:3]]]
    y=sum(v*w for v,w in zip(linear,[.2126,.7152,.0722]))
    return 116*y**(1/3)-16 if y>.008856 else 903.3*y

for name in ['cottage','room-bedroom','room-kitchen','room-bathroom','room-living']:
    if name in ['room-bedroom','room-kitchen']:
        room_key=name.removeprefix('room-')
        imported=json.loads((evidence/f'{room_key}-reference-import.json').read_text(encoding='utf-8'))
        source=Image.open(design/imported['source'].replace('\\','/')).convert('RGB')
        png=Image.open(design/imported['asset'].replace('\\','/')).convert('RGBA')
        assert list(png.size)==imported['assetSize']
        final_png=png
        if 'geometryAlignment' in imported:
            geometry=imported['geometryAlignment']
            assert geometry['targetCanvas']==[660,589]
            assert geometry['targetPerimeter'][0]==[330,0]
            assert geometry['targetPerimeter'][1]==[0,165]
            assert geometry['targetPerimeter'][5]==[660,165]
            assert geometry['targetPerimeter'][2]==[0,424] and geometry['targetPerimeter'][4]==[660,424]
            png=Image.open(design/imported['verificationAsset']).convert('RGBA')
            assert list(png.size)==imported['beforeAlignmentSize']
            # Nearest sampling changes geometry while preserving the source palette.
            original_colors=set(png.getdata())|{(0,0,0,0),(8,1,3,255)}
            assert set(final_png.getdata()).issubset(original_colors)
        else:
            assert imported['resampled'] is False
        assert imported.get('sourceRGBPreserved',False) or imported.get('sourceRGBPreservedExceptPedestalRepair',False)
        repair=Image.open(design/imported['repairMask']).convert('L') if 'repairMask' in imported else None
        x0,y0,x1,y1=imported['crop']
        count=0
        for y in range(png.height):
            for x in range(png.width):
                pixel=png.getpixel((x,y))
                if pixel[3]:
                    if repair is None or repair.getpixel((x+x0,y+y0))==0:
                        assert pixel[:3]==source.getpixel((x+x0,y+y0))
                        count+=1
        control_points=[(35,50),(620,550),(625,620)] if room_key=='bedroom' else [(465,417),(465,480)]
        for x,y in control_points:
            if x0<=x<x1 and y0<=y<y1:assert png.getpixel((x-x0,y-y0))[3]==0,'Screenshot control must be removed'
        assert f'room-{room_key}-reference.png' in native and 'pixel-${room}-reference-image' in native
        assert f'"room-{room_key}":' not in native,'Retired procedural room must not be embedded'
        reports.append({'room':name,'assetSize':list(final_png.size),'meanLightness':None,'referenceOpaquePixelsCompared':count,'referenceRGBExactOutsideRepair':True,'symmetricalWalls':bool(imported.get('geometryAlignment')),'originalArtwork':False})
        continue
    png=Image.open(design/f'assets/{name}.png').convert('RGBA')
    assert png.size == (144,160)
    xml=(design/f'assets/{name}.svg').read_text(encoding='utf-8')
    assert 'gradient' not in xml and 'filter' not in xml and '<image' not in xml
    assert json.dumps(xml) in native, 'Native source must embed exact SVG: '+name
    tree=ET.fromstring(xml)
    assert tree.attrib['viewBox']=='0 0 144 160'
    raster=Image.new('RGBA',png.size)
    draw=ImageDraw.Draw(raster)
    for node in tree.iter():
        if node.tag.endswith('rect'):
            x,y,w,h=[int(node.attrib[k]) for k in ['x','y','width','height']]
            assert x>=0 and y>=0 and x+w<=144 and y+h<=160
            draw.rectangle((x,y,x+w-1,y+h-1),fill=node.attrib['fill'])
    assert raster.tobytes()==png.tobytes(),name+' SVG must rasterize to identical pixels'
    opaque=0
    cat_position=(55,106) if name=='cottage' else generated[name]['catPosition']
    if cat_position is not None:
        for y in range(cat.height):
            for x in range(cat.width):
                pixel=cat.getpixel((x,y))
                if pixel[3]:
                    assert png.getpixel((cat_position[0]+x,cat_position[1]+y))==pixel,(name,x,y)
                    opaque+=1
    rgb=png.convert('RGB')
    assert '#%02X%02X%02X'%rgb.getpixel((0,0))==page
    background=rgb.getpixel((0,0))
    values=[lightness(rgb.getpixel((x,y))) for y in range(rgb.height) for x in range(rgb.width) if rgb.getpixel((x,y))!=background]
    reports.append({'room':name,'meanLightness':statistics.mean(values),'catPosition':cat_position,'opaqueCatPixelsCompared':opaque,'svgExact':True})
study_lightness=reports[0]['meanLightness']
for item in reports[1:]:
    if item['room'] in ['room-bedroom','room-kitchen']:continue
    item['lightnessDeltaFromStudy']=item['meanLightness']-study_lightness
    assert abs(item['lightnessDeltaFromStudy'])<=6, item
assert len({digest(design/f'assets/{item["room"]}.png') for item in reports})==5
result={'scenes':reports,'protectedFilesVerified':len(manifest['protected']),'initialProtectedFilesUnchanged':len(initial['protected'])-len(palette_outputs),'backupFilesVerified':len(manifest['files']),'selectedCatAssetsUnchanged':len(frozen),'note':'User authorized vivid scene/UI palettes after the original snapshot. Perceptual lightness is a guard; visual review is still required.'}
(evidence/'art-checks.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(result,ensure_ascii=False))
