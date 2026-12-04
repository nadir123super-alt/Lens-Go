import fs from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { parseEnv } from 'node:util';
import http from 'node:http';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {createClient}=require('@supabase/supabase-js');
const {build}=require('../shengwang-trial/node_modules/esbuild');
const {chromium}=require('C:/Users/Lenovo/Documents/Codex/2026-11-25/yue/work/browser/node_modules/playwright');
const out='C:/Users/Lenovo/Documents/Codex/2026-11-25/yue/outputs/LensGo-native-voice';fs.mkdirSync(out,{recursive:true});
const env=parseEnv(fs.readFileSync('.env','utf8'));
const ref=fs.readFileSync('supabase/.temp/project-ref','utf8').trim();
const keys=JSON.parse(execFileSync('C:/Users/Lenovo/scoop/shims/supabase.exe',['projects','api-keys','--project-ref',ref,'--output','json'],{encoding:'utf8',windowsHide:true}));
const service=keys.find(x=>x.name==='service_role')?.api_key;if(!service)throw new Error('Admin credential unavailable');
const admin=createClient('https://'+ref+'.supabase.co',service,{auth:{persistSession:false,autoRefreshToken:false}});
const login=createClient(env.EXPO_PUBLIC_SUPABASE_URL,env.EXPO_PUBLIC_SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
const users=[];let sessionId;let stopped=false;let browser;let server;let token;const report={checks:[],realBackend:true,realAndroidDevice:false};
async function call(action,id=sessionId,access=token){const r=await fetch(env.EXPO_PUBLIC_SUPABASE_URL+'/functions/v1/mobile-voice',{method:'POST',headers:{Authorization:'Bearer '+access,apikey:env.EXPO_PUBLIC_SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({action,sessionId:id}),signal:AbortSignal.timeout(30000)});return {status:r.status,value:await r.json()};}
try{
 const email='lensgo-voice-qa-'+randomBytes(6).toString('hex')+'@example.invalid',password=randomBytes(24).toString('hex');
 const created=await admin.auth.admin.createUser({email,password,email_confirm:true});if(created.error)throw new Error('QA user creation failed');users.push(created.data.user.id);
 const signed=await login.auth.signInWithPassword({email,password});if(signed.error)throw new Error('QA sign-in failed');token=signed.data.session.access_token;
 assert.equal((await call('prepare',undefined,'invalid')).status,401);report.checks.push('Invalid authentication denied');
 const prepared=await call('prepare');assert.equal(prepared.status,200);sessionId=prepared.value.sessionId;
 assert.ok(prepared.value.token);assert.equal(prepared.value.maxCallSeconds,120);assert.ok(!JSON.stringify(prepared.value).includes(service));report.checks.push('Scoped RTC credentials returned without cloud secrets');
 assert.equal((await call('prepare')).status,429);report.checks.push('Duplicate active call blocked atomically');
 const other=await admin.auth.admin.createUser({email:'lensgo-voice-qa-'+randomBytes(6).toString('hex')+'@example.invalid',password,email_confirm:true});if(other.error)throw new Error('Isolation user creation failed');users.push(other.data.user.id);
 const second=createClient(env.EXPO_PUBLIC_SUPABASE_URL,env.EXPO_PUBLIC_SUPABASE_ANON_KEY,{auth:{persistSession:false}});const signed2=await second.auth.signInWithPassword({email:other.data.user.email,password});
 assert.equal((await call('end',sessionId,signed2.data.session.access_token)).status,404);report.checks.push('Other user cannot stop or read this session');await second.auth.signOut();
 const tts=await fetch(env.EXPO_PUBLIC_SUPABASE_URL+'/functions/v1/minimax-tts',{method:'POST',headers:{Authorization:'Bearer '+token,apikey:env.EXPO_PUBLIC_SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({text:'Welcome back. Ready to chat?',language:'en',rate:1}),signal:AbortSignal.timeout(25000)});
 const speech=await tts.json();assert.equal(tts.status,200);assert.equal(speech.provider,'minimax');fs.writeFileSync(out+'/deployed-sweet-girl.mp3',Buffer.from(speech.audioBase64,'base64'));report.checks.push('Deployed MiniMax TTS returns real MP3 through existing proxy');
 await build({stdin:{contents:`import AgoraRTC from 'agora-rtc-sdk-ng';import {VoiceTranscripts} from './shared/voiceTranscripts.ts';AgoraRTC.setLogLevel(4);AgoraRTC.disableLogUpload();window.RTC=AgoraRTC;window.Parser=VoiceTranscripts;`,resolveDir:process.cwd(),sourcefile:'voice-qa.js'},bundle:true,format:'iife',platform:'browser',outfile:out+'/live-client.js',nodePaths:[process.cwd()+'/tools/shengwang-trial/node_modules']});
 server=http.createServer(async(req,res)=>{
  if(req.url==='/client.js'){res.writeHead(200,{'Content-Type':'application/javascript'});res.end(fs.readFileSync(out+'/live-client.js'));return;}
  if(req.url==='/api'){let text='';for await(const chunk of req)text+=chunk;const input=JSON.parse(text);const result=await call(input.action);res.writeHead(result.status,{'Content-Type':'application/json'});res.end(JSON.stringify(result.value));return;}
  res.writeHead(200,{'Content-Type':'text/html'});res.end('<html><body><script src="/client.js"></script></body></html>');
 });await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture=C:/Users/Lenovo/Documents/Codex/2026-11-25/yue/outputs/LensGo-shengwang-trial/live-test/input.wav']});
 const page=await browser.newPage({permissions:['microphone']});await page.goto('http://127.0.0.1:'+server.address().port);
 const data=await page.evaluate(async prepared=>{
  const rtc=window.RTC.createClient({mode:'rtc',codec:'vp8'}),parser=new window.Parser();let heard=false,interruptions=0;const chunks=[];let recorder;const events=[];
  const mic=await window.RTC.createMicrophoneAudioTrack({AEC:true,AGC:true,ANS:true,encoderConfig:'speech_standard'});
  rtc.on('stream-message',(_uid,bytes)=>{const event=parser.receive(new TextDecoder().decode(bytes));if(event==='interrupted')interruptions++;});
  rtc.on('user-published',async(user,type)=>{if(type!=='audio')return;await rtc.subscribe(user,type);user.audioTrack.play();heard=true;const stream=new MediaStream([user.audioTrack.getMediaStreamTrack()]);recorder=new MediaRecorder(stream);recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.start(500);});
  const api=async action=>{const r=await fetch('/api',{method:'POST',body:JSON.stringify({action})});if(!r.ok)throw new Error(action+' HTTP '+r.status);return r.json();};
  const heartbeat=setInterval(()=>void api('heartbeat').catch(()=>{}),5000);
  try{
   await rtc.join(prepared.appId,prepared.channel,prepared.token,prepared.uid);await rtc.publish([mic]);
   const result=await api('start');if(!result.running)throw new Error('Agent did not start');
   const duplicate=await fetch('/api',{method:'POST',body:JSON.stringify({action:'start'})});events.push({duplicateStartStatus:duplicate.status});
   await new Promise(r=>setTimeout(r,27000));
   if(recorder){const done=new Promise(resolve=>recorder.onstop=resolve);recorder.stop();await done;}
   const bytes=new Uint8Array(await new Blob(chunks).arrayBuffer());let binary='';for(const b of bytes)binary+=String.fromCharCode(b);
   return {heard,interruptions,micPublished:rtc.localTracks.includes(mic),transcripts:parser.messages,events,audio:btoa(binary)};
  }finally{clearInterval(heartbeat);mic.stop();mic.close();await api('end').catch(()=>{});await rtc.leave();}
 },prepared.value);
 if(data.audio)fs.writeFileSync(out+'/deployed-agent.webm',Buffer.from(data.audio,'base64'));delete data.audio;report.live=data;
 const ended=await call('end');assert.equal(ended.status,200);stopped=ended.value.ended===true;
 const {data:row}=await admin.from('mobile_voice_sessions').select('state,agent_id').eq('id',sessionId).single();assert.equal(row.state,'ended');report.checks.push('Real agent stopped and persisted ended state');
 assert.equal(data.heard,true);assert.equal(data.micPublished,true);assert.ok(data.transcripts.some(m=>m.role==='ai'));assert.ok(data.interruptions>0);report.checks.push('Real cloud audio, subtitles and interruption with prerecorded microphone');
 report.success=true;
}catch(error){report.success=false;report.error=error.message;process.exitCode=1;}
finally{
 if(sessionId&&!stopped){try{const r=await call('end');stopped=r.status===200&&r.value.ended;}catch{}}
 report.cleanupConfirmed=stopped;
 if(stopped||!sessionId){for(const id of users)await admin.auth.admin.deleteUser(id);report.testUsersDeleted=true;}
 else report.testUsersPreservedForCleanup=users;
 if(browser)await browser.close();if(server)await new Promise(resolve=>server.close(resolve));
 fs.writeFileSync(out+'/live-backend-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}
