export type BgmMode = 'lofi' | 'energetic';

class CyberLabAudio {
  private ctx: AudioContext | null = null;
  private bgmEnabled = true;
  private sfxEnabled = true;
  private muted = false;
  private bgmVolume = 0.35;
  private sfxVolume = 0.7;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmMode: BgmMode = 'lofi';
  private unlocked = false;
  private examHallActive = false;
  private examHallTimer: number | null = null;
  private examHallStep = 0;

  public setExamHallAmbient(active: boolean): void {
    this.examHallActive = active;
    if (!active) {
      this.stopExamHallLoop();
    } else if (this.unlocked && !this.muted && this.examHallTimer === null) {
      this.startExamHallLoop();
    }
  }

  private startExamHallLoop(): void {
    if (this.examHallTimer !== null) return;
    this.examHallStep = 0;
    this.examHallTimer = window.setInterval(() => {
      if (!this.examHallActive || this.muted || !this.sfxEnabled || !this.ctx || this.ctx.state !== 'running') {
        return;
      }
      const now = this.ctx.currentTime;
      const vol = Math.max(0.02, this.sfxVolume * 0.14);

      // Subtle mechanical exam hall clock tick every 1.0s (alternating tick/tock pitch)
      const tickOsc = this.ctx.createOscillator();
      const tickGain = this.ctx.createGain();
      tickOsc.type = 'triangle';
      const freq = this.examHallStep % 2 === 0 ? 1180 : 940;
      tickOsc.frequency.setValueAtTime(freq, now);
      tickOsc.frequency.exponentialRampToValueAtTime(220, now + 0.022);
      tickGain.gain.setValueAtTime(0.0001, now);
      tickGain.gain.linearRampToValueAtTime(vol * 0.75, now + 0.003);
      tickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      tickOsc.connect(tickGain);
      tickGain.connect(this.ctx.destination);
      tickOsc.start(now);
      tickOsc.stop(now + 0.032);

      // Subtle pencil-scratching ambient bursts every ~3 seconds
      if (this.examHallStep % 3 === 1) {
        const dur = 0.14;
        const bufLen = Math.floor(this.ctx.sampleRate * dur);
        const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) {
          const env = Math.sin((Math.PI * i) / bufLen);
          ch[i] = (Math.random() * 2 - 1) * env * 0.45;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2600 + (this.examHallStep % 4) * 350, now + 0.12);
        bp.Q.setValueAtTime(3.2, now + 0.12);
        const pGain = this.ctx.createGain();
        pGain.gain.setValueAtTime(vol * 0.55, now + 0.12);
        src.connect(bp);
        bp.connect(pGain);
        pGain.connect(this.ctx.destination);
        src.start(now + 0.12);
      }

      this.examHallStep++;
    }, 1000);
  }

  private stopExamHallLoop(): void {
    if (this.examHallTimer !== null) {
      window.clearInterval(this.examHallTimer);
      this.examHallTimer = null;
    }
  }

  public configure(opts: {
    bgmEnabled: boolean;
    sfxEnabled: boolean;
    bgmVolume: number;
    sfxVolume: number;
    muted?: boolean;
  }): void {
    this.bgmEnabled = opts.bgmEnabled;
    this.sfxEnabled = opts.sfxEnabled;
    this.bgmVolume = opts.bgmVolume;
    this.sfxVolume = opts.sfxVolume;
    if (typeof opts.muted === 'boolean') {
      this.muted = opts.muted;
    }
    if (!this.bgmEnabled || this.muted) {
      this.stopBgmLoop();
    } else if (this.unlocked && this.bgmTimer === null) {
      this.startBgmLoop();
    }
    if (this.muted) {
      this.stopExamHallLoop();
    } else if (this.examHallActive && this.unlocked && this.examHallTimer === null) {
      this.startExamHallLoop();
    }
  }

  public getBgmMode(): BgmMode {
    return this.bgmMode;
  }

  public setBgmMode(mode: BgmMode): void {
    if (this.bgmMode === mode) return;
    this.bgmMode = mode;
    this.bgmStep = 0;
    if (this.bgmTimer !== null) {
      this.stopBgmLoop();
      if (this.bgmEnabled && !this.muted && this.unlocked) {
        this.startBgmLoop();
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(m: boolean): void {
    this.muted = m;
    if (this.muted) {
      this.stopBgmLoop();
      this.stopExamHallLoop();
    } else {
      if (this.bgmEnabled && this.unlocked && this.bgmTimer === null) {
        this.startBgmLoop();
      }
      if (this.examHallActive && this.unlocked && this.examHallTimer === null) {
        this.startExamHallLoop();
      }
    }
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    if (this.bgmEnabled && !this.muted && this.bgmTimer === null) {
      this.startBgmLoop();
    }
    if (this.examHallActive && !this.muted && this.examHallTimer === null) {
      this.startExamHallLoop();
    }
  }

  private startBgmLoop(): void {
    if (this.bgmTimer !== null) return;

    if (this.bgmMode === 'energetic') {
      // Energetic synthwave / boss battle & time-attack beat (175ms 16th-note feel)
      const lead = [
        440.0, 523.25, 659.25, 523.25,
        587.33, 659.25, 783.99, 659.25,
        392.0, 493.88, 587.33, 659.25,
        349.23, 440.0, 523.25, 587.33,
      ];
      const bass = [110.0, 110.0, 146.83, 146.83, 98.0, 98.0, 87.31, 98.0];

      const tickEnergetic = () => {
        if (!this.bgmEnabled || this.muted || !this.ctx || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const idx = this.bgmStep % lead.length;
        const vol = this.bgmVolume * 0.12;

        // Crisp synth lead
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1600, now);
        osc.frequency.setValueAtTime(lead[idx], now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(vol * 0.72, now + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.16);

        // Driving bass on every 2nd step
        if (idx % 2 === 0) {
          const bFreq = bass[Math.floor(idx / 2) % bass.length];
          const bOsc = this.ctx.createOscillator();
          const bGain = this.ctx.createGain();
          bOsc.type = 'square';
          const bFilt = this.ctx.createBiquadFilter();
          bFilt.type = 'lowpass';
          bFilt.frequency.setValueAtTime(420, now);
          bOsc.frequency.setValueAtTime(bFreq, now);
          bGain.gain.setValueAtTime(0.0001, now);
          bGain.gain.linearRampToValueAtTime(vol * 0.85, now + 0.015);
          bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
          bOsc.connect(bFilt);
          bFilt.connect(bGain);
          bGain.connect(this.ctx.destination);
          bOsc.start(now);
          bOsc.stop(now + 0.26);
        }

        // Kick pulse on beats 0, 4, 8, 12
        if (idx % 4 === 0) {
          const kOsc = this.ctx.createOscillator();
          const kGain = this.ctx.createGain();
          kOsc.type = 'sine';
          kOsc.frequency.setValueAtTime(130, now);
          kOsc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
          kGain.gain.setValueAtTime(vol * 1.15, now);
          kGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
          kOsc.connect(kGain);
          kGain.connect(this.ctx.destination);
          kOsc.start(now);
          kOsc.stop(now + 0.12);
        }

        this.bgmStep++;
      };

      this.bgmTimer = window.setInterval(tickEnergetic, 175);
      return;
    }

    // Calm lo-fi ambient study loop (420ms gentle pulse)
    const notes = [
      293.66, 349.23, 440.0, 523.25,
      349.23, 440.0, 523.25, 659.25,
      261.63, 329.63, 392.0, 493.88,
      233.08, 293.66, 349.23, 440.0,
    ];
    const bass = [146.83, 174.61, 130.81, 116.54];

    const tickLofi = () => {
      if (!this.bgmEnabled || this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const idx = this.bgmStep % notes.length;
      const freq = notes[idx];
      const vol = this.bgmVolume * 0.11;

      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(920, now);
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);

      if (idx % 4 === 0) {
        const bFreq = bass[Math.floor(idx / 4) % bass.length];
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bFreq, now);
        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.linearRampToValueAtTime(vol * 0.85, now + 0.1);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
        bOsc.connect(bGain);
        bGain.connect(this.ctx.destination);
        bOsc.start(now);
        bOsc.stop(now + 1.6);
      }

      this.bgmStep++;
    };

    this.bgmTimer = window.setInterval(tickLofi, 420);
  }

  private stopBgmLoop(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainScale: number,
    delay = 0
  ): void {
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    const peak = Math.max(0.001, this.sfxVolume * gainScale);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.unlock();
    this.playTone(820, 1120, 0.045, 'sine', 0.14);
  }

  public playTick(): void {
    this.unlock();
    this.playTone(560, 620, 0.032, 'triangle', 0.1);
  }

  public playDrop(): void {
    this.unlock();
    this.playTone(460, 1280, 0.075, 'sine', 0.2);
    this.playTone(980, 1520, 0.045, 'triangle', 0.1, 0.03);
  }

  public playBubble(): void {
    this.unlock();
    this.playTone(320, 640, 0.07, 'sine', 0.13, 0);
    this.playTone(480, 880, 0.08, 'sine', 0.13, 0.06);
    this.playTone(620, 1080, 0.07, 'sine', 0.11, 0.13);
  }

  public playLaunch(): void {
    this.unlock();
    this.playTone(180, 58, 0.18, 'sawtooth', 0.22);
    this.playTone(260, 740, 0.16, 'triangle', 0.16, 0.02);
  }

  public playSpark(): void {
    this.unlock();
    if (!this.sfxEnabled || this.muted || !this.ctx) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, now);
    filter.Q.setValueAtTime(1.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(this.sfxVolume * 0.36, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);

    this.playTone(155, 48, 0.24, 'sawtooth', 0.22);
  }

  public playTargetHit(): void {
    this.unlock();
    this.playTone(523.25, 523.25, 0.12, 'triangle', 0.22, 0);
    this.playTone(659.25, 659.25, 0.12, 'triangle', 0.22, 0.08);
    this.playTone(1046.5, 1046.5, 0.26, 'sine', 0.24, 0.16);
  }

  public playQuizCorrect(): void {
    this.unlock();
    this.playTone(587.33, 587.33, 0.1, 'sine', 0.22, 0);
    this.playTone(880.0, 880.0, 0.24, 'triangle', 0.24, 0.09);
  }

  public playQuizWrong(): void {
    this.unlock();
    this.playTone(240, 195, 0.14, 'sawtooth', 0.18, 0);
    this.playTone(185, 135, 0.24, 'sawtooth', 0.18, 0.12);
  }

  public playStageClear(): void {
    this.unlock();
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((f, i) => {
      this.playTone(f, f, i === 3 ? 0.42 : 0.12, 'triangle', 0.22, i * 0.09);
    });
  }
}

export const audio = new CyberLabAudio();
