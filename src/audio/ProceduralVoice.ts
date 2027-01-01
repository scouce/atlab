import type { AudioAsset } from "../types.ts";
import { midiToFrequency, seededRandom } from "../game/math.ts";

interface Voice {
  output: GainNode;
  start(): void;
  stop(): void;
}

type ProceduralOptions = Extract<AudioAsset, { tipo: "procedural" }>;

export class ProceduralVoice implements Voice {
  readonly output: GainNode;
  private readonly context: AudioContext;
  private readonly options: ProceduralOptions;
  private readonly random: () => number;
  private readonly melody: number[];
  private readonly activeSources = new Set<AudioScheduledSourceNode>();
  private readonly delay: DelayNode;
  private timer: number | null = null;
  private nextNoteTime = 0;
  private step = 0;
  private noiseBuffer: AudioBuffer | null = null;

  constructor(context: AudioContext, destination: AudioNode, options: ProceduralOptions) {
    this.context = context;
    this.options = options;
    this.random = seededRandom(options.semilla);
    this.melody = Array.from({ length: 16 }, () => Math.floor(this.random() * options.scale.length));
    this.output = context.createGain();
    this.output.gain.value = 0.52;
    this.output.connect(destination);
    this.delay = context.createDelay(1);
    this.delay.delayTime.value = 0.28;
    const feedback = context.createGain();
    feedback.gain.value = 0.22;
    const wet = context.createGain();
    wet.gain.value = 0.18;
    this.delay.connect(feedback);
    feedback.connect(this.delay);
    this.delay.connect(wet);
    wet.connect(this.output);
  }

  start(): void {
    if (this.timer !== null) {
      return;
    }
    this.nextNoteTime = this.context.currentTime + 0.06;
    this.timer = window.setInterval(() => this.schedule(), 80);
    this.schedule();
  }

  stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    for (const source of this.activeSources) {
      try {
        source.stop();
      } catch {
        continue;
      }
    }
    this.activeSources.clear();
    this.output.disconnect();
    this.delay.disconnect();
  }

  private schedule(): void {
    const stepDuration = 60 / this.options.bpm / 2;
    while (this.nextNoteTime < this.context.currentTime + 0.28) {
      const step = this.step % 16;
      const chordIndex = Math.floor(step / 4) % 4;
      if (step % 4 === 0) {
        const chordRoot = this.options.root + this.options.scale[chordIndex % this.options.scale.length];
        this.note(midiToFrequency(chordRoot - 12), this.nextNoteTime, stepDuration * 3.8, "sine", 0.12);
        this.note(midiToFrequency(chordRoot), this.nextNoteTime, stepDuration * 3.5, "triangle", 0.035);
        this.note(midiToFrequency(chordRoot + this.options.scale[2 % this.options.scale.length]), this.nextNoteTime, stepDuration * 3.5, "sine", 0.025);
      }
      if (step % 2 === 0 || this.melody[step] % 2 === 0) {
        const scaleIndex = this.melody[step];
        const octave = step % 8 === 6 ? 24 : 12;
        const note = this.options.root + this.options.scale[scaleIndex] + octave;
        this.note(midiToFrequency(note), this.nextNoteTime, stepDuration * 1.7, "triangle", 0.075, true);
      }
      if (step % 2 === 1) {
        this.hat(this.nextNoteTime, step % 4 === 3 ? 0.018 : 0.01);
      }
      this.nextNoteTime += stepDuration;
      this.step += 1;
    }
  }

  private note(frequency: number, time: number, duration: number, type: OscillatorType, volume: number, echo = false): void {
    const oscillator = this.context.createOscillator();
    const envelope = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, time);
    envelope.gain.setValueAtTime(0.0001, time);
    envelope.gain.exponentialRampToValueAtTime(volume, time + 0.025);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    oscillator.connect(envelope);
    envelope.connect(this.output);
    if (echo) {
      envelope.connect(this.delay);
    }
    oscillator.start(time);
    oscillator.stop(time + duration + 0.03);
    this.track(oscillator);
  }

  private hat(time: number, volume: number): void {
    if (!this.noiseBuffer) {
      this.noiseBuffer = this.context.createBuffer(1, this.context.sampleRate * 0.08, this.context.sampleRate);
      const channel = this.noiseBuffer.getChannelData(0);
      for (let index = 0; index < channel.length; index += 1) {
        channel[index] = this.random() * 2 - 1;
      }
    }
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const envelope = this.context.createGain();
    source.buffer = this.noiseBuffer;
    filter.type = "highpass";
    filter.frequency.value = 3200;
    envelope.gain.setValueAtTime(volume * 2.4, time);
    envelope.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(this.output);
    source.start(time);
    source.stop(time + 0.11);
    this.track(source);
  }

  private track(source: AudioScheduledSourceNode): void {
    this.activeSources.add(source);
    source.onended = () => this.activeSources.delete(source);
  }
}

export interface FileVoice extends Voice {}

export function createFileVoice(context: AudioContext, destination: AudioNode, buffer: AudioBuffer): FileVoice {
  const output = context.createGain();
  const source = context.createBufferSource();
  output.gain.value = 0.72;
  source.buffer = buffer;
  source.loop = true;
  source.connect(output);
  output.connect(destination);
  return {
    output,
    start: () => source.start(),
    stop: () => {
      try {
        source.stop();
      } catch {
        return;
      } finally {
        output.disconnect();
      }
    },
  };
}
