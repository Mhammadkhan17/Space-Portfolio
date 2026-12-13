export interface Texture2D {
  readonly texture: WebGLTexture;
  readonly width: number;
  readonly height: number;
  readonly internalFormat: GLenum;
  readonly format: GLenum;
  readonly type: GLenum;
}

export interface TextureOptions {
  readonly width: number;
  readonly height: number;
  readonly internalFormat: GLenum;
  readonly format: GLenum;
  readonly type: GLenum;
  readonly filter?: GLenum;
  readonly wrap?: GLenum;
  readonly data?: ArrayBufferView | null;
}

export interface RenderTarget {
  readonly framebuffer: WebGLFramebuffer;
  readonly textures: readonly Texture2D[];
  readonly width: number;
  readonly height: number;
}

export function createTexture(
  gl: WebGL2RenderingContext,
  options: TextureOptions,
): Texture2D {
  const texture = gl.createTexture();
  if (texture === null) {
    throw new Error("RESIDUAL: failed to allocate a texture.");
  }

  const filter = options.filter ?? gl.NEAREST;
  const wrap = options.wrap ?? gl.CLAMP_TO_EDGE;

  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    options.internalFormat,
    options.width,
    options.height,
    0,
    options.format,
    options.type,
    options.data ?? null,
  );
  gl.bindTexture(gl.TEXTURE_2D, null);

  return {
    texture,
    width: options.width,
    height: options.height,
    internalFormat: options.internalFormat,
    format: options.format,
    type: options.type,
  };
}

export function createRenderTarget(
  gl: WebGL2RenderingContext,
  specs: readonly TextureOptions[],
): RenderTarget {
  if (specs.length === 0) {
    throw new Error("RESIDUAL: a render target needs at least one texture.");
  }

  const width = specs[0]!.width;
  const height = specs[0]!.height;
  const textures: Texture2D[] = [];
  const framebuffer = gl.createFramebuffer();
  if (framebuffer === null) {
    throw new Error("RESIDUAL: failed to allocate a framebuffer.");
  }

  for (const spec of specs) {
    if (spec.width !== width || spec.height !== height) {
      throw new Error("RESIDUAL: render target textures must share dimensions.");
    }
    textures.push(createTexture(gl, spec));
  }

  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  for (let index = 0; index < textures.length; index += 1) {
    gl.framebufferTexture2D(
      gl.FRAMEBUFFER,
      gl.COLOR_ATTACHMENT0 + index,
      gl.TEXTURE_2D,
      textures[index]!.texture,
      0,
    );
  }

  if (textures.length > 1) {
    gl.drawBuffers(
      textures.map((_, index) => gl.COLOR_ATTACHMENT0 + index),
    );
  }

  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  if (status !== gl.FRAMEBUFFER_COMPLETE) {
    for (const texture of textures) {
      gl.deleteTexture(texture.texture);
    }
    gl.deleteFramebuffer(framebuffer);
    throw new Error(`RESIDUAL: incomplete framebuffer 0x${status.toString(16)}.`);
  }

  return { framebuffer, textures, width, height };
}

export function createProgram(
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string,
  label: string,
): WebGLProgram {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource, `${label} vertex`);
  const fragment = compileShader(
    gl,
    gl.FRAGMENT_SHADER,
    fragmentSource,
    `${label} fragment`,
  );
  const program = gl.createProgram();
  if (program === null) {
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    throw new Error(`RESIDUAL: failed to create the ${label} program.`);
  }

  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program) ?? "unknown link error";
    gl.deleteProgram(program);
    throw new Error(`RESIDUAL: ${label} link failed: ${log}`);
  }

  const frameBlock = gl.getUniformBlockIndex(program, "Frame");
  if (frameBlock !== gl.INVALID_INDEX) {
    gl.uniformBlockBinding(program, frameBlock, 0);
  }

  return program;
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: GLenum,
  source: string,
  label: string,
): WebGLShader {
  const shader = gl.createShader(type);
  if (shader === null) {
    throw new Error(`RESIDUAL: failed to create the ${label} shader.`);
  }

  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) ?? "unknown compile error";
    gl.deleteShader(shader);
    throw new Error(`RESIDUAL: ${label} compile failed: ${log}`);
  }

  return shader;
}

export function createQuadVAO(gl: WebGL2RenderingContext): WebGLVertexArrayObject {
  const vao = gl.createVertexArray();
  if (vao === null) {
    throw new Error("RESIDUAL: failed to create the quad VAO.");
  }
  return vao;
}

export function bindTexture(
  gl: WebGL2RenderingContext,
  unit: number,
  texture: Texture2D,
  location: WebGLUniformLocation | null,
): void {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture.texture);
  if (location !== null) {
    gl.uniform1i(location, unit);
  }
}

export interface FrameState {
  renderWidth: number;
  renderHeight: number;
  time: number;
  dt: number;
  pointerX: number;
  pointerY: number;
  pointerLoad: number;
  pointerRadius: number;
  domainWidth: number;
  domainHeight: number;
  dx: number;
  dy: number;
  damping: number;
  settleP0: number;
  settleTau: number;
  settleFreq: number;
  settleDuration: number;
  indenterStrength: number;
  maxLoad: number;
  warmup: number;
  fringeScale: number;
  j2Ref: number;
  maxFringe: number;
  compressionScale: number;
  nx: number;
  ny: number;
  cellsX: number;
  cellsY: number;
  pointerVx: number;
  pointerVy: number;
  pointerActive: number;
  frameIndex: number;
  timeSeconds: number;
  reducedMotion: number;
  cameraX: number;
  cameraY: number;
  cameraTilt: number;
  cameraZoom: number;
  scrollStation: number;
  focusIndex: number;
  bodyCount: number;
}

export class FrameUBO {
  readonly buffer: WebGLBuffer;
  readonly data: Float32Array;

  constructor(gl: WebGL2RenderingContext) {
    const buffer = gl.createBuffer();
    if (buffer === null) {
      throw new Error("RESIDUAL: failed to create the frame UBO.");
    }

    this.buffer = buffer;
    this.data = new Float32Array(44);
    gl.bindBuffer(gl.UNIFORM_BUFFER, buffer);
    gl.bufferData(gl.UNIFORM_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.UNIFORM_BUFFER, null);
    gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, buffer);
  }

  update(gl: WebGL2RenderingContext, frame: FrameState): void {
    const data = this.data;
    data[0] = frame.renderWidth;
    data[1] = frame.renderHeight;
    data[2] = frame.time;
    data[3] = frame.dt;
    data[4] = frame.pointerX;
    data[5] = frame.pointerY;
    data[6] = frame.pointerLoad;
    data[7] = frame.pointerRadius;
    data[8] = frame.domainWidth;
    data[9] = frame.domainHeight;
    data[10] = frame.dx;
    data[11] = frame.dy;
    data[12] = frame.damping;
    data[13] = frame.settleP0;
    data[14] = frame.settleTau;
    data[15] = frame.settleFreq;
    data[16] = frame.settleDuration;
    data[17] = frame.indenterStrength;
    data[18] = frame.maxLoad;
    data[19] = frame.warmup;
    data[20] = frame.fringeScale;
    data[21] = frame.j2Ref;
    data[22] = frame.maxFringe;
    data[23] = frame.compressionScale;
    data[24] = frame.nx;
    data[25] = frame.ny;
    data[26] = frame.cellsX;
    data[27] = frame.cellsY;
    data[28] = frame.pointerVx;
    data[29] = frame.pointerVy;
    data[30] = frame.pointerActive;
    data[31] = 0;
    data[32] = frame.frameIndex;
    data[33] = frame.timeSeconds;
    data[34] = frame.reducedMotion;
    data[35] = 0;
    data[36] = frame.cameraX;
    data[37] = frame.cameraY;
    data[38] = frame.cameraTilt;
    data[39] = frame.cameraZoom;
    data[40] = frame.scrollStation;
    data[41] = frame.focusIndex;
    data[42] = frame.bodyCount;
    data[43] = frame.reducedMotion;

    gl.bindBuffer(gl.UNIFORM_BUFFER, this.buffer);
    gl.bufferSubData(gl.UNIFORM_BUFFER, 0, data);
    gl.bindBuffer(gl.UNIFORM_BUFFER, null);
  }

  dispose(gl: WebGL2RenderingContext): void {
    gl.deleteBuffer(this.buffer);
  }
}

const CONTOUR_COLORS: readonly [number, number, number][] = [
  [59, 82, 107],
  [154, 165, 177],
];

export function generateFringeLUT(): Uint8Array {
  const data = new Uint8Array(CONTOUR_COLORS.length * 4);
  for (let index = 0; index < CONTOUR_COLORS.length; index += 1) {
    const color = CONTOUR_COLORS[index]!;
    const base = index * 4;
    data[base] = color[0];
    data[base + 1] = color[1];
    data[base + 2] = color[2];
    data[base + 3] = 255;
  }
  return data;
}
