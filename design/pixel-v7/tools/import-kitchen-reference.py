"""Import the user-provided kitchen. Preserve furnishings; remove screenshot UI.

The expand control covers only a narrow grey pedestal strip. Reconstruct that
plain strip from adjacent, unobscured material; preserve every other opaque RGB.
"""
from pathlib import Path
from PIL import Image, ImageDraw
from collections import deque
import hashlib
import json

root=Path(__file__).resolve().parents[1]
source=root/'references/user-quality-target/kitchen-reference.png'
original=Image.open(source).convert('RGB')
image=original.copy()
w,h=image.size
region=Image.new('L',(w,h))
ImageDraw.Draw(region).polygon([(288,45),(480,141),(480,384),(232,508),(39,418),(39,169)],fill=255)
# The screenshot control overlaps no furniture, worktop or tile floor.
repair=Image.new('L',(w,h))
for x in range(440,479):
    top=round(605-x*.5)
    bottom=round(623-x*.5)
    for y in range(top,bottom+1):
        image.putpixel((x,y),(114,114,114) if y<bottom-1 else (8,1,3))
        repair.putpixel((x,y),255)

background=original.getpixel((10,40))
candidate=bytearray(w*h)
for y in range(h):
    for x in range(w):
        rgb=image.getpixel((x,y))
        candidate[y*w+x]=int(region.getpixel((x,y))>0 and max(abs(rgb[i]-background[i]) for i in range(3))>18)
seen=bytearray(w*h);largest=[]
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
assert len(largest)>110000
silhouette=bytearray(w*h)
for pos in largest:silhouette[pos]=1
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
cutout.putdata([cutout.getpixel((x,y)) if cutout.getpixel((x,y))[3] else (0,0,0,0) for y in range(cutout.height) for x in range(cutout.width)])
output=root/'assets/room-kitchen-reference.png';cutout.save(output)
evidence=root/'five-rooms-verification'
before_alignment=evidence/'kitchen-cutout-before-wall-alignment.png'
cutout.save(before_alignment)
# The screenshot has unequal isometric wall lengths (247px vs 192px).
# Map its three architectural planes into the bedroom's symmetric 660x589 frame.
# Vertical wall edges stay vertical; the floor uses its own isometric plane.
source_points=[(288,46),(41,170),(41,413),(233,509),(480,385),(480,142)]
target_points=[(330,0),(0,165),(0,424),(330,589),(660,424),(660,165)]
source_center=(288,289)
target_center=(330,259)
source_points=[(x-bounds[0],y-bounds[1]) for x,y in source_points]
source_center=(source_center[0]-bounds[0],source_center[1]-bounds[1])

def inverse_triangle(target,source):
    (x0,y0),(x1,y1),(x2,y2)=target
    determinant=x0*(y1-y2)+x1*(y2-y0)+x2*(y0-y1)
    def solve(values):
        v0,v1,v2=values
        a=(v0*(y1-y2)+v1*(y2-y0)+v2*(y0-y1))/determinant
        b=(v0*(x2-x1)+v1*(x0-x2)+v2*(x1-x0))/determinant
        c=(v0*(x1*y2-x2*y1)+v1*(x2*y0-x0*y2)+v2*(x0*y1-x1*y0))/determinant
        return a,b,c
    return solve([p[0] for p in source])+solve([p[1] for p in source])

aligned=Image.new('RGBA',(660,589))
# Complete the tiny clipped pedestal tip; no furniture is reconstructed.
padded=Image.new('RGBA',(cutout.width, max(cutout.height,source_points[3][1]+1)))
padded.paste(cutout,(0,0))
pd=ImageDraw.Draw(padded)
pd.polygon([(source_points[3][0]-4,cutout.height-1),(source_points[3][0]+4,cutout.height-1),source_points[3]],fill=(8,1,3,255))
for index in range(6):
    target=[target_center,target_points[index],target_points[(index+1)%6]]
    source_triangle=[source_center,source_points[index],source_points[(index+1)%6]]
    warped=padded.transform(aligned.size,Image.Transform.AFFINE,inverse_triangle(target,source_triangle),resample=Image.Resampling.NEAREST)
    triangle_mask=Image.new('L',aligned.size)
    ImageDraw.Draw(triangle_mask).polygon(target,fill=255)
    aligned.paste(warped,(0,0),triangle_mask)
aligned.save(output)
repair.save(evidence/'kitchen-pedestal-repair-mask.png')
report={
    'source':source.relative_to(root).as_posix(),'asset':output.relative_to(root).as_posix(),
    'sourceSHA256':hashlib.sha256(source.read_bytes()).hexdigest(),
    'crop':list(bounds),'assetSize':list(aligned.size),'resampled':True,
    'verificationAsset':before_alignment.relative_to(root).as_posix(),
    'beforeAlignmentSize':list(cutout.size),
    'geometryAlignment':{'targetCanvas':[660,589],'sourcePerimeter':source_points,'targetPerimeter':target_points,'sourceCenter':source_center,'targetCenter':target_center,'method':'Six affine triangles on the two wall planes and the floor; nearest-neighbour sampling.','wallHalfWidth':330,'wallRise':165,'wallHeight':259},
    'sourceRGBPreservedExceptPedestalRepair':True,
    'repairMask':'five-rooms-verification/kitchen-pedestal-repair-mask.png',
    'repair':'Small plain grey pedestal edge obscured by screenshot expand control, extrapolated from adjacent edge.',
    'removed':'Dark outside background and screenshot expand button.',
    'display':'Same centered 288x320 scene and 288x(288*589/660) reference viewport as bedroom; preserve aspect ratio.',
    'mode':'User-provided reference, reused at explicit request; not original artwork.',
}
(evidence/'kitchen-reference-import.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(report,ensure_ascii=False))
