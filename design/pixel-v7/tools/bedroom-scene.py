"""Individually composed bedroom: lake blue, warm timber, native 288x320."""


def bedroom(Room,palette):
    r=Room(palette,{
        'wall':'#DEE3C9','wall_side':'#C8D5BF','wall_light':'#F9F2D7','panel':'#A3B69C','outline':'#455045',
        'floor':'#BAA57D','floor_light':'#D5C399','floor_shade':'#8F8468','grout':'#A39372','base':'#9A9F7D',
        'wood':'#9D7850','wood_light':'#C8A16A','wood_dark':'#705238','wood_shade':'#473B2E',
        'fabric':'#4A9CA0','fabric_light':'#ACDAD0','fabric_dark':'#34717C','fabric_edge':'#2B535E',
        'fabric_mid':'#6AB5B4','fabric_glint':'#D0E8D8','linen_shadow':'#D5D8BD',
        'navy':'#3E6972','navy_light':'#78AFAB','navy_dark':'#2F4C55',
        'gold':'#D7B762','gold_light':'#F6DC94','gold_dark':'#AE8B4F',
        'map_blue':'#71AFAC','map_land':'#DDCC82','map_light':'#ECE0A7',
        'glass':'#A1DDE0','glass_dark':'#6DABB3','glass_light':'#ECF4DA',
    })
    r.shell(boards=True);r.smooth_walls();r.parquet(width=6)
    r.opening(False,10,16,35,29)
    r.opening(False,31,16,35,29)
    r.wall(False,10,51,16,1,'glass_light');r.wall(False,31,51,16,1,'glass_light')
    # Daylight reaches the deliberately empty path between bed and desk.
    for u in [18,27,36]:
        r.floor(u,12,7,12,'wall_light',.1)
        r.floor(u,25,7,5,'wall_light',.1)
    r.line([r.p(6,0,69),r.p(16,0,67),r.p(28,0,69),r.p(39,0,67),r.p(50,0,69)],'panel')
    for u,z in [(10,68),(20,68),(30,68),(40,68),(48,69)]:
        x,y=r.p(u,0,z)
        r.detail(x-1,y-.5,4,5,'glass_light');r.detail(x-.5,y,2,3,'gold_light')
    # Framed map: one large wall feature, fine coastal silhouettes, inset mat.
    for a,z,w,h,c in [(19,37,35,28,'wood_dark'),(19.5,37.5,34,27,'wood_light'),(20.5,38.5,32,25,'wall_light'),(21,39,31,24,'map_blue')]:r.wall(True,a,z,w,h,c)
    land=[
        '000000000000000000000000000000','000011000000000000000000000000',
        '000111100000000000001110000000','001111110000000000111111100000',
        '001111111000000011111111110000','000111111000001111111111111000',
        '000011110000001111111001111000','000001110000000111111000110000',
        '000000111000000011100000000000','000000111000000011100000000000',
        '000000110000000001000000110000','000000100000000000000001111000',
        '000000000000000000000001111100','000000000000000000000000110000',
        '000000000000000000000000000000',
    ]
    for row,values in enumerate(land):
        for col,char in enumerate(values):
            if char=='1':r.wall(True,21.5+col*.98,40+(14-row)*1.45,.98,1.45,'map_light' if (row+col)%9==0 else 'map_land')
    for z in [45,52,59]:r.wall(True,22,z,29,.25,'glass_dark')
    # A slim desk with a compact drawer, rather than a second large storage unit.
    for u,v in [(13,2),(42,2),(13,8),(42,8)]:r.box(u,v,1.5,1.5,0,20)
    r.box(33,1,10,8,3,16,'wood_light','wood_dark','wood')
    for z in [7,13]:
        r.face_v(34,9,z,8,.5,'wood_dark');r.face_v(37,9,z+3,2,.5,'wood_shade')
    r.box(11,0,34,10,20,1.5,'wood_light','wood_dark','wood')
    r.line([r.p(12,9.5,21.5),r.p(44,9.5,21.5)],'wood_dark')
    for u,v,length in [(15,3,8),(30,2,5),(37,6,5)]:
        r.line([r.p(u,v,21.5),r.p(u+length,v,21.5)],'wood')
        r.line([r.p(u+1,v+.5,21.5),r.p(u+length-1,v+.5,21.5)],'gold_light')
    r.box(15,3,5,3.5,21.5,4.5,'navy_light','navy_dark','navy')
    r.face_v(16,6.5,22.5,2.5,2,'navy_dark')
    for u in [16.5,17.5]:r.face_v(u,6.5,23,.25,1,'glass_light')
    r.line([r.p(15.5,3,26),r.p(15.5,3,31)],'wood_dark')
    r.floor(23,3,9,5,'wood',22)
    r.floor(23,3,4,5,'paper',22.5);r.floor(27.5,3,4,5,'wall_light',22.5)
    for v in [4,5.5,7]:
        r.line([r.p(24,v,22.5),r.p(26,v,22.5)],'panel')
        r.line([r.p(28.5,v,22.5),r.p(30.5,v,22.5)],'panel')
    r.mug(36,3,21.5)
    # One bedside cabinet, on the far side of the bed. No foreground chair or basket.
    r.box(2,20,8,8,0,16,'wood_light','wood_dark','wood')
    r.face_u(10,21,4,6,8,'navy');r.face_u(10,23,10,2,.5,'navy_dark')
    x,y=r.p(6,24,16)
    r.polygon([(x-2.5,y),(x,y-1),(x+2.5,y),(x,y+1)],'wood_dark')
    r.line([(x,y),(x,y-7)],'brass')
    r.polygon([(x-2.5,y-11),(x+2,y-11),(x+4,y-6),(x-4,y-6)],'gold_dark')
    r.polygon([(x-2,y-10.5),(x+1.5,y-10.5),(x+3,y-6.5),(x-3,y-6.5)],'gold_light')
    r.detail(x-1.5,y-9.5,1,4,'paper')
    # Teal pendant hangs in the back corner, separate from the large map.
    r.wall(True,8,54,.5,19,'wood_dark')
    x,y=r.p(0,8,53)
    r.polygon([(x-3.5,y-2),(x,y-3.5),(x+3.5,y-2),(x+3.5,y+5),(x,y+6.5),(x-3.5,y+5)],'navy')
    r.polygon([(x-3,y),(x+3,y),(x+3,y+4.5),(x,y+6),(x-3,y+4.5)],'navy_light')
    r.rect(x-3,y+2,6,1.5,'glass_light')
    r.plan_shape(19,27,33,28,0,2,'floor_shade')
    r.plan_shape(18,26,33,28,.25,2,'fabric_light')
    r.plan_shape(19,27,31,26,.5,2,'fabric')
    r.line([r.p(21,52,.5),r.p(48,52,.5)],'glass_light')
    # The bed occupies less than one fifth of the floor plan; walkways stay visible.
    for u,v in [(15,28),(42,28),(15,48),(42,48)]:r.box(u,v,1.5,1.5,0,6)
    r.box(12,26,2,24,4,22,'wood_light','wood_dark','wood')
    r.face_u(14,28,14,20,9,'wood_dark');r.face_u(14,29,15,18,7,'wood')
    r.box(14,27,31,23,5,3,'wood_light','wood_dark','wood')
    r.face_v(16,50,8,27,4,'linen_shadow');r.face_u(45,29,8,19,4,'linen_shadow')
    r.plan_shape(15,28,29,21,12,1.5,'paper')
    r.line([r.p(17,49,11),r.p(42,49,11)],'wall_light')
    # Cut-corner pillows have a narrow contact shadow, rather than a black outline.
    for v in [30,39.5]:
        pts=[(16,v+1),(17,v),(21.5,v+.5),(22,v+2),(21.5,v+7),(20.5,v+8),(16.5,v+7.5),(15.5,v+6)]
        r.polygon([r.p(u,b,13) for u,b in pts],'linen_shadow')
        r.polygon([r.p(u+.25,b-.25,14) for u,b in pts],'paper')
        r.line([r.p(17,v+1,14),r.p(20.5,v+1.5,14)],'wall_light')
        r.line([r.p(16.5,v+6.5,14),r.p(17.5,v+7,14)],'linen_shadow')
    # Duvet side drapes, short folds and softly irregular woven bands.
    r.face_u(44,29,7,19,5,'fabric_dark');r.face_v(24,49,7,19,5,'fabric_dark')
    for u in [27,34,40]:r.face_v(u,49,8,.5,3,'fabric')
    for v in [32,39,45]:r.face_u(44,v,8,.5,3,'fabric')
    r.polygon([r.p(23,28,13),r.p(44,28,13),r.p(44,47.5,13),r.p(42.5,49,13),r.p(24,49,13),r.p(23,47,13)],'fabric')
    r.polygon([r.p(23,28,14),r.p(26,28,14),r.p(25,33,14),r.p(26,40,14),r.p(25,48,14),r.p(23.5,48,14)],'fabric_light')
    for u in [29,34.5,40]:
        r.polygon([r.p(u,29,13.5),r.p(u+1,29,13.5),r.p(u,34,13.5),r.p(u+1.5,41,13.5),r.p(u+.5,47,13.5),r.p(u-.5,47,13.5),r.p(u+.5,41,13.5),r.p(u-1,34,13.5)],'fabric_mid')
        r.line([r.p(u+.5,30,14),r.p(u-.5,34,14),r.p(u+1,40,14),r.p(u,46,14)],'fabric_light')
    for u,v in [(26,32),(33,38),(38,44)]:
        r.line([r.p(u,v,14),r.p(u+3,v+.5,14)],'fabric_glint')
        r.line([r.p(u+.5,v+1,14),r.p(u+3.5,v+1.5,14)],'fabric_dark')
    r.line([r.p(25,48.5,13),r.p(42,48.5,13)],'fabric_light')
    r.face_u(45,27,5,23,3,'wood_dark')
    r.line([r.p(45,28,8),r.p(45,49,8)],'wood_light')
    return r
