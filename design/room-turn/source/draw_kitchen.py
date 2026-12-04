"""Kitchen: one cooking run, a blue enamel fridge and a small bread table."""
import pixel_base as b
from pixel_base import p,wp,wl,plane,fu,fv,wall,wallline,wallpoly,box,poly,line,rect,ellipse,shadow,surface_oval

PALETTE={
 'wall1':'#DBA53B',
 'wall2':'#FFE39A',
 'wall3':'#FFF6D1',
 'floor0':'#A24A3D',
 'floor1':'#CE7858',
 'floor2':'#EDA785',
 'floor3':'#FFCEAC',
 'floor4':'#FFF0D8',
 'shadow':'#AF7959',
 'contact':'#704735',
 'blue0':'#22347C',
 'blue1':'#2464DB',
 'blue2':'#38A3FF',
 'blue3':'#B1E8FF',
 'tile0':'#408B9F',
 'tile1':'#93D8D5',
 'tile2':'#CDF2E7',
 'tile3':'#FFFFED',
}

def backsplash():
    wall(False,7,23,67,20,'tile0')
    for z in range(24,43,5):
        for a in range(8,74,7):
            wall(False,a+.3,z+.3,min(6.3,74-a),4.2,'tile1' if (a//7+z)%3 else 'tile2')
    b.window(False,17,45,24,20)
    # Slender, cream-painted shelf on the right, supported beneath the ends.
    wall(True,14,46,23,1.8,'wood0');wall(True,14,47.8,23,.8,'wood4')
    for a in [15,34]:wallpoly(True,[(a,46),(a,42.5),(a+2.5,46)],'wood1')
    # Plate rack: exposed rims and dark slots, not a cupboard pasted onto a wall.
    wall(True,16,49,17,9,'wood1')
    for aa in [17,20.5,24,27.5]:
        wallpoly(True,[(aa,50),(aa-.5,54),(aa+.2,57),(aa+1.4,58),
            (aa+2.6,57),(aa+3.1,54),(aa+2.5,50)],'linen1')
        wallline(True,[(aa+.7,51),(aa+.2,54),(aa+1,56.5)],'linen4')
    wall(True,15,49,20,1.2,'wood3')
    # Cloth and utensils hang at actual hooks under the shelf.
    wallline(True,[(16,41),(36,41)],'wood0')
    for a in [19,24,29]:
        wallline(True,[(a,41),(a,37)],'gold0')
    wallpoly(True,[(18.1,37),(18.1,34),(19,33),(20,34),(20,37)],'wood3')
    wallpoly(True,[(23,37),(23,33),(25,33),(25,37)],'blue0')
    for a in [23,24,25]:wall(True,a,33,.3,2.4,'gold2')
    wallpoly(True,[(28,37),(28,33),(29,32),(30,33),(30,37)],'gold1')
    wallline(True,[(28.5,33.5),(29.4,33.5)],'gold3')

def clock():
    # Octagonal wall clock, hand-placed tick groups.
    a,z=57,55
    shape=[(-5,-3),(-5,3),(-3,5),(3,5),(5,3),(5,-3),(3,-5),(-3,-5)]
    wallpoly(True,[(a+x,z+y) for x,y in shape],'wood0')
    wallpoly(True,[(a+x*.8,z+y*.8) for x,y in shape],'linen3')
    for x,y in [(0,3.3),(0,-3.3),(-3.3,0),(3.3,0)]:wall(True,a+x-.2,z+y-.3,.5,.6,'gold1')
    wallline(True,[(a-2,z+1.8),(a,z),(a+1.3,z+2.6)],'deep')

def range_hood():
    # Copper canopy and a narrow flue, drawn in the same camera as the cooker.
    fv(56,.1,54,6,12,'clay1');fv(56.6,.2,54,1,12,'clay3')
    wp([(50,0,44),(70,0,44),(70,10,44),(50,10,44)],'wood0')
    wp([(50,10,44),(70,10,44),(65,2.5,54),(55,2.5,54)],'clay2')
    wp([(70,0,44),(70,10,44),(65,2.5,54),(65,0,54)],'clay1')
    wp([(50,0,44),(50,10,44),(55,2.5,54),(55,0,54)],'clay3')
    wl([(50,10,44),(70,10,44),(70,0,44)],'clay0')
    wl([(51,9.5,45),(69,9.5,45)],'clay4')
    wl([(53,8.4,46.3),(56,3,52.4)],'clay4')
    wl([(65,3,52.4),(68.3,8.2,46.4)],'clay1')
    fv(52,10.1,44,16,1.3,'gold0')

def counter():
    u,v,w,h=8,2,64,16
    shadow(u,v,w,h)
    box(u,v,w,h,2.2,20,'gold2','wood1','gold1',hi='gold3')
    # Three cupboards have visible inset frames, varied drawer/door proportions.
    for a,ww in [(9,17),(28,18),(49,21)]:
        fv(a,v+h+.05,5,ww,14,'gold0')
        fv(a+.8,v+h+.1,5.8,ww-1.6,12.4,'gold2')
        fv(a+1.5,v+h+.13,6.5,ww-3,10.6,'gold1')
        fv(a+2,v+h+.15,7.1,ww-4,9.3,'gold2')
        wl([(a+2.1,v+h+.16,16.4),(a+ww-2,v+h+.16,16.4)],'gold3')
        fv(a+ww*.5-1,v+h+.19,16.8,2,.65,'wood0')
    box(u-.4,v-.3,w+.8,h+.8,22.2,1.9,'linen2','linen0','linen1',hi='linen4')
    plane(u+.4,v+.4,w-1,h-1,24.2,'linen3')
    # Recessed sink: enamel rim, cool inner well, a small drain at the bottom.
    plane(17,5,16,9.5,24.3,'blue0')
    plane(17.6,5.6,14.8,8.3,24.4,'linen1')
    plane(19,6.3,12,6.5,24.5,'blue1')
    plane(19.8,7.2,10.5,4.8,24.6,'blue2')
    plane(20.5,7.3,8.7,1,24.7,'blue3')
    surface_oval(24,10,1.6,1.6,24.8,'blue0')
    wl([(24.7,4,24.5),(24.7,4,31),(24.7,7,32),(24.7,8.5,30.5)],'blue0',2)
    wl([(24.1,4,25),(24.1,4,30.5),(24.1,6.8,31.5)],'blue3')
    plane(20.5,3.6,1.5,1.5,24.6,'gold0');plane(28,3.6,1.5,1.5,24.6,'gold0')
    # Cutting board and a recognisable knife/vegetable group on the prep area.
    box(37,6,10,7,24.4,.7,'wood3','wood0','wood2',False)
    plane(38,6.7,8,5.4,25.2,'wood4')
    for aa,bb in [(39,8),(41,9)]:
        surface_oval(aa,bb,2.2,2.2,25.3,'green1')
        surface_oval(aa+.3,bb+.2,1.4,1.2,25.4,'green3')
    wp([(43,7,25.5),(44,7,25.5),(44,10.5,25.5),(42.8,10,25.5)],'blue3')
    wl([(43.5,10.2,25.5),(43.5,12,25.5)],'wood0',2)
    # Cast-iron hob with two ring burners; oven below is a distinct glass face.
    plane(51,3.5,18.5,12.7,24.5,'blue0')
    for aa in [53,62]:
        surface_oval(aa,6,5.5,6.5,24.6,'edge')
        surface_oval(aa+.9,7.1,3.8,4.3,24.7,'wood1')
        surface_oval(aa+1.6,7.9,2.3,2.6,24.8,'deep')
    fv(51,18.25,5,18,15.5,'blue0')
    fv(52.2,18.3,6.5,15.6,10.8,'wood0')
    fv(53,18.35,7.3,14,8.4,'blue1')
    fv(54,18.4,11,11.5,2,'blue2')
    wl([(54,18.43,8.5),(57,18.43,8.5),(60,18.43,11.8)],'blue3')
    fv(52.5,18.5,18,15,.9,'linen1')
    for aa in [54,59,64]:fv(aa,18.55,20,1.4,1.2,'gold2')
    # Tea pot rests on the rear ring. Raster cluster silhouette at native scale.
    x,y=p(56,8,25)
    poly([(x-5,y-5),(x-4,y-10),(x+3,y-10),(x+5,y-6),(x+5,y-1),(x+2,y+1),(x-3,y)],'red0')
    poly([(x-4,y-5),(x-3,y-9),(x+2,y-9),(x+4,y-5),(x+3,y-1),(x-2,y-1)],'red2')
    rect(x-3,y-7,2,4,'red3');line([(x+4,y-4),(x+7,y-6),(x+8,y-5)],'red0',2)
    line([(x-4,y-8),(x-5,y-12),(x-3,y-14),(x+2,y-14),(x+4,y-11)],'wood0',2)
    rect(x-2,y-11,5,1,'gold1');rect(x,y-12,1,1,'wood0')
    # Striped tea towel hooks over the central cabinet without covering the oven.
    plane(32,14.8,5.5,3.6,24.6,'linen3')
    fv(32,18.5,11.5,5.5,12,'linen1')
    fv(32.6,18.55,12.2,4.3,11,'linen3')
    for aa in [33.3,35.3]:fv(aa,18.6,12.3,.5,10.5,'red2')
    fv(32.5,18.6,12.8,4.4,.6,'red2')

def refrigerator():
    u,v,w,h=3,51,14,19
    shadow(u,v,w,h)
    box(u,v,w,h,1,40,'blue3','blue0','blue1',hi='blue3',edge='blue0')
    # Rounded enamel door corners are cut with small bevel clusters.
    fu(u+w+.04,v+.8,2,17.4,37.5,'blue2')
    fu(u+w+.08,v+1.5,3,1.1,35.5,'blue3')
    fu(u+w+.1,v+1.4,28.5,15.7,.8,'blue0')
    fu(u+w+.12,v+2.5,24,1,3.2,'linen2')
    fu(u+w+.12,v+2.5,30.5,1,5.1,'linen3')
    fu(u+w+.15,v+8,31,5.3,4.5,'linen2')
    fu(u+w+.18,v+8.6,31.5,4.1,3.3,'linen4')
    fu(u+w+.2,v+10.1,35.2,.6,.7,'red1')
    fu(u+w+.18,v+9,32.1,2.7,.6,'gold1')
    fu(u+w+.1,v+2.5,5,12,.5,'blue1')
    fv(u+1.4,v+h+.04,3,1,35,'blue2')
    cluster=[ 'h....','hh...','h....','.....','...m.','...m.','.....','h....']
    b.cluster_face('v',v+h+.08,u+2.7,33,1.2,3,cluster,{'h':'blue2','m':'blue0'})
    plane(u+.8,v+.8,w-1.6,h-1.6,41.1,'blue3')

def runner():
    plane(18,24,12,35,.2,'clay0');plane(18.8,24.8,10.4,33.4,.3,'linen2')
    for v in [27,31,50,54]:plane(19,v,10,1.2,.4,'red2')
    for u in range(20,29,2):
        wl([(u,24,.5),(u,23,.5)],'linen0');wl([(u,59,.5),(u,60,.5)],'linen0')

def bread_table():
    u,v,w,h=42,42,19,20
    shadow(u,v,w,h)
    for aa,bb in [(u,v),(u+w-2,v),(u,v+h-2),(u+w-2,v+h-2)]:box(aa,bb,1.7,1.7,0,16,'wood3','wood0','wood1')
    box(u-1,v-1,w+2,h+2,16,2,'wood3','wood0','wood2');b.timber_top(u-1,v-1,w+2,h+2,18.1)
    # A cloth occupies only one end of the tabletop and follows its fall.
    plane(u+11,v,6,h,18.2,'linen3')
    fv(u+11,v+h+1.05,12,6,5.9,'linen1')
    for vv in range(v+1,v+h,3):plane(u+11,vv,6,.6,18.3,'red2')
    for aa in [u+12,u+15]:plane(aa,v,.6,h,18.4,'red3')
    box(u+1,v+3,8.5,11,18.2,.6,'wood2','wood0','wood1',False)
    surface_oval(u+2,v+5,6.5,7,18.9,'clay0')
    surface_oval(u+2.3,v+5.2,5.7,6.3,19.6,'gold1')
    surface_oval(u+3,v+5.8,4.4,4.8,20.2,'gold2')
    for aa in [u+3.5,u+5.1,u+6.7]:wl([(aa,v+6.5,20.3),(aa-.4,v+9.5,20.3)],'linen2')
    b.cup(u+14,v+6,18.7,'red3')

def dining_stool():
    u,v=65,52
    shadow(u,v,8,9)
    for a,c in [(u,v),(u+6,v),(u,v+6),(u+6,v+6)]:box(a,c,1.3,1.3,0,9,'wood3','wood0','wood1')
    box(u-.5,v-.5,8.5,8.5,9,2,'wood4','wood0','wood2');b.timber_top(u,v,7.5,7.5,11.1)

def main():
    b.reset(PALETTE)
    b.save_room('kitchen','厨房','奶油黄 · 陶土 · 湖蓝',
        [backsplash,clock,range_hood],
        [('runner',runner),('counter',counter),('fridge',refrigerator),('bread-table',bread_table),('stool',dining_stool)],
        {'wainscot':None,'floor':'tile'})

if __name__=='__main__':main()
