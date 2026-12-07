// Protocol-shaped XML and speech results here are synthetic, not captured supplier responses.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');

function load(file, mocks = {}, globals = {}) {
  const mod = { exports: {} };
  const js = ts.transpileModule(fs.readFileSync(path.join(root, file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(js, {
    exports: mod.exports, module: mod, console: { log() {}, warn() {}, error() {} },
    require(name) { if (mocks[name] instanceof Error) throw mocks[name]; return mocks[name] || require(name); },
    setTimeout, clearTimeout, process, atob, btoa, TextEncoder, TextDecoder, __DEV__: false, ...globals,
  }, { filename: file });
  return mod.exports;
}

async function main() {
  const { XFXmlParser } = load('utils/xf_speech/xfXmlParser.ts');
  const { getBusinessParams } = load('utils/xf_speech/businessParams.ts');
  const business = getBusinessParams('text', { ent: 'en_vip', category: 'read_sentence' });
  assert.equal(business.rst, 'entirety');
  assert.equal(business.ise_unite, '1');
  assert.equal(business.extra_ability, 'multi_dimension');

  const wordXml = '<xml_result><read_word><rec_paper><read_word total_score="20" accuracy_score="18"><sentence><word content="window" total_score="10" dp_message="128"/></sentence></read_word></rec_paper></read_word></xml_result>';
  const childXml = '<xml_result><read_word><rec_paper><read_word><total_score>4</total_score><sentence><word content="window" total_score="4" /></sentence></read_word></rec_paper></read_word></xml_result>';
  assert.equal(XFXmlParser.parseSync(childXml).totalScore, 4);
  assert.equal(XFXmlParser.parseSync(childXml).words.length, 1);
  const word = XFXmlParser.parseSync(wordXml);
  assert.equal(word.validScore, true);
  assert.equal(word.totalScore, 20);
  assert.equal(word.words.length, 1);
  assert.equal(word.words[0].score, 10);
  assert.equal(word.words[0].errorType, 'replace');
  const sentenceXml = '<xml_result><read_sentence><rec_paper><read_sentence total_score="83" integrity_score="70"><sentence><word><content>I</content><total_score>90</total_score></word><word content="drink" total_score="75"/></sentence><sentence><word content="tea" total_score="80"/></sentence></read_sentence></rec_paper></read_sentence></xml_result>';
  const sentence = XFXmlParser.parseSync(sentenceXml);
  assert.equal(sentence.totalScore, 83);
  assert.deepEqual(Array.from(sentence.words, w => w.text), ['I', 'drink', 'tea']);
  const liveSentenceShape = '<xml_result><read_sentence lan="en" type="study"><rec_paper><read_chapter><sentence total_score="99.52" accuracy_score="99"><word content="I" total_score="99"/><word content="drink" total_score="100"/></sentence></read_chapter></rec_paper></read_sentence></xml_result>';
  const liveSentence = XFXmlParser.parseSync(liveSentenceShape);
  assert.equal(liveSentence.validScore, true);
  assert.equal(liveSentence.totalScore, 100);
  assert.deepEqual(Array.from(liveSentence.words, w => w.text), ['I', 'drink']);
  assert.equal(XFXmlParser.parseSync(wordXml.replace('total_score="20"', 'total_score="0"')).validScore, true);
  assert.equal(XFXmlParser.parseSync(wordXml.replace('total_score="20"', 'total_score="150"')).validScore, false);
  assert.equal(XFXmlParser.parseSync('<xml_result><read_word><rec_paper><read_word/></rec_paper></read_word></xml_result>').validScore, false);
  assert.equal(XFXmlParser.parseSync('<xml_result><read_word total_score="40">').validScore, false);
  const regexParser = load('utils/xf_speech/xfXmlParser.ts', { 'fast-xml-parser': new Error('unavailable') }).XFXmlParser;
  assert.equal(regexParser.parseSync(wordXml).totalScore, 20);
  assert.equal(regexParser.parseSync(childXml).totalScore, 4);
  assert.equal(regexParser.parseSync(liveSentenceShape).validScore, true);
  assert.equal(regexParser.parseSync(wordXml).words.length, 1);
  assert.equal(regexParser.parseSync('<xml_result><read_word><rec_paper><read_word><sentence><word total_score="80" content="window"/></sentence></read_word></rec_paper></read_word></xml_result>').validScore, false);

  let firstFrame;
  class FakeSocket {
    static OPEN = 1;
    readyState = 1;
    constructor() { setTimeout(() => this.onopen?.(), 0); }
    send(data) {
      const frame = JSON.parse(data);
      if (frame.data?.status === 0) {
        firstFrame = frame;
        setTimeout(() => this.onmessage?.({ data: JSON.stringify({ code: 0, data: { status: 2, data: btoa(wordXml) } }) }), 0);
      }
    }
    close() { this.readyState = 3; this.onclose?.({ code: 1000 }); }
  }
  const clientModule = load('utils/xf_speech/xfiseClient.ts', {
    '../../services/recordingService': { getCurrentAudioEncoding: () => ({ encoding: 'raw', format: 'audio/L16;rate=16000', sampleRate: 16000 }) },
    './xfXmlParser': { XFXmlParser },
  }, { WebSocket: FakeSocket, TextDecoder });
  const client = new clientModule.XFiseClient('wss://synthetic', 'synthetic');
  const liveShape = await client.evaluate(business, [{ data: 'AA==' }], { encoding: 'raw', format: 'audio/L16;rate=16000', sampleRate: 16000 });
  assert.equal(firstFrame.business.rst, 'entirety');
  assert.equal(firstFrame.business.ise_unite, '1');
  assert.equal(firstFrame.business.extra_ability, 'multi_dimension');
  assert.equal(liveShape.totalScore, 20);

  let providerResult;
  const wav = payload => {
    const header = Buffer.alloc(44);
    header.write('RIFF', 0);
    header.writeUInt32LE(36 + payload.length, 4);
    header.write('WAVEfmt ', 8);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(1, 22);
    header.writeUInt32LE(16000, 24);
    header.writeUInt32LE(32000, 28);
    header.writeUInt16LE(2, 32);
    header.writeUInt16LE(16, 34);
    header.write('data', 36);
    header.writeUInt32LE(payload.length, 40);
    return Buffer.concat([header, payload]);
  };
  let syntheticAudio = wav(Buffer.alloc(2048, 1));
  let iatText = 'hello';
  class FakeIatSocket {
    constructor() { setTimeout(() => this.onopen?.(), 0); }
    send(data) {
      if (JSON.parse(data).data?.status === 0) setTimeout(() => this.onmessage?.({
        data: JSON.stringify({ code: 0, data: { status: 2, result: { ws: [{ cw: [{ w: iatText }] }] } } }),
      }), 0);
    }
    close() {}
  }
  let submittedBusiness;
  class FakeIseProvider { async evaluate(params) { submittedBusiness = params; return providerResult; } }
  const iflytek = load('services/iflytekService.ts', {
    'expo-file-system/legacy': { EncodingType: { Base64: 'base64' }, readAsStringAsync: async () => syntheticAudio.toString('base64') },
    './recordingService': { getCurrentAudioEncoding: () => ({ extension: '.wav', encoding: 'raw', format: 'audio/L16;rate=16000', sampleRate: 16000 }) },
    './textCleaner': { cleanTextForSpeech: text => text },
    '../utils/xf_speech/businessParams': { getBusinessParams },
    '../utils/xf_speech/index': { generateXFUrl: () => 'wss://synthetic' },
    '../utils/xf_speech/xfiseClient': { XFiseClient: FakeIseProvider },
  }, { WebSocket: FakeIatSocket, process: { env: { EXPO_PUBLIC_XF_APP_ID: 'synthetic', EXPO_PUBLIC_XF_API_KEY: 'synthetic', EXPO_PUBLIC_XF_API_SECRET: 'synthetic' } } });
  providerResult = { totalScore: 0, validScore: true, words: [], dimensions: { total_score: 0 } };
  const validZero = await iflytek.evaluateWithISE('synthetic.wav', 'hello', 'word');
  assert.equal(validZero.source, 'ise');
  assert.equal(validZero.score, 0);
  await iflytek.evaluateWithISE('synthetic.wav', 'I go', 'sentence');
  assert.equal(submittedBusiness.category, 'read_sentence');
  providerResult = { totalScore: 0, validScore: false, isRejected: true, words: [], dimensions: { total_score: 0 } };
  const fallback = await iflytek.evaluateWithISE('synthetic.wav', 'hello', 'word');
  assert.equal(fallback.source, 'iat');
  assert.equal(fallback.score, 0);
  assert.equal(fallback.recognized, 'hello');
  let androidIseCalls = 0;
  const box = (type, payload) => {
    const header = Buffer.alloc(8);
    header.writeUInt32BE(8 + payload.length, 0);
    header.write(type, 4);
    return Buffer.concat([header, payload]);
  };
  const synthetic3gp = Buffer.concat([box('ftyp', Buffer.alloc(8, 1)), box('mdat', Buffer.alloc(128, 1))]);
  const androidIflytek = load('services/iflytekService.ts', {
    'expo-file-system/legacy': { EncodingType: { Base64: 'base64' }, readAsStringAsync: async () => syntheticAudio.toString('base64') },
    './recordingService': { getCurrentAudioEncoding: () => ({ extension: '.3gp', encoding: 'amr', format: 'audio/AMR;rate=8000', sampleRate: 8000 }) },
    './textCleaner': { cleanTextForSpeech: text => text },
    '../utils/xf_speech/businessParams': { getBusinessParams },
    '../utils/xf_speech/index': { generateXFUrl: () => 'wss://synthetic' },
    '../utils/xf_speech/xfiseClient': { XFiseClient: class { async evaluate() { androidIseCalls++; return providerResult; } } },
  }, { WebSocket: FakeIatSocket, process: { env: { EXPO_PUBLIC_XF_APP_ID: 'synthetic', EXPO_PUBLIC_XF_API_KEY: 'synthetic', EXPO_PUBLIC_XF_API_SECRET: 'synthetic' } } });
  syntheticAudio = synthetic3gp;
  const androidContent = await androidIflytek.evaluateWithISE('synthetic.3gp', 'hello', 'word');
  assert.equal(androidContent.source, 'iat');
  assert.equal(androidContent.errorReason, 'ISE_UNSUPPORTED_AUDIO_FORMAT');
  assert.equal(androidIseCalls, 0);
  syntheticAudio = box('ftyp', Buffer.alloc(128, 1));
  await assert.rejects(androidIflytek.evaluateWithISE('synthetic.3gp', 'hello', 'word'), /AUDIO_DATA_INVALID/);
  let pcmPayload;
  const pcmIflytek = load('services/iflytekService.ts', {
    'expo-file-system/legacy': { EncodingType: { Base64: 'base64' }, readAsStringAsync: async () => syntheticAudio.toString('base64') },
    './recordingService': { getCurrentAudioEncoding: uri => uri.endsWith('.pcm')
      ? { extension: '.pcm', encoding: 'raw', format: 'audio/L16;rate=16000', sampleRate: 16000 }
      : { extension: '.3gp', encoding: 'amr', format: 'audio/AMR;rate=8000', sampleRate: 8000 } },
    './textCleaner': { cleanTextForSpeech: text => text },
    '../utils/xf_speech/businessParams': { getBusinessParams },
    '../utils/xf_speech/index': { generateXFUrl: () => 'wss://synthetic' },
    '../utils/xf_speech/xfiseClient': { XFiseClient: class { async evaluate(params, chunks, audio) { pcmPayload = { params, chunks, audio }; return { totalScore: 82, validScore: true, words: [] }; } } },
  }, { process: { env: { EXPO_PUBLIC_XF_APP_ID: 'synthetic', EXPO_PUBLIC_XF_API_KEY: 'synthetic', EXPO_PUBLIC_XF_API_SECRET: 'synthetic' } } });
  syntheticAudio = Buffer.alloc(32000);
  syntheticAudio.writeInt16LE(1000, 0);
  const pcmScore = await pcmIflytek.evaluateWithISE('file:///cache/lensgo-practice-test.pcm', 'hello', 'word');
  assert.equal(pcmScore.source, 'ise');
  assert.equal(pcmScore.score, 82);
  assert.equal(pcmPayload.params.aue, 'raw');
  assert.equal(pcmPayload.audio.sampleRate, 16000);
  assert.equal(pcmPayload.audio.format, 'audio/L16;rate=16000');
  syntheticAudio = Buffer.alloc(32000);
  await assert.rejects(pcmIflytek.evaluateWithISE('synthetic.pcm', 'hello', 'word'), /EMPTY_AUDIO/);
  syntheticAudio = wav(Buffer.alloc(32000, 1));
  await assert.rejects(pcmIflytek.evaluateWithISE('synthetic.pcm', 'hello', 'word'), /AUDIO_DATA_INVALID/);
  syntheticAudio = Buffer.alloc(321, 1);
  await assert.rejects(pcmIflytek.evaluateWithISE('synthetic.pcm', 'hello', 'word'), /AUDIO_DATA_INVALID/);
  syntheticAudio = wav(Buffer.alloc(2048, 1));
  providerResult = { totalScore: 0, validScore: false, error: 'ISE XML 缺少合法总分', words: [], dimensions: { total_score: 0 } };
  await assert.rejects(iflytek.evaluateWithISE('synthetic.wav', 'hello', 'word'), /ISE_PARSE_ERROR/);
  syntheticAudio = wav(Buffer.alloc(2048));
  await assert.rejects(iflytek.evaluateWithISE('synthetic.wav', 'hello', 'word'), /EMPTY_AUDIO/);
  syntheticAudio = Buffer.alloc(2048, 1);
  await assert.rejects(iflytek.evaluateWithISE('synthetic.wav', 'hello', 'word'), /AUDIO_DATA_INVALID/);
  syntheticAudio = wav(Buffer.alloc(2048, 1)); // nonzero bytes are still not proof of human speech
  iatText = '';
  providerResult = { totalScore: 0, validScore: false, isRejected: true, words: [], dimensions: { total_score: 0 } };
  const unrecognized = await iflytek.evaluateWithISE('synthetic.wav', 'hello', 'word');
  assert.equal(unrecognized.valid, false);
  assert.equal(unrecognized.isSilent, true);
  syntheticAudio = synthetic3gp;
  const androidUnrecognized = await androidIflytek.evaluateWithISE('synthetic.3gp', 'hello', 'word');
  assert.equal(androidUnrecognized.valid, false);
  syntheticAudio = wav(Buffer.alloc(2048, 1));
  iatText = 'hello';

  const { alignSpeechContent, describeSpeechContent } = load('services/speechContentAlignment.ts');
  assert.equal(alignSpeechContent('I drink tea', 'I drink tea').exact, true);
  assert.equal(alignSpeechContent('I drink tea', 'tea tea tea').exact, false);
  assert.equal(alignSpeechContent('I drink tea', 'tea drink I').exact, false);
  assert.equal(alignSpeechContent('I drink tea', 'I drink').edits.some(e => e.kind === 'missing'), true);
  assert.equal(alignSpeechContent('I drink tea', 'I like tea').edits.some(e => e.kind === 'replace'), true);
  assert.equal(alignSpeechContent('I drink tea', 'I really drink tea').edits.some(e => e.kind === 'extra'), true);
  assert.equal(alignSpeechContent("I'm ready!", 'I am ready').exact, true);
  assert.match(describeSpeechContent('I drink tea', 'tea tea tea'), /完整度/);
  assert.match(describeSpeechContent('I drink tea', 'I drink'), /缺少“tea”/);
  assert.match(describeSpeechContent('I drink tea', 'I like tea'), /被识别为“like”/);
  assert.match(describeSpeechContent('I drink tea', 'I really drink tea'), /多出“really”/);
  assert.doesNotMatch(describeSpeechContent('I drink tea', 'I drink tea'), /发音成绩。.*分/);
  const recording = load('services/recordingService.ts', {
    'expo-av': { Audio: { AndroidOutputFormat: { THREE_GPP: 1 }, AndroidAudioEncoder: { AMR_NB: 1 },
      IOSOutputFormat: { LINEARPCM: 1 }, IOSAudioQuality: { MAX: 1 } }, InterruptionModeAndroid: {}, InterruptionModeIOS: {} },
    'expo-file-system/legacy': { getInfoAsync: async () => ({ exists: true, size: 2048 }) },
    'react-native': { NativeModules: {}, Platform: { OS: 'android' } },
    './androidPcmRecorder': { getAndroidPcmRecorder: () => null },
  });
  assert.equal(recording.minRecordingDurationMs('word'), 250);
  assert.equal(recording.minRecordingDurationMs('sentence'), 500);
  assert.equal(recording.getCurrentAudioEncoding('file:///cache/old.3gp').encoding, 'amr');

  const pcmMock = {
    startCount: 0, stopCalls: [], active: false,
    async start() { this.startCount++; this.active = true; return 'file:///cache/lensgo-practice-test.pcm'; },
    async stop(discard) {
      this.stopCalls.push(discard); this.active = false;
      return { uri: discard ? null : 'file:///cache/lensgo-practice-test.pcm', bytesWritten: 32000, sampleRate: 16000, channels: 1, bitsPerSample: 16 };
    },
    getStatus() { return { isRecording: this.active, meteringAvailable: true, meteringDbfs: -25, bytesWritten: 32000, error: null }; },
  };
  const pcmRecording = load('services/recordingService.ts', {
    'expo-av': { Audio: { requestPermissionsAsync: async () => ({ status: 'granted' }), setAudioModeAsync: async () => {},
      AndroidOutputFormat: { THREE_GPP: 1 }, AndroidAudioEncoder: { AMR_NB: 1 }, IOSOutputFormat: { LINEARPCM: 1 }, IOSAudioQuality: { MAX: 1 } },
      InterruptionModeAndroid: {}, InterruptionModeIOS: {} },
    'expo-file-system/legacy': { getInfoAsync: async () => ({ exists: true, size: 32000 }) },
    'react-native': { NativeModules: {}, Platform: { OS: 'android' } },
    './androidPcmRecorder': { getAndroidPcmRecorder: () => pcmMock },
    './soundManager': { stopAll() {} },
  }, { setInterval, clearInterval });
  assert.equal(pcmRecording.getCurrentAudioEncoding('file:///cache/lensgo-practice-test.pcm').encoding, 'raw');
  assert.equal(pcmRecording.getCurrentAudioEncoding('file:///cache/old.3gp').encoding, 'amr');
  await pcmRecording.startRecording();
  assert.equal(pcmMock.startCount, 1);
  assert.equal((await pcmRecording.stopRecording()).endsWith('.pcm'), true);
  assert.equal(pcmMock.stopCalls.at(-1), false);
  await pcmRecording.startRecording();
  await pcmRecording.forceStopRecording();
  assert.equal(pcmMock.stopCalls.at(-1), true);
  let releaseStart;
  const originalPcmStart = pcmMock.start;
  pcmMock.start = async function () {
    await new Promise(resolve => { releaseStart = resolve; });
    return originalPcmStart.call(this);
  };
  const pendingStart = pcmRecording.startRecording();
  for (let i = 0; i < 50 && !releaseStart; i++) await new Promise(resolve => setTimeout(resolve, 1));
  assert.equal(typeof releaseStart, 'function');
  await pcmRecording.forceStopRecording();
  releaseStart();
  await assert.rejects(pendingStart, /RECORDER_CANCELLED/);
  assert.equal(pcmMock.stopCalls.at(-1), true);

  let sequence = [], calls = 0, masteryWrites = 0;
  const service = load('services/practiceService.ts', {
    './iflytekService': { async evaluateWithISE() { const item = sequence[calls++]; if (item instanceof Error) throw item; return item; } },
    './speechContentAlignment': { describeSpeechContent },
    './textCleaner': { sanitizeSentence: text => text },
    './vocabularyService': { getVocabulary: async () => [], updateMastery: async () => { masteryWrites++; }, updateSentenceMastery: async () => {} },
  });
  const ise = (score, detail) => ({ score, source: 'ise', valid: true, target: '', recognized: '', isSilent: false, detail });
  const iat = text => ({ score: 100, source: 'iat', valid: true, target: '', recognized: text, isSilent: false, errorReason: 'ISE_REJECTED' });
  sequence = [ise(20)]; calls = 0;
  const low = await service.evaluateSpeechWithRetry('synthetic', 'window', 'word');
  assert.equal(low.score, 20); // old flow returned 89 when transcript was absent
  assert.equal(low.detail.transcribedText, '');
  assert.equal(low.source, 'ise');
  assert.equal(calls, 1);
  sequence = [ise(0)]; calls = 0;
  assert.equal((await service.evaluateSpeechWithRetry('synthetic', 'window', 'word')).isEmpty, false);
  sequence = [ise(88)]; calls = 0;
  assert.equal((await service.evaluateSpeechWithRetry('synthetic', 'window', 'word')).score, 88);
  sequence = [iat('tea tea tea')]; calls = 0;
  const degraded = await service.evaluateSpeechWithRetry('synthetic', 'I drink tea', 'sentence');
  assert.equal(degraded.valid, false);
  assert.equal(degraded.score, 0);
  assert.match(degraded.contentFeedback, /完整度/);
  sequence = [iat('unrelated noise')]; calls = 0;
  const mismatch = await service.evaluateSpeechWithRetry('synthetic', 'I drink tea', 'sentence');
  assert.equal(mismatch.valid, false);
  assert.doesNotMatch(mismatch.contentFeedback, /识别内容完整；/);
  sequence = [{ ...iat(''), isSilent: true }]; calls = 0;
  await assert.rejects(service.evaluateSpeechWithRetry('synthetic', 'I drink tea', 'sentence'), /NO_RECOGNIZED_CONTENT/);
  sequence = [new Error('WebSocket 连接失败'), ise(77)]; calls = 0;
  assert.equal((await service.evaluateSpeechWithRetry('synthetic', 'window', 'word')).retried, true);
  assert.equal(calls, 2);
  for (const message of ['ISE_PARSE_ERROR', 'ISE_REJECTED', 'EMPTY_AUDIO']) {
    sequence = [new Error(message), ise(99)]; calls = 0;
    await assert.rejects(service.evaluateSpeechWithRetry('synthetic', 'window', 'word'));
    assert.equal(calls, 1);
  }
  const session = { words: [{ id: 'w', word: 'window', phrases: [{ e: 'A window.' }] }], currentIndex: 0, scores: [], completed: false };
  const first = await service.recordStageScore(session, 'word', 0);
  assert.equal(first.updatedSession.scores[0].wordStatus, 'ise');
  assert.equal(first.updatedSession.scores[0].sentenceStatus, 'unattempted');
  await service.recordStageScore(first.updatedSession, 'word', 0);
  assert.equal(masteryWrites, 1);
  const filled = service.fillSkippedScores(session);
  assert.equal(service.getScoredStageCount(filled), 0);
  assert.equal(service.getAverageScore(filled), 0);
  assert.equal(service.getPracticeRewardScore(filled), null);
  assert.equal(service.getAverageScore([{ wordScore: 100, sentenceScore: 0, scoreVersion: 2, wordStatus: 'ise', sentenceStatus: 'unattempted' }]), 100);
  assert.equal(service.getPracticeRewardScore([{ wordScore: 100, sentenceScore: 0, scoreVersion: 2, wordStatus: 'ise', sentenceStatus: 'unattempted' }]), null);
  assert.equal(service.getPracticeRewardScore([{ wordScore: 100, sentenceScore: 0, scoreVersion: 2, wordStatus: 'ise', sentenceStatus: 'ise' }]), 50);
  const contentOnly = service.recordContentOnlyStage(session, 'word');
  assert.equal(contentOnly.updatedSession.scores[0].wordStatus, 'iat');
  assert.equal(service.getScoredStageCount(contentOnly.updatedSession.scores), 0);
  assert.equal(service.getPracticeRewardScore(contentOnly.updatedSession.scores), null);
  const contentSentence = service.recordContentOnlyStage({ ...contentOnly.updatedSession, currentIndex: 0 }, 'sentence');
  assert.equal(contentSentence.updatedSession.scores[0].sentenceStatus, 'iat');
  assert.equal(contentSentence.updatedSession.completed, true);
  assert.equal(service.getAverageScore([{ wordScore: 100, sentenceScore: 0 }]), 50); // legacy summary compatibility
  assert.equal(service.isAllPerfect([{ wordScore: 95, sentenceScore: 95, scoreVersion: 2, wordStatus: 'ise', sentenceStatus: 'ise' }], 2), false);
  assert.equal(service.isAllPerfect([{ wordScore: 95, sentenceScore: 95, scoreVersion: 2, wordStatus: 'ise', sentenceStatus: 'ise' }]), true);
  assert.match(service.getIseEvidenceFeedback([{ text: 'tea', errorType: 'miss' }]), /漏读/);
  assert.doesNotMatch(service.getScoreFeedback(95).feedback, /重音|语调/);
  let existingScore = { score: 0, source: 'camera' };
  let savedScore = null;
  const scoreQuery = {
    select() { return this; }, eq() { return this; },
    async maybeSingle() { return { data: existingScore, error: null }; },
    async upsert(row) { savedScore = row; return { error: null }; },
  };
  const stats = load('services/studyStatsService.ts', { './supabaseClient': { supabase: {
    auth: { getSession: async () => ({ data: { session: { user: { id: 'synthetic-user' } } } }) },
    from: () => scoreQuery,
  } } });
  await stats.saveWordScore('window', 0, 'practice');
  assert.equal(savedScore.source, 'practice');
  savedScore = null;
  existingScore = { score: 90, source: 'practice' };
  await stats.saveWordScore('window', 20, 'practice');
  assert.equal(savedScore, null); // historical high score remains available
  console.log('scoring regression: passed (synthetic, no live API/device)');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
