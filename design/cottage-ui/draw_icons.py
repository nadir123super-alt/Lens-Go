"""Authored material icons, with integer cell SVG runs for RN and web."""
from pathlib import Path
from PIL import Image,ImageDraw
import json

ROOT=Path(__file__).resolve().parents[2]
P={'edge':'#302342','dark':'#693340','wood':'#F28725','light':'#FFD957',
 'paper':'#FFF5B6','white':'#FFFFFF','green':'#239B45','leaf':'#B1EE42',
 'teal':'#299CE9','sky':'#A9EDFF','blue':'#2356AC','clay':'#F35D46',
 'rose':'#FFB466','gold':'#FFCF23','shade':'#C05B20',
 'violet':'#9A61F2','violetHi':'#DBC3FF','berry':'#DF347E','berryHi':'#FFA0CA'}

im=None;d=None
def rect(x,y,w,h,c):d.rectangle((x,y,x+w-1,y+h-1),fill=P.get(c,c))
def poly(pts,c):d.polygon(pts,fill=P.get(c,c))
def line(pts,c,w=1):d.line(pts,fill=P.get(c,c),width=w)
def oval(x,y,w,h,c):d.ellipse((x,y,x+w-1,y+h-1),fill=P.get(c,c))
def book():
 poly([(2,5),(4,4),(10,5),(12,7),(14,5),(20,4),(22,5),(22,19),(14,20),(12,22),(10,20),(2,19)],'edge')
 poly([(3,6),(5,5),(10,6),(11,8),(11,19),(9,18),(3,18)],'leaf')
 poly([(13,8),(15,6),(20,5),(21,6),(21,18),(15,18),(13,19)],'green')
 poly([(4,6),(9,7),(10,8),(10,17),(8,16),(4,16)],'white')
 poly([(14,8),(16,7),(20,6),(20,16),(16,16),(14,17)],'paper')
 rect(11,8,2,12,'wood')
 for y in [9,12,15]:rect(5,y,4,1,'light');rect(15,y,4,1,'shade')
def camera():
 poly([(3,7),(7,7),(8,4),(14,4),(16,7),(21,7),(22,9),(22,19),(20,21),(3,21),(1,19),(1,9)],'edge')
 rect(2,9,19,9,'clay');rect(3,8,17,2,'rose');rect(3,18,17,2,'wood')
 rect(9,5,5,3,'light');rect(3,11,3,5,'dark');rect(17,10,3,2,'paper')
 oval(7,9,10,10,'edge');oval(8,10,8,8,'light');oval(9,11,6,6,'blue');rect(10,11,3,2,'sky');rect(10,11,2,1,'white')
def mic():
 oval(8,2,8,13,'edge');oval(9,3,6,11,'gold');rect(10,4,2,7,'paper')
 for y in [5,8,11]:rect(11,y,3,1,'wood')
 line([(5,10),(5,14),(8,17),(15,17),(18,14),(18,10)],'edge',2)
 rect(7,15,9,1,'light');rect(11,18,2,3,'wood');rect(7,21,10,1,'edge');rect(8,20,8,1,'gold')
def search():
 oval(2,2,15,15,'edge');oval(3,3,13,13,'gold');oval(5,5,9,9,'sky');rect(6,5,4,2,'white');rect(5,7,2,3,'paper')
 poly([(14,13),(16,13),(22,19),(22,22),(19,22),(13,16)],'edge');line([(16,15),(20,19)],'wood',2);rect(20,20,1,1,'light')
def home():
 poly([(2,10),(11,2),(13,2),(22,10),(21,12),(20,12),(20,21),(4,21),(4,12),(2,12)],'edge')
 poly([(3,10),(12,3),(21,10),(20,11),(12,5),(4,11)],'clay')
 rect(5,11,14,9,'light');rect(6,12,12,7,'paper');rect(10,13,5,8,'dark');rect(11,14,3,6,'wood');rect(13,17,1,1,'gold')
 rect(6,13,3,4,'blue');rect(7,13,1,3,'sky');rect(16,13,2,4,'blue');rect(4,21,16,1,'wood')
def chat():
 poly([(4,3),(20,3),(22,5),(22,16),(20,18),(12,18),(7,22),(7,18),(4,18),(2,16),(2,5)],'edge')
 poly([(4,4),(19,4),(21,6),(21,15),(19,17),(11,17),(8,20),(8,17),(4,17),(3,15),(3,6)],'teal')
 rect(5,5,13,1,'sky');rect(5,6,1,7,'sky')
 for x in [7,11,15]:rect(x,10,2,2,'paper')
def speaker():
 poly([(2,9),(7,9),(13,4),(15,4),(15,20),(13,20),(7,15),(2,15)],'edge')
 rect(3,10,5,4,'wood');poly([(8,10),(13,6),(13,18),(8,14)],'gold');line([(12,8),(12,15)],'paper')
 line([(17,8),(19,10),(19,14),(17,16)],'teal');line([(20,5),(23,9),(23,15),(20,19)],'wood')
def award():
 poly([(6,14),(11,14),(9,23),(6,20),(3,22)],'teal');poly([(12,14),(17,14),(21,22),(17,20),(15,23)],'clay')
 oval(4,2,16,16,'edge');oval(5,3,14,14,'gold');oval(7,5,10,10,'paper')
 poly([(12,6),(13,9),(16,9),(14,11),(15,14),(12,12),(9,14),(10,11),(8,9),(11,9)],'wood')
def settings():
 poly([(9,2),(15,2),(15,5),(18,5),(18,8),(21,8),(21,15),(18,15),(18,18),(15,18),(15,21),(8,21),(8,18),(5,18),(5,15),(2,15),(2,8),(5,8),(5,5),(9,5)],'edge')
 poly([(10,3),(14,3),(14,6),(17,6),(17,9),(20,9),(20,14),(17,14),(17,17),(14,17),(14,20),(9,20),(9,17),(6,17),(6,14),(3,14),(3,9),(6,9),(6,6),(10,6)],'violet')
 rect(10,4,3,2,'violetHi');oval(7,7,10,10,'blue');oval(8,8,8,8,'paper');oval(10,10,4,4,'gold')
def phone():
 poly([(4,3),(8,3),(10,8),(8,11),(12,15),(15,13),(21,16),(21,20),(18,22),(14,21),(8,17),(3,11),(2,6)],'edge')
 poly([(4,4),(7,4),(9,8),(7,10),(11,16),(15,15),(16,14),(20,17),(20,19),(17,21),(13,19),(7,15),(3,9),(3,6)],'green')
 line([(4,5),(5,8)],'leaf',2);line([(15,16),(18,18)],'leaf',2)
def mail():
 rect(2,5,20,15,'edge');rect(3,6,18,12,'paper');poly([(3,7),(12,13),(21,7),(21,10),(12,16),(3,10)],'wood')
 line([(3,17),(8,12)],'light');line([(20,17),(15,12)],'light');rect(4,7,4,1,'white')
def lock():
 oval(6,2,12,14,'edge');oval(8,4,8,10,'light');rect(9,5,6,7,'paper');rect(4,10,16,12,'edge');rect(5,11,14,9,'gold');rect(6,12,3,6,'paper');oval(10,13,4,4,'dark');rect(11,16,2,3,'dark')
def user():
 oval(8,2,9,9,'edge');oval(9,3,7,7,'light');rect(10,4,2,2,'paper');poly([(4,21),(4,17),(7,13),(16,13),(20,17),(20,21)],'edge');poly([(5,20),(5,17),(8,14),(15,14),(19,17),(19,20)],'teal');rect(8,15,4,1,'sky')
def star():
 poly([(11,2),(13,2),(16,8),(22,9),(22,11),(17,15),(18,22),(16,22),(12,19),(7,22),(5,22),(6,15),(1,11),(1,9),(8,8)],'edge')
 poly([(12,4),(15,9),(20,10),(16,14),(17,20),(12,17),(7,20),(8,14),(3,10),(9,9)],'gold');poly([(12,5),(12,12),(8,14),(9,10)],'paper')
def stop():rect(5,5,14,14,'edge');rect(6,6,12,12,'clay');rect(7,7,9,2,'rose')

def runs(image):
 colors={}
 for y in range(image.height):
  x=0
  while x<image.width:
   color=image.getpixel((x,y))
   if color[3]==0:x+=1;continue
   start=x
   while x<image.width and image.getpixel((x,y))==color:x+=1
   value='#'+bytes(color[:3]).hex();colors[value]=colors.get(value,'')+f'M{start} {y}h{x-start}v1h-{x-start}Z'
 return [{'color':c,'d':path} for c,path in colors.items()]

def main():
 global im,d
 result={};out=ROOT/'design/cottage-ui/icons';out.mkdir(parents=True,exist_ok=True)
 functions={'home':home,'camera':camera,'book':book,'mic':mic,'search':search,'chat':chat,'speaker':speaker,'award':award,'settings':settings,'phone':phone,'mail':mail,'lock':lock,'user':user,'star':star,'stop':stop}
 sheet=Image.new('RGB',(5*120,3*120),'#FAE7BC')
 for n,(name,painter) in enumerate(functions.items()):
  im=Image.new('RGBA',(24,24));d=ImageDraw.Draw(im);painter();im.save(out/(name+'.png'))
  variants={24:im,16:im.resize((16,16),Image.Resampling.NEAREST),32:Image.new('RGBA',(32,32))};variants[32].alpha_composite(im,(4,4))
  result[name]={str(size):runs(variant) for size,variant in variants.items()}
  preview=im.resize((96,96),Image.Resampling.NEAREST);sheet.paste(preview,((n%5)*120+12,(n//5)*120+12),preview)
 (ROOT/'components/pixel/cottage-icon-paths.json').write_text(json.dumps(result,separators=(',',':'))+'\n',encoding='utf-8')
 sheet.save(out/'overview.png');print('Authored',len(result),'icons at 16/24/32 native cells.')

if __name__=='__main__':main()
