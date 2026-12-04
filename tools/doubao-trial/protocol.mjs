/** Response state, not ASR, controls the audio player (Seed Realtime 1.3). */
export class RealtimeConversation {
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.responseId = null;
    this.acceptAudio = false;
    this.state = 'listening';
    this.text = '';
    this.userText = '';
  }
  handle(event) {
    const c = this.callbacks;
    const id = event.response_id || event.response?.id || null;
    if (event.type === 'response.created') {
      c.clearAudio();
      this.responseId = id;
      this.acceptAudio = true;
      this.text = '';
      this.state = 'speaking';
      c.state(this.state);
    } else if (event.type === 'response.canceled') {
      if (id && this.responseId && id !== this.responseId) return;
      this.interrupt();
    } else if (event.type === 'response.done') {
      if (id && this.responseId && id !== this.responseId) return;
      this.acceptAudio = false;
      this.state = 'listening';
      // The last received audio may still be playing. Do not cut off its tail.
      c.state(this.state);
      c.complete?.(this.text);
    } else if (event.type === 'response.output_audio.delta') {
      if (!this.acceptAudio || (id && this.responseId && id !== this.responseId)) return;
      if (typeof event.delta === 'string') c.audio(event.delta);
    } else if (event.type === 'response.output_text.delta') {
      if (!this.acceptAudio || (id && this.responseId && id !== this.responseId)) return;
      this.text += typeof event.delta === 'string' ? event.delta : '';
      c.assistant(this.text);
    } else if (event.type === 'conversation.item.input_audio_transcription.started') {
      this.userText = '';
    } else if (event.type === 'conversation.item.input_audio_transcription.delta') {
      this.userText += event.delta || event.text || '';
      c.user(this.userText, false);
    } else if (event.type === 'conversation.item.input_audio_transcription.completed') {
      this.userText = event.transcript || event.text || this.userText;
      c.user(this.userText, true);
    }
  }
  interrupt() {
    this.acceptAudio = false;
    this.state = 'listening';
    this.callbacks.clearAudio();
    this.callbacks.state(this.state);
  }
}
