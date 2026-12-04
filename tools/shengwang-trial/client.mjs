import AgoraRTC from 'agora-rtc-sdk-ng';
import { AgoraVoiceAI, AgoraVoiceAIEvents } from 'agora-agent-client-toolkit';
import { VoiceCall } from './controller.mjs';

AgoraRTC.setLogLevel(4);
AgoraRTC.disableLogUpload();
const $ = id => document.getElementById(id);
const token = location.hash.slice(1) || sessionStorage.getItem('lensgo-shengwang-trial') || '';
if (token) sessionStorage.setItem('lensgo-shengwang-trial', token);
history.replaceState(null, '', location.pathname);
const bars = Array.from({ length: 25 }, () => $('meter').appendChild(document.createElement('i')));
async function api(route, body) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), route === '/api/end' ? 55000 : 25000);
  try {
    const response = await fetch(route, { method: body ? 'POST' : 'GET', headers: { 'X-Trial-Session': token, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}), signal: controller.signal, keepalive: route === '/api/end' });
    const value = await response.json();
    if (!response.ok) throw new Error(value.error || '本地服务暂时不可用');
    return value;
  } finally { clearTimeout(timeout); }
}
let refreshing = false;
async function refresh() {
  if (refreshing) return;
  refreshing = true;
  try {
    const s = await api('/api/status');
    $('preview-box').hidden = !s.voicePreviewReady;
    $('setup-status').textContent = s.ready ? '声网、回复模型和音色已配置。' : '接入代码已准备，配置尚未齐全。';
    $('config-hint').textContent = s.missing.length ? '还需：' + s.missing.join('、') : s.needsCleanup ? '正在确认上次智能体已停止。' : 'RTC、AI 引擎、识别与合成分别计费，以各平台实际额度为准。';
    $('budget').textContent = `每次最多 2 分钟；本机剩余预留 ${Math.floor(s.remainingSeconds / 60)} 分钟。`;
    $('start').disabled = !s.ready || s.busy || s.remainingSeconds < 120 || !!call.current || !!call.starting;
  } catch { $('start').disabled = true; $('setup-status').textContent = '本机连接已失效，请重新打开服务启动链接。'; }
  finally { refreshing = false; }
}
function transcripts(items, agentUid) {
  const fragment = document.createDocumentFragment();
  for (const item of items.slice(-100)) {
    if (!item.text) continue;
    const div = document.createElement('div'); div.className = 'message' + (String(item.uid) === String(agentUid) ? ' ai' : '');
    const who = document.createElement('b'); who.textContent = String(item.uid) === String(agentUid) ? '小咪' : '你';
    const text = document.createElement('p'); text.textContent = item.text;
    div.append(who, text); fragment.append(div);
  }
  $('messages').replaceChildren(fragment); $('messages').scrollTop = $('messages').scrollHeight;
}
const call = new VoiceCall({ api, AgoraRTC, AgoraVoiceAI, events: AgoraVoiceAIEvents, ui: {
  active(value) {
    $('start').hidden = value; $('end').hidden = !value; $('mute').hidden = !value; $('interrupt').hidden = !value;
    $('call').dataset.active = String(value);
    if (value) { $('error').textContent = ''; $('clock').textContent = '00:00 / 02:00'; $('mute').textContent = '关闭麦克风'; }
    $('start').disabled = true;
  },
  error(message) { $('error').textContent = message; },
  status(message) { $('state').textContent = message; },
  hint(message) { $('hint').textContent = message; },
  state(state) { $('state').textContent = ({ idle: '正在听你说', silent: '正在听你说', listening: '正在听你说', thinking: '想一想怎么回应你…', speaking: '小咪在说话' })[state] || '正在交流'; },
  speaking(value) { $('call').dataset.speaking = String(value); },
  muted(value) { $('mute').textContent = value ? '打开麦克风' : '关闭麦克风'; $('hint').textContent = value ? '麦克风已关闭' : '直接开口就能插话'; },
  clock(seconds) { $('clock').textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')} / 02:00`; },
  level(value) { bars.forEach((bar, i) => bar.style.setProperty('--h', `${5 + Math.min(1, value * 3) * (10 + 12 * Math.sin(i * .8) ** 2)}px`)); },
  transcripts, refresh,
} });
$('start').addEventListener('click', () => void call.start());
$('end').addEventListener('click', () => void call.end());
$('mute').addEventListener('click', () => void call.mute().catch(() => $('error').textContent = '麦克风设置未成功，请重试。'));
$('interrupt').addEventListener('click', () => void call.interrupt());
document.addEventListener('visibilitychange', () => { if (document.hidden) void call.end(); });
window.addEventListener('pagehide', () => void call.end());
const poll = setInterval(() => { if (!call.current) void refresh(); }, 5000);
window.addEventListener('pagehide', () => clearInterval(poll));
void refresh();
export { call };
