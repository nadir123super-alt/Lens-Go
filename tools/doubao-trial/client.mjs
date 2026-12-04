import { RealtimeConversation } from './protocol.mjs';

const $ = id => document.getElementById(id);
const token = location.hash.slice(1) || sessionStorage.getItem('lensgo-local-trial') || '';
// This is only an ephemeral local session identifier, never the cloud API key.
if (token) sessionStorage.setItem('lensgo-local-trial', token);
history.replaceState(null, '', location.pathname);
let generation = 0, active = null, ready = false, keyReady = false, remaining = 0;
const bars = Array.from({ length: 25 }, () => $('meter').appendChild(document.createElement('i')));
const fmt = n => `${Math.floor(n / 60).toString().padStart(2, '0')}:${Math.floor(n % 60).toString().padStart(2, '0')}`;
async function api(route, method = 'GET', body) {
  const response = await fetch(route, { method, headers: { 'X-Trial-Session': token, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const value = await response.json();
  if (!response.ok) throw new Error(value.error || '服务暂时不可用');
  return value;
}
function enableStart() { $('start').disabled = !!active || !ready || !keyReady || !$('confirm').checked || remaining < 120; }
async function refresh() {
  try {
    const s = await api('/api/status');
    keyReady = s.keySaved; remaining = s.remainingSeconds; ready = !s.busy || !!active;
    $('setup-status').textContent = s.keySaved ? '密钥已就绪。开始前，请确认已领取免费额度。' : '尚未读取到密钥，请保存本地配置文件。';
    if (s.trialConfirmed) $('confirm').checked = true;
    $('budget').textContent = `每次最多 2 分钟；本机剩余预留 ${Math.floor(remaining / 60)} 分钟。短通话也按 2 分钟预留。`;
  } catch (e) { ready = false; $('setup-status').textContent = '本地试用连接已失效，请从启动链接重新打开。'; }
  enableStart();
}
$('confirm').addEventListener('change', enableStart);

function row(role, text) {
  if (!text) return null;
  $('messages').querySelector('.empty')?.remove();
  const div = document.createElement('div'); div.className = 'message ' + role;
  const who = document.createElement('b'); who.textContent = role === 'ai' ? '小咪' : '你';
  const p = document.createElement('p'); p.textContent = text;
  div.append(who, p); $('messages').append(div);
  // Bound a long transcript while preserving recent exchanges.
  while ($('messages').children.length > 120) $('messages').firstElementChild.remove();
  return p;
}
function showError(message) { $('error').textContent = message; }
function paintActive(value) {
  $('start').hidden = value; $('end').hidden = !value; $('mute').hidden = !value;
  $('voice').disabled = value; $('confirm').disabled = value;
  $('call').dataset.active = String(value);
}
async function end(message = '通话已结束') {
  const c = active; generation++; active = null;
  if (c) {
    clearInterval(c.timer); clearTimeout(c.connectTimer);
    c.stream?.getTracks().forEach(track => track.stop());
    c.node?.port.postMessage({ type: 'clear' }); c.node?.disconnect(); c.source?.disconnect();
    void c.context?.close().catch(() => {});
    if (c.socket?.readyState === WebSocket.OPEN) {
      c.socket.send(JSON.stringify({ type: 'session.close' }));
      const socket = c.socket;
      setTimeout(() => { if (socket.readyState < WebSocket.CLOSING) socket.close(); }, 1700);
    } else c.socket?.close();
  }
  paintActive(false); $('call').dataset.speaking = 'false';
  $('state').textContent = message; $('hint').textContent = '可以再次开始，一次聊一小会儿';
  bars.forEach(bar => bar.style.setProperty('--h', '5px'));
  await refresh();
}

async function start() {
  if (active || $('start').disabled) return;
  showError('');
  const id = ++generation;
  const c = { id, muted: false, socket: null, context: null, node: null, source: null, stream: null, timer: null, connectTimer: null };
  active = c; paintActive(true); enableStart();
  $('clock').textContent = '00:00 / 02:00'; $('mute').textContent = '关闭麦克风';
  $('state').textContent = '正在连接…'; $('hint').textContent = '请允许使用麦克风';
  const current = () => active === c && generation === id;
  let userLine = null, assistantLine = null;
  try {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia || !window.AudioWorkletNode) throw new Error('请用电脑的新版 Chrome 或 Edge 打开本机试用页。');
    if ($('confirm').checked) await api('/api/confirm-trial', 'POST');
    if (!current()) return;
    // Create/resume from the click event, before the WebSocket can emit audio.
    c.context = new AudioContext({ latencyHint: 'interactive' });
    await c.context.resume();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
    if (!current()) { stream.getTracks().forEach(t => t.stop()); return; }
    c.stream = stream;
    await c.context.audioWorklet.addModule('/audio-worklet.js');
    if (!current()) return;
    c.node = new AudioWorkletNode(c.context, 'lensgo-audio', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1] });
    c.source = c.context.createMediaStreamSource(stream); c.source.connect(c.node); c.node.connect(c.context.destination);
    const state = new RealtimeConversation({
      clearAudio: () => c.node?.port.postMessage({ type: 'clear' }),
      state: value => {
        if (!current()) return;
        $('state').textContent = value === 'speaking' ? '小咪在说话' : '正在听你说';
        $('hint').textContent = c.muted ? '麦克风已关闭' : '随时可以开口，直接打断也没关系';
      },
      audio: encoded => {
        const raw = atob(encoded);
        if (raw.length % 2) throw new Error('音频格式不正确');
        const bytes = Uint8Array.from(raw, char => char.charCodeAt(0));
        c.node.port.postMessage({ type: 'audio', buffer: bytes.buffer }, [bytes.buffer]);
      },
      user: (text, done) => {
        if (!userLine) userLine = row('user', text); else userLine.textContent = text;
        if (done) userLine = null;
      },
      assistant: text => {
        if (!assistantLine) assistantLine = row('ai', text); else assistantLine.textContent = text;
      },
    });
    const socket = new WebSocket(`ws://${location.host}/voice?voice=${encodeURIComponent($('voice').value)}`, 'lensgo-' + token);
    c.socket = socket; c.ready = false;
    c.lastFrameAt = 0;
    c.node.port.onmessage = ({ data }) => {
      if (!current()) return;
      if (data.type === 'playing') $('call').dataset.speaking = String(data.value);
      if (data.type === 'overflow') { showError('播音积压，已结束本次通话，请检查网络后重试。'); void end(); }
      if (data.type !== 'microphone') return;
      const level = Math.min(1, data.rms * 14);
      bars.forEach((bar, i) => bar.style.setProperty('--h', `${5 + level * (10 + 12 * Math.sin(i * .8) ** 2)}px`));
      if (!c.ready || c.muted || socket.readyState !== WebSocket.OPEN) return;
      const now = performance.now();
      // Do not burst old frames after a suspended tab or a busy main thread.
      if (c.lastFrameAt && now - c.lastFrameAt < 12) return;
      if (c.lastFrameAt && now - c.lastFrameAt > 500) { showError('收音发生中断，请重新开始通话。'); void end(); return; }
      c.lastFrameAt = now;
      if (socket.bufferedAmount > 32000) { showError('上传连接过慢，已结束通话。'); void end(); return; }
      const bytes = new Uint8Array(data.buffer);
      let binary = ''; for (const byte of bytes) binary += String.fromCharCode(byte);
      socket.send(JSON.stringify({ type: 'input_audio_buffer.append', audio: btoa(binary) }));
    };
    c.connectTimer = setTimeout(() => { if (current() && !c.ready) { showError('语音连接超时，请检查服务权限和网络。'); void end(); } }, 18000);
    socket.onmessage = ({ data }) => {
      if (!current()) return;
      try {
        const event = JSON.parse(data);
        if (event.type === 'session.created') {
          clearTimeout(c.connectTimer); c.ready = true;
          $('state').textContent = '正在听你说'; $('hint').textContent = '用英语或中文打个招呼，随时都能插话';
          const since = performance.now();
          c.timer = setInterval(() => {
            if (!current()) return;
            const elapsed = Math.floor((performance.now() - since) / 1000);
            $('clock').textContent = `${fmt(elapsed)} / 02:00`;
            if (elapsed >= 120) void end('本次试聊已结束');
          }, 250);
        } else if (event.type === 'trial.error') { showError(event.message); void end('暂时未能接通'); return; }
        else if (event.type === 'trial.limit') { void end('本次试聊已结束'); return; }
        else if (event.type === 'session.closed') { void end(); return; }
        if (event.type === 'response.created') assistantLine = null;
        state.handle(event);
        $('messages').scrollTop = $('messages').scrollHeight;
      } catch { showError('语音数据处理失败，请重新开始。'); void end(); }
    };
    socket.onerror = () => { if (current()) { showError('无法建立语音连接，请检查免费额度、密钥和网络。'); void end('暂时未能接通'); } };
    socket.onclose = () => { if (current()) void end(); else if (!active) void refresh(); };
    c.context.onstatechange = () => { if (current() && c.ready && c.context.state === 'suspended') { showError('浏览器暂停了收音，请重新开始。'); void end(); } };
  } catch (e) {
    if (!current()) return;
    showError(e.name === 'NotAllowedError' ? '麦克风未获授权，请在地址栏允许麦克风后重试。' : e.message || '无法开始通话');
    await end('暂时未能接通');
  }
}
$('start').addEventListener('click', start);
$('end').addEventListener('click', () => void end());
$('mute').addEventListener('click', () => {
  const c = active; if (!c?.ready || c.socket.readyState !== WebSocket.OPEN) return;
  c.muted = !c.muted;
  c.lastFrameAt = 0;
  c.socket.send(JSON.stringify({ type: c.muted ? 'input_audio_mute.commit' : 'input_audio_unmute.commit' }));
  $('mute').textContent = c.muted ? '打开麦克风' : '关闭麦克风';
  $('hint').textContent = c.muted ? '麦克风已关闭' : '随时可以开口，直接打断也没关系';
});
document.addEventListener('visibilitychange', () => { if (document.hidden && active) void end('已离开页面，通话结束'); });
window.addEventListener('pagehide', () => { if (active) void end(); });
void refresh();
