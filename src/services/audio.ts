import type { BgmTrackId, GameSettings } from '@/types/game';

interface TrackDef {
  tempo: number;
  pad: number[];
  arp: number[][];
  flute: number[];
}

const TRACKS: Record<BgmTrackId, TrackDef> = {
  courtyard: {
    tempo: 640,
    pad: [220, 261.63, 293.66, 220],
    arp: [
      [220, 261.63, 329.63, 440, 392, 329.63, 261.63, 329.63],
      [261.63, 329.63, 392, 523.25, 440, 392, 329.63, 392],
      [293.66, 329.63, 440, 587.33, 523.25, 440, 392, 329.63],
      [220, 293.66, 329.63, 440, 392, 329.63, 293.66, 261.63]
    ],
    flute: [
      0, 0, 523.25, 0, 587.33, 659.25, 0, 523.25,
      440, 0, 0, 392, 440, 0, 523.25, 0,
      587.33, 0, 659.25, 0, 783.99, 659.25, 587.33, 523.25,
      440, 0, 392, 329.63, 440, 0, 0, 0
    ]
  },
  moonlight: {
    tempo: 720,
    pad: [196, 220, 164.81, 196],
    arp: [
      [196, 246.94, 293.66, 392, 329.63, 293.66, 246.94, 293.66],
      [220, 261.63, 329.63, 440, 392, 329.63, 293.66, 329.63],
      [164.81, 196, 246.94, 329.63, 293.63, 246.94, 196, 246.94],
      [196, 246.94, 293.66, 392, 329.63, 293.66, 246.94, 220]
    ],
    flute: [
      0, 392, 0, 440, 493.88, 0, 587.33, 0,
      523.25, 0, 493.88, 440, 392, 0, 0, 0,
      0, 329.63, 0, 392, 440, 0, 493.88, 440,
      392, 0, 329.63, 293.66, 293.66, 0, 0, 0
    ]
  },
  palace: {
    tempo: 580,
    pad: [261.63, 293.66, 220, 196],
    arp: [
      [261.63, 329.63, 392, 523.25, 440, 392, 329.63, 392],
      [293.66, 392, 440, 587.33, 523.25, 440, 392, 440],
      [220, 261.63, 329.63, 440, 392, 329.63, 261.63, 329.63],
      [196, 261.63, 293.66, 392, 440, 392, 329.63, 293.66]
    ],
    flute: [
      523.25, 0, 587.33, 0, 659.25, 0, 783.99, 659.25,
      587.33, 0, 523.25, 440, 523.25, 0, 0, 0,
      440, 0, 523.25, 587.33, 659.25, 0, 587.33, 523.25,
      392, 0, 440, 523.25, 523.25, 0, 0, 0
    ]
  }
};

export type SfxKind = 'click' | 'reward' | 'drama' | 'warn' | 'advance' | 'dice';

class AncientAudioEngine {
  private ctx: AudioContext | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private step = 0;
  private settingsRef: GameSettings | null = null;

  bindSettings(settings: GameSettings) {
    this.settingsRef = settings;
  }

  private ensure(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 3;
      comp.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 2.4);
      const imp = this.ctx.createBuffer(2, len, sr);
      for (let ch = 0; ch < 2; ch++) {
        const d = imp.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const env = Math.pow(1 - i / len, 2.7);
          lp = lp * 0.72 + (Math.random() * 2 - 1) * 0.28;
          d[i] = lp * env * 0.45;
        }
      }
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = imp;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.42;
      this.reverbNode.connect(wet);
      wet.connect(comp);

      this.bgmGain.connect(comp);
      this.bgmGain.connect(this.reverbNode);
      this.sfxGain.connect(comp);
      this.sfxGain.connect(this.reverbNode);

      const nLen = Math.floor(sr * 0.6);
      this.noiseBuf = this.ctx.createBuffer(1, nLen, sr);
      const nd = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < nLen; i++) nd[i] = Math.random() * 2 - 1;

      this.syncVol();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  syncVol() {
    if (!this.ctx || !this.bgmGain || !this.sfxGain || !this.settingsRef) return;
    const t = this.ctx.currentTime;
    const v = this.settingsRef.bgmOn ? (this.settingsRef.bgmVol / 100) * 0.34 : 0;
    this.bgmGain.gain.setTargetAtTime(v, t, 0.08);
    this.sfxGain.gain.setTargetAtTime(this.settingsRef.soundOn ? 0.22 : 0, t, 0.05);
  }

  private playGuzheng(freq: number, dur = 2.1, vol = 0.24, delay = 0, panVal = 0) {
    const ctx = this.ensure();
    if (!ctx || !freq || !this.bgmGain) return;
    const t = ctx.currentTime + delay;
    const out = ctx.createGain();
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) {
      pan.pan.value = panVal;
      out.connect(pan);
      pan.connect(this.bgmGain);
    } else {
      out.connect(this.bgmGain);
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(4800, freq * 6.5), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.45), t + dur * 0.72);
    filter.connect(out);

    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    const o3 = ctx.createOscillator();
    o1.type = 'triangle';
    o2.type = 'sine';
    o3.type = 'sine';
    o1.frequency.setValueAtTime(freq, t);
    o2.frequency.setValueAtTime(freq * 2, t);
    o3.frequency.setValueAtTime(freq * 3, t);
    const g2 = ctx.createGain();
    g2.gain.value = 0.28;
    const g3 = ctx.createGain();
    g3.gain.value = 0.08;
    o1.connect(filter);
    o2.connect(g2);
    g2.connect(filter);
    o3.connect(g3);
    g3.connect(filter);

    if (this.noiseBuf) {
      const ns = ctx.createBufferSource();
      ns.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(3400, freq * 4.5);
      bp.Q.value = 2.2;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(vol * 0.35, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.022);
      ns.connect(bp);
      bp.connect(ng);
      ng.connect(out);
      ns.start(t);
      ns.stop(t + 0.03);
    }

    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(vol, t + 0.012);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    [o1, o2, o3].forEach((o) => {
      o.start(t);
      o.stop(t + dur + 0.05);
    });
  }

  private playDizi(freq: number, dur = 1.6, vol = 0.16, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || !freq || !this.bgmGain) return;
    const t = ctx.currentTime + delay;
    const out = ctx.createGain();
    const pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (pan) {
      pan.pan.value = 0.14;
      out.connect(pan);
      pan.connect(this.bgmGain);
    } else {
      out.connect(this.bgmGain);
    }

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2200;
    lp.connect(out);
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    osc.type = 'sine';
    harm.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 0.985, t);
    osc.frequency.exponentialRampToValueAtTime(freq, t + 0.12);
    harm.frequency.setValueAtTime(freq * 2, t);
    const hg = ctx.createGain();
    hg.gain.value = 0.09;

    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = 5.2;
    lfoG.gain.value = freq * 0.009;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);
    osc.connect(lp);
    harm.connect(hg);
    hg.connect(lp);

    const atk = Math.min(0.28, dur * 0.32);
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(vol, t + atk);
    out.gain.setValueAtTime(vol * 0.88, t + Math.max(atk, dur * 0.72));
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    [osc, harm, lfo].forEach((o) => {
      o.start(t);
      o.stop(t + dur + 0.05);
    });
  }

  private playWarmPad(rootFreq: number, dur = 4.6) {
    const ctx = this.ensure();
    if (!ctx || !rootFreq || !this.bgmGain) return;
    const t = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 620;
    const out = ctx.createGain();
    lp.connect(out);
    out.connect(this.bgmGain);
    [rootFreq, rootFreq * 1.5].forEach((f, idx) => {
      const o = ctx.createOscillator();
      o.type = idx === 0 ? 'sine' : 'triangle';
      o.frequency.setValueAtTime(f, t);
      const g = ctx.createGain();
      g.gain.value = idx === 0 ? 0.55 : 0.22;
      o.connect(g);
      g.connect(lp);
      o.start(t);
      o.stop(t + dur + 0.1);
    });
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(0.075, t + 1.2);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  }

  startBgm() {
    if (!this.settingsRef?.bgmOn) return;
    const ctx = this.ensure();
    if (!ctx) return;
    this.syncVol();
    if (this.timer) return;

    const runLoop = () => {
      if (!this.settingsRef?.bgmOn) {
        this.stopBgm();
        return;
      }
      const tr = TRACKS[this.settingsRef.bgmTrack] || TRACKS.courtyard;
      const s = this.step % 32;
      const bar = Math.floor(s / 8);
      const beat = s % 8;
      if (beat === 0) this.playWarmPad(tr.pad[bar], (tr.tempo * 8) / 1000);
      const arpNotes = tr.arp[bar];
      if (arpNotes[beat]) {
        this.playGuzheng(arpNotes[beat], 2.2, beat === 0 ? 0.24 : 0.16, 0, beat % 2 === 0 ? -0.18 : 0.12);
      }
      if (beat === 0 && bar % 2 === 0) this.playGuzheng(tr.pad[bar] * 2, 2.4, 0.11, 0.045, -0.25);
      const fNote = tr.flute[s];
      if (fNote) {
        let hold = 1;
        while (s + hold < 32 && tr.flute[s + hold] === 0 && hold < 4) hold++;
        this.playDizi(fNote, Math.min(2.6, (hold * tr.tempo) / 1000 * 0.95), 0.15, 0.03);
      }
      this.step++;
      this.timer = setTimeout(runLoop, tr.tempo);
    };
    runLoop();
  }

  stopBgm() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  restartBgm() {
    this.stopBgm();
    this.step = 0;
    if (this.settingsRef?.bgmOn) this.startBgm();
  }

  private playJadeChime(freq: number, dur = 0.32, vol = 0.28, delay = 0) {
    const ctx = this.ensure();
    if (!ctx || !this.sfxGain) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const over = ctx.createOscillator();
    const g = ctx.createGain();
    const og = ctx.createGain();
    osc.type = 'sine';
    over.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    over.frequency.setValueAtTime(freq * 2.756, t);
    og.gain.value = 0.14;
    osc.connect(g);
    over.connect(og);
    og.connect(g);
    g.connect(this.sfxGain);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.start(t);
    over.start(t);
    osc.stop(t + dur + 0.04);
    over.stop(t + dur + 0.04);
  }

  sfx(type: SfxKind = 'click') {
    if (!this.settingsRef?.soundOn) return;
    this.ensure();
    if (type === 'click') this.playJadeChime(587.33, 0.22, 0.22);
    else if (type === 'reward') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.playJadeChime(f, 0.55, 0.22, i * 0.07));
    } else if (type === 'drama' || type === 'warn') {
      this.playJadeChime(220, 0.65, 0.34, 0);
      this.playJadeChime(196, 0.72, 0.3, 0.14);
    } else if (type === 'advance') {
      [440, 523.25, 659.25].forEach((f, i) => this.playJadeChime(f, 0.45, 0.22, i * 0.08));
    } else if (type === 'dice') {
      [659.25, 783.99, 880, 1046.5].forEach((f, i) => this.playJadeChime(f, 0.16, 0.18, i * 0.05));
    }
  }
}

export const AudioEngine = new AncientAudioEngine();
