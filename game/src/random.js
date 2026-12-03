// Switchback Grand Prix — seeded random numbers.
//
// A small mulberry32 generator so a race, a track's scenery and a staged
// screenshot all come out the same from the same seed. Nothing here reads
// the clock, so a shot staged with ?seed=N renders identically every run.

export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A number in [min, max), and an integer in [min, max].
export function range(rnd, min, max) {
  return min + rnd() * (max - min);
}

export function rangeInt(rnd, min, max) {
  return Math.floor(range(rnd, min, max + 1));
}

// A shuffled copy of an array (Fisher-Yates, seeded).
export function shuffle(rnd, list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}
