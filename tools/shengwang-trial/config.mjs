import fs from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';
export { agentRequest } from '../../shared/shengwangAgent.ts';

const hex32 = value => /^[a-f0-9]{32}$/i.test(value || '');
export function readConfig(root) {
  const read = file => fs.existsSync(file) ? parseEnv(fs.readFileSync(file, 'utf8')) : {};
  const local = read(path.join(root, 'supabase/.env.shengwang.local'));
  const app = read(path.join(root, '.env'));
  let ttsParams;
  try { ttsParams = JSON.parse(local.SHENGWANG_TTS_PARAMS_JSON || '{}'); } catch { ttsParams = null; }
  const minimaxKey = local.MINIMAX_API_KEY?.trim();
  if (minimaxKey && (!local.SHENGWANG_TTS_VENDOR || local.SHENGWANG_TTS_VENDOR === 'minimax')) {
    ttsParams = {
      key: minimaxKey, model: 'speech-2.8-turbo',
      voice_setting: { voice_id: local.MINIMAX_VOICE_ID || 'Sweet_Girl', speed: 0.95, vol: 1, pitch: 0 },
      audio_setting: { sample_rate: 24000 },
    };
  }
  const cfg = {
    appId: local.SHENGWANG_APP_ID?.trim(), certificate: local.SHENGWANG_APP_CERTIFICATE?.trim(),
    llmKey: local.SHENGWANG_LLM_API_KEY || app.EXPO_PUBLIC_DEEPSEEK_API_KEY,
    customerId: local.SHENGWANG_CUSTOMER_ID?.trim(), customerSecret: local.SHENGWANG_CUSTOMER_SECRET?.trim(),
    ttsVendor: local.SHENGWANG_TTS_VENDOR || (minimaxKey ? 'minimax' : ''), ttsParams,
    ttsUrl: local.SHENGWANG_TTS_URL || '',
    trialConfirmed: local.SHENGWANG_TRIAL_CONFIRMED === 'true',
    ttsConfirmed: local.SHENGWANG_TTS_CONFIRMED === 'true',
  };
  cfg.missing = [];
  if (!hex32(cfg.appId)) cfg.missing.push('声网 App ID');
  if (!hex32(cfg.certificate)) cfg.missing.push('声网项目证书');
  if (!cfg.llmKey) cfg.missing.push('DeepSeek 密钥');
  if (!['minimax', 'minimax_duplex', 'microsoft', 'tencent', 'bytedance', 'bytedance_duplex', 'cosyvoice', 'generic_http'].includes(cfg.ttsVendor) || !ttsParams || !Object.keys(ttsParams).length) cfg.missing.push('语音合成供应商与音色配置');
  if (cfg.ttsVendor === 'generic_http' && !cfg.ttsUrl.startsWith('https://')) cfg.missing.push('语音合成 HTTPS 地址');
  if (!cfg.trialConfirmed) cfg.missing.push('声网赠送额度核实');
  if (!cfg.ttsConfirmed) cfg.missing.push('语音合成额度或费用确认');
  cfg.ready = !cfg.missing.length;
  return cfg;
}

