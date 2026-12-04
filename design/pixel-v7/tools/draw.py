from pathlib import Path
import runpy
import json
import re
THEME=json.loads((Path(__file__).resolve().parents[1]/'theme-sunlit.json').read_text(encoding='utf-8'))
P=THEME['icons']
def rect(x,y,w,h,c): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{P.get(c,c)}"/>'
def path(d,c):return f'<path d="{d}" fill="{P.get(c,c)}"/>'
def svg(w,h,s):return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" shape-rendering="crispEdges">'+s+'</svg>'
def icon(k):
 s=''
 if k=='camera':
  s+=rect(4,8,24,17,'shadow')+rect(4,8,24,13,'wood')+rect(8,5,9,4,'shadow')+rect(22,6,4,2,'red')+rect(5,10,5,3,'light')+rect(13,10,11,12,'ink')+rect(11,12,15,8,'ink')+rect(14,12,9,8,'blue')+rect(16,14,5,5,'shadow')+rect(15,12,3,3,'light')
 elif k=='book':
  s+=path('M3 7H13V9H19V7H29V26H19V28H13V26H3Z','green')+rect(5,5,9,18,'paper')+rect(18,5,9,18,'light')+rect(14,7,4,19,'gold')
  for y in [9,13,17]:s+=rect(7,y,5,1,'wood')+rect(20,y,5,1,'wood')
 elif k=='mic':
  s+=rect(12,3,8,17,'shadow')+rect(10,6,12,11,'green')+rect(12,3,6,14,'leaf')+rect(13,6,4,1,'green')+rect(13,10,4,1,'green')+path('M7 14H9V21H12V23H20V21H23V14H25V23H22V25H17V28H23V30H9V28H15V25H10V23H7Z','ink')
 elif k=='radio':
  s+=rect(23,1,2,8,'ink')+rect(4,9,25,18,'shadow')+rect(4,9,23,15,'wood')+rect(6,11,12,11,'paper')+rect(20,11,5,3,'leaf')+rect(21,18,4,4,'gold')
  for x in [8,11,14]:
   for y in [13,16,19]:s+=rect(x,y,1,1,'shadow')
 elif k=='search':s+=path('M7 3H19V5H22V8H24V18H22V21H19V23H8V21H5V18H3V8H5V5H7Z','green')+rect(8,7,11,12,'blue')+rect(6,9,15,8,'blue')+rect(8,7,4,3,'light')+path('M20 21H24V24H27V27H30V31H25V28H22V25H20Z','shadow')
 elif k=='settings':s+=path('M12 2H20V6H24V10H28V20H24V24H20V28H12V24H8V20H4V10H8V6H12Z','wood')+rect(10,10,12,10,'paper')+rect(13,12,6,6,'shadow')
 elif k=='home':s+=path('M2 15H5V12H8V9H11V6H14V3H18V6H21V9H24V12H27V15H30V18H26V29H6V18H2Z','green')+rect(9,16,14,13,'paper')+rect(14,21,5,8,'wood')+rect(10,18,3,3,'blue')
 elif k=='award':s+=rect(8,4,16,14,'gold')+rect(5,7,22,7,'gold')+rect(11,7,10,8,'paper')+rect(14,17,4,7,'wood')+rect(9,24,14,3,'shadow')
 overrides={P[role]:color for role,color in THEME.get('iconAccents',{}).get(k,{}).items()}
 return re.sub(r'#[0-9A-Fa-f]{6}',lambda match:overrides.get(match[0],match[0]),s)

if __name__ == '__main__':
 runpy.run_path(str(Path(__file__).with_name('refine-art.py')),run_name='__main__')
