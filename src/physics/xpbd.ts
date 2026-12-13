import {
  LATTICE_DX,
  LATTICE_DY,
  SIM_N,
  SIM_NX,
  SIM_NY,
} from "../core/constants";
import type { CompiledContent } from "../content/compile";
import {
  bindTexture,
  createProgram,
  createQuadVAO,
  createRenderTarget,
  createTexture,
  type RenderTarget,
  type Texture2D,
} from "../render/gl";

const FRAME_BLOCK = `layout(std140) uniform Frame {
  vec4 resolutionTime;
  vec4 pointerLoad;
  vec4 domain;
  vec4 physics;
  vec4 physics2;
  vec4 stressParams;
  vec4 grid;
  vec4 pointerVel;
  vec4 misc;
} uFrame;`;

const VERTEX_SHADER = `#version 300 es
precision highp float;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const PREDICT_SHADER = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uState;
${FRAME_BLOCK}
out vec4 outState;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 grid = ivec2(uFrame.grid.xy);
  vec4 s = texelFetch(uState, p, 0);
  vec2 pos = s.xy;
  vec2 prev = s.zw;
  float dt = uFrame.resolutionTime.w;
  vec2 vel = (pos - prev) * uFrame.physics.x;
  float t = uFrame.resolutionTime.z;
  float settle = 0.0;
  if (t < uFrame.physics2.x) {
    settle = uFrame.physics.y * exp(-t / uFrame.physics.z) * cos(6.28318530718 * uFrame.physics.w * t);
  }
  vec2 next = pos + vel + vec2(0.0, settle) * dt * dt;
  vec2 rest = vec2(float(p.x) * uFrame.domain.z, float(p.y) * uFrame.domain.w);
  if (p.x == 0 || p.y == 0 || p.x == grid.x - 1 || p.y == grid.y - 1) {
    outState = vec4(rest, rest);
    return;
  }
  float load = uFrame.pointerLoad.z;
  if (load > 0.0) {
    vec2 d = next - uFrame.pointerLoad.xy;
    float radius = uFrame.pointerLoad.w;
    float dist = length(d);
    if (dist < radius) {
      float hertz = sqrt(max(0.0, 1.0 - (dist * dist) / (radius * radius)));
      vec2 dir = dist > 1e-5 ? d / dist : vec2(0.0, 1.0);
      next += dir * (radius - dist) * hertz * load * uFrame.physics2.y;
    }
  }
  float maxStep = 0.45 * min(uFrame.domain.z, uFrame.domain.w);
  vec2 stepVector = next - pos;
  float stepLength = length(stepVector);
  if (stepLength > maxStep) {
    next = pos + stepVector * (maxStep / stepLength);
  }
  outState = vec4(next, pos);
}`;

const SOLVE_SHADER = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uState;
uniform sampler2D uRest;
uniform sampler2D uPlastic;
uniform sampler2D uMaterialA;
uniform sampler2D uMaterialB;
${FRAME_BLOCK}
out vec4 outState;
float component(vec4 value, int index) {
  if (index == 0) return value.x;
  if (index == 1) return value.y;
  if (index == 2) return value.z;
  return value.w;
}
vec2 edgeCorrection(ivec2 cell, int edge, vec2 pos, ivec2 nodeP, ivec2 otherP, vec2 otherPos) {
  vec4 rest = texelFetch(uRest, cell, 0);
  vec4 plastic = texelFetch(uPlastic, cell, 0);
  float l0 = component(rest, edge);
  float ep = component(plastic, edge);
  float target = l0 * (1.0 + ep);
  vec2 d = otherPos - pos;
  float len = length(d);
  if (len < 1e-6) {
    return vec2(0.0);
  }
  float C = len - target;
  vec4 matA = texelFetch(uMaterialA, nodeP, 0);
  vec4 matB = texelFetch(uMaterialA, otherP, 0);
  float mu = 0.5 * (matA.y + matB.y);
  vec4 etaA = texelFetch(uMaterialB, nodeP, 0);
  vec4 etaB = texelFetch(uMaterialB, otherP, 0);
  float eta = 0.5 * (etaA.x + etaB.x);
  float stiffness = clamp(0.25 + mu * 0.08 - eta * 0.01, 0.12, 0.9);
  return d / len * C * stiffness;
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 grid = ivec2(uFrame.grid.xy);
  ivec2 cells = ivec2(uFrame.grid.zw);
  vec2 restPos = vec2(float(p.x) * uFrame.domain.z, float(p.y) * uFrame.domain.w);
  if (p.x == 0 || p.y == 0 || p.x == grid.x - 1 || p.y == grid.y - 1) {
    outState = vec4(restPos, restPos);
    return;
  }
  vec4 s = texelFetch(uState, p, 0);
  vec2 pos = s.xy;
  vec2 corr = vec2(0.0);
  int count = 0;
  ivec2 c;
  ivec2 o;
  vec2 op;
  c = ivec2(p.x - 1, p.y - 1);
  if (c.x >= 0 && c.y >= 0) {
    o = ivec2(p.x - 1, p.y - 1);
    op = texelFetch(uState, o, 0).xy;
    corr += edgeCorrection(c, 2, pos, p, o, op);
    count++;
  }
  c = ivec2(p.x, p.y - 1);
  if (c.y >= 0) {
    o = ivec2(p.x, p.y - 1);
    op = texelFetch(uState, o, 0).xy;
    corr += edgeCorrection(c, 1, pos, p, o, op);
    count++;
  }
  c = ivec2(p.x, p.y - 1);
  if (c.x < cells.x && c.y >= 0) {
    o = ivec2(p.x + 1, p.y - 1);
    op = texelFetch(uState, o, 0).xy;
    corr += edgeCorrection(c, 3, pos, p, o, op);
    count++;
  }
  c = ivec2(p.x - 1, p.y);
  if (c.x >= 0) {
    o = ivec2(p.x - 1, p.y);
    op = texelFetch(uState, o, 0).xy;
    corr += edgeCorrection(c, 0, pos, p, o, op);
    count++;
  }
  c = ivec2(p.x - 1, p.y);
  if (c.x >= 0 && c.y < cells.y) {
    o = ivec2(p.x - 1, p.y + 1);
    op = texelFetch(uState, o, 0).xy;
    corr += edgeCorrection(c, 3, pos, p, o, op);
    count++;
  }
  c = ivec2(p.x, p.y);
  if (c.x < cells.x) {
    o = ivec2(p.x + 1, p.y);
    op = texelFetch(uState, o, 0).xy;
    corr += edgeCorrection(c, 0, pos, p, o, op);
    count++;
  }
  c = ivec2(p.x, p.y);
  if (c.y < cells.y) {
    o = ivec2(p.x, p.y + 1);
    op = texelFetch(uState, o, 0).xy;
    corr += edgeCorrection(c, 1, pos, p, o, op);
    count++;
  }
  c = ivec2(p.x, p.y);
  if (c.x < cells.x && c.y < cells.y) {
    o = ivec2(p.x + 1, p.y + 1);
    op = texelFetch(uState, o, 0).xy;
    corr += edgeCorrection(c, 2, pos, p, o, op);
    count++;
  }
  if (count > 0) {
    pos += corr / float(count) * 0.8;
  }
  vec2 neighborSum = vec2(0.0);
  int neighborCount = 0;
  for (int oy = -1; oy <= 1; oy += 1) {
    for (int ox = -1; ox <= 1; ox += 1) {
      if (ox == 0 && oy == 0) {
        continue;
      }
      ivec2 q = clamp(p + ivec2(ox, oy), ivec2(0), grid - 1);
      neighborSum += texelFetch(uState, q, 0).xy;
      neighborCount += 1;
    }
  }
  pos = mix(pos, neighborSum / float(neighborCount), 0.15);
  float maxStep = 0.45 * min(uFrame.domain.z, uFrame.domain.w);
  vec2 move = pos - s.xy;
  float moveLength = length(move);
  if (moveLength > maxStep) {
    pos = s.xy + move * (maxStep / moveLength);
  }
  outState = vec4(pos, s.xy);
}`;

const PLASTIC_SHADER = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uState;
uniform sampler2D uRest;
uniform sampler2D uPlasticOld;
uniform sampler2D uMaterialA;
uniform sampler2D uMaterialB;
${FRAME_BLOCK}
out vec4 outPlastic;
float plasticEdge(float l0, float ep, vec2 a, vec2 b, ivec2 na, ivec2 nb) {
  float recovered = ep * exp(-uFrame.resolutionTime.w / 0.5);
  float target = l0 * (1.0 + recovered);
  float len = length(b - a);
  float C = len - target;
  vec4 ma = texelFetch(uMaterialA, na, 0);
  vec4 mb = texelFetch(uMaterialA, nb, 0);
  float yieldStress = 0.5 * (ma.z + mb.z);
  float mu = 0.5 * (ma.y + mb.y);
  float hardening = 0.5 * (ma.w + mb.w);
  vec4 ea = texelFetch(uMaterialB, na, 0);
  vec4 eb = texelFetch(uMaterialB, nb, 0);
  float eta = 0.5 * (ea.x + eb.x);
  float yieldStrain = (yieldStress * 2.6) / max(mu, 1e-3) + hardening * abs(recovered);
  float over = abs(C) / max(l0, 1e-5) - yieldStrain;
  float flow = clamp(eta * uFrame.resolutionTime.w, 0.0, 1.0);
  float delta = over > 0.0 ? sign(C) * over * flow : 0.0;
  return clamp(recovered + delta, -0.5, 0.5);
}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  ivec2 n00 = c;
  ivec2 n10 = ivec2(c.x + 1, c.y);
  ivec2 n01 = ivec2(c.x, c.y + 1);
  ivec2 n11 = ivec2(c.x + 1, c.y + 1);
  vec2 p00 = texelFetch(uState, n00, 0).xy;
  vec2 p10 = texelFetch(uState, n10, 0).xy;
  vec2 p01 = texelFetch(uState, n01, 0).xy;
  vec2 p11 = texelFetch(uState, n11, 0).xy;
  vec4 rest = texelFetch(uRest, c, 0);
  vec4 old = texelFetch(uPlasticOld, c, 0);
  vec4 result;
  result.x = plasticEdge(rest.x, old.x, p00, p10, n00, n10);
  result.y = plasticEdge(rest.y, old.y, p00, p01, n00, n01);
  result.z = plasticEdge(rest.z, old.z, p00, p11, n00, n11);
  result.w = plasticEdge(rest.w, old.w, p01, p10, n01, n10);
  vec4 smoothed = vec4(0.0);
  float weight = 0.0;
  ivec2 maxCell = ivec2(uFrame.grid.zw) - 1;
  for (int oy = -1; oy <= 1; oy += 1) {
    for (int ox = -1; ox <= 1; ox += 1) {
      float wx = ox == 0 ? 2.0 : 1.0;
      float wy = oy == 0 ? 2.0 : 1.0;
      float w = wx * wy;
      ivec2 q = clamp(c + ivec2(ox, oy), ivec2(0), maxCell);
      smoothed += texelFetch(uPlasticOld, q, 0) * w;
      weight += w;
    }
  }
  outPlastic = mix(result, smoothed / weight, 0.18);
}`;

const WORK_SHADER = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uState;
uniform sampler2D uRest;
uniform sampler2D uPlasticOld;
uniform sampler2D uPlasticNew;
uniform sampler2D uMaterialA;
uniform sampler2D uWork;
uniform float uWorkAccumulate;
${FRAME_BLOCK}
out vec4 outWork;
float workEdge(float l0, float ep, float en, vec2 a, vec2 b, ivec2 na, ivec2 nb) {
  float len = length(b - a);
  float C = len - l0 * (1.0 + en);
  vec4 ma = texelFetch(uMaterialA, na, 0);
  vec4 mb = texelFetch(uMaterialA, nb, 0);
  float yieldStress = 0.5 * (ma.z + mb.z);
  float hardening = 0.5 * (ma.w + mb.w);
  float delta = abs(en - ep);
  return yieldStress * delta * (1.0 + hardening * abs(en)) + abs(C) * 1e-4;
}
void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  ivec2 n00 = c;
  ivec2 n10 = ivec2(c.x + 1, c.y);
  ivec2 n01 = ivec2(c.x, c.y + 1);
  ivec2 n11 = ivec2(c.x + 1, c.y + 1);
  vec2 p00 = texelFetch(uState, n00, 0).xy;
  vec2 p10 = texelFetch(uState, n10, 0).xy;
  vec2 p01 = texelFetch(uState, n01, 0).xy;
  vec2 p11 = texelFetch(uState, n11, 0).xy;
  vec4 rest = texelFetch(uRest, c, 0);
  vec4 old = texelFetch(uPlasticOld, c, 0);
  vec4 next = texelFetch(uPlasticNew, c, 0);
  vec4 delta;
  delta.x = workEdge(rest.x, old.x, next.x, p00, p10, n00, n10);
  delta.y = workEdge(rest.y, old.y, next.y, p00, p01, n00, n01);
  delta.z = workEdge(rest.z, old.z, next.z, p00, p11, n00, n11);
  delta.w = workEdge(rest.w, old.w, next.w, p01, p10, n01, n10);
  vec4 previous = vec4(0.0);
  if (uWorkAccumulate < 0.5) {
    previous = texelFetch(uWork, c, 0);
  }
  outWork = uWorkAccumulate > 0.5 ? delta : previous + delta;
}`;

export class XpbdSolver {
  private readonly gl: WebGL2RenderingContext;
  private readonly quad: WebGLVertexArrayObject;
  private readonly rest: Texture2D;
  private readonly materialA: Texture2D;
  private readonly materialB: Texture2D;
  private readonly inclusionId: Texture2D;
  private readonly dummyWork: Texture2D;
  private readonly stateTargets: readonly [RenderTarget, RenderTarget];
  private readonly plasticTargets: readonly [RenderTarget, RenderTarget];
  private readonly workTargets: readonly RenderTarget[];
  private readonly useBlend: boolean;
  private readonly p1: WebGLProgram;
  private readonly p2: WebGLProgram;
  private readonly p2bPlastic: WebGLProgram;
  private readonly p2bWork: WebGLProgram;
  private readonly uP1State: WebGLUniformLocation | null;
  private readonly uP2State: WebGLUniformLocation | null;
  private readonly uP2Rest: WebGLUniformLocation | null;
  private readonly uP2Plastic: WebGLUniformLocation | null;
  private readonly uP2MaterialA: WebGLUniformLocation | null;
  private readonly uP2MaterialB: WebGLUniformLocation | null;
  private readonly uPlasticState: WebGLUniformLocation | null;
  private readonly uPlasticRest: WebGLUniformLocation | null;
  private readonly uPlasticOld: WebGLUniformLocation | null;
  private readonly uPlasticMaterialA: WebGLUniformLocation | null;
  private readonly uPlasticMaterialB: WebGLUniformLocation | null;
  private readonly uWorkState: WebGLUniformLocation | null;
  private readonly uWorkRest: WebGLUniformLocation | null;
  private readonly uWorkOld: WebGLUniformLocation | null;
  private readonly uWorkNew: WebGLUniformLocation | null;
  private readonly uWorkMaterialA: WebGLUniformLocation | null;
  private readonly uWorkTexture: WebGLUniformLocation | null;
  private readonly uWorkAccumulate: WebGLUniformLocation | null;
  private stateIndex = 0;
  private plasticIndex = 0;
  private workIndex = 0;

  constructor(gl: WebGL2RenderingContext, compiled: CompiledContent) {
    this.gl = gl;
    this.useBlend = gl.getExtension("EXT_float_blend") !== null;
    this.quad = createQuadVAO(gl);

    const initialState = new Float32Array(SIM_N * 4);
    for (let iy = 0; iy < SIM_NY; iy += 1) {
      for (let ix = 0; ix < SIM_NX; ix += 1) {
        const base = (iy * SIM_NX + ix) * 4;
        const x = ix * LATTICE_DX;
        const y = iy * LATTICE_DY;
        initialState[base] = x;
        initialState[base + 1] = y;
        initialState[base + 2] = x;
        initialState[base + 3] = y;
      }
    }

    const nodeSpec = {
      width: SIM_NX,
      height: SIM_NY,
      internalFormat: gl.RGBA32F,
      format: gl.RGBA,
      type: gl.FLOAT,
    } as const;
    const cellSpec = {
      width: SIM_NX - 1,
      height: SIM_NY - 1,
      internalFormat: gl.RGBA32F,
      format: gl.RGBA,
      type: gl.FLOAT,
    } as const;

    this.stateTargets = [
      createRenderTarget(gl, [{ ...nodeSpec, data: initialState }]),
      createRenderTarget(gl, [{ ...nodeSpec, data: initialState }]),
    ];
    this.plasticTargets = [
      createRenderTarget(gl, [{ ...cellSpec, data: null }]),
      createRenderTarget(gl, [{ ...cellSpec, data: null }]),
    ];
    this.workTargets = this.useBlend
      ? [createRenderTarget(gl, [{ ...cellSpec, data: null }])]
      : [
          createRenderTarget(gl, [{ ...cellSpec, data: null }]),
          createRenderTarget(gl, [{ ...cellSpec, data: null }]),
        ];

    this.rest = createTexture(gl, {
      ...cellSpec,
      data: compiled.restLengths,
    });
    this.materialA = createTexture(gl, {
      ...nodeSpec,
      data: compiled.materialA,
    });
    this.materialB = createTexture(gl, {
      width: SIM_NX,
      height: SIM_NY,
      internalFormat: gl.RG16F,
      format: gl.RG,
      type: gl.FLOAT,
      data: compiled.materialB,
    });
    this.inclusionId = createTexture(gl, {
      width: SIM_NX,
      height: SIM_NY,
      internalFormat: gl.R8,
      format: gl.RED,
      type: gl.UNSIGNED_BYTE,
      data: compiled.inclusionId,
    });
    this.dummyWork = createTexture(gl, {
      width: 1,
      height: 1,
      internalFormat: gl.RGBA8,
      format: gl.RGBA,
      type: gl.UNSIGNED_BYTE,
      data: new Uint8Array(4),
    });

    this.p1 = createProgram(gl, VERTEX_SHADER, PREDICT_SHADER, "P1 predict");
    this.p2 = createProgram(gl, VERTEX_SHADER, SOLVE_SHADER, "P2 solve");
    this.p2bPlastic = createProgram(
      gl,
      VERTEX_SHADER,
      PLASTIC_SHADER,
      "P2b plasticity",
    );
    this.p2bWork = createProgram(gl, VERTEX_SHADER, WORK_SHADER, "P2b work");

    this.uP1State = gl.getUniformLocation(this.p1, "uState");
    this.uP2State = gl.getUniformLocation(this.p2, "uState");
    this.uP2Rest = gl.getUniformLocation(this.p2, "uRest");
    this.uP2Plastic = gl.getUniformLocation(this.p2, "uPlastic");
    this.uP2MaterialA = gl.getUniformLocation(this.p2, "uMaterialA");
    this.uP2MaterialB = gl.getUniformLocation(this.p2, "uMaterialB");
    this.uPlasticState = gl.getUniformLocation(this.p2bPlastic, "uState");
    this.uPlasticRest = gl.getUniformLocation(this.p2bPlastic, "uRest");
    this.uPlasticOld = gl.getUniformLocation(this.p2bPlastic, "uPlasticOld");
    this.uPlasticMaterialA = gl.getUniformLocation(this.p2bPlastic, "uMaterialA");
    this.uPlasticMaterialB = gl.getUniformLocation(this.p2bPlastic, "uMaterialB");
    this.uWorkState = gl.getUniformLocation(this.p2bWork, "uState");
    this.uWorkRest = gl.getUniformLocation(this.p2bWork, "uRest");
    this.uWorkOld = gl.getUniformLocation(this.p2bWork, "uPlasticOld");
    this.uWorkNew = gl.getUniformLocation(this.p2bWork, "uPlasticNew");
    this.uWorkMaterialA = gl.getUniformLocation(this.p2bWork, "uMaterialA");
    this.uWorkTexture = gl.getUniformLocation(this.p2bWork, "uWork");
    this.uWorkAccumulate = gl.getUniformLocation(this.p2bWork, "uWorkAccumulate");
  }

  get stateTexture(): Texture2D {
    return this.stateTargets[this.stateIndex]!.textures[0]!;
  }

  get inclusionIdTexture(): Texture2D {
    return this.inclusionId;
  }

  get materialATexture(): Texture2D {
    return this.materialA;
  }

  get plasticTexture(): Texture2D {
    return this.plasticTargets[this.plasticIndex]!.textures[0]!;
  }

  get workTexture(): Texture2D {
    const index = this.useBlend ? 0 : this.workIndex;
    return this.workTargets[index]!.textures[0]!;
  }

  warmup(substeps: number, iterations: number): void {
    for (let i = 0; i < substeps; i += 1) {
      this.step(iterations);
    }
  }

  step(iterations: number): void {
    const gl = this.gl;
    const stateRead = this.stateTargets[this.stateIndex]!;
    const stateWrite = this.stateTargets[1 - this.stateIndex]!;

    gl.useProgram(this.p1);
    bindTexture(gl, 0, stateRead.textures[0]!, this.uP1State);
    this.draw(stateWrite, this.p1);
    this.stateIndex = 1 - this.stateIndex;

    for (let i = 0; i < iterations; i += 1) {
      const read = this.stateTargets[this.stateIndex]!;
      const write = this.stateTargets[1 - this.stateIndex]!;
      gl.useProgram(this.p2);
      bindTexture(gl, 0, read.textures[0]!, this.uP2State);
      bindTexture(gl, 1, this.rest, this.uP2Rest);
      bindTexture(
        gl,
        2,
        this.plasticTargets[this.plasticIndex]!.textures[0]!,
        this.uP2Plastic,
      );
      bindTexture(gl, 3, this.materialA, this.uP2MaterialA);
      bindTexture(gl, 4, this.materialB, this.uP2MaterialB);
      this.draw(write, this.p2);
      this.stateIndex = 1 - this.stateIndex;
    }

    const plasticRead = this.plasticTargets[this.plasticIndex]!;
    const plasticWrite = this.plasticTargets[1 - this.plasticIndex]!;
    gl.useProgram(this.p2bPlastic);
    bindTexture(
      gl,
      0,
      this.stateTargets[this.stateIndex]!.textures[0]!,
      this.uPlasticState,
    );
    bindTexture(gl, 1, this.rest, this.uPlasticRest);
    bindTexture(gl, 2, plasticRead.textures[0]!, this.uPlasticOld);
    bindTexture(gl, 3, this.materialA, this.uPlasticMaterialA);
    bindTexture(gl, 4, this.materialB, this.uPlasticMaterialB);
    this.draw(plasticWrite, this.p2bPlastic);
    this.plasticIndex = 1 - this.plasticIndex;

    const oldPlastic = plasticRead.textures[0]!;
    const newPlastic = this.plasticTargets[this.plasticIndex]!.textures[0]!;
    gl.useProgram(this.p2bWork);
    bindTexture(
      gl,
      0,
      this.stateTargets[this.stateIndex]!.textures[0]!,
      this.uWorkState,
    );
    bindTexture(gl, 1, this.rest, this.uWorkRest);
    bindTexture(gl, 2, oldPlastic, this.uWorkOld);
    bindTexture(gl, 3, newPlastic, this.uWorkNew);
    bindTexture(gl, 4, this.materialA, this.uWorkMaterialA);
    gl.uniform1f(this.uWorkAccumulate, this.useBlend ? 1 : 0);

    if (this.useBlend) {
      bindTexture(gl, 5, this.dummyWork, this.uWorkTexture);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ONE, gl.ONE);
      this.draw(this.workTargets[0]!, this.p2bWork);
      gl.disable(gl.BLEND);
    } else {
      const workRead = this.workTargets[this.workIndex]!;
      const workWrite = this.workTargets[1 - this.workIndex]!;
      bindTexture(gl, 5, workRead.textures[0]!, this.uWorkTexture);
      this.draw(workWrite, this.p2bWork);
      this.workIndex = 1 - this.workIndex;
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindVertexArray(null);
  }

  dispose(): void {
    const gl = this.gl;
    gl.deleteProgram(this.p1);
    gl.deleteProgram(this.p2);
    gl.deleteProgram(this.p2bPlastic);
    gl.deleteProgram(this.p2bWork);
    gl.deleteVertexArray(this.quad);
    gl.deleteTexture(this.rest.texture);
    gl.deleteTexture(this.materialA.texture);
    gl.deleteTexture(this.materialB.texture);
    gl.deleteTexture(this.inclusionId.texture);
    gl.deleteTexture(this.dummyWork.texture);
    for (const target of this.stateTargets) {
      for (const texture of target.textures) {
        gl.deleteTexture(texture.texture);
      }
      gl.deleteFramebuffer(target.framebuffer);
    }
    for (const target of this.plasticTargets) {
      for (const texture of target.textures) {
        gl.deleteTexture(texture.texture);
      }
      gl.deleteFramebuffer(target.framebuffer);
    }
    for (const target of this.workTargets) {
      for (const texture of target.textures) {
        gl.deleteTexture(texture.texture);
      }
      gl.deleteFramebuffer(target.framebuffer);
    }
  }

  private draw(target: RenderTarget, program: WebGLProgram): void {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.viewport(0, 0, target.width, target.height);
    gl.useProgram(program);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
