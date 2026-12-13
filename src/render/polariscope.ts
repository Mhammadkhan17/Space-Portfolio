import {
  bindTexture,
  createProgram,
  createQuadVAO,
  createTexture,
  generateFringeLUT,
  type Texture2D,
} from "./gl";

const MAX_COSMIC_BODIES = 8;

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
  vec4 camera;
  vec4 scene;
} uFrame;`;

const VERTEX_SHADER = `#version 300 es
precision highp float;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

export interface CosmicBodyUniform {
  readonly shape: readonly [number, number, number, number];
  readonly color: readonly [number, number, number, number];
  readonly domain: readonly [number, number, number, number];
  readonly look: readonly [number, number, number, number];
}

const COMPOSITE_SHADER = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uStress;
uniform sampler2D uInvariants;
uniform sampler2D uAux;
uniform sampler2D uInclusionId;
uniform sampler2D uFringeLUT;
uniform vec4 uBodyShape[8];
uniform vec4 uBodyColor[8];
uniform vec4 uBodyDomain[8];
uniform vec4 uBodyLook[8];
${FRAME_BLOCK}
out vec4 outColor;

vec4 cubicWeights(float t) {
  float t2 = t * t;
  float t3 = t2 * t;
  return vec4(
    -0.5 * t3 + t2 - 0.5 * t,
     1.5 * t3 - 2.5 * t2 + 1.0,
    -1.5 * t3 + 2.0 * t2 + 0.5 * t,
     0.5 * t3 - 0.5 * t2
  );
}

vec4 bicubic(sampler2D tex, vec2 uv, ivec2 size) {
  vec2 coord = uv * vec2(size) - 0.5;
  ivec2 base = ivec2(floor(coord));
  vec2 f = coord - vec2(base);
  vec4 wx = cubicWeights(f.x);
  vec4 wy = cubicWeights(f.y);
  ivec2 lo = ivec2(0);
  ivec2 hi = size - 1;
  vec4 c00 = texelFetch(tex, clamp(base + ivec2(-1, -1), lo, hi), 0);
  vec4 c10 = texelFetch(tex, clamp(base + ivec2(0, -1), lo, hi), 0);
  vec4 c20 = texelFetch(tex, clamp(base + ivec2(1, -1), lo, hi), 0);
  vec4 c30 = texelFetch(tex, clamp(base + ivec2(2, -1), lo, hi), 0);
  vec4 c01 = texelFetch(tex, clamp(base + ivec2(-1, 0), lo, hi), 0);
  vec4 c11 = texelFetch(tex, clamp(base + ivec2(0, 0), lo, hi), 0);
  vec4 c21 = texelFetch(tex, clamp(base + ivec2(1, 0), lo, hi), 0);
  vec4 c31 = texelFetch(tex, clamp(base + ivec2(2, 0), lo, hi), 0);
  vec4 c02 = texelFetch(tex, clamp(base + ivec2(-1, 1), lo, hi), 0);
  vec4 c12 = texelFetch(tex, clamp(base + ivec2(0, 1), lo, hi), 0);
  vec4 c22 = texelFetch(tex, clamp(base + ivec2(1, 1), lo, hi), 0);
  vec4 c32 = texelFetch(tex, clamp(base + ivec2(2, 1), lo, hi), 0);
  vec4 c03 = texelFetch(tex, clamp(base + ivec2(-1, 2), lo, hi), 0);
  vec4 c13 = texelFetch(tex, clamp(base + ivec2(0, 2), lo, hi), 0);
  vec4 c23 = texelFetch(tex, clamp(base + ivec2(1, 2), lo, hi), 0);
  vec4 c33 = texelFetch(tex, clamp(base + ivec2(2, 2), lo, hi), 0);
  vec4 row0 = c00 * wx.x + c10 * wx.y + c20 * wx.z + c30 * wx.w;
  vec4 row1 = c01 * wx.x + c11 * wx.y + c21 * wx.z + c31 * wx.w;
  vec4 row2 = c02 * wx.x + c12 * wx.y + c22 * wx.z + c32 * wx.w;
  vec4 row3 = c03 * wx.x + c13 * wx.y + c23 * wx.z + c33 * wx.w;
  return row0 * wy.x + row1 * wy.y + row2 * wy.z + row3 * wy.w;
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float total = 0.0;
  float amp = 0.55;
  for (int i = 0; i < 4; i++) {
    total += valueNoise(p) * amp;
    p = p * 2.03 + 17.1;
    amp *= 0.5;
  }
  return total;
}

float starLayer(vec2 p, float scale, float seed) {
  vec2 g = floor(p * scale);
  vec2 f = fract(p * scale);
  float h = hash21(g + seed);
  float present = smoothstep(0.90, 1.0, h);
  vec2 center = vec2(hash21(g + seed + 11.3), hash21(g + seed + 27.1));
  float d = length(f - center);
  float twinkle = 0.55 + 0.45 * sin(uFrame.resolutionTime.z * (0.8 + h * 2.4) + h * 40.0);
  return present * twinkle * exp(-d * d * 220.0);
}

void main() {
  vec2 res = uFrame.resolutionTime.xy;
  vec2 p = (gl_FragCoord.xy - 0.5 * res) / res.y;
  float time = uFrame.resolutionTime.z;
  vec2 drift = uFrame.camera.xy * vec2(1.6, 1.1) + vec2(uFrame.scene.x * 0.018, -uFrame.scene.x * 0.013);
  vec2 np = p * 1.15 + drift;

  float nebula = fbm(np * 1.35 + vec2(time * 0.004, -time * 0.003) + 3.1);
  float dust = fbm(np * 2.6 - 5.7);
  vec3 color = vec3(0.004, 0.006, 0.015);
  color += mix(vec3(0.012, 0.022, 0.056), vec3(0.085, 0.03, 0.11), nebula) * (0.72 + 0.6 * dust);
  color += vec3(0.018, 0.075, 0.095) * smoothstep(0.55, 0.95, dust) * 0.75;
  color += vec3(0.10, 0.03, 0.16) * smoothstep(0.62, 0.98, nebula) * 0.35;

  float intro = clamp(uFrame.scene.x, 0.0, 1.0);
  float introEase = intro * intro * (3.0 - 2.0 * intro);
  float scatter = sin(introEase * 3.14159265);
  vec2 scatterP = p / (1.0 + scatter * 2.2);

  float s1 = starLayer(scatterP + drift * 0.38, 24.0, 1.7);
  float s2 = starLayer(scatterP + drift * 0.72, 54.0, 9.3);
  color += vec3(1.0, 0.86, 0.66) * s1 * 0.9;
  color += vec3(0.68, 0.82, 1.0) * s2 * 0.62;
  color += vec3(0.05, 0.045, 0.085) * exp(-abs(p.y + 0.16) * 3.0) * 0.8;

  float reducedMotion = uFrame.scene.w > 0.5 ? 1.0 : 0.0;
  float spin = time * (1.0 - reducedMotion) * 0.035;
  float cs = cos(spin);
  float sn = sin(spin);
  vec2 galaxyP = mat2(cs, -sn, sn, cs) * p;
  galaxyP.y *= 1.55;
  float galaxyZoom = 1.0 + (1.0 - reducedMotion) * smoothstep(0.0, 0.94, introEase) * 1.8;
  float zoomAtten = 1.0 / (1.0 + galaxyZoom * 0.7);
  vec2 gz = galaxyP / galaxyZoom;
  float gr = length(gz);
  float ga = atan(gz.y, gz.x);
  float radial = max(gr, 0.0001);
  float spiralAngle = atan(gz.y, gz.x) - log(radial) * 1.6;
  float armA = smoothstep(-0.18, 0.18, cos(spiralAngle)) * smoothstep(0.2, 1.0, radial);
  float armB = smoothstep(-0.18, 0.18, cos(spiralAngle - 3.14159265)) * smoothstep(0.2, 1.0, radial);
  float armPresence = clamp(armA + armB, 0.0, 1.0);
  float core = exp(-radial * radial * 120.0);
  float bulge = exp(-radial * radial * 32.0);
  float disk = exp(-radial * 3.2);
  float arms = disk * smoothstep(0.15, 0.9, radial) * (0.2 + 0.8 * armPresence);
  float galaxyDust = disk * (1.0 - smoothstep(0.1, 0.95, armPresence)) * 0.85;
  vec3 galaxy = mix(vec3(0.08, 0.12, 0.22), vec3(0.3, 0.45, 0.9), 0.4) * disk;
  galaxy += mix(vec3(0.4, 0.6, 1.0), vec3(0.9, 0.4, 0.8), armPresence) * arms;
  galaxy += galaxyDust * vec3(0.45, 0.16, 0.2) * zoomAtten;
  galaxy += vec3(0.96, 0.96, 1.0) * core * 1.4 * zoomAtten;
  galaxy += vec3(1.0, 0.72, 0.45) * bulge * 0.55 * zoomAtten;
  vec2 companionP = gz - vec2(0.32, -0.21);
  float companion = exp(-dot(companionP, companionP) * 95.0);
  float companionCore = exp(-dot(companionP, companionP) * 700.0);
  galaxy += vec3(0.54, 0.63, 0.92) * companion * 0.35 * zoomAtten;
  galaxy += vec3(0.9, 0.9, 1.0) * companionCore * 0.25 * zoomAtten;
  vec2 sparkCell = floor(gz * 42.0);
  vec2 sparkLocal = fract(gz * 42.0) - 0.5;
  float sparkHash = hash21(sparkCell + 19.7);
  float sparkle = smoothstep(0.93, 1.0, sparkHash) * exp(-dot(sparkLocal, sparkLocal) * 70.0);
  galaxy += vec3(0.72, 0.84, 1.0) * sparkle * (0.25 + 0.85 * armPresence);
  float galaxyFade = 1.0 - smoothstep(0.35, 0.85, introEase);
  galaxy = galaxy / (1.0 + galaxy * 0.55);
  color += galaxy * galaxyFade;

  float transition = smoothstep(0.5, 0.75, introEase) * (1.0 - smoothstep(0.75, 0.95, introEase));
  color += vec3(1.0) * transition * 0.9;

  int count = clamp(int(uFrame.scene.z + 0.5), 0, 8);
  ivec2 size = ivec2(uFrame.grid.xy);
  vec2 pix = gl_FragCoord.xy / res.y;

  for (int i = 0; i < 8; i++) {
    if (i >= count) {
      break;
    }
    vec4 shape = uBodyShape[i];
    if (shape.w <= 0.01 || shape.z <= 0.0) {
      continue;
    }
    vec2 nrm = (pix - shape.xy) / max(shape.z, 0.0001);
    float dist = length(nrm);
    if (dist > 1.9) {
      continue;
    }

    vec4 bodyDomain = uBodyDomain[i];
    vec4 tint = uBodyColor[i];
    vec4 look = uBodyLook[i];
    float opacity = shape.w;
    float focus = clamp(look.z, 0.0, 1.0);
    vec2 domainUv = clamp(bodyDomain.xy + nrm * bodyDomain.zw, vec2(0.002), vec2(0.998));
    vec4 stressSample = bicubic(uStress, domainUv, size);
    float N = bicubic(uInvariants, domainUv, size).x;

    vec3 normal = vec3(nrm, sqrt(max(0.0, 1.0 - min(1.0, dist * dist))));
    vec3 lightDir = normalize(vec3(-0.45, 0.55, 0.8));
    float diffuse = max(dot(normal, lightDir), 0.0);
    float fresnel = pow(1.0 - clamp(normal.z, 0.0, 1.0), 2.2);
    float bands = 0.5 + 0.5 * cos(6.28318530718 * (N - 0.35));
    float bandMask = smoothstep(0.45, 0.96, bands) * (0.35 + 0.65 * focus);

    vec3 body = tint.rgb * (0.10 + 0.34 * diffuse);
    body += tint.rgb * fresnel * (0.55 + 0.35 * focus);
    body += stressSample.rgb * tint.rgb * 0.18;
    body += mix(vec3(0.9, 0.95, 1.0), tint.rgb, 0.55) * bands * 0.16;
    body += tint.rgb * bandMask * 0.12;
    float spec = pow(max(dot(reflect(-lightDir, normal), vec3(0.0, 0.0, 1.0)), 0.0), 18.0);
    body += vec3(1.0, 0.93, 0.82) * spec * 0.5;
    body *= mix(0.55, 1.0, 1.0 - smoothstep(0.3, 1.0, dist));

    float disc = 1.0 - smoothstep(0.965, 1.0, dist);
    color = mix(color, body, disc * opacity);
    float ring = smoothstep(0.035, 0.0, abs(dist - 1.0)) * (0.18 + 0.55 * focus);
    color += tint.rgb * ring * opacity * 0.55;
    float halo = exp(-max(0.0, dist - 1.0) * 7.0) * (1.0 - disc);
    color += tint.rgb * halo * opacity * (0.12 + 0.22 * focus);
  }

  color *= 1.0 - 0.10 * smoothstep(0.2, 1.2, length(p));
  color += vec3(hash21(gl_FragCoord.xy + time) - 0.5) * 0.008;
  outColor = vec4(max(color, vec3(0.0)), 1.0);
}`;

export class Polariscope {
  private readonly gl: WebGL2RenderingContext;
  private readonly quad: WebGLVertexArrayObject;
  private readonly lut: Texture2D;
  private readonly program: WebGLProgram;
  private readonly uStress: WebGLUniformLocation | null;
  private readonly uInvariants: WebGLUniformLocation | null;
  private readonly uAux: WebGLUniformLocation | null;
  private readonly uInclusionId: WebGLUniformLocation | null;
  private readonly uFringeLUT: WebGLUniformLocation | null;
  private readonly uBodyShape: WebGLUniformLocation | null;
  private readonly uBodyColor: WebGLUniformLocation | null;
  private readonly uBodyDomain: WebGLUniformLocation | null;
  private readonly uBodyLook: WebGLUniformLocation | null;
  private readonly bodyShape = new Float32Array(MAX_COSMIC_BODIES * 4);
  private readonly bodyColor = new Float32Array(MAX_COSMIC_BODIES * 4);
  private readonly bodyDomain = new Float32Array(MAX_COSMIC_BODIES * 4);
  private readonly bodyLook = new Float32Array(MAX_COSMIC_BODIES * 4);

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.quad = createQuadVAO(gl);
    const lutData = generateFringeLUT();
    this.lut = createTexture(gl, {
      width: lutData.length / 4,
      height: 1,
      internalFormat: gl.RGBA8,
      format: gl.RGBA,
      type: gl.UNSIGNED_BYTE,
      filter: gl.NEAREST,
      data: lutData,
    });
    this.program = createProgram(gl, VERTEX_SHADER, COMPOSITE_SHADER, "P5 composite");
    this.uStress = gl.getUniformLocation(this.program, "uStress");
    this.uInvariants = gl.getUniformLocation(this.program, "uInvariants");
    this.uAux = gl.getUniformLocation(this.program, "uAux");
    this.uInclusionId = gl.getUniformLocation(this.program, "uInclusionId");
    this.uFringeLUT = gl.getUniformLocation(this.program, "uFringeLUT");
    this.uBodyShape = gl.getUniformLocation(this.program, "uBodyShape[0]");
    this.uBodyColor = gl.getUniformLocation(this.program, "uBodyColor[0]");
    this.uBodyDomain = gl.getUniformLocation(this.program, "uBodyDomain[0]");
    this.uBodyLook = gl.getUniformLocation(this.program, "uBodyLook[0]");
  }

  render(
    target: WebGLFramebuffer | null,
    width: number,
    height: number,
    stress: Texture2D,
    invariants: Texture2D,
    aux: Texture2D,
    inclusionId: Texture2D,
    bodies: readonly CosmicBodyUniform[],
  ): void {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.viewport(0, 0, width, height);
    gl.useProgram(this.program);
    bindTexture(gl, 0, stress, this.uStress);
    bindTexture(gl, 1, invariants, this.uInvariants);
    bindTexture(gl, 2, aux, this.uAux);
    bindTexture(gl, 3, inclusionId, this.uInclusionId);
    bindTexture(gl, 4, this.lut, this.uFringeLUT);
    const count = Math.min(MAX_COSMIC_BODIES, bodies.length);
    this.bodyShape.fill(0);
    this.bodyColor.fill(0);
    this.bodyDomain.fill(0);
    this.bodyLook.fill(0);
    for (let index = 0; index < count; index += 1) {
      const body = bodies[index]!;
      const base = index * 4;
      this.bodyShape.set(body.shape, base);
      this.bodyColor.set(body.color, base);
      this.bodyDomain.set(body.domain, base);
      this.bodyLook.set(body.look, base);
    }
    if (this.uBodyShape !== null) {
      gl.uniform4fv(this.uBodyShape, this.bodyShape);
    }
    if (this.uBodyColor !== null) {
      gl.uniform4fv(this.uBodyColor, this.bodyColor);
    }
    if (this.uBodyDomain !== null) {
      gl.uniform4fv(this.uBodyDomain, this.bodyDomain);
    }
    if (this.uBodyLook !== null) {
      gl.uniform4fv(this.uBodyLook, this.bodyLook);
    }
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.bindVertexArray(null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  dispose(): void {
    const gl = this.gl;
    gl.deleteProgram(this.program);
    gl.deleteVertexArray(this.quad);
    gl.deleteTexture(this.lut.texture);
  }
}
