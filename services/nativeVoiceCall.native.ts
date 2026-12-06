import { AppState, PermissionsAndroid, Platform } from 'react-native';
import type { IRtcEngine, IRtcEngineEventHandler } from 'react-native-agora';
import { supabase } from './supabaseClient';
import { loadSpeechVoice } from './voicePreferenceService';
import type { SpeechVoice } from '@/shared/speechVoices';
import { VoiceTranscripts } from '@/shared/voiceTranscripts';
import type { VoiceUI } from './nativeVoiceCall.types';
interface Prepared { sessionId: string; appId: string; channel: string; token: string; uid: number; agentUid: number; maxCallSeconds?: number; expiresAt: string }
interface Call { engine: IRtcEngine|null; handler?: IRtcEngineEventHandler; prepared?: Prepared; ended: boolean; ready: boolean; started: number; transcripts: VoiceTranscripts; timer?: ReturnType<typeof setInterval>; heartbeat?: ReturnType<typeof setInterval>; heartbeatBusy?: boolean; remoteAt: number; lastSoundAt: number; joinCancel?: () => void }
export class NativeVoiceCall {
 private current: Call|null=null;
 private starting=false;
 private closing: Promise<void>|null=null;
 constructor(private ui: VoiceUI){}
 private async api(action: string, sessionId?: string, voice?: SpeechVoice) {
  const {data:{session}}=await supabase.auth.getSession();
  if(!session?.access_token)throw new Error('请先登录后再开始通话');
  const abort=new AbortController();const timeout=setTimeout(()=>abort.abort(),25000);
  try{
   const response=await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/mobile-voice`,{method:'POST',signal:abort.signal,headers:{'Content-Type':'application/json',Authorization:`Bearer ${session.access_token}`,apikey:process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY||''},body:JSON.stringify({action,sessionId, ...(voice ? {voice} : {})})});
   const value=await response.json();
   if(!response.ok)throw new Error(typeof value.message==='string'?value.message:response.status===401?'登录已过期，请重新登录':`语音服务请求失败（HTTP ${response.status}，${value.error||'未知原因'}），请稍后重试`);
   return value;
  }catch(error){if(error instanceof Error&&error.name==='AbortError')throw new Error('语音服务请求超时，请检查网络后重试');if(error instanceof TypeError)throw new Error('无法连接语音服务，请检查网络后重试');throw error;}finally{clearTimeout(timeout);}
 }
 async start(){
  if(this.current||this.starting||this.closing)return;
  this.starting=true;
  const s:Call={engine:null,ended:false,ready:false,started:0,transcripts:new VoiceTranscripts(),remoteAt:0,lastSoundAt:0};this.current=s;
  const active=()=>this.current===s&&!s.ended;
  const fail=(message:string)=>{if(active()){this.ui.error(message);void this.end();}};
  this.ui.active(true);this.ui.status('thinking');
  try{
   if(Platform.OS==='web')throw new Error('实时通话请使用新版安卓安装包');
   if(Platform.OS==='android'){
    const result=await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
    if(!active())return;
    if(result!==PermissionsAndroid.RESULTS.GRANTED)throw new Error('请允许麦克风权限后重试');
   }
   // Load the native SDK only after permission; the separate web entry never imports it.
   const rtc=await import('react-native-agora');
   if(!active())return;
   const voice = await loadSpeechVoice();
   if(!active())return;
   const p:Prepared=await this.api('prepare',undefined,voice);s.prepared=p;
   if(!active()){await this.api('end',p.sessionId).catch(()=>{});return;}
   s.heartbeat=setInterval(()=>{
    if(!active()||s.heartbeatBusy)return;s.heartbeatBusy=true;
    void this.api('heartbeat',p.sessionId).catch(error=>fail(error instanceof Error?error.message:'服务端连接中断，本次通话已结束')).finally(()=>{s.heartbeatBusy=false;});
   },5000);
   const engine=rtc.createAgoraRtcEngine();s.engine=engine;
   const check=(code:number)=>{if(code<0)throw new Error('手机音频初始化失败，请重新开始通话');};
   check(engine.initialize({appId:p.appId,channelProfile:rtc.ChannelProfileType.ChannelProfileCommunication}));
   check(engine.enableAudio());
   check(engine.setAudioProfile(rtc.AudioProfileType.AudioProfileSpeechStandard,rtc.AudioScenarioType.AudioScenarioAiClient));
   check(engine.setDefaultAudioRouteToSpeakerphone(true));
   check(engine.enableAudioVolumeIndication(150,3,true));
   let joinedResolve:()=>void=()=>{};let joinedReject:(error:Error)=>void=()=>{};
   const joined=new Promise<void>((resolve,reject)=>{joinedResolve=resolve;joinedReject=reject;});
   const joinTimeout=setTimeout(()=>joinedReject(new Error('语音频道连接超时')),20000);
   s.joinCancel=()=>joinedReject(new Error('通话已取消'));
   s.handler={
    onJoinChannelSuccess:()=>joinedResolve(),
    onError:(code)=>{const message=`手机语音引擎出错（代码 ${code}），请检查网络和麦克风权限`;joinedReject(new Error(message));fail(message);},
    onConnectionStateChanged:(_c,state)=>{if(state===rtc.ConnectionStateType.ConnectionStateFailed)fail('网络连接中断，通话已结束');},
    onUserOffline:(_c,uid)=>{if(uid===p.agentUid&&s.ready)fail('对方已离开，本次通话结束');},
    onTokenPrivilegeWillExpire:()=>{void this.api('renew',p.sessionId).then(value=>{if(active())check(engine.renewToken(value.token));}).catch(error=>fail(error instanceof Error?error.message:'通话凭证续期失败，请重新连接'));},
    onAudioVolumeIndication:(_c,speakers)=>{
     if(!active())return;
     if(s.ready&&speakers.some(v=>(v.uid===0||v.uid===p.agentUid)&&((v.volume||0)>5||v.uid===0&&v.vad===1)))s.lastSoundAt=Date.now();
     const remote=speakers.find(v=>v.uid===p.agentUid);
     this.ui.level(Math.min(1,(remote?.volume||0)/100));
     if(remote&&(remote.volume||0)>5){s.remoteAt=Date.now();this.ui.status('speaking');}
     else if(s.ready&&Date.now()-s.remoteAt>450)this.ui.status('listening');
    },
    onStreamMessage:(_c,uid,_stream,data)=>{
     if(!active()||uid!==p.agentUid)return;
     const raw=typeof data==='string'?data:Array.from(data,b=>String.fromCharCode(b)).join('');
     const event=s.transcripts.receive(raw);
     if(event==='updated'){s.lastSoundAt=Date.now();this.ui.messages(s.transcripts.messages.map(m=>({...m})));}
     if(event==='interrupted'){s.remoteAt=0;this.ui.status('listening');}
     if(event==='error')fail(s.transcripts.errorMessage||'语音服务暂时出错，请稍后重试');
    }
   };
   engine.registerEventHandler(s.handler);
   try{
    check(engine.joinChannel(p.token,p.channel,p.uid,{clientRoleType:rtc.ClientRoleType.ClientRoleBroadcaster,publishMicrophoneTrack:true,autoSubscribeAudio:true}));
    await joined;
   }finally{clearTimeout(joinTimeout);s.joinCancel=undefined;}
   if(!active())return;
   await this.api('start',p.sessionId);
   if(!active()){await this.api('end',p.sessionId).catch(()=>{});return;}
   s.ready=true;s.started=Date.now();s.lastSoundAt=s.started;this.ui.status('listening');
   s.timer=setInterval(()=>{if(!active())return;this.ui.clock(Math.floor((Date.now()-s.started)/1000));if(Date.now()-s.lastSoundAt>=30000){this.ui.error('连续30秒未检测到声音，通话已自动结束');void this.end();}},250);
  }catch(error){if(active()){this.ui.error(error instanceof Error?error.message:'通话暂时不可用');await this.end();}}
  finally{this.starting=false;}
 }
 async end(){
  if(this.closing)return this.closing;
  const s=this.current;if(!s)return;
  this.current=null;s.ended=true;s.joinCancel?.();
  clearInterval(s.timer);clearInterval(s.heartbeat);
  // Send the end request before native teardown; Android can suspend JS immediately after backgrounding.
  const firstEndRequest=s.prepared?this.api('end',s.prepared.sessionId).catch(()=>null):null;
  try{if(s.engine){if(s.handler)s.engine.unregisterEventHandler(s.handler);s.engine.leaveChannel();s.engine.release();}}catch{/* Server cleanup must always run. */}
  s.engine=null;this.ui.active(false);this.ui.status('idle');this.ui.level(0);
  const seconds=s.started?Math.floor((Date.now()-s.started)/1000):0;
  this.ui.ended(s.transcripts.messages.map(m=>({...m})),seconds);s.transcripts.clear();
  const closing=(async()=>{
   if(s.prepared){
    for(let attempt=0;attempt<3;attempt++){
     try{const result=attempt===0?await firstEndRequest:await this.api('end',s.prepared.sessionId);if(result?.ended)return;}catch{/* Independent cron reconciles if the phone is offline. */}
     if(attempt<2)await new Promise(resolve=>setTimeout(resolve,1500));
    }
    if(AppState.currentState==='active')this.ui.error('通话已在手机上结束，服务器正在清理，请稍后再试');
   }
  })();
  this.closing=closing;try{await closing;}finally{if(this.closing===closing)this.closing=null;}
 }
}
