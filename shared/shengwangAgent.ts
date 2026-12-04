// @ts-ignore Node and Deno require an explicit TypeScript extension.
import { REALTIME_INSTRUCTIONS } from './doubaoVoice.ts';

export function agentRequest(config: { llmKey: string; ttsVendor: string; ttsParams: Record<string, unknown>; ttsUrl?: string }, session: { name: string; channel: string; agentUid: number; uid: number }, agentToken: string) {
  return {
    name: session.name,
    properties: {
      channel: session.channel, token: agentToken,
      agent_rtc_uid: String(session.agentUid), remote_rtc_uids: [String(session.uid)],
      enable_string_uid: false, idle_timeout: 10,
      advanced_features: { enable_rtm: false, enable_tools: false },
      parameters: { data_channel: 'datastream', silence_config: { timeout_ms: 0 }, farewell_config: { graceful_enabled: false } },
      interruption: { enable: true, mode: 'start_of_speech' },
      turn_detection: {
        mode: 'default', config: {
          speech_threshold: 0.5,
          start_of_speech: { mode: 'vad' },
          end_of_speech: { mode: 'vad', vad_config: { silence_duration_ms: 800 } },
        },
      },
      asr: { vendor: 'fengming', language: 'zh-CN' },
      llm: {
        url: 'https://api.deepseek.com/chat/completions', api_key: config.llmKey,
        system_messages: [{ role: 'system', content: REALTIME_INSTRUCTIONS }],
        greeting_message: 'Hey! How was your day?',
        failure_message: 'Sorry, could you say that again?', max_history: 12,
        params: { model: 'deepseek-chat', max_tokens: 90, temperature: 0.7 },
      },
      tts: { vendor: config.ttsVendor, params: config.ttsParams, skip_patterns: [1], ...(config.ttsVendor === 'generic_http' ? { url: config.ttsUrl } : {}) },
    },
  };
}
