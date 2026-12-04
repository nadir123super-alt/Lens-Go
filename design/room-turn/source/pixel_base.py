"""Shared native-pixel camera, materials and exports for the approved room scale.

No input artwork, random textures, smooth gradients or generative API calls.
Each room has its own authored furniture painters and composition.
"""
from pathlib import Path
from math import sin, cos, pi
import json, hashlib
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
W, H = 320, 352
P = {
    'paper':'#FAE7BC', 'ground':'#E8CC92', 'ink':'#29243B', 'edge':'#4A2935', 'deep':'#4A2935',
    'wood0':'#542B2E', 'wood1':'#8D422A', 'wood2':'#C37430',
    'wood3':'#E8A447', 'wood4':'#FFD27F', 'wood5':'#FFF0BE',
    'wall0':'#9A9D6E','wall1':'#B7BB85','wall2':'#D3D19C','wall3':'#E9DDB0',
    'floor0':'#A17E4C','floor1':'#BE975B','floor2':'#D4AE70',
    'floor3':'#E2BF82','floor4':'#EBCD98','sun':'#F9DFAB',
    'shadow':'#A28D61','contact':'#72674B',
    'green0':'#243E44','green1':'#1B8C48','green2':'#65BE2E',
    'green3':'#B4ED42','green4':'#E0FF8C','green5':'#F0FFD0',
    'linen0':'#69899B','linen1':'#B6D0DA','linen2':'#F4EACB',
    'linen3':'#FFF6DE','linen4':'#FFFFF3',
    'blue0':'#243363','blue1':'#255DC5','blue2':'#359EF5',
    'blue3':'#B7EBFF','blue4':'#EEF9FF',
    'clay0':'#79312E','clay1':'#D94435','clay2':'#FF7C3B',
    'clay3':'#FFC57A','clay4':'#FFE2B0',
    'gold0':'#7C4627','gold1':'#DD8912','gold2':'#FFCD18',
    'gold3':'#FFE964','gold4':'#FFF8CA',
    'red0':'#682D53','red1':'#C32D6C','red2':'#FF5B8D','red3':'#FFADC9',
    'cat0':'#946640','cat1':'#C79258','cat2':'#E9BC80',
}
ORIGINAL = dict(P)
im = Image.new('RGBA', (W,H))
d = ImageDraw.Draw(im)

def reset(palette=None):
    global im,d
    P.clear(); P.update(ORIGINAL); P.update(palette or {})
    im=Image.new('RGBA',(W,H)); d=ImageDraw.Draw(im)

def co(c): return P.get(c,c)
def p(u,v,z=0): return 160+(v-u)*1.55, 180+(u+v)*.775-z*1.6
def poly(pts,c): d.polygon([(round(x),round(y)) for x,y in pts],fill=co(c))
def line(pts,c,width=1): d.line([(round(x),round(y)) for x,y in pts],fill=co(c),width=width)
def rect(x,y,w,h,c):
    x,y,w,h=round(x),round(y),max(1,round(w)),max(1,round(h))
    d.rectangle((x,y,x+w-1,y+h-1),fill=co(c))
def ellipse(x,y,rx,ry,c):
    d.ellipse((round(x-rx),round(y-ry),round(x+rx),round(y+ry)),fill=co(c))
def wp(pts,c): poly([p(*q) for q in pts],c)
def wl(pts,c,width=1): line([p(*q) for q in pts],c,width)
def plane(u,v,w,h,z,c): wp([(u,v,z),(u+w,v,z),(u+w,v+h,z),(u,v+h,z)],c)
def fu(u,v,z,w,h,c): wp([(u,v,z),(u,v+w,z),(u,v+w,z+h),(u,v,z+h)],c)
def fv(u,v,z,w,h,c): wp([(u,v,z),(u+w,v,z),(u+w,v,z+h),(u,v,z+h)],c)
def box(u,v,w,h,z,t,top='wood3',left='wood0',right='wood2',outline=True,hi='wood4',edge='edge'):
    fu(u+w,v,z,h,t,left); fv(u,v+h,z,w,t,right); plane(u,v,w,h,z+t,top)
    if outline:
        wl([(u+w,v,z),(u+w,v+h,z),(u,v+h,z)],edge)
        wl([(u+w,v,z),(u+w,v,z+t),(u,v,z+t)],edge)
        wl([(u+w,v+h,z),(u+w,v+h,z+t),(u,v+h,z+t)],edge)
        wl([(u+w,v,z+t),(u+w,v+h,z+t),(u,v+h,z+t)],hi)

def wall(right,a,z,w,h,c): (fu if right else fv)(0 if right else a,a if right else 0,z,w,h,c)
def wallp(right,a,z): return p(0,a,z) if right else p(a,0,z)
def wallpoly(right,pts,c): poly([wallp(right,*q) for q in pts],c)
def wallline(right,pts,c,width=1): line([wallp(right,*q) for q in pts],c,width)

def surface_oval(u,v,w,h,z,c):
    wp([(u+w/2+w/2*cos(i*pi/16),v+h/2+h/2*sin(i*pi/16),z) for i in range(32)],c)

def cluster_face(kind,constant,a,z,dx,dz,rows,palette):
    for row,values in enumerate(rows):
        for col,ch in enumerate(values):
            if ch=='.':continue
            aa,zz=a+col*dx,z-row*dz
            (fu if kind=='u' else fv)(constant if kind=='u' else aa,aa if kind=='u' else constant,zz,dx,dz,palette[ch])

def timber_top(u,v,w,h,z):
    plane(u+.5,v+.5,w-1,h-1,z,'wood4')
    for aa,bb,ll in [(u+w*.25,v+2,h*.32),(u+w*.68,v+h*.54,h*.27)]:
        wl([(aa,bb,z+.1),(aa-.3,bb+ll*.4,z+.1),(aa,bb+ll,z+.1)],'wood2')
        wl([(aa+.7,bb+.5,z+.1),(aa+.5,bb+ll*.65,z+.1)],'wood5')

def shadow(u,v,w,h): plane(u+.7,v+.8,w+.5,h+.8,.12,'shadow')

def architecture(wainscot='wood',floor='wood',trim='wood'):
    # Camera and shell dimensions are exactly those of the approved bedroom.
    wp([(0,81,-4),(80,81,-4),(80,0,-4),(82,0,-4),(82,82,-4),(0,82,-4)],'ground')
    wp([(80,0,0),(80,0,73),(0,0,73),(0,80,73),(0,80,0)],'ink')
    fv(0,0,0,80,72,'wall1'); fu(0,0,0,80,72,'wall2')
    wall(False,0,38,80,32,'wall2');wall(True,0,38,80,32,'wall3')
    for side in [False,True]:
        if wainscot=='wood':
            wall(side,0,0,80,26,'deep')
            for a in range(0,80,8):
                wall(side,a+.6,1,6.8,24,'wood1' if not side else 'wood2')
                wall(side,a+1.2,2,.7,22,'wood3')
            wall(side,0,25,80,2.3,'wood3');wall(side,0,27.3,80,.7,'wood5')
        elif wainscot=='paint':
            wall(side,0,0,80,26,'blue0')
            for a in range(0,80,10):
                wall(side,a+.8,2,8.2,22,'blue1' if not side else 'blue2')
                wall(side,a+1.4,3,.6,20,'blue3')
            wall(side,0,25.5,80,1.8,'blue0');wall(side,0,27.3,80,.7,'blue3')
        elif wainscot=='tile':
            wall(side,0,0,80,36,'tile0')
            for z in range(0,36,8):
                for a in range(0,80,8):
                    c='tile1' if not side else 'tile2'
                    if (a//8+z//8)%6==0:c='tile3'
                    wall(side,a+.5,z+.5,7.2,7.2,c)
            wall(side,0,35.5,80,1,'tile3')
        wall(side,0,0,80,1.7,'wood0' if trim=='wood' else 'tile0')
    if floor=='wood':
        for row in range(10):
            u=row*8
            plane(u,0,8,80,0,['floor2','floor3','floor2','floor4'][row%4])
            wl([(u,0,.02),(u,80,.02)],'floor0')
            for v in range(7+(row%3)*11,80,32):
                wl([(u+.4,v,.02),(u+7.7,v,.02)],'floor0')
                wl([(u+1,v+.6,.02),(u+7,v+.6,.02)],'floor4')
            for vv in [12+(row*13)%39,49+(row*7)%20]:
                wl([(u+2.5,vv,.04),(u+2.2,vv+3,.04),(u+2.5,vv+7,.04)],'floor1')
    else:
        plane(0,0,80,80,0,'floor0')
        for u in range(0,80,10):
            for v in range(0,80,10):
                c='floor2' if (u//10+v//10)%2==0 else 'floor3'
                plane(u+.4,v+.4,9.2,9.2,.01,c)
                wl([(u+.8,v+9.3,.03),(u+.8,v+.8,.03),(u+9.3,v+.8,.03)],'floor4')
    fu(80,0,-4,80,4,'wood0');fv(0,80,-4,80,4,'wood1')
    wl([(80,0,-4),(80,80,-4),(0,80,-4)],'ink',2)
    wl([(80,0,.1),(80,80,.1),(0,80,.1)],'wood4')
    for side in [False,True]:wall(side,0,70,80,2,'wood2')
    wl([(80,0,73),(0,0,73),(0,80,73)],'ink',2)
    wl([(79,0,71.3),(0,0,71.3),(0,79,71.3)],'wood5')
    wl([(80,0,0),(80,0,71)],'ink',2);wl([(0,80,0),(0,80,71)],'ink',2)
    for side in [False,True]:
        wall(side,0,1,1.4,69,'wood1');wall(side,.4,2,.5,67,'wood4')

def window(right,a,z,w,h,curtain=False):
    wall(right,a-1.5,z-1.5,w+3,h+3,'wood0')
    wall(right,a-.7,z-.7,w+1.4,h+1.4,'wood4')
    wall(right,a,z,w,h,'blue0')
    wall(right,a+1,z+1,w-2,h-2,'blue2')
    wall(right,a+1,z+h*.65,w-2,h*.3,'blue3')
    wallpoly(right,[(a+1,z+1),(a+1,z+6),(a+w*.26,z+10),(a+w*.5,z+7),
        (a+w*.76,z+12),(a+w-1,z+8),(a+w-1,z+1)],'green3')
    wallpoly(right,[(a+1,z+1),(a+1,z+3),(a+w*.3,z+5),(a+w*.65,z+3),
        (a+w-1,z+6),(a+w-1,z+1)],'green1')
    wall(right,a+w/2-.5,z,1,h,'wood3');wall(right,a,z+h*.52,w,1,'wood4')
    wallline(right,[(a+3,z+h*.7),(a+6,z+h*.7+2)],'blue4')
    wall(right,a-2,z-2,w+4,1.4,'wood5')
    if curtain:
        for aa in [a-4,a+w-1]:
            wallpoly(right,[(aa,z+h+1),(aa+5,z+h+1),(aa+3,z+h*.45),
                (aa+4,z-1),(aa,z-1),(aa+1,z+h*.45)],'linen0')
            wallpoly(right,[(aa+1,z+h),(aa+4,z+h),(aa+2,z+h*.45),
                (aa+3,z),(aa+1,z),(aa+1.6,z+h*.45)],'linen3')
            wall(right,aa+.6,z+h*.43,2.7,.8,'clay2')
        wallline(right,[(a-5,z+h+2),(a+w+5,z+h+2)],'wood0',2)

def cup(u,v,z,color='blue2'):
    x,y=p(u,v,z)
    poly([(x-3,y-5),(x+3,y-5),(x+2,y),(x-2,y)],'blue0')
    poly([(x-2,y-4),(x+2,y-4),(x+1,y-1),(x-1,y-1)],color)
    ellipse(x,y-5,3,1.2,'linen3');line([(x-1,y-5),(x+1,y-5)],'deep')
    line([(x+3,y-4),(x+5,y-4),(x+5,y-1),(x+2,y)],'blue1')
    rect(x-2,y-3,1,2,'blue4')

def open_book(u,v,z):
    plane(u-.2,v-.3,9,10,z,'red0')
    wp([(u,v,z+.4),(u+4,v+.4,z+.9),(u+4,v+9,z+.9),(u,v+9,z+.4)],'linen2')
    wp([(u+4,v+.4,z+.9),(u+8.5,v,z+.4),(u+8.5,v+9,z+.4),(u+4,v+9,z+.9)],'linen3')
    wl([(u+4,v+.6,z+1),(u+4,v+8.7,z+1)],'linen0')
    for t in [1.7,3.4,5.1,6.8]:
        wl([(u+.8,v+t,z+1),(u+3,v+t+.2,z+1)],'linen0')
        wl([(u+5,v+t+.2,z+1),(u+7.5,v+t,z+1)],'linen1')
    wl([(u+6,v+7,z+1),(u+6,v+10,z+.4)],'red1')

def save_room(slug,title,theme,wall_painters,objects,architecture_options):
    global im,d
    out=ROOT/slug;out.mkdir(parents=True,exist_ok=True)
    architecture(**architecture_options)
    for fn in wall_painters:fn()
    for name,fn in objects:fn()
    scene=im.copy()
    scene.save(out/'room-transparent.png')
    bg=Image.new('RGBA',(W,H),co('paper'));bg.alpha_composite(scene)
    rgb=bg.convert('RGB');rgb.save(out/'room-native.png')
    rgb.resize((W*3,H*3),Image.Resampling.NEAREST).save(out/'room-preview.png')
    phone=Image.new('RGB',(360,424),co('paper'));phone.paste(rgb,(20,36))
    phone.save(out/'room-phone.png')
    sprites=out/'sprites';sprites.mkdir(exist_ok=True);manifest={}
    for name,fn in objects:
        im=Image.new('RGBA',(W,H));d=ImageDraw.Draw(im);fn()
        bounds=im.getbbox()
        if not bounds:raise ValueError('Empty sprite: '+name)
        sprite=im.crop(bounds);sprite.save(sprites/(name+'.png'))
        panel=Image.new('RGBA',sprite.size,co('paper'));panel.alpha_composite(sprite)
        panel.convert('RGB').resize((sprite.width*4,sprite.height*4),Image.Resampling.NEAREST).save(sprites/(name+'-detail.png'))
        manifest[name]={'offset':list(bounds[:2]),'size':list(sprite.size)}
    im=scene;d=ImageDraw.Draw(im)
    (sprites/'placement.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
    report={'slug':slug,'title':title,'theme':theme,'camera':'isometric 2:1',
        'native_size':[W,H],'floor':[80,80],'wall_length':[80,80],'wall_height':73,
        'preview_scale':3,'palette_colours':len(scene.getcolors())-1,
        'app_modified':False,'sha256':hashlib.sha256((out/'room-transparent.png').read_bytes()).hexdigest()}
    (out/'render-info.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(report,ensure_ascii=False))
