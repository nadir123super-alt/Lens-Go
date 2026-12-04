"""Four distinct compositions. Room drawing primitives are supplied by the caller."""


def bedroom(Room, palette):
    r=Room(palette,{
        'wall':'#E9D1F5','wall_side':'#C8AEDF','wall_light':'#FFF0FC','panel':'#9473B4','outline':'#533A6C',
        'floor':'#D8B18C','floor_light':'#F0D2AA','floor_shade':'#AB8267','grout':'#BB9072','base':'#B98E70',
        'wood':'#A46D43','wood_light':'#DEAD6B','wood_dark':'#71472F','wood_shade':'#483126',
        'fabric':'#B9488D','fabric_light':'#EDA3CD','fabric_dark':'#7F2B64','fabric_edge':'#532448',
        'curtain':'#B68BDC','curtain_light':'#EAD1F8','curtain_dark':'#8355AE','object_edge':'#523B5C',
    })
    r.shell(boards=True)
    r.smooth_walls()
    r.parquet()
    # Low wall panel and LEFT-facing window, unlike the study's right wall window.
    for side in [False,True]:
        r.wall(side,1,3,58,19,'base')
        r.wall(side,1,21,58,2,'wood_light')
    r.opening(False,19,30,33,28,True)
    # Quiet window-side desk: notebook, tiny laptop, one single small windowsill plant.
    for u,v in [(16,2),(49,2),(16,10),(49,10)]:r.box(u,v,2,2,0,20)
    r.box(15,1,36,11,20,2,'wood_light','wood_dark','wood')
    r.box(39,3,11,8,0,19,'wood_light','wood_dark','wood')
    for z in [5,11,17]:
        r.face_v(40,11,z,9,1,'wood_shade')
        r.face_v(43,11,z+2,3,1,'brass')
    r.floor(28,4,9,6,'wood_shade',23)
    r.floor(29,4,7,5,'metal' if 'metal' in r.c else 'glass_dark',24)
    r.face_v(28,4,24,9,6,'wood_shade')
    r.face_v(29,4,25,7,4,'glass')
    r.line([r.p(30,4,27),r.p(34,4,27)],'glass_light')
    r.book(18,6,22,7,5,'book_red')
    r.mug(39,4,23)
    # Small succulent, not the generic tall floor plant and never in front of the bed.
    r.box(47,2,3,3,22,3,'terra_light','wood_dark','terra')
    x,y=r.p(48,3,26)
    r.rect(x,y-5,1,5,'leaf_dark')
    r.rect(x-2,y-4,2,2,'leaf');r.rect(x+1,y-6,2,2,'leaf')
    # Clock above the window; three framed landscape prints above the bed.
    x,y=r.p(34,0,70)
    r.polygon([(x-3,y-4),(x+3,y-4),(x+5,y-2),(x+5,y+2),(x+2,y+5),(x-2,y+5),(x-5,y+2),(x-5,y-2)],'wood_shade')
    r.rect(x-3,y-2,7,5,'paper');r.line([(x,y-2),(x,y+1),(x+2,y+1)],'wood_dark')
    for start,z,w,h in [(12,50,11,14),(28,48,12,17),(45,45,10,19)]:r.picture(True,start,z,w,h,True)
    # Back-right bedside chest, warm lamp and books; bed faces the open foreground.
    r.box(2,43,12,11,0,17,'wood_light','wood_dark','wood')
    r.face_u(14,44,4,9,10,'wood_dark');r.face_u(14,45,5,7,8,'wood')
    r.face_u(14,47,11,3,1,'brass')
    r.book(4,47,18,7,5,'book_blue')
    x,y=r.p(7,46,20)
    r.rect(x-2,y-1,5,2,'wood_shade');r.rect(x,y-9,1,9,'brass')
    r.polygon([(x-3,y-15),(x+3,y-15),(x+5,y-8),(x-5,y-8)],'wood_dark')
    r.polygon([(x-2,y-14),(x+2,y-14),(x+4,y-9),(x-4,y-9)],'paper')
    # Large centred bed, turned 90 degrees from the preceding version.
    r.rug(18,20,37,35,'paper','fabric_dark')
    r.floor(22,23,31,29,'fabric_light',0.6)
    r.box(8,24,3,24,4,25,'wood_light','wood_dark','wood')
    r.face_u(11,26,16,20,10,'wood_dark')
    r.face_u(11,27,17,18,8,'wood_light')
    for u,v in [(12,25),(46,25),(12,46),(46,46)]:r.box(u,v,2,2,0,7)
    r.box(11,24,38,24,6,4,'wood_light','wood_dark','wood')
    r.box(12,25,35,22,10,5,'paper','base','paper')
    for v in [27,37]:
        r.box(14,v,7,8,15,2,'paper','fabric_dark','fabric_light')
        r.line([r.p(15,v+1,18),r.p(19,v+1,18)],'wall_light')
    r.floor(24,25,23,22,'fabric_edge',16)
    r.floor(24,26,22,20,'fabric',17)
    r.face_u(47,26,11,20,5,'fabric_dark')
    r.face_v(24,47,11,23,5,'fabric_dark')
    # Checked linen: crisp light bands lie on the top plane, never blurry stripes.
    for u in [27,34,41]:r.floor(u,26,1,20,'fabric_light',18)
    for v in [29,36,43]:r.floor(24,v,22,1,'fabric_light',18)
    for u in [26,33,40]:r.floor(u,26,1,20,'glass_light',18)
    r.floor(23,25,3,22,'paper',18)
    # Duvet hem and footboard make the bed boundary readable against the rug.
    r.line([r.p(24,47,17),r.p(47,47,17),r.p(47,25,17)],'fabric_edge')
    r.box(47,24,2,24,6,5,'wood_light','wood_dark','wood')
    # A pair of slippers grounds the room without another large decorative prop.
    for u,v in [(50,30),(54,31)]:
        r.floor(u,v,3,6,'fabric_dark',1)
        r.floor(u,v,3,3,'fabric_light',2)
    return r


def kitchen(Room,palette):
    r=Room(palette,{
        'wall':'#FFF09C','wall_side':'#EDCF65','wall_light':'#FFF9D9','panel':'#BA9D36','outline':'#665019',
        'base':'#C1A34A','floor':'#E1BF5B','floor_light':'#FFF0B0','grout':'#B79E42','floor_shade':'#A98C3B',
        'wood':'#9B633D','wood_light':'#DCAB6D','wood_dark':'#663E2A','wood_shade':'#412E25','object_edge':'#463128',
        'cabinet':'#54756A','cabinet_light':'#9DB797','cabinet_dark':'#344D42','metal':'#B8D1C7','metal_dark':'#577C76',
        'fridge':'#5BBCC8','fridge_light':'#A8E8E1','fridge_dark':'#317A88','oven':'#303E37',
    })
    r.shell(tiled=True)
    # Small right-wall service window; open shelves replace the left tall cabinet.
    r.opening(True,19,20,43,18,False)
    for z in [42,58]:
        r.box(12,0,27,6,z,2,'wood_light','wood_shade','wood')
        r.face_v(12,6,z-1,27,1,'wood_shade')
    for u,c in [(15,'teal'),(22,'glass_dark'),(29,'book_red')]:
        r.box(u,2,3,3,44,5,'paper','wood_shade',c)
        r.box(u+1,3,1,1,49,2,'paper','wood_shade','paper')
    for u in [16,24,32]:r.mug(u,2,60,'paper')
    # Kitchen-specific shelf contents: flour canister and a little bread basket.
    r.box(11,1,4,4,60,7,'paper','wood_shade','wall_light')
    r.box(11,1,4,4,67,1,'wood_light','wood_shade','wood')
    r.face_v(12,5,62,2,2,'terra')
    # Hanging utensils separate into dark outlines with small metallic interiors.
    r.wall(False,12,33,25,1,'wood_shade')
    for u in [15,22,29,35]:
        r.line([r.p(u,1,33),r.p(u,1,26)],'metal_dark')
        r.face_v(u-1,1,22,3,4,'wood_shade')
        r.face_v(u,1,23,1,2,'metal')
    # L-shaped worktop. All fronts have recessed walnut panels and toe-kick shadow.
    r.box(6,1,48,14,0,20,'paper','wood_shade','wood')
    r.box(0,15,14,27,0,20,'paper','wood_shade','wood')
    for u in [8,21,34,47]:
        r.face_v(u,15,3,6,14,'wood_shade')
        r.face_v(u+1,15,4,4,12,'wood')
        r.face_v(u+1,15,6,4,1,'wood_light')
        r.face_v(u+2,15,14,2,1,'brass')
    for v in [18,30]:
        r.face_u(14,v,3,10,14,'wood_shade')
        r.face_u(14,v+1,4,8,12,'wood')
        r.face_u(14,v+2,6,6,1,'wood_light')
        r.face_u(14,v+4,14,3,1,'brass')
    # Left hob with a pot, built-in oven and a charcoal extractor hood.
    r.floor(39,3,12,10,'metal_dark',21)
    for u,v in [(41,4),(46,9)]:r.floor(u,v,3,3,'oven',22)
    r.box(40,4,5,5,22,3,'paper','wood_shade','metal')
    r.floor(41,5,3,3,'oven',26)
    r.line([r.p(44,6,24),r.p(48,6,24)],'wood_shade',2)
    r.face_v(38,15,3,14,15,'oven');r.face_v(40,15,5,10,9,'glass_dark')
    r.face_v(41,15,7,8,5,'metal_dark');r.face_v(40,15,15,10,1,'paper')
    r.box(40,0,12,5,43,13,'cabinet_light','cabinet_dark','cabinet')
    r.box(38,0,16,8,41,2,'metal','wood_shade','cabinet_dark')
    # Prep board, vegetables, open cookbook and dishware on the back counter.
    r.floor(23,4,10,8,'wood_light',22)
    r.floor(24,5,8,6,'wood',23)
    for u,v,c in [(25,6,'book_red'),(28,7,'leaf'),(30,8,'brass')]:
        x,y=r.p(u,v,24);r.rect(x-1,y-1,3,3,c);r.rect(x,y-2,1,1,'leaf_dark')
    r.book(9,5,22,8,7,'teal')
    r.mug(18,6,22)
    # Sink on the right arm, with a gooseneck faucet and stacked plates.
    r.floor(2,22,9,12,'metal_dark',21);r.floor(3,23,7,10,'metal',21)
    r.floor(4,24,5,8,'glass',21);r.floor(6,28,1,1,'oven',22)
    r.line([r.p(2,26,22),r.p(2,26,29),r.p(5,26,30),r.p(7,26,28),r.p(7,26,26)],'metal_dark',2)
    r.line([r.p(2,26,23),r.p(2,26,29),r.p(5,26,29)],'paper')
    for z in [22,23,24]:r.floor(4,36,6,5,'paper' if z%2==0 else 'base',z)
    # Right foreground fridge is a tall, saturated aqua silhouette.
    r.box(1,45,14,13,0,42,'fridge_light','fridge_dark','fridge')
    for v,z,w,h in [(46,25,11,15),(46,3,11,20)]:
        r.face_u(15,v,z,w,h,'fridge_dark');r.face_u(15,v+1,z+1,w-2,h-2,'fridge_light')
    r.face_u(15,47,28,1,8,'metal_dark');r.face_u(15,47,12,1,6,'metal_dark')
    r.face_u(15,52,29,3,5,'paper');r.face_u(15,53,33,1,1,'book_red')
    r.box(3,48,7,5,42,4,'wood_light','wood_dark','wood')
    # Closed kitchen island, deliberately away from the counters on three sides.
    r.box(31,30,15,14,0,15,'wood_light','wood_dark','wood')
    r.face_u(46,32,3,10,9,'wood_shade');r.face_u(46,33,4,8,7,'wood')
    r.face_v(33,44,3,11,9,'wood_shade');r.face_v(34,44,4,9,7,'wood')
    r.box(30,29,17,16,15,2,'paper','wood_shade','wood')
    r.book(33,31,17,7,5,'book_red')
    r.box(39,38,5,5,17,2,'paper','terra','terra_light')
    for u,v,c in [(40,39,'brass'),(42,40,'book_red'),(40,41,'leaf')]:
        x,y=r.p(u,v,21);r.rect(x-1,y-1,3,3,c)
    r.rug(43,46,14,11,'paper','brass')
    return r


def bathroom(Room,palette):
    r=Room(palette,{
        'wall':'#C8EDFA','wall_side':'#99CFE8','wall_light':'#F4FBFF','panel':'#689EBF','outline':'#2D516C',
        'base':'#709BB6','floor':'#86BCD4','floor_light':'#D3ECF4','floor_shade':'#4B88AA','grout':'#5F96B7',
        'wood':'#AF754A','wood_light':'#E3B47A','wood_dark':'#7F4D34','wood_shade':'#4E3528','object_edge':'#3E625B',
        'tile':'#529DBF','tile_light':'#A4DBED','tile_edge':'#2E6D95',
        'porcelain':'#FFFDF0','porcelain_shade':'#C0D8CD','porcelain_edge':'#638C84',
        'water':'#36B6C6','water_light':'#89DEE2','metal':'#B5CBD5','metal_dark':'#4E6C85',
    })
    r.shell(tiled=True)
    r.smooth_walls()
    # Warm coral tiles below a large LEFT window; green wall and mirror on right.
    r.wall(False,1,3,58,25,'tile')
    for z in [8,16,24]:r.wall(False,1,z,58,1,'tile_light')
    for u in range(3,58,8):r.line([r.p(u,0,4),r.p(u,0,27)],'tile_edge')
    r.wall(False,1,28,58,2,'paper')
    r.opening(False,21,27,37,28,False)
    r.box(19,0,32,6,31,2,'wood_light','wood_dark','wood')
    # Rolled towels on the sill, no plant repeated from the other rooms.
    for u in [23,28,33]:
        r.box(u,1,4,4,33,3,'paper','porcelain_edge','porcelain_shade')
        r.face_v(u+1,5,34,2,1,'water')
    r.box(43,2,3,3,33,5,'paper','wood_dark','glass_dark')
    # Right-wall washstand and mirror, separate from the left-side freestanding tub.
    r.box(0,30,13,20,0,18,'wood_light','wood_dark','wood')
    r.face_u(13,32,3,16,12,'wood_shade');r.face_u(13,33,4,14,10,'wood')
    r.face_u(13,36,11,6,1,'brass')
    r.box(0,29,14,22,18,2,'porcelain','porcelain_edge','porcelain_shade')
    r.floor(3,34,8,11,'porcelain_edge',21);r.floor(4,35,6,9,'porcelain',22)
    r.floor(5,36,4,7,'glass_light',22)
    r.line([r.p(2,39,22),r.p(2,39,28),r.p(6,39,29),r.p(7,39,27)],'metal_dark',2)
    r.line([r.p(2,39,23),r.p(2,39,28)],'paper')
    for start,z,w,h,c in [(30,35,19,27,'wood_shade'),(31,36,17,25,'wood_light'),(32,37,15,23,'glass_dark'),(33,38,13,21,'glass')]:r.wall(True,start,z,w,h,c)
    r.wall(True,34,40,1,16,'glass_light')
    r.line([r.p(0,36,51),r.p(0,43,51)],'paper')
    r.wall(True,27,48,2,5,'brass');r.wall(True,26,50,4,4,'paper')
    r.wall(True,52,44,2,5,'brass');r.wall(True,51,46,4,4,'paper')
    r.box(2,46,3,3,20,4,'paper','tile_edge','tile')
    # Octagonal bath profile has rounded pixel corners and a continuous dark rim.
    r.floor(14,8,37,21,'floor_shade')
    for u,v in [(18,10),(45,10),(18,24),(45,24)]:r.box(u,v,2,2,0,4,'metal','metal_dark','metal')
    r.plan_shape(14,7,37,21,3,4,'porcelain_edge')
    r.face_v(18,28,3,29,10,'porcelain_shade')
    r.face_u(51,11,3,13,10,'porcelain_shade')
    r.plan_shape(14,7,37,21,14,4,'porcelain_edge')
    r.plan_shape(15,8,35,19,15,4,'porcelain')
    r.plan_shape(18,10,29,15,15,3,'porcelain_edge')
    r.plan_shape(19,11,27,13,15,3,'water')
    r.plan_shape(20,12,25,11,15,3,'water_light')
    r.floor(24,14,16,6,'water',16)
    for u,v,w in [(22,13,7),(32,19,8)]:r.line([r.p(u,v,16),r.p(u+w,v,16)],'paper')
    r.line([r.p(18,28,13),r.p(47,28,13)],'porcelain_edge')
    r.line([r.p(20,27,12),r.p(45,27,12)],'paper')
    r.line([r.p(17,6,16),r.p(17,6,24),r.p(21,6,25),r.p(22,6,22)],'metal_dark',2)
    r.line([r.p(17,6,17),r.p(17,6,24)],'paper')
    # Bath board with folded towel, brass rail and three small care products.
    r.floor(35,6,3,23,'wood_shade',17);r.floor(35,7,2,21,'wood_light',18)
    r.floor(35,14,3,8,'paper',19)
    r.wall(True,9,34,11,1,'wood_shade')
    r.wall(True,10,23,8,11,'tile');r.wall(True,11,24,6,9,'tile_light')
    r.wall(True,11,26,6,1,'paper')
    r.box(0,7,5,17,49,2,'wood_light','wood_dark','wood')
    for v,c,h in [(10,'glass_dark',5),(15,'terra',4),(20,'paper',6)]:r.box(1,v,3,3,51,h,'paper','wood_shade',c)
    r.rug(27,31,26,23,'water','water_light')
    for v in [35,42,49]:r.line([r.p(30,v,1),r.p(48,v,1)],'paper')
    # Wicker laundry basket with folded linen, specific to the bathroom.
    r.box(47,3,10,9,0,11,'wood_light','wood_dark','wood')
    for z in [3,6,9]:r.face_v(48,12,z,8,1,'wood_light')
    r.box(48,4,8,6,11,2,'paper','water','water_light')
    # Tiny wooden bath stool sits in the open front-right corner, not a repeated cat.
    for u,v in [(8,53),(14,53),(8,58),(14,58)]:r.box(u,v,1,1,0,7)
    r.box(7,52,9,7,7,2,'wood_light','wood_dark','wood')
    r.box(9,53,5,4,9,2,'paper','tile_edge','tile_light')
    return r


def livingroom(Room,palette):
    r=Room(palette,{
        'wall':'#FFD1AE','wall_side':'#EE9C84','wall_light':'#FFF2D9','panel':'#C6785B','outline':'#6C4232',
        'floor':'#C58A67','floor_light':'#E4B990','floor_shade':'#8A5742','grout':'#A66F51','base':'#BE8865',
        'wood':'#AF7644','wood_light':'#E5B46D','wood_dark':'#774B30','wood_shade':'#483126','object_edge':'#48352C',
        'fabric':'#377F71','fabric_light':'#91C9A5','fabric_dark':'#24594F','fabric_edge':'#163B37',
        'curtain':'#6C9E75','curtain_light':'#C4D99A','curtain_dark':'#3F6B50','screen':'#293D49',
    })
    r.shell(boards=True);r.smooth_walls();r.parquet()
    # Narrow balcony door at the left edge; the right wall carries NO large window.
    r.opening(False,43,12,7,56,False)
    r.wall(False,49,10,1,49,'wood_light')
    r.wall(False,45,25,1,3,'brass')
    # Television and low media console form a silhouette independent of the sofa.
    r.box(8,1,28,10,0,13,'wood_light','wood_dark','wood')
    for u in [10,23]:
        r.face_v(u,11,3,10,7,'wood_shade');r.face_v(u+1,11,4,8,5,'wood')
        r.face_v(u+5,11,8,2,1,'brass')
    r.wall(False,8,31,27,21,'wood_shade')
    r.wall(False,9,32,25,19,'screen')
    r.wall(False,10,33,23,17,'glass_dark')
    r.polygon([r.p(11,0,48),r.p(22,0,48),r.p(31,0,35),r.p(20,0,35)],'screen')
    r.wall(False,13,46,6,1,'glass')
    r.wall(False,19,31,4,1,'brass')
    r.box(10,4,4,4,13,7,'wood_dark','wood_shade','screen')
    r.box(29,4,4,4,13,7,'wood_dark','wood_shade','screen')
    r.book(18,5,13,7,5,'book_red')
    # Large rug and centre table define a meeting area, not a desk-like strip.
    r.rug(20,21,34,33,'paper','terra')
    r.floor(24,25,26,25,'fabric_light',0.6)
    for v in [28,34,40,46]:r.line([r.p(27,v,1),r.p(47,v,1)],'paper')
    # Sofa turned to run along the RIGHT wall, facing the television.
    for u,v in [(5,16),(18,16),(5,51),(18,51)]:r.box(u,v,2,2,0,4)
    r.box(4,14,4,40,4,23,'fabric_light','fabric_edge','fabric_dark')
    r.face_u(8,17,13,34,11,'fabric_dark')
    for v in [18,35]:
        r.face_u(8,v,15,14,9,'fabric_light')
        r.box(8,v,12,14,5,8,'fabric_light','fabric_dark','fabric')
        r.line([r.p(19,v+1,13),r.p(19,v+12,13)],'paper')
    for v in [14,51]:r.box(4,v,17,3,4,15,'fabric_light','fabric_edge','fabric')
    r.box(8,20,4,7,13,6,'terra_light','terra','rose')
    r.box(8,42,4,7,13,6,'paper','brass','wood_light')
    r.picture(True,17,44,15,18,True)
    r.picture(True,38,42,12,14)
    # Ceiling pendant and narrow display ledge, with green and rust accents.
    r.wall(True,19,66,1,8,'wood_shade')
    x,y=r.p(0,19,65)
    r.polygon([(x-4,y),(x+4,y),(x+7,y+6),(x-7,y+6)],'wood_dark')
    r.polygon([(x-3,y+1),(x+3,y+1),(x+5,y+5),(x-5,y+5)],'paper')
    r.box(0,40,4,14,29,2,'wood_light','wood_dark','wood')
    r.mug(1,43,31,'terra_light')
    r.box(1,49,2,3,31,6,'paper','wood_shade','book_blue')
    # Chamfered low table, edge outline and three separated readable objects.
    for u,v in [(28,28),(39,28),(28,40),(39,40)]:r.box(u,v,2,2,0,10)
    r.plan_shape(26,26,17,18,10,3,'wood_shade')
    r.plan_shape(26,26,17,18,12,3,'wood_dark')
    r.plan_shape(27,27,15,16,13,2,'wood_light')
    r.book(28,29,13,7,6,'book_red')
    r.mug(35,37,13)
    r.box(37,29,3,3,13,5,'paper','terra','terra_light')
    x,y=r.p(38,30,18);r.line([(x,y),(x,y-5)],'leaf_dark');r.rect(x-1,y-7,3,3,'rose')
    # Front-left ottoman and floor plant deliberately differ from study placement.
    r.box(45,15,10,12,0,7,'brass','wood_dark','wood')
    r.box(44,14,12,14,7,3,'wood_light','terra','terra_light')
    r.line([r.p(47,16,10),r.p(53,16,10)],'paper')
    r.plant(55,5,0,25)
    return r
