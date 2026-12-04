import {isPixelSprite,SPRITE_SIZE,tidyObjectSprite,type PixelSprite} from './wordIllustration';

/** Preserve the approved detail-page footprint for every generated object. */
export const WORD_OBJECT_FRAME=104;
export const WORD_OBJECT_CANVAS=96;
export const WORD_OBJECT_MAX_CELLS=40;

/** Validated pixel cells only: never accept a photo URL or arbitrary image data.
 * Normalize cached and newly generated art locally, without regenerating it.
 */
export function prepareWordObject(value:unknown):PixelSprite|null{
  if(!isPixelSprite(value))return null;
  // A full-bleed image or a painted backdrop isn't an isolated object sprite.
  if(![0,SPRITE_SIZE-1,SPRITE_SIZE*(SPRITE_SIZE-1),SPRITE_SIZE*SPRITE_SIZE-1].every(index=>value.pixels[index]==='0'))return null;
  const sprite=tidyObjectSprite(value);
  let left=SPRITE_SIZE,top=SPRITE_SIZE,right=-1,bottom=-1,opaque=0;
  for(let i=0;i<sprite.pixels.length;i++){
    if(sprite.pixels[i]==='0')continue;
    const x=i%SPRITE_SIZE,y=Math.floor(i/SPRITE_SIZE);
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);opaque++;
  }
  if(opaque<24||opaque>2200)return null;
  const width=right-left+1,height=bottom-top+1;
  const scale=WORD_OBJECT_MAX_CELLS/Math.max(width,height);
  const targetWidth=Math.max(1,Math.round(width*scale));
  const targetHeight=Math.max(1,Math.round(height*scale));
  const offsetX=Math.floor((SPRITE_SIZE-targetWidth)/2),offsetY=Math.floor((SPRITE_SIZE-targetHeight)/2);
  const cells=Array<string>(SPRITE_SIZE*SPRITE_SIZE).fill('0');
  // Nearest cell sampling retains hard square edges, transparent gaps and palette.
  for(let y=0;y<targetHeight;y++)for(let x=0;x<targetWidth;x++){
    const sourceX=left+Math.min(width-1,Math.floor((x+.5)*width/targetWidth));
    const sourceY=top+Math.min(height-1,Math.floor((y+.5)*height/targetHeight));
    cells[(offsetY+y)*SPRITE_SIZE+offsetX+x]=sprite.pixels[sourceY*SPRITE_SIZE+sourceX];
  }
  return {...sprite,pixels:cells.join('')};
}
