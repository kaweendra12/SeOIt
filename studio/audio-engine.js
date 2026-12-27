// SeOtes Studio Audio Engine:
// - Chapter-wise BGM with dual-deck smooth crossfade (custom audio files OR 6 built-in Web Audio ambient presets)
// - Automatic volume ducking while narration plays
// - Realistic paper page-flip foley sound
// - Dual narration engine: custom imported/recorded audio per page OR Web Speech API TTS with sentence highlight

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.currentChapterId = null;
    this.currentDeck = null; // { chapterId, type, presetId, gain, stop(), setTargetVol() }
    this.bgmMuted = false;
    this.bgmMasterVolume = 0.35;
    this.crossfadeSeconds = 2.2;
    this.duckWhileNarrating = true;
    this.duckRatio = 0.25;
    this.isNarrating = false;
    this.narrationAudio = null;
    this.mediaRecorder = null;
    this.recordedChunks = [];
    this.ttsPaused = false;
    this.ttsUtterance = null;
    this.onNarrationState = () => {};
    this.onBgmState = () => {};
    this.activeBgmLabel = 'Silent';
  }

  ensureCtx() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.bgmMuted ? 0 : this.bgmMasterVolume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  applySettings(settings = {}) {
    if (typeof settings.bgmMasterVolume === 'number') this.bgmMasterVolume = settings.bgmMasterVolume;
    if (typeof settings.crossfadeSeconds === 'number') this.crossfadeSeconds = settings.crossfadeSeconds;
    if (typeof settings.duckWhileNarrating === 'boolean') this.duckWhileNarrating = settings.duckWhileNarrating;
    if (typeof settings.duckRatio === 'number') this.duckRatio = settings.duckRatio;
    this.updateMasterGain();
  }

  updateMasterGain(fadeSec = 0.25) {
    if (!this.ctx || !this.masterGain) return;
    const duckFactor = (this.isNarrating && this.duckWhileNarrating) ? this.duckRatio : 1;
    const target = this.bgmMuted ? 0 : (this.bgmMasterVolume * duckFactor);
    const now = this.ctx.currentTime;
    try {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(target, now + Math.max(0.04, fadeSec));
    } catch {
      this.masterGain.gain.value = target;
    }
  }

  setMuted(muted) {
    this.bgmMuted = !!muted;
    this.updateMasterGain(0.15);
    this.onBgmState({ muted: this.bgmMuted, label: this.activeBgmLabel, active: !!this.currentDeck });
  }

  // Soft realistic paper turn foley sound
  playFlipSound(enabled = true) {
    if (!enabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const duration = 0.26;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      const env = Math.sin(t * Math.PI) * Math.pow(1 - t * 0.5, 1.4);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(520, ctx.currentTime + duration);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.24, ctx.currentTime + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
  }

  // Chapter-wise BGM switch with smooth dual-deck crossfade
  playChapterBgm(chapter, forceRestart = false) {
    const bgm = chapter?.bgm || { type: 'preset', presetId: 'none', volume: 0.6 };
    const key = bgm.type === 'file' && bgm.dataUrl
      ? `file:${chapter.id}:${bgm.dataUrl.slice(0, 64)}`
      : `preset:${bgm.presetId || 'none'}`;

    if (!forceRestart && this.currentDeck && this.currentDeck.key === key) {
      // Just smoothly update chapter volume
      this.currentDeck.setVolume(bgm.volume ?? 0.6, 0.3);
      return;
    }

    const ctx = this.ensureCtx();
    if (!ctx) return;

    const fade = Math.max(0.2, this.crossfadeSeconds || 2.0);
    const oldDeck = this.currentDeck;
    this.currentDeck = null;
    this.currentChapterId = chapter?.id || null;

    if (oldDeck) {
      oldDeck.fadeOutAndStop(fade);
    }

    if ((bgm.type === 'preset' && (!bgm.presetId || bgm.presetId === 'none')) ||
        (bgm.type === 'file' && !bgm.dataUrl)) {
      this.activeBgmLabel = 'Silent';
      this.onBgmState({ muted: this.bgmMuted, label: this.activeBgmLabel, active: false, chapterTitle: chapter?.title || '' });
      return;
    }

    const deckGain = ctx.createGain();
    deckGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    deckGain.connect(this.masterGain);

    let deck = null;
    if (bgm.type === 'file' && bgm.dataUrl) {
      deck = this._createFileDeck(ctx, deckGain, key, bgm);
      this.activeBgmLabel = bgm.name || 'Custom Audio';
    } else {
      deck = this._createPresetDeck(ctx, deckGain, key, bgm.presetId);
      this.activeBgmLabel = bgm.name || bgm.presetId;
    }

    if (deck) {
      this.currentDeck = deck;
      deck.setVolume(bgm.volume ?? 0.6, fade);
      this.updateMasterGain(0.1);
      this.onBgmState({
        muted: this.bgmMuted,
        label: this.activeBgmLabel,
        active: true,
        chapterTitle: chapter?.title || ''
      });
    }
  }

  stopBgm(fadeSec = 0.8) {
    if (this.currentDeck) {
      this.currentDeck.fadeOutAndStop(fadeSec);
      this.currentDeck = null;
    }
    this.currentChapterId = null;
    this.activeBgmLabel = 'Silent';
    this.onBgmState({ muted: this.bgmMuted, label: 'Silent', active: false });
  }

  _createFileDeck(ctx, deckGain, key, bgm) {
    const audio = new Audio();
    audio.src = bgm.dataUrl;
    audio.loop = bgm.loop !== false;
    audio.crossOrigin = 'anonymous';
    const src = ctx.createMediaElementSource(audio);
    src.connect(deckGain);
    audio.play().catch(() => {});

    let stopped = false;
    return {
      key,
      setVolume(vol, fade = 0.5) {
        if (stopped) return;
        const now = ctx.currentTime;
        deckGain.gain.cancelScheduledValues(now);
        deckGain.gain.setValueAtTime(Math.max(0.0001, deckGain.gain.value), now);
        deckGain.gain.linearRampToValueAtTime(Math.max(0.0001, vol), now + fade);
      },
      fadeOutAndStop(fade = 1.2) {
        if (stopped) return;
        stopped = true;
        const now = ctx.currentTime;
        try {
          deckGain.gain.cancelScheduledValues(now);
          deckGain.gain.setValueAtTime(Math.max(0.0001, deckGain.gain.value), now);
          deckGain.gain.linearRampToValueAtTime(0.0001, now + fade);
        } catch {}
        setTimeout(() => {
          try { audio.pause(); audio.src = ''; src.disconnect(); deckGain.disconnect(); } catch {}
        }, fade * 1000 + 80);
      }
    };
  }

  // Procedural Web Audio API ambient presets (zero external files needed!)
  _createPresetDeck(ctx, deckGain, key, presetId) {
    const nodes = [];
    const timers = [];

    const makeNoiseBuffer = (type = 'pink', sec = 4) => {
      const len = ctx.sampleRate * sec;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const out = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        if (type === 'pink') {
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.950 * b2 + white * 0.048;
          out[i] = (b0 + b1 + b2 + white * 0.08) * 0.6;
        } else {
          out[i] = white * 0.45;
        }
      }
      return buf;
    };

    const addPadChord = (freqs, wave = 'sine', filterHz = 600, amp = 0.07) => {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterHz;
      filter.connect(deckGain);
      nodes.push(filter);

      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.12;
      lfoGain.gain.value = filterHz * 0.25;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      nodes.push(lfo, lfoGain);

      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = wave;
        osc.frequency.value = f;
        osc.detune.value = (idx % 2 === 0 ? -4 : 4);
        g.gain.value = amp;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        nodes.push(osc, g);
      });
    };

    const playChime = (freq, decay = 2.6, amp = 0.07, wave = 'sine') => {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, now + decay);
      osc.connect(g);
      g.connect(deckGain);
      osc.start(now);
      osc.stop(now + decay + 0.05);
    };

    if (presetId === 'forest') {
      addPadChord([174.61, 220.0, 261.63, 329.63], 'sine', 650, 0.08);
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0];
      timers.push(setInterval(() => {
        if (Math.random() < 0.7) {
          playChime(scale[Math.floor(Math.random() * scale.length)], 3.0, 0.06, 'sine');
        }
      }, 2200));
    } else if (presetId === 'rainy') {
      const src = ctx.createBufferSource();
      src.buffer = makeNoiseBuffer('pink', 5);
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1100;
      filter.Q.value = 0.55;
      const g = ctx.createGain();
      g.gain.value = 0.28;
      src.connect(filter); filter.connect(g); g.connect(deckGain);
      src.start();
      nodes.push(src, filter, g);
      addPadChord([146.83, 220.0, 261.63, 329.63], 'triangle', 420, 0.045);
    } else if (presetId === 'starlight') {
      addPadChord([130.81, 196.0, 246.94, 293.66], 'sine', 520, 0.06);
      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
      let step = 0;
      timers.push(setInterval(() => {
        playChime(notes[step % notes.length], 2.8, 0.055, 'sine');
        step = (step + (Math.random() > 0.4 ? 1 : 2)) % notes.length;
      }, 1500));
    } else if (presetId === 'mystery') {
      addPadChord([110.0, 130.81, 164.81, 196.0], 'sawtooth', 320, 0.032);
      const pulse = [220, 261.63, 246.94, 196.0];
      let idx = 0;
      timers.push(setInterval(() => {
        playChime(pulse[idx++ % pulse.length], 2.2, 0.04, 'triangle');
      }, 2600));
    } else if (presetId === 'fireplace') {
      const src = ctx.createBufferSource();
      src.buffer = makeNoiseBuffer('pink', 4);
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 380;
      const g = ctx.createGain();
      g.gain.value = 0.24;
      src.connect(lp); lp.connect(g); g.connect(deckGain);
      src.start();
      nodes.push(src, lp, g);
      addPadChord([164.81, 207.65, 246.94], 'sine', 420, 0.055);
      timers.push(setInterval(() => {
        if (Math.random() < 0.75) playChime(1400 + Math.random() * 1400, 0.04, 0.05, 'triangle');
      }, 420));
    } else if (presetId === 'ocean') {
      const src = ctx.createBufferSource();
      src.buffer = makeNoiseBuffer('pink', 6);
      src.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 500;
      const waveGain = ctx.createGain();
      waveGain.gain.value = 0.2;
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 0.14;
      lfo.connect(lfoGain); lfoGain.connect(waveGain.gain);
      src.connect(lp); lp.connect(waveGain); waveGain.connect(deckGain);
      src.start(); lfo.start();
      nodes.push(src, lp, waveGain, lfo, lfoGain);
      addPadChord([146.83, 220.0, 293.66], 'sine', 480, 0.05);
    } else {
      return null;
    }

    let stopped = false;
    return {
      key,
      setVolume(vol, fade = 0.5) {
        if (stopped) return;
        const now = ctx.currentTime;
        deckGain.gain.cancelScheduledValues(now);
        deckGain.gain.setValueAtTime(Math.max(0.0001, deckGain.gain.value), now);
        deckGain.gain.linearRampToValueAtTime(Math.max(0.0001, vol), now + fade);
      },
      fadeOutAndStop(fade = 1.2) {
        if (stopped) return;
        stopped = true;
        timers.forEach((t) => clearInterval(t));
        const now = ctx.currentTime;
        try {
          deckGain.gain.cancelScheduledValues(now);
          deckGain.gain.setValueAtTime(Math.max(0.0001, deckGain.gain.value), now);
          deckGain.gain.linearRampToValueAtTime(0.0001, now + fade);
        } catch {}
        setTimeout(() => {
          nodes.forEach((n) => {
            try { if (n.stop) n.stop(); n.disconnect(); } catch {}
          });
          try { deckGain.disconnect(); } catch {}
        }, fade * 1000 + 80);
      }
    };
  }

  // ===== NARRATION (Custom Audio + Web Speech API TTS) =====
  listVoices() {
    if (!window.speechSynthesis) return [];
    return window.speechSynthesis.getVoices() || [];
  }

  stopNarration(silent = false) {
    if (this._hlFallbackTimer) {
      clearInterval(this._hlFallbackTimer);
      this._hlFallbackTimer = null;
    }
    if (this.narrationAudio) {
      try { this.narrationAudio.pause(); this.narrationAudio.currentTime = 0; } catch {}
      this.narrationAudio = null;
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    this.ttsPaused = false;
    this.ttsUtterance = null;
    this.isNarrating = false;
    this.updateMasterGain(0.45);
    if (!silent) this.onNarrationState({ playing: false, paused: false, progress: 0, charIndex: -1, charLength: 0 });
  }

  pauseNarration() {
    if (!this.isNarrating) return;
    if (this.narrationAudio && !this.narrationAudio.paused) {
      this.narrationAudio.pause();
      this.onNarrationState({ playing: true, paused: true });
      return;
    }
    if (window.speechSynthesis && window.speechSynthesis.speaking && !this.ttsPaused) {
      window.speechSynthesis.pause();
      this.ttsPaused = true;
      this.onNarrationState({ playing: true, paused: true });
    }
  }

  resumeNarration() {
    if (this.narrationAudio && this.narrationAudio.paused) {
      this.narrationAudio.play().catch(() => {});
      this.onNarrationState({ playing: true, paused: false });
      return;
    }
    if (window.speechSynthesis && this.ttsPaused) {
      window.speechSynthesis.resume();
      this.ttsPaused = false;
      this.onNarrationState({ playing: true, paused: false });
    }
  }

  speakPage(page, textFallback, audioSettings = {}, onEnded = () => {}) {
    this.stopNarration(true);
    const nar = page?.narration || {};

    // Prefer custom recorded/imported audio if configured
    if ((nar.mode === 'audio' || audioSettings.narrationMode === 'audio') && nar.audioDataUrl) {
      const a = new Audio(nar.audioDataUrl);
      this.narrationAudio = a;
      this.isNarrating = true;
      this.updateMasterGain(0.25);
      this.onNarrationState({ playing: true, paused: false, mode: 'audio', label: nar.audioName || 'Recorded Audio' });

      a.addEventListener('timeupdate', () => {
        if (a.duration) {
          const prog = a.currentTime / a.duration;
          const approxIdx = textFallback && textFallback.length
            ? Math.min(textFallback.length - 1, Math.floor(prog * textFallback.length))
            : -1;
          this.onNarrationState({
            playing: true,
            paused: a.paused,
            mode: 'audio',
            progress: prog,
            charIndex: approxIdx,
            charLength: 0
          });
        }
      });
      a.addEventListener('ended', () => {
        this.isNarrating = false;
        this.narrationAudio = null;
        this.updateMasterGain(0.5);
        this.onNarrationState({ playing: false, paused: false, progress: 1, charIndex: -1, charLength: 0 });
        onEnded();
      });
      a.addEventListener('error', () => {
        this.stopNarration();
      });
      a.play().catch(() => this.stopNarration());
      return true;
    }

    // Fallback to Web Speech API TTS
    const script = (textFallback && textFallback.trim()) ? textFallback : ((nar.script && nar.script.trim()) ? nar.script.trim() : '');
    if (!script.trim() || !window.speechSynthesis) {
      this.onNarrationState({ playing: false, paused: false, charIndex: -1, charLength: 0 });
      return false;
    }

    const utt = new SpeechSynthesisUtterance(script);
    const rate = Number(audioSettings.ttsRate) || 0.96;
    utt.rate = rate;
    utt.pitch = Number(audioSettings.ttsPitch) || 1.0;
    const voices = this.listVoices();
    if (audioSettings.ttsVoice) {
      const match = voices.find((v) => v.name === audioSettings.ttsVoice || v.voiceURI === audioSettings.ttsVoice);
      if (match) utt.voice = match;
    }
    this.ttsUtterance = utt;
    this.isNarrating = true;
    this.ttsPaused = false;
    this.updateMasterGain(0.25);
    this.onNarrationState({ playing: true, paused: false, mode: 'tts', label: utt.voice?.name || 'System Voice', charIndex: 0, charLength: 0 });

    // Precompute word offsets for smooth fallback if voice doesn't emit onboundary
    const wordMatches = [];
    const re = /\S+/g;
    let wm;
    while ((wm = re.exec(script)) !== null) {
      wordMatches.push({ start: wm.index, length: wm[0].length });
    }
    let gotBoundary = false;
    let fallbackWordIdx = 0;

    if (wordMatches.length) {
      // Emit initial word highlight right away
      this.onNarrationState({
        playing: true, paused: false, mode: 'tts', progress: 0,
        charIndex: wordMatches[0].start, charLength: wordMatches[0].length
      });
      // Fallback ticker only runs if browser/voice never fires word boundaries
      const msPerWord = Math.max(140, Math.round(375 / rate));
      this._hlFallbackTimer = setInterval(() => {
        if (this.ttsUtterance !== utt || this.ttsPaused) return;
        if (gotBoundary) {
          clearInterval(this._hlFallbackTimer);
          this._hlFallbackTimer = null;
          return;
        }
        fallbackWordIdx += 1;
        if (fallbackWordIdx < wordMatches.length) {
          const w = wordMatches[fallbackWordIdx];
          this.onNarrationState({
            playing: true, paused: false, mode: 'tts',
            progress: w.start / script.length,
            charIndex: w.start,
            charLength: w.length
          });
        }
      }, msPerWord);
    }

    utt.onboundary = (e) => {
      if (this.ttsUtterance !== utt) return;
      gotBoundary = true;
      if (typeof e.charIndex === 'number' && script.length) {
        this.onNarrationState({
          playing: true,
          paused: false,
          mode: 'tts',
          progress: e.charIndex / script.length,
          charIndex: e.charIndex,
          charLength: e.charLength || 0
        });
      }
    };
    utt.onend = () => {
      if (this.ttsUtterance !== utt) return;
      if (this._hlFallbackTimer) {
        clearInterval(this._hlFallbackTimer);
        this._hlFallbackTimer = null;
      }
      this.isNarrating = false;
      this.ttsUtterance = null;
      this.updateMasterGain(0.5);
      this.onNarrationState({ playing: false, paused: false, progress: 1, charIndex: -1, charLength: 0 });
      onEnded();
    };
    utt.onerror = () => {
      if (this.ttsUtterance !== utt) return;
      this.stopNarration();
    };

    try {
      window.speechSynthesis.speak(utt);
      return true;
    } catch {
      this.stopNarration();
      return false;
    }
  }

  // Built-in Microphone Recorder (MediaRecorder) for page narration
  async startRecording() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone recording is not supported in this environment.');
    }
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.recordedChunks = [];
    this.mediaRecorder = new MediaRecorder(stream);
    this.mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) this.recordedChunks.push(e.data);
    };
    this.mediaRecorder.start();
    return true;
  }

  stopRecording() {
    return new Promise((resolve, reject) => {
      if (!this.mediaRecorder) return reject(new Error('Not recording'));
      const mr = this.mediaRecorder;
      mr.onstop = () => {
        const blob = new Blob(this.recordedChunks, { type: mr.mimeType || 'audio/webm' });
        mr.stream.getTracks().forEach((t) => t.stop());
        const reader = new FileReader();
        reader.onloadend = () => resolve({ dataUrl: reader.result, name: `narration-${Date.now()}.webm` });
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(blob);
        this.mediaRecorder = null;
      };
      mr.stop();
    });
  }
}
