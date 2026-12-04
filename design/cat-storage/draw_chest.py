"""Original 48-cell isometric chest, with closed and open lid poses."""
from pathlib import Path
from PIL import Image,ImageDraw
import json

ROOT=Path(__file__).resolve().parents[2]
P={'edge':'#48303A','deep':'#693226','dark':'#94442B','wood':'#CC772D','warm':'#EDA33E','light':'#FFD16E','shine':'#FFF0B1',
   'metal':'#354B68','steel':'#6B9AB2','glint':'#C7EBF3','gold':'#E5AD22','goldHi':'#FFEF8C','inside':'#62412F'}

def render(opened):
    im=Image.new('RGBA',(48,48));d=ImageDraw.Draw(im)
    def poly(points,c):d.polygon(points,fill=P[c])
    def line(points,c,w=1):d.line(points,fill=P[c],width=w)
    def rect(x,y,w,h,c):d.rectangle((x,y,x+w-1,y+h-1),fill=P[c])
    # Box body: light front, cooler/darker side; no cast ground shadow.
    poly([(4,20),(18,12),(44,19),(44,35),(29,44),(4,36)],'edge')
    poly([(6,22),(28,29),(28,41),(6,34)],'wood')
    poly([(7,23),(25,29),(25,38),(7,33)],'warm')
    poly([(30,29),(42,22),(42,34),(30,41)],'dark')
    for points in [[(7,27),(27,33)],[(7,31),(27,37)],[(31,33),(41,27)],[(31,37),(41,31)]]:line(points,'deep')
    line([(8,26),(15,28),(22,29)],'light');line([(10,30),(18,33),(24,34)],'light')
    line([(33,36),(37,34)],'wood')
    # Reinforced bottom rail and short, solid feet.
    poly([(5,34),(29,42),(43,34),(43,37),(29,46),(5,38)],'edge')
    line([(7,35),(29,42),(41,35)],'light')
    rect(7,38,3,2,'deep');rect(28,44,3,2,'deep');rect(40,37,3,2,'deep')
    if opened:
        # Lifted lid is hinged at the far rim, revealing the actual empty cavity.
        poly([(12,4),(27,1),(44,8),(44,20),(29,26),(11,18)],'edge')
        poly([(14,5),(27,3),(42,9),(42,18),(29,23),(13,17)],'warm')
        poly([(16,7),(27,5),(39,10),(39,16),(29,20),(16,15)],'dark')
        line([(17,8),(27,6),(37,10)],'light');line([(18,13),(28,17),(36,14)],'wood')
        for x,y in [(20,6),(34,9)]:line([(x,y),(x,y+9)],'metal',2)
        poly([(5,20),(19,13),(44,20),(29,29)],'edge')
        poly([(8,21),(19,16),(40,21),(29,26)],'inside')
        poly([(12,21),(20,18),(35,22),(29,24)],'deep')
        line([(6,20),(29,28),(43,20)],'light',2)
        rect(18,16,3,2,'gold');rect(35,20,3,2,'gold')
    else:
        # Barrel lid: discrete broad wood planes, not a shaded vector curve.
        poly([(4,21),(4,16),(7,12),(16,8),(20,7),(40,13),(44,17),(44,21),(29,30)],'edge')
        poly([(6,20),(6,16),(9,13),(18,10),(21,9),(38,14),(41,17),(41,20),(29,27)],'wood')
        poly([(8,15),(18,11),(21,10),(37,15),(30,19),(27,22),(7,17)],'light')
        poly([(7,18),(27,24),(29,22),(39,17),(41,19),(29,27),(7,21)],'warm')
        line([(10,14),(20,10),(36,15)],'shine')
        line([(12,17),(29,22),(38,17)],'wood')
        line([(8,20),(27,26)],'light')
        # Two iron bands wrap over the lid and down the front.
        for x,y in [(11,12),(28,13)]:
            poly([(x,y),(x+3,y+1),(x+4,y+14),(x+1,y+13)],'metal')
            line([(x+1,y+1),(x+2,y+11)],'steel')
        line([(6,22),(29,29),(42,22)],'deep')
    # Front latch; open and closed sprites share the body and its lock plate.
    poly([(18,27),(24,29),(24,36),(18,34)],'deep')
    poly([(19,28),(23,29),(23,34),(19,33)],'gold')
    rect(20,29,2,2,'goldHi');rect(21,32,1,2,'deep')
    for x,y in [(7,24),(26,30),(40,25)]:rect(x,y,1,1,'shine')
    return im

def runs(im):
    result={}
    for y in range(48):
        x=0
        while x<48:
            rgba=im.getpixel((x,y))
            if not rgba[3]:x+=1;continue
            start=x
            while x<48 and im.getpixel((x,y))==rgba:x+=1
            color='#'+bytes(rgba[:3]).hex();result[color]=result.get(color,'')+f'M{start} {y}h{x-start}v1h-{x-start}Z'
    return [{'color':color,'d':path} for color,path in result.items()]

if __name__=='__main__':
    out=ROOT/'assets/images/cat-storage';out.mkdir(parents=True,exist_ok=True)
    paths={};sheet=Image.new('RGB',(480,240),'#FFF3D7')
    for i,opened in enumerate([False,True]):
        key='open' if opened else 'closed';im=render(opened);im.save(out/f'chest-{key}.png',optimize=True);paths[key]=runs(im)
        up=im.resize((192,192),Image.Resampling.NEAREST);sheet.paste(up,(24+i*240,24),up)
    (ROOT/'components/pixel/storage-chest-paths.json').write_text(json.dumps(paths,separators=(',',':'))+'\n',encoding='utf-8')
    sheet.save(ROOT/'design/cat-storage/chest-overview.png');print('Authored closed/open 48px chest; transparent PNG and exact pixel SVG paths.')
