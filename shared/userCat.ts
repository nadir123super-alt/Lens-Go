import {extractCatTraits,isCatTraits,renderCatFrame,type CatTraits} from './catCompanion';

/** One canonical avatar source, with a shared companion rig for every account. */
export const USER_CAT_VERSION = 'companion-cat-32-v2';
export const USER_CAT_SIZE = 32;
export const CAT_ALPHABET = '0123456789abcdefghijklmnopqrstuv';

export interface CatSprite {
  size: 32;
  palette: string[];
  pixels: string;
}
export interface UserCat {
  version: typeof USER_CAT_VERSION;
  sourceUri: string;
  avatarUri: string;
  traits: CatTraits;
  sprite: CatSprite;
}
export interface RgbaImage { width: number; height: number; data: ArrayLike<number> }

export function catAvatarUri(userId: string): string {
  if (!userId || userId.length > 160) throw new Error('Invalid cat identity');
  // Do not add a second random seed for the room. set4 is always Robohash cats.
  return `https://robohash.org/${encodeURIComponent(userId)}.png?set=set4`;
}

/** Compatibility entry point: transfer identity features onto the shared cat.
 * Source portrait pixels, expression and pose are never copied into the room.
 */
export function pixelizeCat(image: RgbaImage): CatSprite {
  return renderCatFrame(extractCatTraits(image));
}

export function isUserCat(value: unknown, sourceUri: string): value is UserCat {
  if(!value||typeof value!=='object')return false;
  const cat=value as UserCat,sprite=cat.sprite;
  return cat.version===USER_CAT_VERSION&&cat.sourceUri===sourceUri&&isCatTraits(cat.traits)&&
    typeof cat.avatarUri==='string'&&cat.avatarUri.startsWith('data:image/png;base64,')&&cat.avatarUri.length<1_500_000&&
    !!sprite&&sprite.size===32&&Array.isArray(sprite.palette)&&sprite.palette.length>=2&&sprite.palette.length<=24&&
    sprite.palette[0]==='transparent'&&sprite.palette.slice(1).every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c))&&
    typeof sprite.pixels==='string'&&sprite.pixels.length===1024&&/[^0]/.test(sprite.pixels)&&
    [...sprite.pixels].every(c=>CAT_ALPHABET.indexOf(c)>=0&&CAT_ALPHABET.indexOf(c)<sprite.palette.length);
}

export function catPaths(sprite: CatSprite): {color:string;d:string}[] {
  return sprite.palette.slice(1).map((color,index)=>{
    let d='';const token=CAT_ALPHABET[index+1];
    for(let y=0;y<32;y++)for(let x=0;x<32;){
      if(sprite.pixels[y*32+x]!==token){x++;continue;}
      const start=x;while(x<32&&sprite.pixels[y*32+x]===token)x++;
      d+=`M${start} ${y}h${x-start}v1h-${x-start}Z`;
    }
    return {color,d};
  }).filter(path=>path.d);
}
