"""Study: a window desk, tall oak bookcase and an upholstered reading corner."""
import pixel_base as b
from pixel_base import p,wp,wl,plane,fu,fv,wall,wallline,wallpoly,box,poly,line,rect,ellipse,shadow,surface_oval

PALETTE={
 'wall1':'#559F9C',
 'wall2':'#9DD7C3',
 'wall3':'#E2F2D4',
 'blue0':'#253274',
 'blue1':'#235CD0',
 'blue2':'#359EF4',
 'blue3':'#A4E4FF',
 'floor0':'#8E5337',
 'floor1':'#BC8147',
 'floor2':'#DDA563',
 'floor3':'#F3C783',
 'floor4':'#FFE8B4',
 'shadow':'#827766',
 'contact':'#514A52',
}

def windows_and_board():
    b.window(False,43,39,28,27,curtain=True)
    # Noticeboard near the desk, with two pinned cards rather than tiny text.
    wall(False,12,43,20,18,'wood0');wall(False,12.7,43.7,18.6,16.6,'wood4')
    wall(False,14.5,47,7.2,10.8,'linen3');wall(False,23,45.4,6.7,8.3,'linen2')
    for a,z in [(15.6,50),(15.6,52.4),(24,48),(24,50)]:wall(False,a,z,4.1,.5,'wood2')
    for a,z in [(18,57.4),(26,52.6)]:wall(False,a,z,.7,.7,'red1')
    # A framed botanical illustration, drawn as a single studied leaf, not a pot.
    wall(True,66,42,10,16,'wood0');wall(True,66.8,42.8,8.4,14.4,'linen2')
    wallline(True,[(70,44),(71.3,54.5)],'green1')
    for a,z in [(70,47),(71,50),(71,53)]:
        wallpoly(True,[(a,z),(a-2,z+1),(a-2,z+2.5),(a,z+1.2)],'green2')
        wallpoly(True,[(a+.2,z+1),(a+2.2,z+2),(a+2,z+3),(a+.4,z+2)],'green3')

def bookshelf():
    # Tall oak unit on the right wall. Four shelves at human furniture scale.
    u,v,w,h=2,9,12,39
    shadow(u,v,w,h)
    box(u,v,w,h,1.4,49,'wood3','wood0','wood1')
    fu(u+w+.03,v+1.2,11.5,h-2.4,36,'deep')
    # Empty compartments remain dark behind the books; shelf lips project.
    for z in [11,22.5,34,46.5]:
        box(u+w-1,v+.5,2.1,h-1,z,1.3,'wood4','wood0','wood2')
    colors=['red1','blue2','green2','linen2','gold1','blue1','red2']
    # Explicit book groups vary in height, width and breathing gaps per shelf.
    groups=[(12.4,[(11,2.2,8),(13.8,1.5,7),(15.7,2.3,8.8),(18.7,1.7,8),(21,2.5,6.9),
                   (30,2.1,7),(32.6,2.3,8.3),(35.5,1.4,8),(37.3,2.2,7.2),(40,2,8.5),(42.5,1.4,7.4)]),
            (23.9,[(11,2.1,7),(13.6,2,8),(16,2.3,7.3),(19,1.7,8.4),(21.2,2.8,8.1),
                   (25,2.3,7),(28,1.4,7.5),(30.2,1.8,8),(33,2.5,7.5)]),
            (35.4,[(11,2.1,8.5),(13.8,1.5,7.9),(15.9,2,8.2),(18.4,1.4,7.2),
                   (22,2.7,8.7),(25.2,2.5,7.2),(28.4,2.2,8.4),(31.3,2.1,8.9),
                   (35,2.8,8.1),(38.4,1.8,7.6),(40.8,2.2,8.5),(43.6,1.9,7.1)])]
    for row,(z,books) in enumerate(groups):
        for j,(aa,ww,hh) in enumerate(books):
            c=colors[(j+row*2)%len(colors)]
            fu(u+w+.13,aa,z,ww,hh,c)
            fu(u+w+.16,aa+.25,z+.9,max(.5,ww-.5),.45,'linen1')
            fu(u+w+.16,aa+.25,z+hh-1.3,max(.5,ww-.5),.45,'gold2')
    # One horizontal book stack and one storage box are deliberate gaps in rhythm.
    for aa,zz,ww,c in [(37,24,7.4,'linen2'),(36.5,25.6,7.7,'red1'),(37.2,27.5,6.9,'blue2')]:
        fu(u+w+.17,aa,zz,ww,1.4,c)
    fu(u+w+.14,25,12.5,4.3,6.5,'gold1');fu(u+w+.2,25.5,14.8,3.3,2,'linen2')
    # Lower cabinet doors and fine oak grain, no all-over random dashes.
    for a in [v+1.5,v+20.5]:
        fu(u+w+.04,a,3,17.4,6.5,'wood2')
        fu(u+w+.12,a+.7,3.7,16,4.9,'wood3')
        fu(u+w+.18,a+7.9,6.5,1.9,.7,'gold0')
    fv(u+1,v+h+.06,3,w-2,43,'wood1')
    fv(u+2,v+h+.1,4,w-4,41,'wood2')
    b.cluster_face('v',v+h+.14,u+2.5,43,1,2,
        ['h.......','hh......','h.......','........','....m...',
         '....mm..','.....m..','........','h.......','hh......',
         'h.......','........','......m.','......m.','........','h.......','hh......'],
        {'h':'wood3','m':'wood1'})
    box(u-.6,v-.5,w+1.2,h+1,50.4,1.7,'wood4','wood0','wood2')

def desk():
    u,v,w,h=38,3,35,16
    shadow(u,v,w,h)
    # Knee space at centre, a drawer pedestal at only one end.
    box(u,v,8,14,1,20,'wood3','wood0','wood2')
    for z in [4,10,16]:
        fv(u+.8,v+14.1,z,6.4,4.8,'wood1')
        fv(u+1.3,v+14.15,z+.5,5.4,3.7,'wood3')
        fv(u+3.4,v+14.2,z+2.8,1.3,.5,'gold0')
    for aa,bb in [(u+w-2,v),(u+w-2,v+h-2)]:box(aa,bb,1.7,1.7,0,21,'wood3','wood0','wood1')
    box(u-.7,v-.5,w+1.4,h+1,21,1.7,'wood3','wood0','wood2')
    b.timber_top(u-.7,v-.5,w+1.4,h+1,22.8)
    b.open_book(u+14,v+3.5,23)
    # Green-shaded reading lamp: dark arch and a brass stem with visible base.
    x,y=p(u+29,v+5,23)
    ellipse(x,y,4,1.5,'gold0');ellipse(x-.5,y-1,3,1,'gold2')
    line([(x,y-2),(x,y-10),(x-3,y-13)],'gold0',2)
    poly([(x-8,y-16),(x-5,y-19),(x+1,y-18),(x+4,y-13),(x-8,y-12)],'green0')
    poly([(x-7,y-16),(x-4,y-18),(x,y-17),(x+2,y-14),(x-7,y-14)],'green2')
    line([(x-7,y-13),(x+2,y-13)],'gold3')
    # Short stack of books plus a pencil resting on the exposed desk corner.
    box(u+2,v+2,6.4,8,23,1,'red1','red0','red2',False)
    box(u+2.3,v+2.4,6.2,7,24.1,.8,'linen2','linen0','linen1',False)
    wl([(u+25,v+12,23),(u+29,v+10,23)],'gold0')
    x,y=p(u+10,v+3.5,23)
    poly([(x-2,y-4),(x+3,y-4),(x+2,y+1),(x-1,y+1)],'blue1')
    line([(x-1,y-3),(x-2,y-10)],'gold2')
    line([(x+1,y-3),(x+2,y-9)],'red1')
    rect(x,y-3,1,3,'blue3')

def desk_chair():
    u,v=51,25
    shadow(u,v,10,10)
    for a,c in [(u,v),(u+7,v),(u,v+7),(u+7,v+7)]:box(a,c,1.2,1.2,0,10,'wood3','wood0','wood1')
    box(u-.3,v-.3,9,9,10,1.6,'blue2','blue0','blue1',hi='blue3')
    # Back faces the viewer because the chair is pulled out from the window desk.
    for a in [u,u+7]:box(a,v+7,1.3,1.3,10,14,'wood4','wood0','wood2')
    fv(u+.8,v+8.35,17.5,6.2,5,'wood0');fv(u+1.4,v+8.4,18.3,5,3.6,'wood3')

def rug():
    plane(28,42,40,28,.2,'blue0');plane(29,43,38,26,.3,'blue2')
    plane(30.5,44.5,35,23,.4,'linen1');plane(32,46,32,20,.5,'blue1')
    for u in [34,45,56]:
        wp([(u,51,.6),(u+3,48,.6),(u+6,51,.6),(u+3,54,.6)],'gold2')
        wp([(u+1,51,.7),(u+3,49,.7),(u+5,51,.7),(u+3,53,.7)],'blue2')
    for u in range(30,67,3):
        wl([(u,42,.7),(u,40.8,.7)],'linen1');wl([(u,70,.7),(u,71.2,.7)],'linen1')

def reading_chair():
    # A low, broad leather-cloth armchair, separate from the desk work zone.
    u,v,w,h=13,57,17,18
    shadow(u,v,w,h)
    for a,c in [(u+1,v+1),(u+w-3,v+1),(u+1,v+h-3),(u+w-3,v+h-3)]:box(a,c,1.8,1.8,0,4,'wood2','wood0','wood1')
    box(u,v,w,h,3,6,'blue2','blue0','blue1',hi='blue3',edge='blue0')
    box(u,v,w,3,9,13,'blue2','blue0','blue1',hi='blue3',edge='blue0')
    fv(u+2,v+3.1,11,13,9,'blue1');fv(u+2.8,v+3.2,12.1,11.4,7,'blue2')
    for a in [u,u+w-3]:box(a,v+2.3,3,14,9,4.5,'blue3','blue0','blue1',hi='blue3',edge='blue0')
    plane(u+3.3,v+4.3,10.4,11.5,9.3,'blue0')
    plane(u+3.8,v+4.8,9.4,10,10.5,'blue2')
    plane(u+4.4,v+5.4,8.2,1.4,10.6,'blue3')
    # Woven edge and one broad side-panel highlight retain the cloth surface.
    fu(u+w+.03,v+5,4.3,9.7,3.5,'blue1')
    wl([(u+w+.05,v+5.8,5),(u+w+.05,v+13.7,5)],'blue2')
    for aa,bb in [(u+5,v+7),(u+9,v+12),(u+5,v+11)]:
        plane(aa,bb,1.8,.6,10.7,'blue3')
    fv(u+4,v+h+.03,4.4,8.5,.6,'blue2')
    # A cream cushion rests against the back, leaving the seat readable.
    wp([(u+6,v+3.7,12),(u+11,v+4.2,12),(u+11,v+3.6,17.5),(u+6.4,v+3.1,17.5)],'linen0')
    wp([(u+6.5,v+3.8,12.6),(u+10.5,v+4.1,12.6),(u+10.5,v+3.6,17),(u+6.7,v+3.3,17)],'linen3')

def globe_table():
    # Compact side table and a brass-mounted globe, not a second work desk.
    u,v=17,39
    shadow(u,v,9,10)
    box(u+3,v+3,2.5,3.5,0,12,'wood3','wood0','wood1')
    box(u+.5,v+.5,8,9,11.5,1.5,'wood4','wood0','wood2')
    x,y=p(u+4.5,v+5,13.2)
    ellipse(x,y,4,1,'gold0');line([(x,y-1),(x,y-4)],'gold1',2)
    ellipse(x,y-10,7,8,'gold0');ellipse(x,y-10,5,6,'blue1')
    poly([(x-3,y-14),(x,y-15),(x+3,y-13),(x+3,y-10),(x+1,y-9),(x-1,y-11),(x-3,y-11)],'green3')
    poly([(x-2,y-8),(x+2,y-9),(x+3,y-6),(x+1,y-5),(x-1,y-6)],'gold2')
    line([(x-5,y-14),(x-7,y-10),(x-6,y-6),(x-3,y-3)],'gold2')
    rect(x-3,y-14,1,2,'blue3')

def main():
    b.reset(PALETTE)
    b.save_room('study','书房','雾蓝 · 橡木 · 纸白',[windows_and_board],
        [('rug',rug),('bookshelf',bookshelf),('desk',desk),('desk-chair',desk_chair),
         ('globe-table',globe_table),('reading-chair',reading_chair)],
        {'wainscot':'paint','floor':'wood'})

if __name__=='__main__':main()
