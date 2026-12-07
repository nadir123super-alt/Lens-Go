// Optional manual probe: use a synthetic PCM file, never a user recording.
// Prints only response status, XML node shape and score; no credentials, audio or XML text.
const fs = require('node:fs');
const crypto = require('node:crypto');
const WebSocket = require('ws');
const ts = require('typescript');
const vm = require('node:vm');
const path = require('node:path');
require('dotenv').config();

const pcmPath = process.argv[2];
const sentenceMode = process.argv.includes('--sentence');
const amrMode = process.argv.includes('--amr');
const amr8k = process.argv.includes('--amr8k');
if (!pcmPath || !fs.existsSync(pcmPath)) throw new Error('Provide a synthetic 16 kHz mono s16le PCM file');
let audio = fs.readFileSync(pcmPath);
if (amrMode && audio.subarray(0, 6).toString() === '#!AMR\n') audio = audio.subarray(6);
const appId = process.env.EXPO_PUBLIC_XF_APP_ID;
const key = process.env.EXPO_PUBLIC_XF_API_KEY;
const secret = process.env.EXPO_PUBLIC_XF_API_SECRET;
if (!appId || !key || !secret) throw new Error('ISE credentials unavailable');

const host = 'ise-api.xfyun.cn', route = '/v2/open-ise', date = new Date().toUTCString();
const signatureOrigin = `host: ${host}\ndate: ${date}\nGET ${route} HTTP/1.1`;
const signature = crypto.createHmac('sha256', secret).update(signatureOrigin).digest('base64');
const authorization = Buffer.from(`api_key="${key}", algorithm="hmac-sha256", headers="host date request-line", signature="${signature}"`).toString('base64');
const url = `wss://${host}${route}?host=${host}&date=${encodeURIComponent(date)}&authorization=${encodeURIComponent(authorization)}`;
const socket = new WebSocket(url);
let buffer = '', finished = false;
const timeout = setTimeout(() => { if (!finished) { finished = true; console.error('ISE_TIMEOUT'); socket.terminate(); process.exitCode = 1; } }, 20000);
socket.on('open', () => {
  socket.send(JSON.stringify({ common: { app_id: appId }, business: {
    cmd: 'ssb', sub: 'ise', ent: 'en_vip', category: sentenceMode ? 'read_sentence' : 'read_word', aue: amrMode ? 'amr' : 'raw',
    rst: 'entirety', ise_unite: '1', extra_ability: 'multi_dimension',
    text: sentenceMode ? '\uFEFF[content]\nI drink tea every morning.' : '\uFEFF[word]\nwindow', tte: 'utf-8', auf: amr8k ? 'audio/L16;rate=8000' : 'audio/L16;rate=16000', ttp_skip: true, rstcd: 'utf8',
  }, data: { status: 0, data: '' } }));
  let offset = 0;
  const sendAudio = () => {
    if (finished || socket.readyState !== WebSocket.OPEN) return;
    if (offset >= audio.length) {
      socket.send(JSON.stringify({ business: { cmd: 'auw', aus: 4, aue: amrMode ? 'amr' : 'raw' }, data: { status: 2, data_type: 1, data: '' } }));
      return;
    }
    const chunk = audio.subarray(offset, offset + 1280);
    socket.send(JSON.stringify({ business: { cmd: 'auw', aus: offset === 0 ? 1 : 2, aue: amrMode ? 'amr' : 'raw' },
      data: { status: 1, data_type: 1, encoding: amrMode ? 'amr' : 'raw', data: chunk.toString('base64') } }));
    offset += chunk.length;
    setTimeout(sendAudio, 40);
  };
  setTimeout(sendAudio, 100);
});
socket.on('message', raw => {
  let frame;
  try { frame = JSON.parse(String(raw)); } catch { return; }
  if (frame.code !== 0) {
    finished = true; clearTimeout(timeout);
    console.error('ISE_ERROR_CODE', frame.code);
    socket.close(); process.exitCode = 1; return;
  }
  if (frame.data?.data) buffer += frame.data.data;
  if (frame.data?.status === 2) {
    finished = true; clearTimeout(timeout);
    const xml = Buffer.from(buffer, 'base64').toString('utf8');
    const source = fs.readFileSync(path.join(__dirname, '../utils/xf_speech/xfXmlParser.ts'), 'utf8');
    const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const mod = { exports: {} };
    vm.runInNewContext(js, { exports: mod.exports, module: mod, require, process,
      console: { log() {}, warn() {}, error() {} } });
    const parsed = mod.exports.XFXmlParser.parseSync(xml);
    const tags = [...xml.matchAll(/<([a-z_]+)\b/g)].map(match => match[1]);
    const scored = [...xml.matchAll(/<(read_word|read_sentence|rec_paper|sentence|word)\b[^>]*\btotal_score="([^"]+)"/g)]
      .map(match => ({ node: match[1], score: match[2] }));
    const structure = [...xml.matchAll(/<(xml_result|read_word|read_sentence|rec_paper|sentence)\b([^>]*)>/g)]
      .map(match => ({ node: match[1], attrs: [...match[2].matchAll(/([a-z_]+)="[^"]*"/g)].map(attr => attr[1]).filter(key => key !== 'content') }));
    const parsedTree = new (require('fast-xml-parser').XMLParser)({ ignoreAttributes: false, attributeNamePrefix: '@_',
      isArray: name => ['read_word','read_sentence','sentence','word'].includes(name) }).parse(xml);
    const paths = [];
    const inspect = (node, trail = '') => {
      if (!node || typeof node !== 'object' || trail.split('/').length > 6) return;
      if (Array.isArray(node)) return node.slice(0, 1).forEach(item => inspect(item, trail));
      for (const [key, value] of Object.entries(node)) {
        if (!key.startsWith('@_') && key !== '#text' && key !== 'content' && key !== 'word' && key !== 'phone' && key !== 'syll') {
          paths.push(`${trail}/${key}`);
          inspect(value, `${trail}/${key}`);
        }
      }
    };
    inspect(parsedTree);
    console.log(JSON.stringify({ status: 'ok', root: tags[0] || null,
      nodes: [...new Set(tags)].filter(tag => ['xml_result','read_word','read_sentence','rec_paper','sentence','word'].includes(tag)),
      scored, structure, paths, rejected: /is_rejected="true"/.test(xml), parsedScore: parsed.totalScore,
      parsedValid: parsed.validScore, parsedWords: parsed.words.length, parseError: parsed.error || null }));
    socket.close();
  }
});
socket.on('error', error => { if (!finished) { finished = true; clearTimeout(timeout); console.error('ISE_SOCKET_ERROR', error.code || 'unknown'); process.exitCode = 1; } });
socket.on('close', () => { if (!finished) { finished = true; clearTimeout(timeout); console.error('ISE_CLOSED_BEFORE_RESULT'); process.exitCode = 1; } });
