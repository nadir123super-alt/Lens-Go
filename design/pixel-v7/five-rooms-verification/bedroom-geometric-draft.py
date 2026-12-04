"""Single-room bedroom art direction: lake blue, honey yellow, dark timber.

Inspired by the user's bedroom reference, drawn originally on a 288x320 grid.
The source primitives retain the project's isometric camera and page spacing.
"""


def bedroom(Room,palette):
    r=Room(palette,{
        'wall':'#D7D8BB','wall_side':'#C8D2B8','wall_light':'#F5EFD2','panel':'#A0AE91','outline':'#3E453B',
        'floor':'#AC9875','floor_light':'#CCBA92','floor_shade':'#7C7561','grout':'#928367','base':'#8B8B70',
        'wood':'#896341','wood_light':'#BD9962','wood_dark':'#5C4432','wood_shade':'#343029',
        'fabric':'#388A93','fabric_light':'#9FD4C8','fabric_dark':'#285D6C','fabric_edge':'#233F4A',
        'navy':'#315663','navy_light':'#5E9193','navy_dark':'#263D47',
        'gold':'#D9B45D','gold_light':'#F3D986','gold_dark':'#AB873F','map_blue':'#4F9A9D',
        'map_land':'#D8C678','map_light':'#EEE0A3','glass':'#9CD9D9','glass_dark':'#579DA5','glass_light':'#E8F1D2',
    })
    r.shell(boards=True)
    r.smooth_walls()
    r.parquet(width=6)
    # Twin left windows share a sill and show daylight above the writing desk.
    r.opening(False,8,18,36,29,False)
    r.opening(False,32,18,36,29,False)
    r.wall(False,8,52,18,2,'glass_light')
    r.wall(False,32,52,18,2,'glass_light')
    # A small string of warm lights follows the upper wall, with a thin cable.
    r.line([r.p(5,0,70),r.p(17,0,67),r.p(30,0,70),r.p(43,0,67),r.p(56,0,70)],'base')
    for u,z in [(10,68),(21,68),(32,69),(44,68),(54,69)]:
        x,y=r.p(u,0,z)
        r.detail(x-1,y,4,5,'glass_light');r.detail(x-.5,y+.5,2,3,'gold_light')
    # Large map is the bedroom's main wall feature. No three repeated flower prints.
    for start,z,w,h,c in [(17,36,38,30,'wood_shade'),(18,37,36,28,'wood_light'),(19,38,34,26,'map_blue')]:
        r.wall(True,start,z,w,h,c)
    continents=[
        '000000000000000000000000',
        '000011000000000000000000',
        '001111100000000011110000',
        '001111110000001111111000',
        '000111110001111111111100',
        '000011000001111110111000',
        '000011100000111100011000',
        '000001100000011100000000',
        '000001110000011000000000',
        '000000110000001000011000',
        '000000100000000000111100',
        '000000000000000000011000',
        '000000000000000000000000',
    ]
    for row,values in enumerate(continents):
        for col,value in enumerate(values):
            if value=='1':r.wall(True,20+col*1.3,39+(12-row)*1.7,1.3,1.7,'map_light' if (row+col)%7==0 else 'map_land')
    r.wall(True,20,39,31,0.5,'glass_light')
    # Bookcase-height desk on the left, with a continuous honey-coloured worktop.
    r.box(8,1,46,12,0,22,'wood_light','wood_dark','wood')
    r.face_v(9,13,2,43,16,'wood_dark')
    for u in [10,23,38]:
        r.face_v(u,13,4,11,12,'wood')
        r.face_v(u+1,13,5,9,1,'wood_light')
        r.face_v(u+4,13,13,3,1,'wood_shade')
    # One navy storage drawer, an open cubby, books, and paper stacks.
    r.face_v(24,13,9,12,8,'navy')
    r.face_v(28,13,14,3,1,'navy_dark')
    r.face_v(24,13,3,12,5,'wood_shade')
    for u,c,h in [(25,'book_red',4),(28,'gold',5),(31,'navy_light',4),(34,'paper',4)]:r.face_v(u,13,3,2,h,c)
    r.box(7,0,48,14,22,2,'wood_light','wood_dark','wood')
    # Desk runner, open book, cup and small radio. Their shadows stay local.
    r.floor(12,2,27,9,'gold',24)
    r.floor(13,3,25,7,'gold_light',24.5)
    r.floor(21,4,11,7,'wood_dark',25)
    r.floor(21,4,5,7,'paper',25.5);r.floor(27,4,5,7,'wall_light',25.5)
    for v in [5.5,7.5,9.5]:
        r.line([r.p(22,v,26),r.p(25,v,26)],'base')
        r.line([r.p(28,v,26),r.p(31,v,26)],'base')
    r.mug(36,5,24,'paper')
    r.box(11,3,7,5,24,7,'navy_light','navy_dark','navy')
    r.face_v(12,8,26,4,3,'wood_shade')
    r.line([r.p(13,8,29),r.p(15,8,29)],'glass_light')
    r.line([r.p(12,4,31),r.p(12,4,38)],'wood_dark')
    r.book(44,3,24,7,6,'navy')
    # Writing chair sits in front of the desk, clear of the bed's left-hand walkway.
    for u,v in [(37,18),(46,18),(37,26),(46,26)]:r.box(u,v,1.5,1.5,0,9)
    r.box(36,17,12,11,9,2,'wood_light','wood_dark','wood')
    r.floor(37,18,10,9,'navy',12)
    r.box(47,17,2,11,10,14,'wood_light','wood_dark','wood')
    r.face_u(47,19,14,7,6,'navy_light')
    # Bed headboard and bedside tables. All three are on the floor, behind the bed.
    r.box(4,25,3,27,3,25,'wood_light','wood_dark','wood')
    r.face_u(7,27,14,23,11,'wood_dark')
    r.face_u(7,28,15,21,9,'wood')
    r.box(1,13,11,10,0,18,'wood_light','wood_dark','wood')
    r.face_u(12,15,4,6,10,'navy');r.face_u(12,17,11,3,1,'brass')
    r.box(2,54,11,6,0,17,'navy_light','navy_dark','navy')
    r.face_u(13,55,4,4,9,'navy_dark');r.face_u(13,56,5,2,7,'navy')
    # Restrained bedside lantern: warm glass, cool base and a visible brass handle.
    x,y=r.p(6,18,18)
    r.rect(x-3,y-2,7,2,'navy_dark')
    r.rect(x-2,y-11,5,9,'gold_dark');r.rect(x-1.5,y-10.5,4,7,'gold_light')
    r.line([(x-3,y-11),(x-3,y-14),(x+3,y-14),(x+3,y-11)],'wood_dark')
    r.detail(x-1,y-9,1,8,'paper')
    # Tall cylindrical teal pendant, hung in the back corner, above all furniture.
    r.wall(True,8,62,1,12,'wood_shade')
    x,y=r.p(0,8,61)
    r.polygon([(x-5,y-3),(x,y-5),(x+5,y-3),(x+5,y+7),(x,y+9),(x-5,y+7)],'navy_dark')
    r.polygon([(x-4,y-1),(x+4,y-1),(x+4,y+6),(x,y+8),(x-4,y+6)],'navy_light')
    r.rect(x-4,y+2,8,2,'glass_light')
    r.line([(x-4,y-3),(x,y-4),(x+4,y-3)],'fabric_light')
    # Soft rug and bed mass. The bed faces front-left, without touching the desk.
    r.rug(20,29,34,27,'fabric','fabric_light')
    r.floor(23,32,28,21,'fabric',0.7)
    for u,v in [(10,27),(41,27),(10,49),(41,49)]:r.box(u,v,2,2,0,6)
    r.box(8,26,36,25,5,4,'wood_light','wood_dark','wood')
    r.box(9,27,34,23,9,5,'paper','base','paper')
    # Two distinct pillows: soft cut corners and a tiny inset seam instead of frames.
    for v in [29,40]:
        r.plan_shape(11,v,8,8,15,1.5,'base')
        r.plan_shape(11,v,8,8,16,1.5,'paper')
        r.line([r.p(12,v+1,16),r.p(17,v+1,16)],'wall_light')
    # Blue duvet with stitched wave bands; folds and hem follow the mattress plane.
    r.floor(22,27,21,23,'fabric_dark',15)
    r.floor(22,28,20,21,'fabric',16)
    r.face_u(43,28,10,21,5,'fabric_dark')
    r.face_v(22,50,10,21,5,'fabric_dark')
    r.floor(21,27,4,23,'fabric_light',17)
    for u in [27,32,37,41]:
        r.line([r.p(u,28,17),r.p(u-1,33,17),r.p(u+1,40,17),r.p(u,48,17)],'fabric_light')
        r.line([r.p(u+.5,28,17),r.p(u-.5,33,17),r.p(u+1.5,40,17),r.p(u+.5,48,17)],'glass_light')
    for v in [31,39,46]:r.line([r.p(26,v,17),r.p(41,v,17)],'navy_light')
    r.line([r.p(23,49,17),r.p(42,49,17),r.p(42,28,17)],'fabric_dark')
    # Foot-end trim and a small folded blanket on the right bedside cabinet.
    r.box(43,26,1.5,25,5,5,'wood_light','wood_dark','wood')
    r.box(3,55,7,4,17,1.5,'fabric_light','navy_dark','fabric')
    r.mug(7,56,19,'paper')
    # Wall vent and small pinboard add bedroom character without repeated plants.
    r.wall(True,5,56,7,9,'wood_dark')
    r.wall(True,6,57,5,7,'base')
    for z in [58,60,62]:r.wall(True,6,z,5,.5,'wood_shade')
    # Tidy pair of slippers beside the rug, one small basket at the chair.
    for u,v in [(49,35),(53,36)]:
        r.plan_shape(u,v,3,6,1,.5,'navy_dark')
        r.floor(u,v,3,3,'fabric_light',2)
    r.box(49,19,6,6,0,7,'wood_light','wood_dark','wood')
    r.floor(50,20,4,4,'wood_shade',8)
    r.line([r.p(51,22,7),r.p(51,22,15)],'gold_light')
    r.line([r.p(53,22,7),r.p(53,22,13)],'wood_light')
    return r
