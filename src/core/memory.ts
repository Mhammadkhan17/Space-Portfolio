export function align(value: number, alignment: number): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError("align: value must be a finite non-negative number");
  }
  if (!Number.isFinite(alignment) || alignment < 1) {
    throw new RangeError("align: alignment must be a finite number >= 1");
  }
  const a = Math.floor(alignment);
  return Math.ceil(value / a) * a;
}

export class Float32Arena {
  readonly capacity: number;
  readonly buffer: Float32Array;
  private cursor = 0;

  constructor(capacity: number) {
    if (!Number.isInteger(capacity) || capacity < 0) {
      throw new RangeError("Float32Arena: capacity must be a non-negative integer");
    }
    this.capacity = capacity;
    this.buffer = new Float32Array(capacity);
  }

  get used(): number {
    return this.cursor;
  }

  get remaining(): number {
    return this.capacity - this.cursor;
  }

  reset(): void {
    this.cursor = 0;
  }

  alloc(count: number): Float32Array {
    if (!Number.isInteger(count) || count < 0) {
      throw new RangeError("Float32Arena.alloc: count must be a non-negative integer");
    }
    const start = this.cursor;
    const end = start + count;
    if (end > this.capacity) {
      throw new RangeError(
        `Float32Arena.alloc: out of memory (need ${count}, remaining ${this.remaining})`,
      );
    }
    this.cursor = end;
    return this.buffer.subarray(start, end);
  }

  allocAligned(count: number, alignment: number): Float32Array {
    this.cursor = align(this.cursor, alignment);
    return this.alloc(count);
  }
}

export class Uint8Arena {
  readonly capacity: number;
  readonly buffer: Uint8Array;
  private cursor = 0;

  constructor(capacity: number) {
    if (!Number.isInteger(capacity) || capacity < 0) {
      throw new RangeError("Uint8Arena: capacity must be a non-negative integer");
    }
    this.capacity = capacity;
    this.buffer = new Uint8Array(capacity);
  }

  get used(): number {
    return this.cursor;
  }

  get remaining(): number {
    return this.capacity - this.cursor;
  }

  reset(): void {
    this.cursor = 0;
  }

  alloc(count: number): Uint8Array {
    if (!Number.isInteger(count) || count < 0) {
      throw new RangeError("Uint8Arena.alloc: count must be a non-negative integer");
    }
    const start = this.cursor;
    const end = start + count;
    if (end > this.capacity) {
      throw new RangeError(
        `Uint8Arena.alloc: out of memory (need ${count}, remaining ${this.remaining})`,
      );
    }
    this.cursor = end;
    return this.buffer.subarray(start, end);
  }

  allocAligned(count: number, alignment: number): Uint8Array {
    this.cursor = align(this.cursor, alignment);
    return this.alloc(count);
  }
}
