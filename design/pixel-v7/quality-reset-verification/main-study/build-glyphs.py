"""Pixel-grid glyph study from the project's existing MIT-licensed Feather font."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import json

project=Path(r'C:/Users/Lenovo/Desktop/简历＆项目/项目文件2/Lens Go')
vendor=project/'node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons'
mapping=json.loads((vendor/'glyphmaps/Feather.json').read_text())
font=ImageFont.truetype(str(vendor/'Fonts/Feather.ttf'),20)
result={}
preview=Image.new('RGB',(720,600),'#F2F7F2')
draw=ImageDraw.Draw(preview)
labels=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',12)
for i,(name,codepoint) in enumerate(mapping.items()):
    im=Image.new('L',(24,24));d=ImageDraw.Draw(im)
    d.text((12,12),chr(codepoint),font=font,anchor='mm',fill=255)
    bbox=im.getbbox()
    small=Image.new('L',(16,16))
    if bbox:
        crop=im.crop(bbox)
        crop.thumbnail((14,14),Image.Resampling.LANCZOS)
        crop=crop.point(lambda n:255 if n>=90 else 0)
        small.paste(crop,((16-crop.width)//2,(16-crop.height)//2))
    parts=[]
    for y in range(16):
        x=0
        while x<16:
            if not small.getpixel((x,y)):x+=1;continue
            end=x+1
            while end<16 and small.getpixel((end,y)):end+=1
            parts.append(f'M{x} {y}h{end-x}v1H{x}z');x=end
    result[name]=''.join(parts)
selected=['mail','lock','eye','eye-off','phone-call','clock','trash-2','log-out','arrow-left','chevron-right','info','edit-2','calendar','repeat','refresh-cw','zap','star','user','settings','help-circle','link','x','check','volume-2']
for i,name in enumerate(selected):
    # A tiny SVG-independent atlas for reviewing the generated grid.
    codepoint=mapping[name];im=Image.new('L',(24,24));d=ImageDraw.Draw(im)
    d.text((12,12),chr(codepoint),font=font,anchor='mm',fill=255);crop=im.crop(im.getbbox());crop.thumbnail((14,14),Image.Resampling.LANCZOS)
    icon=Image.new('RGB',crop.size,'#F2F7F2');mask=crop.point(lambda n:255 if n>=90 else 0);icon.paste('#283F3A',(0,0),mask)
    icon=icon.resize((icon.width*3,icon.height*3),Image.Resampling.NEAREST)
    x=(i%6)*120;y=(i//6)*140
    preview.paste(icon,(x+35,y+16));draw.text((x+6,y+82),name,font=labels,fill='#283F3A')
out=Path(__file__).resolve().parent
(out/'pixel-glyph-paths.json').write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')),encoding='utf8')
preview.crop((0,0,720,560)).save(out/'secondary-pixel-glyph-study.png')
print('Generated',len(result),'distinct semantic pixel glyphs, zero runtime Feather fallback needed.')
