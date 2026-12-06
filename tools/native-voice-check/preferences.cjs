const fs=require('fs'),vm=require('vm'),ts=require('typescript'),assert=require('assert/strict');
const {buildSync}=require('../shengwang-trial/node_modules/esbuild');
const output='node_modules/.cache/speech-voices-test.cjs';buildSync({entryPoints:['shared/speechVoices.ts'],bundle:true,platform:'node',format:'cjs',outfile:output});const voices=require('../../'+output);
const store=new Map(),remote=new Map();let user='a',offline=false;
const storage={getItem:async k=>store.get(k)||null,setItem:async(k,v)=>store.set(k,v)};
const supabase={auth:{getSession:async()=>({data:{session:user?{user:{id:user}}:null}})},from(){return {upsert(row){return {abortSignal:async()=>{if(offline)return {error:true};remote.set(row.user_id,row.speech_voice);return {error:null};}}},select(){let id;const chain={eq(_k,v){id=v;return chain},abortSignal(){return chain},async maybeSingle(){return offline?{error:true}:{data:remote.has(id)?{speech_voice:remote.get(id)}:null,error:null}}};return chain;}}}};
function fresh(){const module={exports:{}};const js=ts.transpileModule(fs.readFileSync('services/voicePreferenceService.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;vm.runInNewContext(js,{module,exports:module.exports,require:n=>n.includes('async-storage')?{default:storage,__esModule:true}:n.includes('supabaseClient')?{supabase}:voices,AbortSignal,AbortController,setTimeout,clearTimeout,Map,Date,JSON,Error});return module.exports;}
(async()=>{
 let service=fresh();assert.equal(await service.loadSpeechVoice(),'female');
 await service.saveSpeechVoice('male');assert.equal(remote.get('a'),'male');service=fresh();assert.equal(await service.loadSpeechVoice(),'male');
 user='b';assert.equal(await service.loadSpeechVoice(),'female');assert.equal(remote.has('b'),false);
 user='a';offline=true;await service.saveSpeechVoice('female');service=fresh();assert.equal(await service.loadSpeechVoice(),'female');assert.equal(remote.get('a'),'male');
 offline=false;service=fresh();assert.equal(await service.loadSpeechVoice(),'female');assert.equal(remote.get('a'),'female');
 user=null;await assert.rejects(()=>service.saveSpeechVoice('female'),/请先登录/);
 await service.saveSpeechVoice('male','c');assert.equal(remote.get('c'),'male');assert.equal(await service.loadSpeechVoice('c'),'male');
 user='a';await assert.rejects(()=>service.saveSpeechVoice('other'));
 assert.equal(voices.speechVoiceId('female'),'Serene_Woman');assert.equal(voices.speechVoiceId('male'),'English_Trustworthy_Man');
 console.log(JSON.stringify({passed:true,checks:['default female','save and restore male','account isolation','offline pending choice survives restart','pending local choice resyncs','transient missing session cannot save a false guest choice','explicit account keeps selection when session restoration lags','invalid value rejected','provider IDs correct']},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
