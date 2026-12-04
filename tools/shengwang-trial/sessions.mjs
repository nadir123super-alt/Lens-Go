import { randomBytes } from 'node:crypto';

/** Only one local session; starting, canceling, and cleanup share the same lifecycle. */
export class Sessions {
  constructor({ loadConfig, loadLedger, saveLedger, provider, now = Date.now, maxSeconds = 120, budgetSeconds = 600 }) {
    Object.assign(this, { loadConfig, loadLedger, saveLedger, provider, now, maxSeconds, budgetSeconds });
    this.current = null;
  }
  status() {
    const config = this.loadConfig(), ledger = this.loadLedger();
    return { ready: config.ready && !ledger.active, missing: config.missing,
      busy: !!this.current, needsCleanup: !!ledger.active,
      remainingSeconds: Math.max(0, this.budgetSeconds - ledger.reservedSeconds), maxCallSeconds: this.maxSeconds };
  }
  prepare() {
    const config = this.loadConfig(), ledger = this.loadLedger();
    if (!config.ready) throw new Error('还需配置：' + config.missing.join('、'));
    if (this.current || ledger.active) throw new Error('上一次通话正在清理，请稍后再试');
    if (ledger.reservedSeconds + this.maxSeconds > this.budgetSeconds) throw new Error('本机试用上限已用完');
    const id = randomBytes(16).toString('hex');
    const s = { id, name: 'lensgo-' + id, channel: 'lensgo_' + id, uid: 1001, agentUid: 2001,
      config, api: this.provider(config), preparedAt: this.now(), lastHeartbeat: this.now(),
      agentId: null, startPromise: null, stopPromise: null, stopRequested: false, uncertain: false };
    this.current = s;
    ledger.reservedSeconds += this.maxSeconds;
    ledger.active = { id: s.id, name: s.name, channel: s.channel, uid: s.uid, agentUid: s.agentUid, appId: config.appId, agentId: null };
    try { this.saveLedger(ledger); } catch (error) { this.current = null; throw error; }
    return { sessionId: id, ...s.api.credentials(s), maxCallSeconds: this.maxSeconds };
  }
  get(id) {
    if (!this.current || this.current.id !== id) throw new Error('通话已结束或失效');
    return this.current;
  }
  heartbeat(id) { this.get(id).lastHeartbeat = this.now(); return { active: true }; }
  async start(id) {
    const s = this.get(id);
    if (s.stopRequested) throw new Error('通话已取消');
    if (!s.startPromise) {
      s.startedAt = this.now();
      s.startPromise = (async () => {
        try {
          s.agentId = await s.api.start(s);
          const saved = this.loadLedger(); saved.active.agentId = s.agentId; this.saveLedger(saved);
          return { running: !s.stopRequested };
        } catch (error) {
          // A timeout can occur after the provider creates the agent. Reconcile by name.
          try { s.agentId = await s.api.find(s); }
          catch { s.uncertain = true; }
          throw error;
        }
      })();
    }
    try { return await s.startPromise; }
    catch (error) { await this.end(id).catch(() => {}); throw error; }
  }
  async end(id) {
    if (!this.current || this.current.id !== id) return { ended: true };
    const s = this.current;
    s.stopRequested = true;
    if (!s.stopPromise) s.stopPromise = (async () => {
      await s.startPromise?.catch(() => {});
      if (s.uncertain) {
        s.agentId = await s.api.find(s);
        s.uncertain = false;
      }
      if (s.agentId) {
        let stopped = false;
        for (let attempt = 0; attempt < 3; attempt++) {
          try { await s.api.stop(s); stopped = true; break; } catch { /* keep retrying cleanup, never create another agent */ }
        }
        if (!stopped) throw new Error('停止智能体暂未成功，已阻止下一次通话');
      }
      const ledger = this.loadLedger();
      if (ledger.active?.id === id) { ledger.active = null; this.saveLedger(ledger); }
      if (this.current === s) this.current = null;
      return { ended: true };
    })().catch(error => { s.stopPromise = null; throw error; });
    return s.stopPromise;
  }
  async interrupt(id) {
    const s = this.get(id);
    if (!s.agentId || s.stopRequested) return { interrupted: false };
    const at = this.now();
    if (s.lastInterrupt && at - s.lastInterrupt < 500) return { interrupted: false };
    s.lastInterrupt = at; await s.api.interrupt(s); return { interrupted: true };
  }
  async sweep() {
    const s = this.current;
    if (!s) return;
    if (s.stopRequested || this.now() - s.lastHeartbeat > 15000 || this.now() - s.preparedAt > 150000 || (s.startedAt && this.now() - s.startedAt >= this.maxSeconds * 1000)) await this.end(s.id);
  }
  async recover() {
    const saved = this.loadLedger().active;
    if (!saved) return;
    const config = this.loadConfig();
    if (saved.appId !== config.appId) throw new Error('旧通话属于其他声网项目，不能自动清理');
    const api = this.provider(config), s = { ...saved, config, api };
    if (!s.agentId) s.agentId = await api.find(s);
    if (s.agentId) await api.stop(s);
    const ledger = this.loadLedger(); ledger.active = null; this.saveLedger(ledger);
  }
}
