import type { Vec2Out } from "./math";

export const DEFAULT_SEED = 0x9e3779b9;

function splitmix32(state: number): number {
  let z = (state + 0x9e3779b9) | 0;
  z = Math.imul(z ^ (z >>> 16), 0x21f0aaad);
  z = Math.imul(z ^ (z >>> 15), 0x735a2d97);
  return (z ^ (z >>> 15)) >>> 0;
}

export class XorShift128Plus {
  private s0h = 0;
  private s0l = 0;
  private s1h = 0;
  private s1l = 0;
  private outHi = 0;
  private outLo = 0;

  constructor(seed: number = DEFAULT_SEED) {
    this.reseed(seed);
  }

  reseed(seed: number): void {
    let s = seed >>> 0;
    s = splitmix32(s);
    this.s0h = s;
    s = splitmix32(s);
    this.s0l = s;
    s = splitmix32(s);
    this.s1h = s;
    s = splitmix32(s);
    this.s1l = s;

    if (
      this.s0h === 0 &&
      this.s0l === 0 &&
      this.s1h === 0 &&
      this.s1l === 0
    ) {
      this.s0h = 0x9e3779b9;
      this.s1h = 0x243f6a88;
    }
  }

  private next64(): void {
    const s1h = this.s0h;
    const s1l = this.s0l;
    const s0h = this.s1h;
    const s0l = this.s1l;

    this.s0h = s0h;
    this.s0l = s0l;

    let xh = s1h;
    let xl = s1l;

    let sh = (xh << 23) | (xl >>> 9);
    let sl = xl << 23;
    xh ^= sh;
    xl ^= sl;

    sh = xh >>> 17;
    sl = (xl >>> 17) | (xh << 15);
    xh ^= sh;
    xl ^= sl;

    xh ^= s0h;
    xl ^= s0l;

    sh = s0h >>> 26;
    sl = (s0l >>> 26) | (s0h << 6);
    xh ^= sh;
    xl ^= sl;

    this.s1h = xh >>> 0;
    this.s1l = xl >>> 0;

    const sumLo = s0l + this.s1l;
    const carry = sumLo > 0xffffffff ? 1 : 0;
    this.outLo = sumLo >>> 0;
    this.outHi = (s0h + this.s1h + carry) >>> 0;
  }

  nextUint32(): number {
    this.next64();
    return (this.outHi ^ this.outLo) >>> 0;
  }

  nextFloat(): number {
    this.next64();
    const hi = this.outHi >>> 5;
    const lo = this.outLo >>> 6;
    return (hi * 67108864 + lo) / 9007199254740992;
  }

  nextRange(min: number, max: number): number {
    return min + (max - min) * this.nextFloat();
  }

  nextInt(maxExclusive: number): number {
    return Math.floor(this.nextFloat() * maxExclusive);
  }

  fork(seed: number): XorShift128Plus {
    return new XorShift128Plus(seed);
  }
}

export function halton(index: number, base: number): number {
  let i = Math.floor(index);
  let f = 1;
  let result = 0;
  while (i > 0) {
    f /= base;
    result += f * (i % base);
    i = Math.floor(i / base);
  }
  return result;
}

export function halton2D(index: number, out: Vec2Out): Vec2Out {
  out.x = halton(index, 2);
  out.y = halton(index, 3);
  return out;
}
