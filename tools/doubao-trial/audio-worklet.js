/* Microphone and playback stay in the audio thread, including during interruption. */
class LensGoAudio extends AudioWorkletProcessor {
  constructor() {
    super();
    this.frame = new Int16Array(320); this.index = 0;
    this.phase = 0; this.sum = 0; this.count = 0; this.energy = 0;
    this.queue = []; this.offset = 0; this.queued = 0;
    this.playPhase = 0; this.current = 0; this.next = 0;
    this.primed = false; this.playing = false;
    this.port.onmessage = ({ data }) => {
      if (data.type === 'clear') {
        this.queue = []; this.offset = 0; this.queued = 0;
        this.current = this.next = this.playPhase = 0; this.primed = false;
        this.reportPlaying(false);
      } else if (data.type === 'audio') {
        const values = new Int16Array(data.buffer);
        if (this.queued + values.length > 24000 * 6) {
          this.port.postMessage({ type: 'overflow' }); return;
        }
        this.queue.push(values); this.queued += values.length;
      }
    };
  }
  reportPlaying(value) {
    if (this.playing !== value) { this.playing = value; this.port.postMessage({ type: 'playing', value }); }
  }
  take() {
    if (!this.queue.length) return 0;
    const value = this.queue[0][this.offset++] / 32768;
    this.queued--;
    if (this.offset === this.queue[0].length) { this.queue.shift(); this.offset = 0; }
    return value;
  }
  process(inputs, outputs) {
    const input = inputs[0]?.[0];
    // Fixed 20 ms packets at 16 kHz. Averaging is a small low-pass before downsampling.
    if (input) for (const value of input) {
      this.sum += value; this.count++; this.phase += 16000;
      if (this.phase >= sampleRate) {
        this.phase -= sampleRate;
        const sample = Math.max(-1, Math.min(1, this.sum / this.count));
        this.sum = 0; this.count = 0;
        this.energy += sample * sample;
        this.frame[this.index++] = Math.round(sample * (sample < 0 ? 32768 : 32767));
        if (this.index === 320) {
          const buffer = this.frame.buffer;
          this.port.postMessage({ type: 'microphone', buffer, rms: Math.sqrt(this.energy / 320) }, [buffer]);
          this.frame = new Int16Array(320); this.index = 0; this.energy = 0;
        }
      }
    }
    const output = outputs[0]?.[0];
    if (output) for (let i = 0; i < output.length; i++) {
      if (!this.primed && this.queued > 0) { this.current = this.take(); this.next = this.take(); this.primed = true; }
      if (!this.primed) { output[i] = 0; continue; }
      output[i] = this.current + (this.next - this.current) * this.playPhase;
      this.playPhase += 24000 / sampleRate;
      while (this.playPhase >= 1) {
        this.playPhase -= 1; this.current = this.next; this.next = this.take();
        if (!this.queued && this.current === 0 && this.next === 0) { this.primed = false; this.playPhase = 0; break; }
      }
    }
    this.reportPlaying(this.primed || this.queued > 0);
    return true;
  }
}
registerProcessor('lensgo-audio', LensGoAudio);
