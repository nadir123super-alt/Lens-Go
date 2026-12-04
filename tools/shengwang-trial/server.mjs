import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { build } from 'esbuild';
import { readConfig } from './config.mjs';
import { createProvider } from './provider.mjs';
import { Sessions } from './sessions.mjs';

const directory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(directory, '../..');
const bundle = path.join(directory, 'node_modules/.cache/lensgo/client.js');
const ledgerPath = path.join(root, 'supabase/.shengwang-trial-usage.json');
const port = Number(process.env.SHENGWANG_TRIAL_PORT || 8793);
const origin = `http://127.0.0.1:${port}`;
const sessionKey = randomBytes(24).toString('hex');
const loadConfig = () => readConfig(root);
function loadLedger() {
  if (!fs.existsSync(ledgerPath)) return { reservedSeconds: 0, active: null };
  const data = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));
  if (!Number.isFinite(data.reservedSeconds) || data.reservedSeconds < 0) throw new Error('本机用量记录有误，请检查配置');
  return data;
}
function saveLedger(data) { fs.writeFileSync(ledgerPath + '.tmp', JSON.stringify(data)); fs.renameSync(ledgerPath + '.tmp', ledgerPath); }
const sessions = new Sessions({ loadConfig, loadLedger, saveLedger, provider: createProvider });
const validKey = value => typeof value === 'string' && value.length === sessionKey.length && timingSafeEqual(Buffer.from(value), Buffer.from(sessionKey));
function json(res, status, data) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(data)); }

await build({ entryPoints: [path.join(directory, 'client.mjs')], outfile: bundle, bundle: true, format: 'esm', platform: 'browser', target: 'es2022', logLevel: 'warning', external: ['agora-rtm', '@agora-js/report', 'jszip'] });
try { await sessions.recover(); } catch { console.warn('上次通话尚未确认停止，已阻止创建新通话。'); }
const server = http.createServer(async (req, res) => {
  if (req.headers.host !== `127.0.0.1:${port}`) return json(res, 403, { error: '本机地址不匹配' });
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self' https: wss:; media-src 'self' blob: data:; img-src 'self' data:; worker-src 'self' blob:; frame-ancestors 'none'");
  res.setHeader('Referrer-Policy', 'no-referrer');
  const route = new URL(req.url, origin).pathname;
  if ((route === '/' || route === '/client.js' || route === '/voice-preview.mp3') && req.method === 'GET') {
    const file = route === '/' ? path.join(directory, 'index.html') : route === '/client.js' ? bundle : path.join(directory, 'node_modules/.cache/lensgo/minimax-preview.mp3');
    if (!fs.existsSync(file)) return json(res, 404, { error: '试听尚未生成' });
    res.writeHead(200, { 'Content-Type': route === '/' ? 'text/html; charset=utf-8' : route === '/client.js' ? 'text/javascript; charset=utf-8' : 'audio/mpeg', 'Cache-Control': 'no-store' });
    return res.end(fs.readFileSync(file));
  }
  if (!validKey(req.headers['x-trial-session']) || (req.headers.origin && req.headers.origin !== origin)) return json(res, 403, { error: '本地会话已失效，请重新打开完整启动链接' });
  try {
    if (route === '/api/status' && req.method === 'GET') return json(res, 200, { ...sessions.status(), voicePreviewReady: fs.existsSync(path.join(directory, 'node_modules/.cache/lensgo/minimax-preview.mp3')) });
    if (req.method !== 'POST') return json(res, 405, { error: '请求方式不支持' });
    let bytes = 0, body = '';
    for await (const chunk of req) { bytes += chunk.length; if (bytes > 2048) return json(res, 413, { error: '请求过大' }); body += chunk; }
    const input = JSON.parse(body || '{}');
    if (route === '/api/prepare') return json(res, 200, sessions.prepare());
    if (!/^[a-f0-9]{32}$/.test(input.sessionId || '')) return json(res, 400, { error: '缺少有效通话标识' });
    if (route === '/api/start') return json(res, 200, await sessions.start(input.sessionId));
    if (route === '/api/end') return json(res, 200, await sessions.end(input.sessionId));
    if (route === '/api/heartbeat') return json(res, 200, sessions.heartbeat(input.sessionId));
    if (route === '/api/interrupt') return json(res, 200, await sessions.interrupt(input.sessionId));
    return json(res, 404, { error: '接口不存在' });
  } catch (error) {
    // SDK/provider error bodies can include credentials. Only return known local messages.
    const safe = ['还需配置：', '上一次通话', '本机试用', '通话已', '服务端正在', '停止智能体', '声网鉴权', '声网服务', '声网未返回'];
    const message = safe.some(prefix => error.message?.startsWith(prefix)) ? error.message : '服务暂时不可用，请检查配置或网络';
    return json(res, 503, { error: message });
  }
});
const sweeper = setInterval(() => void sessions.sweep().catch(() => {}), 2000);
server.listen(port, '127.0.0.1', () => console.log(`声网对话式 AI 本机试用：${origin}/#${sessionKey}\n凭据仅在服务端；每次最多 2 分钟，不自动购买或充值。`));
let shuttingDown = false;
async function shutdown() {
  if (shuttingDown) return; shuttingDown = true;
  clearInterval(sweeper); server.close();
  try { if (sessions.current) await sessions.end(sessions.current.id); }
  catch { console.warn('停止状态尚未确认，保留记录，下次启动将继续清理。'); }
  process.exit(0);
}
process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown);
