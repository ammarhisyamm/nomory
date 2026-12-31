/**
 * Small physics helpers for gestures, after Apple's "Designing Fluid
 * Interfaces": springs described by damping ratio and response, that start
 * from the value on screen and carry the finger's velocity, plus momentum
 * projection and rubber-banding.
 */

export type SpringOptions = {
  /** 1 settles without overshoot; lower bounces. Use < 1 only after a flick. */
  damping?: number;
  /** Roughly how many seconds it takes to get there. Not a duration. */
  response?: number;
};

/** Critically damped, for anything that wasn't thrown. */
export const SMOOTH: SpringOptions = { damping: 1, response: 0.34 };
/** A little bounce, only when a gesture carried momentum into it. */
export const FLICK: SpringOptions = { damping: 0.8, response: 0.32 };

export type SpringHandle = {
  /** Stops where it is and says where that is, so a new gesture can pick it up. */
  stop: () => { value: number; velocity: number };
};

export function prefersReducedMotion() {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Animates one number from `from` to `to`, starting at `velocity` (units per
 * second). Decompose 2D motion into one spring per axis.
 */
export function animateSpring({
  from,
  to,
  velocity = 0,
  damping = 1,
  response = 0.34,
  onUpdate,
  onComplete,
}: SpringOptions & {
  from: number;
  to: number;
  velocity?: number;
  onUpdate: (value: number) => void;
  onComplete?: () => void;
}): SpringHandle {
  let value = from;
  let speed = velocity;
  let frame = 0;
  let last = 0;

  if (prefersReducedMotion() || from === to) {
    onUpdate(to);
    onComplete?.();
    return { stop: () => ({ value: to, velocity: 0 }) };
  }

  const omega = (2 * Math.PI) / Math.max(0.05, response);
  const stiffness = omega * omega;
  const friction = 2 * damping * omega;
  const step = 1 / 240;

  const tick = (now: number) => {
    // A long gap (a hidden tab) shouldn't make the spring jump.
    let elapsed = last ? Math.min(0.064, (now - last) / 1000) : 1 / 60;
    last = now;
    while (elapsed > 0) {
      const h = Math.min(step, elapsed);
      speed += (-stiffness * (value - to) - friction * speed) * h;
      value += speed * h;
      elapsed -= h;
    }
    if (Math.abs(value - to) < 0.3 && Math.abs(speed) < 8) {
      value = to;
      speed = 0;
      frame = 0;
      onUpdate(to);
      onComplete?.();
      return;
    }
    onUpdate(value);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  return {
    stop: () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      return { value, velocity: speed };
    },
  };
}

/**
 * Where a flick would come to rest, the way scrolling decelerates. Choose a
 * snap point from this, not from where the finger let go.
 */
export function project(velocity: number, decelerationRate = 0.998) {
  return ((velocity / 1000) * decelerationRate) / (1 - decelerationRate);
}

/** Past a boundary the element follows less and less, instead of stopping dead. */
export function rubberband(overshoot: number, dimension: number, constant = 0.55) {
  const sign = Math.sign(overshoot);
  const distance = Math.abs(overshoot);
  return (sign * (distance * dimension * constant)) / (dimension + constant * distance);
}

/** Keeps the last few pointer positions so a release knows how fast it was going. */
export class VelocityTracker {
  private samples: { at: number; value: number }[] = [];

  reset() {
    this.samples = [];
  }

  // Uses the clock rather than event.timeStamp, which some browsers and
  // synthetic events report on a different time base.
  add(value: number) {
    const at = performance.now();
    this.samples.push({ at, value });
    while (this.samples.length > 2 && at - this.samples[0]!.at > 100) this.samples.shift();
  }

  /** Units per second. Zero if the finger stopped before letting go. */
  velocity() {
    const now = performance.now();
    const first = this.samples[0];
    const last = this.samples.at(-1);
    if (!first || !last || last === first || now - last.at > 60) return 0;
    const seconds = (last.at - first.at) / 1000;
    return seconds > 0 ? (last.value - first.value) / seconds : 0;
  }
}
