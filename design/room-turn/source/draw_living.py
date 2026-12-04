"""Living room: terracotta sofa, a tiled hearth and a low tea table."""
import pixel_base as b
from pixel_base import p,wp,wl,plane,fu,fv,wall,wallline,wallpoly,box,poly,line,rect,ellipse,shadow,surface_oval

PALETTE={
 'wall1':'#BC6485',
 'wall2':'#F1ADC3',
 'wall3':'#FFE4D9',
 'red0':'#702150',
 'red1':'#C42775',
 'red2':'#FF568D',
 'red3':'#FFA6C8',
 'blue0':'#2A376C',
 'blue1':'#365ADA',
 'blue2':'#69ADFF',
 'blue3':'#D0E8FF',
 'floor0':'#885036',
 'floor1':'#B77B44',
 'floor2':'#D99E62',
 'floor3':'#F2C58B',
 'floor4':'#FFE8BD',
 'shadow':'#9C7D69',
 'contact':'#664958',
}

def windows_and_art():
    b.window(False,39,40,28,25,curtain=True)
    # Peach plaster over a low timber skirting; no bedroom-height dark panels.
    for side in [False,True]:
        wall(side,0,0,80,4,'wood1');wall(side,0,4,80,1,'wood4')
    # Framed landscape is centred on the fireplace, away from the window.
    a,z,w,h=21,46,22,17
    wall(True,a,z,w,h,'wood0');wall(True,a+.8,z+.8,w-1.6,h-1.6,'wood4')
    wall(True,a+2,z+2,w-4,h-4,'linen1');wall(True,a+3,z+3,w-6,h-6,'blue2')
    wallpoly(True,[(a+3,z+3),(a+3,z+6),(a+8,z+10),(a+12,z+7),
        (a+16,z+11),(a+19,z+7),(a+19,z+3)],'blue1')
    wallpoly(True,[(a+3,z+3),(a+3,z+5),(a+9,z+7),(a+14,z+4),(a+19,z+6),(a+19,z+3)],'green1')
    wall(True,a+5,z+10,2.8,2.8,'gold3')
    # One small wall sconce adds a warm highlight near the corner.
    wall(False,14,45,3,6,'wood0')
    wallline(False,[(15.5,47),(18,47),(18,51)],'gold0',2)
    wallpoly(False,[(14,51),(22,51),(20.5,57),(16,57)],'gold0')
    wallpoly(False,[(14.8,51.8),(21.2,51.8),(20,56.1),(16.6,56.1)],'gold3')
    wallline(False,[(17,52.5),(17.8,55)],'linen4')

def fireplace():
    u,v,w,h=2,17,11,29
    shadow(u,v,w+1,h+1)
    # Hearth projects out beyond the plaster mantel and is a walkable low slab.
    box(u,v-2,17,h+4,0,2,'clay3','clay0','clay1',hi='clay4')
    box(u,v,w,h,2,31,'linen2','clay0','clay1',hi='clay4')
    # Brickwork is grouped at piers; the dark opening remains a simple silhouette.
    fu(u+w+.04,v+1.3,4,h-2.6,27,'clay2')
    for z in [5,10,15,20,25,30]:
        fu(u+w+.09,v+1.8,z,h-3.6,.6,'clay0')
    for a in [v+3,v+22]:
        for z in [7,17,27]:fu(u+w+.11,a,z,.6,3,'clay1')
    a,z=v+6.5,4
    arch=[(a,z),(a+16,z),(a+16,z+14),(a+14,z+18),(a+10,z+21),
          (a+6,z+21),(a+2,z+18),(a,z+14)]
    wp([(u+w+.15,aa,zz) for aa,zz in arch],'clay0')
    wp([(u+w+.19,a+8+(aa-a-8)*.85,z+(zz-z)*.94) for aa,zz in arch],'edge')
    # Fire clusters are intentionally sparse: red roots, gold tongues, pale core.
    fu(u+w+.22,a+2.4,5,11.6,2,'wood0')
    wl([(u+w+.25,a+3,5),(u+w+.25,a+12,8)],'wood2',2)
    wp([(u+w+.3,a+3,7),(u+w+.3,a+4,12),(u+w+.3,a+6,10),
        (u+w+.3,a+8,17),(u+w+.3,a+10,11),(u+w+.3,a+12,13),
        (u+w+.3,a+14,7)],'red1')
    wp([(u+w+.34,a+5,7),(u+w+.34,a+5,10),(u+w+.34,a+7,9),
        (u+w+.34,a+8,14),(u+w+.34,a+9,10),(u+w+.34,a+11,11),(u+w+.34,a+12,7)],'gold2')
    wp([(u+w+.38,a+7,7),(u+w+.38,a+8,10.5),(u+w+.38,a+10,7)],'linen3')
    # Thick oak mantel, a real shelf under the framed landscape.
    box(u-.7,v-1.3,w+2.3,h+2.6,33,2.3,'wood4','wood0','wood2')
    # A pair of candlesticks, each attached to the shelf surface.
    for vv,hh in [(v+4,8),(v+24,6)]:
        x,y=p(u+6,vv,35.5)
        ellipse(x,y,2,1,'gold0');line([(x,y-1),(x,y-hh)],'gold1',2)
        rect(x-1,y-hh-4,3,4,'linen3');rect(x,y-hh-5,1,1,'gold2')
    # A little log stack has separate circular end rings on the hearth.
    for uu,vv,zz in [(u+13,v+2,3),(u+13,v+5,3),(u+13,v+3.5,5.3)]:
        box(uu,vv,2.5,4,zz,1.8,'wood2','wood0','wood1',False)
        fu(uu+2.52,vv+.3,zz+.3,3.4,1.2,'wood4')

def rug():
    # A cream-centred woven rug keeps the dark fireplace from dominating.
    shape=[(31,27),(34,24),(68,24),(71,27),(71,61),(68,64),(34,64),(31,61)]
    wp([(u,v,.2) for u,v in shape],'red0')
    wp([(51+(u-51)*.95,44+(v-44)*.95,.3) for u,v in shape],'red2')
    wp([(51+(u-51)*.86,44+(v-44)*.86,.4) for u,v in shape],'linen2')
    wp([(51+(u-51)*.75,44+(v-44)*.75,.5) for u,v in shape],'linen3')
    for u,v in [(36,29),(65,29),(36,58),(65,58)]:
        wp([(u-2,v,.6),(u,v-2,.6),(u+2,v,.6),(u,v+2,.6)],'blue1')
    for u in range(36,69,3):
        wl([(u,24,.6),(u,22.8,.6)],'linen1');wl([(u,64,.6),(u,65.2,.6)],'linen1')

def sofa():
    u,v,w,h=34,3,40,20
    shadow(u,v,w,h)
    for a,c in [(u+1,v+2),(u+w-3,v+2),(u+1,v+h-3),(u+w-3,v+h-3)]:box(a,c,2,2,0,4,'wood2','wood0','wood1')
    box(u,v,w,h,3.5,6,'red2','red0','red1',hi='red3',edge='red0')
    # Three lightly padded back panels, shaped with stepped corners.
    box(u,v,w,3.3,9.5,12,'red2','red0','red1',hi='red3',edge='red0')
    for aa in [u+4,u+15,u+26]:
        wp([(aa,v+3.4,11),(aa+10,v+3.4,11),(aa+10,v+3.2,18.5),
            (aa+9,v+3,20),(aa+1,v+3,20),(aa,v+3.2,18.5)],'red1')
        fv(aa+.8,v+3.5,12,8.4,7,'red2')
        wl([(aa+1.2,v+3.6,18.9),(aa+8.8,v+3.6,18.9)],'red3')
    # Both arms have the same thickness and remain below the backrest.
    for a in [u,u+w-4]:
        box(a,v+3.3,4,16.7,9.5,5.1,'red3','red0','red1',hi='red3',edge='red0')
    for aa in [u+4.5,u+20.2]:
        box(aa,v+4.8,15.2,13.4,9.4,1.9,'red2','red1','red1',hi='red3',edge='red1')
        plane(aa+.8,v+5.6,13.6,1,11.4,'red3')
        wl([(aa+1,v+17.8,11.4),(aa+13.8,v+17.8,11.4)],'red1')
    # One ochre cushion and one cream cushion are propped against the back.
    for aa,c,lo,hi in [(u+6,'gold2','gold0','gold3'),(u+27,'linen2','linen0','linen3')]:
        wp([(aa,v+5.8,11.5),(aa+6,v+5.8,11.5),(aa+5.7,v+3.7,17.2),
            (aa+.5,v+3.7,18)],lo)
        wp([(aa+.6,v+5.7,12.1),(aa+5.4,v+5.7,12.1),(aa+5.1,v+3.9,16.8),
            (aa+1,v+3.9,17.3)],c)
        wl([(aa+1.2,v+4.1,17),(aa+4.8,v+4.1,16.7)],hi)
    # A folded plaid throw drapes over the right seat and front apron.
    plane(u+20.5,v+13.3,8,6.7,11.6,'blue2')
    fv(u+20.5,v+20.1,4.6,8,6.7,'blue1')
    for a in [u+21.5,u+24.5,u+27]:
        plane(a,v+13.5,.6,6.5,11.7,'blue3');fv(a,v+20.15,4.8,.6,6.3,'blue3')
    for vv in [v+14.5,v+17.5]:plane(u+20.6,vv,7.8,.6,11.75,'linen1')
    fv(u+20.7,v+20.2,6.8,7.6,.6,'linen1')
    # Cloth seam and tiny thread clusters at the visible base, never random noise.
    fu(u+w+.05,v+5,4.8,13,.6,'red2')
    for a in [u+8,u+14,u+33]:fv(a,v+h+.03,5.2,2,.6,'red2')

def sideboard():
    u,v,w,h=2,58,11,17
    shadow(u,v,w,h)
    for a,c in [(u+1,v+1),(u+w-3,v+1),(u+1,v+h-3),(u+w-3,v+h-3)]:box(a,c,1.7,1.7,0,4,'wood3','wood0','wood1')
    box(u,v,w,h,3,13,'wood3','wood0','wood2')
    for vv in [v+1,v+8.7]:
        fu(u+w+.1,vv,5,6.8,8.8,'wood1');fu(u+w+.16,vv+.6,5.7,5.6,7.4,'wood3')
        fu(u+w+.2,vv+2.6,11.8,1.8,.6,'gold0')
    box(u-.4,v-.4,w+.8,h+.8,16,1.4,'wood4','wood0','wood2')
    # A record player: wooden case, platter, spindle and angled tonearm.
    box(u+1,v+2,8.7,11.7,17.5,1.3,'wood1','wood0','wood2')
    surface_oval(u+2,v+3.1,6.5,7.7,18.9,'blue0')
    surface_oval(u+2.7,v+3.8,5,6.3,19,'edge')
    surface_oval(u+4.1,v+5.4,2.2,2.7,19.1,'gold2')
    surface_oval(u+4.9,v+6.3,.6,.6,19.2,'wood0')
    wl([(u+8.4,v+3,19.1),(u+8.4,v+8.4,19.1),(u+6.5,v+9.8,19.1)],'linen1')
    box(u+.6,v+.8,9.2,1.2,18.5,7,'wood2','wood0','wood1')
    fv(u+1.5,v+2.05,20,7.4,4.3,'wood3')

def tea_table():
    u,v,w,h=44,33,18,19
    shadow(u,v,w,h)
    for a,c in [(u+1,v+1),(u+w-3,v+1),(u+1,v+h-3),(u+w-3,v+h-3)]:box(a,c,1.5,1.5,0,9,'wood3','wood0','wood1')
    box(u,v,w,h,9,2,'wood3','wood0','wood2');b.timber_top(u,v,w,h,11.1)
    # Woven coaster and a cup occupy one end; books sit at the other.
    surface_oval(u+3,v+3,5.5,6.5,11.3,'linen1')
    b.cup(u+5.5,v+6,11.5)
    box(u+9,v+10,6.4,7,11.2,.8,'red1','red0','red2',False)
    box(u+9.4,v+10.3,6.2,6.4,12.1,.6,'linen2','linen0','linen1',False)
    plane(u+10,v+11,4.8,4.3,12.8,'blue1')
    plane(u+11,v+12,2.8,.5,12.9,'gold2')

def armchair():
    # Ocher chair turns across the rug towards the sofa, rather than echoing it.
    u,v,w,h=25,59,16,17
    shadow(u,v,w,h)
    for a,c in [(u+1,v+1),(u+w-3,v+1),(u+1,v+h-3),(u+w-3,v+h-3)]:box(a,c,1.8,1.8,0,4,'wood3','wood0','wood1')
    box(u,v,w,h,3,6,'gold2','gold0','gold1',edge='gold0',hi='gold3')
    box(u,v,3,h,9,12,'gold2','gold0','gold1',edge='gold0',hi='gold3')
    fu(u+3.1,v+2,11,13,8,'gold1');fu(u+3.2,v+2.8,12,11.4,6.3,'gold2')
    for vv in [v,v+h-3]:box(u+3,vv,12.6,3,9,4,'gold3','gold0','gold1',edge='gold0',hi='gold3')
    plane(u+4,v+3.5,10.5,10,9.3,'gold1');plane(u+4.5,v+4,9,9,10.3,'gold2')
    plane(u+5.1,v+4.7,1.1,7.6,10.4,'gold3')
    for a,c in [(u+7,v+5),(u+10,v+8)]:plane(a,c,.6,1.6,10.5,'gold3')
    fv(u+5,v+h+.05,4.6,8,.6,'gold2')

def main():
    b.reset(PALETTE)
    b.save_room('living','客厅','珊瑚 · 暖桃 · 麦黄',[windows_and_art],
        [('rug',rug),('fireplace',fireplace),('sofa',sofa),('sideboard',sideboard),
         ('tea-table',tea_table),('armchair',armchair)],
        {'wainscot':None,'floor':'wood'})

if __name__=='__main__':main()
