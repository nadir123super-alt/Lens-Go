"""Author camera-rotation frames from the real room painters, not flat-card transforms.

The vertical world axis u=v=0 projects to x=160 throughout the turn. A fixed
one-room aperture and floor support keep the foreground companion grounded.
"""
from pathlib import Path
from math import sin,cos,pi
import importlib,sys,json,hashlib,argparse
from PIL import Image,ImageDraw,ImageChops

PROJECT=Path(__file__).resolve().parent.parent
SOURCE=PROJECT/'design/room-turn/source'
ASSETS=PROJECT/'assets/images/personal-rooms'
OUT=PROJECT/'assets/images/room-turns'
sys.path.insert(0,str(SOURCE))
import pixel_base as base

SIZE=(320,352)
N=24
COLS=6
ROWS=4
ORDER=['study','bedroom','kitchen','bathroom','living']
SPECS={}
MODULES={}

def capture(slug,title,theme,wall_painters,objects,architecture_options):
    SPECS[slug]=(dict(base.P),wall_painters,objects,architecture_options)

for slug in ['study','kitchen','bathroom','living']:
    module=importlib.import_module('draw_'+slug);MODULES[slug]=module
    base.save_room=capture;module.main()
bedroom=importlib.import_module('draw_bedroom')
ORIGINAL_P=base.p

def camera(angle):
    c,s=cos(angle),sin(angle)
    def project(u,v,z=0):
        a,b=u*c-v*s,u*s+v*c
        return 160+(b-a)*1.55,180+(a+b)*.775-z*1.6
    return project

def render(slug,angle=0,architecture_only=False):
    project=camera(angle)
    if slug=='bedroom':
        bedroom.im=Image.new('RGBA',SIZE);bedroom.d=ImageDraw.Draw(bedroom.im);bedroom.p=project
        bedroom.shell()
        if not architecture_only:
            for painter in [bedroom.window,bedroom.wall_picture,bedroom.bookcase,bedroom.rug,
                    bedroom.writing_table,bedroom.wardrobe,bedroom.stool,bedroom.nightstand,bedroom.bed]:painter()
        return bedroom.im.copy()
    palette,walls,objects,options=SPECS[slug]
    base.reset(palette);base.p=project;MODULES[slug].p=project
    base.architecture(**options)
    if not architecture_only:
        for painter in walls:painter()
        for _,painter in objects:painter()
    return base.im.copy()

def make_frames(a,b):
    original_a=Image.open(ASSETS/(a+'.png')).convert('RGBA')
    original_b=Image.open(ASSETS/(b+'.png')).convert('RGBA')
    aperture=Image.new('L',SIZE)
    for room in ORDER:aperture=ImageChops.lighter(aperture,Image.open(ASSETS/(room+'.png')).getchannel('A'))
    floor_mask=Image.new('L',SIZE)
    ImageDraw.Draw(floor_mask).polygon([(160,180),(285,242),(160,308),(34,242)],fill=255)
    floor_a=render(a,0,True);floor_b=render(b,0,True)
    frames=[]
    for i in range(N):
        if i==0:frames.append(original_a.copy());continue
        if i==N-1:frames.append(original_b.copy());continue
        progress=i/(N-1)
        # Smoothstep settles both room and paws without an abrupt stop.
        t=progress*progress*(3-2*progress)
        old=render(a,-t*pi/2);new=render(b,(1-t)*pi/2)
        floor=Image.blend(floor_a,floor_b,t)
        floor.putalpha(ImageChops.multiply(floor.getchannel('A'),floor_mask))
        scene=floor.copy()
        if t<.5:scene.alpha_composite(new);scene.alpha_composite(old)
        else:scene.alpha_composite(old);scene.alpha_composite(new)
        scene.putalpha(ImageChops.multiply(scene.getchannel('A'),aperture))
        frames.append(scene)
    return frames

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--preview',type=Path);parser.add_argument('--first-only',action='store_true');args=parser.parse_args()
    OUT.mkdir(parents=True,exist_ok=True)
    if args.preview:args.preview.mkdir(parents=True,exist_ok=True)
    manifest=[]
    for i,a in enumerate(ORDER):
        b=ORDER[(i+1)%len(ORDER)];frames=make_frames(a,b)
        atlas=Image.new('RGBA',(320*COLS,352*ROWS))
        for n,frame in enumerate(frames):atlas.alpha_composite(frame,((n%COLS)*320,(n//COLS)*352))
        path=OUT/(a+'-'+b+'.png');atlas.save(path,optimize=True)
        manifest.append({'from':a,'to':b,'file':path.name,'frames':N,'columns':COLS,'rows':ROWS,
            'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bytes':path.stat().st_size})
        if args.preview:
            contact=Image.new('RGB',(320*6,352),'#FAE7BC')
            for j,n in enumerate([0,4,9,14,19,23]):
                bg=Image.new('RGBA',SIZE,'#FAE7BC');bg.alpha_composite(frames[n]);contact.paste(bg.convert('RGB'),(j*320,0))
            contact.save(args.preview/(a+'-'+b+'-frames.png'))
            gif=[]
            for frame in frames:
                bg=Image.new('RGBA',SIZE,'#FAE7BC');bg.alpha_composite(frame)
                gif.append(bg.convert('RGB').resize((640,704),Image.Resampling.NEAREST).convert('P',palette=Image.Palette.ADAPTIVE,colors=128,dither=Image.Dither.NONE))
            gif[0].save(args.preview/(a+'-'+b+'.gif'),save_all=True,append_images=gif[1:]+list(reversed(gif))[1:],duration=45,loop=0,disposal=2,optimize=False)
        print(a+' -> '+b+': '+str(path.stat().st_size)+' bytes')
        if args.first_only:break
    (OUT/'manifest.json').write_text(json.dumps({'native_size':list(SIZE),'axis_x':160,'axis_floor_y':180,'frames':N,'duration_ms':1050,'atlases':manifest},indent=2)+'\n',encoding='utf-8')

if __name__=='__main__':main()
