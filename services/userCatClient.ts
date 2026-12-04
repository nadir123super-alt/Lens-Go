import {catAvatarUri,isUserCat,USER_CAT_VERSION,type RgbaImage,type UserCat} from '../shared/userCat';
import {extractCatTraits,renderCatFrame} from '../shared/catCompanion';

interface Dependencies {
  storage:{getItem(key:string):Promise<string|null>;setItem(key:string,value:string):Promise<unknown>};
  load(uri:string,signal:AbortSignal):Promise<{avatarUri:string;image:RgbaImage}>;
  decodeAvatar?:(uri:string)=>RgbaImage;
  timeoutMs?:number;
}

/** I/O is injected for account isolation, cache and failure tests. */
export function createUserCatClient(deps:Dependencies){
  const cache=new Map<string,UserCat>();
  const inFlight=new Map<string,Promise<UserCat>>();
  const failures=new Map<string,number>();
  const key=(id:string)=>`@lensgo/user-cat/${USER_CAT_VERSION}/${encodeURIComponent(id)}`;
  const peek=(id:string)=>cache.get(catAvatarUri(id))||null;
  function remember(uri:string,cat:UserCat){
    cache.delete(uri);cache.set(uri,cat);
    if(cache.size>12)cache.delete(cache.keys().next().value!);
  }
  async function run(id:string,uri:string):Promise<UserCat>{
    try{
      const raw=await deps.storage.getItem(key(id));
      if(raw&&raw.length<1_510_000){const cat:unknown=JSON.parse(raw);if(isUserCat(cat,uri)){remember(uri,cat);return cat;}}
    }catch{/* A storage failure must not prevent deriving the same cat. */}
    // Reuse the previous version's exact original image while offline. Never
    // reuse its portrait sprite or let an old account's cache cross identities.
    if(deps.decodeAvatar){
      try{
        const raw=await deps.storage.getItem(`@lensgo/user-cat/avatar-cat-32-v1/${encodeURIComponent(id)}`);
        if(raw&&raw.length<1_510_000){
          const old=JSON.parse(raw);
          if(old.version==='avatar-cat-32-v1'&&old.sourceUri===uri&&typeof old.avatarUri==='string'&&old.avatarUri.startsWith('data:image/png;base64,')&&old.avatarUri.length<1_500_000){
            const traits=extractCatTraits(deps.decodeAvatar(old.avatarUri));
            const cat:UserCat={version:USER_CAT_VERSION,sourceUri:uri,avatarUri:old.avatarUri,traits,sprite:renderCatFrame(traits)};
            if(isUserCat(cat,uri)){remember(uri,cat);try{await deps.storage.setItem(key(id),JSON.stringify(cat));}catch{}return cat;}
          }
        }
      }catch{/* A corrupt legacy image falls through to the canonical source. */}
    }
    if((failures.get(uri)||0)>Date.now())throw new Error('Cat retry deferred');
    const controller=new AbortController();
    let timer:ReturnType<typeof setTimeout>|undefined;
    try{
      const loaded=await Promise.race([
        deps.load(uri,controller.signal),
        new Promise<never>((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(new Error('Cat request timed out'));},deps.timeoutMs||20000);}),
      ]);
      const traits=extractCatTraits(loaded.image);
      const cat:UserCat={version:USER_CAT_VERSION,sourceUri:uri,avatarUri:loaded.avatarUri,traits,sprite:renderCatFrame(traits)};
      if(!isUserCat(cat,uri))throw new Error('Invalid derived cat');
      remember(uri,cat);failures.delete(uri);
      try{await deps.storage.setItem(key(id),JSON.stringify(cat));}catch{/* Memory cache and avatar stay usable. */}
      return cat;
    }catch(error){
      failures.set(uri,Date.now()+30000);
      if(failures.size>24)failures.delete(failures.keys().next().value!);
      throw error;
    }finally{if(timer)clearTimeout(timer);}
  }
  function get(id:string):Promise<UserCat>{
    const uri=catAvatarUri(id),ready=cache.get(uri);if(ready)return Promise.resolve(ready);
    const running=inFlight.get(uri);if(running)return running;
    const request=run(id,uri).finally(()=>{inFlight.delete(uri);});inFlight.set(uri,request);
    return request;
  }
  return {get,peek};
}
