"""Bathroom with porcelain curves, tiled wet area and a brass wash stand."""
from math import sin,cos,pi
import pixel_base as b
from pixel_base import p,wp,wl,plane,fu,fv,wall,wallline,wallpoly,box,poly,line,rect,ellipse,shadow,surface_oval

PALETTE={
 'wall1':'#429AAF',
 'wall2':'#91D9E8',
 'wall3':'#D8F7FF',
 'tile0':'#286387',
 'tile1':'#30ADD8',
 'tile2':'#89E5F5',
 'tile3':'#DBF8F8',
 'blue0':'#263B88',
 'blue1':'#1A80DF',
 'blue2':'#3BC8FF',
 'blue3':'#B2F1FF',
 'blue4':'#F4FFFF',
 'linen0':'#748EA9',
 'linen1':'#B6D5EA',
 'linen2':'#E9F3FA',
 'linen3':'#FAFDFF',
 'linen4':'#FFFFFF',
 'floor0':'#5C91AD',
 'floor1':'#8ABCD2',
 'floor2':'#BBE2EB',
 'floor3':'#EBF8F7',
 'floor4':'#FFFFFF',
 'shadow':'#8FAFCA',
 'contact':'#4F6F93',
}

def rounded(u,v,w,h,z,r,c):
    # A segmented silhouette keeps the porcelain curve readable on the native grid.
    pts=[]
    for cx,cy,start in [(u+r,v+r,pi),(u+w-r,v+r,1.5*pi),
                        (u+w-r,v+h-r,0),(u+r,v+h-r,.5*pi)]:
        pts.extend((cx+r*cos(start+i*pi/8),cy+r*sin(start+i*pi/8),z) for i in range(5))
    wp(pts,c)
    return pts

def mirror_and_towels():
    # Arched mirror attached to the wall above the basin, with a brass lip.
    a,z,w,h=13,36,21,27
    shape=[(a,z),(a+w,z),(a+w,z+h-6),(a+w-2,z+h-2),
           (a+w-6,z+h),(a+6,z+h),(a+2,z+h-2),(a,z+h-6)]
    wallpoly(False,shape,'gold0')
    wallpoly(False,[(a+w/2+(aa-a-w/2)*.88,z+h/2+(zz-z-h/2)*.9) for aa,zz in shape],'gold2')
    wallpoly(False,[(a+w/2+(aa-a-w/2)*.79,z+h/2+(zz-z-h/2)*.82) for aa,zz in shape],'blue2')
    wallpoly(False,[(a+3,z+3),(a+8,z+3),(a+w-3,z+h-7),(a+w-3,z+h-3),
                   (a+w-7,z+h-3)],'blue3')
    wallline(False,[(a+4,z+13),(a+4,z+21),(a+6,z+24)],'blue4')
    wall(False,12,34,23,1.7,'gold1');wall(False,12,35.7,23,.6,'gold3')
    # Two folded towels hang from one rail, with warm stripes on cool tile.
    wallline(False,[(49,35),(72,35)],'gold0',2)
    wallline(False,[(49,35.8),(72,35.8)],'gold3')
    for a,w,c in [(51,8,'linen2'),(62,7,'gold2')]:
        wallpoly(False,[(a,35),(a+w,35),(a+w,21),(a+w-1,20.5),(a,21)],'linen0' if c=='linen2' else 'gold0')
        wall(False,a+.6,21.6,w-1.3,13.3,c)
        wall(False,a+1.2,23,w-2.4,.6,'gold1' if c=='linen2' else 'linen3')
        wall(False,a+w-1.9,22,.6,10,'linen1' if c=='linen2' else 'gold3')
    # High frosted window above the bath; privacy is shown instead of a landscape.
    wall(True,46,46,23,18,'wood0');wall(True,46.8,46.8,21.4,16.4,'linen1')
    wall(True,48,48,19,14,'blue2')
    for a,z,w,h in [(49,49,4,3),(55,53,5,2),(61,57,5,3),(49,58,3,2),(60,49,5,2)]:
        wall(True,a,z,w,h,'blue3')
    wall(True,56.8,47,1.2,16,'linen2');wall(True,47,54,21,1,'linen2')
    wall(True,45,44.5,25,1.5,'wood4')
    # Brass tub tap is wall mounted, a clear raised spout with two controls.
    wallline(True,[(52,23),(52,28),(55,28)],'gold0',2)
    wl([(0,55,28),(5,55,28),(5,55,24.5)],'gold0',2)
    wl([(.4,54.7,28.5),(4.6,54.7,28.5)],'gold3')
    for a in [49,58]:
        wall(True,a,25,1.6,1.2,'gold0');wall(True,a+.3,25.5,1,.5,'gold3')
    # Small ledge for shampoo and soap, fixed to the wall with brackets.
    wall(True,16,43,17,1.5,'wood0');wall(True,16,44.5,17,.7,'wood4')
    for a,ww,hh,c in [(18,3,7,'blue1'),(23,3.5,5.5,'gold2'),(28,3,6.5,'linen2')]:
        wall(True,a,45.3,ww,hh,c);wall(True,a+.6,46,ww-1.2,1.5,'linen3')
        wall(True,a+.6,45.3+hh,ww-1.2,1,'wood0')

def vanity():
    u,v,w,h=10,3,23,15
    shadow(u,v,w,h)
    for a,c in [(u,v),(u+w-2,v),(u,v+h-2),(u+w-2,v+h-2)]:box(a,c,1.8,1.8,0,22,'wood3','wood0','wood1')
    box(u+.7,v+.7,w-1.4,h-1.4,4,2,'wood3','wood0','wood1')
    # A folded stack stored beneath the basin has layers and short dark seams.
    for zz,c in [(6.1,'linen1'),(7.8,'linen3'),(9.4,'gold2')]:
        box(u+4,v+4,13,7,zz,1.4,c,'linen0','linen1',False)
        wl([(u+5,v+11.1,zz+.6),(u+15,v+11.1,zz+.6)],'linen0')
    box(u-.5,v-.5,w+1,h+1,21.7,2,'wood4','wood0','wood2')
    # White oval basin with thick rim, cool cavity and visible brass drain.
    surface_oval(u+2,v+.8,19,12,24,'linen0')
    surface_oval(u+2.1,v+.7,18.5,11.5,25.6,'linen4')
    surface_oval(u+4,v+2.2,14.6,8.7,25.7,'blue1')
    surface_oval(u+4.8,v+3.4,13,6.5,25.8,'blue2')
    surface_oval(u+6,v+4.2,10.5,4.5,25.9,'linen1')
    surface_oval(u+11.2,v+6,1.4,1.4,26,'gold0')
    wl([(u+12,v+.3,24),(u+12,v+.3,31),(u+12,v+3,31),(u+12,v+4,29.7)],'gold0',2)
    wl([(u+11.5,v+.3,25),(u+11.5,v+.3,30.5),(u+11.5,v+2.4,30.5)],'gold3')
    plane(u+20,v+9,2.4,3.5,24.2,'blue0');plane(u+20.3,v+9.3,1.8,2.9,24.4,'gold3')

def bath():
    # The long side sits next to the right wall. A blue pool is inset into a thick rim.
    u,v,w,h=4,37,21,38
    shadow(u,v,w,h)
    for a,c in [(u+2,v+3),(u+w-4,v+3),(u+2,v+h-5),(u+w-4,v+h-5)]:
        box(a,c,2,2,0,3,'gold2','gold0','gold1',edge='gold0',hi='gold3')
    # The front apron is a curved extrusion, with broad cool shadow under the rim.
    profile=rounded(u,v,w,h,13.5,6,'linen0')
    lower=[(u+w/2+(a-u-w/2)*.81,v+h/2+(bb-v-h/2)*.9,zz-9) for a,bb,zz in profile]
    for i in range(len(profile)-1):
        a,bb,_=profile[i];c,dd,_=profile[i+1]
        if a+c>u*2+w or bb+dd>v*2+h:
            wp([profile[i],profile[i+1],lower[i+1],lower[i]],'linen1' if a+c>u*2+w else 'linen2')
    rounded(u,v,w,h,14,6,'linen3')
    rounded(u+.8,v+.8,w-1.6,h-1.6,14.6,5.5,'linen4')
    rounded(u+2.6,v+3,w-5.2,h-6,14.7,5,'blue0')
    rounded(u+3.3,v+3.7,w-6.6,h-7.4,14.8,4.5,'blue1')
    rounded(u+4,v+4.4,w-8,h-8.8,14.9,4,'blue2')
    # Discrete water glints follow the surface plane, not the vertical apron.
    for a,c,ww in [(u+5,v+8,6),(u+8,v+15,5.5),(u+5,v+25,4),(u+9,v+30,3.5)]:
        wl([(a,c,15),(a+ww,c,15)],'blue3')
        wl([(a+1,c+.8,15),(a+ww-1,c+.8,15)],'blue3')
    # A bath caddy spans the rim, carrying a soap dish and a folded washcloth.
    box(u-.5,v+23,w+1,5,15.1,1,'wood3','wood0','wood2')
    plane(u+.3,v+23.6,w-.6,3.8,16.2,'wood4')
    for a in [u+3,u+7,u+11,u+15]:wl([(a,v+23.8,16.3),(a,v+27,16.3)],'wood2')
    surface_oval(u+2,v+24,5,2.8,16.4,'linen0');surface_oval(u+2.5,v+24.2,4,2,16.6,'linen3')
    box(u+14,v+23.3,4.5,3.9,16.3,.8,'gold2','gold0','gold1',False)

def toilet():
    u,v=54,6
    shadow(u,v,12,22)
    # Base and short pedestal sit directly below the forward bowl.
    rounded(u+2,v+7,8,13,1,3,'linen0')
    rounded(u+2.6,v+7.8,6.8,11.8,2,2.4,'linen2')
    box(u+3.5,v+8,5,7,2,7,'linen2','linen0','linen1',False)
    # Flush cistern is attached at the back. A flat lid and one gold button.
    box(u+.5,v,11,5,3,17,'linen3','linen0','linen1',hi='linen4',edge='linen0')
    box(u+.1,v-.2,11.8,5.5,20,1.2,'linen4','linen0','linen2',False)
    surface_oval(u+5,v+1.7,1.7,1.3,21.3,'gold1')
    # Forward seat with a legible inner opening, held within the outer bowl.
    surface_oval(u,v+4,12,17,11,'linen0')
    surface_oval(u+.4,v+4.3,11.2,16.2,12.5,'linen4')
    surface_oval(u+2.3,v+6.9,7.4,10.8,12.6,'blue0')
    surface_oval(u+3,v+7.6,6,9.2,12.7,'blue2')
    surface_oval(u+3.5,v+8.2,5,7.8,12.8,'linen1')
    # A holder on the nearby wall, outside the basin's plumbing footprint.
    wall(False,69,17,5,2,'gold0');wall(False,69.7,16,3.6,4.5,'linen3')
    wall(False,70.3,16.5,2.4,.6,'linen0')

def bathmat():
    rounded(35,38,22,23,.2,2.3,'blue0')
    rounded(35.8,38.8,20.4,21.4,.3,2,'blue1')
    rounded(37,40,18,19,.4,1.7,'blue2')
    for v in range(42,59,3):
        wl([(39,v,.5),(53,v,.5)],'blue3')
    for u in range(39,55,3):
        wl([(u,38,.5),(u,37,.5)],'linen1');wl([(u,61,.5),(u,62,.5)],'linen1')

def linen_basket():
    u,v=61,48
    shadow(u,v,10,12)
    box(u,v,10,12,1,10,'wood3','wood1','wood2')
    for z in [3,5,7,9]:
        fu(u+10.1,v+.6,z,10.8,.6,'wood4');fv(u+.6,v+12.1,z,8.8,.6,'wood4')
    for a in [2,5,8]:fv(u+a,v+12.12,1.5,.7,8.6,'wood0')
    rounded(u-.2,v-.2,10.4,12.4,11.2,1.3,'wood0')
    rounded(u+.6,v+.6,8.8,10.8,11.3,1,'linen1')
    # Folded white towel hangs over one side instead of becoming an odd plant prop.
    plane(u+4,v+2,5.7,10.3,11.6,'linen3')
    fv(u+4,v+12.2,5,5.7,6.4,'linen2')
    fv(u+4.6,v+12.25,6,4.5,.6,'blue2')

def main():
    b.reset(PALETTE)
    b.save_room('bathroom','浴室','水蓝 · 奶白 · 黄铜',[mirror_and_towels],
        [('mat',bathmat),('vanity',vanity),('bath',bath),('toilet',toilet),('linen-basket',linen_basket)],
        {'wainscot':'tile','floor':'tile','trim':'tile'})

if __name__=='__main__':main()
