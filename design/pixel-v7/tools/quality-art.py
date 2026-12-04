"""Canonical project-relative 144x160 room and unchanged selected 34x28 kitten."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json

ROOT = Path(__file__).resolve().parents[1] / 'quality-reset-verification' / 'refined-study'
ROOT.mkdir(parents=True, exist_ok=True)
CAT_SOURCE = Path(__file__).resolve().parents[1] / 'references/user-quality-target/cat-2.png'
W, H = 144, 160
C = json.loads((Path(__file__).resolve().parents[1]/'theme-sunlit.json').read_text(encoding='utf-8'))['room']
im = Image.new('RGB', (W, H), C['page'])
d = ImageDraw.Draw(im)
def col(c): return C.get(c, c)
def poly(points, c): d.polygon([(round(x), round(y)) for x, y in points], fill=col(c))
def line(points, c, width=1): d.line([(round(x), round(y)) for x, y in points], fill=col(c), width=width)
def rect(x, y, w, h, c): d.rectangle((x,y,x+w-1,y+h-1), fill=col(c))
def P(u, v, z=0): return (72-u+v, 82+(u+v)/2-z)
def floor(u,v,w,h,c,z=0): poly([P(u,v,z), P(u+w,v,z), P(u+w,v+h,z), P(u,v+h,z)],c)
def box(u,v,w,h,z,height,top='wood_light',left='wood_dark',right='wood'):
    poly([P(u,v,z+height),P(u+w,v,z+height),P(u+w,v,z),P(u,v,z)],left)
    poly([P(u+w,v,z+height),P(u+w,v+h,z+height),P(u+w,v+h,z),P(u+w,v,z)],left)
    poly([P(u,v+h,z+height),P(u+w,v+h,z+height),P(u+w,v+h,z),P(u,v+h,z)],right)
    floor(u,v,w,h,top,z+height)
    if height>=2 and w>=3 and h>=3:
        a,b,c,e=[P(*point) for point in [(u,v,z+height),(u+w,v,z+height),(u+w,v+h,z+height),(u,v+h,z+height)]]
        bb,cc,ee=P(u+w,v,z),P(u+w,v+h,z),P(u,v+h,z)
        line([a,b,bb,cc,ee,e,a],'wood_shade')
        line([b,c,e],'wood_shade')
        line([c,cc],'wood_shade')
def wall(right,start,bottom,width,height,c):
    if right: poly([P(0,start,bottom),P(0,start+width,bottom),P(0,start+width,bottom+height),P(0,start,bottom+height)],c)
    else: poly([P(start,0,bottom),P(start+width,0,bottom),P(start+width,0,bottom+height),P(start,0,bottom+height)],c)
def leaf(cx,cy,dx,dy,light='leaf_light'):
    x,y=cx+dx,cy+dy
    line([(cx,cy),(x,y)],'leaf_deep')
    poly([(x-3,y-2),(x,y-3),(x+3,y-2),(x+4,y),(x+2,y+3),(x-1,y+3),(x-4,y+1),(x-4,y-1)],'leaf_dark')
    poly([(x-2,y-2),(x,y-2),(x+2,y-1),(x+3,y),(x+1,y+2),(x-1,y+2),(x-3,y)],'leaf')
    line([(x-2,y-1),(x,y-2),(x+1,y-1)],light)
    line([(x-1,y+1),(x+1,y)],'leaf_dark')
def plant(cx,base,size=22):
    # Container has a lip, shaded body and a lit curved corner.
    poly([(cx-5,base-9),(cx+5,base-9),(cx+4,base),(cx+2,base+2),(cx-3,base+1)],'wood_dark')
    poly([(cx-4,base-8),(cx+4,base-8),(cx+3,base-1),(cx-2,base),(cx-3,base-2)],'terra')
    rect(cx-3,base-7,1,5,'terra_light')
    poly([(cx-6,base-10),(cx-3,base-12),(cx+4,base-12),(cx+6,base-10),(cx+4,base-8),(cx-4,base-8)],'terra_light')
    rect(cx-4,base-10,8,1,'wood_shade')
    line([(cx,base-10),(cx-1,base-size)],'leaf_deep')
    for dx,dy in [(-5,-12),(5,-15),(-7,-19),(6,-22),(-3,-26),(2,-30)]:
        dy=round(dy*size/30)
        leaf(cx,base-11,dx,dy)
    line([(cx,base-11),(cx-1,base-size)],'leaf_dark')

# Outer shell and restrained dark perimeter. Normal 2:1, tall walls.
poly([(10,36),(72,5),(134,36),(134,114),(72,146),(10,114)],'outline')
poly([(12,37),(72,7),(72,82),(12,112)],'wall_side')
poly([(72,7),(132,37),(132,112),(72,82)],'wall')
line([(12,37),(72,7),(132,37)],'wall_light')
line([(13,38),(71,9)],'wall_light')
line([(73,10),(131,39)],'wall_light')
line([(72,8),(72,81)],'panel')

# Strong timber crown, matching the material hierarchy of the companion rooms.
wall(False,0,72,60,4,'wood')
wall(True,0,72,60,4,'wood_dark')
line([P(60,0,76),P(0,0,76),P(0,60,76)],'wood_light')
line([P(60,0,72),P(0,0,72),P(0,60,72)],'wood_shade')

# Left-side linen/panel finish: architectural seams and narrow lit edges.
for u in range(5,60,7):
    line([P(u,0,1),P(u,0,72)],'panel')
    line([P(u-1,0,2),P(u-1,0,71)],'wall_light')
wall(True,1,0,58,4,'base')
wall(False,1,0,58,4,'base')

# Small landscape print above the bookcase, with paper inset and a leaf motif.
wall(False,11,58,12,11,'wood_dark')
wall(False,12,59,10,9,'wood_light')
wall(False,13,60,8,7,'paper')
line([P(14,0,62),P(17,0,63),P(19,0,61)],'glass_dark')
line([P(16,0,62),P(16,0,65)],'leaf')

# Floor tiles. Geometric cells belong to one consistent isometric grid.
for u in range(0,60,10):
    for v in range(0,60,10):
        lit = u<34 and v>17
        color = 'sun' if lit and (u//10+v//10)%2==0 else 'sun_shade' if lit else 'floor_light' if (u//10+v//10)%2==0 else 'floor'
        floor(u,v,10,10,color)
        line([P(u,v),P(u+10,v),P(u+10,v+10)],'grout')
        # One corner glint, not random full-surface noise.
        line([P(u+1,v+1),P(u+8,v+1)],'glass_light' if not lit else 'paper')
poly([P(0,60),P(60,60),P(60,60,-3),P(0,60,-3)],'floor_shade')
poly([P(60,0),P(60,60),P(60,60,-3),P(60,0,-3)],'base')
line([P(60,0),P(60,60),P(0,60)],'glass_light')

# Window on the right wall, glass, distant leaves, reflected light, frame & sill.
wall(True,10,29,43,36,'wood_dark')
wall(True,11,30,41,34,'wood_light')
wall(True,13,32,37,30,'glass')
poly([P(0,13,44),P(0,20,48),P(0,25,45),P(0,29,48),P(0,35,43),P(0,42,46),P(0,50,42),P(0,50,32),P(0,13,32)],'glass_dark')
poly([P(0,13,36),P(0,18,41),P(0,22,39),P(0,27,43),P(0,31,39),P(0,36,41),P(0,41,36),P(0,47,39),P(0,50,36),P(0,50,32),P(0,13,32)],'leaf')
wall(True,13,47,37,2,'paper')
wall(True,30,32,2,30,'wood_light')
line([P(0,13,61),P(0,49,61)],'paper')
line([P(0,14,57),P(0,20,57)],'glass_light')
line([P(0,35,42),P(0,44,42)],'glass_light')
box(0,9,5,46,27,2,'paper','wood_dark','wood')
line([P(1,10,29),P(1,53,29)],'wall_light')

# Light linen curtain with separate folds; a tiny cord and warm tie.
wall(True,7,26,6,42,'curtain')
wall(True,8,27,3,41,'curtain_light')
wall(True,10,28,1,40,'paper')
wall(True,12,28,1,40,'curtain_dark')
wall(True,7,32,7,2,'book_red')
wall(True,51,25,6,42,'curtain')
wall(True,52,26,3,41,'curtain_light')
wall(True,54,28,1,39,'paper')
wall(True,52,32,6,2,'book_red')
wall(True,6,68,52,1,'wood_dark')
wall(True,6,69,52,1,'wood_light')

# Bookcase against left wall: recessed back, plank sides and three shelves.
box(12,2,29,2,0,54,'wood_light','wood_dark','wood_shade')
for u in [12,39]:box(u,2,2,10,0,54,'wood_light','wood_dark','wood')
for z in [3,20,37,54]:box(12,2,29,10,z,2,'wood_light','wood_dark','wood')
for u,v,z,h,c in [(16,7,39,12,'book_blue'),(20,7,39,13,'book_red'),(24,7,39,11,'leaf_dark'),(28,7,39,12,'terra_light'),(33,7,39,10,'base')]:
    box(u,v,3,4,z,h,'paper','wood_dark',c)
    line([P(u,11,z+3),P(u+3,11,z+3)],'wood_light')
    line([P(u+1,11,z+h-2),P(u+2,11,z+h-2)],'paper')
# Stacked pages and a handled storage basket on the lowest shelf.
for z,c in [(5,'teal'),(7,'paper'),(9,'book_red')]:box(17,4,12,6,z,1,'paper','wood_dark',c)
box(31,4,6,6,5,9,'wood_light','wood_dark','wood')
line([P(32,10,11),P(35,10,11)],'wood_dark')
for z in [7,9]:line([P(31,10,z),P(37,10,z)],'wood_light')
# Radio on middle shelf with a lens, knobs and an antenna.
box(19,5,15,6,22,10,'wood_light','wood_dark','book_blue')
face=P(21,11,30);rect(round(face[0])-2,round(face[1])+1,4,5,'wood_dark')
rect(round(face[0])-1,round(face[1])+2,2,3,'paper')
for n in range(3):
    x,y=P(29+n,11,28);rect(round(x),round(y),1,2,'wood_shade')
line([P(32,5,32),P(32,5,40)],'wood_dark')

# A small plant on the cabinet top. Leaf clusters break the rigid outline.
x,y=P(25,6,57);plant(round(x),round(y),16)

# Slim desk and drawer. Four distinct legs plus a front stretcher.
floor(11,27,24,28,'floor_shade')
for u,v in [(12,27),(32,27),(12,50),(32,50)]:box(u,v,2,2,0,23,'wood_light','wood_shade','wood_dark')
box(12,28,22,24,22,2,'wood_light','wood_dark','wood')
box(12,50,22,2,15,7,'wood_light','wood_dark','wood')
line([P(19,52,19),P(25,52,19)],'wood_dark')
line([P(20,52,20),P(24,52,20)],'paper')
line([P(14,50,24),P(22,50,24)],'paper')
line([P(26,50,24),P(32,50,24)],'wood_light')
line([P(33,31,24),P(33,39,24)],'wall_light')
for u in [16,22]:line([P(u,31,24),P(u,41,24)],'wood')

# Open journal: paper thickness, two leaves and a slightly offset spine.
floor(17,34,13,11,'wood_dark',24)
floor(17,34,6,10,'paper',25);floor(24,34,6,10,'wall_light',25)
floor(23,34,1,10,'wood_light',25)
for v in [36,39,42]:
    line([P(18,v,25),P(21,v,25)],'base')
    line([P(25,v,25),P(28,v,25)],'base')
line([P(29,34,25),P(29,43,25)],'terra')

# Small camera: light top, cool body and readable lens at the front.
box(15,28,8,5,24,5,'glass_light','teal','glass_dark')
box(17,29,3,2,29,1,'wood_dark','wood_dark','wood_dark')
x,y=P(17,33,28)
rect(round(x)-1,round(y)-1,4,4,'ink');rect(round(x),round(y),2,2,'glass_light');rect(round(x),round(y),1,1,'paper')

# Mug, tea, and a tiny saucer grounded on the desk.
floor(27,45,5,5,'wood',24)
box(28,45,4,4,24,5,'paper','base','wall_light')
x,y=P(28,49,29);rect(round(x),round(y),3,1,'wood_dark')
x,y=P(27,48,27);line([(x,y),(x-2,y),(x-2,y+2),(x,y+2)],'paper')

# Chair with a mint cushion, curved cut corners and dark short feet.
floor(35,26,15,14,'floor_shade')
for u,v in [(36,27),(47,27),(36,38),(47,38)]:box(u,v,2,2,0,10,'wood_light','wood_shade','wood_dark')
box(35,26,15,14,10,2,'wood_light','wood_dark','wood')
floor(36,27,13,12,'book_red',13)
floor(37,28,11,10,'rose',14)
line([P(38,28,14),P(46,28,14)],'glass_light')
box(47,26,2,14,12,15,'wood_light','wood_dark','wood')
floor(46,27,1,12,'base',27)

# Foreground woven rug with a restrained two-pixel border.
floor(35,42,22,16,'floor_shade')
floor(34,41,22,16,'book_red',0.4)
floor(35,42,20,14,'rose',0.5)
floor(37,44,16,10,'paper',0.6)
for u in range(36,55,3):line([P(u,42),P(u,43)],'wood_light')
for v in range(43,56,3):line([P(35,v),P(36,v)],'wood_light')

# One small trailing vine complements the bookcase plant; the foreground stays clear.
poly([(120,42),(127,45),(126,51),(123,52),(119,49)],'terra')
line([(120,42),(122,39),(127,43)],'wood_light')
line([(123,43),(122,50),(124,56),(122,62),(124,67)],'leaf_dark')
for cx,cy,dx,dy in [(122,50,-3,-2),(124,55,3,-1),(122,60,-3,-1),(124,65,2,-2)]:leaf(cx,cy,dx,dy)
for x,y in [(119,51),(128,60)]:
    rect(x,y,3,3,'rose');rect(x+1,y+1,1,1,'brass')

# Local material clusters: only selected edges catch light; no global noise.
for u,v,length,z in [(15,4,8,56),(29,5,5,56),(16,7,7,39),(32,8,5,22)]:
    line([P(u,v,z),P(u+length,v,z)],'wood')
    line([P(u+2,v+1,z),P(u+length-1,v+1,z)],'wood_light')
for u,v,length in [(14,30,5),(29,46,3),(14,44,4)]:
    line([P(u,v,24),P(u,v+length,24)],'wood')
# Tiny page stacks and irregular spine label clusters.
for u,z in [(17,44),(25,42),(29,46)]:
    line([P(u,11,z),P(u+2,11,z)],'paper')
    line([P(u,11,z-1),P(u+1,11,z-1)],'wood_light')
floor(27,41,3,3,'wood_light',25)
floor(27,41,2,2,'paper',26)
line([P(18,44,25),P(21,44,25)],'wood_light')
# Fine curtain seam fragments in the lower folds, avoiding full-height white rails.
for v,z in [(9,42),(11,54),(53,44),(55,57)]:
    line([P(0,v,z),P(0,v,z+6)],'glass_dark')
    line([P(0,v-1,z),P(0,v-1,z+3)],'paper')
# A fountain pen by the open journal, contact shadow and lit cap.
line([P(31,35,24),P(31,42,24)],'wood_dark')
line([P(31,35,25),P(31,41,25)],'teal')
line([P(31,35,26),P(31,36,26)],'paper')
# Bookcase back shadows remain confined beneath the boards.
for z in [19,36,53]:
    line([P(14,3,z),P(37,3,z)],'wood_shade')

# User selected the bright-eyed curled kitten. Paste crisp, original source pixels.
kitten=Image.open(CAT_SOURCE).convert('RGBA')
shadow=Image.new('RGBA',(W,H));sd=ImageDraw.Draw(shadow)
sd.polygon([(56,129),(62,126),(84,126),(90,129),(83,134),(64,134)],fill=C['floor_shade'])
im=Image.alpha_composite(im.convert('RGBA'),shadow)
im.alpha_composite(kitten,(55,106))
im.convert('RGB').save(ROOT/'mint-study-room.png')
im.resize((W*4,H*4),Image.Resampling.NEAREST).save(ROOT/'mint-study-room-4x.png')

# Group adjacent identical runs vertically so the native SVG stays reasonably small.
pixels=im.convert('RGB');active={};rects=[]
for y in range(H):
    row={};x=0
    while x<W:
        rgb=pixels.getpixel((x,y));end=x+1
        while end<W and pixels.getpixel((end,y))==rgb:end+=1
        key=(x,end-x,rgb)
        if key in active:
            a=active.pop(key);a[3]+=1;row[key]=a
        else:row[key]=[x,y,end-x,1,rgb]
        x=end
    rects.extend(active.values());active=row
rects.extend(active.values())
svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" shape-rendering="crispEdges"><g id="mint-study-room" data-grid="144x160" data-axis="2:1">'
for x,y,w,h,rgb in rects:svg+=f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#{rgb[0]:02X}{rgb[1]:02X}{rgb[2]:02X}"/>'
svg+='</g></svg>'
(ROOT/'mint-study-room.svg').write_text(svg,encoding='utf8')
(ROOT/'mint-palette.json').write_text(json.dumps(C,indent=2),encoding='utf8')
kitten.save(ROOT/'cat-selected-34.png')
kitten.resize((kitten.width*4,kitten.height*4),Image.Resampling.NEAREST).save(ROOT/'cat-selected-34-4x.png')
swatch=Image.new('RGB',(512,288),C['page']);sd=ImageDraw.Draw(swatch)
for n,(key,value) in enumerate(C.items()):
    x=n%8*64;y=n//8*56
    sd.rectangle((x+3,y+3,x+60,y+29),fill=value)
    sd.text((x+3,y+32),key,fill=C['ink'])
    sd.text((x+3,y+43),value,fill=C['ink'])
swatch.save(ROOT/'palette.png')
# Publish the same canonical pixels into prototype and native SVG inputs.
from draw import icon, svg as svg_document, rect as icon_rect, path as icon_path
A = Path(__file__).resolve().parents[1] / 'assets'
A.mkdir(parents=True, exist_ok=True)
(A/'cottage.svg').write_text(svg, encoding='utf8')
im.save(A/'cottage.png')
# Every opaque selected-cat pixel is retained; no front-study dependency.
cat_rects = []
for y in range(kitten.height):
    x = 0
    while x < kitten.width:
        rgba = kitten.getpixel((x,y))
        end = x + 1
        while end < kitten.width and kitten.getpixel((end,y)) == rgba:
            end += 1
        if rgba[3]:
            cat_rects.append(f'<rect x="{x}" y="{y}" width="{end-x}" height="1" fill="#{rgba[0]:02X}{rgba[1]:02X}{rgba[2]:02X}"/>')
        x = end
cat_svg = svg_document(34,28,'<g id="selected-open-eye-cat" data-width="34" data-height="28">'+''.join(cat_rects)+'</g>')
(A/'mascot.svg').write_text(cat_svg, encoding='utf8')
kitten.save(A/'mascot.png')
for name in ['32','34']:
    kitten.save(ROOT/f'cat-selected-{name}.png')
    kitten.resize((136,112),Image.Resampling.NEAREST).save(ROOT/f'cat-selected-{name}-4x.png')
# The retired outdoor comparison now shares the current canonical scene.
(A/'outdoor.svg').write_text(svg, encoding='utf8')
for name in ['camera','book','mic','radio','search','settings','home','award']:
    (A/(name+'.svg')).write_text(svg_document(32,32,icon(name)),encoding='utf8')
(A/'speaker.svg').write_text(svg_document(32,32,icon_path('M3 12H9V9H12V6H16V26H12V23H9V20H3Z','shadow')+icon_path('M5 14H10V11H13V9H14V23H13V21H10V18H5Z','leaf')+icon_path('M19 10H21V12H23V20H21V22H19V19H21V13H19ZM25 6H27V9H29V23H27V26H25V23H27V9H25Z','green')),encoding='utf8')
(A/'stop.svg').write_text(svg_document(32,32,icon_rect(7,7,18,18,'ink')+icon_rect(9,9,14,14,'red')+icon_rect(9,9,12,2,'gold')),encoding='utf8')
print('Canonical room:',W,H,'selected cat:',kitten.size,'SVG rectangles:',len(rects))

# Companion scenes are rendered individually via room-scenes.py --room <name>.
