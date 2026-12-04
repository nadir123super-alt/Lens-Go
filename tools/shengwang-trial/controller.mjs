/** UI-independent call lifecycle. RTC publishes the microphone throughout AI playback. */
export class VoiceCall {
  constructor({ api, AgoraRTC, AgoraVoiceAI, events, ui, now = Date.now, every = (callback, ms) => setInterval(callback, ms), cancel = id => clearInterval(id) }) {
    Object.assign(this, { api, AgoraRTC, AgoraVoiceAI, events, ui, now, every, cancel });
    this.current = null;
    this.generation = 0;
  }
  async start() {
    if (this.current || this.starting) return;
    const task = this.startInternal();
    this.starting = task;
    try { await task; }
    finally { if (this.starting === task) this.starting = null; this.ui.refresh(); }
  }
  async startInternal() {
    const s = { generation: ++this.generation, rtc: null, mic: null, ai: null, id: null, ended: false, remote: null, timer: null, heartbeat: null, muted: false };
    this.current = s;
    const active = () => this.current === s && !s.ended;
    const fail = message => { if (active()) { this.ui.error(message); void this.end(); } };
    this.ui.active(true); this.ui.status('正在准备麦克风…');
    try {
      // Get permission before requesting tokens or creating any metered service.
      const mic = await this.AgoraRTC.createMicrophoneAudioTrack({ AEC: true, AGC: true, ANS: true, encoderConfig: 'speech_standard' });
      if (!active()) { mic.stop(); mic.close(); return; }
      s.mic = mic;
      const prepared = await this.api('/api/prepare', {});
      s.id = prepared.sessionId;
      if (!active()) { await this.api('/api/end', { sessionId: s.id }).catch(() => {}); return; }
      s.heartbeat = this.every(() => {
        if (active()) void this.api('/api/heartbeat', { sessionId: s.id }).catch(() => fail('本机服务连接中断，通话已结束。'));
      }, 4000);
      this.ui.status('正在连接声网…');
      s.rtc = this.AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
      s.rtc.on('user-published', async (user, mediaType) => {
        if (!active() || mediaType !== 'audio' || String(user.uid) !== String(prepared.agentUid)) return;
        try {
          await s.rtc.subscribe(user, 'audio');
          if (!active()) return;
          s.remote = user.audioTrack; s.remote?.play();
          // Do not stop, mute, or unpublish the microphone when remote audio plays.
        } catch { fail('智能体音频订阅失败，请重新开始。'); }
      });
      s.rtc.on('user-left', user => { if (active() && String(user.uid) === String(prepared.agentUid)) fail('智能体已离开，本次通话结束。'); });
      s.rtc.on('connection-state-change', (state, _old, reason) => { if (active() && state === 'DISCONNECTED' && reason !== 'LEAVE') fail('语音连接已断开，请重新开始。'); });
      s.rtc.on('token-privilege-will-expire', () => fail('本次试聊凭证即将到期，请重新开始。'));
      await s.rtc.join(prepared.appId, prepared.channel, prepared.token, prepared.uid);
      if (!active()) { await s.rtc.leave().catch(() => {}); return; }
      await s.rtc.publish([s.mic]);
      if (!active()) return;
      const ai = await this.AgoraVoiceAI.init({ rtcEngine: s.rtc, renderMode: 'text', enableLog: false, enableAgoraMetrics: false });
      if (!active()) { ai.destroy(); return; }
      s.ai = ai;
      ai.on(this.events.TRANSCRIPT_UPDATED, items => { if (active()) this.ui.transcripts(items, prepared.agentUid); });
      ai.on(this.events.AGENT_STATE_CHANGED, (_uid, event) => { if (active()) this.ui.state(event.state); });
      ai.on(this.events.AGENT_SPEAKING_CHANGED, (_uid, speaking) => { if (active()) this.ui.speaking(speaking); });
      ai.on(this.events.AGENT_INTERRUPTED, () => {
        if (!active()) return;
        this.ui.speaking(false); this.ui.status('正在听你说');
        // Automatic interruption cancels the agent's output on the server/RTC path.
      });
      ai.on(this.events.AGENT_ERROR, () => fail('语音服务返回错误，请检查模型、音色或额度。'));
      ai.subscribeMessage(prepared.channel);
      const result = await this.api('/api/start', { sessionId: s.id });
      if (!active()) { await this.api('/api/end', { sessionId: s.id }).catch(() => {}); return; }
      if (!result.running) throw new Error('通话已取消');
      s.ready = true;
      this.ui.status('正在听你说');
      this.ui.hint('直接开口就能插话，不必等它说完');
      const startedAt = this.now();
      s.timer = this.every(() => {
        if (!active()) return;
        const elapsed = Math.floor((this.now() - startedAt) / 1000);
        this.ui.clock(elapsed);
        if (elapsed >= prepared.maxCallSeconds) void this.end();
        this.ui.level(s.mic.getVolumeLevel());
        // RTC-only mode has no RTM presence events. Reflect actual received audio.
        const speaking = !!s.remote && s.remote.getVolumeLevel?.() > 0.01;
        if (speaking !== s.wasAudible) {
          s.wasAudible = speaking; this.ui.speaking(speaking);
          this.ui.status(speaking ? '小咪在说话' : '正在听你说');
        }
      }, 100);
    } catch (error) {
      if (!active()) return;
      this.ui.error(error.message?.includes('PERMISSION') || error.name === 'NotAllowedError' ? '请在浏览器允许麦克风权限后重试。' : error.message || '暂时无法开始语音通话');
      await this.end();
    }
  }
  async end() {
    const s = this.current;
    if (!s) return;
    this.current = null; s.ended = true; this.generation++;
    if (s.timer) this.cancel(s.timer);
    if (s.heartbeat) this.cancel(s.heartbeat);
    s.mic?.stop(); s.mic?.close(); s.remote?.stop();
    try { s.ai?.destroy(); } catch { /* cleanup below still must run */ }
    this.ui.active(false); this.ui.speaking(false); this.ui.status('通话已结束');
    this.ui.hint('可以再聊一会儿'); this.ui.level(0);
    const stops = [s.id ? this.api('/api/end', { sessionId: s.id }) : Promise.resolve(), s.rtc?.leave() || Promise.resolve()];
    const results = await Promise.allSettled(stops);
    if (results[0].status === 'rejected') this.ui.error('正在确认智能体已停止，暂时不能开始下一次通话。');
    this.ui.refresh();
  }
  async mute() {
    const s = this.current;
    if (!s?.ready) return;
    const next = !s.muted;
    await s.mic.setMuted(next);
    if (this.current !== s) return;
    s.muted = next; this.ui.muted(next);
  }
  async interrupt() {
    const s = this.current;
    if (!s?.ready) return;
    // RTC carries cancellation from the agent; preserve the remote track for its next reply.
    try {
      await this.api('/api/interrupt', { sessionId: s.id });
      if (this.current !== s) return;
      this.ui.status('正在听你说');
    } catch { if (this.current === s) this.ui.error('打断指令未送达，请结束后重试。'); }
  }
}
