import {Inflate} from 'pako';
import type {RgbaImage} from './userCat';

/** Robohash emits non-interlaced, 8-bit RGB/RGBA PNGs. Decode only that
 * contract, without Node Buffer or a Latin-1 TextDecoder (unsupported by Expo
 * Android). Metadata is ignored. Dimensions are checked BEFORE inflation.
 */
export function decodeCatPng(bytes:Uint8Array):RgbaImage{
  const signature=[137,80,78,71,13,10,26,10];
  if(bytes.length<45||signature.some((v,i)=>bytes[i]!==v))throw new Error('Not a PNG');
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  let width=0,height=0,channels=0,seenHeader=false,ended=false;
  const chunks:Uint8Array[]=[];let compressed=0;
  for(let offset=8;offset+12<=bytes.length;){
    const length=view.getUint32(offset),start=offset+8;
    if(length>1_000_000||start+length+4>bytes.length)throw new Error('Invalid PNG chunk');
    const kind=String.fromCharCode(...bytes.subarray(offset+4,start));
    if(!seenHeader&&kind!=='IHDR')throw new Error('Missing PNG header');
    if(kind==='IHDR'){
      if(seenHeader||length!==13)throw new Error('Invalid PNG header');
      width=view.getUint32(start);height=view.getUint32(start+4);
      const depth=bytes[start+8],color=bytes[start+9];
      if(width<16||height<16||width>1024||height>1024||depth!==8||![2,6].includes(color)||bytes[start+10]||bytes[start+11]||bytes[start+12])throw new Error('Unsupported cat PNG');
      channels=color===6?4:3;seenHeader=true;
    }else if(kind==='IDAT'){
      chunks.push(bytes.subarray(start,start+length));compressed+=length;
      if(compressed>1_000_000)throw new Error('Cat PNG too large');
    }else if(kind==='IEND'){
      if(length!==0)throw new Error('Invalid PNG end');ended=true;break;
    }else if(kind==='tRNS'||kind==='PLTE'){
      throw new Error('Unsupported cat PNG transparency');
    }else if((bytes[offset+4]&32)===0){throw new Error('Unsupported PNG chunk');}
    offset=start+length+4;
  }
  if(!seenHeader||!ended||!chunks.length)throw new Error('Incomplete PNG');
  const stride=width*channels,expected=(stride+1)*height;
  const inflated=new Uint8Array(expected);let cursor=0;
  const inflater=new Inflate();
  inflater.onData=chunk=>{
    const block=chunk instanceof Uint8Array?chunk:new Uint8Array(chunk as ArrayBuffer);
    if(cursor+block.length>expected)throw new Error('Cat PNG expands beyond dimensions');
    inflated.set(block,cursor);cursor+=block.length;
  };
  for(let i=0;i<chunks.length;i++){
    inflater.push(chunks[i],i===chunks.length-1);
    if(inflater.err)throw new Error('Corrupt cat PNG');
  }
  if(cursor!==expected)throw new Error('Incomplete cat pixels');
  const raw=new Uint8Array(width*height*channels);
  const paeth=(a:number,b:number,c:number)=>{
    const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);
    return pa<=pb&&pa<=pc?a:pb<=pc?b:c;
  };
  for(let y=0;y<height;y++){
    const filter=inflated[y*(stride+1)];
    if(filter>4)throw new Error('Invalid PNG row filter');
    for(let x=0;x<stride;x++){
      const index=y*stride+x;
      const a=x>=channels?raw[index-channels]:0,b=y?raw[index-stride]:0,c=y&&x>=channels?raw[index-stride-channels]:0;
      const predictor=filter===0?0:filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):paeth(a,b,c);
      raw[index]=(inflated[y*(stride+1)+1+x]+predictor)&255;
    }
  }
  const data=new Uint8Array(width*height*4);
  for(let i=0;i<width*height;i++){
    data[i*4]=raw[i*channels];data[i*4+1]=raw[i*channels+1];data[i*4+2]=raw[i*channels+2];
    data[i*4+3]=channels===4?raw[i*channels+3]:255;
  }
  return {width,height,data};
}
