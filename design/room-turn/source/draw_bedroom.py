"""Authored isometric pixel bedroom, with independently painted sprite layers.

The renderer never opens a reference picture. Native square pixels, discrete
colours, intentional wood/fabric clusters; no smoothing or pixelation filter.
"""
from pathlib import Path
from math import sin,cos,pi
from PIL import Image,ImageDraw,ImageFont
import hashlib,json

OUT=Path(__file__).resolve().parent.parent
W,H=320,352
P={
 'quilt0':'#422469','quilt1':'#783ED1','quilt2':'#AB68F5','quilt3':'#DCA5FF','quilt4':'#F6DFFF','quilt5':'#FFFAFF',
 'paper':'#FAE7BC','paperLight':'#FFF2D2','ground':'#E8CC92',
 'ink':'#29243B','edge':'#4A2935','deep':'#4A2935',
 'wood0':'#542B2E','wood1':'#8D422A','wood2':'#C37430',
 'wood3':'#E8A447','wood4':'#FFD27F','wood5':'#FFF0BE',
 'wall0':'#7960AC','wall1':'#B297DC','wall2':'#D6BEF2','wall3':'#F2E6FF',
 'floor0':'#8E583D','floor1':'#BA824C','floor2':'#DCA86D',
 'floor3':'#F3CB91','floor4':'#FFEAC6','sun':'#F9DFAB',
 'shadow':'#A28D61','contact':'#72674B',
 'green0':'#294B43','green1':'#34724E','green2':'#5F9F43',
 'green3':'#8CC653','green4':'#B7DD79','green5':'#E1EDA8',
 'linen0':'#8C86AA','linen1':'#D4C7E6','linen2':'#F5E7DA',
 'linen3':'#FFF6EA','linen4':'#FFFFFF',
 'blue0':'#283F67','blue1':'#3E6C9B','blue2':'#659FD0',
 'blue3':'#A9D8ED','blue4':'#E4F4EA',
 'clay0':'#7A3C32','clay1':'#B85A3B','clay2':'#DF8852',
 'clay3':'#F5B574','clay4':'#FFD9A0',
 'gold0':'#876032','gold1':'#BF8B30','gold2':'#EDBE4A',
 'gold3':'#FFDF7C','gold4':'#FFF1B3',
 'bookRed':'#DA4371','bookBlue':'#3985D5','bookGreen':'#60A23C',
 'cat0':'#946640','cat1':'#C79258','cat2':'#E9BC80','cat3':'#F9DCA5',
}
im=Image.new('RGBA',(W,H),(0,0,0,0))
d=ImageDraw.Draw(im)


def co(c):return P.get(c,c)
def p(u,v,z=0):return 160+(v-u)*1.55,180+(u+v)*.775-z*1.6
def poly(pts,c):d.polygon([(round(x),round(y)) for x,y in pts],fill=co(c))
def line(pts,c,width=1):d.line([(round(x),round(y)) for x,y in pts],fill=co(c),width=width)
def rect(x,y,w,h,c):d.rectangle((round(x),round(y),round(x+w-1),round(y+h-1)),fill=co(c))
def wp(pts,c):poly([p(*q) for q in pts],c)
def wl(pts,c,width=1):line([p(*q) for q in pts],c,width)
def plane(u,v,w,h,z,c):wp([(u,v,z),(u+w,v,z),(u+w,v+h,z),(u,v+h,z)],c)
def fu(u,v,z,w,h,c):wp([(u,v,z),(u,v+w,z),(u,v+w,z+h),(u,v,z+h)],c)
def fv(u,v,z,w,h,c):wp([(u,v,z),(u+w,v,z),(u+w,v,z+h),(u,v,z+h)],c)


def box(u,v,w,h,z,t,top='wood3',left='wood0',right='wood2',outline=True):
    fu(u+w,v,z,h,t,left)
    fv(u,v+h,z,w,t,right)
    plane(u,v,w,h,z+t,top)
    if outline:
        wl([(u+w,v,z),(u+w,v+h,z),(u,v+h,z)],'edge')
        wl([(u+w,v,z),(u+w,v,z+t),(u,v,z+t)],'edge')
        wl([(u+w,v+h,z),(u+w,v+h,z+t),(u,v+h,z+t)],'edge')
        wl([(u+w,v,z+t),(u+w,v+h,z+t),(u,v+h,z+t)],'wood4')


def wall(right,a,z,w,h,c):
    (fu if right else fv)(0 if right else a,a if right else 0,z,w,h,c)


def wallp(right,a,z):return p(0,a,z) if right else p(a,0,z)
def wallpoly(right,pts,c):poly([wallp(right,*q) for q in pts],c)
def wallline(right,pts,c,width=1):line([wallp(right,*q) for q in pts],c,width)


def grain_face(kind,constant,a,z,length,height=0):
    """A few long, tapering grain clusters, designed in each object's plane."""
    def q(aa,zz):return (constant,aa,zz) if kind=='u' else (aa,constant,zz)
    wl([q(a,z),q(a+length*.28,z+.32),q(a+length*.62,z+.2),q(a+length,z)],'wood1')
    wl([q(a+.7,z+.65),q(a+length*.5,z+.8),q(a+length-.7,z+.55)],'wood3')
    if height:
        wl([q(a+length*.2,z+height),q(a+length*.45,z+height+.2),q(a+length*.7,z+height)],'wood3')


def cluster_map(kind,constant,a,z,dx,dz,rows,palette):
    """Authored colour index clusters, placed in a furniture material plane."""
    for row,values in enumerate(rows):
        for col,ch in enumerate(values):
            if ch=='.':continue
            aa,zz=a+col*dx,z-row*dz
            (fu if kind=='u' else fv)(constant if kind=='u' else aa,
                aa if kind=='u' else constant,zz,dx,dz,palette[ch])


def shell():
    wp([(0,81,-4),(80,81,-4),(80,0,-4),(82,0,-4),(82,82,-4),(0,82,-4)],'ground')
    # Two equal walls, square floor and one coherent 2:1 camera.
    wp([(80,0,0),(80,0,73),(0,0,73),(0,80,73),(0,80,0)],'ink')
    fv(0,0,0,80,72,'wall1');fu(0,0,0,80,72,'wall2')
    wall(False,0,39,80,30,'wall2');wall(True,0,39,80,30,'wall3')
    # Timber-panelled lower wall: colour families and inset shadows vary by face.
    for side in [False,True]:
        wall(side,0,0,80,26,'deep')
        for i in range(10):
            a=i*8
            wall(side,a+.7,1,6.6,24,'wood1' if not side else 'wood2')
            wall(side,a+1.2,2,1,22,'wood3')
            wallline(side,[(a+4.6,6),(a+4,12),(a+4.5,18)],'wood0')
            if i in [2,6,8]:wall(side,a+3.4,15,1.5,2,'wood3')
        wall(side,0,25,80,2.3,'wood3')
        wall(side,0,27.3,80,.7,'wood5')
        wall(side,0,0,80,2,'wood0')
    for side,positions in [(False,[0,37,78]),(True,[0,77])]:
        for a in positions:
            wall(side,a,28,2,42,'wood1')
            wall(side,a+.2,29,.6,40,'wood4')
    # Floorboards contain selected wood-grain clusters rather than uniform dots.
    for row in range(10):
        u=row*8
        plane(u,0,8,80,0,['floor2','floor3','floor2','floor4'][row%4])
        wl([(u,0,.02),(u,80,.02)],'floor0')
        for v in range(7+(row%3)*11,80,32):
            wl([(u+.4,v,.02),(u+7.7,v,.02)],'floor0')
            wl([(u+1,v+.6,.02),(u+7,v+.6,.02)],'floor4')
        for v,du,ll in [(12+(row*13)%39,2.5,7),(49+(row*7)%20,5.3,5)]:
            wl([(u+du,v,.03),(u+du-.35,v+ll*.4,.03),(u+du,v+ll,.03)],'floor1')
            wl([(u+du+1,v+1,.03),(u+du+.7,v+ll*.7,.03)],'floor4')
    for a,b in [(25,35),(38,50)]:
        wp([(6,a,.1),(6,b,.1),(35,b-3,.1),(35,a-3,.1)],'sun')
    fu(80,0,-4,80,4,'wood0');fv(0,80,-4,80,4,'wood1')
    wl([(80,0,-4),(80,80,-4),(0,80,-4)],'ink',2)
    wl([(80,0,.1),(80,80,.1),(0,80,.1)],'wood4')
    # Heavy architectural edges use dark brown; textiles get different edge colours.
    for side in [False,True]:wall(side,0,70,80,2,'wood2')
    wl([(80,0,73),(0,0,73),(0,80,73)],'ink',2)
    wl([(79,0,71.3),(0,0,71.3),(0,79,71.3)],'wood5')
    wl([(80,0,0),(80,0,71)],'ink',2)
    wl([(0,80,0),(0,80,71)],'ink',2)
    wl([(0,0,28),(0,0,70)],'wood0')


def window():
    a,z,w,h=25,35,30,29
    wall(True,a-2,z-2,w+4,h+4,'edge')
    wall(True,a-1,z-1,w+2,h+2,'wood3')
    wall(True,a,z,w,h,'blue0')
    wall(True,a+1,z+1,w-2,h-2,'blue1')
    wall(True,a+1,z+14,w-2,h-15,'blue2')
    wall(True,a+1,z+23,w-2,h-24,'blue3')
    wallpoly(True,[(a+1,z+9),(a+5,z+13),(a+10,z+10),(a+16,z+14),
                   (a+22,z+12),(a+29,z+16),(a+29,z+1),(a+1,z+1)],'green3')
    wallpoly(True,[(a+1,z+4),(a+7,z+7),(a+12,z+5),(a+20,z+9),
                   (a+25,z+8),(a+29,z+11),(a+29,z+1),(a+1,z+1)],'green1')
    for aa,zz in [(a+5,z+18),(a+21,z+21)]:
        wallline(True,[(aa,zz),(aa+2,zz),(aa+3,zz+2)],'blue4')
    wall(True,a+w/2-.7,z,1.4,h,'wood0')
    wall(True,a+w/2-.7,z,.5,h,'wood5')
    wall(True,a,z+13,w,1.1,'wood3');wall(True,a,z+13,w,.4,'wood5')
    # Linen curtains: small irregular hems, grouped warm and cool folds.
    for aa in [a-5,a+w-1]:
        pts=[(aa,z+h+1),(aa+5,z+h+1),(aa+4.2,z+16),
             (aa+2.8,z+12),(aa+4.5,z-1),(aa+1,z-2),(aa-.3,z)]
        wallpoly(True,pts,'linen0')
        wallpoly(True,[(aa+1,z+h),(aa+4,z+h),(aa+3,z+16),
                       (aa+1.6,z+12),(aa+3,z),(aa+1,z-.5)],'linen3')
        wallline(True,[(aa+2.6,z+26),(aa+2,z+18)],'linen1')
        wall(True,aa+.2,z+11,3.8,1.1,'clay1')
        wall(True,aa+.6,z+11.3,2.8,.5,'clay3')
    wallline(True,[(a-6,z+h+2),(a+w+5,z+h+2)],'edge',2)
    wallline(True,[(a-5,z+h+2.5),(a+w+4,z+h+2.5)],'wood4')
    box(0,a-2,3.5,w+4,z-4,1.3,'wood4','wood0','wood2')


def wall_picture():
    a,z,w,h=53,43,16,16
    wall(False,a,z,w,h,'edge')
    wall(False,a+.8,z+.8,w-1.6,h-1.6,'wood3')
    wall(False,a+2,z+2,w-4,h-4,'linen1')
    wall(False,a+3,z+3,w-6,h-6,'blue1')
    wall(False,a+3,z+9,w-6,4,'blue2')
    wallpoly(False,[(a+3,z+3),(a+3,z+7),(a+6,z+10),
                    (a+9,z+6),(a+12,z+9),(a+13,z+7),(a+13,z+3)],'green0')
    wallpoly(False,[(a+3,z+3),(a+3,z+5),(a+8,z+6),(a+13,z+4),(a+13,z+3)],'green2')
    wall(False,a+9,z+10,2,2,'gold3')
    wallline(False,[(a+.6,z+h-.6),(a+w-.6,z+h-.6)],'wood5')


def bookcase():
    # A small left-wall book shelf, supported by two brackets.
    a,z,w,h=11,43,20,17
    wall(False,a,z,w,h,'edge')
    wall(False,a+1,z+1,w-2,h-2,'wood0')
    for zz in [z+1,z+8,z+15.7]:
        wall(False,a+.6,zz,w-1.2,1.1,'wood3')
        wallline(False,[(a+1,zz+1),(a+w-1,zz+1)],'wood5')
    for aa,zz,ww,hh,c in [(12.5,52,1.5,6,'bookBlue'),(14.3,52,2,5,'bookRed'),
        (16.8,52,1.2,5.5,'linen1'),(18.5,52,1.6,6,'bookGreen'),
        (22.5,52,2,4.4,'wood4'),(13,45,2,5,'bookGreen'),
        (15.6,45,1.5,5.6,'bookBlue'),(18,45,1.6,4.8,'bookRed')]:
        wall(False,aa,zz,ww,hh,c)
        wall(False,aa+.2,zz+1,ww-.3,.5,'linen2')
    wall(False,23,45,5.5,1.3,'linen1');wall(False,23,46.4,5.5,1.5,'green2')
    for aa in [a+2,a+w-3]:
        wallpoly(False,[(aa,z),(aa,z-3),(aa+1.5,z)],'wood0')


def bed():
    u,v,w,length=45,5,29,46
    plane(u+1,v+1,w,length+1,.2,'shadow')
    plane(u+1,v+2,w-1,length-1,.3,'contact')
    for uu,vv in [(u,v+1),(u+w-2,v+1),(u,v+length-2),(u+w-2,v+length-2)]:
        box(uu,vv,2,2,0,6,'wood3','edge','wood1')
    box(u-.8,v,w+1.6,length,4.2,5.3,'wood3','wood0','wood1')
    # Individually shaped headboard: broad timber panel, chamfered posts and rail.
    prof=[(u-1,7),(u+w+1,7),(u+w+1,24),(u+w-2,27),
          (u+w-7,28.5),(u+7,28.5),(u+2,27),(u-1,24)]
    wp([(aa,v-1.2,zz) for aa,zz in prof],'edge')
    wp([(aa,v+.2,zz-.6) for aa,zz in prof],'wood2')
    wl([(aa,v+.25,zz-.6) for aa,zz in prof[2:]],'wood5')
    fv(u+2,v+.3,12,w-4,11,'wood0')
    fv(u+3,v+.35,13,w-6,9,'wood3')
    for aa,zz,ll in [(u+4,16,8),(u+13,18,9),(u+10,14.5,6)]:
        grain_face('v',v+.4,aa,zz,ll)
    for uu in [u-1,u+w-1]:box(uu,v-1.4,2.2,2.8,3,24,'wood4','edge','wood1')
    box(u+.6,v+1.1,w-1.2,length-1.8,9.5,4.1,'linen2','linen0','linen1',False)
    plane(u+1,v+1.4,w-2,length-2.1,13.7,'linen3')
    # Flat padded pillows: cut corners, contact clusters, short cool seams.
    for aa,bb,ww,hh in [(u+1.7,v+2,11.4,8),(u+15,v+2.4,11.6,7.7)]:
        shape=[(aa,bb+1),(aa+1,bb),(aa+ww-1,bb),(aa+ww,bb+1.3),
               (aa+ww-.5,bb+hh-1),(aa+ww-1.4,bb+hh),(aa+1,bb+hh),(aa,bb+hh-1)]
        wp([(a,b,14.3) for a,b in shape],'linen0')
        wp([(a-.2,b-.3,15.7) for a,b in shape],'linen2')
        wp([(aa+.6,bb+.6,16.1),(aa+ww-1.2,bb+.6,16.1),
            (aa+ww-1,bb+hh-2.2,16.1),(aa+1.1,bb+hh-1.6,16.1)],'linen3')
        plane(aa+2,bb+1.1,ww-5,1.1,16.2,'linen4')
        wl([(aa+ww-2.5,bb+hh-3,16.3),(aa+ww-2,bb+hh-1.7,16.3)],'linen1')
    # The quilt is made flat. Authored patchwork gives the cloth inner structure.
    qa,qb,qv0,qv1=u+.2,u+w-.2,v+12,v+length+.3
    fu(qb,qv0,7.6,qv1-qv0,6.6,'quilt0')
    fv(qa,qv1,7.8,qb-qa,6.4,'quilt0')
    plane(qa,qv0,qb-qa,qv1-qv0,14.3,'quilt1')
    plane(qa+.7,qv0+.5,qb-qa-1.4,qv1-qv0-1,14.4,'quilt2')
    plane(qa+.7,qv0+.5,1.6,qv1-qv0-1,14.45,'quilt3')
    # Each patch is a few deliberate polygon clusters, not a smooth face shader.
    patches=[(qa+2.5,qv0+3,10.8,8.5,'quilt3'),(qa+14.4,qv0+3,10.8,8.5,'linen1'),
             (qa+2.5,qv0+12.8,10.8,8.5,'quilt1'),(qa+14.4,qv0+12.8,10.8,8.5,'quilt3'),
             (qa+2.5,qv0+22.5,10.8,8.5,'linen1'),(qa+14.4,qv0+22.5,10.8,8.5,'quilt1')]
    for a,b,ww,hh,c in patches:
        plane(a,b,ww,hh,14.5,c)
        bright='quilt4' if c.startswith('quilt') else 'linen2'
        dark='quilt2' if c!='quilt1' else 'quilt0'
        wp([(a+.7,b+.7,14.55),(a+3.6,b+.7,14.55),(a+4.5,b+1.5,14.55),
            (a+ww-1,b+1.5,14.55),(a+ww-1,b+2.1,14.55),(a+.7,b+2.1,14.55)],bright)
        wl([(a+1,b+hh-1,14.6),(a+ww-2,b+hh-1,14.6)],dark if c.startswith('quilt') else 'linen0')
        # Tiny sewn diamond or cross, a cloth pattern rather than a plant prop.
        if c in ['quilt1','linen1']:
            tone='quilt3' if c=='quilt1' else 'quilt2'
            wp([(a+ww/2,b+hh/2-1.5,14.6),(a+ww/2+1.4,b+hh/2,14.6),
                (a+ww/2,b+hh/2+1.5,14.6),(a+ww/2-1.4,b+hh/2,14.6)],tone)
        # Thread clusters are grouped at two corners, not scattered over the cloth.
        lo='quilt2' if c.startswith('quilt') else 'linen0'
        hi='quilt4' if c.startswith('quilt') else 'linen2'
        for aa,bb,ss,tt,tone in [(a+1.4,b+2.9,1.5,.6,hi),
                                 (a+2.9,b+3.5,.8,.5,hi),
                                 (a+ww-3.5,b+hh-2.4,1.4,.5,lo),
                                 (a+ww-2.4,b+hh-2.9,.7,.5,lo)]:
            plane(aa,bb,ss,tt,14.65,tone)
    plane(qa+.4,qv0-.5,qb-qa-.8,2.5,14.7,'linen2')
    wl([(qa+.5,qv0+2,14.75),(qb-.5,qv0+2,14.75)],'linen0')
    for b in [qv0+3,qv0+11,qv0+20,qv0+29]:
        fu(qb+.02,b,8.7,1,4.3,'quilt1')
        fu(qb+.03,b+.4,9.1,.3,3.6,'quilt3')
    wl([(qb,qv0,7.6),(qb,qv1,7.6),(qa,qv1,7.6)],'quilt0')
    # Low foot rail leaves both feet visible; no square full-height footboard.
    box(u-.8,v+length,w+1.6,1.8,3.4,5.2,'wood4','edge','wood2')
    fv(u+.8,v+length+1.85,4.4,w-1.6,2.2,'wood3')
    grain_face('v',v+length+1.9,u+3,5.3,9)
    grain_face('v',v+length+1.9,u+16,5.3,7)


def lamp(u,v,z):
    x,y=p(u,v,z)
    d.ellipse((round(x-5),round(y-1),round(x+5),round(y+2)),fill=co('deep'))
    d.ellipse((round(x-4),round(y-2),round(x+4),round(y)),fill=co('gold1'))
    line([(x,y-1),(x,y-9)],'gold0',2)
    line([(x-1,y-1),(x-1,y-8)],'gold3')
    poly([(x-4,y-17),(x+3,y-17),(x+6,y-10),(x+5,y-7),
          (x-5,y-7),(x-6,y-10)],'edge')
    poly([(x-3,y-16),(x+2,y-16),(x+5,y-10),(x+4,y-9),
          (x-4,y-9),(x-5,y-10)],'gold2')
    poly([(x-2,y-15),(x,y-15),(x+1,y-10),(x-3,y-10)],'gold4')
    line([(x-4,y-8),(x+4,y-8)],'gold0')


def nightstand():
    u,v,w,h=30,3,11,12
    plane(u+.6,v+.6,w+.6,h+.8,.2,'shadow')
    box(u,v,w,h,1.5,17,'wood4','wood0','wood2')
    fv(u+1,v+h+.03,9,w-2,7,'edge')
    fv(u+1.6,v+h+.07,9.7,w-3.2,5.5,'wood3')
    wl([(u+1.8,v+h+.1,15),(u+w-1.8,v+h+.1,15)],'wood4')
    fv(u+4.8,v+h+.13,12.4,1.7,.7,'deep')
    fv(u+5.1,v+h+.14,12.7,1.1,.3,'gold2')
    fv(u+1,v+h+.04,3.1,w-2,4.4,'deep')
    fv(u+1.6,v+h+.08,3.3,w-3.2,.6,'wood3')
    box(u-.4,v-.4,w+.8,h+.8,18.5,1,'wood4','edge','wood2')
    lamp(u+5.5,v+5,19.7)


def writing_table():
    u,v,w,h=2,22,12,35
    plane(u+1,v+1,w+3,h+1,.1,'shadow')
    for uu,vv in [(u+.7,v+.7),(u+9,v+.7),(u+.7,v+32),(u+9,v+32)]:
        box(uu,vv,1.6,1.6,0,20.5,'wood3','edge','wood1')
    box(u,v,w,h,20.5,2,'wood3','wood0','wood2')
    # Two warm board surfaces, carefully placed grain and sunlit patches.
    plane(u+.5,v+.6,5.2,h-1.2,22.6,'wood4')
    plane(u+6.2,v+.6,5.1,h-1.2,22.6,'wood3')
    for uu,vv,ll in [(u+2,v+4,7),(u+4,v+17,8),(u+8.5,v+9,6),(u+8,v+25,6)]:
        wl([(uu,vv,22.7),(uu-.3,vv+ll*.4,22.7),(uu,vv+ll,22.7)],'wood2')
        wl([(uu+.7,vv+.7,22.7),(uu+.5,vv+ll*.6,22.7)],'wood5')
    # One drawer supported beneath the top, in the exposed front face.
    fu(u+w+.03,v+2,13,11,6,'wood0')
    fu(u+w+.07,v+2.6,13.7,9.8,4.6,'wood3')
    fu(u+w+.1,v+6.3,15.7,2.3,.7,'deep')
    # Open book: pages, spine, short text lines, a red bookmark.
    a,b,z=u+2.5,v+19,22.8
    plane(a-.2,b-.3,7.4,9.2,z,'wood0')
    wp([(a,b,z+.4),(a+3.3,b+.4,z+.8),(a+3.5,b+8.5,z+.8),(a,b+8.5,z+.4)],'linen2')
    wp([(a+3.3,b+.4,z+.8),(a+7,b,z+.4),(a+7,b+8.5,z+.4),(a+3.5,b+8.5,z+.8)],'linen3')
    wl([(a+3.3,b+.6,z+1),(a+3.5,b+8.2,z+1)],'linen0')
    for t in [1.7,3.3,4.9,6.5]:
        wl([(a+.6,b+t,z+1),(a+2.5,b+t+.2,z+1)],'linen1')
        wl([(a+4.3,b+t+.2,z+1),(a+6.3,b+t,z+1)],'linen1')
    wl([(a+5.5,b+6.5,z+1),(a+5.5,b+9.5,z+.5)],'bookRed')
    # A ceramic cup with separate rim, hollow, handle and reflection.
    x,y=p(u+6.5,v+8,22.8)
    poly([(x-3,y-6),(x+3,y-6),(x+3,y-1),(x+1,y+1),(x-2,y)],'blue0')
    poly([(x-2,y-5),(x+2,y-5),(x+2,y-1),(x-1,y)],'blue2')
    line([(x-2,y-4),(x-2,y-2)],'blue4')
    d.ellipse((round(x-3),round(y-7),round(x+3),round(y-4)),fill=co('linen1'))
    line([(x-1,y-6),(x+1,y-6)],'deep')
    line([(x+3,y-5),(x+5,y-5),(x+5,y-2),(x+3,y-1)],'blue1')


def wardrobe():
    u,v,w,h=4,63,16,13
    plane(u+.6,v+1,w+1.2,h+1.2,.2,'shadow')
    for uu,vv in [(u+.5,v+.6),(u+13,v+.6),(u+.5,v+10),(u+13,v+10)]:
        box(uu,vv,2,2,0,5,'wood3','edge','wood1')
    box(u,v,w,h,3,38,'wood3','wood0','wood2')
    # Inset door panels on the exposed u face, each has its own clustered grain.
    for a in [v+1,v+7]:
        fu(u+w+.03,a,7,5.1,30,'edge')
        fu(u+w+.06,a+.5,7.7,4.1,28.5,'wood3')
        fu(u+w+.09,a+1,21.7,3.1,12.7,'wood1')
        fu(u+w+.12,a+1.35,22.4,2.4,11.3,'wood2')
        fu(u+w+.09,a+1,10.1,3.1,8.4,'wood0')
        fu(u+w+.12,a+1.35,10.8,2.4,7,'wood2')
        grain_face('u',u+w+.15,a+1.5,14.2,1.8)
        wl([(u+w+.16,a+2.4,25),(u+w+.16,a+2,29),(u+w+.16,a+2.4,32)],'wood3')
        cluster_map('u',u+w+.17,a+1.4,32.5,.6,1.1,
            ['hh..','hh..','h...','h.k.','..kk','...k','h...','hh..','h...'],
            {'h':'wood3','k':'wood1'})
    for a in [v+5.7,v+7.3]:
        fu(u+w+.2,a,20,.9,1.6,'gold0')
        fu(u+w+.21,a+.1,20.7,.55,.6,'gold3')
    # The end panel has a broad lit rim and fewer grains, avoiding equal detail.
    fv(u+1,v+h+.03,7,w-2,30,'wood0')
    fv(u+2,v+h+.07,8,w-4,28,'wood1')
    fv(u+3,v+h+.1,9,w-6,26,'wood2')
    cluster_map('v',v+h+.13,u+3.2,33,.8,1.25,[
        'hh..........','h.......m...','hh......m...',
        'h...........', 'h....m......','.....mm.....',
        '....m.km....','....m.km....','.....mm.....',
        'h...........','h...........','hh..........',
        'h.......m...','........m...','........m...',
        'h...........','hh..........','hhh.........',
    ],{'h':'wood3','m':'wood1','k':'wood0'})
    grain_face('v',v+h+.15,u+4,16.5,6,13)
    box(u-.6,v-.6,w+1.2,h+1.2,40.8,2,'wood4','edge','wood2')
    for aa,bb,ww,hh,c in [(u+1,v+2,4,1,'wood5'),(u+2,v+3,2,1,'wood5'),
                         (u+9,v+7,3,1.3,'wood3'),(u+11,v+8.2,2,.7,'wood3')]:
        plane(aa,bb,ww,hh,42.85,c)
    wl([(u+.8,v+.8,42.8),(u+10,v+.8,42.8)],'wood5')
    wl([(u+5,v+8,42.8),(u+11,v+8.2,42.8)],'wood3')


def stool():
    u,v=23,45
    plane(u-.1,v,8,8,.1,'shadow')
    for uu,vv in [(u,v),(u+5,v),(u,v+5),(u+5,v+5)]:
        box(uu,vv,1.3,1.3,0,10,'wood3','edge','wood1')
    box(u-1,v-1,8,8,10,2,'wood3','edge','wood2')
    plane(u-.4,v-.4,6.8,6.8,12.1,'wood4')
    wl([(u+1,v+1,12.2),(u+1,v+4,12.2)],'wood3')
    wl([(u+4,v+.5,12.2),(u+4,v+4.5,12.2)],'wood3')


def rug():
    shape=[(39,41),(42,39),(66,39),(69,42),(69,67),(66,69),(42,69),(39,66)]
    wp([(u+.7,v+.7,.12) for u,v in shape],'shadow')
    wp([(u,v,.25) for u,v in shape],'clay0')
    wp([(54+(u-54)*.95,54+(v-54)*.95,.3) for u,v in shape],'clay2')
    wp([(54+(u-54)*.83,54+(v-54)*.83,.35) for u,v in shape],'linen1')
    wp([(54+(u-54)*.76,54+(v-54)*.76,.4) for u,v in shape],'clay1')
    wp([(54,45,.45),(63,54,.45),(54,63,.45),(45,54,.45)],'gold1')
    wp([(54,48,.5),(60,54,.5),(54,60,.5),(48,54,.5)],'linen2')
    wp([(54,51,.55),(57,54,.55),(54,57,.55),(51,54,.55)],'clay3')
    for a,b in [(44,44),(64,44),(44,64),(64,64)]:
        plane(a-1.1,b-.3,2.2,.6,.6,'linen2')
        plane(a-.3,b-1.1,.6,2.2,.6,'linen2')
    for a in range(43,68,4):
        wl([(a,39,.6),(a,37.8,.6)],'linen0')
        wl([(a,69,.6),(a,70.4,.6)],'linen0')


def cat():
    # A grid-authored sprite uses the same square native pixel as the room.
    pattern=[
      '...aa.....aa..............',
      '...aca...acba.............',
      '...cscaaacsba.............',
      '...acccccccba.............',
      '..acbbccbbccba............',
      '..acccccccccba............',
      '..acEccccEccba.aaaaa......',
      '..acEccccEccbaabccccaa....',
      '..acccddcccccbbccbccca...',
      '...bcddNddccbbccbbcccca..',
      '....bddddddbbccccbbcccba.',
      '...acbbbbbbcccccbbcccbba.',
      '..acddcccccccccccbbbccba.',
      '..addddccddddcccccbbbba..',
      '...abdddbddddbbcccccba...',
      '....aaaaaaaaaaaaaaaaa....',
    ]
    colors={'a':'cat0','b':'cat1','c':'cat2','d':'linen3',
            'E':'ink','N':'clay1','s':'clay3'}
    x,y=p(56,62,.7);x=round(x)-12;y=round(y)-13
    d.ellipse((x,y+12,x+26,y+17),fill=co('contact'))
    for row,values in enumerate(pattern):
        for col,value in enumerate(values):
            if value!='.':rect(x+col,y+row,1,1,colors[value])
    # A curled tail rests beside the body, rather than sticking out into space.
    line([(x+22,y+9),(x+24,y+10),(x+24,y+13),(x+22,y+15),
          (x+18,y+15),(x+16,y+14),(x+16,y+12),(x+18,y+11)],'cat0')
    line([(x+22,y+10),(x+23,y+11),(x+23,y+13),(x+21,y+14),
          (x+18,y+14),(x+17,y+13),(x+18,y+12)],'cat2')
    rect(x+4,y+6,1,1,'linen4')
    rect(x+9,y+6,1,1,'linen4')


def draw_scene():
    shell();window();wall_picture();bookcase()
    rug();writing_table();wardrobe();stool();nightstand();bed();cat()


def exports():
    OUT.mkdir(parents=True,exist_ok=True)
    raw=OUT/'isometric-bedroom-native-transparent.png'
    im.save(raw)
    bg=Image.new('RGBA',(W,H),co('paper'));bg.alpha_composite(im)
    rgb=bg.convert('RGB')
    rgb.save(OUT/'isometric-bedroom-native.png')
    rgb.resize((W*3,H*3),Image.Resampling.NEAREST).save(OUT/'isometric-bedroom-preview.png')
    # Phone reading preview: native art centred without fractional resizing.
    phone=Image.new('RGB',(360,424),co('paper'))
    phone.paste(rgb,(20,36))
    phone.save(OUT/'isometric-bedroom-phone.png')
    rgb.convert('L').save(OUT/'isometric-bedroom-values.png')
    # Repaint key objects on fresh transparent layers, then restore the scene.
    global_image=im
    sprites=OUT/'sprites';sprites.mkdir(exist_ok=True)
    manifest={}
    for name,painter in [('bed',bed),('wardrobe',wardrobe),('table',writing_table),('nightstand',nightstand),('cat',cat)]:
        globals()['im']=Image.new('RGBA',(W,H),(0,0,0,0))
        globals()['d']=ImageDraw.Draw(globals()['im'])
        painter()
        bounds=globals()['im'].getbbox()
        layer=globals()['im'].crop(bounds)
        layer.save(sprites/(name+'.png'))
        panel=Image.new('RGBA',layer.size,co('paper'));panel.alpha_composite(layer)
        panel.convert('RGB').resize((layer.width*4,layer.height*4),Image.Resampling.NEAREST).save(sprites/(name+'-detail.png'))
        manifest[name]={'offset':list(bounds[:2]),'size':list(layer.size)}
    globals()['im']=global_image;globals()['d']=ImageDraw.Draw(global_image)
    (sprites/'placement.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
    report={'camera':'isometric 2:1','native_size':[W,H],'floor':[80,80],
      'wall_height':73,'preview_scale':3,'style':'authored clustered pixel sprites',
      'quilt':'flat patchwork','palette_colours':len(im.getcolors())-1,
      'reference_pixels_read':False,'image_api_used':False,'app_modified':False,
      'sha256':hashlib.sha256(raw.read_bytes()).hexdigest()}
    (OUT/'render-info.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(report,indent=2))


if __name__=='__main__':draw_scene();exports()
