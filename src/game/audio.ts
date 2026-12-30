import type { JumpscareKind, RoomZone, SurfaceType } from './types';

export type MusicState = 'menu' | 'explore' | 'tension' | 'chase' | 'victory' | 'silent';

export interface SpatialStepOptions {
  x: number;
  y: number;
  z: number;
  surface: SurfaceType;
  mode: 'patrol' | 'investigate' | 'chase' | 'spider' | 'boss';
  occluded: boolean;
  isKitchen?: boolean;
}

// D-Minor haunting music-box lullaby theme (16 bars in 3/4 feel, 32 steps @ 0.42s = ~13.4s phrase; 4 phrases = ~53.7s full loop)
const STEP_DUR = 0.42;
const LULLABY_MOTIF: Array<number | null> = [
  // Phrase A: iconic haunting descending minor lullaby (D5 - F5 - E5 - C#5 - D5 - A4)
  587.33, null, 698.46, null, 659.25, 554.37, 587.33, null,
  440.00, null, 523.25, null, 466.16, null, 440.00, null,
  // Phrase B: uneasy rising tension
  587.33, null, 698.46, null, 880.00, null, 783.99, 698.46,
  659.25, null, 554.37, null, 587.33, null, null, null,
  // Phrase C: fragile upper register echo
  880.00, null, 932.33, null, 880.00, 698.46, 659.25, null,
  587.33, null, 523.25, null, 466.16, null, 440.00, null,
  // Phrase D: dark turnaround back into D5
  466.16, null, 587.33, null, 554.37, null, 440.00, null,
  493.88, null, 554.37, null, 587.33, null, null, null,
];

const VICTORY_MOTIF: Array<number | null> = [
  293.66, 369.99, 440.0, 587.33, null, 554.37, 440.0, null,
  392.0, 493.88, 587.33, 739.99, null, 659.25, 587.33, null,
];

const BASS_PROGRESSION = [
  73.42, // D2
  58.27, // Bb1
  49.00, // G1
  55.00, // A1
];

const CHOIR_FREQS: Record<MusicState, [number, number, number]> = {
  menu: [146.83, 220.0, 261.63],
  explore: [146.83, 207.65, 293.66],
  tension: [155.56, 207.65, 311.13],
  chase: [138.59, 146.83, 220.0],
  victory: [146.83, 220.0, 369.99],
  silent: [146.83, 220.0, 293.66],
};

export class HorrorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private worldMuffleFilter: BiquadFilterNode | null = null;

  // Dedicated mixing buses calibrated for mobile speakers (-14 LUFS feel)
  private musicBusGain: GainNode | null = null; // -6dB relative to SFX
  private musicDuckGain: GainNode | null = null; // automatic -10dB ducking
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private playerFootstepGain: GainNode | null = null; // +3dB bus
  private grannyFootstepGain: GainNode | null = null; // +4dB bus
  private heartbeatGain: GainNode | null = null;

  // Continuous BGM layers
  private droneOscA: OscillatorNode | null = null;
  private droneOscB: OscillatorNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private droneGain: GainNode | null = null;
  private padOscA: OscillatorNode | null = null;
  private padOscB: OscillatorNode | null = null;
  private padOscC: OscillatorNode | null = null;
  private padFilter: BiquadFilterNode | null = null;
  private padGain: GainNode | null = null;
  private crackleSource: AudioBufferSourceNode | null = null;
  private crackleGain: GainNode | null = null;

  // Pre-baked multi-variation AudioBuffer banks (zero missing files / instant playback)
  private noiseBuffer: AudioBuffer | null = null;
  private playerSteps: Record<SurfaceType, AudioBuffer[]> = {
    wood: [],
    tile: [],
    concrete: [],
    metal: [],
    dirt: [],
    water: [],
    dock: [],
  };
  private grannySteps: Record<SurfaceType, AudioBuffer[]> = {
    wood: [],
    tile: [],
    concrete: [],
    metal: [],
    dirt: [],
    water: [],
    dock: [],
  };
  private spiderSteps: AudioBuffer[] = [];
  private bossStomps: AudioBuffer[] = [];
  private lastSampleIdx: Record<string, number> = {};

  private unlocked = false;
  private muted = false;
  private hidingMuffled = false;
  private masterVolume = 0.92;
  private musicEnabled = true;

  private currentMusicState: MusicState = 'silent';
  private motifStep = 0;
  private motifTimer = 0;
  private percTimer = 0;
  private percBeat = 0;
  private whisperTimer = 0;
  private heartbeatTimer = 0;
  private ambientEventTimer = 0;
  private breathTimer = 0;
  private duckReleaseAt = 0;
  private kitchenClatterCooldown = 0;

  public unlock() {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master Bus Limiter calibrated for mobile speakers (-14 LUFS feel, peak -1dB)
      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -9.5;
      this.limiter.knee.value = 5;
      this.limiter.ratio.value = 14;
      this.limiter.attack.value = 0.002;
      this.limiter.release.value = 0.14;
      this.limiter.connect(this.ctx.destination);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.masterVolume * 2.55;
      this.masterGain.connect(this.limiter);

      // World muffle low-pass filter (drops to ~340Hz when hiding under Bed / inside Almira)
      this.worldMuffleFilter = this.ctx.createBiquadFilter();
      this.worldMuffleFilter.type = 'lowpass';
      this.worldMuffleFilter.frequency.value = 18000;
      this.worldMuffleFilter.Q.value = 0.7;
      this.worldMuffleFilter.connect(this.masterGain);

      // Music Bus (-6dB under SFX = ~0.50 relative to 1.0 SFX) with automatic Ducking node
      this.musicDuckGain = this.ctx.createGain();
      this.musicDuckGain.gain.value = 1.0;
      this.musicDuckGain.connect(this.masterGain);

      this.musicBusGain = this.ctx.createGain();
      this.musicBusGain.gain.value = this.musicEnabled ? 0.50 : 0;
      this.musicBusGain.connect(this.musicDuckGain);

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = 0.42;
      this.ambienceGain.connect(this.worldMuffleFilter);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 1.05;
      this.sfxGain.connect(this.worldMuffleFilter);

      // Player Footstep Bus (+3dB)
      this.playerFootstepGain = this.ctx.createGain();
      this.playerFootstepGain.gain.value = 1.42;
      this.playerFootstepGain.connect(this.masterGain);

      // Granny Spatial 3D Footstep Bus (+4dB, occluded by hiding muffle & per-step wall filter)
      this.grannyFootstepGain = this.ctx.createGain();
      this.grannyFootstepGain.gain.value = 1.58;
      this.grannyFootstepGain.connect(this.worldMuffleFilter);

      // Heartbeat bypasses muffle filter so it thumps inside Almira / under Bed
      this.heartbeatGain = this.ctx.createGain();
      this.heartbeatGain.gain.value = 1.05;
      this.heartbeatGain.connect(this.masterGain);

      // Shared white noise buffer
      const sr = this.ctx.sampleRate;
      const len = sr * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Pre-synthesize realistic multi-variation footstep banks
      this.buildFootstepBanks(sr);

      // Continuous Music Layers (Cello/Sub-Bass Drone + Bowed Choir Pad + Vinyl Crackle)
      this.droneFilter = this.ctx.createBiquadFilter();
      this.droneFilter.type = 'lowpass';
      this.droneFilter.frequency.value = 240;
      this.droneFilter.Q.value = 1.4;
      this.droneGain = this.ctx.createGain();
      this.droneGain.gain.value = 0.001;
      this.droneFilter.connect(this.droneGain);
      this.droneGain.connect(this.musicBusGain);

      this.droneOscA = this.ctx.createOscillator();
      this.droneOscA.type = 'sawtooth';
      this.droneOscA.frequency.value = 73.42; // D2 warm cello
      this.droneOscA.connect(this.droneFilter);
      this.droneOscA.start();

      this.droneOscB = this.ctx.createOscillator();
      this.droneOscB.type = 'triangle';
      this.droneOscB.frequency.value = 36.71; // D1 deep sub-bass
      this.droneOscB.connect(this.droneFilter);
      this.droneOscB.start();

      // Bowed-metal / ghostly choir pad (3 detuned oscillators through formant bandpass)
      this.padFilter = this.ctx.createBiquadFilter();
      this.padFilter.type = 'bandpass';
      this.padFilter.frequency.value = 540;
      this.padFilter.Q.value = 2.1;
      this.padGain = this.ctx.createGain();
      this.padGain.gain.value = 0.001;
      this.padFilter.connect(this.padGain);
      this.padGain.connect(this.musicBusGain);

      this.padOscA = this.ctx.createOscillator();
      this.padOscA.type = 'sawtooth';
      this.padOscA.frequency.value = 146.83;
      this.padOscA.connect(this.padFilter);
      this.padOscA.start();

      this.padOscB = this.ctx.createOscillator();
      this.padOscB.type = 'triangle';
      this.padOscB.frequency.value = 220.0;
      this.padOscB.connect(this.padFilter);
      this.padOscB.start();

      this.padOscC = this.ctx.createOscillator();
      this.padOscC.type = 'sine';
      this.padOscC.frequency.value = 261.63;
      this.padOscC.connect(this.padFilter);
      this.padOscC.start();

      // Subtle haunted vinyl/tape crackle loop
      const crkLen = sr * 3;
      const crkBuf = this.ctx.createBuffer(1, crkLen, sr);
      const cd = crkBuf.getChannelData(0);
      for (let i = 0; i < crkLen; i++) {
        const hiss = (Math.random() * 2 - 1) * 0.014;
        const pop = Math.random() < 0.00045 ? (Math.random() * 2 - 1) * 0.24 : 0;
        cd[i] = hiss + pop;
      }
      this.crackleSource = this.ctx.createBufferSource();
      this.crackleSource.buffer = crkBuf;
      this.crackleSource.loop = true;
      const crkFilter = this.ctx.createBiquadFilter();
      crkFilter.type = 'bandpass';
      crkFilter.frequency.value = 2100;
      crkFilter.Q.value = 0.9;
      this.crackleGain = this.ctx.createGain();
      this.crackleGain.gain.value = 0.22;
      this.crackleSource.connect(crkFilter);
      crkFilter.connect(this.crackleGain);
      this.crackleGain.connect(this.musicBusGain);
      this.crackleSource.start();

      this.unlocked = true;
      if (this.currentMusicState !== 'silent') {
        this.applyMusicStateEnvelopes(this.currentMusicState);
      }
    } catch {
      // Audio unavailable in headless environment
    }
  }

  private buildFootstepBanks(sr: number) {
    if (!this.ctx) return;
    const surfaces: SurfaceType[] = ['wood', 'tile', 'concrete', 'metal', 'dirt', 'water', 'dock'];
    for (const s of surfaces) {
      this.playerSteps[s] = [];
      this.grannySteps[s] = [];
      for (let v = 0; v < 4; v++) {
        this.playerSteps[s].push(this.synthSurfaceStep(sr, s, false, v));
        this.grannySteps[s].push(this.synthSurfaceStep(sr, s, true, v));
      }
    }
    this.spiderSteps = [];
    for (let v = 0; v < 4; v++) {
      this.spiderSteps.push(this.synthSpiderCrawl(sr, v));
    }
    this.bossStomps = [];
    for (let v = 0; v < 3; v++) {
      this.bossStomps.push(this.synthBossStomp(sr, v));
    }
  }

  private synthSurfaceStep(sr: number, surface: SurfaceType, isGranny: boolean, variant: number): AudioBuffer {
    const dur = surface === 'water' ? 0.34 : surface === 'dock' ? 0.26 : isGranny ? 0.32 : 0.22;
    const len = Math.floor(sr * dur);
    const buf = this.ctx!.createBuffer(1, len, sr);
    const out = buf.getChannelData(0);

    const vOff = (variant - 1.5) * 0.08;
    const weight = isGranny ? 1.25 : 0.9;
    let lpState = 0;
    let bpState = 0;

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const noise = Math.random() * 2 - 1;
      let sample = 0;

      if (surface === 'wood' || surface === 'dock') {
        const thudFreq = (surface === 'dock' ? 88 : 112) * (1 + vOff) * (isGranny ? 0.78 : 1.0);
        const body = Math.sin(2 * Math.PI * (thudFreq - t * 180) * t) * Math.exp(-t * (isGranny ? 18 : 26));
        const resFreq = (surface === 'dock' ? 215 : 295) * (1 - vOff);
        const hollow = Math.sin(2 * Math.PI * resFreq * t) * Math.exp(-t * 32) * 0.42;
        lpState += (noise - lpState) * 0.14;
        const grit = lpState * Math.exp(-t * 28) * 0.55;
        // Limp drag tail on Granny wood steps
        const drag = isGranny && t > 0.06 ? lpState * Math.exp(-(t - 0.06) * 14) * 0.35 : 0;
        // Subtle plank creak on one variant
        const creak = variant === 2 && t > 0.04 ? Math.sin(2 * Math.PI * (190 - t * 160) * t) * Math.exp(-(t - 0.04) * 14) * 0.18 : 0;
        sample = (body * 0.85 + hollow + grit + drag + creak) * weight;
      } else if (surface === 'tile') {
        const clickF = (1650 + variant * 180) * (isGranny ? 0.85 : 1.0);
        const click = Math.sin(2 * Math.PI * clickF * t) * Math.exp(-t * 95) * 0.52;
        const heel = Math.sin(2 * Math.PI * (180 + variant * 18) * t) * Math.exp(-t * 48) * 0.55;
        lpState += (noise - lpState) * 0.42;
        const tap = (noise - lpState) * Math.exp(-t * 68) * 0.48;
        sample = (click + heel + tap) * weight;
      } else if (surface === 'concrete') {
        const thud = Math.sin(2 * Math.PI * (96 - t * 140) * t) * Math.exp(-t * 30) * 0.65;
        lpState += (noise - lpState) * 0.24;
        const scrape = (lpState) * Math.exp(-t * (isGranny ? 14 : 24)) * 0.62;
        sample = (thud + scrape) * weight;
      } else if (surface === 'metal') {
        const clang1 = Math.sin(2 * Math.PI * (420 + variant * 28) * t) * Math.exp(-t * 18) * 0.42;
        const clang2 = Math.sin(2 * Math.PI * (1140 - variant * 40) * t) * Math.exp(-t * 28) * 0.34;
        const clang3 = Math.sin(2 * Math.PI * (1860 + variant * 55) * t) * Math.exp(-t * 42) * 0.22;
        const thud = Math.sin(2 * Math.PI * 115 * t) * Math.exp(-t * 34) * 0.5;
        sample = (clang1 + clang2 + clang3 + thud) * weight;
      } else if (surface === 'water') {
        // Wet sewer puddle splash & squelch
        const env = Math.sin(Math.min(1, t / 0.025) * (Math.PI / 2)) * Math.exp(-t * 8.5);
        lpState += (noise - lpState) * 0.28;
        bpState += (lpState - bpState) * 0.09;
        const splash = (lpState - bpState) * env * 1.15;
        const bubble = Math.sin(2 * Math.PI * (520 + t * 1900 + variant * 80) * t) * Math.exp(-t * 24) * 0.28;
        const sub = Math.sin(2 * Math.PI * 82 * t) * Math.exp(-t * 18) * 0.36;
        sample = (splash + bubble + sub) * weight;
      } else {
        // Soil / gravel / yard crunch
        const grain = Math.sin(2 * Math.PI * (48 + variant * 9) * t) > -0.25 ? 1 : 0.35;
        lpState += (noise - lpState) * 0.32;
        const crunch = lpState * grain * Math.exp(-t * 19) * 0.92;
        const thud = Math.sin(2 * Math.PI * 76 * t) * Math.exp(-t * 28) * 0.45;
        sample = (crunch + thud) * weight;
      }

      out[i] = Math.max(-0.98, Math.min(0.98, sample));
    }
    return buf;
  }

  private synthSpiderCrawl(sr: number, variant: number): AudioBuffer {
    const dur = 0.2;
    const len = Math.floor(sr * dur);
    const buf = this.ctx!.createBuffer(1, len, sr);
    const out = buf.getChannelData(0);
    const clicks = [0, 0.036 + variant * 0.004, 0.082, 0.128];
    let lp = 0;

    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const n = Math.random() * 2 - 1;
      lp += (n - lp) * 0.35;
      let sample = 0;
      for (let c = 0; c < clicks.length; c++) {
        const dt = t - clicks[c];
        if (dt >= 0 && dt < 0.04) {
          const f = 1480 + c * 220 + variant * 90;
          sample += Math.sin(2 * Math.PI * f * dt) * Math.exp(-dt * 140) * 0.55;
          sample += (n - lp) * Math.exp(-dt * 110) * 0.45;
        }
      }
      // Wet sludgy micro-tap underneath
      sample += lp * Math.exp(-t * 18) * 0.22;
      out[i] = Math.max(-0.98, Math.min(0.98, sample));
    }
    return buf;
  }

  private synthBossStomp(sr: number, variant: number): AudioBuffer {
    const dur = 0.48;
    const len = Math.floor(sr * dur);
    const buf = this.ctx!.createBuffer(1, len, sr);
    const out = buf.getChannelData(0);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const n = Math.random() * 2 - 1;
      lp += (n - lp) * 0.08;
      const sub = Math.sin(2 * Math.PI * (64 + variant * 5 - t * 90) * t) * Math.exp(-t * 7.5) * 0.95;
      const impact = Math.sin(2 * Math.PI * (140 - t * 220) * t) * Math.exp(-t * 18) * 0.65;
      const rattle = lp * Math.exp(-t * 11) * 0.72;
      out[i] = Math.max(-0.98, Math.min(0.98, sub + impact + rattle));
    }
    return buf;
  }

  private pickNoRepeat(arr: AudioBuffer[], key: string): AudioBuffer | null {
    if (!arr.length) return null;
    if (arr.length === 1) return arr[0];
    const prev = this.lastSampleIdx[key] ?? -1;
    let idx = Math.floor(Math.random() * arr.length);
    if (idx === prev) idx = (idx + 1 + Math.floor(Math.random() * (arr.length - 1))) % arr.length;
    this.lastSampleIdx[key] = idx;
    return arr[idx];
  }

  public updateListener(
    pos: { x: number; y: number; z: number },
    fwd: { x: number; y: number; z: number },
    up: { x: number; y: number; z: number },
  ) {
    if (!this.ctx || !this.unlocked) return;
    if (
      !Number.isFinite(pos.x) ||
      !Number.isFinite(pos.y) ||
      !Number.isFinite(pos.z) ||
      !Number.isFinite(fwd.x) ||
      !Number.isFinite(fwd.y) ||
      !Number.isFinite(fwd.z)
    ) {
      return;
    }
    try {
      const l = this.ctx.listener;
      const t = this.ctx.currentTime;
      if (l.positionX && l.forwardX && l.upX) {
        l.positionX.setValueAtTime(pos.x, t);
        l.positionY.setValueAtTime(pos.y, t);
        l.positionZ.setValueAtTime(pos.z, t);
        l.forwardX.setValueAtTime(fwd.x, t);
        l.forwardY.setValueAtTime(fwd.y, t);
        l.forwardZ.setValueAtTime(fwd.z, t);
        l.upX.setValueAtTime(up.x, t);
        l.upY.setValueAtTime(up.y, t);
        l.upZ.setValueAtTime(up.z, t);
      } else {
        const legacy = l as unknown as {
          setPosition?: (x: number, y: number, z: number) => void;
          setOrientation?: (fx: number, fy: number, fz: number, ux: number, uy: number, uz: number) => void;
        };
        legacy.setPosition?.(pos.x, pos.y, pos.z);
        legacy.setOrientation?.(fwd.x, fwd.y, fwd.z, up.x, up.y, up.z);
      }
    } catch {
      // ignore unsupported listener API in WebView
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.masterVolume * 2.55, this.ctx.currentTime, 0.05);
    }
  }

  public setVolume(vol: number) {
    this.masterVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume * 2.55, this.ctx.currentTime, 0.05);
    }
  }

  public setHidingMuffle(hidden: boolean) {
    this.hidingMuffled = hidden;
    if (this.worldMuffleFilter && this.ctx) {
      this.worldMuffleFilter.frequency.setTargetAtTime(hidden ? 340 : 18000, this.ctx.currentTime, 0.14);
    }
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (this.musicBusGain && this.ctx) {
      this.musicBusGain.gain.setTargetAtTime(enabled ? 0.50 : 0, this.ctx.currentTime, 0.18);
    }
  }

  // Smoothly duck music bus by ~-10dB during jumpscares, shotgun blasts, spirit rescue cutscenes
  public duckMusic(durationSec = 1.6, amount = 0.31) {
    if (!this.ctx || !this.musicDuckGain) return;
    const t = this.ctx.currentTime;
    this.duckReleaseAt = Math.max(this.duckReleaseAt, t + durationSec);
    this.musicDuckGain.gain.cancelScheduledValues(t);
    this.musicDuckGain.gain.setTargetAtTime(amount, t, 0.04);
  }

  public setMusicState(state: MusicState) {
    if (this.currentMusicState === state) return;
    this.currentMusicState = state;
    if (state === 'victory') this.motifStep = 0;
    if (this.ctx && this.unlocked) {
      this.applyMusicStateEnvelopes(state);
    }
  }

  private applyMusicStateEnvelopes(state: MusicState) {
    if (!this.ctx || !this.droneGain || !this.droneFilter || !this.padGain || !this.padFilter || !this.crackleGain) return;
    const t = this.ctx.currentTime;
    const chord = CHOIR_FREQS[state];
    this.padOscA?.frequency.setTargetAtTime(chord[0], t, 0.55);
    this.padOscB?.frequency.setTargetAtTime(chord[1], t, 0.55);
    this.padOscC?.frequency.setTargetAtTime(chord[2], t, 0.55);

    if (state === 'silent') {
      this.droneGain.gain.setTargetAtTime(0, t, 0.25);
      this.padGain.gain.setTargetAtTime(0, t, 0.25);
      this.crackleGain.gain.setTargetAtTime(0, t, 0.25);
    } else if (state === 'menu') {
      this.droneFilter.frequency.setTargetAtTime(220, t, 0.5);
      this.droneGain.gain.setTargetAtTime(0.24, t, 0.45);
      this.padFilter.frequency.setTargetAtTime(480, t, 0.6);
      this.padGain.gain.setTargetAtTime(0.085, t, 0.6);
      this.crackleGain.gain.setTargetAtTime(0.24, t, 0.5);
    } else if (state === 'explore') {
      this.droneFilter.frequency.setTargetAtTime(190, t, 0.6);
      this.droneGain.gain.setTargetAtTime(0.18, t, 0.5);
      this.padFilter.frequency.setTargetAtTime(440, t, 0.7);
      this.padGain.gain.setTargetAtTime(0.06, t, 0.6);
      this.crackleGain.gain.setTargetAtTime(0.2, t, 0.5);
    } else if (state === 'tension') {
      this.droneFilter.frequency.setTargetAtTime(310, t, 0.35);
      this.droneGain.gain.setTargetAtTime(0.26, t, 0.3);
      this.padFilter.frequency.setTargetAtTime(760, t, 0.4);
      this.padGain.gain.setTargetAtTime(0.14, t, 0.35);
      this.crackleGain.gain.setTargetAtTime(0.28, t, 0.4);
    } else if (state === 'chase') {
      this.droneFilter.frequency.setTargetAtTime(520, t, 0.16);
      this.droneGain.gain.setTargetAtTime(0.36, t, 0.14);
      this.padFilter.frequency.setTargetAtTime(1180, t, 0.2);
      this.padGain.gain.setTargetAtTime(0.18, t, 0.18);
      this.crackleGain.gain.setTargetAtTime(0.16, t, 0.2);
    } else if (state === 'victory') {
      this.droneFilter.frequency.setTargetAtTime(280, t, 0.8);
      this.droneGain.gain.setTargetAtTime(0.14, t, 0.6);
      this.padFilter.frequency.setTargetAtTime(920, t, 0.7);
      this.padGain.gain.setTargetAtTime(0.12, t, 0.5);
      this.crackleGain.gain.setTargetAtTime(0.08, t, 0.5);
    }
  }

  public update(dt: number, zone: RoomZone, threatLevel: number, isPlaying: boolean) {
    if (!this.unlocked || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime;

    if (this.kitchenClatterCooldown > 0) this.kitchenClatterCooldown -= dt;

    // Smooth recovery from automatic -10dB ducking
    if (this.musicDuckGain && t >= this.duckReleaseAt) {
      this.musicDuckGain.gain.setTargetAtTime(1.0, t, 0.45);
    }

    // Drive composed adaptive Horror BGM theme sequencer
    if (this.musicEnabled && this.currentMusicState !== 'silent') {
      const stateSpeed =
        this.currentMusicState === 'chase'
          ? 0.52
          : this.currentMusicState === 'tension'
            ? 0.86
            : this.currentMusicState === 'victory'
              ? 1.15
              : this.currentMusicState === 'menu'
                ? 1.08
                : 1.0;

      this.motifTimer -= dt;
      if (this.motifTimer <= 0) {
        if (this.currentMusicState === 'victory') {
          const note = VICTORY_MOTIF[this.motifStep % VICTORY_MOTIF.length];
          if (note) this.playCelestaNote(note, 0.19, 2.2);
          this.motifStep = (this.motifStep + 1) % VICTORY_MOTIF.length;
        } else {
          const idx = this.motifStep % LULLABY_MOTIF.length;
          const barIdx = Math.floor(idx / 16) % BASS_PROGRESSION.length;
          const bassF = BASS_PROGRESSION[barIdx];
          if (idx % 16 === 0 && this.droneOscA && this.droneOscB) {
            const mult = this.currentMusicState === 'chase' ? 0.943 : 1.0; // tense detune in chase
            this.droneOscA.frequency.setTargetAtTime(bassF * mult, t, 0.4);
            this.droneOscB.frequency.setTargetAtTime(bassF * 0.5 * mult, t, 0.4);
          }

          const note = LULLABY_MOTIF[idx];
          if (note) {
            const detune = this.currentMusicState === 'tension' || this.currentMusicState === 'chase' ? 0.985 : 1.0;
            const vol =
              this.currentMusicState === 'menu'
                ? 0.21
                : this.currentMusicState === 'explore'
                  ? 0.17
                  : this.currentMusicState === 'tension'
                    ? 0.14
                    : 0.13;
            this.playCelestaNote(note * detune, vol, this.currentMusicState === 'chase' ? 0.95 : 1.75);
          }
          // Subtle antique clock tick in menu & explore
          if ((this.currentMusicState === 'menu' || this.currentMusicState === 'explore') && idx % 2 === 0) {
            this.playClockTick(idx % 4 === 0 ? 0.055 : 0.036);
          }
          this.motifStep = (this.motifStep + 1) % LULLABY_MOTIF.length;
        }
        this.motifTimer = STEP_DUR * stateSpeed;
      }

      // Tension / Chase percussion + urgent sawing strings + ghostly whisper swells
      if (this.currentMusicState === 'chase' || this.currentMusicState === 'tension') {
        this.percTimer -= dt;
        if (this.percTimer <= 0) {
          if (this.currentMusicState === 'chase') {
            this.playChasePercussion(this.percBeat);
            if (this.percBeat % 4 === 0) {
              this.playSawingStrings(this.percBeat % 8 === 0 ? 146.83 : 155.56, 0.16);
            }
            this.percTimer = 0.21;
          } else {
            this.playTensionPulse(0.16 + threatLevel * 0.14);
            this.percTimer = 0.58 - threatLevel * 0.18;
          }
          this.percBeat = (this.percBeat + 1) % 16;
        }

        this.whisperTimer -= dt;
        if (this.whisperTimer <= 0) {
          this.playGhostlyWhisper(this.currentMusicState === 'chase' ? 0.16 : 0.11);
          this.whisperTimer = this.currentMusicState === 'chase' ? 2.4 : 4.2;
        }
      }
    }

    // Heartbeat scaling with proximity OR tense breathing when hiding
    if (isPlaying && (threatLevel > 0.18 || this.hidingMuffled)) {
      this.heartbeatTimer -= dt;
      if (this.heartbeatTimer <= 0) {
        const intensity = this.hidingMuffled ? Math.max(0.36, 0.24 + threatLevel * 0.5) : 0.22 + threatLevel * 0.48;
        this.playHeartbeat(intensity);
        this.heartbeatTimer = Math.max(0.32, 0.98 - threatLevel * 0.62);
      }
    }

    // Audible Granny breathing / sobbing when close
    if (isPlaying && threatLevel > 0.35) {
      this.breathTimer -= dt;
      if (this.breathTimer <= 0) {
        this.playGrannyBreath(0.22 + threatLevel * 0.38);
        this.breathTimer = 1.9 + Math.random() * 1.2;
      }
    }

    // Room-wise ambient horror events
    if (isPlaying) {
      this.ambientEventTimer -= dt;
      if (this.ambientEventTimer <= 0) {
        if (zone === 'Sewer Tunnel' || zone === 'Bathroom') {
          this.playWaterDrip();
          this.ambientEventTimer = 1.6 + Math.random() * 2.4;
        } else if (zone === 'Boiler Room') {
          this.playSteamHiss();
          this.ambientEventTimer = 2.8 + Math.random() * 2.4;
        } else if (zone === 'Backyard & Dock') {
          this.playWindGust();
          this.ambientEventTimer = 3.2 + Math.random() * 2.8;
        } else {
          this.playFloorCreak(0.22);
          this.ambientEventTimer = 3.5 + Math.random() * 4.2;
        }
      }
    }
  }

  // Metallic bell / music-box celesta voice with second harmonic chime
  private playCelestaNote(freq: number, volume: number, duration: number) {
    if (!this.ctx || !this.musicBusGain) return;
    const t = this.ctx.currentTime;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const g2 = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t);
    osc1.frequency.exponentialRampToValueAtTime(freq * 0.992, t + duration);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 3.004, t); // music-box tine metallic overtone
    g2.gain.setValueAtTime(0.18, t);
    g2.gain.exponentialRampToValueAtTime(0.001, t + Math.min(0.42, duration * 0.35));

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc1.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(this.musicBusGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + duration + 0.05);
    osc2.stop(t + Math.min(0.5, duration) + 0.05);
  }

  private playClockTick(vol: number) {
    if (!this.ctx || !this.musicBusGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1650, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.025);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
    osc.connect(g);
    g.connect(this.musicBusGain);
    osc.start(t);
    osc.stop(t + 0.038);
  }

  private playTensionPulse(vol: number) {
    if (!this.ctx || !this.musicBusGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.24);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(g);
    g.connect(this.musicBusGain);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  private playChasePercussion(beat: number) {
    if (!this.ctx || !this.musicBusGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    // Heavy taiko/sub kick on even beats
    if (beat % 2 === 0) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(beat % 4 === 0 ? 124 : 98, t);
      osc.frequency.exponentialRampToValueAtTime(36, t + 0.16);
      g.gain.setValueAtTime(beat % 4 === 0 ? 0.38 : 0.24, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g);
      g.connect(this.musicBusGain);
      osc.start(t);
      osc.stop(t + 0.2);
    }
    // Metallic snare/ratchet scrape on offbeats
    if (beat % 4 === 2 || beat % 8 === 7) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = beat % 8 === 7 ? 2400 : 1450;
      f.Q.value = 3.2;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.16, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      src.connect(f);
      f.connect(ng);
      ng.connect(this.musicBusGain);
      src.start(t);
      src.stop(t + 0.1);
    }
  }

  private playSawingStrings(freq: number, vol: number) {
    if (!this.ctx || !this.musicBusGain) return;
    const t = this.ctx.currentTime;
    [freq, freq * 1.06].forEach((fVal) => {
      const osc = this.ctx!.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(fVal, t);
      const filter = this.ctx!.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(680, t);
      filter.frequency.linearRampToValueAtTime(1420, t + 0.32);
      filter.Q.value = 2.4;
      const g = this.ctx!.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(vol * 0.5, t + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.musicBusGain!);
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  private playGhostlyWhisper(vol: number) {
    if (!this.ctx || !this.musicBusGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(780, t);
    f.frequency.linearRampToValueAtTime(1280, t + 0.55);
    f.frequency.linearRampToValueAtTime(640, t + 1.4);
    f.Q.value = 5.5;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.35);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.5);
    src.connect(f);
    f.connect(g);
    g.connect(this.musicBusGain);
    src.start(t);
    src.stop(t + 1.55);
  }

  private playHeartbeat(volume: number) {
    if (!this.ctx || !this.heartbeatGain) return;
    const t = this.ctx.currentTime;
    [0, 0.18].forEach((delay, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 74 : 56, t + delay);
      osc.frequency.exponentialRampToValueAtTime(28, t + delay + 0.14);
      g.gain.setValueAtTime(volume * (idx === 0 ? 1 : 0.72), t + delay);
      g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.16);
      osc.connect(g);
      g.connect(this.heartbeatGain!);
      osc.start(t + delay);
      osc.stop(t + delay + 0.18);
    });
  }

  // Player first-person surface-aware footstep (+3dB bus, 4 randomized variations, ±8% pitch)
  public playPlayerFootstep(surface: SurfaceType, volume = 0.65) {
    if (!this.ctx || !this.playerFootstepGain) return;
    const buf = this.pickNoRepeat(this.playerSteps[surface], `p_${surface}`);
    if (!buf) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 0.92 + Math.random() * 0.16;

    const g = this.ctx.createGain();
    g.gain.value = volume * (0.92 + Math.random() * 0.16);

    src.connect(g);
    g.connect(this.playerFootstepGain);
    src.start(t);

    if ((surface === 'wood' || surface === 'dock') && Math.random() < 0.22) {
      this.playFloorCreak(Math.min(0.28, volume * 0.34));
    }
  }

  // Heavy landing / bed dismount thud
  public playLandingThud(surface: SurfaceType, intensity = 0.85) {
    this.playPlayerFootstep(surface, Math.min(1.15, intensity * 1.15));
    if (!this.ctx || !this.playerFootstepGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(98, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.16);
    g.gain.setValueAtTime(0.45 * intensity, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g);
    g.connect(this.playerFootstepGain);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  // Granny / Spider / Boss 3D Spatial Footstep (+4dB bus, Inverse Distance max 30m, unit 5m, Wall Occlusion LP Filter)
  public playGrannyFootstep3D(opts: SpatialStepOptions) {
    if (!this.ctx || !this.grannyFootstepGain) return;
    const buf =
      opts.mode === 'boss'
        ? this.pickNoRepeat(this.bossStomps, 'g_boss')
        : opts.mode === 'spider'
          ? this.pickNoRepeat(this.spiderSteps, 'g_spider')
          : this.pickNoRepeat(this.grannySteps[opts.surface], `g_${opts.surface}`);
    if (!buf) return;

    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const pitchBase =
      opts.mode === 'boss' ? 0.86 : opts.mode === 'chase' ? 1.08 : opts.mode === 'spider' ? 1.02 : 0.96;
    src.playbackRate.value = pitchBase * (0.92 + Math.random() * 0.16);

    const occFilter = this.ctx.createBiquadFilter();
    occFilter.type = 'lowpass';
    occFilter.frequency.value = opts.occluded ? 640 : 14500;
    occFilter.Q.value = opts.occluded ? 1.1 : 0.5;

    const panner = this.ctx.createPanner();
    panner.panningModel = 'equalpower';
    panner.distanceModel = 'inverse';
    panner.refDistance = 5.0;
    panner.maxDistance = 30.0;
    panner.rolloffFactor = 1.0;
    if (panner.positionX) {
      panner.positionX.setValueAtTime(opts.x, t);
      panner.positionY.setValueAtTime(opts.y + 0.2, t);
      panner.positionZ.setValueAtTime(opts.z, t);
    } else {
      panner.setPosition(opts.x, opts.y + 0.2, opts.z);
    }

    const volScale =
      opts.mode === 'boss'
        ? 1.15
        : opts.mode === 'chase'
          ? 0.98
          : opts.mode === 'spider'
            ? 0.72
            : opts.mode === 'investigate'
              ? 0.82
              : 0.68;

    const g = this.ctx.createGain();
    g.gain.value = volScale * (opts.occluded ? 0.82 : 1.0) * (0.92 + Math.random() * 0.16);

    src.connect(occFilter);
    occFilter.connect(g);
    g.connect(panner);
    panner.connect(this.grannyFootstepGain);
    src.start(t);

    // Subtle kitchen pan clatter or floor creak as Granny stalks through rooms
    if (opts.mode !== 'spider' && Math.random() < (opts.mode === 'chase' ? 0.28 : 0.16)) {
      if (opts.isKitchen && this.kitchenClatterCooldown <= 0) {
        this.kitchenClatterCooldown = 4.5;
        this.playKitchenClatter3D(opts.x, opts.y + 1.0, opts.z, opts.occluded);
      } else if (opts.surface === 'wood' || opts.surface === 'dock') {
        this.playFloorCreak(0.24);
      }
    }
  }

  private playKitchenClatter3D(x: number, y: number, z: number, occluded: boolean) {
    if (!this.ctx || !this.grannyFootstepGain) return;
    const t = this.ctx.currentTime;
    const panner = this.ctx.createPanner();
    panner.distanceModel = 'inverse';
    panner.refDistance = 5.0;
    panner.maxDistance = 26.0;
    if (panner.positionX) {
      panner.positionX.setValueAtTime(x, t);
      panner.positionY.setValueAtTime(y, t);
      panner.positionZ.setValueAtTime(z, t);
    } else {
      panner.setPosition(x, y, z);
    }
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = occluded ? 900 : 8000;
    f.connect(panner);
    panner.connect(this.grannyFootstepGain);

    [0, 0.08, 0.17].forEach((d, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880 + idx * 290 + Math.random() * 180, t + d);
      osc.frequency.exponentialRampToValueAtTime(340, t + d + 0.14);
      g.gain.setValueAtTime(0.16, t + d);
      g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.16);
      osc.connect(g);
      g.connect(f);
      osc.start(t + d);
      osc.stop(t + d + 0.18);
    });
  }

  public playGrannyBreath(volume = 0.28) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(420, t);
    f.frequency.linearRampToValueAtTime(680, t + 0.35);
    f.frequency.linearRampToValueAtTime(320, t + 0.85);
    f.Q.value = 3.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.28);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.92);
  }

  // Legacy helper kept for compatibility
  public playFootstep(surface: SurfaceType, volume = 0.35) {
    this.playPlayerFootstep(surface, volume);
  }

  public playFloorCreak(vol = 0.22) {
    if (!this.ctx || !this.ambienceGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140 + Math.random() * 60, t);
    osc.frequency.exponentialRampToValueAtTime(75, t + 0.35);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 320;
    f.Q.value = 5;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(f);
    f.connect(g);
    g.connect(this.ambienceGain);
    osc.start(t);
    osc.stop(t + 0.42);
  }

  private playWaterDrip() {
    if (!this.ctx || !this.ambienceGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    const base = 900 + Math.random() * 550;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(base * 1.9, t + 0.065);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g);
    g.connect(this.ambienceGain);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  private playSteamHiss() {
    if (!this.ctx || !this.ambienceGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 2600;
    f.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.22, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
    src.connect(f);
    f.connect(g);
    g.connect(this.ambienceGain);
    src.start(t);
    src.stop(t + 0.78);
  }

  private playWindGust() {
    if (!this.ctx || !this.ambienceGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(180, t);
    f.frequency.linearRampToValueAtTime(480, t + 1.0);
    f.frequency.linearRampToValueAtTime(150, t + 2.2);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.26, t + 0.9);
    g.gain.exponentialRampToValueAtTime(0.001, t + 2.3);
    src.connect(f);
    f.connect(g);
    g.connect(this.ambienceGain);
    src.start(t);
    src.stop(t + 2.4);
  }

  public playShotgunBlast() {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    this.duckMusic(1.5, 0.28);
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, t);
    filter.frequency.exponentialRampToValueAtTime(120, t + 0.6);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.95, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.7);

    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.35);
    og.gain.setValueAtTime(0.85, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    osc.connect(og);
    og.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.4);

    setTimeout(() => this.playUiClick(580, 0.22), 360);
    setTimeout(() => this.playUiClick(720, 0.25), 490);
  }

  public playDryFire() {
    this.playUiClick(980, 0.25);
  }

  public playReload() {
    this.playUiClick(420, 0.32);
    setTimeout(() => this.playUiClick(620, 0.32), 180);
    setTimeout(() => this.playUiClick(820, 0.36), 340);
  }

  public playPepperSpray() {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, t);
    g.gain.linearRampToValueAtTime(0.45, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.68);
  }

  public playFlashlightClick() {
    this.playUiClick(1250, 0.28);
  }

  public playPickup() {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.09);
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  public playUnlock() {
    this.playUiClick(360, 0.34);
    setTimeout(() => this.playUiClick(540, 0.36), 120);
    setTimeout(() => this.playUiClick(780, 0.32), 260);
  }

  public playGrannyStun() {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.55);
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 600;
    g.gain.setValueAtTime(0.38, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    osc.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.62);
  }

  public playSpiderClick() {
    if (!this.ctx || !this.sfxGain) return;
    for (let i = 0; i < 4; i++) {
      setTimeout(() => this.playUiClick(1450 + Math.random() * 450, 0.18), i * 55);
    }
  }

  public playDoorOpen(isMetal = false) {
    this.playUiClick(isMetal ? 980 : 640, 0.42);
    setTimeout(() => {
      if (isMetal) {
        this.playUiClick(280, 0.46);
      } else {
        this.playFloorCreak(0.55);
      }
    }, 110);
    setTimeout(() => this.playUiClick(95, 0.5), 540);
  }

  public playDrawerSlide(isMetal = false) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(isMetal ? 920 : 340, t);
    f.frequency.linearRampToValueAtTime(isMetal ? 1280 : 480, t + 0.25);
    f.Q.value = isMetal ? 4.5 : 2.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.01, t);
    g.gain.linearRampToValueAtTime(0.42, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
    src.stop(t + 0.45);
    this.playUiClick(isMetal ? 720 : 280, 0.32);
  }

  public playAlmiraCreak(opening = true) {
    this.playUiClick(opening ? 520 : 320, 0.35);
    setTimeout(() => this.playFloorCreak(opening ? 0.48 : 0.4), 70);
    if (!opening) {
      setTimeout(() => this.playUiClick(140, 0.46), 340);
    }
  }

  public playHidingEnter() {
    this.playUiClick(180, 0.34);
    this.playFloorCreak(0.32);
  }

  public playJumpscare(kind: JumpscareKind) {
    if (!this.ctx || !this.sfxGain || !this.noiseBuffer) return;
    this.duckMusic(2.8, 0.22); // Heavy ducking during fatal jumpscare
    const t = this.ctx.currentTime;

    if (kind === 'door_grab') {
      this.playUiClick(78, 0.85);
    }

    const freqs =
      kind === 'eye'
        ? [880, 932, 1320]
        : kind === 'teeth'
          ? [640, 710, 1020]
          : kind === 'spider'
            ? [1180, 1340, 1780]
            : kind === 'door_grab'
              ? [720, 815, 1140]
              : [520, 622, 880];

    freqs.forEach((fVal) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(fVal, t);
      osc.frequency.exponentialRampToValueAtTime(fVal * 0.42, t + 0.95);
      g.gain.setValueAtTime(0.32, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 1.15);
    });

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = kind === 'bat' ? 'lowpass' : 'bandpass';
    filter.frequency.value = kind === 'bat' ? 900 : 1600;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.85, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
    noise.connect(filter);
    filter.connect(ng);
    ng.connect(this.sfxGain);
    noise.start(t);
    noise.stop(t + 0.9);

    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(110, t);
    sub.frequency.exponentialRampToValueAtTime(24, t + 0.75);
    sg.gain.setValueAtTime(0.9, t);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
    sub.connect(sg);
    sg.connect(this.sfxGain);
    sub.start(t);
    sub.stop(t + 0.85);
  }

  public playVictory() {
    if (!this.ctx || !this.sfxGain) return;
    this.duckMusic(2.6, 0.31);
    const t = this.ctx.currentTime;
    [220, 277.18, 329.63, 440].forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.001, t + i * 0.14);
      g.gain.linearRampToValueAtTime(0.22, t + i * 0.14 + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.14 + 1.8);
      osc.connect(g);
      g.connect(this.sfxGain!);
      osc.start(t + i * 0.14);
      osc.stop(t + i * 0.14 + 1.9);
    });
  }

  public playUiClick(freq = 190, vol = 0.25) {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.45), t + 0.06);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  public dispose() {
    try {
      this.droneOscA?.stop();
      this.droneOscB?.stop();
      this.padOscA?.stop();
      this.padOscB?.stop();
      this.padOscC?.stop();
      this.crackleSource?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.unlocked = false;
    this.ctx = null;
  }
}
