// Exact MP3 Audio Engine with real-time FFT beat detection, turbine hum & spatial SFX
export const TRACKS = [
  { id: 'cyber-duel', name: 'Cyber Duel', style: 'Synthwave', bpm: 128, src: './assets/audio/Cyber%20Duel.mp3', color: '#ff2a85' },
  { id: 'laser-horizon', name: 'Laser Horizon', style: 'Outrun', bpm: 124, src: './assets/audio/Laser%20Horizon.mp3', color: '#00f0ff' },
  { id: 'neon-overdrive', name: 'Neon Overdrive', style: 'Synthwave', bpm: 130, src: './assets/audio/Neon%20Overdrive.mp3', color: '#ffe600' },
  { id: 'turbo-midnight', name: 'Turbo Midnight', style: 'Darksynth', bpm: 118, src: './assets/audio/Turbo%20Midnight.mp3', color: '#9d4edd' },
  { id: 'chrome-pulse', name: 'Chrome Pulse', style: 'Electro', bpm: 136, src: './assets/audio/Chrome%20Pulse.mp3', color: '#00ff9d' },
  { id: 'solaris-drift', name: 'Solaris Drift', style: 'Sunset', bpm: 104, src: './assets/audio/Solaris%20Drift.mp3', color: '#ff7b00' },
  { id: 'neon-shuffle', name: 'Neon Shuffle', style: 'Hard Shuffle', bpm: 140, src: './assets/audio/Neon%20Shuffle.mp3', color: '#ff3366' },
  { id: 'hardline-step', name: 'Hardline Step', style: 'Hard Shuffle', bpm: 142, src: './assets/audio/Hardline%20Step.mp3', color: '#ff9900' },
  { id: 'midnight-cruise', name: 'Midnight Cruise', style: 'Night Drive', bpm: 98, src: './assets/audio/Midnight%20Cruise.mp3', color: '#3a86ff' },
  { id: 'velvet-highway', name: 'Velvet Highway', style: 'Night Drive', bpm: 102, src: './assets/audio/Velvet%20Highway.mp3', color: '#8338ec' },
  { id: 'chrome-ghost', name: 'Chrome Ghost', style: 'Cyberpunk', bpm: 128, src: './assets/audio/Chrome%20Ghost.mp3', color: '#00f5d4' },
  { id: 'protocol-zero', name: 'Protocol Zero', style: 'Cyberpunk', bpm: 130, src: './assets/audio/Protocol%20Zero.mp3', color: '#f72585' },
];

export class SynthEngine {
  constructor() {
    this.ctx = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.analyser = null;
    this.freqData = null;

    this.trackIndex = 1;
    this.audio = null;
    this.sourcesConnected = false;
    this.isPlaying = false;
    this.muted = false;

    // Beat onset detection state
    this.prevBass = 0;
    this.lastBeatTime = 0;

    // Dynamic turbine hum nodes
    this.engineOsc1 = null;
    this.engineOsc2 = null;
    this.engineFilter = null;
    this.engineGain = null;
  }

  async init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.85;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.45;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.76;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

      this.musicGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);

      this._initTurbine();
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    if (!this.sourcesConnected) {
      this.audio = new Audio(TRACKS[this.trackIndex].src);
      this.audio.preload = 'auto';
      this.audio.crossOrigin = 'anonymous';
      this.audio.addEventListener('ended', () => {
        if (this.isPlaying) {
          this.setTrack((this.trackIndex + 1) % TRACKS.length);
        }
      });
      const srcNode = this.ctx.createMediaElementSource(this.audio);
      srcNode.connect(this.musicGain);
      this.sourcesConnected = true;
    }
  }

  _initTurbine() {
    this.engineOsc1 = this.ctx.createOscillator();
    this.engineOsc2 = this.ctx.createOscillator();
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineGain = this.ctx.createGain();

    this.engineOsc1.type = 'sawtooth';
    this.engineOsc2.type = 'triangle';
    this.engineOsc1.frequency.value = 55;
    this.engineOsc2.frequency.value = 110;

    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.value = 180;
    this.engineFilter.Q.value = 2.5;

    this.engineGain.gain.value = 0;

    this.engineOsc1.connect(this.engineFilter);
    this.engineOsc2.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.ctx.destination);

    this.engineOsc1.start();
    this.engineOsc2.start();
  }

  updateEngine(speedRatio, active) {
    if (!this.ctx || !this.engineGain) return;
    const now = this.ctx.currentTime;
    const targetGain = active && !this.muted ? 0.03 + speedRatio * 0.045 : 0;
    const baseFreq = 46 + speedRatio * 68;
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.06);
    this.engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.06);
    this.engineOsc2.frequency.setTargetAtTime(baseFreq * 2.01, now, 0.06);
    this.engineFilter.frequency.setTargetAtTime(160 + speedRatio * 520, now, 0.06);
  }

  start() {
    if (!this.audio) return;
    this.isPlaying = true;
    this._playCurrent();
  }

  pause() {
    this.isPlaying = false;
    if (this.audio) this.audio.pause();
    this.updateEngine(0, false);
  }

  resume() {
    if (!this.audio) return;
    this.isPlaying = true;
    this.audio.play().catch(() => {});
  }

  setTrack(idx) {
    const nextIdx = ((idx % TRACKS.length) + TRACKS.length) % TRACKS.length;
    const changed = nextIdx !== this.trackIndex;
    this.trackIndex = nextIdx;
    if (this.audio && changed) {
      this.audio.pause();
      this.audio.src = TRACKS[this.trackIndex].src;
      this.audio.load();
    }
    if (this.isPlaying) {
      this._playCurrent(true);
    }
    return TRACKS[this.trackIndex];
  }

  _playCurrent(resetTime = false) {
    if (!this.audio) return;
    if (resetTime && this.audio.readyState >= 1) {
      this.audio.currentTime = 0;
    }
    const playNow = () => {
      if (this.isPlaying) this.audio.play().catch(() => {});
    };
    if (this.audio.readyState >= 2) {
      playNow();
    } else {
      this.audio.addEventListener('canplay', playNow, { once: true });
      playNow();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.muted ? 0 : 0.85, this.ctx.currentTime, 0.03);
    }
    if (this.muted) this.updateEngine(0, false);
    return this.muted;
  }

  getProgress() {
    if (!this.audio || !this.audio.duration) return 0;
    return this.audio.currentTime / this.audio.duration;
  }

  getSpectrum(nowMs = performance.now()) {
    if (!this.analyser || !this.freqData) {
      return { bass: 0, mid: 0, high: 0, energy: 0, beatDrop: false, bins: null };
    }
    this.analyser.getByteFrequencyData(this.freqData);
    const len = this.freqData.length;
    let bass = 0;
    let mid = 0;
    let high = 0;

    for (let i = 0; i < 8; i++) bass += this.freqData[i];
    for (let i = 8; i < 32; i++) mid += this.freqData[i];
    for (let i = 32; i < Math.min(72, len); i++) high += this.freqData[i];

    bass /= 8 * 255;
    mid /= 24 * 255;
    high /= 40 * 255;
    const energy = bass * 0.55 + mid * 0.3 + high * 0.15;

    // Beat onset detection with 260ms cooldown
    const beatDrop = bass - this.prevBass > 0.11 && bass > 0.42 && nowMs - this.lastBeatTime > 260;
    if (beatDrop) this.lastBeatTime = nowMs;
    this.prevBass = this.prevBass * 0.7 + bass * 0.3;

    return { bass, mid, high, energy, beatDrop, bins: this.freqData };
  }

  playWhoosh(pan = 0) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.11);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    if (panner) {
      panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
      gain.connect(panner);
      panner.connect(this.sfxGain);
    } else {
      gain.connect(this.sfxGain);
    }
    osc.start(now);
    osc.stop(now + 0.15);
  }

  playSfx(type) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;

    if (type === 'gate') {
      [523.25, 659.25, 1046.5].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.035);
        gain.gain.setValueAtTime(0.15, now + i * 0.035);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.035 + 0.18);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + i * 0.035);
        osc.stop(now + i * 0.035 + 0.2);
      });
    } else if (type === 'cannon') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.14);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.17);
    } else if (type === 'bosshit') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + 0.22);
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'laser') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1200, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.28);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.31);
    } else if (type === 'overdrive') {
      [261.6, 392, 523.25, 783.99].forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, now + i * 0.04);
        gain.gain.setValueAtTime(0.14, now + i * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.32);
        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(now + i * 0.04);
        osc.stop(now + i * 0.04 + 0.35);
      });
    } else if (type === 'crash') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(32, now + 0.35);
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.4);
    }
  }
}
