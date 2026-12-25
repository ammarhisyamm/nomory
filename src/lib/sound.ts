/**
 * Interface sounds, synthesised in the browser so there are no files to load.
 * They are short, quiet and tuned to one scale, and follow a single setting
 * that also covers vibration on phones that support it.
 */
export type SoundName =
  | "tap"
  | "tab"
  | "tick"
  | "open"
  | "close"
  | "swoosh"
  | "like"
  | "shutter"
  | "land"
  | "success"
  | "error"
  | "remove"
  | `note-${1 | 2 | 3 | 4 | 5}`;

const STORAGE_KEY = "nomory.sound";
const SCALE = [523.25, 587.33, 659.25, 783.99, 880];

const VIBRATION: Partial<Record<SoundName, number | number[]>> = {
  tap: 6,
  tab: 8,
  tick: 5,
  open: 10,
  like: [8, 30, 14],
  land: 18,
  error: [20, 50, 20],
};

let context: AudioContext | null = null;
let output: GainNode | null = null;

export function isSoundOn() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    // Private mode: the choice lasts until the page closes.
  }
}

function getOutput() {
  if (!context) {
    // Mix with music that is already playing instead of stopping it (Safari).
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "ambient";
    context = new AudioContext({ latencyHint: "interactive" });
    output = context.createGain();
    output.gain.value = 0.8;
    const soften = context.createBiquadFilter();
    soften.type = "lowpass";
    soften.frequency.value = 5200;
    output.connect(soften).connect(context.destination);
  }
  return { context, output: output! };
}

/** A soft mallet: a sine that may glide, with a quick attack and a round tail. */
function tone(from: number, to: number, length: number, volume: number, delay = 0) {
  const { context, output } = getOutput();
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(to, start + length * 0.7);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  oscillator.connect(gain).connect(output);
  oscillator.start(start);
  oscillator.stop(start + length + 0.02);
}

function note(frequency: number, volume = 0.16, delay = 0) {
  tone(frequency, frequency, 0.34, volume, delay);
  tone(frequency * 4, frequency * 4, 0.07, volume * 0.22, delay);
}

/** Paper moving through air: filtered noise that sweeps past. */
function air(from: number, to: number, length: number, volume: number, delay = 0) {
  const { context, output } = getOutput();
  const start = context.currentTime + delay;
  const buffer = context.createBuffer(1, context.sampleRate * length, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = buffer;
  const band = context.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 0.9;
  band.frequency.setValueAtTime(from, start);
  band.frequency.exponentialRampToValueAtTime(to, start + length);
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + length * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  source.connect(band).connect(gain).connect(output);
  source.start(start);
}

const VOICES: Record<Exclude<SoundName, `note-${number}`>, () => void> = {
  tap: () => tone(640, 400, 0.06, 0.2),
  tab: () => tone(820, 620, 0.08, 0.2),
  tick: () => tone(1500, 1150, 0.026, 0.14),
  open: () => {
    tone(420, 720, 0.13, 0.2);
    air(700, 1900, 0.16, 0.08);
  },
  close: () => tone(680, 420, 0.11, 0.18),
  swoosh: () => air(600, 2600, 0.24, 0.3),
  like: () => {
    tone(380, 700, 0.1, 0.15);
    note(SCALE[4]!, 0.11, 0.07);
  },
  shutter: () => {
    air(2600, 1800, 0.035, 0.22);
    air(1700, 1100, 0.05, 0.2, 0.07);
  },
  land: () => {
    tone(240, 130, 0.14, 0.26);
    note(SCALE[2]!, 0.1, 0.03);
  },
  success: () => [0, 2, 4].forEach((step, i) => note(SCALE[step]!, 0.12, i * 0.075)),
  error: () => {
    tone(260, 220, 0.13, 0.18);
    tone(220, 180, 0.17, 0.18, 0.12);
  },
  remove: () => {
    tone(420, 170, 0.18, 0.16);
    air(1800, 500, 0.2, 0.06);
  },
};

export function playSound(name: SoundName) {
  if (typeof window === "undefined" || document.hidden || !isSoundOn()) return;
  if (navigator.userActivation?.hasBeenActive === false) return;
  try {
    const pattern = VIBRATION[name] ?? (name.startsWith("note-") ? 7 : undefined);
    if (pattern !== undefined) navigator.vibrate?.(pattern);

    const voice = () =>
      name.startsWith("note-")
        ? note(SCALE[Number(name.slice(5)) - 1]!)
        : VOICES[name as keyof typeof VOICES]();
    const { context } = getOutput();
    if (context.state === "running") voice();
    else {
      // The first tap wakes the audio up. If that takes a while, stay silent.
      const asked = performance.now();
      void context.resume().then(() => {
        if (performance.now() - asked < 150) voice();
      });
    }
  } catch {
    // No audio on this device: the interface works the same without it.
  }
}
