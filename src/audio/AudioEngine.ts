import type { House, ReactiveLevels } from "../types.ts";
import { resolveAssetUrl } from "../data/houses.ts";
import { computeReactiveLevels } from "./levels.ts";
import { ProceduralVoice, createFileVoice } from "./ProceduralVoice.ts";

interface Voice {
  output: GainNode;
  start(): void;
  stop(): void;
}

const CROSSFADE_SECONDS = 2;
const OUTSIDE_VOLUME = 0.16;
const MUSIC_VOLUME = 0.72;

export class AudioEngine {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private ambienceBus: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private frequencyData: Uint8Array = new Uint8Array(0);
  private currentVoice: Voice | null = null;
  private currentHouseId: string | null = null;
  private transitionId = 0;
  private muted = false;
  private readonly bufferCache = new Map<string, Promise<AudioBuffer>>();
  private ambienceStarted = false;

  async unlock(): Promise<void> {
    if (!this.context) {
      const AudioContextClass = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) {
        throw new Error("Este navegador no soporta Web Audio API");
      }
      this.context = new AudioContextClass();
      this.buildGraph(this.context);
      this.startAmbience(this.context);
    }
    if (this.context.state === "suspended") {
      await this.context.resume();
    }
  }

  async enterHouse(house: House): Promise<void> {
    await this.unlock();
    const context = this.requireContext();
    const transition = ++this.transitionId;
    this.stopCurrentVoice();
    const voice = await this.createVoice(context, house);
    if (transition !== this.transitionId) {
      voice.stop();
      return;
    }
    this.currentVoice = voice;
    this.currentHouseId = house.id;
    voice.start();
    this.ramp(this.requireMusicBus().gain, MUSIC_VOLUME, CROSSFADE_SECONDS);
    this.ramp(this.requireAmbienceBus().gain, 0, CROSSFADE_SECONDS);
  }

  exitHouse(): void {
    if (!this.context) {
      return;
    }
    const transition = ++this.transitionId;
    const voice = this.currentVoice;
    this.currentHouseId = null;
    this.ramp(this.requireMusicBus().gain, 0, CROSSFADE_SECONDS);
    this.ramp(this.requireAmbienceBus().gain, OUTSIDE_VOLUME, CROSSFADE_SECONDS);
    if (voice) {
      window.setTimeout(() => {
        if (transition === this.transitionId) {
          voice.stop();
          if (this.currentVoice === voice) {
            this.currentVoice = null;
          }
        }
      }, CROSSFADE_SECONDS * 1000);
    }
  }

  setOutside(): void {
    if (!this.context) {
      return;
    }
    this.transitionId += 1;
    this.stopCurrentVoice();
    this.currentHouseId = null;
    this.ramp(this.requireMusicBus().gain, 0, 0.08);
    this.ramp(this.requireAmbienceBus().gain, OUTSIDE_VOLUME, 0.08);
  }

  getLevels(): ReactiveLevels {
    if (!this.analyser || !this.currentVoice) {
      return { bass: 0, mid: 0, treble: 0 };
    }
    this.analyser.getByteFrequencyData(this.frequencyData);
    return computeReactiveLevels(this.frequencyData);
  }

  getCurrentHouseId(): string | null {
    return this.currentHouseId;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.master && this.context) {
      this.ramp(this.master.gain, this.muted ? 0 : 0.72, 0.08);
    }
    return this.muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private buildGraph(context: AudioContext): void {
    this.master = context.createGain();
    this.master.gain.value = this.muted ? 0 : 0.72;
    this.master.connect(context.destination);
    this.musicBus = context.createGain();
    this.musicBus.gain.value = 0;
    this.ambienceBus = context.createGain();
    this.ambienceBus.gain.value = OUTSIDE_VOLUME;
    this.analyser = context.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.78;
    this.frequencyData = new Uint8Array(this.analyser.frequencyBinCount);
    this.musicBus.connect(this.analyser);
    this.analyser.connect(this.master);
    this.ambienceBus.connect(this.master);
  }

  private startAmbience(context: AudioContext): void {
    if (this.ambienceStarted || !this.ambienceBus) {
      return;
    }
    this.ambienceStarted = true;
    const length = context.sampleRate * 4;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const channel = buffer.getChannelData(0);
    let last = 0;
    for (let index = 0; index < length; index += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.985 + white * 0.015;
      channel[index] = last * 3.2;
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const windGain = context.createGain();
    const lfo = context.createOscillator();
    const lfoGain = context.createGain();
    source.buffer = buffer;
    source.loop = true;
    filter.type = "lowpass";
    filter.frequency.value = 620;
    windGain.gain.value = 0.32;
    lfo.frequency.value = 0.09;
    lfoGain.gain.value = 0.1;
    lfo.connect(lfoGain);
    lfoGain.connect(windGain.gain);
    source.connect(filter);
    filter.connect(windGain);
    windGain.connect(this.ambienceBus);
    source.start();
    lfo.start();
  }

  private async createVoice(context: AudioContext, house: House): Promise<Voice> {
    if (house.audio.tipo === "procedural") {
      return new ProceduralVoice(context, this.requireMusicBus(), house.audio);
    }
    let pending = this.bufferCache.get(house.id);
    if (!pending) {
      pending = fetch(resolveAssetUrl(house.audio.url))
        .then((response) => {
          if (!response.ok) {
            throw new Error(`No se pudo cargar el audio de ${house.nombreTrack} (${response.status})`);
          }
          return response.arrayBuffer();
        })
        .then((data) => context.decodeAudioData(data));
      this.bufferCache.set(house.id, pending);
      pending.catch(() => this.bufferCache.delete(house.id));
    }
    const buffer = await pending;
    return createFileVoice(context, this.requireMusicBus(), buffer);
  }

  private stopCurrentVoice(): void {
    if (this.currentVoice) {
      this.currentVoice.stop();
      this.currentVoice = null;
    }
    this.currentHouseId = null;
  }

  private ramp(parameter: AudioParam, value: number, seconds: number): void {
    if (!this.context) {
      return;
    }
    const now = this.context.currentTime;
    parameter.cancelScheduledValues(now);
    parameter.setValueAtTime(parameter.value, now);
    parameter.linearRampToValueAtTime(value, now + seconds);
  }

  private requireContext(): AudioContext {
    if (!this.context) {
      throw new Error("AudioContext no inicializado");
    }
    return this.context;
  }

  private requireMusicBus(): GainNode {
    if (!this.musicBus) {
      throw new Error("Bus de música no inicializado");
    }
    return this.musicBus;
  }

  private requireAmbienceBus(): GainNode {
    if (!this.ambienceBus) {
      throw new Error("Bus de ambiente no inicializado");
    }
    return this.ambienceBus;
  }
}
