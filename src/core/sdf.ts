import {
  SDF_ATLAS_SIZE,
  SDF_CELL_SIZE,
  SDF_EM,
  SDF_GRID,
  SDF_PAD,
  SDF_SLOTS,
  SDF_SPREAD,
} from "./constants";

const FAR = 1e20;
const FONT_STACK =
  "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const ASCII_FIRST = 32;
const ASCII_LAST = 126;
const ASCII_SLOT_BASE = 1;
const EXTRA_SLOT_START = 96;
const BASELINE_RATIO = 0.8;

function edt1d(
  f: Float32Array,
  n: number,
  d: Float32Array,
  v: Int32Array,
  z: Float32Array,
): void {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;

  for (let q = 1; q < n; q += 1) {
    let s =
      (f[q]! + q * q - (f[v[k]!]! + v[k]! * v[k]!)) /
      (2 * q - 2 * v[k]!);
    while (s <= z[k]!) {
      k -= 1;
      s =
        (f[q]! + q * q - (f[v[k]!]! + v[k]! * v[k]!)) /
        (2 * q - 2 * v[k]!);
    }
    k += 1;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }

  k = 0;
  for (let q = 0; q < n; q += 1) {
    while (z[k + 1]! < q) {
      k += 1;
    }
    const delta = q - v[k]!;
    d[q] = delta * delta + f[v[k]!]!;
  }
}

function edt2dCell(
  mask: Uint8Array,
  feature: number,
  cellX: number,
  cellY: number,
  out: Float32Array,
  temp: Float32Array,
  f: Float32Array,
  d: Float32Array,
  v: Int32Array,
  z: Float32Array,
): void {
  const n = SDF_CELL_SIZE;
  const atlasSize = SDF_ATLAS_SIZE;

  for (let y = 0; y < n; y += 1) {
    const row = (cellY + y) * atlasSize + cellX;
    for (let x = 0; x < n; x += 1) {
      f[x] = mask[row + x] === feature ? 0 : FAR;
    }
    edt1d(f, n, d, v, z);
    const local = y * n;
    for (let x = 0; x < n; x += 1) {
      temp[local + x] = d[x]!;
    }
  }

  for (let x = 0; x < n; x += 1) {
    for (let y = 0; y < n; y += 1) {
      f[y] = temp[y * n + x]!;
    }
    edt1d(f, n, d, v, z);
    for (let y = 0; y < n; y += 1) {
      out[y * n + x] = d[y]!;
    }
  }
}

export class SdfAtlas {
  readonly data: Uint8Array;
  readonly metrics: Float32Array;
  readonly size: number;

  private readonly slotCodes: Int32Array;
  private readonly extraSlots = new Map<number, number>();
  private nextExtraSlot = EXTRA_SLOT_START;

  constructor(texts: readonly string[] = []) {
    this.size = SDF_ATLAS_SIZE;
    this.slotCodes = new Int32Array(SDF_SLOTS);
    this.slotCodes.fill(-1);

    for (let slot = ASCII_SLOT_BASE; slot <= 95; slot += 1) {
      this.slotCodes[slot] = ASCII_FIRST + slot - ASCII_SLOT_BASE;
    }

    for (const text of texts) {
      this.registerText(text);
    }

    this.metrics = new Float32Array(SDF_SLOTS * 8);
    this.data = this.rasterize();
  }

  slotForCode(code: number): number {
    if (code >= ASCII_FIRST && code <= ASCII_LAST) {
      return code - ASCII_FIRST + ASCII_SLOT_BASE;
    }
    return this.extraSlots.get(code) ?? 0;
  }

  measureText(text: string, size: number): number {
    let width = 0;
    for (let index = 0; index < text.length; index += 1) {
      const slot = this.slotForCode(text.charCodeAt(index));
      width += this.metrics[slot * 8 + 4]! * size;
    }
    return width;
  }

  private registerText(text: string): void {
    for (let index = 0; index < text.length; index += 1) {
      const code = text.charCodeAt(index);
      if (code >= ASCII_FIRST && code <= ASCII_LAST) {
        continue;
      }
      if (this.extraSlots.has(code)) {
        continue;
      }
      if (this.nextExtraSlot >= SDF_SLOTS) {
        return;
      }
      this.extraSlots.set(code, this.nextExtraSlot);
      this.slotCodes[this.nextExtraSlot] = code;
      this.nextExtraSlot += 1;
    }
  }

  private rasterize(): Uint8Array {
    const canvas = document.createElement("canvas");
    canvas.width = SDF_ATLAS_SIZE;
    canvas.height = SDF_ATLAS_SIZE;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (context === null) {
      throw new Error("RESIDUAL: Canvas2D is required for the SDF atlas.");
    }

    context.clearRect(0, 0, SDF_ATLAS_SIZE, SDF_ATLAS_SIZE);
    context.fillStyle = "#ffffff";
    context.strokeStyle = "#ffffff";
    context.textAlign = "left";
    context.textBaseline = "alphabetic";
    context.font = `${SDF_EM}px ${FONT_STACK}`;

    const metrics = this.metrics;
    const defaultAdvance = context.measureText("M").width / SDF_EM;
    for (let slot = 0; slot < SDF_SLOTS; slot += 1) {
      const base = slot * 8;
      const cellX = (slot % SDF_GRID) * SDF_CELL_SIZE;
      const cellY = Math.floor(slot / SDF_GRID) * SDF_CELL_SIZE;
      metrics[base] = cellX / SDF_ATLAS_SIZE;
      metrics[base + 1] = cellY / SDF_ATLAS_SIZE;
      metrics[base + 2] = (cellX + SDF_CELL_SIZE) / SDF_ATLAS_SIZE;
      metrics[base + 3] = (cellY + SDF_CELL_SIZE) / SDF_ATLAS_SIZE;
      metrics[base + 4] = defaultAdvance;
      metrics[base + 5] = 0;
      metrics[base + 6] = 0;
      metrics[base + 7] = 0;

      if (slot === 0) {
        context.lineWidth = 4;
        context.strokeRect(
          cellX + SDF_PAD + 16,
          cellY + SDF_PAD + 16,
          SDF_EM - 32,
          SDF_EM - 32,
        );
        continue;
      }

      const code = this.slotCodes[slot]!;
      if (code < 0) {
        continue;
      }

      const glyph = String.fromCharCode(code);
      const measured = context.measureText(glyph);
      metrics[base + 4] = measured.width / SDF_EM;
      metrics[base + 5] =
        (measured.actualBoundingBoxLeft ?? 0) / SDF_EM;
      metrics[base + 6] =
        (measured.actualBoundingBoxAscent ?? SDF_EM * BASELINE_RATIO) /
        SDF_EM;

      if (code === ASCII_FIRST) {
        continue;
      }

      context.fillText(
        glyph,
        cellX + SDF_PAD,
        cellY + SDF_PAD + SDF_EM * BASELINE_RATIO,
      );
    }

    const pixels = context.getImageData(
      0,
      0,
      SDF_ATLAS_SIZE,
      SDF_ATLAS_SIZE,
    ).data;
    const mask = new Uint8Array(SDF_ATLAS_SIZE * SDF_ATLAS_SIZE);
    for (let index = 0; index < mask.length; index += 1) {
      mask[index] = pixels[index * 4 + 3]! > 127 ? 1 : 0;
    }

    const cellArea = SDF_CELL_SIZE * SDF_CELL_SIZE;
    const toBackground = new Float32Array(cellArea);
    const toForeground = new Float32Array(cellArea);
    const temp = new Float32Array(cellArea);
    const f = new Float32Array(SDF_CELL_SIZE);
    const d = new Float32Array(SDF_CELL_SIZE);
    const v = new Int32Array(SDF_CELL_SIZE);
    const z = new Float32Array(SDF_CELL_SIZE + 1);
    const encoded = new Uint8Array(mask.length);
    const denominator = 2 * SDF_SPREAD;

    for (let slot = 0; slot < SDF_SLOTS; slot += 1) {
      const cellX = (slot % SDF_GRID) * SDF_CELL_SIZE;
      const cellY = Math.floor(slot / SDF_GRID) * SDF_CELL_SIZE;
      edt2dCell(
        mask,
        0,
        cellX,
        cellY,
        toBackground,
        temp,
        f,
        d,
        v,
        z,
      );
      edt2dCell(
        mask,
        1,
        cellX,
        cellY,
        toForeground,
        temp,
        f,
        d,
        v,
        z,
      );

      for (let y = 0; y < SDF_CELL_SIZE; y += 1) {
        const atlasRow = (cellY + y) * SDF_ATLAS_SIZE + cellX;
        const localRow = y * SDF_CELL_SIZE;
        for (let x = 0; x < SDF_CELL_SIZE; x += 1) {
          const local = localRow + x;
          const atlas = atlasRow + x;
          const distance =
            mask[atlas] === 1
              ? Math.sqrt(toBackground[local]!)
              : -Math.sqrt(toForeground[local]!);
          const value = Math.max(
            0,
            Math.min(1, 0.5 + distance / denominator),
          );
          encoded[atlas] = Math.round(value * 255);
        }
      }
    }

    return encoded;
  }
}
