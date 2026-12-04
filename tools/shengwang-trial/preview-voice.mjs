import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readConfig } from './config.mjs';

// This is a single, explicitly authorized sample, never an automatic retry loop.
if (!process.argv.includes('--accept-max-0.02-cny')) throw new Error('试听可能计费，需要先确认不超过 0.02 元的单次试听。');
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const config = readConfig(root);
if (config.ttsVendor !== 'minimax' || !config.ttsParams?.key) throw new Error('MiniMax 密钥尚未配置');
const text = "Hey, I'm here with you. Take your time. What was the best part of your day?";
if (text.length > 100 || /[^\x20-\x7e]/.test(text)) throw new Error('试听文本超过预算范围');
const response = await fetch('https://api.minimax.cn/v1/t2a_v2', {
  method: 'POST', signal: AbortSignal.timeout(25000),
  headers: { Authorization: `Bearer ${config.ttsParams.key}`, 'Content-Type': 'application/json' },
  body: JSON.stringify({
    model: 'speech-2.8-turbo', text, stream: false, language_boost: 'English',
    voice_setting: config.ttsParams.voice_setting,
    audio_setting: { format: 'mp3', sample_rate: 24000, bitrate: 128000, channel: 1 },
  }),
});
const value = await response.json();
if (!response.ok || value.base_resp?.status_code !== 0 || !/^[a-f0-9]+$/i.test(value.data?.audio || '')) {
  // Return codes are safe; never echo keys or the raw upstream response.
  console.log(JSON.stringify({ success: false, httpStatus: response.status, providerCode: value.base_resp?.status_code, generatedFile: false }));
  process.exitCode = 1;
} else {
  const output = process.argv.find(arg => arg.startsWith('--output='))?.slice(9) || path.join(root, 'tools/shengwang-trial/node_modules/.cache/lensgo/minimax-preview.mp3');
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, Buffer.from(value.data.audio, 'hex'));
  fs.writeFileSync(output + '.json', JSON.stringify({ model: 'speech-2.8-turbo', voice: config.ttsParams.voice_setting.voice_id, text, inputCharacters: text.length, maximumListedCostCny: text.length * 2 / 10000, providerUsageCharacters: value.extra_info?.usage_characters, audioDurationMs: value.extra_info?.audio_length }, null, 2));
  console.log(JSON.stringify({ success: true, output, inputCharacters: text.length, maximumListedCostCny: text.length * 2 / 10000, audioDurationMs: value.extra_info?.audio_length }));
}
