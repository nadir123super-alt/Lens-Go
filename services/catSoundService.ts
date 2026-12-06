import {Audio,type AVPlaybackStatus} from 'expo-av';
import {AppState} from 'react-native';

export type CatSoundId=
  'sleep-purr'|'lie-purr'|'meow'|'laser-steps'|'fur-ball'|'teaser-wand'|
  'cardboard-box'|'eat'|'room-turn'|'food-pour'|'storage-chest'|'brush';

const SOURCES:Record<CatSoundId,number>={
  'sleep-purr':require('../assets/sounds/cat/sleep-purr.mp3'),
  'lie-purr':require('../assets/sounds/cat/lie-purr.mp3'),
  meow:require('../assets/sounds/cat/meow.mp3'),
  'laser-steps':require('../assets/sounds/cat/laser-steps.mp3'),
  'fur-ball':require('../assets/sounds/cat/fur-ball.mp3'),
  'teaser-wand':require('../assets/sounds/cat/teaser-wand.mp3'),
  'cardboard-box':require('../assets/sounds/cat/cardboard-box.mp3'),
  eat:require('../assets/sounds/cat/eat.mp3'),
  'room-turn':require('../assets/sounds/cat/room-turn.mp3'),
  'food-pour':require('../assets/sounds/cat/food-pour.mp3'),
  'storage-chest':require('../assets/sounds/cat/storage-chest.mp3'),
  brush:require('../assets/sounds/cat/brush.mp3'),
};

const VOLUME:Record<CatSoundId,number>={
  'sleep-purr':.22,'lie-purr':.18,meow:.28,'laser-steps':.25,
  'fur-ball':.27,'teaser-wand':.30,'cardboard-box':.29,eat:.23,
  'room-turn':.22,'food-pour':.32,'storage-chest':.25,brush:.22,
};

const cache=new Map<CatSoundId,Audio.Sound>();
const loading=new Map<CatSoundId,Promise<Audio.Sound>>();
let current:Audio.Sound|null=null;
let generation=0;
let ambient:Audio.Sound|null=null;
let ambientId:'sleep-purr'|'lie-purr'|null=null;
let ambientGeneration=0;
let effectQueue:Promise<void>=Promise.resolve();
let ambientQueue:Promise<void>=Promise.resolve();

function enqueue(work:()=>Promise<void>,ambientChannel=false):Promise<void>{
  const pending=ambientChannel?ambientQueue:effectQueue;
  const next=pending.then(work,work);
  if(ambientChannel)ambientQueue=next.catch(()=>{});
  else effectQueue=next.catch(()=>{});
  return next;
}

async function load(id:CatSoundId):Promise<Audio.Sound>{
  const loaded=cache.get(id);
  if(loaded)return loaded;
  const pending=loading.get(id);
  if(pending)return pending;
  const task=Audio.Sound.createAsync(SOURCES[id],{shouldPlay:false,volume:VOLUME[id]})
    .then(({sound})=>{
      cache.set(id,sound);
      sound.setOnPlaybackStatusUpdate((status:AVPlaybackStatus)=>{
        if(status.isLoaded&&status.didJustFinish&&current===sound)current=null;
      });
      return sound;
    }).finally(()=>loading.delete(id));
  loading.set(id,task);
  return task;
}

/** Cache short local effects after the room has appeared, without delaying layout. */
export function preloadCatSounds(ids:CatSoundId[]):void{
  if(AppState.currentState!=='active')return;
  for(const id of ids)void load(id).catch(()=>{});
}

export async function playCatSound(id:CatSoundId):Promise<void>{
  if(AppState.currentState!=='active')return;
  const request=++generation;
  try{
    const sound=await load(id);
    if(request!==generation||AppState.currentState!=='active')return;
    await enqueue(async()=>{
      if(request!==generation||AppState.currentState!=='active')return;
      if(current&&current!==sound)await current.stopAsync().catch(()=>{});
      if(request!==generation)return;
      current=sound;
      await sound.setVolumeAsync(VOLUME[id]);
      if(request!==generation)return;
      await sound.replayAsync();
    });
  }catch{
    // SFX is optional. A playback error must never block room interactions.
  }
}

export async function setCatAmbience(id:'sleep-purr'|'lie-purr'|null):Promise<void>{
  if(AppState.currentState!=='active')id=null;
  if(id===ambientId)return;
  const request=++ambientGeneration;
  ambientId=id;
  try{
    await enqueue(async()=>{
      const previous=ambient;
      ambient=null;
      if(previous){
        await previous.stopAsync().catch(()=>{});
        await previous.setIsLoopingAsync(false).catch(()=>{});
      }
      if(!id||request!==ambientGeneration||AppState.currentState!=='active')return;
      const sound=await load(id);
      if(request!==ambientGeneration||AppState.currentState!=='active')return;
      ambient=sound;
      await sound.setVolumeAsync(VOLUME[id]);
      await sound.setIsLoopingAsync(true);
      if(request!==ambientGeneration)return;
      await sound.replayAsync();
    },true);
  }catch{
    if(request===ambientGeneration)ambientId=null;
  }
}

export function stopCatSound():void{
  generation++;
  void enqueue(async()=>{
    const sound=current;
    current=null;
    if(sound)await sound.stopAsync().catch(()=>{});
  });
  void setCatAmbience(null);
}
