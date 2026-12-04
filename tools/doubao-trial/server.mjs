import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { createRequire } from 'node:module';
import { realtimeSession, normalizeVoiceText } from '../../shared/doubaoVoice.ts';
import { createDoubaoTts } from '../../supabase/functions/doubao-tts/provider.ts';

const require = createRequire(import.meta.url);
const { WebSocket, WebSocketServer } = require('ws');
const directory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(directory, '../..');
const configPath = path.join(root, 'supabase/.env.doubao.local');
const usagePath = path.join(root, 'supabase/.doubao-trial-usage.json');
const port = Number(process.env.DOUBAO_TRIAL_PORT || 8793);
const origin = `http://127.0.0.1:${port}`;
const token = randomBytes(24).toString('hex');
const allowedVoices = new Set(['en_female_dacey_uranus_bigtts', 'en_male_tim_uranus_bigtts', 'en_female_stokie_uranus_bigtts', 'zh_female_vv_uranus_bigtts']);
let busy = false;
const config = () => fs.existsSync(configPath) ? parseEnv(fs.readFileSync(configPath, 'utf8')) : {};
function usage() {
  if (!fs.existsSync(usagePath)) return { reservedSeconds: 0, ttsCharacters: 0, confirmedAt: 0 };
  const v = JSON.parse(fs.readFileSync(usagePath, 'utf8'));
  if (!Number.isFinite(v.reservedSeconds) || v.reservedSeconds < 0 || !Number.isFinite(v.ttsCharacters) || v.ttsCharacters < 0) throw new Error('trial_budget_invalid');
  return v;
}
function saveUsage(v) {
  fs.writeFileSync(usagePath + '.tmp', JSON.stringify(v));
  fs.renameSync(usagePath + '.tmp', usagePath);
}
function confirmed(c, u) {
  if (c.DOUBAO_TRIAL_PAUSED === 'true') return false;
  return c.DOUBAO_TRIAL_CONFIRMED === 'true' || Date.now() - (u.confirmedAt || 0) < 24 * 3600 * 1000;
}
function validToken(value) {
  return typeof value === 'string' && value.length === token.length && timingSafeEqual(Buffer.from(value), Buffer.from(token));
}
function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}
const staticFiles = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/client.mjs', ['client.mjs', 'text/javascript; charset=utf-8']],
  ['/protocol.mjs', ['protocol.mjs', 'text/javascript; charset=utf-8']],
  ['/audio-worklet.js', ['audio-worklet.js', 'text/javascript; charset=utf-8']],
]);
const server = http.createServer(async (req, res) => {
  if (req.headers.host !== `127.0.0.1:${port}`) return json(res, 403, { error: 'invalid_host' });
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; media-src 'self' blob:; img-src 'self' data:; frame-ancestors 'none'");
  res.setHeader('Referrer-Policy', 'no-referrer');
  const route = new URL(req.url, origin).pathname;
  if (staticFiles.has(route) && req.method === 'GET') {
    const [name, type] = staticFiles.get(route);
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    return res.end(fs.readFileSync(path.join(directory, name)));
  }
  if (!validToken(req.headers['x-trial-session']) || (req.headers.origin && req.headers.origin !== origin)) return json(res, 403, { error: 'invalid_session' });
  try {
    const c = config(), u = usage();
    if (route === '/api/status' && req.method === 'GET') return json(res, 200, {
      keySaved: !!c.DOUBAO_API_KEY?.trim(), trialConfirmed: confirmed(c, u),
      remainingSeconds: Math.max(0, 600 - u.reservedSeconds), maxCallSeconds: 120,
      ttsReady: c.DOUBAO_TTS_ENABLED === 'true' && !!c.DOUBAO_TTS_EN_VOICE && !!c.DOUBAO_TTS_ZH_VOICE,
      busy,
    });
    if (route === '/api/confirm-trial' && req.method === 'POST') {
      if (c.DOUBAO_TRIAL_PAUSED === 'true') return json(res, 403, { error: '已暂停：账号显示按量计费，不能作为免费试用调用。' });
      // Only a deliberate action on the local page confirms the user has claimed their trial.
      u.confirmedAt = Date.now(); saveUsage(u);
      return json(res, 200, { confirmed: true });
    }
    if (route === '/api/tts' && req.method === 'POST') {
      if (c.DOUBAO_TRIAL_PAUSED === 'true') return json(res, 403, { error: '语音调用已暂停。' });
      if (c.DOUBAO_TTS_ENABLED !== 'true') return json(res, 503, { error: '请先确认已开通语音合成的独立免费试用' });
      let body = '';
      for await (const chunk of req) { body += chunk; if (body.length > 6000) return json(res, 413, { error: '文本过长' }); }
      const input = normalizeVoiceText(JSON.parse(body));
      if (!input) return json(res, 400, { error: '文本格式有误' });
      const latest = usage();
      if (latest.ttsCharacters + input.text.length > 1000) return json(res, 429, { error: '本机朗读试用上限已用完' });
      latest.ttsCharacters += input.text.length; saveUsage(latest);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 18000);
      res.once('close', () => { if (!res.writableEnded) controller.abort(); });
      try {
        const audio = await createDoubaoTts({ key: c.DOUBAO_API_KEY, englishVoice: c.DOUBAO_TTS_EN_VOICE, chineseVoice: c.DOUBAO_TTS_ZH_VOICE })(input, controller.signal);
        res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' }); res.end(audio);
      } finally { clearTimeout(timer); }
      return;
    }
    return json(res, 404, { error: 'not_found' });
  } catch { return json(res, 503, { error: '服务未就绪，请检查试用配置' }); }
});

const wss = new WebSocketServer({ noServer: true, maxPayload: 8000, handleProtocols: () => 'lensgo-' + token });
server.on('upgrade', (req, socket, head) => {
  const protocol = req.headers['sec-websocket-protocol'];
  let c, u;
  try { c = config(); u = usage(); } catch { socket.end('HTTP/1.1 503 Service Unavailable\r\n\r\n'); return; }
  const route = new URL(req.url, origin);
  const voice = route.searchParams.get('voice') || c.DOUBAO_REALTIME_VOICE;
  if (req.headers.host !== `127.0.0.1:${port}` || req.headers.origin !== origin || route.pathname !== '/voice' || !validToken(protocol?.replace(/^lensgo-/, ''))) {
    socket.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return;
  }
  if (busy || !c.DOUBAO_API_KEY?.trim() || !confirmed(c, u) || !allowedVoices.has(voice) || u.reservedSeconds + 120 > 600) {
    socket.end('HTTP/1.1 409 Conflict\r\n\r\n'); return;
  }
  busy = true;
  try { u.reservedSeconds += 120; saveUsage(u); }
  catch { busy = false; socket.end('HTTP/1.1 503 Service Unavailable\r\n\r\n'); return; }
  wss.handleUpgrade(req, socket, head, client => {
    let upstream, sessionReady = false, closed = false, ending = false, finishTimer;
    const send = value => { if (client.readyState === WebSocket.OPEN) client.send(JSON.stringify(value)); };
    function dispose() {
      if (closed) return;
      closed = true; clearTimeout(limitTimer); clearTimeout(finishTimer); busy = false;
      if (upstream?.readyState === WebSocket.OPEN) upstream.close();
      else if (upstream?.readyState === WebSocket.CONNECTING) upstream.terminate();
      if (client.readyState === WebSocket.OPEN) client.close(1000);
    }
    function end() {
      if (closed || ending) return;
      ending = true;
      if (sessionReady && upstream.readyState === WebSocket.OPEN) {
        upstream.send(JSON.stringify({ type: 'session.close' }));
        finishTimer = setTimeout(dispose, 1500);
      } else dispose();
    }
    const limitTimer = setTimeout(() => { send({ type: 'trial.limit' }); end(); }, 120_000);
    try {
      upstream = new WebSocket('wss://openspeech.bytedance.com/api/v3/realtime', { headers: { 'X-Api-Key': c.DOUBAO_API_KEY.trim() }, handshakeTimeout: 12000, maxPayload: 2_000_000 });
      upstream.on('open', () => {
        if (closed || ending) return dispose();
        upstream.send(JSON.stringify(realtimeSession(voice)));
      });
      upstream.on('message', (data, binary) => {
        if (closed || binary || client.readyState !== WebSocket.OPEN) return;
        try {
          const event = JSON.parse(data.toString());
          if (event.type === 'error') {
            send({ type: 'trial.error', message: '豆包未接受请求，请检查免费试用、接口权限和音色配置。' }); end(); return;
          }
          if (event.type === 'session.created') sessionReady = true;
          if (client.bufferedAmount > 256_000) { send({ type: 'trial.error', message: '音频连接过慢，请重新开始。' }); end(); return; }
          client.send(JSON.stringify(event));
          if (event.type === 'session.closed') dispose();
        } catch { send({ type: 'trial.error', message: '语音协议返回异常，请重新开始。' }); end(); }
      });
      upstream.on('unexpected-response', (_req, response) => {
        response.resume();
        const status = response.statusCode;
        send({ type: 'trial.error', message: status === 401 || status === 403 ? '密钥或服务权限未通过，请检查是否已开通实时音视频通话试用。' : '豆包服务暂时不可用，请稍后再试。' });
        dispose();
      });
      upstream.on('error', () => { send({ type: 'trial.error', message: '连接豆包失败，请检查网络或接口权限。' }); dispose(); });
      upstream.on('close', () => { if (!ending && !closed) send({ type: 'trial.error', message: '语音连接已断开，请重新开始。' }); dispose(); });
      client.on('message', raw => {
        if (closed || ending) return;
        try {
          const e = JSON.parse(raw.toString());
          if (e.type === 'session.close') return end();
          if (!sessionReady || upstream.readyState !== WebSocket.OPEN) return;
          if (upstream.bufferedAmount > 64_000) { send({ type: 'trial.error', message: '上传音频积压，通话已停止，请检查网络。' }); return end(); }
          if (e.type === 'input_audio_buffer.append' && typeof e.audio === 'string' && /^[A-Za-z0-9+/]{854}==$/.test(e.audio)) {
            upstream.send(JSON.stringify({ type: e.type, audio: e.audio }));
          } else if (['response.cancel', 'input_audio_mute.commit', 'input_audio_unmute.commit'].includes(e.type)) upstream.send(JSON.stringify({ type: e.type }));
        } catch { end(); }
      });
      client.on('close', end);
      client.on('error', end);
    } catch { send({ type: 'trial.error', message: '实时服务启动失败。' }); dispose(); }
  });
});
server.listen(port, '127.0.0.1', () => console.log(`本机豆包试用：http://127.0.0.1:${port}/#${token}\n只监听本机；密钥不会发送给网页。`));
process.on('SIGINT', () => { for (const client of wss.clients) client.close(); server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 1800).unref(); });
