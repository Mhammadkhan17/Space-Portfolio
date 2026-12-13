import { SIM_NX, SIM_NY } from "../core/constants";
import {
  bindTexture,
  createProgram,
  createQuadVAO,
  createRenderTarget,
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

const STRESS_SHADER = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uState;
uniform sampler2D uMaterialA;
${FRAME_BLOCK}
layout(location = 0) out vec4 outStress;
layout(location = 1) out vec4 outDisp;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 grid = ivec2(uFrame.grid.xy);
  vec4 s = texelFetch(uState, p, 0);
  vec2 rest = vec2(float(p.x) * uFrame.domain.z, float(p.y) * uFrame.domain.w);
  vec2 u = s.xy - rest;
  ivec2 xl = ivec2(max(p.x - 1, 0), p.y);
  ivec2 xr = ivec2(min(p.x + 1, grid.x - 1), p.y);
  ivec2 yd = ivec2(p.x, max(p.y - 1, 0));
  ivec2 yu = ivec2(p.x, min(p.y + 1, grid.y - 1));
  vec2 rl = vec2(float(xl.x) * uFrame.domain.z, float(xl.y) * uFrame.domain.w);
  vec2 rr = vec2(float(xr.x) * uFrame.domain.z, float(xr.y) * uFrame.domain.w);
  vec2 rd = vec2(float(yd.x) * uFrame.domain.z, float(yd.y) * uFrame.domain.w);
  vec2 ru = vec2(float(yu.x) * uFrame.domain.z, float(yu.y) * uFrame.domain.w);
  vec2 uxl = texelFetch(uState, xl, 0).xy - rl;
  vec2 uxr = texelFetch(uState, xr, 0).xy - rr;
  vec2 uyd = texelFetch(uState, yd, 0).xy - rd;
  vec2 uyu = texelFetch(uState, yu, 0).xy - ru;
  float inv2dx = 1.0 / (2.0 * uFrame.domain.z);
  float inv2dy = 1.0 / (2.0 * uFrame.domain.w);
  float exx = (uxr.x - uxl.x) * inv2dx;
  float eyy = (uyu.y - uyd.y) * inv2dy;
  float exy = 0.5 * ((uyu.x - uyd.x) * inv2dy + (uxr.y - uxl.y) * inv2dx);
  vec4 mat = texelFetch(uMaterialA, p, 0);
  float lambda = mat.x;
  float mu = mat.y;
  float div = exx + eyy;
  float sxx = lambda * div + 2.0 * mu * exx;
  float syy = lambda * div + 2.0 * mu * eyy;
  float sxy = 2.0 * mu * exy;
  float vm = sqrt(max(0.0, sxx * sxx - sxx * syy + syy * syy + 3.0 * sxy * sxy));
  outStress = vec4(sxx, syy, sxy, vm);
  outDisp = vec4(u, 0.0, 0.0);
}`;

const INVARIANT_SHADER = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uStress;
uniform sampler2D uState;
uniform sampler2D uInclusionId;
${FRAME_BLOCK}
layout(location = 0) out vec4 outInvariants;
layout(location = 1) out vec4 outAux;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  ivec2 grid = ivec2(uFrame.grid.xy);
  vec4 stress = texelFetch(uStress, p, 0);
  float sxx = stress.x;
  float syy = stress.y;
  float sxy = stress.z;
  float vm = stress.w;
  float radius = sqrt(0.25 * (sxx - syy) * (sxx - syy) + sxy * sxy);
  float N = (2.0 * radius) / max(uFrame.stressParams.x, 1e-6);
  N = clamp(N, 0.0, uFrame.stressParams.z);
  float j2norm = vm / max(uFrame.stressParams.y, 1e-6);
  ivec2 xl = ivec2(max(p.x - 1, 0), p.y);
  ivec2 xr = ivec2(min(p.x + 1, grid.x - 1), p.y);
  ivec2 yd = ivec2(p.x, max(p.y - 1, 0));
  ivec2 yu = ivec2(p.x, min(p.y + 1, grid.y - 1));
  vec2 rl = vec2(float(xl.x) * uFrame.domain.z, float(xl.y) * uFrame.domain.w);
  vec2 rr = vec2(float(xr.x) * uFrame.domain.z, float(xr.y) * uFrame.domain.w);
  vec2 rd = vec2(float(yd.x) * uFrame.domain.z, float(yd.y) * uFrame.domain.w);
  vec2 ru = vec2(float(yu.x) * uFrame.domain.z, float(yu.y) * uFrame.domain.w);
  vec2 uxl = texelFetch(uState, xl, 0).xy - rl;
  vec2 uxr = texelFetch(uState, xr, 0).xy - rr;
  vec2 uyd = texelFetch(uState, yd, 0).xy - rd;
  vec2 uyu = texelFetch(uState, yu, 0).xy - ru;
  float inv2dx = 1.0 / (2.0 * uFrame.domain.z);
  float inv2dy = 1.0 / (2.0 * uFrame.domain.w);
  float exx = (uxr.x - uxl.x) * inv2dx;
  float eyy = (uyu.y - uyd.y) * inv2dy;
  float compression = max(0.0, -(exx + eyy)) * uFrame.stressParams.w;
  float id = texelFetch(uInclusionId, p, 0).r;
  outInvariants = vec4(N, j2norm, 0.0, 1.0);
  outAux = vec4(compression, id, 0.0, 1.0);
}`;

export class StressSolver {
  private readonly gl: WebGL2RenderingContext;
  private readonly quad: WebGLVertexArrayObject;
  private readonly materialA: Texture2D;
  private readonly inclusionId: Texture2D;
  private readonly stressTarget: RenderTarget;
  private readonly invariantTarget: RenderTarget;
  private readonly p3a: WebGLProgram;
  private readonly p3b: WebGLProgram;
  private readonly uStressState: WebGLUniformLocation | null;
  private readonly uStressMaterialA: WebGLUniformLocation | null;
  private readonly uInvariantStress: WebGLUniformLocation | null;
  private readonly uInvariantState: WebGLUniformLocation | null;
  private readonly uInvariantId: WebGLUniformLocation | null;

  constructor(
    gl: WebGL2RenderingContext,
    materialA: Texture2D,
    inclusionId: Texture2D,
  ) {
    this.gl = gl;
    this.materialA = materialA;
    this.inclusionId = inclusionId;
    this.quad = createQuadVAO(gl);

    this.stressTarget = createRenderTarget(gl, [
      {
        width: SIM_NX,
        height: SIM_NY,
        internalFormat: gl.RGBA32F,
        format: gl.RGBA,
        type: gl.FLOAT,
      },
      {
        width: SIM_NX,
        height: SIM_NY,
        internalFormat: gl.RG16F,
        format: gl.RG,
        type: gl.FLOAT,
      },
    ]);
    this.invariantTarget = createRenderTarget(gl, [
      {
        width: SIM_NX,
        height: SIM_NY,
        internalFormat: gl.RG16F,
        format: gl.RG,
        type: gl.FLOAT,
      },
      {
        width: SIM_NX,
        height: SIM_NY,
        internalFormat: gl.RG16F,
        format: gl.RG,
        type: gl.FLOAT,
      },
    ]);

    this.p3a = createProgram(gl, VERTEX_SHADER, STRESS_SHADER, "P3a stress");
    this.p3b = createProgram(
      gl,
      VERTEX_SHADER,
      INVARIANT_SHADER,
      "P3b invariants",
    );
    this.uStressState = gl.getUniformLocation(this.p3a, "uState");
    this.uStressMaterialA = gl.getUniformLocation(this.p3a, "uMaterialA");
    this.uInvariantStress = gl.getUniformLocation(this.p3b, "uStress");
    this.uInvariantState = gl.getUniformLocation(this.p3b, "uState");
    this.uInvariantId = gl.getUniformLocation(this.p3b, "uInclusionId");
  }

  get stressTexture(): Texture2D {
    return this.stressTarget.textures[0]!;
  }

  get dispTexture(): Texture2D {
    return this.stressTarget.textures[1]!;
  }

  get invariantsTexture(): Texture2D {
    return this.invariantTarget.textures[0]!;
  }

  get auxTexture(): Texture2D {
    return this.invariantTarget.textures[1]!;
  }

  step(state: Texture2D): void {
    const gl = this.gl;
    gl.useProgram(this.p3a);
    bindTexture(gl, 0, state, this.uStressState);
    bindTexture(gl, 1, this.materialA, this.uStressMaterialA);
    this.draw(this.stressTarget, this.p3a);

    gl.useProgram(this.p3b);
    bindTexture(gl, 0, this.stressTexture, this.uInvariantStress);
    bindTexture(gl, 1, state, this.uInvariantState);
    bindTexture(gl, 2, this.inclusionId, this.uInvariantId);
    this.draw(this.invariantTarget, this.p3b);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindVertexArray(null);
  }

  dispose(): void {
    const gl = this.gl;
    gl.deleteProgram(this.p3a);
    gl.deleteProgram(this.p3b);
    gl.deleteVertexArray(this.quad);
    for (const target of [this.stressTarget, this.invariantTarget]) {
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
