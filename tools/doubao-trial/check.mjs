import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { RealtimeConversation } from './protocol.mjs';
import { normalizeVoiceText, realtimeSession } from '../../shared/doubaoVoice.ts';
import { createDoubaoTts } from '../../supabase/functions/doubao-tts/provider.ts';
import { createVoiceHandler } from '../../supabase/functions/doubao-tts/handler.ts';

const checks = [];
async function test(name, run) { await run(); checks.push({ name, passed: true }); }
await test('validate text and voice rate without sending secrets', () => {
  assert.equal(normalizeVoiceText({ text: 'x'.repeat(601) }), null);
  assert.equal(normalizeVoiceText({ text: 'word', rate: NaN }), null);
  assert.equal(normalizeVoiceText({ text: 'word', language: 'unexpected' }), null);
  assert.deepEqual(normalizeVoiceText({ text: '  Good   morning! ', rate: 10 }), { text: 'Good morning!', language: 'en', rate: 2 });
  const session = realtimeSession('voice');
  assert.equal(session.session.audio.input.format.rate, 16000);
  assert.equal(session.session.audio.output.format.type, 'pcm_s16le');
  assert.equal(session.session.model, '1.3.0.0');
  assert.ok(!JSON.stringify(session).includes('api_key'));
});
await test('server cancellation clears audio; stale chunks and ASR cannot restart it', () => {
  const played = [], states = [];
  let clears = 0;
  const c = new RealtimeConversation({ clearAudio() { clears++; }, state(v) { states.push(v); }, audio(a) { played.push(a); }, user() {}, assistant() {} });
  c.handle({ type: 'response.created', response: { id: 'one' } });
  c.handle({ type: 'response.output_audio.delta', response_id: 'one', delta: 'first' });
  c.handle({ type: 'conversation.item.input_audio_transcription.completed', transcript: 'Wait!' });
  assert.equal(c.state, 'speaking', 'ASR is subtitles only');
  c.handle({ type: 'response.canceled', response_id: 'one' });
  assert.equal(c.state, 'listening'); assert.equal(clears, 2);
  c.handle({ type: 'response.output_audio.delta', response_id: 'one', delta: 'old' });
  c.handle({ type: 'response.created', response: { id: 'two' } });
  c.handle({ type: 'response.canceled', response_id: 'one' });
  assert.equal(c.state, 'speaking', 'previous cancellation cannot cancel a newer response');
  c.handle({ type: 'response.output_audio.delta', response_id: 'one', delta: 'old' });
  c.handle({ type: 'response.output_audio.delta', response_id: 'two', delta: 'new' });
  c.handle({ type: 'response.done', response_id: 'two' });
  assert.deepEqual(played, ['first', 'new']);
  assert.equal(clears, 3, 'natural completion preserves the last audio tail');
});
await test('TTS JSONL accepts arbitrary byte splits and merges padded Base64 chunks', async () => {
  const payload = [
    { event: 'ready', session_id: 'test' },
    { event: 'audio', audio: btoa('abcde') },
    { event: 'audio', audio: btoa('fghij') },
    { event: 'final', is_final: true, reason: 'TTS_STREAM_FINAL_REASON_CLOSED' },
  ].map(v => JSON.stringify(v)).join('\n');
  let captured;
  const synthesize = createDoubaoTts({ key: 'test-only', englishVoice: 'test/en', chineseVoice: 'test-zh', fetcher: async (url, options) => {
    captured = { url, options };
    let at = 0;
    return new Response(new ReadableStream({ pull(controller) { if (at >= payload.length) controller.close(); else { controller.enqueue(new TextEncoder().encode(payload.slice(at, at + 7))); at += 7; } } }));
  } });
  const result = await synthesize({ text: 'Hello!', language: 'en', rate: .9 });
  assert.equal(new TextDecoder().decode(result), 'abcdefghij');
  assert.ok(captured.url.includes('test%2Fen/streaming'));
  const body = JSON.parse(captured.options.body);
  assert.equal(body.voice_settings.speed, .9);
  assert.equal(captured.options.headers['X-Api-Key'], 'test-only');
});
await test('TTS refuses provider errors, missing final, missing audio and wrong permissions', async () => {
  for (const payload of [
    [{ event: 'audio', audio: btoa('partial') }],
    [{ event: 'error', error: { message: 'do-not-expose' } }],
    [{ event: 'final', reason: 'other' }],
    [{ event: 'final', reason: 'TTS_STREAM_FINAL_REASON_CLOSED' }],
  ]) {
    const synthesize = createDoubaoTts({ key: 'test', englishVoice: 'test', chineseVoice: 'test', fetcher: async () => new Response(payload.map(v => JSON.stringify(v)).join('\n')) });
    await assert.rejects(synthesize({ text: 'word', language: 'en', rate: 1 }));
  }
  const synthesize = createDoubaoTts({ key: 'test', englishVoice: 'test', chineseVoice: 'test', fetcher: async () => new Response('sensitive', { status: 403 }) });
  await assert.rejects(synthesize({ text: 'word', language: 'en', rate: 1 }), /voice_not_authorized/);
});
await test('TTS authenticates, bounds input, reserves budget first, and hides upstream errors', async () => {
  const calls = [];
  let allow = true;
  const handler = createVoiceHandler({ enabled: true, authenticate: async token => token === 'valid' ? 'user' : null,
    reserve: async (_user, characters) => { calls.push(['reserve', characters]); return allow; },
    synthesize: async () => { calls.push(['synthesize']); return new TextEncoder().encode('MP3'); },
  });
  const request = (data, token = 'valid') => new Request('https://test/', { method: 'POST', headers: token ? { Authorization: 'Bearer ' + token } : {}, body: typeof data === 'string' ? data : JSON.stringify(data) });
  assert.equal((await handler(request({ text: 'hello' }, null))).status, 401);
  assert.equal((await handler(request({ text: 'hello' }, 'anon'))).status, 401);
  assert.equal((await handler(request('bad-json'))).status, 400);
  assert.equal((await handler(request({ text: 'x'.repeat(601) }))).status, 400);
  assert.equal((await handler(request('x'.repeat(6001)))).status, 413);
  assert.deepEqual(calls, []);
  allow = false; assert.equal((await handler(request({ text: 'hello' }))).status, 429);
  assert.deepEqual(calls, [['reserve', 5]]);
  allow = true;
  const ok = await handler(request({ text: 'hello' }));
  assert.equal(ok.status, 200); assert.equal((await ok.json()).audioBase64, btoa('MP3'));
  assert.deepEqual(calls.slice(-2), [['reserve', 5], ['synthesize']]);
  const disabled = createVoiceHandler({ enabled: false, authenticate: async () => 'user' });
  assert.equal((await disabled(request({ text: 'hello' }))).status, 503);
  const broken = createVoiceHandler({ enabled: true, authenticate: async () => 'user', reserve: async () => true, synthesize: async () => { throw new Error('private-key=never-return-this'); } });
  const error = await broken(request({ text: 'hello' }));
  assert.equal(error.status, 502); assert.equal((await error.text()).includes('private-key'), false);
});
await test('audio thread captures exact 20 ms packets while playing and clears instantly', () => {
  let AudioClass;
  const messages = [];
  const context = vm.createContext({ sampleRate: 48000, Int16Array, Math, AudioWorkletProcessor: class { port = { postMessage: data => messages.push(data), onmessage: null }; }, registerProcessor: (_name, cls) => { AudioClass = cls; } });
  vm.runInContext(fs.readFileSync(new URL('./audio-worklet.js', import.meta.url), 'utf8'), context);
  const processor = new AudioClass();
  processor.port.onmessage({ data: { type: 'audio', buffer: new Int16Array(2400).fill(10000).buffer } });
  let outputHadSound = false;
  for (let i = 0; i < 30; i++) {
    const output = new Float32Array(128);
    processor.process([[new Float32Array(128).fill(.2)]], [[output]]);
    if (output.some(v => v > .1)) outputHadSound = true;
  }
  assert.ok(outputHadSound);
  const frames = messages.filter(m => m.type === 'microphone');
  assert.equal(frames.length, 4); // 3840 samples at 48 kHz = 80 ms.
  assert.ok(frames.every(m => m.buffer.byteLength === 640));
  assert.ok(frames.every(m => Math.abs(m.rms - .2) < .001));
  processor.port.onmessage({ data: { type: 'clear' } });
  const output = new Float32Array(128);
  processor.process([[new Float32Array(128).fill(.2)]], [[output]]);
  assert.ok(output.every(v => v === 0));
  assert.equal(processor.queued, 0);
});

console.log(JSON.stringify({ passed: true, checks, scope: 'Offline contract, protocol, input, auth and audio-thread tests. No cloud call or microphone permission used.' }, null, 2));
