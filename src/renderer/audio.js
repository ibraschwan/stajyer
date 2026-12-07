// Microphone (+ optional system audio) capture → 16 kHz mono Float32 chunks,
// cut on pauses so each chunk is a natural phrase for Whisper.
(function () {
  const TARGET_RATE = 16000;
  const SILENCE_RMS = 0.006;
  const MIN_SEC = 3; // don't cut shorter than this (more context = better recognition)
  const MAX_SEC = 14; // always cut by this
  const PAUSE_SEC = 0.7; // trailing silence that ends a phrase

  function downsample(input, fromRate) {
    if (fromRate === TARGET_RATE) return input;
    const ratio = fromRate / TARGET_RATE;
    const out = new Float32Array(Math.floor(input.length / ratio));
    for (let i = 0; i < out.length; i++) {
      // box filter over the source window (cheap anti-aliasing)
      const start = Math.floor(i * ratio);
      const end = Math.min(input.length, Math.floor((i + 1) * ratio));
      let sum = 0;
      for (let j = start; j < end; j++) sum += input[j];
      out[i] = sum / Math.max(1, end - start);
    }
    return out;
  }

  class AudioCapture {
    constructor({ onChunk, onLevel }) {
      this.onChunk = onChunk;
      this.onLevel = onLevel || (() => {});
      this.ctx = null;
      this.streams = [];
      this.nodes = [];
      this.paused = false;
      this.sources = [];
    }

    async start({ system = false } = {}) {
      this.ctx = new AudioContext();
      const mic = await navigator.mediaDevices.getUserMedia({
        // Browser noise suppression can clip syllables; Whisper handles noise better on its own.
        audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true, channelCount: 1 },
      });
      this.streams.push(mic);
      this.attach('mic', mic);
      if (system) {
        try {
          const display = await navigator.mediaDevices.getDisplayMedia({ audio: true, video: true });
          display.getVideoTracks().forEach((t) => t.stop());
          const tracks = display.getAudioTracks();
          if (tracks.length) {
            const s = new MediaStream(tracks);
            this.streams.push(display);
            this.attach('system', s);
          }
        } catch (err) {
          console.warn('system audio unavailable', err);
        }
      }
      return this.sources;
    }

    attach(name, stream) {
      const ctx = this.ctx;
      const src = ctx.createMediaStreamSource(stream);
      const proc = ctx.createScriptProcessor(4096, 1, 1);
      const rate = ctx.sampleRate;
      const st = { name, parts: [], len: 0, silent: 0, voiced: 0, startedAt: Date.now() };
      proc.onaudioprocess = (e) => {
        if (this.paused) return;
        const data = new Float32Array(e.inputBuffer.getChannelData(0));
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
        const rms = Math.sqrt(sum / data.length);
        this.onLevel(name, rms);
        if (st.len === 0 && rms < SILENCE_RMS) return; // skip leading silence
        if (st.len === 0) st.startedAt = Date.now();
        st.parts.push(data);
        st.len += data.length;
        if (rms < SILENCE_RMS) st.silent += data.length;
        else {
          st.silent = 0;
          st.voiced += data.length;
        }
        const sec = st.len / rate;
        if ((sec >= MIN_SEC && st.silent / rate >= PAUSE_SEC) || sec >= MAX_SEC) this.flush(st, rate);
      };
      src.connect(proc);
      proc.connect(ctx.destination); // outputs silence; needed to keep the processor running
      this.nodes.push(src, proc);
      this.sources.push(name);
      this.states = this.states || [];
      this.states.push({ st, rate });
    }

    flush(st, rate) {
      if (st.voiced / rate >= 0.35) {
        const all = new Float32Array(st.len);
        let off = 0;
        for (const p of st.parts) {
          all.set(p, off);
          off += p.length;
        }
        const pcm = downsample(all, rate);
        this.onChunk(st.name, pcm, st.startedAt);
      }
      st.parts = [];
      st.len = 0;
      st.silent = 0;
      st.voiced = 0;
    }

    setPaused(p) {
      this.paused = p;
      if (p) for (const { st, rate } of this.states || []) this.flush(st, rate);
    }

    async stop() {
      for (const { st, rate } of this.states || []) this.flush(st, rate);
      for (const n of this.nodes) {
        try {
          n.disconnect();
        } catch {
          /* ignore */
        }
      }
      for (const s of this.streams) s.getTracks().forEach((t) => t.stop());
      if (this.ctx) await this.ctx.close();
      this.ctx = null;
      this.nodes = [];
      this.streams = [];
      this.states = [];
      this.sources = [];
    }
  }

  // Push-to-talk: record the mic while a key is held, hand back 16 kHz mono PCM.
  class PushToTalk {
    async start(onLevel) {
      this.ctx = new AudioContext();
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: false, autoGainControl: true, channelCount: 1 },
      });
      const src = this.ctx.createMediaStreamSource(this.stream);
      this.proc = this.ctx.createScriptProcessor(2048, 1, 1);
      this.parts = [];
      this.proc.onaudioprocess = (e) => {
        const data = new Float32Array(e.inputBuffer.getChannelData(0));
        this.parts.push(data);
        if (onLevel) {
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
          onLevel(Math.sqrt(sum / data.length));
        }
      };
      src.connect(this.proc);
      this.proc.connect(this.ctx.destination);
      this.src = src;
    }

    async stop() {
      if (!this.ctx) return null;
      const rate = this.ctx.sampleRate;
      const parts = this.parts || [];
      await this.cancel();
      const len = parts.reduce((n, p) => n + p.length, 0);
      if (len / rate < 0.35) return null; // a slip of the key, not speech
      const all = new Float32Array(len);
      let off = 0;
      for (const p of parts) {
        all.set(p, off);
        off += p.length;
      }
      return downsample(all, rate);
    }

    async cancel() {
      try {
        if (this.src) this.src.disconnect();
        if (this.proc) this.proc.disconnect();
      } catch {
        /* ignore */
      }
      if (this.stream) this.stream.getTracks().forEach((t) => t.stop());
      if (this.ctx) await this.ctx.close().catch(() => {});
      this.ctx = null;
      this.stream = null;
      this.parts = [];
    }
  }

  window.AudioCapture = AudioCapture;
  window.PushToTalk = PushToTalk;
})();
