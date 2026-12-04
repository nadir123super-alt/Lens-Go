"""Original, individually authored inventory sprites for Lens Go.

Each painter draws on the actual 64-cell canvas. All shading is discrete;
there is no vector rasterization, anti-aliasing, blur or pixelation filter.
No application pages, achievements, accounts or remote services are changed.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import argparse, hashlib, json, math, zipfile

PROJECT = Path(__file__).resolve().parents[2]
SIZE = 64
P = {
    'ink':'#302C47','edge':'#563242',
    'cream':'#FFF3D4','white':'#FFFFF5','ivory':'#ECDDBD',
    'gold0':'#8B5536','gold1':'#DE8D22','gold2':'#FFD32D','gold3':'#FFEC84',
    'wood0':'#6E4337','wood1':'#A5673D','wood2':'#CD934F','wood3':'#EAB96F','wood4':'#FFDA98',
    'red0':'#702C50','red1':'#CB2B6E','red2':'#FF5A99','red3':'#FFACCF','red4':'#FFE4CF',
    'blue0':'#243C78','blue1':'#205CCE','blue2':'#3CAEFF','blue3':'#AAEFFF','blue4':'#F1FBFF',
    'teal0':'#235566','teal1':'#1794AA','teal2':'#4BD8CA','teal3':'#C8F0D5',
    'green0':'#274F40','green1':'#298F31','green2':'#9CDB33','green3':'#D7F86C','green4':'#EFF9BC',
    'purple0':'#443261','purple1':'#7D3CC8','purple2':'#B56AFF','purple3':'#E6B6FF','purple4':'#FAECFF',
    'metal0':'#43536F','metal1':'#7D9AB6','metal2':'#C1DCEB','metal3':'#F1F8FF',
    'water0':'#236BB1','water1':'#43B3E5','water2':'#BAEFFF',
}
im = None
d = None

def col(c): return P.get(c,c)
def rect(x,y,w,h,c): d.rectangle((x,y,x+w-1,y+h-1),fill=col(c))
def poly(points,c): d.polygon(points,fill=col(c))
def line(points,c,w=1): d.line(points,fill=col(c),width=w)
def oval(x,y,w,h,c): d.ellipse((x,y,x+w-1,y+h-1),fill=col(c))
def arc(box,start,end,c,w=1): d.arc(box,start,end,fill=col(c),width=w)
def dot(x,y,c): rect(x,y,1,1,c)

def paw(x,y,c='cream',scale=1):
    s=scale
    for xx,yy in [(0,1),(3,0),(6,1)]: rect(x+xx*s,y+yy*s,2*s,2*s,c)
    poly([(x+2*s,y+4*s),(x+5*s,y+3*s),(x+7*s,y+5*s),(x+6*s,y+7*s),(x+s,y+7*s),(x,y+5*s)],c)

def fish_label(x,y,c='cream'):
    oval(x,y,12,7,c)
    poly([(x+10,y+3),(x+16,y),(x+16,y+7)],c)

def kibble(x,y,c='gold1'):
    poly([(x+1,y),(x+3,y),(x+4,y+2),(x+3,y+4),(x,y+3),(x,y+1)],c)
    rect(x+1,y,2,1,'gold3')

def food_bowl():
    # Empty, broad ceramic food dish; a visible foot and warm glazed side.
    poly([(9,29),(55,29),(51,47),(47,51),(18,51),(13,47)],'red0')
    poly([(11,29),(52,29),(49,46),(45,49),(19,49),(15,46)],'red1')
    poly([(12,30),(46,30),(44,43),(40,48),(19,48),(16,45)],'red2')
    poly([(14,32),(19,33),(21,46),(18,46)],'red3')
    oval(8,20,48,21,'red0');oval(9,20,46,19,'red3')
    oval(12,22,40,14,'red4');oval(15,24,34,10,'gold0')
    oval(16,25,32,8,'ivory');oval(18,27,28,6,'cream')
    arc((10,20,53,37),192,306,'white')
    line([(21,50),(44,50)],'red3');rect(23,51,18,2,'red0')
    paw(29,39,'cream');dot(17,36,'white')

def cat_food():
    # Gusseted bag with a cat-shaped label and a small kibble illustration.
    poly([(18,7),(45,7),(48,12),(48,50),(51,54),(47,58),(16,58),(13,53),(17,47),(16,13)],'green0')
    poly([(19,9),(43,9),(44,14),(43,48),(47,54),(44,56),(18,56),(16,53),(20,47)],'green1')
    poly([(20,11),(39,11),(39,50),(42,54),(20,54),(19,50)],'green2')
    poly([(42,12),(46,12),(46,49),(48,54),(44,56),(41,49)],'teal0')
    rect(18,9,28,3,'gold2');rect(20,9,23,1,'gold3')
    line([(20,14),(37,14)],'green4');line([(20,17),(20,42)],'green3')
    poly([(23,23),(26,21),(30,24),(33,21),(37,24),(38,35),(34,39),(26,38),(22,34)],'cream')
    rect(26,29,2,2,'green0');rect(33,29,2,2,'green0');rect(30,33,2,1,'red1')
    fish_label(23,43,'green0');rect(27,44,4,1,'gold3')
    kibble(43,52);kibble(49,54,'wood1');kibble(51,49)
    line([(21,54),(39,54)],'green3')

def water_bowl():
    poly([(10,30),(54,30),(50,47),(45,51),(19,51),(14,47)],'blue0')
    poly([(12,30),(51,30),(48,46),(43,49),(20,49),(16,46)],'blue1')
    poly([(14,32),(43,32),(42,46),(38,48),(20,48),(17,45)],'blue2')
    line([(16,35),(18,43),(21,46)],'blue3',2)
    oval(8,21,48,20,'blue0');oval(9,21,46,18,'blue3')
    oval(13,24,38,12,'blue0');oval(14,25,36,10,'water0')
    oval(17,27,31,7,'water1');line([(20,28),(24,27),(29,27)],'blue4')
    line([(33,30),(39,30),(42,29)],'water2');rect(25,32,9,1,'water2')
    arc((10,21,53,37),195,294,'white');rect(26,51,14,2,'blue0')
    poly([(33,40),(36,44),(35,47),(32,48),(30,46),(30,44)],'blue3')
    dot(32,44,'white')

def cat_puree():
    # A single torn treat sachet, not a can or a bag of biscuits.
    poly([(22,9),(32,7),(37,11),(43,51),(41,55),(30,57),(26,53),(21,13)],'red0')
    poly([(23,13),(35,11),(41,51),(39,54),(31,55),(28,51)],'red1')
    poly([(24,13),(30,12),(36,51),(31,53),(29,49)],'red2')
    line([(25,17),(29,42)],'red3',2)
    poly([(21,10),(24,8),(26,10),(29,7),(32,9),(35,8),(37,11),(24,14)],'metal2')
    poly([(25,8),(26,5),(30,5),(32,8)],'red4');rect(27,5,3,1,'cream')
    poly([(26,24),(36,22),(39,36),(29,38)],'cream')
    poly([(28,28),(32,26),(35,29),(33,31),(29,31)],'red1')
    poly([(33,28),(36,26),(37,31)],'red1')
    line([(30,48),(39,46)],'gold3');line([(31,51),(40,49)],'red3')

def bib():
    # Soft triangular bandana with neck opening, folded edges and tiny print.
    poly([(15,15),(21,13),(26,19),(37,19),(42,13),(48,15),(49,28),(34,53),(30,53),(14,29)],'blue0')
    poly([(16,17),(21,15),(25,23),(39,23),(43,15),(46,17),(46,28),(33,50),(31,50),(17,28)],'blue2')
    poly([(20,24),(27,27),(37,27),(44,23),(44,29),(32,48),(20,29)],'gold2')
    poly([(21,25),(28,29),(35,29),(42,26),(42,30),(32,46),(22,30)],'gold3')
    poly([(25,31),(29,33),(33,43),(31,45)],'gold2')
    line([(19,28),(31,48),(33,48),(45,28)],'blue3')
    line([(19,19),(21,20),(23,25)],'blue4')
    for x,y in [(25,29),(36,30),(30,37)]:rect(x,y,2,2,'cream')
    paw(28,29,'red1');rect(43,16,2,2,'cream')

def goat_milk():
    # Cylindrical powder tin with a goat pictogram instead of generated text.
    oval(15,46,35,12,'purple0');rect(15,15,35,36,'purple0')
    rect(17,16,31,34,'purple1');rect(18,18,25,31,'purple2')
    poly([(43,17),(47,18),(47,49),(43,52),(41,48)],'purple1')
    oval(16,46,32,9,'purple1');oval(18,45,27,8,'purple2')
    rect(18,27,26,17,'cream');rect(18,24,26,4,'gold3')
    poly([(24,31),(22,28),(23,26),(26,30),(28,29),(34,29),(37,26),(39,27),(37,31),(38,36),(34,41),(28,41),(23,36)],'gold0')
    poly([(26,31),(31,30),(36,31),(36,36),(33,40),(29,40),(25,36)],'white')
    rect(27,33,1,2,'ink');rect(34,33,1,2,'ink');rect(30,37,2,1,'red2')
    poly([(23,32),(20,32),(23,35)],'ivory');poly([(38,32),(41,31),(39,35)],'ivory')
    oval(14,10,37,13,'purple0');oval(15,10,35,11,'purple3')
    oval(18,11,28,7,'purple4');arc((17,10,47,19),185,288,'white')
    line([(19,21),(19,41)],'purple3');rect(22,49,12,1,'purple3')

def fur_ball():
    # A plush yarn toy: tufted silhouette and designed curved fibre clusters.
    poly([(15,24),(18,18),(23,18),(26,14),(32,15),(37,13),(40,17),(45,17),(46,22),(50,25),(49,31),(52,36),(48,39),(47,45),(42,47),(38,51),(33,50),(28,52),(23,48),(18,48),(17,43),(13,40),(15,35),(12,30)],'purple0')
    oval(15,17,34,33,'purple1');oval(16,17,29,29,'purple2')
    poly([(20,22),(25,19),(32,18),(35,20),(28,23),(24,28),(21,35),(17,35),(18,28)],'purple3')
    line([(27,19),(25,25),(26,33),(31,40),(38,45)],'purple0')
    line([(30,20),(28,26),(29,32),(33,37),(42,42)],'purple3',2)
    line([(37,20),(34,28),(35,34),(40,37),(46,37)],'purple0')
    line([(22,32),(29,28),(37,29),(43,33)],'purple4')
    line([(18,38),(24,36),(31,37),(38,42),(39,48)],'purple3')
    line([(21,44),(28,42),(33,45),(34,49)],'purple0')
    for x,y in [(20,20),(24,17),(17,27),(38,17),(45,26),(46,42),(26,48)]:rect(x,y,2,1,'purple3')
    line([(46,44),(50,47),(53,47),(55,45),(55,42)],'purple1')

def litter_box():
    # Clean open tray; pale litter and a scoop in the back-right corner.
    poly([(8,24),(16,16),(49,16),(56,23),(53,47),(46,53),(16,51),(11,46)],'teal0')
    poly([(10,27),(53,27),(51,45),(45,50),(17,48),(13,44)],'teal1')
    poly([(11,29),(43,31),(43,47),(18,46),(15,43)],'teal2')
    oval(9,16,46,20,'teal0');oval(10,17,44,17,'teal3')
    oval(14,19,36,12,'teal0');oval(16,21,32,9,'ivory')
    poly([(18,24),(23,21),(40,22),(47,26),(40,29),(23,29)],'cream')
    for x,y in [(21,24),(26,25),(35,24),(40,26),(30,28),(43,23)]:rect(x,y,2,1,'gold2')
    line([(13,32),(15,41),(18,43)],'teal3',2)
    poly([(43,14),(46,12),(48,15),(45,29),(41,28)],'blue0')
    poly([(44,14),(46,14),(43,27),(42,27)],'blue2')
    poly([(40,25),(48,27),(46,34),(39,32)],'blue0')
    poly([(41,27),(46,28),(44,32),(40,31)],'blue2')
    for x,y in [(42,28),(44,29),(41,30)]:rect(x,y,1,2,'blue0')
    rect(23,41,12,3,'teal1');rect(26,42,6,1,'teal3')

def cat_brush():
    # Slicker brush, pins above the pad and an angled wooden/pink handle.
    poly([(33,34),(39,33),(52,49),(51,55),(46,57),(41,54),(29,39)],'red0')
    poly([(35,36),(38,35),(49,50),(49,53),(46,54),(43,52),(32,39)],'red2')
    line([(35,38),(46,51)],'red3',2);oval(45,51,3,3,'red0')
    poly([(10,18),(17,10),(37,13),(43,20),(40,35),(32,41),(14,35),(9,28)],'purple0')
    poly([(12,20),(18,13),(36,16),(40,21),(37,33),(31,37),(16,32),(12,27)],'purple2')
    poly([(15,20),(20,16),(34,19),(37,23),(34,31),(30,34),(18,30),(14,26)],'metal0')
    poly([(17,20),(21,18),(33,21),(35,24),(32,30),(28,31),(18,27)],'metal1')
    for y,xs in [(19,[20,25]),(23,[18,23,28,33]),(27,[19,24,29]),(30,[26])]:
        for x in xs:line([(x,y),(x,y-3)],'metal3');dot(x,y-3,'white')
    line([(13,20),(18,15),(22,15)],'purple4')

def cat_can():
    # Low wet-food tin: silvery pull-ring lid, a coral paper band and fish label.
    rect(13,24,38,24,'metal0');oval(13,39,38,15,'metal0')
    rect(15,25,34,23,'red1');oval(15,39,34,12,'red1')
    rect(16,27,28,17,'red2');poly([(44,27),(48,25),(48,46),(44,49)],'red0')
    oval(12,15,40,20,'metal0');oval(13,15,38,18,'metal2')
    oval(16,17,32,13,'metal1');oval(17,18,30,11,'metal3')
    arc((14,15,49,31),195,308,'white');arc((18,19,46,28),8,150,'metal1')
    oval(28,19,11,7,'metal0');oval(29,19,9,5,'metal2');oval(31,20,5,2,'metal0')
    rect(31,25,3,3,'metal1');rect(32,25,1,2,'white')
    fish_label(23,36,'cream');rect(26,38,2,1,'red1')
    rect(17,32,2,10,'red3');line([(18,48),(26,50),(38,50)],'metal3')

def chew_stick():
    # A natural matatabi chew twig with jute-wrapped middle, bark and knots.
    poly([(10,39),(13,34),(42,18),(49,16),(53,19),(53,24),(49,28),(20,46),(14,48),(10,44)],'wood0')
    poly([(12,39),(15,36),(43,20),(49,18),(51,20),(50,24),(47,26),(19,44),(14,45),(12,43)],'wood2')
    line([(15,37),(28,30),(45,21)],'wood4',2)
    line([(18,42),(31,34),(45,26)],'wood1')
    oval(10,37,8,10,'gold0');oval(11,38,6,8,'wood3');oval(12,40,3,4,'wood1');dot(13,40,'wood4')
    poly([(24,27),(31,24),(41,34),(34,39),(24,32)],'gold0')
    poly([(25,27),(30,26),(38,34),(34,37),(26,31)],'ivory')
    for x,y in [(26,28),(29,26),(29,31),(32,29),(32,34),(35,32)]:line([(x,y),(x+2,y+2)],'gold1')
    line([(20,35),(19,32),(20,29)],'wood0');line([(44,24),(43,21)],'wood0')
    dot(47,19,'cream');line([(35,37),(38,41),(42,41)],'ivory')

def laser_pointer():
    # A blue/silver pocket laser. The red emitter is visible, no beam backdrop.
    poly([(13,44),(15,38),(41,13),(46,11),(51,16),(50,21),(24,48),(18,51)],'blue0')
    poly([(16,43),(18,39),(41,16),(46,14),(48,17),(47,20),(23,45),(18,48)],'blue2')
    line([(18,40),(39,19)],'blue3',2)
    poly([(34,20),(39,15),(46,21),(41,26)],'metal0')
    poly([(36,19),(39,17),(44,21),(41,24)],'metal2')
    poly([(41,13),(44,10),(48,10),(54,16),(54,19),(50,23)],'metal0')
    poly([(44,12),(47,12),(52,16),(52,18),(50,20)],'metal2')
    poly([(47,12),(50,14),(49,16),(46,15)],'red0');rect(48,13,2,2,'red2');dot(48,13,'red4')
    poly([(26,29),(29,27),(32,30),(29,33)],'blue0');rect(28,28,2,2,'gold2')
    line([(15,45),(11,49),(12,54),(17,55),(22,51)],'metal1')

def dried_fish():
    # Two little dried fish with curled tails, scored flesh and browned edges.
    poly([(12,29),(17,21),(25,18),(33,20),(43,28),(50,25),(50,33),(46,34),(46,39),(40,35),(28,37),(20,35)],'wood0')
    poly([(15,28),(19,23),(25,21),(31,23),(42,31),(47,29),(47,33),(43,33),(44,36),(39,33),(28,34),(20,32)],'gold2')
    poly([(18,25),(24,22),(30,24),(37,29),(29,29),(23,31),(18,29)],'gold3')
    poly([(25,21),(27,17),(31,21)],'gold0');poly([(27,34),(31,39),(35,35)],'gold0')
    rect(19,26,2,2,'wood0');dot(19,26,'cream')
    line([(28,26),(25,31)],'gold0');line([(33,28),(30,33)],'gold0')
    poly([(16,44),(23,39),(32,39),(39,44),(46,42),(45,49),(40,48),(32,53),(22,51)],'gold0')
    poly([(19,44),(25,41),(31,42),(38,46),(43,45),(42,47),(32,50),(24,48)],'wood3')
    rect(23,43,2,2,'wood0');line([(31,44),(29,48)],'gold1');rect(26,41,4,1,'gold3')

def teaser_wand():
    # Flexible rod and string with one dangling feather cluster; no extra toys.
    line([(10,53),(28,31),(39,14)],'wood0',4)
    line([(11,52),(29,30),(39,13)],'wood3',2)
    line([(10,53),(17,44)],'red0',5);line([(10,51),(16,44)],'red2',3)
    line([(39,13),(45,11),(50,14),(52,19),(51,24),(46,29),(45,34)],'purple1')
    rect(39,12,2,3,'gold3')
    oval(40,31,12,11,'gold0');oval(41,31,10,9,'gold2');rect(43,33,3,2,'cream')
    poly([(43,38),(43,47),(37,54),(35,51),(37,42)],'blue0')
    poly([(42,39),(41,46),(37,51),(38,44)],'blue2');line([(41,41),(38,48)],'blue3')
    poly([(47,38),(51,43),(51,52),(48,55),(45,48),(44,41)],'red0')
    poly([(47,39),(49,43),(49,51),(47,48),(46,42)],'red2');line([(47,41),(48,48)],'red3')

def cat_grass():
    # Only this asset contains a plant. Bright, distinct individual grass blades.
    poly([(16,35),(49,35),(45,54),(41,58),(23,58),(19,54)],'wood0')
    poly([(18,36),(46,36),(43,53),(40,55),(24,55),(21,52)],'clay' if 'clay' in P else 'red1')
    poly([(19,37),(37,37),(38,53),(25,55),(22,51)],'red2')
    oval(15,29,35,14,'wood0');oval(16,29,33,11,'red3');oval(19,31,27,7,'wood0')
    oval(21,32,23,5,'gold0')
    blades=[([(24,35),(18,17),(20,11),(24,21),(27,34)],'green1'),
      ([(28,35),(25,13),(28,6),(30,15),(31,35)],'green2'),
      ([(32,35),(33,10),(37,7),(36,20),(35,35)],'green1'),
      ([(36,35),(41,16),(47,12),(43,25),(40,35)],'green2'),
      ([(23,35),(17,28),(13,21),(20,23),(28,35)],'green2'),
      ([(30,35),(29,23),(31,17),(33,27),(33,35)],'green3'),
      ([(38,35),(44,28),(50,25),(46,34),(43,36)],'green3')]
    for pts,c in blades:poly(pts,c)
    line([(28,9),(28,24),(30,33)],'green4');line([(43,18),(39,31)],'green4')
    line([(20,16),(23,27)],'green3');rect(24,45,2,6,'red3')
    paw(30,44,'red4')

def cardboard_box():
    # Open flaps reveal an empty interior; consistent shallow three-quarter view.
    poly([(13,27),(34,19),(53,28),(51,49),(33,57),(14,48)],'wood0')
    poly([(15,29),(33,37),(33,54),(16,46)],'wood2')
    poly([(34,37),(51,30),(49,47),(34,54)],'wood1')
    poly([(15,28),(34,21),(51,28),(33,36)],'wood0')
    poly([(19,28),(34,23),(47,28),(33,33)],'gold0')
    poly([(13,27),(7,19),(26,12),(34,20)],'wood0')
    poly([(14,25),(10,20),(26,14),(31,20)],'wood3')
    poly([(34,20),(40,12),(57,19),(53,28)],'wood0')
    poly([(36,20),(41,15),(54,20),(51,26)],'wood2')
    poly([(14,28),(33,36),(27,43),(8,33)],'wood0')
    poly([(14,30),(30,36),(26,40),(11,33)],'wood4')
    poly([(34,36),(52,28),(57,35),(39,44)],'wood0')
    poly([(36,36),(51,30),(54,34),(40,41)],'wood3')
    line([(17,39),(17,45),(31,51)],'wood3');line([(37,48),(46,44)],'wood2')
    poly([(23,42),(27,44),(27,50),(23,48)],'ivory')
    for x,y in [(39,46),(42,45),(45,44)]:line([(x,y),(x,y+3)],'wood0')

def freeze_dried():
    # Re-sealable cream/blue pouch, with actual irregular pale meat cubes.
    poly([(18,9),(44,9),(47,13),(45,43),(49,53),(45,57),(16,57),(13,53),(17,43),(16,14)],'blue0')
    poly([(19,12),(43,12),(42,42),(46,52),(43,55),(18,55),(16,52),(20,42)],'blue1')
    poly([(20,16),(40,16),(40,44),(43,51),(19,51),(21,42)],'cream')
    poly([(20,16),(24,16),(24,43),(22,48),(20,48)],'white')
    rect(18,11,26,3,'blue3');line([(20,17),(40,17)],'gold2')
    fish_label(23,23,'blue1');dot(26,25,'cream')
    poly([(23,35),(30,33),(38,36),(38,45),(26,48),(22,43)],'blue0')
    poly([(25,36),(29,35),(33,38),(30,42),(25,41)],'gold2')
    poly([(30,41),(35,38),(37,41),(35,45),(30,45)],'ivory')
    rect(26,36,3,2,'cream');rect(32,40,3,2,'white')
    for x,y in [(44,48),(51,50),(47,54)]:
        poly([(x,y),(x+4,y-1),(x+7,y+1),(x+6,y+5),(x+2,y+6),(x-1,y+3)],'gold0')
        poly([(x,y),(x+4,y),(x+6,y+2),(x+2,y+3)],'cream')
        poly([(x+2,y+3),(x+6,y+2),(x+5,y+4),(x+2,y+5)],'gold2')

def scratch_board():
    # Inclined corrugated cardboard lounger; grain follows its upper plane.
    poly([(8,38),(38,20),(56,29),(55,45),(25,58),(8,49)],'wood0')
    poly([(10,39),(38,23),(54,30),(25,48)],'wood3')
    poly([(10,41),(25,49),(25,55),(10,47)],'wood1')
    poly([(27,49),(54,32),(53,43),(27,55)],'wood2')
    poly([(14,39),(38,26),(49,31),(25,45)],'gold0')
    poly([(16,39),(39,28),(46,31),(25,43)],'ivory')
    for k in range(9):
        x,y=17+k*3,39-k
        line([(x,y),(x+5,y+3)],'wood2')
        dot(x+1,y,'cream')
    for x,y in [(31,49),(35,47),(39,45),(43,43),(47,41)]:
        poly([(x,y),(x+2,y-1),(x+3,y),(x+2,y+2),(x,y+2)],'wood0')
    line([(11,46),(24,53)],'wood3');line([(28,52),(51,41)],'wood3')

def cat_bed():
    # A padded cave bed with little ear seams, no cat baked into the asset.
    poly([(9,39),(10,28),(15,19),(15,10),(20,9),(26,15),(35,14),(42,8),(47,9),(49,21),(54,30),(55,42),(51,51),(42,56),(23,56),(13,51)],'teal0')
    poly([(11,38),(13,28),(18,20),(18,12),(20,12),(26,18),(36,17),(43,11),(45,12),(46,23),(51,31),(52,42),(48,49),(40,53),(24,53),(16,49)],'teal1')
    poly([(14,34),(17,25),(23,20),(33,18),(40,20),(45,26),(43,28),(33,23),(23,26),(18,35),(17,44),(13,43)],'teal2')
    poly([(18,19),(19,14),(23,19)],'red3');poly([(39,18),(43,13),(44,21)],'red2')
    oval(18,24,30,29,'teal0');oval(21,27,24,22,'wood0')
    oval(20,39,26,12,'red0');oval(21,39,24,10,'red2')
    oval(23,40,19,6,'red3');line([(26,41),(31,40),(37,41)],'red4')
    line([(21,35),(23,30),(27,27),(33,26)],'teal3')
    line([(17,49),(25,53),(37,53),(44,51)],'teal2')
    for x,y in [(15,29),(17,25),(20,23),(38,21),(42,24)]:rect(x,y,1,2,'teal3')

def cat_tree():
    # Three supported perches, one cubby and a safely attached dangling ball.
    poly([(9,53),(40,47),(56,53),(55,58),(22,61),(8,57)],'wood0')
    poly([(10,53),(40,49),(53,53),(22,58)],'wood3')
    poly([(22,58),(53,53),(53,56),(22,60)],'wood1')
    rect(15,27,6,27,'wood0');rect(16,27,4,26,'ivory')
    for y in range(29,52,3):line([(16,y),(19,y+1)],'gold1')
    rect(40,15,6,37,'wood0');rect(41,15,4,36,'wood3')
    for y in range(18,49,3):line([(41,y),(44,y+1)],'wood1')
    poly([(29,12),(42,8),(54,12),(54,16),(42,20),(29,16)],'purple0')
    poly([(30,12),(42,10),(52,12),(41,16)],'purple3')
    poly([(30,16),(41,19),(52,15)],'purple1')
    poly([(8,25),(19,22),(31,26),(31,30),(19,34),(8,30)],'purple0')
    poly([(9,25),(19,24),(29,26),(19,30)],'purple3')
    poly([(9,29),(19,32),(29,29)],'purple1')
    poly([(26,37),(37,30),(50,35),(50,48),(38,54),(26,48)],'wood0')
    poly([(27,38),(38,33),(48,36),(38,41)],'wood3')
    poly([(28,40),(37,43),(37,51),(28,47)],'wood2')
    poly([(39,42),(48,38),(48,47),(39,51)],'wood1')
    oval(29,41,7,8,'purple0');rect(30,46,5,4,'purple0')
    rect(31,44,2,3,'wood0');rect(28,39,1,5,'wood4')
    line([(51,16),(51,25)],'wood0');oval(48,24,7,7,'red0');oval(49,24,5,5,'red2');rect(50,25,2,1,'red4')

def cat_wheel():
    # A common feline exercise wheel: clear through-hole, tread, side depth.
    poly([(14,53),(40,49),(55,54),(55,58),(24,61),(11,57)],'wood0')
    poly([(15,53),(41,51),(52,54),(24,58)],'wood3')
    poly([(24,58),(52,54),(52,57),(24,60)],'wood1')
    rect(19,43,5,12,'wood0');rect(20,43,3,11,'wood3')
    rect(44,43,5,11,'wood0');rect(45,44,3,9,'wood2')
    # The far ring makes the wheel's width visible. Cut-out stays transparent.
    oval(15,5,39,49,'wood0');oval(16,5,37,47,'wood1')
    oval(19,9,29,37,(0,0,0,0))
    oval(10,7,39,49,'wood0');oval(11,7,37,47,'wood3')
    oval(14,10,31,41,'gold0');oval(16,12,27,37,'teal0')
    oval(19,15,21,31,(0,0,0,0))
    arc((13,9,45,51),118,274,'wood4',2)
    arc((15,11,43,49),300,72,'wood1')
    arc((17,13,41,47),5,164,'teal1',2)
    for x,y in [(18,16),(16,22),(15,29),(16,36),(19,43),(24,47),(31,48),(36,44),(40,38),(41,30),(40,22)]:
        line([(x,y),(x+2,y+1)],'teal2')
    rect(15,25,1,5,'cream');line([(20,52),(25,54),(32,54)],'wood4')

def cat_carrier():
    # A structured canvas carrier, with reinforced base, mesh and two handles.
    arc((22,6,42,28),180,355,'blue0',4)
    arc((24,8,40,26),185,352,'blue2',2)
    poly([(14,20),(42,16),(52,22),(55,49),(50,56),(16,56),(10,50),(10,27)],'blue0')
    poly([(14,22),(41,18),(49,24),(52,48),(48,53),(17,53),(13,48),(12,28)],'blue1')
    poly([(14,25),(40,21),(45,26),(44,49),(17,51),(14,47)],'blue2')
    poly([(44,22),(49,25),(52,47),(48,51),(45,48)],'blue1')
    poly([(17,28),(37,25),(41,30),(41,44),(37,48),(18,48),(16,44)],'blue0')
    poly([(19,29),(36,27),(38,31),(38,43),(35,45),(20,45),(18,42)],'metal0')
    for y in range(30,44,3):line([(20,y),(36,y)],'metal1')
    for x in range(21,37,3):line([(x,29),(x,43)],'blue3')
    line([(15,26),(17,22),(39,19)],'blue3')
    line([(18,28),(35,25),(40,28),(42,32),(42,44)],'gold2')
    rect(41,31,2,5,'gold0');rect(41,31,2,2,'gold3')
    poly([(11,48),(16,52),(48,52),(53,48),(52,53),(48,56),(16,56),(11,52)],'wood0')
    line([(17,53),(46,53)],'wood3')
    poly([(45,33),(50,34),(50,41),(45,40)],'red1');rect(46,35,3,3,'cream')
    rect(17,55,5,3,'blue0');rect(44,55,5,3,'blue0')

ITEMS = [
 ('food-bowl','饭碗',food_bowl),('cat-food','猫粮',cat_food),('water-bowl','水碗',water_bowl),
 ('cat-puree','猫条',cat_puree),('bib','口水巾',bib),('goat-milk','羊奶粉',goat_milk),
 ('fur-ball','毛球',fur_ball),('litter-box','猫砂盆',litter_box),('cat-brush','猫梳子',cat_brush),
 ('cat-can','猫罐头',cat_can),('chew-stick','磨牙棒',chew_stick),('laser-pointer','激光笔',laser_pointer),
 ('dried-fish','小鱼干',dried_fish),('teaser-wand','逗猫棒',teaser_wand),('cat-grass','猫草',cat_grass),
 ('cardboard-box','纸箱子',cardboard_box),('freeze-dried','冻干零食',freeze_dried),('scratch-board','猫抓板',scratch_board),
 ('cat-bed','猫窝',cat_bed),('cat-tree','猫爬架',cat_tree),('cat-wheel','小猫跑步机',cat_wheel),
 ('cat-carrier','猫咪外出包',cat_carrier),
]

def main():
    global im,d
    parser=argparse.ArgumentParser()
    parser.add_argument('--output',type=Path,default=PROJECT/'design/achievement-items/review-v1')
    parser.add_argument('--only',nargs='*')
    args=parser.parse_args();out=args.output;out.mkdir(parents=True,exist_ok=True)
    assets=PROJECT/'assets/images/achievement-items/v1';assets.mkdir(parents=True,exist_ok=True)
    selected=[item for item in ITEMS if not args.only or item[0] in args.only]
    manifest=[]
    for n,(slug,label,painter) in enumerate(selected):
        im=Image.new('RGBA',(SIZE,SIZE),(0,0,0,0));d=ImageDraw.Draw(im);painter()
        native=out/'64px'/f'{n+1:02d}-{label}.png';native.parent.mkdir(exist_ok=True);im.save(native,optimize=True)
        for scale in [2,4]:
            folder=out/f'{SIZE*scale}px';folder.mkdir(exist_ok=True)
            im.resize((SIZE*scale,SIZE*scale),Image.Resampling.NEAREST).save(folder/f'{n+1:02d}-{label}.png',optimize=True)
        im.save(assets/f'{slug}.png',optimize=True)
        opaque=im.getchannel('A');bbox=opaque.getbbox()
        assert bbox and min(bbox[:2])>=3 and max(bbox[2:])<=62,(slug,bbox)
        assert set(opaque.tobytes())=={0,255},slug
        manifest.append({'id':slug,'name':label,'file':f'{slug}.png','size':[64,64],'bounds':list(bbox),'colors':len(im.getcolors(4096))-1,'sha256':hashlib.sha256((assets/f'{slug}.png').read_bytes()).hexdigest()})
    cols=min(6,len(selected));rows=math.ceil(len(selected)/cols)
    sheet=Image.new('RGBA',(cols*64,rows*64))
    font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',22)
    small=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',16)
    large=ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc',34)
    cw,ch=216,254
    preview=Image.new('RGB',(cols*cw+48,rows*ch+130),'#FFF4DC');pd=ImageDraw.Draw(preview)
    pd.text((26,18),'小猫的生活用品',font=large,fill='#302C47')
    pd.text((28,66),f'{len(selected)} 件原创像素素材 · 透明背景 · 原生 64 × 64',font=small,fill='#806957')
    for n,(slug,label,_) in enumerate(selected):
        sprite=Image.open(assets/f'{slug}.png');sheet.alpha_composite(sprite,(n%cols*64,n//cols*64))
        x,y=24+n%cols*cw,110+n//cols*ch
        pd.rounded_rectangle((x,y,x+cw-12,y+ch-12),radius=6,fill='#FFFBF0')
        up=sprite.resize((192,192),Image.Resampling.NEAREST);preview.paste(up,(x+6,y+2),up)
        pd.text((x+cw//2-6,y+203),label,font=font,fill='#302C47',anchor='mt')
        pd.text((x+12,y+12),f'{n+1:02d}',font=small,fill='#A48C75')
    preview.save(out/'物品像素总览.png',optimize=True)
    sheet.save(out/'物品图集.png',optimize=True);sheet.save(assets/'atlas.png',optimize=True)
    record={'version':1,'nativeSize':64,'columns':cols,'rows':rows,'items':manifest,'technique':'individually authored Python/Pillow pixel raster; no image generation API'}
    for target in [out/'manifest.json',assets/'manifest.json']:target.write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    paths={}
    for slug,_,_ in selected:
        image=Image.open(assets/f'{slug}.png').convert('RGBA');runs={}
        for y in range(SIZE):
            x=0
            while x<SIZE:
                rgba=image.getpixel((x,y))
                if rgba[3]==0:x+=1;continue
                start=x
                while x<SIZE and image.getpixel((x,y))==rgba:x+=1
                color='#'+bytes(rgba[:3]).hex();runs[color]=runs.get(color,'')+f'M{start} {y}h{x-start}v1h-{x-start}Z'
        paths[slug]=[{'color':color,'d':path} for color,path in runs.items()]
    (PROJECT/'components/pixel/cat-asset-paths.json').write_text(json.dumps(paths,separators=(',',':'))+'\n',encoding='utf-8')
    with zipfile.ZipFile(out/'小猫用品像素素材.zip','w',compression=zipfile.ZIP_DEFLATED) as archive:
        for folder in ['64px','128px','256px']:
            for p in (out/folder).glob('*.png'):archive.write(p,str(p.relative_to(out)))
        for name in ['manifest.json','物品像素总览.png','物品图集.png']:archive.write(out/name,name)
    print(json.dumps({'items':len(selected),'output':str(out),'project_assets':str(assets),'sizes':[64,128,256],'transparent':True},ensure_ascii=False))

if __name__=='__main__':main()
