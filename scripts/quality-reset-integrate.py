"""Scoped migration of the checkpointed pixel presentation sources."""
from pathlib import Path
import re

def edit(file, transform):
    p = Path(file)
    p.write_text(transform(p.read_text(encoding='utf-8')), encoding='utf-8')

colors = {'#F8F2E8':'#F2F7F2','#FFF9EF':'#FFFEF8','#493A35':'#283F3A','#695C52':'#566B62','#40634F':'#27685F','#2D4B3A':'#1E514A','#DDE7D6':'#D8EEE4','#CBC9B7':'#A8C0B2','#7A4B36':'#566B62','#D79A5F':'#BBA17F','#EDBC7E':'#DDC5A1','#B2C9BF':'#A8C0B2','#CCDCC7':'#C4E0D2'}
def recolor(s):
    for a,b in colors.items(): s=s.replace(a,b)
    return s
edit('design/pixel-v7/tools/draw.py', recolor)
# A canonical run has no dependency on the discarded front study.
edit('design/pixel-v7/tools/quality-art.py', lambda s: re.sub(r'# Re-export the independent front study.*?swatch=','swatch=',s,flags=re.S))
# Migrate the reviewed offline dictionary builder, leaving the review directory intact.
p = Path('design/pixel-v7/quality-reset-verification/main-study/build-glyphs.py').read_text(encoding='utf-8')
p = re.sub(r"project=Path\(r'.*?'\)","project=Path(__file__).resolve().parents[1]",p)
p = p.replace("labels=ImageFont.truetype('C:/Windows/Fonts/arial.ttf',12)","labels=ImageFont.load_default()")
p = p.replace('out=Path(__file__).resolve().parent',"out=project/'components/pixel'")
Path('scripts/build-pixel-glyphs.py').write_text(p,encoding='utf-8')
edit('components/pixel/PixelPrimitives.tsx', lambda s: recolor(s).replace("wood: '#566B62'","wood: '#BBA17F'").replace('borderRadius: 4, borderColor: M.outline, borderWidth: 0','borderRadius: 0, borderColor: M.outline, borderWidth: 1').replace('borderRadius: 2, borderWidth: 2','borderRadius: 0, borderWidth: 1').replace('width: 2, height: 3','width: 0, height: 2').replace('s.borderRadius > 6','s.borderRadius > 2').replace('s.borderRadius = 4','s.borderRadius = 0').replace("    if (name === 'statsRow')", "    if (/^statCard$/.test(name)) Object.assign(s, { paddingVertical: 10, paddingHorizontal: 10 });\n    if (/^statIcon(Bg|Wrap)?$/.test(name)) Object.assign(s, { width: 32, height: 32, marginBottom: 4 });\n    if (/^stat(Value|Number)$/.test(name)) s.fontSize = 22;\n    if (/^statLabel$/.test(name)) s.fontSize = 14;\n    if (name === 'statsRow')"))
edit('components/pixel/PixelArtwork.tsx', lambda s: recolor(s).replace("import { Feather }", "import type { Feather }").replace("import { PixelArt, PixelArtName } from './PixelAssets';", "import { PixelArt, PixelArtName } from './PixelAssets';\nimport glyphs from './pixel-glyph-paths.json';").replace(s[s.index('// Grid-based'):s.index('export function PixelIcon')], '').replace('...props }: React.ComponentProps', '...props }: React.ComponentProps').replace('const width = size >= 40 ? 64 : 32;', 'const width = 32;').replace('width={width - 4} height={width - 4}', 'width={width} height={width}').replace('borderWidth: 1, borderColor:', 'borderWidth: 0, borderColor:').replace("  const path = glyphs[key] || (key.includes('arrow-left') ? glyphs['chevron-left'] : undefined);\n  if (path) return <Svg width={size} height={size} viewBox=\"0 0 32 32\"><Path d={path} fill={String(color)} /></Svg>;\n  // Secondary symbols not in the original art set retain their precise semantic glyph.\n  return <Feather {...props} name={name} size={size} color={color} />;", "  const path = (glyphs as Record<string, string>)[key] || glyphs['help-circle'];\n  const width = size <= 24 ? 16 : 32;\n  return <Svg {...props} width={width} height={width} viewBox=\"0 0 16 16\"><Path d={path} fill={String(color)} /></Svg>;").replace('width={size} height={size}', 'width={68} height={56}').replace('height: 224','height: 320').replace('width={352} height={224}', 'width={288} height={320}').replace('borderWidth: 2, borderTopColor:', 'borderWidth: 1, borderTopColor:'))
# Only the pixel adapter changes; source routes and all authentication remain untouched.
def baseline(s):
    s=recolor(s)
    s=s.replace("  if (file === 'app/(tabs)/_layout.tsx') {", "  if (['app/login.tsx', 'app/register.tsx'].includes(file)) text = text.replace('<View style={styles.container}>', '<View style={[styles.container, { maxWidth: 480, width: \'100%\', alignSelf: \'center\' }]}>');\n  if (file === 'app/(tabs)/_layout.tsx') {\n    text = text.replace('    <Tabs', \"    <View style={{ flex: 1, maxWidth: 480, width: '100%', alignSelf: 'center', backgroundColor: '#F2F7F2' }}><Tabs\").replace('</Tabs>', '</Tabs></View>');\n    if (!moved.includes('View')) text = \"import { View } from '@/components/pixel/PixelPrimitives';\\n\" + text;")
    return s
edit('scripts/pixel-baseline.cjs',baseline)
for f in ['design/pixel-v7/style.css','design/pixel-v7/refinements.css']:
    edit(f,recolor)
edit('design/pixel-v7/refinements.css',lambda s:s+'\n/* Quality reset: native 2x portrait scene, restrained edges and phone column. */\n.home.b .hero .scene{width:288px;height:320px}\n.primary,.secondary,.reading,.recorder,.icon-btn{border-radius:0;border-width:1px;box-shadow:0 2px 0 var(--line)}\n.primary{box-shadow:0 2px 0 #1E514A}\n.stats strong{font-size:22px}.stats{padding:10px 0}.stats .icon{width:32px;height:32px}\n@media(min-width:701px){.phone #board{max-width:480px}}\n')
print('Pixel source migration complete')
