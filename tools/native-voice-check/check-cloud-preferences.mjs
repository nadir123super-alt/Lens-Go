import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {createRequire} from 'node:module';import {randomBytes} from 'node:crypto';import {parseEnv} from 'node:util';
const require=createRequire(import.meta.url),{createClient}=require('@supabase/supabase-js');const ref=fs.readFileSync('supabase/.temp/project-ref','utf8').trim();const env=parseEnv(fs.readFileSync('.env','utf8'));
const keys=JSON.parse(execFileSync('C:/Users/Lenovo/scoop/shims/supabase.exe',['projects','api-keys','--project-ref',ref,'--output','json'],{encoding:'utf8',windowsHide:true,timeout:30000}));
const admin=createClient('https://'+ref+'.supabase.co',keys.find(k=>k.name==='service_role').api_key,{auth:{persistSession:false}}),client=createClient(env.EXPO_PUBLIC_SUPABASE_URL,env.EXPO_PUBLIC_SUPABASE_ANON_KEY,{auth:{persistSession:false}});
const out='C:/Users/Lenovo/Documents/Codex/2026-11-25/yue/outputs/LensGo-voice-choice';let uid;const report={checks:[],realTts:true,createsRtcCall:false};
try{
 const email='voice-choice-'+randomBytes(6).toString('hex')+'@example.invalid',password=randomBytes(24).toString('hex');const created=await admin.auth.admin.createUser({email,password,email_confirm:true});if(created.error)throw new Error('Test user creation failed');uid=created.data.user.id;
 const login=await client.auth.signInWithPassword({email,password});if(login.error)throw new Error('Test login failed');const token=login.data.session.access_token;
 for(const voice of ['female','male']){
  const {error}=await client.from('user_settings').upsert({user_id:uid,speech_voice:voice},{onConflict:'user_id'});if(error)throw new Error('Cloud preference save failed');const read=await client.from('user_settings').select('speech_voice').eq('user_id',uid).single();if(read.error||read.data.speech_voice!==voice)throw new Error('Cloud preference read failed');
  report.checks.push('cloud preference '+voice);
  const r=await fetch(env.EXPO_PUBLIC_SUPABASE_URL+'/functions/v1/minimax-tts',{method:'POST',headers:{Authorization:'Bearer '+token,apikey:env.EXPO_PUBLIC_SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({text:"Hello. Let's practice together.",language:'en',rate:1,voice}),signal:AbortSignal.timeout(25000)});const v=await r.json();if(!r.ok||!v.audioBase64)throw new Error('TTS '+voice+' HTTP '+r.status);fs.writeFileSync(out+'/'+voice+'-cloud.mp3',Buffer.from(v.audioBase64,'base64'));report.checks.push('real audio '+voice);
 }
 const invalid=await fetch(env.EXPO_PUBLIC_SUPABASE_URL+'/functions/v1/minimax-tts',{method:'POST',headers:{Authorization:'Bearer '+token,apikey:env.EXPO_PUBLIC_SUPABASE_ANON_KEY,'Content-Type':'application/json'},body:JSON.stringify({text:'Hello',voice:'arbitrary-provider-id'})});if(invalid.status!==400)throw new Error('Unknown voice accepted');report.checks.push('unknown voice rejected');report.success=true;
}catch(e){report.success=false;report.error=e.message;process.exitCode=1;}
finally{if(uid){const deleted=await admin.auth.admin.deleteUser(uid);report.testUserDeleted=!deleted.error;}fs.writeFileSync(out+'/cloud-report.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));}
