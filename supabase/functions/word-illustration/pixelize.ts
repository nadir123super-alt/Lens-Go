import { PIXEL_ALPHABET, SPRITE_SIZE, type PixelSprite } from '../../../shared/wordIllustration.ts';

type Color = [number, number, number];
type Sample = { rgb: Color; lab: Color; count: number };
const MAX_COLORS = PIXEL_ALPHABET.length - 1;
const distance = (a: Color, b: Color) => (a[0]-b[0])**2 + (a[1]-b[1])**2 + (a[2]-b[2])**2;
const byte = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
const hex = (color: Color) => '#' + color.map(c => byte(c).toString(16).padStart(2, '0')).join('');
const linear = (v: number) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055)**2.4;
const srgb = (v: number) => byte(255 * (v <= .0031308 ? 12.92*v : 1.055*Math.max(0,v)**(1/2.4)-.055));

function toLab(color: Color): Color {
  const [r,g,b] = color.map(v => linear(v/255));
  const l = Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
  const m = Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
  const s = Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  return [.2104542553*l+.793617785*m-.0040720468*s, 1.9779984951*l-2.428592205*m+.4505937099*s, .0259040371*l+.7827717662*m-.808675766*s];
}
function fromLab([L,a,b]: Color): Color {
  const l=(L+.3963377774*a+.2158037573*b)**3;
  const m=(L-.1055613458*a-.0638541728*b)**3;
  const s=(L-.0894841775*a-1.291485548*b)**3;
  return [srgb(4.0767416621*l-3.3077115913*m+.2309699292*s), srgb(-1.2684380046*l+2.6097574011*m-.3413193965*s), srgb(-.0041960863*l-.7034186147*m+1.707614701*s)];
}
function nearest(color: Color, centers: Color[]): number {
  let index=0, best=Infinity;
  for(let i=0;i<centers.length;i++){
    const d=distance(color,centers[i]);
    if(d<best){best=d;index=i;}
  }
  return index;
}

/** Each object supplies its own palette. Keep material tones and small accents
 * without recoloring every sprite to match the app's interface theme.
 */
function objectPalette(cells: number[][], foreground: number[]): Color[] {
  const histogram=new Map<string,Sample>();
  for(const i of foreground){
    const color=cells[i].slice(0,3).map(byte) as Color, key=hex(color), found=histogram.get(key);
    if(found)found.count++;
    else histogram.set(key,{rgb:color,lab:toLab(color),count:1});
  }
  const samples=[...histogram.values()];
  if(samples.length<=MAX_COLORS)return samples.map(s=>s.rgb);
  const dominant=samples.reduce((best,s)=>s.count>best.count?s:best);
  const centers:Color[]=[[...dominant.lab]];
  while(centers.length<MAX_COLORS){
    let selected:Sample|undefined, bestScore=0;
    for(const sample of samples){
      const d=distance(sample.lab,centers[nearest(sample.lab,centers)]);
      // Skip indistinguishable shades while preserving rare, distinctive accents.
      const score=d<.000225?0:d*Math.sqrt(sample.count);
      if(score>bestScore){bestScore=score;selected=sample;}
    }
    if(!selected)break;
    centers.push([...selected.lab]);
  }
  for(let iteration=0;iteration<8;iteration++){
    const sums=centers.map(()=>[0,0,0,0]);
    for(const sample of samples){
      const sum=sums[nearest(sample.lab,centers)];
      for(let c=0;c<3;c++)sum[c]+=sample.lab[c]*sample.count;
      sum[3]+=sample.count;
    }
    let moved=0;
    for(let i=0;i<centers.length;i++){
      if(!sums[i][3])continue;
      const next=sums[i].slice(0,3).map(v=>v/sums[i][3]) as Color;
      moved+=distance(next,centers[i]);centers[i]=next;
    }
    if(moved<.000001)break;
  }
  const unique=new Map<string,Color>();
  for(const center of centers){const color=fromLab(center);unique.set(hex(color),color);}
  return [...unique.values()];
}

/** The source is an AI illustration, never a user's photo. Output has actual 48x48 cells. */
export function pixelize(image: { width: number; height: number; data: Uint8Array | Uint8ClampedArray }, label: string): PixelSprite {
  if (!Number.isInteger(image.width) || !Number.isInteger(image.height) || image.width < 48 || image.height < 48 || image.width > 2048 || image.height > 2048 || image.data.length !== image.width * image.height * 4) throw new Error('invalid image dimensions');
  const cells: number[][] = [];
  // Premultiplied alpha keeps transparent source edges from turning black.
  for (let y = 0; y < SPRITE_SIZE; y++) for (let x = 0; x < SPRITE_SIZE; x++) {
    const cell = [0, 0, 0, 0];
    let count = 0;
    for (let sy = Math.floor(y * image.height / 48); sy < Math.floor((y + 1) * image.height / 48); sy++) {
      for (let sx = Math.floor(x * image.width / 48); sx < Math.floor((x + 1) * image.width / 48); sx++) {
        const i = (sy * image.width + sx) * 4;
        for (let c = 0; c < 3; c++) cell[c] += image.data[i + c] * image.data[i + 3];
        cell[3] += image.data[i + 3];
        count++;
      }
    }
    cells.push(cell[3]?[cell[0]/cell[3],cell[1]/cell[3],cell[2]/cell[3],cell[3]/count]:[0,0,0,0]);
  }
  // Remove only pale background connected to the canvas edge; keep white object interiors.
  const background = new Set<number>();
  const queue: number[] = [];
  const isBackground = (i: number) => {
    const [r, g, b, a] = cells[i];
    return a < 32 || (Math.min(r, g, b) > 225 && Math.max(r, g, b) - Math.min(r, g, b) < 28);
  };
  const enqueue = (i: number) => { if (!background.has(i) && isBackground(i)) { background.add(i); queue.push(i); } };
  for (let i = 0; i < 48; i++) { enqueue(i); enqueue(2256 + i); enqueue(i * 48); enqueue(i * 48 + 47); }
  for (let n = 0; n < queue.length; n++) {
    const i = queue[n], x = i % 48, y = Math.floor(i / 48);
    if (x) enqueue(i - 1); if (x < 47) enqueue(i + 1); if (y) enqueue(i - 48); if (y < 47) enqueue(i + 48);
  }
  const foreground=cells.flatMap((cell,i)=>!background.has(i)&&cell[3]>=32?[i]:[]);
  // Blank/full-bleed provider failures should be hidden rather than shown as an object.
  if (foreground.length < 24 || foreground.length > 2200) throw new Error('unusable illustration');
  const colors=objectPalette(cells,foreground), centers=colors.map(toLab);
  const pixels=Array<string>(SPRITE_SIZE*SPRITE_SIZE).fill('0');
  for(const i of foreground)pixels[i]=PIXEL_ALPHABET[nearest(toLab(cells[i].slice(0,3) as Color),centers)+1];
  return { size: 48, palette: ['transparent',...colors.map(hex)], pixels:pixels.join(''), label };
}
