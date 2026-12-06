import { createClient } from 'npm:@supabase/supabase-js@2.105.4';
import { isSpeechVoice, speechVoiceId, DEFAULT_SPEECH_VOICE } from '../../../shared/speechVoices.ts';
import agora from 'npm:agora-token@2.0.7';
import { agentRequest } from '../../../shared/shengwangAgent.ts';

const { RtcTokenBuilder, RtcRole, ConvoAITokenBuilder } = agora;
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const appId = Deno.env.get('SHENGWANG_APP_ID') || '';
const certificate = Deno.env.get('SHENGWANG_APP_CERTIFICATE') || '';
const llmKey = Deno.env.get('SHENGWANG_LLM_API_KEY') || '';
const minimax = Deno.env.get('MINIMAX_API_KEY') || '';
const base = `https://api.agora.io/cn/api/conversational-ai-agent/v2/projects/${appId}`;
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization,apikey,content-type,x-client-info,x-cleanup-key', 'Cache-Control': 'no-store' };
const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
type Session = { id: string; user_id: string; channel: string; state: string; agent_id: string | null; stop_requested: boolean; expires_at: string; created_at: string; heartbeat_at: string };
class VoiceFailure extends Error { constructor(public code: string, public publicMessage: string, public status=502){super(code);} }
function aiToken(s: Session) { return ConvoAITokenBuilder.buildToken(appId, certificate, s.channel, '2001', 86400, 86400); }
async function provider(s: Session, route: string, body?: unknown) {
 const response = await fetch(base + route, { method: body === undefined ? 'GET' : 'POST', signal: AbortSignal.timeout(18000), headers: { Authorization: `agora token="${aiToken(s)}"`, 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
 if (response.status === 404 && route.endsWith('/leave')) return {};
 if (!response.ok) {
  const raw=await response.text();let detail: Record<string,unknown>={};try{detail=JSON.parse(raw);}catch{/* never expose raw provider bodies */}
  const candidate=String(detail.code||detail.error_code||'');const code=/^[a-zA-Z0-9_.-]{1,80}$/.test(candidate)?candidate:'unknown';
  const hint=raw.toLowerCase();
  const reason=/insufficient|balance|quota|credit|arrears/.test(hint)?'服务商报告额度或余额不足，请检查声网、MiniMax及大模型账户':response.status===401||response.status===403?'服务商鉴权或权限不足，请检查密钥和服务开通状态':response.status===429?'服务商请求过于频繁或并发已满，请稍后重试':response.status>=500?'服务商暂时异常，请稍后重试':'服务商拒绝了通话请求，请检查服务配置';
  throw new VoiceFailure('provider_rejected',`${reason}（HTTP ${response.status}，代码 ${code}）`);
 }
 return response.status === 204 ? {} : response.json();
}
async function update(id: string, values: Record<string, unknown>) {
 const { error } = await admin.from('mobile_voice_sessions').update(values).eq('id', id);
 if (error) throw new Error('storage_unavailable');
}
async function find(s: Session): Promise<string | null> {
 for (const state of ['RUNNING', 'STARTING', 'IDLE', 'STOPPING']) {
  const value = await provider(s, `/agents?channel=${encodeURIComponent(s.channel)}&state=${state}&limit=20`);
  if (!Array.isArray(value.data?.list) || value.data.list.length > 1) throw new Error('cleanup_unconfirmed');
  if (value.data.list[0]?.agent_id) return value.data.list[0].agent_id;
 }
 return null;
}
async function stop(s: Session, reconcile = false) {
 const { data: current, error } = await admin.from('mobile_voice_sessions').update({ stop_requested: true }).eq('id', s.id).select('*').single();
 if (error || !current) throw new Error('storage_unavailable');
 s = current;
 if (s.state === 'ended') return true;
 // A concurrent join must finish saving its ID before the row is finalized.
 if (s.state === 'starting' && Date.now() - Date.parse(s.created_at) < 45000) return false;
 await update(s.id, { state: 'stopping' });
 const id = s.agent_id || (reconcile ? await find(s) : null);
 if (id) await provider(s, `/agents/${encodeURIComponent(id)}/leave`, {});
 await update(s.id, { state: 'ended' });
 return true;
}
async function cleanup() {
 const { data, error } = await admin.from('mobile_voice_sessions').select('*').neq('state', 'ended').or(`expires_at.lt.${new Date().toISOString()},heartbeat_at.lt.${new Date(Date.now()-30000).toISOString()},stop_requested.eq.true`).limit(20);
 if (error) throw new Error('storage_unavailable');
 let stopped = 0;
 for (const s of data || []) { try { if (await stop(s, true)) stopped++; } catch { /* next cron retries; never hide an uncertain session */ } }
 return { checked: data?.length || 0, stopped };
}
Deno.serve(async request => {
 if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
 if (request.method !== 'POST') return json(405, { error: 'method_not_allowed' });
 try {
  if (!/^[a-f0-9]{32}$/i.test(appId) || !certificate || !llmKey || !minimax) return json(503, { error: 'voice_not_configured', message:'语音服务尚未配置完整，请检查声网、MiniMax及大模型密钥' });
  const reader = request.body?.getReader();
  if (!reader) return json(400, { error: 'invalid_input' });
  const decoder = new TextDecoder(); let bodyText = '', bytes = 0;
  try {
   while (true) {
    const chunk = await reader.read(); if (chunk.done) break;
    bytes += chunk.value.length;
    if (bytes > 1500) { await reader.cancel(); return json(413, { error: 'input_too_large' }); }
    bodyText += decoder.decode(chunk.value, { stream: true });
   }
   bodyText += decoder.decode();
  } finally { reader.releaseLock(); }
  let body;
  try { body = JSON.parse(bodyText); if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('invalid'); } catch { return json(400, { error: 'invalid_input' }); }
  if (body.action === 'cleanup') {
   const secret = Deno.env.get('MOBILE_VOICE_CLEANUP_KEY');
   if (!secret || request.headers.get('x-cleanup-key') !== secret) return json(401, { error: 'unauthorized' });
   return json(200, await cleanup());
  }
  const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) return json(401, { error: 'sign_in_required' });
  const { data: { user }, error: authError } = await admin.auth.getUser(token);
  if (authError || !user || user.is_anonymous) return json(401, { error: 'sign_in_required' });
  if (body.action === 'prepare') {
   if(body.voice !== undefined && !isSpeechVoice(body.voice)) return json(400,{error:'invalid_voice'});
   // The OS may suspend or kill JS before its background end request reaches us.
   // Reconcile only this user's stale lease before reserving another call.
   const { data: previous, error: previousError } = await admin.from('mobile_voice_sessions').select('*').eq('user_id', user.id).neq('state', 'ended').maybeSingle();
   if (previousError) throw new VoiceFailure('storage_unavailable','通话数据库操作失败，请稍后重试');
   if (previous && (previous.stop_requested || Date.parse(previous.heartbeat_at) < Date.now() - 30000 || Date.parse(previous.expires_at) < Date.now())) {
    try { await stop(previous, true); } catch { /* The independent cleanup job will retry. */ }
   }
   const { data, error } = await admin.rpc('reserve_mobile_voice', { p_user: user.id });
   if(error)throw new VoiceFailure('storage_unavailable','通话数据库操作失败，请稍后重试');
   if(!data?.[0])return json(409,{error:'active_call',message:'上一次通话尚未结束或正在清理，请稍后重试'});
   const s = data[0] as Session;
   await update(s.id, {speech_voice: body.voice || DEFAULT_SPEECH_VOICE});
   return json(200, { sessionId: s.id, appId, channel: s.channel, uid: 1001, agentUid: 2001, expiresAt: s.expires_at,
    token: RtcTokenBuilder.buildTokenWithUid(appId, certificate, s.channel, 1001, RtcRole.PUBLISHER, 3600, 3600) });
  }
  if (!/^[a-f0-9-]{36}$/i.test(body.sessionId || '')) return json(400, { error: 'invalid_session' });
  const { data: s, error } = await admin.from('mobile_voice_sessions').select('*').eq('id', body.sessionId).eq('user_id', user.id).maybeSingle();
  if (error || !s) return json(404, { error: 'session_not_found' });
  if (body.action === 'end') return json(200, { ended: await stop(s, s.state !== 'prepared') });
  if (s.stop_requested || s.state === 'ended' || Date.parse(s.expires_at) <= Date.now()) return json(409, { error: 'session_expired' });
  if (body.action === 'heartbeat' || body.action === 'renew') {
   await update(s.id, { heartbeat_at: new Date().toISOString(), expires_at:new Date(Date.now()+120000).toISOString() });
   return json(200, body.action==='renew'?{token:RtcTokenBuilder.buildTokenWithUid(appId,certificate,s.channel,1001,RtcRole.PUBLISHER,3600,3600)}:{active:true});
  }
  if (body.action === 'start') {
   // A compare-and-swap prevents retries and concurrent requests creating multiple agents.
   const { data: claimed, error: claimError } = await admin.from('mobile_voice_sessions').update({ state: 'starting' }).eq('id', s.id).eq('state', 'prepared').eq('stop_requested', false).select('id');
   if (claimError || !claimed?.length) return json(409, { error: 'already_started_or_canceled' });
   try {
    const value = await provider(s, '/join', agentRequest({ llmKey, ttsVendor: 'minimax', ttsParams: {
     key: minimax, model: 'speech-2.8-turbo', voice_setting: { voice_id: speechVoiceId(s.speech_voice), speed: 0.95, vol: 1, pitch: 0 }, audio_setting: { sample_rate: 24000 },
    } }, { name: 'lensgo-mobile-'+s.id, channel: s.channel, uid: 1001, agentUid: 2001 }, aiToken(s)));
    if (!/^[\w-]{1,200}$/.test(value.agent_id || '')) throw new Error('invalid_agent');
    await update(s.id, { agent_id: value.agent_id, state: 'running' });
    const { data: latest, error: latestError } = await admin.from('mobile_voice_sessions').select('*').eq('id', s.id).single();
    if (latestError || !latest) throw new Error('storage_unavailable');
    if (latest.stop_requested || Date.parse(latest.expires_at) <= Date.now()) { await stop(latest, true); return json(409, { error: 'session_canceled' }); }
    return json(200, { running: true });
   } catch (error) {
    // A timed-out join may still be metered. Keep the row for independent cron reconciliation.
    await update(s.id, { state: 'stopping', stop_requested: true });
    if(error instanceof VoiceFailure)return json(error.status,{error:error.code,message:error.publicMessage});
    return json(502, { error: 'voice_unavailable', message:error instanceof Error&&error.name==='TimeoutError'?'连接声网超时，请检查网络后重试':'通话启动失败，服务商未返回可用连接，请检查服务配置及状态' });
   }
  }
  return json(400, { error: 'invalid_action' });
 } catch(error) { if(error instanceof VoiceFailure)return json(error.status,{error:error.code,message:error.publicMessage});return json(502,{error:'voice_unavailable',message:error instanceof Error&&error.name==='TimeoutError'?'语音服务请求超时，请检查网络后重试':'语音服务连接或数据库操作失败，请检查服务端日志'}); }
});
