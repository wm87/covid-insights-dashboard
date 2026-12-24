/** How the archive sounds on one day, all between 0 and 1. */
export interface SoundLevels {
  /** New cases in proportion to the highest wave. */
  readonly wave: number;
  /** Deaths in proportion to the worst week. */
  readonly loss: number;
  /** Whether time is passing. Otherwise only the quiet background stays. */
  readonly isMoving: boolean;
}

export interface Soundscape {
  readonly update: (levels: SoundLevels) => void;
  readonly stop: () => void;
}

/** A wide, open chord. The higher the wave, the more of its voices can be heard. */
const CHORD = [73.42, 110, 146.83, 174.61, 220, 329.63, 440];
/** Any of these notes fits the chord, so chance can choose. */
const BELLS = [587.33, 698.46, 783.99, 880, 1046.5, 1174.66, 1396.91, 1760];
const DEEP_NOTE = 55;
const LOUDNESS = 1.1;
const MOST_BELLS_PER_SECOND = 7;
/** Seconds until a change is mostly heard. Nothing should ever click or jump. */
const GLIDE = 0.6;
const ECHO_SECONDS = 4;

/** The echo of a large, soft room: noise that fades away. */
function createEcho(context: AudioContext): ConvolverNode {
  const length = context.sampleRate * ECHO_SECONDS;
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const samples = buffer.getChannelData(channel);
    for (let index = 0; index < length; index += 1) {
      samples[index] = (Math.random() * 2 - 1) * (1 - index / length) ** 3.2;
    }
  }
  return new ConvolverNode(context, { buffer });
}

/** Turns the archive into sound. Everything is made here, there is no recording to load. */
export function createSoundscape(): Soundscape {
  const context = new AudioContext();
  const master = new GainNode(context, { gain: 0 });
  const echo = createEcho(context);
  const dry = new GainNode(context, { gain: 0.6 });
  const wet = new GainNode(context, { gain: 0.8 });
  const filter = new BiquadFilterNode(context, { type: "lowpass", frequency: 240, Q: 0.4 });
  dry.connect(master);
  wet.connect(echo).connect(master);
  filter.connect(dry);
  filter.connect(wet);
  master
    .connect(new DynamicsCompressorNode(context, { threshold: -18, ratio: 5 }))
    .connect(context.destination);
  master.gain.setTargetAtTime(LOUDNESS, context.currentTime, 1.2);

  const voices = CHORD.map((frequency, index) => {
    const gain = new GainNode(context, { gain: 0 });
    gain.connect(filter);
    // Two slightly different tones per voice float against each other.
    for (const detune of [-5, 6]) {
      const tone = new OscillatorNode(context, { type: "triangle", frequency, detune });
      tone.connect(gain);
      tone.start();
    }
    return { gain, threshold: index / CHORD.length };
  });
  const deep = new GainNode(context, { gain: 0 });
  const deepTone = new OscillatorNode(context, { type: "sine", frequency: DEEP_NOTE });
  deepTone.connect(deep).connect(dry);
  deepTone.start();

  const ring = (loudness: number) => {
    const now = context.currentTime;
    const frequency = BELLS[Math.floor(Math.random() * BELLS.length)] ?? 880;
    const pan = new StereoPannerNode(context, { pan: Math.random() * 1.6 - 0.8 });
    pan.connect(wet);
    for (const [partial, share] of [
      [1, 1],
      [2.76, 0.22],
    ] as const) {
      const tone = new OscillatorNode(context, { frequency: frequency * partial });
      const gain = new GainNode(context, { gain: 0 });
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(loudness * share, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4 / partial);
      tone.connect(gain).connect(pan);
      tone.start(now);
      tone.stop(now + 2.5);
    }
  };

  let nextBell = 0;
  return {
    update({ wave, loss, isMoving }) {
      const now = context.currentTime;
      const presence = isMoving ? 1 : 0.35;
      for (const { gain, threshold } of voices) {
        const level = Math.min(1, Math.max(0, (wave - threshold * 0.8) * 4 + 0.25 - threshold));
        gain.gain.setTargetAtTime(level * 0.05 * presence, now, GLIDE);
      }
      filter.frequency.setTargetAtTime(240 + 2600 * wave * wave, now, GLIDE);
      deep.gain.setTargetAtTime(loss * 0.3 * presence, now, GLIDE);
      if (isMoving && wave > 0 && now >= nextBell) {
        ring(0.018 + 0.03 * wave);
        nextBell = now + (0.4 + Math.random()) / (0.6 + MOST_BELLS_PER_SECOND * wave);
      }
    },
    stop() {
      master.gain.setTargetAtTime(0, context.currentTime, 0.25);
      setTimeout(() => void context.close(), 1200);
    },
  };
}
