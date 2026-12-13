export interface Vec2 {
  x: number;
  y: number;
}

export type Vec2Out = Vec2;

export type Mat4 = Float32Array;

export const TAU = Math.PI * 2;
export const GOLDEN_RATIO_CONJUGATE = 0.6180339887498949;

export function vec2(x = 0, y = 0): Vec2 {
  return { x, y };
}

export function set2(out: Vec2Out, x: number, y: number): Vec2Out {
  out.x = x;
  out.y = y;
  return out;
}

export function copy2(out: Vec2Out, a: Readonly<Vec2>): Vec2Out {
  out.x = a.x;
  out.y = a.y;
  return out;
}

export function add2(out: Vec2Out, a: Readonly<Vec2>, b: Readonly<Vec2>): Vec2Out {
  out.x = a.x + b.x;
  out.y = a.y + b.y;
  return out;
}

export function sub2(out: Vec2Out, a: Readonly<Vec2>, b: Readonly<Vec2>): Vec2Out {
  out.x = a.x - b.x;
  out.y = a.y - b.y;
  return out;
}

export function scale2(out: Vec2Out, a: Readonly<Vec2>, s: number): Vec2Out {
  out.x = a.x * s;
  out.y = a.y * s;
  return out;
}

export function dot2(a: Readonly<Vec2>, b: Readonly<Vec2>): number {
  return a.x * b.x + a.y * b.y;
}

export function length2(a: Readonly<Vec2>): number {
  return Math.hypot(a.x, a.y);
}

export function lengthSquared2(a: Readonly<Vec2>): number {
  return a.x * a.x + a.y * a.y;
}

export function normalize2(out: Vec2Out, a: Readonly<Vec2>): Vec2Out {
  const len = Math.hypot(a.x, a.y);
  if (len <= Number.EPSILON) {
    out.x = 0;
    out.y = 0;
    return out;
  }
  const inv = 1 / len;
  out.x = a.x * inv;
  out.y = a.y * inv;
  return out;
}

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export function saturate(value: number): number {
  return clamp(value, 0, 1);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) {
    return x < edge0 ? 0 : 1;
  }
  const t = saturate((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function frac(value: number): number {
  return value - Math.floor(value);
}

export function sign(value: number): number {
  return value < 0 ? -1 : value > 0 ? 1 : 0;
}

export function approximatelyZero(value: number, epsilon = 1e-8): boolean {
  return Math.abs(value) <= epsilon;
}

export function mat4Create(): Mat4 {
  return new Float32Array(16);
}

export function mat4Identity(out: Mat4): Mat4 {
  out[0] = 1;
  out[1] = 0;
  out[2] = 0;
  out[3] = 0;
  out[4] = 0;
  out[5] = 1;
  out[6] = 0;
  out[7] = 0;
  out[8] = 0;
  out[9] = 0;
  out[10] = 1;
  out[11] = 0;
  out[12] = 0;
  out[13] = 0;
  out[14] = 0;
  out[15] = 1;
  return out;
}

export function mat4Copy(out: Mat4, a: Mat4): Mat4 {
  for (let i = 0; i < 16; i += 1) {
    out[i] = a[i]!;
  }
  return out;
}

export function mat4Multiply(out: Mat4, a: Mat4, b: Mat4): Mat4 {
  const a00 = a[0]!;
  const a01 = a[1]!;
  const a02 = a[2]!;
  const a03 = a[3]!;
  const a10 = a[4]!;
  const a11 = a[5]!;
  const a12 = a[6]!;
  const a13 = a[7]!;
  const a20 = a[8]!;
  const a21 = a[9]!;
  const a22 = a[10]!;
  const a23 = a[11]!;
  const a30 = a[12]!;
  const a31 = a[13]!;
  const a32 = a[14]!;
  const a33 = a[15]!;

  const b00 = b[0]!;
  const b01 = b[1]!;
  const b02 = b[2]!;
  const b03 = b[3]!;
  const b10 = b[4]!;
  const b11 = b[5]!;
  const b12 = b[6]!;
  const b13 = b[7]!;
  const b20 = b[8]!;
  const b21 = b[9]!;
  const b22 = b[10]!;
  const b23 = b[11]!;
  const b30 = b[12]!;
  const b31 = b[13]!;
  const b32 = b[14]!;
  const b33 = b[15]!;

  out[0] = b00 * a00 + b01 * a10 + b02 * a20 + b03 * a30;
  out[1] = b00 * a01 + b01 * a11 + b02 * a21 + b03 * a31;
  out[2] = b00 * a02 + b01 * a12 + b02 * a22 + b03 * a32;
  out[3] = b00 * a03 + b01 * a13 + b02 * a23 + b03 * a33;

  out[4] = b10 * a00 + b11 * a10 + b12 * a20 + b13 * a30;
  out[5] = b10 * a01 + b11 * a11 + b12 * a21 + b13 * a31;
  out[6] = b10 * a02 + b11 * a12 + b12 * a22 + b13 * a32;
  out[7] = b10 * a03 + b11 * a13 + b12 * a23 + b13 * a33;

  out[8] = b20 * a00 + b21 * a10 + b22 * a20 + b23 * a30;
  out[9] = b20 * a01 + b21 * a11 + b22 * a21 + b23 * a31;
  out[10] = b20 * a02 + b21 * a12 + b22 * a22 + b23 * a32;
  out[11] = b20 * a03 + b21 * a13 + b22 * a23 + b23 * a33;

  out[12] = b30 * a00 + b31 * a10 + b32 * a20 + b33 * a30;
  out[13] = b30 * a01 + b31 * a11 + b32 * a21 + b33 * a31;
  out[14] = b30 * a02 + b31 * a12 + b32 * a22 + b33 * a32;
  out[15] = b30 * a03 + b31 * a13 + b32 * a23 + b33 * a33;

  return out;
}

export function mat4Translate(out: Mat4, a: Mat4, x: number, y: number, z: number): Mat4 {
  if (out !== a) {
    mat4Copy(out, a);
  }
  out[12] = a[0]! * x + a[4]! * y + a[8]! * z + a[12]!;
  out[13] = a[1]! * x + a[5]! * y + a[9]! * z + a[13]!;
  out[14] = a[2]! * x + a[6]! * y + a[10]! * z + a[14]!;
  out[15] = a[3]! * x + a[7]! * y + a[11]! * z + a[15]!;
  return out;
}

export function mat4Scale(out: Mat4, a: Mat4, x: number, y: number, z: number): Mat4 {
  out[0] = a[0]! * x;
  out[1] = a[1]! * x;
  out[2] = a[2]! * x;
  out[3] = a[3]! * x;
  out[4] = a[4]! * y;
  out[5] = a[5]! * y;
  out[6] = a[6]! * y;
  out[7] = a[7]! * y;
  out[8] = a[8]! * z;
  out[9] = a[9]! * z;
  out[10] = a[10]! * z;
  out[11] = a[11]! * z;
  out[12] = a[12]!;
  out[13] = a[13]!;
  out[14] = a[14]!;
  out[15] = a[15]!;
  return out;
}

export function mat4RotateZ(out: Mat4, a: Mat4, radians: number): Mat4 {
  const s = Math.sin(radians);
  const c = Math.cos(radians);

  const a00 = a[0]!;
  const a01 = a[1]!;
  const a02 = a[2]!;
  const a03 = a[3]!;
  const a10 = a[4]!;
  const a11 = a[5]!;
  const a12 = a[6]!;
  const a13 = a[7]!;

  out[0] = a00 * c + a10 * s;
  out[1] = a01 * c + a11 * s;
  out[2] = a02 * c + a12 * s;
  out[3] = a03 * c + a13 * s;
  out[4] = a10 * c - a00 * s;
  out[5] = a11 * c - a01 * s;
  out[6] = a12 * c - a02 * s;
  out[7] = a13 * c - a03 * s;

  if (out !== a) {
    out[8] = a[8]!;
    out[9] = a[9]!;
    out[10] = a[10]!;
    out[11] = a[11]!;
    out[12] = a[12]!;
    out[13] = a[13]!;
    out[14] = a[14]!;
    out[15] = a[15]!;
  }

  return out;
}

export function mat4Perspective(
  out: Mat4,
  fovyRadians: number,
  aspect: number,
  near: number,
  far: number,
): Mat4 {
  const f = 1 / Math.tan(fovyRadians / 2);
  const nf = 1 / (near - far);

  out[0] = f / aspect;
  out[1] = 0;
  out[2] = 0;
  out[3] = 0;
  out[4] = 0;
  out[5] = f;
  out[6] = 0;
  out[7] = 0;
  out[8] = 0;
  out[9] = 0;
  out[10] = (far + near) * nf;
  out[11] = -1;
  out[12] = 0;
  out[13] = 0;
  out[14] = 2 * far * near * nf;
  out[15] = 0;
  return out;
}

export function mat4Ortho(
  out: Mat4,
  left: number,
  right: number,
  bottom: number,
  top: number,
  near: number,
  far: number,
): Mat4 {
  const lr = 1 / (left - right);
  const bt = 1 / (bottom - top);
  const nf = 1 / (near - far);

  out[0] = -2 * lr;
  out[1] = 0;
  out[2] = 0;
  out[3] = 0;
  out[4] = 0;
  out[5] = -2 * bt;
  out[6] = 0;
  out[7] = 0;
  out[8] = 0;
  out[9] = 0;
  out[10] = 2 * nf;
  out[11] = 0;
  out[12] = (left + right) * lr;
  out[13] = (top + bottom) * bt;
  out[14] = (far + near) * nf;
  out[15] = 1;
  return out;
}

export function mat4LookAt(
  out: Mat4,
  eyeX: number,
  eyeY: number,
  eyeZ: number,
  targetX: number,
  targetY: number,
  targetZ: number,
  upX: number,
  upY: number,
  upZ: number,
): Mat4 {
  let z0 = eyeX - targetX;
  let z1 = eyeY - targetY;
  let z2 = eyeZ - targetZ;
  let len = Math.hypot(z0, z1, z2);
  if (len <= Number.EPSILON) {
    z0 = 0;
    z1 = 0;
    z2 = 1;
    len = 1;
  }
  const invZ = 1 / len;
  z0 *= invZ;
  z1 *= invZ;
  z2 *= invZ;

  let x0 = upY * z2 - upZ * z1;
  let x1 = upZ * z0 - upX * z2;
  let x2 = upX * z1 - upY * z0;
  len = Math.hypot(x0, x1, x2);
  if (len <= Number.EPSILON) {
    x0 = 1;
    x1 = 0;
    x2 = 0;
    len = 1;
  }
  const invX = 1 / len;
  x0 *= invX;
  x1 *= invX;
  x2 *= invX;

  const y0 = z1 * x2 - z2 * x1;
  const y1 = z2 * x0 - z0 * x2;
  const y2 = z0 * x1 - z1 * x0;

  out[0] = x0;
  out[1] = y0;
  out[2] = z0;
  out[3] = 0;
  out[4] = x1;
  out[5] = y1;
  out[6] = z1;
  out[7] = 0;
  out[8] = x2;
  out[9] = y2;
  out[10] = z2;
  out[11] = 0;
  out[12] = -(x0 * eyeX + x1 * eyeY + x2 * eyeZ);
  out[13] = -(y0 * eyeX + y1 * eyeY + y2 * eyeZ);
  out[14] = -(z0 * eyeX + z1 * eyeY + z2 * eyeZ);
  out[15] = 1;
  return out;
}

export function mat4Invert(out: Mat4, a: Mat4): boolean {
  const a00 = a[0]!;
  const a01 = a[1]!;
  const a02 = a[2]!;
  const a03 = a[3]!;
  const a10 = a[4]!;
  const a11 = a[5]!;
  const a12 = a[6]!;
  const a13 = a[7]!;
  const a20 = a[8]!;
  const a21 = a[9]!;
  const a22 = a[10]!;
  const a23 = a[11]!;
  const a30 = a[12]!;
  const a31 = a[13]!;
  const a32 = a[14]!;
  const a33 = a[15]!;

  const b00 = a00 * a11 - a01 * a10;
  const b01 = a00 * a12 - a02 * a10;
  const b02 = a00 * a13 - a03 * a10;
  const b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11;
  const b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30;
  const b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30;
  const b09 = a21 * a32 - a22 * a31;
  const b10 = a21 * a33 - a23 * a31;
  const b11 = a22 * a33 - a23 * a32;

  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (Math.abs(det) <= Number.EPSILON) {
    return false;
  }
  det = 1 / det;

  out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
  out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
  out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
  out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
  out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
  out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
  out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
  out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
  out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
  out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
  out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
  out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
  out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;

  return true;
}
