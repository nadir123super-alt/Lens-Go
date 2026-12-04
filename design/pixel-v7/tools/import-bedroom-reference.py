"""User explicitly requested using their bedroom reference unchanged.

Keep the largest illustrated component, fill internal white highlights, and discard
the disconnected screenshot controls. Never redraw or resample the bed's pixels.
"""
from pathlib import Path
from PIL import Image, ImageDraw
from collections import deque
import hashlib
import json

root=Path(__file__).resolve().parents[1]
source=root/'references/user-quality-target/bedroom-reference.png'
image=Image.open(source).convert('RGB')
w,h=image.size
# Keep screenshot frame/border pixels from joining the illustration component.
# This loose outline includes the little front step and excludes every UI control.
region=Image.new('L',(w,h))
ImageDraw.Draw(region).polygon([(339,44),(671,202),(671,478),(497,565),(497,604),(440,630),(409,614),(409,605),(341,639),(323,639),(5,479),(5,209)],fill=255)
candidate=bytearray(w*h)
for y in range(h):
    for x in range(w):
        rgb=image.getpixel((x,y))
        candidate[y*w+x]=int(min(rgb)<239 and region.getpixel((x,y))>0)
seen=bytearray(w*h)
largest=[]
for start in range(w*h):
    if seen[start] or not candidate[start]:continue
    queue=deque([start]);seen[start]=1;component=[]
    while queue:
        pos=queue.popleft();component.append(pos)
        x,y=pos%w,pos//w
        for xx,yy in [(x-1,y),(x+1,y),(x,y-1),(x,y+1)]:
            if 0<=xx<w and 0<=yy<h:
                index=yy*w+xx
                if candidate[index] and not seen[index]:seen[index]=1;queue.append(index)
    if len(component)>len(largest):largest=component
assert len(largest)>100000,'Room illustration must be the primary component.'
silhouette=bytearray(w*h)
for pos in largest:silhouette[pos]=1
# Fill white linen/highlights inside the scene, preserving their original RGB.
outside=bytearray(w*h);queue=deque()
for x in range(w):
    for y in [0,h-1]:
        index=y*w+x
        if not silhouette[index] and not outside[index]:outside[index]=1;queue.append(index)
for y in range(h):
    for x in [0,w-1]:
        index=y*w+x
        if not silhouette[index] and not outside[index]:outside[index]=1;queue.append(index)
while queue:
    pos=queue.popleft();x,y=pos%w,pos//w
    for xx,yy in [(x-1,y),(x+1,y),(x,y-1),(x,y+1)]:
        if 0<=xx<w and 0<=yy<h:
            index=yy*w+xx
            if not silhouette[index] and not outside[index]:outside[index]=1;queue.append(index)
mask=Image.new('L',(w,h));mask.putdata([0 if outside[i] else 255 for i in range(w*h)])
cutout=image.convert('RGBA');cutout.putalpha(mask)
bounds=mask.getbbox();cutout=cutout.crop(bounds)
cutout.putdata([pixel if pixel[3] else (0,0,0,0) for pixel in cutout.getdata()])
output=root/'assets/room-bedroom-reference.png';cutout.save(output)
report={'source':str(source.relative_to(root)),'asset':str(output.relative_to(root)),'sourceSHA256':hashlib.sha256(source.read_bytes()).hexdigest(),'crop':list(bounds),'assetSize':list(cutout.size),'resampled':False,'sourceRGBPreserved':True,'removed':'disconnected screenshot controls and surrounding background','mode':'User-provided reference reused at explicit request, not original artwork.'}
(root/'five-rooms-verification/bedroom-reference-import.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(report,ensure_ascii=False))
