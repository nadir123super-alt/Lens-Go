import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from './supabaseClient';
import { DEFAULT_SPEECH_VOICE, isSpeechVoice, type SpeechVoice } from '@/shared/speechVoices';
const cache = new Map<string, SpeechVoice>();
const pending = new Map<string, Promise<SpeechVoice>>();
const storageKey = (user: string) => '@lensgo/speech_voice/' + user;
async function userId() { const {data:{session}} = await supabase.auth.getSession(); return session?.user?.id || 'guest'; }
async function timed<T>(work: (signal: AbortSignal) => PromiseLike<T>): Promise<T> {
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),5000);
 try{return await work(controller.signal);}finally{clearTimeout(timer);}
}
async function sync(user: string, voice: SpeechVoice) {
 if(user === 'guest') return false;
 const {error} = await timed(signal=>supabase.from('user_settings').upsert({user_id:user,speech_voice:voice,updated_at:new Date().toISOString()},{onConflict:'user_id'}).abortSignal(signal));
 return !error;
}
export async function loadSpeechVoice(accountId?: string): Promise<SpeechVoice> {
 const user = accountId || await userId();
 if(cache.has(user)) return cache.get(user)!;
 if(pending.has(user)) return pending.get(user)!;
 const task = (async()=>{
  let local: {voice:SpeechVoice;dirty?:boolean}|null = null;
  try { const raw=await AsyncStorage.getItem(storageKey(user)); const parsed=raw?JSON.parse(raw):null; if(isSpeechVoice(parsed?.voice))local=parsed; } catch { /* use account default */ }
  let voice=local?.voice || DEFAULT_SPEECH_VOICE;
  try {
   if(local?.dirty) {
    if(await sync(user,voice)) await AsyncStorage.setItem(storageKey(user),JSON.stringify({voice,dirty:false}));
   } else if(user!=='guest') {
    const {data,error}=await timed(signal=>supabase.from('user_settings').select('speech_voice').eq('user_id',user).abortSignal(signal).maybeSingle());
    if(!error && isSpeechVoice(data?.speech_voice)) {voice=data.speech_voice;await AsyncStorage.setItem(storageKey(user),JSON.stringify({voice,dirty:false}));}
   }
  } catch { /* offline: preserve local selection, including unsynced changes */ }
  cache.set(user,voice); return voice;
 })();
 pending.set(user,task);try{return await task;}finally{pending.delete(user);}
}
export async function saveSpeechVoice(voice: SpeechVoice, accountId?: string): Promise<void> {
 if(!isSpeechVoice(voice)) throw new Error('无效音色');
 const user=accountId || await userId();
 if(user==='guest')throw new Error('请先登录后再保存音色');
 await pending.get(user);
 // Persist before changing memory so storage failure can be shown to the user.
 await AsyncStorage.setItem(storageKey(user),JSON.stringify({voice,dirty:true}));
 cache.set(user,voice);
 try {if(await sync(user,voice))await AsyncStorage.setItem(storageKey(user),JSON.stringify({voice,dirty:false}));}catch{/* next launch retries sync */}
}
