import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const {build}=createRequire(import.meta.url)('../shengwang-trial/node_modules/esbuild');
const output=path.join(root,'node_modules/.cache/native-voice-check.cjs');
await build({entryPoints:[path.join(root,'services/nativeVoiceCall.native.ts')],bundle:true,platform:'node',format:'cjs',outfile:output,plugins:[{name:'mock-mobile',setup(b){
 b.onResolve({filter:/^react-native$/},()=>({path:'react-native',namespace:'mock'}));
 b.onResolve({filter:/^\.\/voicePreferenceService$/},()=>({path:'preference',namespace:'mock'}));
 b.onResolve({filter:/^react-native-agora$/},()=>({path:'agora',namespace:'mock'}));
 b.onResolve({filter:/^\.\/supabaseClient$/},()=>({path:'supabase',namespace:'mock'}));
 b.onLoad({filter:/.*/,namespace:'mock'},args=>({contents:args.path==='preference'?"module.exports={loadSpeechVoice:async()=>globalThis.__chosenVoice||'female'}":args.path==='react-native'?'module.exports=globalThis.__nativeMocks.rn':args.path==='agora'?'module.exports=globalThis.__nativeMocks.agora':'module.exports={supabase:globalThis.__nativeMocks.supabase}',loader:'js'}));
}}]});
const checks=[];const tick=()=>new Promise(r=>setTimeout(r,5));
let api=[];const requestedVoices=[];let releasePrepare;let permission='granted';let defer=false;
let handler;let flags;let released=0;let errors=[];let transcript=[];
const engine={initialize:()=>0,enableAudio:()=>0,setAudioProfile:()=>0,setDefaultAudioRouteToSpeakerphone:()=>0,enableAudioVolumeIndication:()=>0,registerEventHandler:h=>handler=h,unregisterEventHandler:()=>{},joinChannel:(_t,_c,_u,f)=>{flags=f;queueMicrotask(()=>handler.onJoinChannelSuccess());return 0;},leaveChannel:()=>0,release:()=>released++};
globalThis.__nativeMocks={rn:{Platform:{OS:'android'},PermissionsAndroid:{PERMISSIONS:{RECORD_AUDIO:'audio'},RESULTS:{GRANTED:'granted'},request:async()=>permission}},agora:{createAgoraRtcEngine:()=>engine,ChannelProfileType:{ChannelProfileCommunication:0},AudioProfileType:{AudioProfileSpeechStandard:1},AudioScenarioType:{AudioScenarioAiClient:10},ClientRoleType:{ClientRoleBroadcaster:1},ConnectionStateType:{ConnectionStateFailed:5}},supabase:{auth:{getSession:async()=>({data:{session:{access_token:'mock-token'}}})}}};
globalThis.fetch=async(_url,options)=>{
 const {action,voice}=JSON.parse(options.body);api.push(action);if(action==='prepare')requestedVoices.push(voice);
 if(action==='prepare'&&defer)await new Promise(r=>releasePrepare=r);
 return {ok:true,json:async()=>action==='prepare'?{sessionId:'test-session',appId:'test-app',channel:'test',token:'scoped',uid:1001,agentUid:2001,maxCallSeconds:120,expiresAt:new Date(Date.now()+120000).toISOString()}:{running:true,ended:true}};
};
const {NativeVoiceCall}=createRequire(import.meta.url)(output);
const ui={active(){},status(){},error(m){errors.push(m)},messages(m){transcript=m},level(value){globalThis.__lastVoiceLevel=value;},clock(){},ended(){}};
async function test(name,fn){await fn();checks.push({name,passed:true});}
await test('permission denial creates no metered session',async()=>{permission='denied';api=[];const c=new NativeVoiceCall(ui);await c.start();assert.deepEqual(api,[]);assert.match(errors.at(-1),/权限/);permission='granted';});
await test('microphone remains published during AI audio and interruption',async()=>{globalThis.__chosenVoice='male';api=[];const c=new NativeVoiceCall(ui);await c.start();assert.deepEqual(api,['prepare','start']);assert.equal(requestedVoices.at(-1),'male');globalThis.__chosenVoice='female';assert.equal(flags.publishMicrophoneTrack,true);assert.equal(flags.autoSubscribeAudio,true);handler.onAudioVolumeIndication({},[{uid:2001,volume:70}]);handler.onStreamMessage({},2001,1,new TextEncoder().encode('{"object":"message.interrupt"}'));assert.equal(flags.publishMicrophoneTrack,true);await c.end();assert.equal(api.at(-1),'end');assert.equal(released,1);const next=new NativeVoiceCall(ui);await next.start();assert.equal(requestedVoices.at(-1),'female','the next call must use the newly selected voice');await next.end();});
await test('double start does not create duplicate agents',async()=>{api=[];const c=new NativeVoiceCall(ui);await Promise.all([c.start(),c.start()]);assert.equal(api.filter(x=>x==='prepare').length,1);await c.end();});
await test('cancel during prepare cleans late session without joining',async()=>{api=[];defer=true;const before=released;const c=new NativeVoiceCall(ui);const pending=c.start();while(!releasePrepare)await tick();await c.end();releasePrepare();await pending;assert.deepEqual(api,['prepare','end']);assert.equal(released,before);defer=false;});
await test('native stream callbacks update transcripts and fail closed on service error',async()=>{api=[];const c=new NativeVoiceCall(ui);await c.start();const msg={object:'assistant.transcription',turn_id:1,stream_id:1,text:'Hey, how are you?'};const raw='packet|1|1|'+Buffer.from(JSON.stringify(msg)).toString('base64');handler.onStreamMessage({},2001,1,new TextEncoder().encode(raw));assert.equal(transcript[0].text,msg.text);handler.onStreamMessage({},2001,1,new TextEncoder().encode('{"object":"message.error"}'));await tick();assert.equal(api.at(-1),'end');});
await test('30 seconds of silence ends the call, sound resets inactivity and normal calls exceed two minutes',async()=>{
 const originalNow=Date.now,originalInterval=globalThis.setInterval,originalClear=globalThis.clearInterval;
 let now=1000000;const timers=new Map();let next=0;
 Date.now=()=>now;globalThis.setInterval=(fn,ms)=>{const id=++next;timers.set(id,{fn,ms});return id;};globalThis.clearInterval=id=>timers.delete(id);
 try{
  api=[];const c=new NativeVoiceCall(ui);await c.start();const timer=[...timers.values()].find(t=>t.ms===250).fn;
  for(let i=0;i<8;i++){now+=20000;handler.onAudioVolumeIndication({},[{uid:i%2?0:2001,volume:60}]);timer();assert.notEqual(api.at(-1),'end');}
  assert.ok(now-1000000>120000);
  now+=29999;timer();assert.notEqual(api.at(-1),'end');now+=1;timer();await tick();assert.equal(api.at(-1),'end');assert.match(errors.at(-1),/30秒/);assert.equal(timers.size,0);
 }finally{Date.now=originalNow;globalThis.setInterval=originalInterval;globalThis.clearInterval=originalClear;}
});
await test('RTC expiry renews token without ending an active call',async()=>{
 api=[];engine.renewToken=()=>0;const c=new NativeVoiceCall(ui);await c.start();handler.onTokenPrivilegeWillExpire();await tick();assert.equal(api.at(-1),'renew');await c.end();
});
await test('service failure displays supplied diagnostic without starting RTC',async()=>{
 const originalFetch=globalThis.fetch;try{globalThis.fetch=async()=>({ok:false,status:502,json:async()=>({error:'provider_rejected',message:'服务商报告余额不足（HTTP 403，代码 quota）'})});const c=new NativeVoiceCall(ui);await c.start();assert.match(errors.at(-1),/余额不足/);}finally{globalThis.fetch=originalFetch;}
});
await test('heart waveform uses AI volume only, user speech leaves a straight line',async()=>{
 const c=new NativeVoiceCall(ui);await c.start();handler.onAudioVolumeIndication({},[{uid:0,volume:90}]);assert.equal(globalThis.__lastVoiceLevel,0);handler.onAudioVolumeIndication({},[{uid:0,volume:90},{uid:2001,volume:35}]);assert.equal(globalThis.__lastVoiceLevel,.35);handler.onAudioVolumeIndication({},[]);assert.equal(globalThis.__lastVoiceLevel,0);await c.end();
});
// Test the real parser separately, including out-of-order chunks and unicode.
const parserOut=path.join(root,'node_modules/.cache/voice-transcripts-check.cjs');await build({entryPoints:[path.join(root,'shared/voiceTranscripts.ts')],bundle:true,platform:'node',format:'cjs',outfile:parserOut});
const {VoiceTranscripts}=createRequire(import.meta.url)(parserOut);
await test('out-of-order multipart data, unicode and cumulative revisions',()=>{const p=new VoiceTranscripts();const enc=Buffer.from(JSON.stringify({object:'user.transcription',turn_id:2,text:'你好，cat'})).toString('base64');const split=Math.floor(enc.length/2);assert.equal(p.receive('m|2|2|'+enc.slice(split)),null);assert.equal(p.receive('m|1|2|'+enc.slice(0,split)),'updated');assert.equal(p.messages[0].text,'你好，cat');p.receive(JSON.stringify({object:'user.transcription',turn_id:2,text:'你好，cat!'}));assert.equal(p.messages.length,1);assert.equal(p.messages[0].text,'你好，cat!');assert.equal(p.receive('bad|0|2|xxx'),null);assert.equal(p.receive('{malformed'),null);});
await test('upstream stream errors identify quota and redact raw credential-bearing text',()=>{const p=new VoiceTranscripts();assert.equal(p.receive(JSON.stringify({object:'message.error',code:'quota_exceeded',message:'insufficient balance key=secret-do-not-display'})),'error');assert.match(p.errorMessage,/余额不足/);assert.match(p.errorMessage,/quota_exceeded/);assert.ok(!p.errorMessage.includes('secret-do-not-display'));});
await test('web entry explains native-only calls without RTC or cloud requests',async()=>{
 const webOut=path.join(root,'node_modules/.cache/web-voice-check.cjs');
 const result=await build({entryPoints:[path.join(root,'services/nativeVoiceCall.web.ts')],bundle:true,platform:'browser',format:'cjs',outfile:webOut,metafile:true});
 assert.ok(!Object.keys(result.metafile.inputs).some(p=>p.includes('react-native-agora')));
 const {NativeVoiceCall:WebVoiceCall}=createRequire(import.meta.url)(webOut);
 const before=api.length,notice=[];
 const web=new WebVoiceCall({...ui,error:message=>notice.push(message)});
 await web.start();await web.end();
 assert.equal(api.length,before);assert.match(notice[0],/安卓安装包/);
});
console.log(JSON.stringify({passed:true,checks,scope:'Mock native RTC, real lifecycle and parser. Does not assert phone hardware behavior.'},null,2));
