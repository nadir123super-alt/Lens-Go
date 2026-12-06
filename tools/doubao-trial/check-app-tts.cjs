const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path'), assert = require('node:assert/strict');
const ts = require('typescript');
const base = path.resolve(__dirname, '../..');
const tick = () => new Promise(resolve => setTimeout(resolve, 0));
function moduleFrom(file, imports, env = { EXPO_PUBLIC_TTS_PROVIDER: process.env.TEST_TTS_PROVIDER === 'minimax' ? 'minimax' : 'doubao', EXPO_PUBLIC_SUPABASE_URL: 'https://test.supabase.co', EXPO_PUBLIC_SUPABASE_ANON_KEY: 'public' }) {
  const output = ts.transpileModule(fs.readFileSync(path.join(base, file), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(output, { exports: module.exports, module, require(name) { if (!(name in imports)) throw Error('Unexpected import ' + name); return imports[name]; }, console: { log() {}, warn() {}, error() {} }, process: { env }, setTimeout, clearTimeout, setInterval, clearInterval, AbortController, fetch: (...args) => imports.fetch(...args) }, { filename: file });
  return module.exports;
}
const checks = [];
const testProvider = process.env.TEST_TTS_PROVIDER === 'minimax' ? 'minimax' : 'doubao';
(async () => {
  const voices = moduleFrom('shared/speechVoices.ts', {});
  const normalized = moduleFrom('shared/doubaoVoice.ts', {'./speechVoices.ts':voices});
  const otaCloud = moduleFrom('services/doubaoTtsService.ts', {
    './voicePreferenceService': {}, 'expo-av': {}, 'expo-file-system/legacy': {},
    'react-native': { Platform: { OS: 'android' } }, '@/shared/doubaoVoice': normalized,
    './supabaseClient': {},
  }, {}).default;
  assert.equal(otaCloud.provider,'minimax');
  assert.equal(otaCloud.enabled,true);
  checks.push('OTA bundle without build-profile env still selects MiniMax');
  let completeFetch, audioCreated = 0, played = 0, unloaded = 0, done = 0;
  const instances = [];
  let chosenVoice='female';const requestedVoices=[];
  class Sound {
    constructor() { audioCreated++; instances.push(this); }
    async loadAsync() {}
    setOnPlaybackStatusUpdate(cb) { this.callback = cb; }
    async playAsync() { played++; }
    async unloadAsync() { unloaded++; }
  }
  const cloud = moduleFrom('services/doubaoTtsService.ts', {
    './voicePreferenceService': { loadSpeechVoice: async () => chosenVoice },
    'expo-av': { Audio: { Sound } }, 'expo-file-system/legacy': {}, 'react-native': { Platform: { OS: 'web' } },
    '@/shared/doubaoVoice': normalized, './supabaseClient': { supabase: { auth: { getSession: async () => ({ data: { session: { access_token: 'user-token' } } }) } } },
    fetch: (_url, { signal, body }) => new Promise((resolve, reject) => { requestedVoices.push(JSON.parse(body).voice); assert.equal(_url, 'https://test.supabase.co/functions/v1/' + testProvider + '-tts'); completeFetch = () => resolve({ ok: true, json: async () => ({ provider: testProvider, format: 'audio/mpeg', audioBase64: 'YWJjZA==' }) }); signal.addEventListener('abort', () => reject(Error('canceled'))); }),
  }).default;
  const input = { text: 'word', language: 'en', rate: 1 };
  const pending = cloud.trySpeak(input, { onDone() { done++; } });
  await tick(); cloud.stop();
  assert.equal(await pending, true); completeFetch(); await tick();
  assert.equal(audioCreated, 0); assert.equal(done, 0);
  checks.push('canceling during cloud synthesis never starts stale playback or onDone');
  const playing = cloud.trySpeak(input, { onDone() { done++; } });
  await tick(); completeFetch(); assert.equal(await playing, true);
  assert.equal(played, 1);
  instances.at(-1).callback({ isLoaded: true, didJustFinish: true, positionMillis: 500, durationMillis: 500 });
  await tick(); assert.equal(done, 1); assert.equal(unloaded, 1);
  const cached = cloud.trySpeak(input, {}); await cached;
  assert.equal(played, 2); cloud.stop();
  checks.push('MP3 completion cleans up once; repeated word can play from local cache');

  chosenVoice='male';
  const changed=cloud.trySpeak(input,{});await tick();completeFetch();await changed;cloud.stop();
  assert.equal(requestedVoices.at(-1),'male');
  const before=requestedVoices.length;chosenVoice='female';await cloud.trySpeak(input,{});cloud.stop();
  assert.equal(requestedVoices.length,before);
  checks.push('female and male requests use separate audio caches; switching back reuses correct voice');

  const fallbackAlerts=[];let fallbackSpeech=0,fallbackErrors=0,fallbackDone=0;
  const fallbackService=moduleFrom('services/edgeTtsService.ts', {
    'expo-speech': { speak(){fallbackSpeech++;},stop(){} },
    './doubaoTtsService': { default: { enabled:true,provider:'minimax',fallbackReason:'云端发音额度已用完',trySpeak:async()=>false,stop(){} },__esModule:true },
    './speechSettingsService': { getSpeechRate:()=>1 },
    './pixelAlert': { PixelAlert: { alert(...args){fallbackAlerts.push(args);} } },
    'expo-av': { Audio:{setAudioModeAsync:async()=>{}},InterruptionModeAndroid:{DuckOthers:1},InterruptionModeIOS:{DuckOthers:1} },
  }).default;
  await fallbackService.speak({text:'word',onError(){fallbackErrors++;},onDone(){fallbackDone++;}});
  await fallbackService.speak({text:'word',onError(){fallbackErrors++;},onDone(){fallbackDone++;}});
  assert.equal(fallbackSpeech,0,'the selected cloud voice must never silently become system TTS');
  assert.equal(fallbackErrors,2);
  assert.equal(fallbackDone,0,'failed audio must not count as completed pronunciation');
  assert.equal(fallbackAlerts.length,1);
  assert.match(fallbackAlerts[0][1],/额度已用完/);
  checks.push('cloud failure reports the reason and never replaces the chosen voice with system TTS');

  let speechCalls = [], stops = 0, releasePrepare;
  const prepare = [];
  const edge = moduleFrom('services/edgeTtsService.ts', {
    'expo-speech': { speak(text, callbacks) { speechCalls.push({ text, callbacks }); }, stop() { stops++; } },
    './doubaoTtsService': { default: { enabled: false, stop() {} }, __esModule: true },
    './speechSettingsService': { getSpeechRate: () => 1 },
    './pixelAlert': { PixelAlert: { alert() {} } },
    'expo-av': { Audio: { setAudioModeAsync: () => prepare.length ? new Promise(resolve => { releasePrepare = resolve; }) : Promise.resolve() }, InterruptionModeAndroid: { DuckOthers: 1 }, InterruptionModeIOS: { DuckOthers: 1 } },
  }).default;
  prepare.push(true);
  const old = edge.speak({ text: 'old' }); await tick(); edge.stop(); releasePrepare(); await old;
  assert.equal(speechCalls.length, 0);
  prepare.length = 0;
  await edge.speakMixed('hello 你好'); await tick();
  assert.equal(speechCalls.length, 1);
  await new Promise(resolve => setTimeout(resolve, 280));
  assert.equal(speechCalls.length, 1, 'next language waits for actual completion');
  speechCalls[0].callbacks.onDone(); await new Promise(resolve => setTimeout(resolve, 280));
  assert.equal(speechCalls.length, 2);
  assert.equal(speechCalls[1].text, '你好'); edge.stop();
  checks.push('stop during audio setup invalidates old speech; mixed languages wait for actual playback completion');
  let finalDone = 0;
  await edge.speakMixed('hello 你好', undefined, () => finalDone++); await tick();
  edge.stop(); const count = speechCalls.length;
  await new Promise(resolve => setTimeout(resolve, 280));
  assert.equal(speechCalls.length, count); assert.equal(finalDone, 0);
  checks.push('external stop cancels the whole mixed-language sequence without restarting later segments');
  console.log(JSON.stringify({ passed: true, checks, scope: 'Mocked Expo AV / system TTS / Supabase / fetch. No Android or cloud claim.' }, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });
