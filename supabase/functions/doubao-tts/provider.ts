import type { VoiceTextInput } from '../../../shared/doubaoVoice.ts';

export interface TtsProviderConfig {
  key: string;
  englishVoice: string;
  chineseVoice: string;
  fetcher?: typeof fetch;
}

/** Seed TTS 3.0 uses its own endpoint and voice IDs; never send a 2.0 voice to it. */
export function createDoubaoTts(config: TtsProviderConfig) {
  return async (input: VoiceTextInput, signal?: AbortSignal): Promise<Uint8Array> => {
    const voice = input.language === 'zh' ? config.chineseVoice : config.englishVoice;
    if (!config.key || !voice) throw new Error('voice_not_configured');
    const response = await (config.fetcher || fetch)(
      `https://voice.cn-beijing.volces.com/api/v3/text-to-speech/${encodeURIComponent(voice)}/streaming`,
      {
        method: 'POST', signal,
        headers: { 'Content-Type': 'application/json', 'X-Api-Key': config.key, 'X-Request-Id': crypto.randomUUID() },
        body: JSON.stringify({
          text: input.text, model_id: 'doubao-seed-tts-3.0', language_code: input.language === 'zh' ? 'zh' : 'en',
          output_format: { format: 'mp3', sample_rate: 24000, bit_rate: 64000 },
          voice_settings: { speed: input.rate, instructions: ['自然亲切、发音清晰，在标点处自然停顿，不要夸张表演'] },
          enable_subtitle: false,
        }),
      },
    );
    if (!response.ok || !response.body) {
      await response.body?.cancel();
      throw new Error(response.status === 401 || response.status === 403 ? 'voice_not_authorized' : 'voice_upstream_failed');
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    const chunks: Uint8Array[] = [];
    let pending = '', size = 0, wireSize = 0, finished = false;
    function line(value: string) {
      if (!value.trim()) return;
      if (finished) throw new Error('voice_invalid_stream');
      const event = JSON.parse(value);
      if (event.event === 'error') throw new Error('voice_upstream_failed');
      if (event.event === 'audio') {
        if (typeof event.audio !== 'string') throw new Error('voice_invalid_audio');
        // Decode chunks individually: concatenating padded Base64 strings corrupts MP3.
        const bytes = Uint8Array.from(atob(event.audio), char => char.charCodeAt(0));
        size += bytes.length;
        if (size > 2_000_000) throw new Error('voice_audio_too_large');
        chunks.push(bytes);
      }
      if (event.event === 'final') {
        if (event.reason !== 'TTS_STREAM_FINAL_REASON_CLOSED') throw new Error('voice_incomplete');
        finished = true;
      }
    }
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        wireSize += value.length;
        if (wireSize > 4_000_000) throw new Error('voice_response_too_large');
        pending += decoder.decode(value, { stream: true });
        let end: number;
        while ((end = pending.indexOf('\n')) >= 0) {
          line(pending.slice(0, end)); pending = pending.slice(end + 1);
        }
        if (finished) break;
      }
      pending += decoder.decode();
      if (pending.trim()) line(pending);
      if (!finished || !size) throw new Error('voice_incomplete');
      const output = new Uint8Array(size);
      let offset = 0;
      for (const chunk of chunks) { output.set(chunk, offset); offset += chunk.length; }
      return output;
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  };
}
