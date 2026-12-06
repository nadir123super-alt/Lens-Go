import type {CatSprite,RgbaImage} from './userCat';
import type {CatHeading} from './roomTurn';

export interface CatTraits {
  fur:string;
  marking:string;
  facePatch:'muzzle'|'blaze'|'mask';
  coat:'solid'|'patches'|'tabby';
  hat:'none'|'hat';
  hatColor:string;
  collar:'none'|'collar';
  collarColor:string;
}
export type CatAction='idle'|'lie'|'sleep'|'groom'|'walk'|'jump'|'eat'|'stalk'|'swat';
export interface CatAnimationState { action:CatAction;frame:number;loopsLeft:number }
const ALPHABET='0123456789abcdefghijklmnopqrstuv';
const hex=(rgb:number[])=>'#'+rgb.map(c=>Math.max(0,Math.min(255,Math.round(c))).toString(16).padStart(2,'0')).join('');
const rgb=(c:string)=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
const luminance=(c:number[])=>.3*c[0]+.59*c[1]+.11*c[2];
const saturation=(c:number[])=>Math.max(...c)?(Math.max(...c)-Math.min(...c))/Math.max(...c):0;
const distance=(a:number[],b:number[])=>Math.sqrt(a.reduce((s,c,i)=>s+(c-b[i])**2,0));
const mix=(a:string,b:string,t:number)=>hex(rgb(a).map((c,i)=>c*(1-t)+rgb(b)[i]*t));

/** Extract identity markings from fur/accessory regions. Eye shape, mouth and
 * expression are deliberately never used by the shared companion skeleton.
 */
export function extractCatTraits(image:RgbaImage):CatTraits{
  const {width,height,data}=image;
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<16||height<16||width>1024||height>1024||data.length!==width*height*4)throw new Error('Invalid cat image');
  let left=width,top=height,right=-1,bottom=-1;
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]>180){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  if(right-left<8||bottom-top<8)throw new Error('Empty cat image');
  const sample=(x0:number,y0:number,x1:number,y1:number)=>{
    const points:number[][]=[];
    for(let y=Math.round(top+(bottom-top)*y0);y<=Math.round(top+(bottom-top)*y1);y+=2){
      for(let x=Math.round(left+(right-left)*x0);x<=Math.round(left+(right-left)*x1);x+=2){
        const i=(y*width+x)*4;if(data[i+3]>200)points.push([data[i],data[i+1],data[i+2]]);
      }
    }
    return points;
  };
  const dominant=(points:number[][],fallback:number[])=>{
    const bins=new Map<string,{sum:number[];count:number}>();
    for(const point of points){
      const key=point.map(c=>Math.floor(c/20)).join(',');const bin=bins.get(key);
      if(bin){bin.count++;point.forEach((c,i)=>bin.sum[i]+=c);}else bins.set(key,{sum:[...point],count:1});
    }
    const best=[...bins.values()].sort((a,b)=>b.count-a.count)[0];
    return best?best.sum.map(c=>Math.round(c/best.count)):fallback;
  };
  const face=sample(.3,.29,.9,.66);
  // Keep white and black fur eligible. A colour cutoff would turn a white cat
  // into its nose colour or mistake a black cat's eyes for the coat.
  const fur=dominant(face,[211,158,86]);
  // Markings are sampled from cheek and shoulder areas, below most eye pixels.
  const cheeks=sample(.3,.48,.76,.64);
  const lights=cheeks.filter(c=>luminance(c)>luminance(fur)+24&&luminance(c)>125&&distance(c,fur)>35);
  const marking=dominant(lights,[250,230,184]);
  const forehead=sample(.4,.26,.68,.36);
  const foreheadLights=forehead.filter(c=>luminance(c)>luminance(fur)+23&&distance(c,fur)>35);
  const lightRatio=Math.max(lights.length/Math.max(1,cheeks.length),foreheadLights.length/Math.max(1,forehead.length)*.6);
  const body=sample(.38,.75,.77,.96);
  const bodyLights=body.filter(c=>luminance(c)>luminance(fur)+35&&luminance(c)<245);
  const darkMarks=body.filter(c=>luminance(c)>35&&luminance(c)<luminance(fur)*.64&&saturation(c)>.25);
  const headTop=sample(.22,.02,.73,.27);
  const hatPixels=headTop.filter(c=>luminance(c)<65&&saturation(c)<.3);
  const hatColor=dominant(hatPixels,[48,48,46]);
  const hasHat=hatPixels.length/Math.max(1,headTop.length)>.28&&luminance(fur)-luminance(hatColor)>35;
  const neck=sample(.36,.655,.78,.74);
  const collarPixels=neck.filter(c=>saturation(c)>.4&&distance(c,fur)>85&&luminance(c)>45&&luminance(c)<195&&
    (saturation(fur)<.2||Math.abs((c[0]-c[2])-(fur[0]-fur[2]))>55));
  return {
    fur:hex(fur),marking:hex(marking),
    facePatch:lightRatio>.16?'mask':lightRatio>.025?'blaze':'muzzle',
    coat:darkMarks.length/Math.max(1,body.length)>.12?'tabby':bodyLights.length/Math.max(1,body.length)>.2?'patches':'solid',
    hat:hasHat?'hat':'none',hatColor:hex(hatColor),
    collar:collarPixels.length/Math.max(1,neck.length)>.055?'collar':'none',
    collarColor:hex(dominant(collarPixels,[172,75,57])),
  };
}

export function isCatTraits(value:unknown):value is CatTraits{
  if(!value||typeof value!=='object')return false;const v=value as CatTraits;
  return [v.fur,v.marking,v.hatColor,v.collarColor].every(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c))&&
    ['muzzle','blaze','mask'].includes(v.facePatch)&&['solid','patches','tabby'].includes(v.coat)&&
    ['none','hat'].includes(v.hat)&&['none','collar'].includes(v.collar);
}

/** Durations in ms. Idle and resting dominate time; locomotion is brief. */
export const CAT_CLIPS:Record<CatAction,{frames:number[];loops:[number,number];weight:number;loopFrom?:number;loopTo?:number}>={
  idle:{frames:[1100,900,1100,100],loops:[3,5],weight:30},
  lie:{frames:[180,200,800,850,800,850,200,220],loops:[2,3],weight:10,loopFrom:2,loopTo:5},
  sleep:{frames:[200,220,1400,1300,1400,1300,220,240],loops:[2,4],weight:30,loopFrom:2,loopTo:5},
  groom:{frames:[240,180,200,180,240,260],loops:[2,3],weight:10},
  walk:{frames:[170,150,170,150,170,200],loops:[1,2],weight:10},
  jump:{frames:[180,130,180,180,130,260],loops:[1,1],weight:10},
  eat:{frames:[140,140,140,140,140,140],loops:[1,1],weight:0},
  stalk:{frames:[95,95,95,95,95,95],loops:[1,1],weight:0},
  swat:{frames:[95,95,95,95,95,95],loops:[1,1],weight:0},
};
export const CAT_ACTION_NAMES:Record<CatAction,string>={idle:'正面待机',lie:'趴卧',sleep:'睡觉',groom:'舔毛',walk:'小步走动',jump:'原地跳跃',eat:'吃零食',stalk:'伏低观察',swat:'伸爪拨球'};
export const initialCatAnimation=():CatAnimationState=>({action:'idle',frame:0,loopsLeft:3});
export function nextCatAnimation(state:CatAnimationState,random:()=>number=Math.random):CatAnimationState{
  const clip=CAT_CLIPS[state.action];
  if(clip.loopTo===state.frame&&state.loopsLeft>1)return {...state,frame:clip.loopFrom!,loopsLeft:state.loopsLeft-1};
  if(state.frame+1<CAT_CLIPS[state.action].frames.length)return {...state,frame:state.frame+1};
  if(state.loopsLeft>1)return {...state,frame:0,loopsLeft:state.loopsLeft-1};
  // Each clip ends at its anchor; draw the next action from the same weights.
  const choices=Object.keys(CAT_CLIPS) as CatAction[];
  const total=choices.reduce((s,a)=>s+CAT_CLIPS[a].weight,0);
  let pick=Math.max(0,Math.min(.999999,random()))*total,action:CatAction='idle';
  for(const candidate of choices){pick-=CAT_CLIPS[candidate].weight;if(pick<0){action=candidate;break;}}
  const [min,max]=CAT_CLIPS[action].loops;
  const loops=min+Math.floor(Math.max(0,Math.min(.999999,random()))*(max-min+1));
  return {action,frame:0,loopsLeft:loops};
}

export function catFrameOffset(action:CatAction,frame:number):{x:number;y:number}{
  if(action==='walk')return [{x:0,y:0},{x:1,y:0},{x:3,y:1},{x:4,y:1},{x:2,y:0},{x:0,y:0}][frame%6];
  if(action==='jump')return {x:0,y:[0,0,-6,-9,-3,0][frame%6]};
  return {x:0,y:0};
}

/** Authored native-pixel body. Fur, markings and accessories are parameters;
 * head, paws, eyes, mouth and all animation silhouettes are a shared design.
 * Top-left highlights and cooler side planes create volume without a shadow.
 */
export function renderCatFrame(traits:CatTraits,action:CatAction='idle',frame=0):CatSprite{
  // Preserve the avatar's coat hue. Cooler side planes and a warm highlight
  // give depth without washing every cat in the same brown filter.
  const fur=traits.fur;
  const marking=mix(traits.marking,'#fff7ee',.08);
  const edge=hex(rgb(fur).map((c,i)=>Math.min(c*.65,c*.42+[9,7,6][i])));
  const shade=hex(rgb(fur).map((c,i)=>Math.max(0,Math.min(c-2,c*.66+[7,12,19][i]))));
  const palette=[
    'transparent',edge,shade,fur,mix(fur,'#fff8ee',.34),
    mix(marking,'#8c91b1',.28),marking,mix(marking,'#ffffff',.46),
    '#ed839e','#383542',traits.hatColor,mix(traits.hatColor,'#b0c6df',.3),
    traits.collarColor,mix(traits.collarColor,'#ffe195',.36),'#ffd36b',
  ];
  const pixels=Array<string>(1024).fill('0');
  const dot=(x:number,y:number,c:number)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&x<32&&y>=0&&y<32)pixels[y*32+x]=ALPHABET[c];};
  const rect=(x:number,y:number,w:number,h:number,c:number)=>{for(let yy=Math.round(y);yy<Math.round(y+h);yy++)for(let xx=Math.round(x);xx<Math.round(x+w);xx++)dot(xx,yy,c);};
  const polygon=(points:number[][],c:number)=>{
    const minX=Math.floor(Math.min(...points.map(p=>p[0]))),maxX=Math.ceil(Math.max(...points.map(p=>p[0])));
    const minY=Math.floor(Math.min(...points.map(p=>p[1]))),maxY=Math.ceil(Math.max(...points.map(p=>p[1])));
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      let inside=false;
      for(let i=0,j=points.length-1;i<points.length;j=i++){
        const [xi,yi]=points[i],[xj,yj]=points[j];
        if((yi>y+.5)!==(yj>y+.5)&&x+.5<(xj-xi)*(y+.5-yi)/(yj-yi)+xi)inside=!inside;
      }
      if(inside)dot(x,y,c);
    }
  };
  const oval=(x:number,y:number,w:number,h:number,c:number)=>{
    for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(((xx+.5-x-w/2)/(w/2))**2+((yy+.5-y-h/2)/(h/2))**2<=1)dot(xx,yy,c);
  };
  const line=(x0:number,y0:number,x1:number,y1:number,c:number)=>{
    let x=Math.round(x0),y=Math.round(y0);const tx=Math.round(x1),ty=Math.round(y1);
    const dx=Math.abs(tx-x),sx=x<tx?1:-1,dy=-Math.abs(ty-y),sy=y<ty?1:-1;let err=dx+dy;
    for(let n=0;n<100;n++){dot(x,y,c);if(x===tx&&y===ty)break;const e=2*err;if(e>=dy){err+=dy;x+=sx;}if(e<=dx){err+=dx;y+=sy;}}
  };
  const restAction=action==='lie'||action==='sleep';
  const settle=restAction?(frame===0||frame===7?0:frame===1||frame===6?.5:1):0;
  const resting=settle>0;
  const blink=(action==='sleep'&&settle===1)||(action==='idle'&&frame===3)||(action==='groom'&&(frame===2||frame===3))||(action==='eat'&&frame>=9&&frame<=21&&frame%4<2);
  const bodyBob=action==='idle'&&frame===1?1:action==='walk'&&(frame===1||frame===4)?-1:0;
  const crouch=action==='stalk'||(action==='jump'&&(frame===0||frame===4))||(restAction&&settle===0);
  const breath=resting&&(frame===3||frame===5)?1:0;
  // Tail is behind the body. It curls in depth rather than behaving like a stick.
  if(resting){
    oval(13,21-breath,16,9+breath,1);oval(14,22-breath,14,7+breath,3);oval(16,23-breath,10,5,4);
    oval(22,23,7,6,2);oval(24,24,4,3,3);rect(23,24,2,1,4);
  }else{
    const swing=(frame===1||frame===2)?1:0;
    polygon([[20,27],[25,27],[28,24],[28,19+swing],[26,16+swing],[24,16+swing],[24,19+swing],[25,21],[25,24],[22,25]],1);
    polygon([[22,26],[25,25],[27,23],[27,19+swing],[26,17+swing],[25,17+swing],[25,20],[26,22],[24,25]],3);
    line(25,18+swing,26,20,4);rect(23,25,2,1,4);
  }
  if(resting){
    oval(5,23-breath,22,7+breath,1);oval(6,23-breath,20,6+breath,3);oval(9,23-breath,14,3,4);
    rect(10,27,12,2,2);rect(10,27,10,1,3);
    if(traits.coat==='patches')oval(18,23,5,3,6);
    if(traits.coat==='tabby'){rect(18,24,2,3,2);rect(23,24,1,2,2);}
    // Two front paws sit alongside the head, never below the floor line.
    oval(5,27,7,3,5);oval(6,27,6,2,7);oval(13,27,6,3,5);oval(14,27,5,2,6);
  }else{
    const dy=crouch?2:bodyBob;
    polygon([[11,18+dy],[20,18+dy],[23,22+dy],[23,27],[21,30],[10,30],[8,27],[9,23+dy]],1);
    polygon([[12,19+dy],[19,19+dy],[22,22+dy],[22,27],[20,29],[11,29],[9,27],[10,23+dy]],3);
    polygon([[20,21+dy],[22,23+dy],[22,27],[20,29],[18,29],[19,25]],2);
    oval(10,21+dy,4,6-dy/2,4);
    polygon([[13,20+dy],[18,20+dy],[20,24+dy],[19,28],[12,28],[11,25]],5);
    polygon([[13,21+dy],[17,21+dy],[18,24+dy],[17,27],[13,27],[12,24]],6);
    rect(13,22+dy,2,3,7);
    if(traits.coat==='patches'){oval(9,24,4,3,6);rect(20,22+dy,2,3,6);}
    if(traits.coat==='tabby'){rect(9,23+dy,3,1,2);rect(20,24+dy,2,1,1);}
    const leftPaw=action==='walk'&&frame%2?1:0,rightPaw=action==='walk'&&!(frame%2)?1:0;
    oval(9,27-leftPaw,6,4,1);oval(10,27-leftPaw,4,3,6);rect(10,27-leftPaw,2,1,7);
    oval(17,27-rightPaw,6,4,1);oval(18,27-rightPaw,4,3,5);rect(18,27-rightPaw,3,1,6);
    dot(12,29-leftPaw,5);dot(20,29-rightPaw,2);
  }
  // All avatars share exactly this face; sampling never changes eye/mouth pose.
  const headCenterX=16-4*settle+(action==='swat'?(frame%6<3?1:-1):0);
  const headCenterY=resting?13+9*settle-breath:13+(crouch?2:bodyBob);
  const headScale=1-.24*settle;
  const hp=(x:number,y:number)=>[Math.round(headCenterX+(x-16)*headScale),Math.round(headCenterY+(y-13)*headScale)];
  const hpoly=(points:number[][],c:number)=>polygon(points.map(q=>hp(q[0],q[1])),c);
  const hr=(x:number,y:number,w:number,h:number,c:number)=>{const a=hp(x,y),z=hp(x+w,y+h);rect(a[0],a[1],Math.max(1,z[0]-a[0]),Math.max(1,z[1]-a[1]),c);};
  const hl=(x:number,y:number,x1:number,y1:number,c:number)=>{const a=hp(x,y),z=hp(x1,y1);line(a[0],a[1],z[0],z[1],c);};
  hpoly([[7,9],[7,4],[9,4],[13,8],[19,8],[23,4],[25,4],[25,10],[27,12],[27,17],[25,17],[25,19],[22,21],[10,21],[7,19],[5,17],[5,12]],1);
  hpoly([[8,9],[8,6],[10,7],[12,10],[20,10],[23,7],[24,6],[24,10],[26,12],[26,16],[24,16],[24,18],[21,20],[11,20],[8,18],[6,16],[6,12]],3);
  hpoly([[8,10],[12,9],[19,10],[17,12],[12,12],[10,15],[7,15],[7,12]],4);
  hpoly([[24,10],[26,12],[26,16],[24,16],[24,18],[21,20],[18,20],[20,17],[23,16]],2);
  hpoly([[9,7],[11,10],[9,10]],8);hpoly([[23,7],[21,10],[23,10]],8);
  if(traits.facePatch==='blaze')hpoly([[15,10],[18,10],[19,13],[18,17],[14,17],[13,14]],6);
  if(traits.facePatch==='mask'){
    hpoly([[10,11],[15,11],[16,13],[15,17],[11,17],[9,15]],6);
    hpoly([[19,11],[23,11],[24,14],[22,17],[18,17],[17,14]],6);
    hr(14,12,5,6,6);
  }
  hpoly([[11,15],[21,15],[23,17],[21,19],[18,20],[13,20],[10,18]],5);
  hpoly([[12,15],[20,15],[22,17],[20,18],[13,19],[11,17]],6);
  hr(12,16,3,1,7);
  if(traits.coat==='tabby'){
    hr(12,10,1,2,2);hr(16,10,1,2,2);hr(20,10,1,2,2);hr(7,14,2,1,2);hr(24,14,2,1,1);
  }
  if(blink){hl(10,14,12,15,9);hl(20,15,22,14,9);}
  else{hr(11,13,2,2,9);hr(20,13,2,2,9);}
  hr(16,16,1,1,8);
  if(action==='eat'&&frame>=9&&frame<=22){
    const open=frame%4<2;hr(14,18,5,open?3:1,1);hr(15,18,3,open?2:1,open?8:9);
    oval(8,20+(frame%4<2?0:1),6,6,1);oval(9,21+(frame%4<2?0:1),4,4,6);
  }else{hl(16,17,15,18,1);hl(16,17,17,18,1);}
  hr(7,16,2,1,5);hr(24,16,2,1,2);
  if(traits.collar==='collar'){
    hr(11,20,11,1,12);hr(12,21,9,1,12);hr(12,20,4,1,13);hr(16,21,2,2,14);hr(16,21,1,1,7);
  }
  if(traits.hat==='hat'){
    hpoly([[10,8],[11,4],[12,2],[21,2],[23,6],[25,7],[25,9],[9,10],[7,9],[7,8]],1);
    hpoly([[11,7],[12,3],[20,3],[22,7],[24,8],[10,9],[8,8]],10);
    hr(12,4,2,2,11);hr(13,3,5,1,11);hl(11,7,22,7,11);
  }
  if(action==='groom'){
    const lift=frame===2||frame===3;
    const y=[23,20,17,18,20,23][frame%6];
    oval(19,y,5,7,1);oval(20,y,3,5,6);rect(20,y,2,2,7);
    if(lift){rect(18,19,2,1,8);dot(19,20,8);}
  }
  if(action==='swat'){
    const extended=frame%6>=2&&frame%6<=4;
    const pawX=extended?24:20,pawY=extended?17:23;
    line(20,25,pawX,pawY,1);line(21,24,pawX,pawY,6);
    oval(pawX-2,pawY-1,5,4,1);oval(pawX-1,pawY,3,2,6);
    if(extended){dot(pawX,pawY+1,8);dot(pawX+2,pawY+1,8);}
  }
  if(action==='jump'&&(frame===2||frame===3)){
    oval(8,22,5,6,1);oval(9,22,3,5,6);oval(20,22,5,6,1);oval(21,22,3,5,6);
  }
  const grounded=resting?Array.from({length:1024},(_,i)=>i<32?'0':pixels[i-32]):pixels;
  return {size:32,palette,pixels:grounded.join('')};
}

/** Sideways four-paw gait for room turns. Root/baseline never translates. */
export function renderCatSideWalk(traits:CatTraits,heading:CatHeading,frame:number):CatSprite{
  const palette=renderCatFrame(traits).palette;
  const pixels=Array<string>(1024).fill('0');
  const dot=(x:number,y:number,c:number)=>{x=Math.round(x);y=Math.round(y);if(x>=0&&x<32&&y>=0&&y<32)pixels[y*32+x]=ALPHABET[c];};
  const rect=(x:number,y:number,w:number,h:number,c:number)=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)dot(xx,yy,c);};
  const oval=(x:number,y:number,w:number,h:number,c:number)=>{for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)if(((xx+.5-x-w/2)/(w/2))**2+((yy+.5-y-h/2)/(h/2))**2<=1)dot(xx,yy,c);};
  const poly=(points:number[][],c:number)=>{
    for(let y=0;y<32;y++)for(let x=0;x<32;x++){
      let inside=false;
      for(let i=0,j=points.length-1;i<points.length;j=i++){
        const a=points[i],b=points[j];if((a[1]>y+.5)!==(b[1]>y+.5)&&x+.5<(b[0]-a[0])*(y+.5-a[1])/(b[1]-a[1])+a[0])inside=!inside;
      }
      if(inside)dot(x,y,c);
    }
  };
  const phase=((frame%6)+6)%6,bob=phase===1||phase===4?-1:0;
  // Upcurled tail behind the rump and two far legs precede the torso.
  poly([[11,26],[7,27],[3,24],[2,20],[3,17],[5,15],[7,15],[7,18],[5,20],[5,23],[8,24],[11,23]],1);
  poly([[10,25],[7,25],[4,23],[3,20],[4,18],[6,16],[6,18],[4,20],[5,23],[8,24]],3);
  rect(4,18,1,3,4);rect(7,24,2,1,4);
  const stride=[0,1,2,0,-1,-2][phase],lift=phase===1||phase===4?1:0;
  rect(12-stride,25,3,5-lift,2);rect(22+stride,25,3,5-lift,2);
  rect(11-stride,29-lift,4,1,5);rect(21+stride,29-lift,4,1,5);
  oval(8,20+bob,18,9,1);oval(9,20+bob,16,8,3);oval(11,20+bob,11,4,4);
  oval(19,22+bob,6,6,2);oval(12,24+bob,9,4,5);oval(13,24+bob,7,3,6);
  if(traits.coat==='patches')oval(10,22+bob,5,4,6);
  if(traits.coat==='tabby'){rect(11,21+bob,2,3,2);rect(16,21+bob,2,3,2);}
  // Near paws swing opposite to the far pair. Feet stay on the same floor row.
  rect(10+stride,25,3,5-lift,1);rect(21-stride,25,3,5-lift,1);
  rect(11+stride,26,2,3-lift,6);rect(22-stride,26,2,3-lift,6);
  rect(10+stride,29-lift,4,2,1);rect(21-stride,29-lift,4,2,1);
  rect(11+stride,29-lift,3,1,7);rect(22-stride,29-lift,3,1,6);
  // The same round head in profile, with one clear eye and a small muzzle.
  poly([[15,12+bob],[15,8+bob],[17,8+bob],[20,11+bob],[24,10+bob],[26,7+bob],[28,7+bob],[28,12+bob],[30,15+bob],[30,18+bob],[32,19+bob],[31,22+bob],[27,24+bob],[20,24+bob],[16,22+bob],[14,18+bob]],1);
  poly([[16,13+bob],[16,10+bob],[19,13+bob],[25,12+bob],[27,9+bob],[27,13+bob],[29,16+bob],[29,19+bob],[31,20+bob],[30,21+bob],[26,23+bob],[20,23+bob],[17,21+bob],[15,18+bob]],3);
  poly([[17,13+bob],[21,12+bob],[26,13+bob],[25,15+bob],[20,15+bob],[18,18+bob],[16,17+bob]],4);
  poly([[16,18+bob],[19,20+bob],[22,21+bob],[25,23+bob],[20,23+bob],[17,21+bob]],2);
  rect(17,11+bob,1,2,8);rect(26,11+bob,1,2,8);
  if(traits.facePatch!=='muzzle')poly([[22,13+bob],[26,13+bob],[27,16+bob],[26,20+bob],[22,20+bob],[21,17+bob]],6);
  poly([[25,18+bob],[29,18+bob],[31,20+bob],[29,22+bob],[25,22+bob],[23,20+bob]],5);
  rect(25,19+bob,4,2,6);rect(25,19+bob,2,1,7);
  rect(26,16+bob,2,2,9);rect(30,19+bob,1,1,8);rect(28,21+bob,2,1,1);
  if(traits.collar==='collar'){rect(20,23+bob,7,1,12);rect(21,24+bob,5,1,13);rect(24,24+bob,2,2,14);}
  if(traits.hat==='hat'){
    poly([[17,11+bob],[18,7+bob],[19,5+bob],[26,5+bob],[28,9+bob],[30,10+bob],[29,12+bob],[17,13+bob],[15,12+bob]],1);
    poly([[18,10+bob],[19,6+bob],[25,6+bob],[27,10+bob],[29,11+bob],[17,12+bob],[16,11+bob]],10);
    rect(19,7+bob,2,2,11);rect(20,6+bob,4,1,11);rect(18,10+bob,9,1,11);
  }
  const output=heading==='right'?pixels:Array.from({length:1024},(_,i)=>pixels[Math.floor(i/32)*32+31-i%32]);
  return {size:32,palette,pixels:output.join('')};
}

/** Side-view jump with paws tucked up, distinct from the grounded walk cycle. */
export function renderCatSideJump(traits:CatTraits,heading:CatHeading,frame:number):CatSprite{
  const source=renderCatSideWalk(traits,heading,frame);
  if(frame%6===0||frame%6===5)return source;
  const pixels=Array<string>(1024).fill('0');
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const color=source.pixels[y*32+x];
    if(color==='0')continue;
    const targetY=y>=25?y-3:y;
    pixels[targetY*32+x]=color;
  }
  return {...source,pixels:pixels.join('')};
}

/** Low, elongated side pose used while stalking a moving light. */
export function renderCatSideStalk(traits:CatTraits,heading:CatHeading,frame:number):CatSprite{
  const source=renderCatSideWalk(traits,heading,frame);
  const pixels=Array<string>(1024).fill('0');
  for(let y=7;y<32;y++)for(let x=0;x<32;x++){
    const sourceY=Math.min(31,Math.round(31-(31-y)/.78));
    pixels[y*32+x]=source.pixels[sourceY*32+x];
  }
  return {...source,pixels:pixels.join('')};
}

/** A short three-quarter turn between the frontal rig and its side gait. */
export function renderCatQuarterTurn(traits:CatTraits,heading:CatHeading):CatSprite{
  const front=renderCatFrame(traits),pixels=[...front.pixels];
  for(let y=2;y<=21;y++){
    for(let x=0;x<32;x++)pixels[y*32+x]='0';
    for(let x=0;x<32;x++){
      const token=front.pixels[y*32+x];if(token==='0')continue;
      const nx=Math.round(16+(x-16)*.9+2);
      if(nx>=0&&nx<32)pixels[y*32+nx]=token;
    }
  }
  const output=heading==='right'?pixels:Array.from({length:1024},(_,i)=>pixels[Math.floor(i/32)*32+31-i%32]);
  return {...front,pixels:output.join('')};
}
