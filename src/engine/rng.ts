/**
 * Deterministic Seeded PRNG (Mulberry32)
 * Ensures reproducible random scenarios across economy, market, story, and quizzes
 * while persisting exact RNG state inside localStorage.
 */

export function createSeedFromString(str: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0 || 20260401;
}

export interface RngContext {
  state: number;
  next: () => number;
  int: (min: number, max: number) => number;
  pick: <T>(arr: readonly T[]) => T;
  chance: (probability: number) => boolean;
  range: (min: number, max: number) => number;
}

export function createRng(initialState: number): RngContext {
  let s = (initialState >>> 0) || 123456789;

  const next = (): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    get state() {
      return s >>> 0;
    },
    set state(val: number) {
      s = val >>> 0;
    },
    next,
    int: (min: number, max: number) => {
      const lo = Math.ceil(min);
      const hi = Math.floor(max);
      if (hi <= lo) return lo;
      return lo + Math.floor(next() * (hi - lo + 1));
    },
    pick: <T>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)],
    chance: (probability: number) => next() < probability,
    range: (min: number, max: number) => min + next() * (max - min),
  };
}
