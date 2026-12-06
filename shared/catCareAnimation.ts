import {CAT_ROOM_ANCHOR} from './catRoom';

export const CARE_FRAMES=28;
export const BOX_CARE_FRAMES=38;
export const CARE_FRAME_MS=95;
export const careFrameCount=(itemId:string)=>itemId==='cardboard-box'?BOX_CARE_FRAMES:CARE_FRAMES;
const TOYS=['laser-pointer','fur-ball','teaser-wand','cardboard-box'];
const SNACKS=['goat-milk','cat-puree','cat-can','chew-stick','freeze-dried','dried-fish','cat-grass'];
export const careFrameInterval=(itemId:string)=>itemId==='cat-brush'?125:TOYS.includes(itemId)?115:CARE_FRAME_MS;
export function catCareSoundCue(itemId:string,phase:number){
  if(itemId==='cat-food'&&phase===0)return 'food-pour';
  if(itemId==='cat-brush'&&phase===2)return 'brush';
  if(itemId==='laser-pointer'&&phase===0)return 'laser-steps';
  if(itemId==='fur-ball'&&(phase===4||phase===18))return 'fur-ball';
  if(itemId==='teaser-wand'&&phase===3)return 'teaser-wand';
  if(itemId==='cardboard-box'&&phase===9)return 'cardboard-box';
  if(SNACKS.includes(itemId)&&phase===5)return 'eat';
  return null;
}
export type CareFrame={catX:number;catY:number;propX:number;propY:number;catAction:'idle'|'walk'|'jump'|'groom'|'lie'|'eat'|'stalk'|'swat';heading:'front'|'left'|'right';hideCat:boolean};

/** Scene coordinates, shared by all five rooms. Each toy has its own movement path. */
export function catCareFrame(itemId:string,phase:number):CareFrame{
  const p=Math.max(0,Math.min(careFrameCount(itemId)-1,phase));
  const base={catX:0,catY:0,propX:CAT_ROOM_ANCHOR.x,propY:CAT_ROOM_ANCHOR.y-16,catAction:'idle' as const,heading:'front' as const,hideCat:false};
  if(itemId==='laser-pointer'){
    const light=[-39,-36,-33,-30,-26,-19,-8,7,24,42,43,37,29,22,18,14,8,-7,-23,-39,-42,-37,-29,-18,-8,-3,0,0];
    const chase=[0,-2,-4,-6,-8,-11,-15,-8,1,12,22,29,32,30,28,25,22,15,6,-5,-16,-25,-32,-34,-30,-22,-12,0];
    const heading=light[p]>=chase[p]?'right':'left';
    const stalking=p<=5||(p>=13&&p<=16)||p>=24;
    const pounce=(p>=6&&p<=9)||(p>=17&&p<=20);
    return {...base,catX:chase[p],catY:pounce?-3-Math.round(5*Math.sin((p%11)/5*Math.PI)):stalking?1:0,propX:CAT_ROOM_ANCHOR.x+light[p],propY:CAT_ROOM_ANCHOR.y-5-(p%8===0?3:0),catAction:pounce?'jump':stalking?'stalk':'walk',heading};
  }
  if(itemId==='fur-ball'){
    const ball=[12,12,12,12,15,19,24,28,31,33,34,34,33,31,28,24,19,14,8,3,-2,-6,-8,-6,-3,1,5,8];
    const hit=(p>=4&&p<=7)||(p>=18&&p<=22);
    return {...base,catX:p>=11&&p<=17?3:p>=20&&p<=24?-3:0,catY:hit?-1:0,propX:CAT_ROOM_ANCHOR.x+ball[p],propY:CAT_ROOM_ANCHOR.y-7-(hit?Math.max(0,7-Math.abs(p-(p<12?5:20))*2):0),catAction:hit?'swat':p>=9&&p<=16?'stalk':'idle',heading:'front'};
  }
  if(itemId==='teaser-wand'){
    const cycle=p%10;
    const lift=[1,2,1,-4,-10,-14,-11,-6,-2,0][cycle];
    const catX=Math.round(Math.sin(p*.4)*5);
    const propX=CAT_ROOM_ANCHOR.x+catX+20+Math.round(Math.sin(p*.55+1)*3);
    return {...base,catX,catY:lift,propX,propY:CAT_ROOM_ANCHOR.y-58+Math.round(Math.sin(p*.65)*4),catAction:cycle<3?'stalk':cycle<8?'jump':'swat',heading:'right'};
  }
  if(itemId==='cardboard-box'){
    const q=p<=21?p:p<=25?21:p-4;
    const x=[0,-5,-10,-15,-20,-25,-25,-27,-29,-30,-32,-34,-35,-35,-35,-35,-35,-35,-35,-35,-35,-35,-35,-35,-35,-35,-26,-20,-13,-7,-5,-3,-1,0][q];
    const y=[0,0,0,0,0,0,2,-5,-12,-16,-11,-4,4,12,18,12,5,3,3,3,3,3,3,5,-3,-10,-14,-10,-5,-2,0,0,0,0][q];
    const action=q<6?'walk':q===6?'stalk':q<15?'jump':q<22?'lie':q<30?'jump':'walk';
    return {...base,catX:x,catY:y,propX:CAT_ROOM_ANCHOR.x-61,propY:CAT_ROOM_ANCHOR.y-34,catAction:action,heading:q>=15&&q<=22?'front':q<25?'left':'right'};
  }
  if(itemId==='cat-brush')return {...base,propX:CAT_ROOM_ANCHOR.x-9+(p%4)*3,propY:CAT_ROOM_ANCHOR.y-34+(p%4)*2,catAction:'groom'};
  if(itemId==='cat-food')return {...base,propX:30,propY:240,catAction:'idle'};
  const lift=Math.max(0,Math.min(1,(p-3)/6));
  const bite=p>=9&&p<=22;
  return {...base,catY:bite&&p%4<2?1:0,propX:CAT_ROOM_ANCHOR.x-16+lift*9,propY:CAT_ROOM_ANCHOR.y-4-lift*14+(bite&&p%4<2?1:0),catAction:p>=5&&p<=23?'eat':'idle'};
}
