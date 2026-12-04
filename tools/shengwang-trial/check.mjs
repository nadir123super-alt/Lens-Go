import assert from 'node:assert/strict';
import { Sessions } from './sessions.mjs';
import { VoiceCall } from './controller.mjs';
import { agentRequest } from './config.mjs';
import { createProvider } from './provider.mjs';

const checks = [];
const clone = value => JSON.parse(JSON.stringify(value));
const tick = () => new Promise(resolve => setTimeout(resolve, 0));
const config = { ready: true, missing: [], appId: '1'.repeat(32), certificate: '2'.repeat(32), llmKey: 'secret-llm', ttsVendor: 'minimax', ttsParams: { key: 'secret-tts', model: 'speech-2.8-turbo' } };
function server(overrides = {}) {
  let ledger = { reservedSeconds: 0, active: null }, time = 10000;
  const events = [];
  const api = { credentials: s => ({ appId: config.appId, channel: s.channel, uid: s.uid, token: 'scoped-token' }), start: async () => { events.push('start'); return 'agent-one'; }, stop: async () => { events.push('stop'); }, find: async () => null, interrupt: async () => { events.push('interrupt'); }, ...overrides };
  const manager = new Sessions({ loadConfig: () => config, loadLedger: () => clone(ledger), saveLedger: value => { ledger = clone(value); }, provider: () => api, now: () => time });
  return { manager, api, events, get ledger() { return ledger; }, advance(ms) { time += ms; } };
}
async function test(name, work) { await work(); checks.push({ name, passed: true }); }
await test('ordinary voice interruption stays enabled; semantic paid add-on stays off', () => {
  const request = agentRequest(config, { name: 'n', channel: 'room', uid: 1001, agentUid: 2001 }, 'agent-token');
  assert.equal(request.properties.interruption.enable, true);
  assert.equal(request.properties.interruption.mode, 'start_of_speech');
  assert.equal(request.properties.turn_detection.config.end_of_speech.mode, 'vad');
  assert.equal(request.properties.idle_timeout, 10);
  assert.equal(request.properties.llm.params.max_tokens, 90);
  assert.equal(request.properties.advanced_features.enable_rtm, false);
});
await test('credential response hides server secrets and binds users to a unique channel', () => {
  const s = server(); const prepared = s.manager.prepare();
  assert.equal(s.ledger.reservedSeconds, 120);
  assert.equal(s.events.length, 0, 'preparing does not start an agent');
  assert.ok(!JSON.stringify(prepared).includes('secret'));
  assert.ok(!JSON.stringify(prepared).includes(config.certificate));
  assert.throws(() => s.manager.prepare(), /上一次/);
});
await test('cancel during agent creation waits and stops the late-created agent', async () => {
  let resolveStart;
  const s = server({ start: () => new Promise(resolve => { resolveStart = resolve; }) });
  const p = s.manager.prepare();
  const started = s.manager.start(p.sessionId);
  const stopping = s.manager.end(p.sessionId);
  resolveStart('late-agent');
  assert.equal((await started).running, false); await stopping;
  assert.equal(s.events.filter(e => e === 'stop').length, 1);
  assert.equal(s.ledger.active, null); assert.equal(s.manager.current, null);
});
await test('leave failure retries and never permits another overlapping call', async () => {
  let attempts = 0;
  const s = server({ stop: async () => { attempts++; if (attempts < 4) throw Error('network'); } });
  const p = s.manager.prepare(); await s.manager.start(p.sessionId);
  await assert.rejects(s.manager.end(p.sessionId), /停止智能体/);
  assert.ok(s.ledger.active); assert.throws(() => s.manager.prepare(), /上一次/);
  await s.manager.end(p.sessionId); assert.equal(attempts, 4); assert.equal(s.ledger.active, null);
});
await test('start timeout reconciles created agent and cleans it; a lost browser heartbeat stops the agent', async () => {
  const s = server({ start: async () => { throw Error('timeout'); }, find: async () => 'created-despite-timeout' });
  const p = s.manager.prepare(); await assert.rejects(s.manager.start(p.sessionId), /timeout/);
  assert.equal(s.events.filter(e => e === 'stop').length, 1); assert.equal(s.ledger.active, null);
  const alive = server(); const a = alive.manager.prepare(); await alive.manager.start(a.sessionId);
  alive.advance(16000); await alive.manager.sweep(); assert.equal(alive.manager.current, null);
});
await test('hard duration limit, total local budget and restart recovery remain effective', async () => {
  const s = server(); const p = s.manager.prepare(); await s.manager.start(p.sessionId);
  for (let i = 0; i < 13; i++) { s.advance(10000); s.manager.heartbeat(p.sessionId); }
  await s.manager.sweep(); assert.equal(s.manager.current, null);
  for (let i = 0; i < 4; i++) { const p = s.manager.prepare(); await s.manager.end(p.sessionId); }
  assert.throws(() => s.manager.prepare(), /上限/);
  const crashed = server(); crashed.manager.prepare();
  crashed.api.find = async () => 'orphan-agent'; await crashed.manager.recover();
  assert.equal(crashed.events.filter(e => e === 'stop').length, 1); assert.equal(crashed.ledger.active, null);
});
await test('provider uses official China endpoint, short tokens and accurate list schema', async () => {
  const requests = [];
  const provider = createProvider(config, async (url, request) => {
    requests.push({ url, request });
    if (url.includes('/agents?')) return new Response(JSON.stringify({ data: { list: [{ agent_id: 'agent-found' }] } }));
    return new Response(JSON.stringify(url.endsWith('/join') ? { agent_id: 'agent-created' } : {}));
  });
  const s = { name: 'test', channel: 'unique_room', uid: 1001, agentUid: 2001 };
  assert.ok(provider.credentials(s).token.startsWith('007'));
  assert.equal(await provider.start(s), 'agent-created');
  assert.equal(await provider.find(s), 'agent-found');
  assert.ok(requests[0].url.startsWith('https://api.agora.io/cn/'));
  assert.ok(requests[0].request.headers.Authorization.startsWith('agora token="007'));
  assert.ok(requests[1].url.includes('channel=unique_room&state=RUNNING'));
});

class Emitter {
  handlers = {};
  on(key, callback) { (this.handlers[key] ||= []).push(callback); }
  off(key, callback) { this.handlers[key] = (this.handlers[key] || []).filter(c => c !== callback); }
  async emit(key, ...args) { for (const callback of this.handlers[key] || []) await callback(...args); }
}
const events = Object.fromEntries(['TRANSCRIPT_UPDATED', 'AGENT_STATE_CHANGED', 'AGENT_SPEAKING_CHANGED', 'AGENT_INTERRUPTED', 'AGENT_ERROR'].map(k => [k, k]));
function browser(overrides = {}) {
  const actions = [], timers = new Map(); let timerId = 0, now = 1000;
  const mic = { stop() { actions.push('mic-stop'); }, close() { actions.push('mic-close'); }, setMuted: async value => actions.push('mic-mute-' + value), getVolumeLevel: () => .1 };
  const remote = { play() { actions.push('remote-play'); }, stop() { actions.push('remote-stop'); } };
  const rtc = Object.assign(new Emitter(), { join: async () => actions.push('rtc-join'), publish: async () => actions.push('mic-publish'), subscribe: async () => actions.push('remote-subscribe'), leave: async () => actions.push('rtc-leave') });
  const ai = Object.assign(new Emitter(), { subscribeMessage() {}, destroy() { actions.push('ai-destroy'); } });
  const ui = Object.fromEntries(['active', 'status', 'error', 'hint', 'state', 'speaking', 'muted', 'clock', 'level', 'transcripts', 'refresh'].map(k => [k, (...args) => actions.push('ui-' + k)]));
  const api = async route => { actions.push(route); return route === '/api/prepare' ? { sessionId: 'session', appId: 'app', channel: 'channel', uid: 1001, agentUid: 2001, token: 'token', maxCallSeconds: 120 } : { running: true }; };
  const call = new VoiceCall({ api, AgoraRTC: { createMicrophoneAudioTrack: async () => mic, createClient: () => rtc }, AgoraVoiceAI: { init: async () => ai }, events, ui, now: () => now, every: callback => { timers.set(++timerId, callback); return timerId; }, cancel: id => timers.delete(id), ...overrides });
  return { call, actions, mic, remote, rtc, ai, timers, advance(ms) { now += ms; } };
}
await test('denied microphone never creates a token or a metered session', async () => {
  const b = browser({ AgoraRTC: { createMicrophoneAudioTrack: async () => { throw Object.assign(Error('denied'), { name: 'NotAllowedError' }); } } });
  await b.call.start(); assert.equal(b.actions.some(a => a.startsWith('/api/')), false); assert.equal(b.call.current, null);
});
await test('AI playback and automatic interruption keep microphone published; hangup closes all resources', async () => {
  const b = browser(); await b.call.start();
  assert.ok(b.actions.indexOf('mic-publish') < b.actions.indexOf('/api/start'));
  await b.rtc.emit('user-published', { uid: 2001, audioTrack: b.remote }, 'audio');
  await b.ai.emit(events.AGENT_SPEAKING_CHANGED, '2001', true);
  await b.ai.emit(events.AGENT_INTERRUPTED, '2001', {});
  assert.equal(b.actions.includes('mic-stop'), false); assert.equal(b.actions.some(a => a.startsWith('mic-mute-')), false);
  await b.call.end();
  assert.ok(b.actions.includes('/api/end')); assert.ok(b.actions.includes('mic-close')); assert.ok(b.actions.includes('rtc-leave')); assert.ok(b.actions.includes('ai-destroy'));
  assert.equal(b.timers.size, 0);
});
await test('cancel while preparing cleans the late session without joining RTC', async () => {
  let resolvePrepare;
  const routes = [];
  const b = browser({ api: async route => { routes.push(route); if (route === '/api/prepare') return new Promise(resolve => { resolvePrepare = resolve; }); return {}; } });
  const starting = b.call.start(); await tick(); await b.call.end();
  resolvePrepare({ sessionId: 'late' }); await starting;
  assert.ok(routes.includes('/api/end')); assert.equal(b.actions.includes('rtc-join'), false); assert.ok(b.actions.includes('mic-close'));
});
await test('remote audio subscribing after hangup cannot play stale sound', async () => {
  const b = browser(); let resolveSubscribe;
  b.rtc.subscribe = () => new Promise(resolve => { resolveSubscribe = resolve; });
  await b.call.start(); const subscribing = b.rtc.emit('user-published', { uid: 2001, audioTrack: b.remote }, 'audio');
  await b.call.end(); resolveSubscribe(); await subscribing;
  assert.equal(b.actions.includes('remote-play'), false);
});
await test('cancel during toolkit initialization prevents an old singleton destroying a new call', async () => {
  let resolveInit;
  const b = browser({ AgoraVoiceAI: { init: () => new Promise(resolve => { resolveInit = resolve; }) } });
  const first = b.call.start(); await tick(); await b.call.end();
  const joins = b.actions.filter(a => a === 'rtc-join').length;
  await b.call.start(); assert.equal(b.actions.filter(a => a === 'rtc-join').length, joins);
  resolveInit(b.ai); await first;
  assert.equal(b.call.starting, null); assert.ok(b.actions.includes('ai-destroy'));
});
await test('browser enforces two-minute limit even if server heartbeat remains healthy', async () => {
  const b = browser(); await b.call.start(); b.advance(120000);
  for (const run of [...b.timers.values()]) run(); await tick();
  assert.equal(b.call.current, null); assert.ok(b.actions.includes('/api/end'));
});
console.log(JSON.stringify({ passed: true, checks, scope: 'Offline mock lifecycle, billing limits, request shape and secret isolation. No real RTC join, agent creation or TTS generation.' }, null, 2));
