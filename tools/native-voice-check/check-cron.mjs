import fs from 'node:fs';import {execFileSync} from 'node:child_process';import {createRequire} from 'node:module';import {randomBytes} from 'node:crypto';
const require=createRequire(import.meta.url);const {createClient}=require('@supabase/supabase-js');
const ref=fs.readFileSync('supabase/.temp/project-ref','utf8').trim();const rows=JSON.parse(execFileSync('C:/Users/Lenovo/scoop/shims/supabase.exe',['projects','api-keys','--project-ref',ref,'--output','json'],{encoding:'utf8',windowsHide:true}));
const admin=createClient('https://'+ref+'.supabase.co',rows.find(x=>x.name==='service_role').api_key,{auth:{persistSession:false}});
let userId;const report={realCron:true,createsMeteredAgent:false};
try{
 const created=await admin.auth.admin.createUser({email:'lensgo-cleanup-qa-'+randomBytes(6).toString('hex')+'@example.invalid',password:randomBytes(24).toString('hex'),email_confirm:true});if(created.error)throw new Error('QA user unavailable');userId=created.data.user.id;
 const id=crypto.randomUUID();const {error}=await admin.from('mobile_voice_sessions').insert({id,user_id:userId,channel:'lensgo_cleanup_qa_'+id.replaceAll('-',''),state:'starting',created_at:new Date(Date.now()-90000).toISOString(),heartbeat_at:new Date(Date.now()-60000).toISOString(),expires_at:new Date(Date.now()-10000).toISOString()});if(error)throw new Error('QA session unavailable');
 for(let i=0;i<12;i++){
  const {data}=await admin.from('mobile_voice_sessions').select('state,stop_requested').eq('id',id).single();
  if(data?.state==='ended'){report.success=true;report.stopRequested=data.stop_requested;break;}
  await new Promise(r=>setTimeout(r,7000));
 }
 if(!report.success)throw new Error('Scheduled cleanup did not finish in the verification window');
} catch(e){report.success=false;report.error=e.message;process.exitCode=1;}
finally{if(userId&&report.success){await admin.auth.admin.deleteUser(userId);report.testUserDeleted=true;}else if(userId)report.cleanupTestUser=userId;fs.writeFileSync('C:/Users/Lenovo/Documents/Codex/2026-11-25/yue/outputs/LensGo-native-voice/cron-verification.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));}
