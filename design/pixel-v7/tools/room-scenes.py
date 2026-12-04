"""Original companion rooms on the established 144x160, 2:1 pixel grid.

No resampling, filters, gradients, external art, or generated-image service.
The study stays owned by quality-art.py; this module adds four independent rooms.
"""
from pathlib import Path
from PIL import Image, ImageDraw
import json

WIDTH, HEIGHT = 288, 320
SCALE = 2
CAT_POSITION = (55, 106)


class Room:
    def __init__(self, palette, overrides):
        self.c = dict(palette, **overrides)
        self.image = Image.new('RGB', (WIDTH, HEIGHT), self.c['page'])
        self.d = ImageDraw.Draw(self.image)
        self.cat_position = None
        self.cat_shadow = 'floor_shade'

    def color(self, c):
        return self.c.get(c, c)

    def polygon(self, points, c):
        self.d.polygon([(round(x*SCALE), round(y*SCALE)) for x, y in points], fill=self.color(c))

    def line(self, points, c, width=1):
        self.d.line([(round(x*SCALE), round(y*SCALE)) for x, y in points], fill=self.color(c), width=width)

    def rect(self, x, y, w, h, c):
        self.d.rectangle((round(x*SCALE), round(y*SCALE), round((x+w)*SCALE)-1, round((y+h)*SCALE)-1), fill=self.color(c))

    def detail(self,x,y,w,h,c):
        """One native pixel detail, at scene coordinates, without enlarging its stroke."""
        self.d.rectangle((round(x*SCALE),round(y*SCALE),round(x*SCALE)+w-1,round(y*SCALE)+h-1),fill=self.color(c))

    @staticmethod
    def p(u, v, z=0):
        return 72-u+v, 82+(u+v)/2-z

    def floor(self, u, v, w, h, c, z=0):
        self.polygon([self.p(u, v, z), self.p(u+w, v, z), self.p(u+w, v+h, z), self.p(u, v+h, z)], c)

    def box(self, u, v, w, h, z, height, top='wood_light', left='wood_dark', right='wood'):
        self.face_v(u, v, z, w, height, left)
        self.face_u(u+w, v, z, h, height, left)
        self.face_v(u, v+h, z, w, height, right)
        self.floor(u, v, w, h, top, z+height)
        # Only a large object's contact edge and occluded joint need an extra line.
        # Small objects separate by material planes, never a universal dark frame.
        if height >= 8 and w >= 10 and h >= 10:
            self.line([self.p(u+w,v,z),self.p(u+w,v+h,z),self.p(u,v+h,z)],left)
            self.line([self.p(u+w,v+h,z),self.p(u+w,v+h,z+height)],left)

    def face_u(self, u, v, z, w, h, c):
        self.polygon([self.p(u, v, z), self.p(u, v+w, z), self.p(u, v+w, z+h), self.p(u, v, z+h)], c)

    def face_v(self, u, v, z, w, h, c):
        self.polygon([self.p(u, v, z), self.p(u+w, v, z), self.p(u+w, v, z+h), self.p(u, v, z+h)], c)

    def wall(self, right, start, bottom, width, height, c):
        if right:
            self.face_u(0, start, bottom, width, height, c)
        else:
            self.face_v(start, 0, bottom, width, height, c)

    def shell(self, tiled=False, boards=False):
        self.polygon([(10,36),(72,5),(134,36),(134,114),(72,146),(10,114)], 'outline')
        self.polygon([(12,37),(72,7),(72,82),(12,112)], 'wall_side')
        self.polygon([(72,7),(132,37),(132,112),(72,82)], 'wall')
        self.line([(12,37),(72,7),(132,37)], 'wall_light')
        self.line([(13,38),(71,9)], 'wall_light')
        self.line([(73,10),(131,39)], 'wall_light')
        self.line([(72,8),(72,81)], 'panel')
        # Timber crown gives every cutaway the same strong light/dark structure.
        self.wall(False,0,72,60,4,'wood')
        self.wall(True,0,72,60,4,'wood_dark')
        self.line([self.p(60,0,76),self.p(0,0,76),self.p(0,60,76)],'wood_light')
        self.line([self.p(60,0,72),self.p(0,0,72),self.p(0,60,72)],'wood_shade')
        if tiled:
            for side in [False, True]:
                for n in range(0, 61, 10):
                    self.line([self.p(0,n,0),self.p(0,n,74)] if side else [self.p(n,0,0),self.p(n,0,74)], 'panel')
                for z in range(8, 74, 10):
                    self.wall(side, 1, z, 58, 1, 'panel')
                    self.wall(side, 1, z+1, 58, 1, 'wall_light')
        else:
            for u in range(5, 60, 7):
                self.line([self.p(u,0,1),self.p(u,0,72)], 'panel')
                self.line([self.p(u-1,0,2),self.p(u-1,0,71)], 'wall_light')
            self.wall(False, 1, 26, 58, 1, 'base')
        self.wall(True, 1, 0, 58, 4, 'base')
        self.wall(False, 1, 0, 58, 4, 'base')
        for u in range(0, 60, 10):
            for v in range(0, 60, 10):
                c = 'floor_light' if (u//10+v//10)%2 == 0 else 'floor'
                self.floor(u,v,10,10,c)
                self.line([self.p(u,v),self.p(u+10,v),self.p(u+10,v+10)], 'grout')
                if not boards:
                    self.line([self.p(u+1,v+1),self.p(u+8,v+1)], 'glass_light')
        if boards:
            for u in range(0, 60, 6):
                self.line([self.p(u,0),self.p(u,60)], 'grout')
                for v in range(10+(u//6%2)*10,60,20):
                    self.line([self.p(u,v),self.p(min(u+6,60),v)], 'grout')
        self.polygon([self.p(0,60),self.p(60,60),self.p(60,60,-3),self.p(0,60,-3)], 'floor_shade')
        self.polygon([self.p(60,0),self.p(60,60),self.p(60,60,-3),self.p(60,0,-3)], 'base')
        self.line([self.p(60,0),self.p(60,60),self.p(0,60)], 'glass_light')

    def window(self, start=13, width=37, bottom=34, height=29, curtains=True):
        self.wall(True,start-3,bottom-3,width+6,height+6,'wood_dark')
        self.wall(True,start-2,bottom-2,width+4,height+4,'wood_light')
        self.wall(True,start,bottom,width,height,'glass')
        self.polygon([self.p(0,start,bottom+10),self.p(0,start+7,bottom+15),self.p(0,start+12,bottom+12),self.p(0,start+20,bottom+16),self.p(0,start+width,bottom+9),self.p(0,start+width,bottom),self.p(0,start,bottom)], 'glass_dark')
        self.polygon([self.p(0,start,bottom+3),self.p(0,start+6,bottom+8),self.p(0,start+11,bottom+6),self.p(0,start+17,bottom+10),self.p(0,start+23,bottom+5),self.p(0,start+width,bottom+7),self.p(0,start+width,bottom),self.p(0,start,bottom)], 'leaf')
        self.wall(True,start,bottom+height//2,width,1,'paper')
        self.wall(True,start+width//2,bottom,2,height,'wood_light')
        self.wall(True,start+1,bottom+height-2,width-2,1,'glass_light')
        self.wall(True,start+3,bottom+height-6,7,1,'glass_light')
        self.box(0,start-3,5,width+6,bottom-5,2,'paper','wood_dark','wood')
        if curtains:
            for v in [start-5,start+width+1]:
                self.wall(True,v,bottom-6,5,height+13,'curtain')
                self.wall(True,v+1,bottom-4,2,height+11,'curtain_light')
                self.wall(True,v+4,bottom-3,1,height+10,'curtain_dark')
                self.wall(True,v,bottom+1,5,2,'book_red')
            self.wall(True,start-6,bottom+height+7,width+13,1,'wood_dark')
            self.wall(True,start-6,bottom+height+8,width+13,1,'wood_light')

    def leaf(self, cx, cy, dx, dy):
        x,y=cx+dx,cy+dy
        self.line([(cx,cy),(x,y)],'leaf_deep')
        self.polygon([(x-3,y-2),(x,y-3),(x+3,y-2),(x+4,y),(x+2,y+3),(x-1,y+3),(x-4,y+1),(x-4,y-1)],'leaf_dark')
        self.polygon([(x-2,y-2),(x,y-2),(x+2,y-1),(x+3,y),(x+1,y+2),(x-1,y+2),(x-3,y)],'leaf')
        self.line([(x-2,y-1),(x,y-2),(x+1,y-1)],'leaf_light')
        self.line([(x-1,y+1),(x+1,y)],'leaf_dark')

    def plant(self, u, v, z=0, size=24, flowers=False):
        x,y=self.p(u,v,z)
        x,y=round(x),round(y)
        self.polygon([(x-5,y-9),(x+5,y-9),(x+4,y),(x+2,y+2),(x-3,y+1)], 'wood_dark')
        self.polygon([(x-4,y-8),(x+4,y-8),(x+3,y-1),(x-2,y),(x-3,y-2)], 'terra')
        self.rect(x-3,y-7,1,5,'terra_light')
        self.polygon([(x-6,y-10),(x-3,y-12),(x+4,y-12),(x+6,y-10),(x+4,y-8),(x-4,y-8)],'terra_light')
        self.rect(x-4,y-10,8,1,'wood_shade')
        for dx,dy in [(-5,-12),(5,-15),(-7,-19),(6,-22),(-3,-26),(2,-30)]:
            self.leaf(x,y-11,dx,round(dy*size/30))
        if flowers:
            for dx,dy in [(-6,-25),(5,-30),(-1,-33)]:
                yy=y-11+round(dy*size/30)
                self.rect(x+dx-1,yy-2,3,5,'rose')
                self.rect(x+dx-2,yy-1,5,3,'rose')
                self.rect(x+dx,yy,1,1,'brass')

    def picture(self, right, start, z, w, h, flower=False):
        self.wall(right,start,z,w,h,'wood_dark')
        self.wall(right,start+1,z+1,w-2,h-2,'wood_light')
        self.wall(right,start+2,z+2,w-4,h-4,'paper')
        p=lambda a,b:self.p(0,a,b) if right else self.p(a,0,b)
        self.line([p(start+4,z+4),p(start+w-4,z+4)],'glass_dark')
        self.line([p(start+w//2,z+4),p(start+w//2,z+h-4)],'leaf_dark')
        self.line([p(start+w//2,z+6),p(start+4,z+9)],'leaf')
        if flower:
            x,y=p(start+w//2,z+h-5)
            self.rect(x-1,y-1,3,3,'rose')
            self.rect(x,y,1,1,'brass')
        else:
            self.line([p(start+3,z+6),p(start+w//2,z+10),p(start+w-3,z+6)],'leaf')

    def rug(self, u, v, w, h, center='paper', edge='book_red'):
        self.floor(u,v,w,h,'floor_shade')
        self.floor(u-1,v-1,w,h,edge,0.3)
        self.floor(u,v,w-2,h-2,center,0.5)
        for a in range(u+1,u+w-2,3):
            self.line([self.p(a,v,0.5),self.p(a,v+1,0.5)],'paper')
        for b in range(v+1,v+h-2,3):
            self.line([self.p(u,b,0.5),self.p(u+1,b,0.5)],'paper')

    def book(self,u,v,z,w=7,h=6,c='book_blue'):
        self.box(u,v,w,h,z,1,c,'wood_dark',c)
        self.box(u,v,w-1,h-1,z+1,1,'paper','base','paper')
        self.floor(u,v,w,h,c,z+2)
        self.line([self.p(u+1,v+1,z+2),self.p(u+w-2,v+1,z+2)],'glass_light')

    def mug(self,u,v,z,c='paper'):
        self.box(u,v,4,4,z,4,c,'base',c)
        self.floor(u+1,v+1,2,2,'wood_dark',z+4)
        x,y=self.p(u+4,v+2,z+2)
        self.line([(x,y),(x-2,y),(x-2,y+2),(x,y+2)],c)

    def opening(self, right, start, width, bottom, height, curtains=False, frosted=False):
        """Window on either wall; it is part of each room's composition."""
        p=lambda v,z:self.p(0,v,z) if right else self.p(v,0,z)
        for inset,color in [(-3,'wood_shade'),(-2,'wood_light'),(0,'glass')]:
            self.wall(right,start+inset,bottom+inset,width-2*inset,height-2*inset,color)
        if not frosted:
            self.polygon([p(start,bottom+10),p(start+7,bottom+15),p(start+width//2,bottom+12),p(start+width-5,bottom+16),p(start+width,bottom+10),p(start+width,bottom),p(start,bottom)],'glass_dark')
            self.polygon([p(start,bottom+3),p(start+width//3,bottom+8),p(start+width//2,bottom+4),p(start+width,bottom+8),p(start+width,bottom),p(start,bottom)],'leaf')
        self.wall(right,start+width//2,bottom,2,height,'wood_light')
        self.wall(right,start,bottom+height//2,width,1,'paper')
        self.wall(right,start+2,bottom+height-3,width-4,1,'glass_light')
        if frosted:
            for v in range(start+3,start+width-2,4):
                self.wall(right,v,bottom+2,1,height-4,'glass_light')
        if right:self.box(0,start-3,5,width+6,bottom-5,2,'paper','wood_dark','wood')
        else:self.box(start-3,0,width+6,5,bottom-5,2,'paper','wood_dark','wood')
        if curtains:
            for v in [start-5,start+width+1]:
                self.wall(right,v,bottom-6,5,height+12,'curtain')
                self.wall(right,v+1,bottom-4,2,height+9,'curtain_light')
                self.wall(right,v+4,bottom-3,1,height+8,'curtain_dark')
                self.wall(right,v,bottom+2,5,2,'brass')
            self.wall(right,start-6,bottom+height+6,width+13,1,'wood_dark')

    def smooth_walls(self, lower=0):
        """Plaster and wainscot are drawn without the study's repeated panels."""
        for side,c in [(False,'wall_side'),(True,'wall')]:
            self.wall(side,1,lower,58,71-lower,c)
            self.wall(side,1,lower,58,1,'base')

    def parquet(self, color_a='floor_light', color_b='floor', width=5):
        self.floor(0,0,60,60,color_a)
        for u in range(0,60,width):
            for v in range(0,60,15):
                self.floor(u,v,width,15,color_a if (u//width+v//15)%3 else color_b)
            self.line([self.p(u,0),self.p(u,60)],'grout')
            for v in range(8+(u//width%2)*8,60,16):
                self.line([self.p(u,v),self.p(min(u+width,60),v)],'grout')

    def plan_shape(self,u,v,w,h,z,cut,color):
        self.polygon([self.p(u+cut,v,z),self.p(u+w-cut,v,z),self.p(u+w,v+cut,z),self.p(u+w,v+h-cut,z),self.p(u+w-cut,v+h,z),self.p(u+cut,v+h,z),self.p(u,v+h-cut,z),self.p(u,v+cut,z)],color)

    def finish(self, cat, name, output):
        rgba=self.image.convert('RGBA')
        if self.cat_position is not None:
            x,y=self.cat_position
            shadow=Image.new('RGBA',(WIDTH,HEIGHT))
            sd=ImageDraw.Draw(shadow)
            sd.polygon([(x+1,y+23),(x+7,y+20),(x+29,y+20),(x+35,y+23),(x+28,y+28),(x+9,y+28)],fill=self.c[self.cat_shadow])
            rgba=Image.alpha_composite(rgba,shadow)
            rgba.alpha_composite(cat,self.cat_position)
        self.image=rgba.convert('RGB')
        output.mkdir(parents=True,exist_ok=True)
        self.image.save(output/(name+'.png'))
        pixels=self.image
        active,rectangles={},[]
        for y in range(HEIGHT):
            row={};x=0
            while x<WIDTH:
                rgb=pixels.getpixel((x,y));end=x+1
                while end<WIDTH and pixels.getpixel((end,y))==rgb:end+=1
                key=(x,end-x,rgb)
                if key in active:
                    item=active.pop(key);item[3]+=1
                else:
                    item=[x,y,end-x,1,rgb]
                row[key]=item;x=end
            rectangles.extend(active.values());active=row
        rectangles.extend(active.values())
        svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT}" shape-rendering="crispEdges"><g id="{name}" data-grid="288x320" data-axis="2:1">'
        for x,y,w,h,rgb in rectangles:
            svg+=f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#{rgb[0]:02X}{rgb[1]:02X}{rgb[2]:02X}"/>'
        svg+='</g></svg>'
        (output/(name+'.svg')).write_text(svg,encoding='utf-8')
        return {'name':name,'rectangles':len(rectangles),'canvas':[WIDTH,HEIGHT],'catPosition':list(self.cat_position) if self.cat_position else None,'palette':self.c}



def generate(palette, cat_source, assets, room_key):
    if room_key in ['bedroom','kitchen']:
        # Latest user instruction: reuse the supplied reference, preserve the bed.
        import runpy
        runpy.run_path(str(Path(__file__).with_name(f'import-{room_key}-reference.py')),run_name='__main__')
        return
    cat=Image.open(cat_source).convert('RGBA')
    assert cat.size==(34,28)
    import runpy
    layouts=runpy.run_path(str(Path(__file__).with_name('room-layouts.py')))
    names={'bedroom':'room-bedroom','kitchen':'room-kitchen','bathroom':'room-bathroom','livingroom':'room-living'}
    room=layouts[room_key](Room,palette)
    report=room.finish(cat,names[room_key],assets)
    evidence=Path(__file__).resolve().parents[1]/'five-rooms-verification'
    evidence.mkdir(exist_ok=True)
    report_file=evidence/'generated-scenes.json'
    previous=json.loads(report_file.read_text(encoding='utf-8')) if report_file.exists() else []
    reports=[item for item in previous if item['name']!=report['name']]+[report]
    report_file.write_text(json.dumps(reports,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print('Single room:', report['name'], 'native grid:', WIDTH, HEIGHT)


if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser(description='Generate exactly one room.')
    parser.add_argument('--room',required=True,choices=['bedroom','kitchen','bathroom','livingroom'])
    args=parser.parse_args()
    root=Path(__file__).resolve().parents[1]
    palette=json.loads((root/'theme-sunlit.json').read_text(encoding='utf-8'))['room']
    generate(palette,root/'references/user-quality-target/cat-2.png',root/'assets',args.room)
