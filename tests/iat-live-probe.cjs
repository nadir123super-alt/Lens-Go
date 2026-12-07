// Manual supplier probe with synthetic audio only. Never prints keys, audio, or transcript.
const fs = require('node:fs');
const crypto = require('node:crypto');
const WebSocket = require('ws');
require('dotenv').config();

const file = process.argv[2];
if (!file || !fs.existsSync(file)) throw new Error('Provide a synthetic AMR-NB file');
let audio = fs.readFileSync(file);
if (audio.subarray(0, 6).toString() === '#!AMR\n') audio = audio.subarray(6);
const appId = process.env.EXPO_PUBLIC_XF_APP_ID;
const key = process.env.EXPO_PUBLIC_XF_API_KEY;
const secret = process.env.EXPO_PUBLIC_XF_API_SECRET;
if (!appId || !key || !secret) throw new Error('IAT credentials unavailable');

const host = 'iat-api.xfyun.cn';
const route = '/v2/iat';
const date = new Date().toUTCString();
const origin = `host: ${host}\ndate: ${date}\nGET ${route} HTTP/1.1`;
const signature = crypto.createHmac('sha256', secret).update(origin).digest('base64');
const auth = Buffer.from(`api_key="${key}", algorithm="hmac-sha256", headers="host date request-line", signature="${signature}"`).toString('base64');
const socket = new WebSocket(`wss://${host}${route}?host=${host}&date=${encodeURIComponent(date)}&authorization=${encodeURIComponent(auth)}`);
let done = false;
let textLength = 0;
let frames = 0;
const timeout = setTimeout(() => { if (!done) finish('timeout'); }, 20000);
function finish(status) {
  if (done) return;
  done = true;
  clearTimeout(timeout);
  console.log(JSON.stringify({ status, frames, textLength }));
  if (status !== 'ok') process.exitCode = 1;
  socket.close();
}
socket.on('open', () => {
  socket.send(JSON.stringify({ common: { app_id: appId }, business: {
    language: 'zh_cn', domain: 'iat', accent: 'mandarin', vad_eos: 3000,
    ptt: 1, aue: 'amr', sample_rate: '8000',
  }, data: { status: 0, format: 'audio/AMR;rate=8000', encoding: 'amr', audio: '' } }));
  let offset = 0;
  const send = () => {
    if (done || socket.readyState !== WebSocket.OPEN) return;
    if (offset >= audio.length) {
      socket.send(JSON.stringify({ data: { status: 2, format: 'audio/AMR;rate=8000', encoding: 'amr', audio: '' } }));
      return;
    }
    const chunk = audio.subarray(offset, offset + 640);
    socket.send(JSON.stringify({ data: { status: 1, format: 'audio/AMR;rate=8000', encoding: 'amr', audio: chunk.toString('base64') } }));
    offset += chunk.length;
    frames++;
    setTimeout(send, 40);
  };
  setTimeout(send, 100);
});
socket.on('message', message => {
  let frame;
  try { frame = JSON.parse(String(message)); } catch { return; }
  if (frame.code !== 0) return finish(`error_${frame.code}`);
  for (const segment of frame.data?.result?.ws || []) for (const candidate of segment.cw || []) {
    textLength += (candidate.w || '').length;
  }
  if (frame.data?.status === 2) finish('ok');
});
socket.on('error', () => finish('socket_error'));
socket.on('close', () => { if (!done) finish('closed_early'); });
