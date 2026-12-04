import { createRequire } from 'node:module';
import { agentRequest } from './config.mjs';
const { RtcTokenBuilder, RtcRole, ConvoAITokenBuilder } = createRequire(import.meta.url)('agora-token');

export function createProvider(config, fetcher = fetch) {
  const base = `https://api.agora.io/cn/api/conversational-ai-agent/v2/projects/${config.appId}`;
  const token = s => ConvoAITokenBuilder.buildToken(config.appId, config.certificate, s.channel, String(s.agentUid), 300, 300);
  const headers = s => ({
    Authorization: config.customerId && config.customerSecret
      ? 'Basic ' + Buffer.from(config.customerId + ':' + config.customerSecret).toString('base64')
      : `agora token="${token(s)}"`,
    'Content-Type': 'application/json',
  });
  async function request(route, s, body, method = 'POST') {
    const response = await fetcher(base + route, {
      method, headers: headers(s), signal: AbortSignal.timeout(15000),
      ...(method === 'POST' ? { body: JSON.stringify(body || {}) } : {}),
    });
    if (!response.ok) {
      await response.body?.cancel();
      const error = new Error(response.status === 401 || response.status === 403 ? '声网鉴权或服务权限未通过' : '声网服务请求失败');
      error.status = response.status; throw error;
    }
    return response.status === 204 ? {} : response.json();
  }
  return {
    credentials(s) {
      return { appId: config.appId, channel: s.channel, uid: s.uid, agentUid: s.agentUid, token: RtcTokenBuilder.buildTokenWithUid(config.appId, config.certificate, s.channel, s.uid, RtcRole.PUBLISHER, 180, 180) };
    },
    async start(s) {
      const value = await request('/join', s, agentRequest(config, s, token(s)));
      if (!/^[\w-]{1,200}$/.test(value.agent_id || '')) throw new Error('声网未返回有效智能体标识');
      return value.agent_id;
    },
    async stop(s) {
      try { await request(`/agents/${encodeURIComponent(s.agentId)}/leave`, s); }
      catch (e) { if (e.status !== 404) throw e; }
    },
    async interrupt(s) { await request(`/agents/${encodeURIComponent(s.agentId)}/interrupt`, s); },
    async find(s) {
      // The list API returns agent IDs, not names. Use this session's unique channel.
      for (const state of ['RUNNING', 'STARTING', 'IDLE', 'STOPPING']) {
        const value = await request(`/agents?channel=${encodeURIComponent(s.channel)}&state=${state}&limit=20`, s, null, 'GET');
        const list = value.data?.list;
        if (!Array.isArray(list)) throw new Error('无法确认智能体是否已退出');
        if (list.length > 1) throw new Error('频道内智能体状态不唯一，需手动核实');
        if (list[0]?.agent_id) return list[0].agent_id;
      }
      return null;
    },
  };
}
