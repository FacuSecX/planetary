/* Música ambiental original sintetizada localmente; sin descargas ni seguimiento. */
(function (root) {
  "use strict";
  class AmbientMusic {
    constructor({ toggle, volume, status, source, youtubePanel, youtubeSlot, volumeRow }) {
      this.toggle = toggle; this.volumeInput = volume; this.status = status;
      this.context = null; this.enabled = false; this.generation = 0;
      this.voices = new Set(); this.timer = null; this.volume = 0.35;
      this.sourceInput = source; this.youtubePanel = youtubePanel; this.youtubeSlot = youtubeSlot; this.volumeRow = volumeRow;
      source.addEventListener("change", () => { this.setEnabled(false); volumeRow.hidden = source.value === "youtube"; });
      try { const saved = Number(localStorage.getItem("planetary-ambient-volume")); if (localStorage.getItem("planetary-ambient-volume") !== null && Number.isFinite(saved)) this.volume = Math.max(0, Math.min(1, saved)); } catch (_) {}
      volume.value = String(Math.round(this.volume * 100)); toggle.checked = false;
      toggle.addEventListener("change", () => this.setEnabled(toggle.checked));
      volume.addEventListener("input", () => {
        this.volume = Math.max(0, Math.min(1, Number(volume.value) / 100));
        try { localStorage.setItem("planetary-ambient-volume", String(this.volume)); } catch (_) {}
        if (this.master) this.master.gain.setTargetAtTime(this.enabled ? this.volume * 0.22 : 0, this.context.currentTime, 0.15);
      });
      document.addEventListener("visibilitychange", () => {
        if (!this.enabled || this.sourceInput.value === "youtube") return;
        if (document.hidden) { this.clearVoices(); this.context?.suspend().catch(() => {}); this.status.textContent = "Música en pausa mientras esta pestaña está oculta."; }
        else this.start(this.generation);
      });
      root.addEventListener("pagehide", () => { this.setEnabled(false); this.context?.close().catch(() => {}); });
    }
    async setEnabled(value) {
      this.enabled = !!value; this.toggle.checked = this.enabled;
      const generation = ++this.generation;
      this.clearVoices();
      this.youtubeSlot.replaceChildren(); this.youtubePanel.hidden = true;
      if (this.enabled && this.sourceInput.value === "youtube") {
        if (this.context) { this.master.gain.setValueAtTime(0, this.context.currentTime); this.context.suspend().catch(() => {}); }
        const frame = document.createElement("iframe");
        frame.title = "Stellardrone · Eternity · reproductor de YouTube";
        frame.src = "https://www.youtube-nocookie.com/embed/FJmAGSTchtM?playsinline=1&rel=0";
        frame.width = "480"; frame.height = "270"; frame.allowFullscreen = true;
        frame.allow = "autoplay; encrypted-media; picture-in-picture; web-share";
        frame.referrerPolicy = "strict-origin-when-cross-origin";
        this.youtubeSlot.append(frame); this.youtubePanel.hidden = false;
        this.status.textContent = "YouTube preparado. Tocá reproducir en el reproductor; también podés abrir la mezcla en su web.";
        return;
      }
      if (!this.enabled) {
        if (this.master) this.master.gain.setTargetAtTime(0, this.context.currentTime, 0.06);
        this.status.textContent = "Música desactivada.";
        if (this.context) { const context = this.context; setTimeout(() => { if (!this.enabled && context.state !== "closed") context.suspend().catch(() => {}); }, 350); }
        return;
      }
      await this.start(generation);
    }
    async start(generation) {
      if (generation !== this.generation || !this.enabled || document.hidden) return;
      try {
        if (this.context?.state === "closed") { this.context = null; this.master = null; }
        if (!this.context) {
          const Audio = root.AudioContext || root.webkitAudioContext;
          if (!Audio) throw Error("audio-unavailable");
          this.context = new Audio({ latencyHint: "playback" });
          const context = this.context;
          this.master = context.createGain(); this.master.gain.value = 0;
          const filter = context.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 1700;
          const compressor = context.createDynamicsCompressor(); compressor.threshold.value = -18; compressor.ratio.value = 4;
          this.reverb = context.createConvolver();
          const impulse = context.createBuffer(2, Math.floor(context.sampleRate * 3), context.sampleRate);
          for (let channel = 0; channel < 2; channel++) {
            const samples = impulse.getChannelData(channel);
            let seed = 173 + channel;
            for (let i = 0; i < samples.length; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; samples[i] = (seed / 4294967296 * 2 - 1) * Math.pow(1 - i / samples.length, 3) * 0.35; }
          }
          this.reverb.buffer = impulse;
          const wet = context.createGain(); wet.gain.value = 0.55;
          this.bus = context.createGain(); this.bus.connect(filter); filter.connect(this.master);
          filter.connect(this.reverb); this.reverb.connect(wet); wet.connect(this.master);
          this.master.connect(compressor); compressor.connect(context.destination);
        }
        await this.context.resume();
        if (generation !== this.generation || !this.enabled || document.hidden) { if (!this.enabled || document.hidden || this.sourceInput.value === "youtube") this.context.suspend().catch(() => {}); return; }
        this.clearVoices(); this.master.gain.setTargetAtTime(this.volume * 0.22, this.context.currentTime, 0.6);
        this.nextChord = this.context.currentTime + 0.1; this.chord = 0;
        this.schedule(generation);
        this.timer = setInterval(() => this.schedule(generation), 1200);
        this.status.textContent = "Música ambiental activada · deriva espacial.";
      } catch (_) {
        if (generation !== this.generation) return;
        this.enabled = false; this.toggle.checked = false; this.clearVoices();
        this.status.textContent = "No se pudo iniciar el audio. Volvé a activar la música.";
      }
    }
    tone(frequency, at, duration, gain, pan) {
      const context = this.context, oscillator = context.createOscillator(), envelope = context.createGain();
      oscillator.type = "sine"; oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, at); envelope.gain.linearRampToValueAtTime(gain, at + Math.min(4, duration / 3));
      envelope.gain.setTargetAtTime(0, at + duration * 0.55, duration * 0.12);
      const panner = context.createStereoPanner ? context.createStereoPanner() : context.createGain();
      if (panner.pan) panner.pan.value = pan;
      oscillator.connect(envelope); envelope.connect(panner); panner.connect(this.bus);
      const voice = { oscillator, envelope, panner, cleanupTimer: null, disposed: false }; this.voices.add(voice);
      voice.cleanup = () => {
        if (voice.disposed) return;
        voice.disposed = true; clearTimeout(voice.cleanupTimer);
        oscillator.disconnect(); envelope.disconnect(); panner.disconnect(); this.voices.delete(voice);
      };
      oscillator.onended = voice.cleanup;
      oscillator.start(at); oscillator.stop(at + duration + 2);
    }
    schedule(generation) {
      if (!this.enabled || generation !== this.generation || this.context?.state !== "running") return;
      const chords = [[48, 55, 62, 67], [45, 52, 59, 64], [41, 48, 55, 60], [43, 50, 57, 62]];
      while (this.nextChord < this.context.currentTime + 4) {
        const notes = chords[this.chord % chords.length], at = Math.max(this.nextChord, this.context.currentTime + 0.05);
        notes.forEach((note, i) => this.tone(440 * 2 ** ((note - 69) / 12), at, 28, 0.115, (i - 1.5) * 0.35));
        [0, 2, 1].forEach((i, n) => this.tone(440 * 2 ** ((notes[i] + 12 - 69) / 12), at + 5 + n * 5, 8, 0.05, n % 2 ? -0.3 : 0.3));
        this.chord++; this.nextChord = at + 22;
      }
    }
    clearVoices() {
      clearInterval(this.timer); this.timer = null;
      const now = this.context?.currentTime || 0;
      for (const voice of this.voices) {
        try { voice.envelope.gain.cancelScheduledValues(now); voice.envelope.gain.setTargetAtTime(0, now, 0.04); voice.oscillator.stop(now + 0.25); } catch (_) {}
        // La limpieza también debe ocurrir si el reloj de audio ya está suspendido.
        clearTimeout(voice.cleanupTimer); voice.cleanupTimer = setTimeout(voice.cleanup, 300);
      }
    }
    getState() { return { enabled: this.enabled, source: this.sourceInput.value, contextState: this.context?.state || "not-created", voices: this.voices.size, volume: this.volume, schedulerActive: this.timer !== null, youtubeLoaded: !!this.youtubeSlot.querySelector("iframe") }; }
  }
  root.PlanetaryAmbientMusic = AmbientMusic;
})(window);
