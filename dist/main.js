// src/core/constants.ts
var SIM_NX = 384;
var SIM_NY = 216;
var SIM_N = SIM_NX * SIM_NY;
var SIM_CELLS = (SIM_NX - 1) * (SIM_NY - 1);
var DOMAIN_WIDTH = 16 / 9;
var DOMAIN_HEIGHT = 1;
var DOMAIN_ASPECT = DOMAIN_WIDTH / DOMAIN_HEIGHT;
var LATTICE_DX = DOMAIN_WIDTH / (SIM_NX - 1);
var LATTICE_DY = DOMAIN_HEIGHT / (SIM_NY - 1);
var LATTICE_DIAGONAL = Math.hypot(LATTICE_DX, LATTICE_DY);
var FIXED_DT = 1 / 120;
var FRINGE_SCALE = 0.03;
var MAX_SUBSTEPS = 4;
var MAX_PROJECTS = 24;
var MAX_INCLUSIONS = 24;
var SDF_GRID = 18;
var SDF_SLOTS = SDF_GRID * SDF_GRID;
var CLEAR_R = 5 / 255;
var CLEAR_G = 6 / 255;
var CLEAR_B = 8 / 255;
var CLEAR_A = 1;

// src/core/math.ts
var TAU = Math.PI * 2;
var GOLDEN_RATIO_CONJUGATE = 0.6180339887498949;
function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}
function saturate(value) {
  return clamp(value, 0, 1);
}
function smoothstep(edge0, edge1, x) {
  if (edge0 === edge1) {
    return x < edge0 ? 0 : 1;
  }
  const t = saturate((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

// src/core/scheduler.ts
class FixedStepScheduler {
  fixedDt;
  maxSubSteps;
  accumulator = 0;
  lastTime = null;
  elapsedTime = 0;
  currentTick = 0;
  constructor(options = {}) {
    const fixedDt = options.fixedDt ?? FIXED_DT;
    const maxSubSteps = options.maxSubSteps ?? MAX_SUBSTEPS;
    if (!Number.isFinite(fixedDt) || fixedDt <= 0) {
      throw new RangeError("FixedStepScheduler: fixedDt must be finite and > 0");
    }
    if (!Number.isInteger(maxSubSteps) || maxSubSteps < 1) {
      throw new RangeError("FixedStepScheduler: maxSubSteps must be an integer >= 1");
    }
    this.fixedDt = fixedDt;
    this.maxSubSteps = maxSubSteps;
  }
  get tick() {
    return this.currentTick;
  }
  get elapsed() {
    return this.elapsedTime;
  }
  get interpolation() {
    return this.accumulator / this.fixedDt;
  }
  reset(nowSeconds = null) {
    if (nowSeconds !== null && !Number.isFinite(nowSeconds)) {
      throw new RangeError("FixedStepScheduler.reset: nowSeconds must be finite");
    }
    this.accumulator = 0;
    this.lastTime = nowSeconds;
    this.elapsedTime = 0;
    this.currentTick = 0;
  }
  advance(nowSeconds, step) {
    if (!Number.isFinite(nowSeconds)) {
      throw new RangeError("FixedStepScheduler.advance: nowSeconds must be finite");
    }
    if (this.lastTime === null) {
      this.lastTime = nowSeconds;
      return 0;
    }
    let delta = nowSeconds - this.lastTime;
    this.lastTime = nowSeconds;
    if (delta < 0) {
      delta = 0;
    }
    const maxDelta = this.fixedDt * this.maxSubSteps;
    if (delta > maxDelta) {
      delta = maxDelta;
    }
    this.accumulator += delta;
    let steps = 0;
    while (this.accumulator >= this.fixedDt && steps < this.maxSubSteps) {
      step(this.fixedDt, this.currentTick);
      this.currentTick += 1;
      this.elapsedTime += this.fixedDt;
      this.accumulator -= this.fixedDt;
      steps += 1;
    }
    if (this.accumulator >= this.fixedDt) {
      this.accumulator %= this.fixedDt;
    }
    return this.accumulator / this.fixedDt;
  }
}

// src/core/rng.ts
function halton(index, base) {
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

// src/content/compile.ts
var MIN_GAP = 0.28;
var PLACEMENT_X_MIN = 0.18 * DOMAIN_WIDTH;
var PLACEMENT_X_MAX = 0.82 * DOMAIN_WIDTH;
var PLACEMENT_Y_MIN = 0.24 * DOMAIN_HEIGHT;
var PLACEMENT_Y_MAX = 0.76 * DOMAIN_HEIGHT;
function inclusionRadius(shape) {
  return Math.max(shape.rx, shape.ry);
}
function inclusionContains(x, y, shape, cx, cy) {
  const cos = Math.cos(shape.angle);
  const sin = Math.sin(shape.angle);
  const dx = x - cx;
  const dy = y - cy;
  const lx = dx * cos + dy * sin;
  const ly = -dx * sin + dy * cos;
  const nx = lx / shape.rx;
  const ny = ly / shape.ry;
  if (shape.kind === "ellipse") {
    return nx * nx + ny * ny <= 1;
  }
  return Math.pow(Math.abs(nx), shape.exponent) + Math.pow(Math.abs(ny), shape.exponent) <= 1;
}
function resolvePlacements(manifest) {
  const placements = manifest.projects.map((project, index) => {
    const u = halton(index + 1, 2) - 0.5;
    const v = halton(index + 1, 3) - 0.5;
    const angle = TAU * (project.placementSeed * GOLDEN_RATIO_CONJUGATE - Math.floor(project.placementSeed * GOLDEN_RATIO_CONJUGATE));
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const rx = u * cos - v * sin;
    const ry = u * sin + v * cos;
    const cx = clamp(rx + 0.5, 0.18, 0.82) * DOMAIN_WIDTH;
    const cy = clamp(ry + 0.5, 0.24, 0.76) * DOMAIN_HEIGHT;
    return {
      project,
      radius: inclusionRadius(project.shape),
      cx,
      cy
    };
  });
  for (let iteration = 0;iteration < 64; iteration += 1) {
    let moved = false;
    for (let i = 0;i < placements.length; i += 1) {
      const a = placements[i];
      for (let j = i + 1;j < placements.length; j += 1) {
        const b = placements[j];
        let dx = b.cx - a.cx;
        let dy = b.cy - a.cy;
        let distance = Math.hypot(dx, dy);
        const minimum = a.radius + b.radius + MIN_GAP;
        if (distance >= minimum) {
          continue;
        }
        if (distance < 0.000000001) {
          const fallback = (i * 2.399963229728653 + j * 4.71238898038469) % TAU;
          dx = Math.cos(fallback);
          dy = Math.sin(fallback);
          distance = 1;
        }
        const nx = dx / distance;
        const ny = dy / distance;
        const push = (minimum - distance) * 0.5;
        a.cx -= nx * push;
        a.cy -= ny * push;
        b.cx += nx * push;
        b.cy += ny * push;
        moved = true;
      }
    }
    for (const placement of placements) {
      placement.cx = clamp(placement.cx, PLACEMENT_X_MIN, PLACEMENT_X_MAX);
      placement.cy = clamp(placement.cy, PLACEMENT_Y_MIN, PLACEMENT_Y_MAX);
    }
    if (!moved) {
      break;
    }
  }
  return placements;
}
function compileContent(manifest) {
  const materialA = new Float32Array(SIM_N * 4);
  const materialB = new Float32Array(SIM_N * 2);
  const inclusionId = new Uint8Array(SIM_N);
  const restLengths = new Float32Array(SIM_CELLS * 4);
  const inclusionTable = new Float32Array(MAX_INCLUSIONS * 16);
  const projectRuntime = new Float32Array(MAX_PROJECTS * 32);
  const matrix = manifest.specimen.matrix;
  for (let node = 0;node < SIM_N; node += 1) {
    const base4 = node * 4;
    const base2 = node * 2;
    materialA[base4] = matrix.lambda;
    materialA[base4 + 1] = matrix.mu;
    materialA[base4 + 2] = matrix.yieldStress;
    materialA[base4 + 3] = matrix.hardening;
    materialB[base2] = matrix.viscosity;
    materialB[base2 + 1] = matrix.prestress;
  }
  const placements = resolvePlacements(manifest);
  for (let projectIndex = 0;projectIndex < placements.length; projectIndex += 1) {
    const placement = placements[projectIndex];
    const project = placement.project;
    const material = project.material;
    const shape = project.shape;
    const inclusionIdValue = projectIndex + 1;
    const tableBase = projectIndex * 16;
    inclusionTable[tableBase] = placement.cx;
    inclusionTable[tableBase + 1] = placement.cy;
    inclusionTable[tableBase + 2] = shape.rx;
    inclusionTable[tableBase + 3] = shape.ry;
    inclusionTable[tableBase + 4] = shape.angle;
    inclusionTable[tableBase + 5] = material.lambda;
    inclusionTable[tableBase + 6] = material.mu;
    inclusionTable[tableBase + 7] = material.yieldStress;
    inclusionTable[tableBase + 8] = material.hardening;
    inclusionTable[tableBase + 9] = material.viscosity;
    inclusionTable[tableBase + 10] = material.prestress;
    inclusionTable[tableBase + 11] = projectIndex;
    inclusionTable[tableBase + 12] = 0;
    inclusionTable[tableBase + 13] = project.placementSeed;
    inclusionTable[tableBase + 14] = 0;
    inclusionTable[tableBase + 15] = 0;
    const minIx = Math.max(0, Math.floor((placement.cx - placement.radius) / LATTICE_DX));
    const maxIx = Math.min(SIM_NX - 1, Math.ceil((placement.cx + placement.radius) / LATTICE_DX));
    const minIy = Math.max(0, Math.floor((placement.cy - placement.radius) / LATTICE_DY));
    const maxIy = Math.min(SIM_NY - 1, Math.ceil((placement.cy + placement.radius) / LATTICE_DY));
    for (let iy = minIy;iy <= maxIy; iy += 1) {
      const y = iy * LATTICE_DY;
      for (let ix = minIx;ix <= maxIx; ix += 1) {
        const node = iy * SIM_NX + ix;
        if (inclusionId[node] !== 0) {
          continue;
        }
        const x = ix * LATTICE_DX;
        if (!inclusionContains(x, y, shape, placement.cx, placement.cy)) {
          continue;
        }
        const base4 = node * 4;
        const base2 = node * 2;
        inclusionId[node] = inclusionIdValue;
        materialA[base4] = material.lambda;
        materialA[base4 + 1] = material.mu;
        materialA[base4 + 2] = material.yieldStress;
        materialA[base4 + 3] = material.hardening;
        materialB[base2] = material.viscosity;
        materialB[base2 + 1] = material.prestress;
      }
    }
    const runtimeBase = projectIndex * 32;
    projectRuntime[runtimeBase + 7] = project.stateMachine.kind === "creep" ? project.stateMachine.creepCompliance : 0;
    projectRuntime[runtimeBase + 8] = project.stateMachine.kind === "creep" ? project.stateMachine.relaxationTime : 1 / project.stateMachine.frequency;
    projectRuntime[runtimeBase + 12] = Math.sqrt((material.lambda + 2 * material.mu) / material.density) / TAU;
    projectRuntime[runtimeBase + 16] = project.stateMachine.kind === "creep" ? 0 : 1;
    projectRuntime[runtimeBase + 17] = project.stateMachine.loadAmplitude;
    if (project.stateMachine.kind === "creep") {
      projectRuntime[runtimeBase + 18] = project.stateMachine.holdSeconds;
      projectRuntime[runtimeBase + 19] = project.stateMachine.recoveryTime;
    } else {
      projectRuntime[runtimeBase + 20] = project.stateMachine.cycles;
      projectRuntime[runtimeBase + 21] = project.stateMachine.frequency;
      projectRuntime[runtimeBase + 22] = project.stateMachine.hardening;
      projectRuntime[runtimeBase + 23] = project.stateMachine.dissipation;
    }
  }
  for (let iy = 0;iy < SIM_NY - 1; iy += 1) {
    for (let ix = 0;ix < SIM_NX - 1; ix += 1) {
      const n00 = iy * SIM_NX + ix;
      const n10 = n00 + 1;
      const n01 = n00 + SIM_NX;
      const n11 = n01 + 1;
      const p00 = materialB[n00 * 2 + 1];
      const p10 = materialB[n10 * 2 + 1];
      const p01 = materialB[n01 * 2 + 1];
      const p11 = materialB[n11 * 2 + 1];
      const cellBase = (iy * (SIM_NX - 1) + ix) * 4;
      restLengths[cellBase] = LATTICE_DX * (1 + 0.5 * (p00 + p10));
      restLengths[cellBase + 1] = LATTICE_DY * (1 + 0.5 * (p00 + p01));
      restLengths[cellBase + 2] = LATTICE_DIAGONAL * (1 + 0.5 * (p00 + p11));
      restLengths[cellBase + 3] = LATTICE_DIAGONAL * (1 + 0.5 * (p01 + p10));
    }
  }
  return {
    manifest,
    projectCount: manifest.projects.length,
    inclusionTable,
    projectRuntime,
    materialA,
    materialB,
    inclusionId,
    restLengths
  };
}

// src/content/schema.ts
function asProjectId(value) {
  return value;
}

class ManifestError extends Error {
  path;
  constructor(path, message) {
    super(`${path}: ${message}`);
    this.name = "ManifestError";
    this.path = path;
  }
}
function fail(path, message) {
  throw new ManifestError(path, message);
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function expectRecord(value, path) {
  if (!isRecord(value)) {
    fail(path, "expected an object");
  }
  return value;
}
function expectArray(value, path, minLength, maxLength) {
  if (!Array.isArray(value)) {
    fail(path, "expected an array");
  }
  if (value.length < minLength || value.length > maxLength) {
    fail(path, `expected ${minLength}..${maxLength} items, received ${value.length}`);
  }
  return value;
}
function expectString(value, path, minLength, maxLength) {
  if (typeof value !== "string") {
    fail(path, "expected a string");
  }
  if (value.length < minLength || value.length > maxLength) {
    fail(path, `expected length ${minLength}..${maxLength}, received ${value.length}`);
  }
  return value;
}
function expectFiniteNumber(value, path) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    fail(path, "expected a finite number");
  }
  return value;
}
function expectNumberInRange(value, path, min, max) {
  const number = expectFiniteNumber(value, path);
  if (number < min || number > max) {
    fail(path, `expected a number in [${min}, ${max}]`);
  }
  return number;
}
function expectPositiveNumber(value, path) {
  const number = expectFiniteNumber(value, path);
  if (number <= 0) {
    fail(path, "expected a number > 0");
  }
  return number;
}
function expectInteger(value, path) {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    fail(path, "expected an integer");
  }
  return value;
}
function expectIntegerInRange(value, path, min, max) {
  const number = expectInteger(value, path);
  if (number < min || number > max) {
    fail(path, `expected an integer in [${min}, ${max}]`);
  }
  return number;
}
function validateMaterial(value, path) {
  const record = expectRecord(value, path);
  return {
    lambda: expectNumberInRange(record.lambda, `${path}.lambda`, 0.2, 8),
    mu: expectNumberInRange(record.mu, `${path}.mu`, 0.2, 8),
    yieldStress: expectNumberInRange(record.yieldStress, `${path}.yieldStress`, 0.002, 0.05),
    hardening: expectNumberInRange(record.hardening, `${path}.hardening`, 0, 0.5),
    viscosity: expectNumberInRange(record.viscosity, `${path}.viscosity`, 0.1, 10),
    prestress: expectNumberInRange(record.prestress, `${path}.prestress`, 0, 0.04),
    density: expectNumberInRange(record.density, `${path}.density`, 0.5, 2)
  };
}
function validateShape(value, path) {
  const record = expectRecord(value, path);
  const kind = record.kind;
  if (kind !== "ellipse" && kind !== "superellipse") {
    fail(`${path}.kind`, 'expected "ellipse" or "superellipse"');
  }
  const rx = expectPositiveNumber(record.rx, `${path}.rx`);
  const ry = expectPositiveNumber(record.ry, `${path}.ry`);
  const angle = expectFiniteNumber(record.angle, `${path}.angle`);
  if (kind === "ellipse") {
    return { kind, rx, ry, angle };
  }
  return {
    kind,
    rx,
    ry,
    angle,
    exponent: expectNumberInRange(record.exponent, `${path}.exponent`, 2, 8)
  };
}
function validateStateMachine(value, path) {
  const record = expectRecord(value, path);
  const kind = record.kind;
  if (kind === "creep") {
    return {
      kind,
      loadAmplitude: expectNumberInRange(record.loadAmplitude, `${path}.loadAmplitude`, 0.01, 0.1),
      holdSeconds: expectNumberInRange(record.holdSeconds, `${path}.holdSeconds`, 0.5, 8),
      creepCompliance: expectNumberInRange(record.creepCompliance, `${path}.creepCompliance`, 0.001, 0.05),
      relaxationTime: expectNumberInRange(record.relaxationTime, `${path}.relaxationTime`, 0.2, 10),
      recoveryTime: expectNumberInRange(record.recoveryTime, `${path}.recoveryTime`, 0.2, 20)
    };
  }
  if (kind === "hysteresis") {
    return {
      kind,
      loadAmplitude: expectNumberInRange(record.loadAmplitude, `${path}.loadAmplitude`, 0.01, 0.1),
      cycles: expectIntegerInRange(record.cycles, `${path}.cycles`, 1, 32),
      frequency: expectNumberInRange(record.frequency, `${path}.frequency`, 0.05, 1),
      hardening: expectNumberInRange(record.hardening, `${path}.hardening`, 0, 0.5),
      dissipation: expectNumberInRange(record.dissipation, `${path}.dissipation`, 0, 1)
    };
  }
  fail(`${path}.kind`, 'expected "creep" or "hysteresis"');
}
function validateLinks(value, path) {
  const raw = expectArray(value, path, 0, 8);
  return raw.map((link, index) => {
    const record = expectRecord(link, `${path}[${index}]`);
    return {
      label: expectString(record.label, `${path}[${index}].label`, 1, 80),
      href: expectString(record.href, `${path}[${index}].href`, 1, 2048)
    };
  });
}
function validateTelemetry(value, path) {
  const record = expectRecord(value, path);
  return {
    primaryLabel: expectString(record.primaryLabel, `${path}.primaryLabel`, 1, 60),
    secondaryLabel: expectString(record.secondaryLabel, `${path}.secondaryLabel`, 1, 60),
    unit: expectString(record.unit, `${path}.unit`, 1, 24),
    secondaryUnit: expectString(record.secondaryUnit, `${path}.secondaryUnit`, 1, 24)
  };
}
function validateProject(value, path) {
  const record = expectRecord(value, path);
  const idValue = expectString(record.id, `${path}.id`, 1, 64);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(idValue)) {
    fail(`${path}.id`, "expected lowercase letters, digits, and hyphens");
  }
  return {
    id: asProjectId(idValue),
    title: expectString(record.title, `${path}.title`, 1, 120),
    subtitle: expectString(record.subtitle, `${path}.subtitle`, 1, 160),
    role: expectString(record.role, `${path}.role`, 1, 80),
    summary: expectString(record.summary, `${path}.summary`, 1, 600),
    outcome: expectString(record.outcome, `${path}.outcome`, 1, 140),
    stack: expectArray(record.stack, `${path}.stack`, 1, 8).map((entry, index) => expectString(entry, `${path}.stack[${index}]`, 1, 40)),
    provenance: expectString(record.provenance, `${path}.provenance`, 1, 80),
    details: expectArray(record.details, `${path}.details`, 1, 4).map((detail, index) => expectString(detail, `${path}.details[${index}]`, 1, 220)),
    year: expectInteger(record.year, `${path}.year`),
    links: validateLinks(record.links, `${path}.links`),
    material: validateMaterial(record.material, `${path}.material`),
    shape: validateShape(record.shape, `${path}.shape`),
    stateMachine: validateStateMachine(record.stateMachine, `${path}.stateMachine`),
    telemetry: validateTelemetry(record.telemetry, `${path}.telemetry`),
    placementSeed: expectFiniteNumber(record.placementSeed, `${path}.placementSeed`)
  };
}
function validateSpecimen(value, path) {
  const record = expectRecord(value, path);
  if (record.placement !== "halton-relaxed") {
    fail(`${path}.placement`, 'expected "halton-relaxed"');
  }
  return {
    matrix: validateMaterial(record.matrix, `${path}.matrix`),
    placement: "halton-relaxed",
    settlingSeconds: expectNumberInRange(record.settlingSeconds, `${path}.settlingSeconds`, 0, 10),
    ambientGain: expectNumberInRange(record.ambientGain, `${path}.ambientGain`, 0, 1)
  };
}
function validateManifest(input) {
  const root = expectRecord(input, "manifest");
  const schemaVersion = expectInteger(root.schemaVersion, "manifest.schemaVersion");
  if (schemaVersion !== 1) {
    fail("manifest.schemaVersion", "expected schemaVersion 1");
  }
  const projectsRaw = expectArray(root.projects, "manifest.projects", 1, MAX_PROJECTS);
  const projects = projectsRaw.map((project, index) => validateProject(project, `manifest.projects[${index}]`));
  const seen = new Set;
  for (const project of projects) {
    if (seen.has(project.id)) {
      fail("manifest.projects", `duplicate project id "${project.id}"`);
    }
    seen.add(project.id);
  }
  return {
    schemaVersion: 1,
    specimen: validateSpecimen(root.specimen, "manifest.specimen"),
    projects
  };
}

// src/physics/projectRuntime.ts
class ProjectRuntime {
  data;
  inclusionTable;
  projectCount;
  manifest;
  elapsed = 0;
  constructor(compiled) {
    this.data = compiled.projectRuntime;
    this.inclusionTable = compiled.inclusionTable;
    this.projectCount = compiled.projectCount;
    this.manifest = compiled.manifest;
    for (let index = 0;index < this.projectCount; index += 1) {
      const project = this.manifest.projects[index];
      const tableBase = index * 16;
      const base = index * 32;
      const lambda = this.inclusionTable[tableBase + 5];
      const mu = this.inclusionTable[tableBase + 6];
      const stiffness = Math.max(lambda + 2 * mu, 0.001);
      const state = project.stateMachine;
      const compliance = state.kind === "creep" ? state.creepCompliance : 1 / Math.max(stiffness * state.frequency, 0.001);
      const throughput = project.telemetry.unit === "req/s" && state.kind === "hysteresis";
      const baseline = throughput ? stiffness * state.frequency * 60 * 1000 * (1 + state.dissipation * 0.072) : 0.55 + stiffness * 0.15 + Math.max(0, 0.012 - compliance) * 600;
      this.data[base + 26] = baseline;
      this.data[base + 27] = baseline;
      this.data[base + 28] = throughput ? 1 : 0;
    }
  }
  update(dt, input) {
    if (!(dt > 0)) {
      return;
    }
    this.elapsed += dt;
    for (let index = 0;index < this.projectCount; index += 1) {
      const base = index * 32;
      const tableBase = index * 16;
      const cx = this.inclusionTable[tableBase];
      const cy = this.inclusionTable[tableBase + 1];
      const lambda = this.inclusionTable[tableBase + 5];
      const mu = this.inclusionTable[tableBase + 6];
      const yieldStress = this.inclusionTable[tableBase + 7];
      const hardening = this.inclusionTable[tableBase + 8];
      const viscosity = this.inclusionTable[tableBase + 9];
      const density = this.manifest.projects[index].material.density;
      const stiffness = Math.max(lambda + 2 * mu, 0.001);
      const dx = cx - input.x;
      const dy = cy - input.y;
      const influence = 1 / (1 + (dx * dx + dy * dy) * 64);
      const loadAmplitude = this.data[base + 17];
      const localLoad = input.load * influence * loadAmplitude;
      const oldLoad = this.data[base];
      const oldStrain = this.data[base + 2];
      const oldPhase = this.data[base + 10];
      let strain = oldStrain;
      let stress = this.data[base + 4];
      let plastic = this.data[base + 5];
      let work = this.data[base + 6];
      let phase = oldPhase;
      let timer = this.data[base + 25] + dt;
      if (this.data[base + 16] < 0.5) {
        const compliance = this.data[base + 7];
        const relaxation = Math.max(this.data[base + 8], 0.001);
        const target = localLoad / stiffness + localLoad * compliance;
        const alpha = 1 - Math.exp(-dt / relaxation);
        strain = oldStrain + (target - oldStrain) * alpha;
        stress = strain * stiffness;
        const over = Math.abs(stress) - yieldStress - hardening * plastic;
        if (over > 0) {
          const delta = over * viscosity * dt / stiffness;
          plastic += delta;
          work += yieldStress * delta;
        }
        const hold = Math.max(this.data[base + 18], 0.1);
        const recovery = Math.max(this.data[base + 19], 0.1);
        let nextPhase = 0;
        if (localLoad > 0.001) {
          nextPhase = over > 0 ? 3 : timer > hold ? 2 : 1;
        } else if (plastic > 0.000001) {
          nextPhase = 4;
          plastic *= Math.exp(-dt / recovery);
          if (timer > recovery) {
            nextPhase = 0;
            plastic = 0;
          }
        }
        if (nextPhase !== oldPhase) {
          timer = 0;
        }
        phase = nextPhase;
        this.data[base + 13] = strain;
        this.data[base + 14] = plastic;
      } else {
        const frequency = Math.max(this.data[base + 21], 0.01);
        const target = localLoad / stiffness;
        const alpha = 1 - Math.exp(-dt * frequency * TAU);
        strain = oldStrain + (target - oldStrain) * alpha;
        stress = strain * stiffness;
        const over = Math.abs(stress) - yieldStress - (hardening + this.data[base + 22]) * plastic;
        if (over > 0) {
          const delta = over * viscosity * dt / stiffness;
          plastic += delta;
          work += yieldStress * delta;
        }
        const dissipation = Math.max(this.data[base + 23], 0);
        this.data[base + 9] += Math.abs(localLoad * (strain - oldStrain)) * dissipation;
        phase = localLoad > 0.001 ? 5 : this.data[base + 9] > 0.000001 ? 4 : 0;
        this.data[base + 13] = this.data[base + 9];
        this.data[base + 14] = strain;
      }
      if (phase !== oldPhase && phase !== 0) {
        this.data[base + 11] = this.elapsed;
      }
      const baseline = this.data[base + 26];
      const throughput = this.data[base + 28] > 0.5;
      const loadRatio = clamp(localLoad / Math.max(loadAmplitude, 0.0001), 0, 1.5);
      const plasticBoost = Math.min(0.4, plastic * 10);
      const phaseBoost = phase === 3 || phase === 5 ? 0.16 : phase === 2 ? 0.08 : 0;
      const modulation = 1 + loadRatio * 0.24 + plasticBoost + phaseBoost;
      this.data[base + 27] = throughput ? baseline / modulation : baseline * modulation;
      this.data[base] = localLoad;
      this.data[base + 1] = (localLoad - oldLoad) / dt;
      this.data[base + 2] = strain;
      this.data[base + 3] = (strain - oldStrain) / dt;
      this.data[base + 4] = stress;
      this.data[base + 5] = plastic;
      this.data[base + 6] = work;
      this.data[base + 10] = phase;
      this.data[base + 12] = Math.sqrt(stiffness / Math.max(density, 0.001)) / TAU;
      this.data[base + 15] = influence > 0.01 ? 1 : 0;
      this.data[base + 25] = timer;
    }
  }
}

// src/render/gl.ts
function createTexture(gl, options) {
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
  gl.texImage2D(gl.TEXTURE_2D, 0, options.internalFormat, options.width, options.height, 0, options.format, options.type, options.data ?? null);
  gl.bindTexture(gl.TEXTURE_2D, null);
  return {
    texture,
    width: options.width,
    height: options.height,
    internalFormat: options.internalFormat,
    format: options.format,
    type: options.type
  };
}
function createRenderTarget(gl, specs) {
  if (specs.length === 0) {
    throw new Error("RESIDUAL: a render target needs at least one texture.");
  }
  const width = specs[0].width;
  const height = specs[0].height;
  const textures = [];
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
  for (let index = 0;index < textures.length; index += 1) {
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + index, gl.TEXTURE_2D, textures[index].texture, 0);
  }
  if (textures.length > 1) {
    gl.drawBuffers(textures.map((_, index) => gl.COLOR_ATTACHMENT0 + index));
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
function createProgram(gl, vertexSource, fragmentSource, label) {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource, `${label} vertex`);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource, `${label} fragment`);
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
function compileShader(gl, type, source, label) {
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
function createQuadVAO(gl) {
  const vao = gl.createVertexArray();
  if (vao === null) {
    throw new Error("RESIDUAL: failed to create the quad VAO.");
  }
  return vao;
}
function bindTexture(gl, unit, texture, location) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture.texture);
  if (location !== null) {
    gl.uniform1i(location, unit);
  }
}

class FrameUBO {
  buffer;
  data;
  constructor(gl) {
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
  update(gl, frame) {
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
  dispose(gl) {
    gl.deleteBuffer(this.buffer);
  }
}
var CONTOUR_COLORS = [
  [59, 82, 107],
  [154, 165, 177]
];
function generateFringeLUT() {
  const data = new Uint8Array(CONTOUR_COLORS.length * 4);
  for (let index = 0;index < CONTOUR_COLORS.length; index += 1) {
    const color = CONTOUR_COLORS[index];
    const base = index * 4;
    data[base] = color[0];
    data[base + 1] = color[1];
    data[base + 2] = color[2];
    data[base + 3] = 255;
  }
  return data;
}

// src/physics/stress.ts
var FRAME_BLOCK = `layout(std140) uniform Frame {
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
var VERTEX_SHADER = `#version 300 es
precision highp float;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
var STRESS_SHADER = `#version 300 es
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
var INVARIANT_SHADER = `#version 300 es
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

class StressSolver {
  gl;
  quad;
  materialA;
  inclusionId;
  stressTarget;
  invariantTarget;
  p3a;
  p3b;
  uStressState;
  uStressMaterialA;
  uInvariantStress;
  uInvariantState;
  uInvariantId;
  constructor(gl, materialA, inclusionId) {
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
        type: gl.FLOAT
      },
      {
        width: SIM_NX,
        height: SIM_NY,
        internalFormat: gl.RG16F,
        format: gl.RG,
        type: gl.FLOAT
      }
    ]);
    this.invariantTarget = createRenderTarget(gl, [
      {
        width: SIM_NX,
        height: SIM_NY,
        internalFormat: gl.RG16F,
        format: gl.RG,
        type: gl.FLOAT
      },
      {
        width: SIM_NX,
        height: SIM_NY,
        internalFormat: gl.RG16F,
        format: gl.RG,
        type: gl.FLOAT
      }
    ]);
    this.p3a = createProgram(gl, VERTEX_SHADER, STRESS_SHADER, "P3a stress");
    this.p3b = createProgram(gl, VERTEX_SHADER, INVARIANT_SHADER, "P3b invariants");
    this.uStressState = gl.getUniformLocation(this.p3a, "uState");
    this.uStressMaterialA = gl.getUniformLocation(this.p3a, "uMaterialA");
    this.uInvariantStress = gl.getUniformLocation(this.p3b, "uStress");
    this.uInvariantState = gl.getUniformLocation(this.p3b, "uState");
    this.uInvariantId = gl.getUniformLocation(this.p3b, "uInclusionId");
  }
  get stressTexture() {
    return this.stressTarget.textures[0];
  }
  get dispTexture() {
    return this.stressTarget.textures[1];
  }
  get invariantsTexture() {
    return this.invariantTarget.textures[0];
  }
  get auxTexture() {
    return this.invariantTarget.textures[1];
  }
  step(state) {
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
  dispose() {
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
  draw(target, program) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.viewport(0, 0, target.width, target.height);
    gl.useProgram(program);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

// src/physics/xpbd.ts
var FRAME_BLOCK2 = `layout(std140) uniform Frame {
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
var VERTEX_SHADER2 = `#version 300 es
precision highp float;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
var PREDICT_SHADER = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uState;
${FRAME_BLOCK2}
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
var SOLVE_SHADER = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uState;
uniform sampler2D uRest;
uniform sampler2D uPlastic;
uniform sampler2D uMaterialA;
uniform sampler2D uMaterialB;
${FRAME_BLOCK2}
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
var PLASTIC_SHADER = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uState;
uniform sampler2D uRest;
uniform sampler2D uPlasticOld;
uniform sampler2D uMaterialA;
uniform sampler2D uMaterialB;
${FRAME_BLOCK2}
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
var WORK_SHADER = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uState;
uniform sampler2D uRest;
uniform sampler2D uPlasticOld;
uniform sampler2D uPlasticNew;
uniform sampler2D uMaterialA;
uniform sampler2D uWork;
uniform float uWorkAccumulate;
${FRAME_BLOCK2}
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

class XpbdSolver {
  gl;
  quad;
  rest;
  materialA;
  materialB;
  inclusionId;
  dummyWork;
  stateTargets;
  plasticTargets;
  workTargets;
  useBlend;
  p1;
  p2;
  p2bPlastic;
  p2bWork;
  uP1State;
  uP2State;
  uP2Rest;
  uP2Plastic;
  uP2MaterialA;
  uP2MaterialB;
  uPlasticState;
  uPlasticRest;
  uPlasticOld;
  uPlasticMaterialA;
  uPlasticMaterialB;
  uWorkState;
  uWorkRest;
  uWorkOld;
  uWorkNew;
  uWorkMaterialA;
  uWorkTexture;
  uWorkAccumulate;
  stateIndex = 0;
  plasticIndex = 0;
  workIndex = 0;
  constructor(gl, compiled) {
    this.gl = gl;
    this.useBlend = gl.getExtension("EXT_float_blend") !== null;
    this.quad = createQuadVAO(gl);
    const initialState = new Float32Array(SIM_N * 4);
    for (let iy = 0;iy < SIM_NY; iy += 1) {
      for (let ix = 0;ix < SIM_NX; ix += 1) {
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
      type: gl.FLOAT
    };
    const cellSpec = {
      width: SIM_NX - 1,
      height: SIM_NY - 1,
      internalFormat: gl.RGBA32F,
      format: gl.RGBA,
      type: gl.FLOAT
    };
    this.stateTargets = [
      createRenderTarget(gl, [{ ...nodeSpec, data: initialState }]),
      createRenderTarget(gl, [{ ...nodeSpec, data: initialState }])
    ];
    this.plasticTargets = [
      createRenderTarget(gl, [{ ...cellSpec, data: null }]),
      createRenderTarget(gl, [{ ...cellSpec, data: null }])
    ];
    this.workTargets = this.useBlend ? [createRenderTarget(gl, [{ ...cellSpec, data: null }])] : [
      createRenderTarget(gl, [{ ...cellSpec, data: null }]),
      createRenderTarget(gl, [{ ...cellSpec, data: null }])
    ];
    this.rest = createTexture(gl, {
      ...cellSpec,
      data: compiled.restLengths
    });
    this.materialA = createTexture(gl, {
      ...nodeSpec,
      data: compiled.materialA
    });
    this.materialB = createTexture(gl, {
      width: SIM_NX,
      height: SIM_NY,
      internalFormat: gl.RG16F,
      format: gl.RG,
      type: gl.FLOAT,
      data: compiled.materialB
    });
    this.inclusionId = createTexture(gl, {
      width: SIM_NX,
      height: SIM_NY,
      internalFormat: gl.R8,
      format: gl.RED,
      type: gl.UNSIGNED_BYTE,
      data: compiled.inclusionId
    });
    this.dummyWork = createTexture(gl, {
      width: 1,
      height: 1,
      internalFormat: gl.RGBA8,
      format: gl.RGBA,
      type: gl.UNSIGNED_BYTE,
      data: new Uint8Array(4)
    });
    this.p1 = createProgram(gl, VERTEX_SHADER2, PREDICT_SHADER, "P1 predict");
    this.p2 = createProgram(gl, VERTEX_SHADER2, SOLVE_SHADER, "P2 solve");
    this.p2bPlastic = createProgram(gl, VERTEX_SHADER2, PLASTIC_SHADER, "P2b plasticity");
    this.p2bWork = createProgram(gl, VERTEX_SHADER2, WORK_SHADER, "P2b work");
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
  get stateTexture() {
    return this.stateTargets[this.stateIndex].textures[0];
  }
  get inclusionIdTexture() {
    return this.inclusionId;
  }
  get materialATexture() {
    return this.materialA;
  }
  get plasticTexture() {
    return this.plasticTargets[this.plasticIndex].textures[0];
  }
  get workTexture() {
    const index = this.useBlend ? 0 : this.workIndex;
    return this.workTargets[index].textures[0];
  }
  warmup(substeps, iterations) {
    for (let i = 0;i < substeps; i += 1) {
      this.step(iterations);
    }
  }
  step(iterations) {
    const gl = this.gl;
    const stateRead = this.stateTargets[this.stateIndex];
    const stateWrite = this.stateTargets[1 - this.stateIndex];
    gl.useProgram(this.p1);
    bindTexture(gl, 0, stateRead.textures[0], this.uP1State);
    this.draw(stateWrite, this.p1);
    this.stateIndex = 1 - this.stateIndex;
    for (let i = 0;i < iterations; i += 1) {
      const read = this.stateTargets[this.stateIndex];
      const write = this.stateTargets[1 - this.stateIndex];
      gl.useProgram(this.p2);
      bindTexture(gl, 0, read.textures[0], this.uP2State);
      bindTexture(gl, 1, this.rest, this.uP2Rest);
      bindTexture(gl, 2, this.plasticTargets[this.plasticIndex].textures[0], this.uP2Plastic);
      bindTexture(gl, 3, this.materialA, this.uP2MaterialA);
      bindTexture(gl, 4, this.materialB, this.uP2MaterialB);
      this.draw(write, this.p2);
      this.stateIndex = 1 - this.stateIndex;
    }
    const plasticRead = this.plasticTargets[this.plasticIndex];
    const plasticWrite = this.plasticTargets[1 - this.plasticIndex];
    gl.useProgram(this.p2bPlastic);
    bindTexture(gl, 0, this.stateTargets[this.stateIndex].textures[0], this.uPlasticState);
    bindTexture(gl, 1, this.rest, this.uPlasticRest);
    bindTexture(gl, 2, plasticRead.textures[0], this.uPlasticOld);
    bindTexture(gl, 3, this.materialA, this.uPlasticMaterialA);
    bindTexture(gl, 4, this.materialB, this.uPlasticMaterialB);
    this.draw(plasticWrite, this.p2bPlastic);
    this.plasticIndex = 1 - this.plasticIndex;
    const oldPlastic = plasticRead.textures[0];
    const newPlastic = this.plasticTargets[this.plasticIndex].textures[0];
    gl.useProgram(this.p2bWork);
    bindTexture(gl, 0, this.stateTargets[this.stateIndex].textures[0], this.uWorkState);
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
      this.draw(this.workTargets[0], this.p2bWork);
      gl.disable(gl.BLEND);
    } else {
      const workRead = this.workTargets[this.workIndex];
      const workWrite = this.workTargets[1 - this.workIndex];
      bindTexture(gl, 5, workRead.textures[0], this.uWorkTexture);
      this.draw(workWrite, this.p2bWork);
      this.workIndex = 1 - this.workIndex;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindVertexArray(null);
  }
  dispose() {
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
  draw(target, program) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
    gl.viewport(0, 0, target.width, target.height);
    gl.useProgram(program);
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

// src/render/polariscope.ts
var MAX_COSMIC_BODIES = 8;
var FRAME_BLOCK3 = `layout(std140) uniform Frame {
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
var VERTEX_SHADER3 = `#version 300 es
precision highp float;
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;
var COMPOSITE_SHADER = `#version 300 es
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
${FRAME_BLOCK3}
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

  float reducedMotion = uFrame.misc.w > 0.5 ? 1.0 : 0.0;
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
  vec3 galaxy = mix(vec3(0.05, 0.03, 0.02), vec3(0.55, 0.28, 0.1), 0.5) * disk;
  galaxy += mix(vec3(0.9, 0.5, 0.2), vec3(0.2, 0.45, 0.9), armPresence) * arms;
  galaxy += galaxyDust * vec3(0.4, 0.1, 0.1) * zoomAtten;
  galaxy += vec3(1.0, 0.85, 0.55) * core * 1.6 * zoomAtten;
  galaxy += vec3(1.0, 0.65, 0.3) * bulge * 0.7 * zoomAtten;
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

class Polariscope {
  gl;
  quad;
  lut;
  program;
  uStress;
  uInvariants;
  uAux;
  uInclusionId;
  uFringeLUT;
  uBodyShape;
  uBodyColor;
  uBodyDomain;
  uBodyLook;
  bodyShape = new Float32Array(MAX_COSMIC_BODIES * 4);
  bodyColor = new Float32Array(MAX_COSMIC_BODIES * 4);
  bodyDomain = new Float32Array(MAX_COSMIC_BODIES * 4);
  bodyLook = new Float32Array(MAX_COSMIC_BODIES * 4);
  constructor(gl) {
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
      data: lutData
    });
    this.program = createProgram(gl, VERTEX_SHADER3, COMPOSITE_SHADER, "P5 composite");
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
  render(target, width, height, stress, invariants, aux, inclusionId, bodies) {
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
    if (bodies.length > MAX_COSMIC_BODIES) {
      console.warn(`RESIDUAL: Truncating ${bodies.length - MAX_COSMIC_BODIES} bodies to max of ${MAX_COSMIC_BODIES}`);
    }
    this.bodyShape.fill(0);
    this.bodyColor.fill(0);
    this.bodyDomain.fill(0);
    this.bodyLook.fill(0);
    for (let index = 0;index < count; index += 1) {
      const body = bodies[index];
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
  dispose() {
    const gl = this.gl;
    gl.deleteProgram(this.program);
    gl.deleteVertexArray(this.quad);
    gl.deleteTexture(this.lut.texture);
  }
}

// src/app/corridor.ts
var SPACING = 2.6;
var LEAD = 2.2;
var FOCAL = 1.4;
var BODY_RADIUS = 0.55;
var FAR_FADE_START = 17;
var FAR_FADE_END = 26;
var WORLD_X = [-0.3, 0.26, -0.08, 0.33, -0.28, 0.12, -0.18];
var WORLD_Y = [0.1, -0.13, -0.03, 0.15, -0.09, 0.11, -0.05];
var BODY_COLORS = [
  [1, 0.66, 0.38],
  [0.48, 0.73, 1],
  [1, 0.48, 0.42],
  [0.4, 0.94, 0.78],
  [0.74, 0.6, 1],
  [1, 0.46, 0.82],
  [1, 0.89, 0.68]
];
function smoothstep2(edge0, edge1, value) {
  const t = clamp((value - edge0) / Math.max(0.000001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}
function bodyColor(index) {
  return BODY_COLORS[index % BODY_COLORS.length] ?? BODY_COLORS[0];
}
function bodyColorCss(index) {
  const color = bodyColor(index);
  return `rgb(${Math.round(color[0] * 255)} ${Math.round(color[1] * 255)} ${Math.round(color[2] * 255)})`;
}
function projectStation(index) {
  return index + 1;
}
function bodyStationForScroll(station) {
  return Math.max(0, station - 1);
}
function focusIndexForStation(station, projectCount) {
  return clamp(Math.round(station - 1), 0, Math.max(0, projectCount - 1));
}
function introProgressForStation(station) {
  return clamp(station, 0, 1);
}
function projectCorridorBodies(station, viewport, camera, projectCount) {
  const width = Math.max(1, viewport.cssWidth);
  const height = Math.max(1, viewport.cssHeight);
  const centerX = width * 0.5;
  const centerY = height * 0.5;
  const cos = Math.cos(camera.tilt);
  const sin = Math.sin(camera.tilt);
  const cameraZ = station * SPACING - LEAD;
  const bodies = [];
  for (let index = 0;index < projectCount; index += 1) {
    const worldX = WORLD_X[index % WORLD_X.length] ?? 0;
    const worldY = WORLD_Y[index % WORLD_Y.length] ?? 0;
    const worldZ = index * SPACING;
    const depth = worldZ - cameraZ;
    const safeDepth = Math.max(0.001, depth);
    const perspective = FOCAL / safeDepth;
    const focusDistance = Math.abs(depth - LEAD);
    const departure = smoothstep2(0, 6.2, focusDistance);
    const side = index % 2 === 0 ? -1 : 1;
    const curve = side * smoothstep2(0, 6, focusDistance) * height * 0.38;
    const baseX = centerX + curve + worldX * perspective * height * 0.5 * departure;
    const baseY = centerY - worldY * perspective * height * 0.5 * departure;
    const dx = baseX - centerX;
    const dy = baseY - centerY;
    const screenX = centerX + (dx * cos - dy * sin) * camera.zoom + camera.x * width;
    const screenY = centerY + (dx * sin + dy * cos) * camera.zoom + camera.y * height;
    const radius = Math.max(0.001, BODY_RADIUS * perspective * height / 2 * camera.zoom);
    const passFade = smoothstep2(0.8, 1.45, depth);
    const farFade = 1 - smoothstep2(FAR_FADE_START, FAR_FADE_END, depth);
    const opacity = passFade * farFade;
    const focus = 1 - clamp(Math.abs(station - index), 0, 1);
    const visible = depth > 0.14 && depth < FAR_FADE_END && radius > 5;
    bodies.push({
      index,
      screenX,
      screenY,
      radius,
      depth,
      opacity,
      scale: clamp(radius / (height * 0.12), 0.56, 1.12),
      focus,
      visible
    });
  }
  return bodies;
}

// src/app/links.ts
function resolveOpenableHref(href) {
  const trimmed = href.trim();
  if (trimmed.length === 0 || trimmed.startsWith("#")) {
    return null;
  }
  try {
    const url = new URL(trimmed, window.location.href);
    if (url.protocol !== "http:" && url.protocol !== "https:" && url.protocol !== "mailto:") {
      return null;
    }
    return url.href;
  } catch {
    return null;
  }
}
function openExternalHref(href) {
  const resolved = resolveOpenableHref(href);
  if (resolved === null) {
    return false;
  }
  const anchor = document.createElement("a");
  anchor.href = resolved;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.style.display = "none";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  return true;
}

// src/ui/interface.ts
var SVG_NS = "http://www.w3.org/2000/svg";
var HOVER_CLOSE_MS = 400;
var TELEMETRY_HZ = 30;
var METRIC_HZ = 15;
var TRACE_POINTS = 96;
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className !== undefined) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}
function svg(tag, className) {
  const node = document.createElementNS(SVG_NS, tag);
  if (className !== undefined) {
    node.setAttribute("class", className);
  }
  return node;
}
function formatValue(value, unit) {
  if (!Number.isFinite(value)) {
    return "—";
  }
  if (unit === "req/s") {
    return Math.round(value).toLocaleString("en-US");
  }
  if (unit === "ms") {
    return value < 10 ? value.toFixed(2) : value.toFixed(1);
  }
  return value < 10 ? value.toFixed(2) : value.toFixed(1);
}
function formatWithUnit(value, unit) {
  const formatted = formatValue(value, unit);
  return formatted === "—" ? formatted : `${formatted} ${unit}`;
}
function phaseLabel(phase) {
  if (phase === 1)
    return "Loading";
  if (phase === 2)
    return "Relaxing";
  if (phase === 3)
    return "Yielding";
  if (phase === 4)
    return "Recovering";
  if (phase === 5)
    return "Cyclic load";
  return "At rest";
}
function metric(labelText) {
  const wrap = el("div", "metric");
  const label = el("span", "metric__label", labelText);
  const row = el("span", "metric__row");
  const value = el("span", "metric__value", "—");
  const unit = el("span", "metric__unit");
  row.append(value, unit);
  wrap.append(label, row);
  return { label, value, unit };
}
function buildMohrChart() {
  const figure = el("figure", "chart-figure");
  const chart = svg("svg", "chart");
  chart.setAttribute("viewBox", "-1.1 -1.1 2.2 2.2");
  chart.setAttribute("aria-hidden", "true");
  const axisX = svg("line", "chart__axis");
  axisX.setAttribute("x1", "-1.05");
  axisX.setAttribute("y1", "0");
  axisX.setAttribute("x2", "1.05");
  axisX.setAttribute("y2", "0");
  const axisY = svg("line", "chart__axis");
  axisY.setAttribute("x1", "0");
  axisY.setAttribute("y1", "-1.05");
  axisY.setAttribute("x2", "0");
  axisY.setAttribute("y2", "1.05");
  const yieldCircle = svg("circle", "chart__yield");
  yieldCircle.setAttribute("cx", "0");
  yieldCircle.setAttribute("cy", "0");
  yieldCircle.setAttribute("r", "0.42");
  const stateCircle = svg("circle", "chart__state");
  stateCircle.setAttribute("cx", "0");
  stateCircle.setAttribute("cy", "0");
  stateCircle.setAttribute("r", "0.12");
  chart.append(axisX, axisY, yieldCircle, stateCircle);
  const caption = el("figcaption", "chart__caption", "Mohr circle");
  figure.append(chart, caption);
  figure.setAttribute("aria-label", "Mohr circle of stress");
  return { figure, stateCircle, yieldCircle };
}
function buildTraceChart() {
  const figure = el("figure", "chart-figure");
  const chart = svg("svg", "chart");
  chart.setAttribute("viewBox", "-1.1 -1.1 2.2 2.2");
  chart.setAttribute("aria-hidden", "true");
  const axisX = svg("line", "chart__axis");
  axisX.setAttribute("x1", "-1.05");
  axisX.setAttribute("y1", "0");
  axisX.setAttribute("x2", "1.05");
  axisX.setAttribute("y2", "0");
  const axisY = svg("line", "chart__axis");
  axisY.setAttribute("x1", "0");
  axisY.setAttribute("y1", "-1.05");
  axisY.setAttribute("x2", "0");
  axisY.setAttribute("y2", "1.05");
  const trace = svg("polyline", "chart__trace");
  trace.setAttribute("points", "");
  chart.append(axisX, axisY, trace);
  const caption = el("figcaption", "chart__caption", "Response trace");
  figure.append(chart, caption);
  figure.setAttribute("aria-label", "Response trace");
  return { figure, trace, caption };
}
function installPortfolioUi(options) {
  const {
    root,
    manifest,
    compiled,
    indenter,
    a11y,
    setReducedMotion,
    initialReducedMotion
  } = options;
  const canvas = indenter.canvas;
  const controller = new AbortController;
  const { signal } = controller;
  const grid = el("div", "grid-field");
  grid.setAttribute("aria-hidden", "true");
  const shell = el("div", "ui-shell");
  const masthead = el("header", "masthead");
  const brand = el("div", "masthead__brand");
  const mark = el("p", "masthead__mark", "RESIDUAL");
  const brandLine = el("p", "masthead__line", "A web developer portfolio across seven cosmic project worlds");
  brand.append(mark, brandLine);
  const meta = el("div", "masthead__meta");
  meta.append(el("p", "masthead__meta-line", "Selected builds / 2026"), el("p", "masthead__meta-line", "Scroll to travel · Move to probe"));
  masthead.append(brand, meta);
  const stage = el("div", "stage");
  const markerLayer = el("div", "markers");
  const index = el("nav", "project-index");
  index.setAttribute("aria-label", "Project index");
  const indexLabel = el("p", "project-index__label", "Selected work");
  const indexList = el("ol", "project-index__list");
  index.append(indexLabel, indexList);
  const detail = el("aside", "detail-panel");
  detail.id = "project-detail";
  detail.setAttribute("aria-labelledby", "project-title");
  detail.setAttribute("aria-hidden", "true");
  detail.toggleAttribute("inert", true);
  const closeButton = el("button", "detail__close", "Close");
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Close project details");
  const title = el("h2", "detail__title");
  title.id = "project-title";
  const role = el("p", "detail__role");
  const state = el("p", "detail__state", "At rest");
  const summary = el("p", "detail__summary");
  const outcome = el("p", "detail__outcome");
  const outcomeLabel = el("span", "detail__outcome-label", "Outcome");
  const outcomeText = el("span", "detail__outcome-text");
  outcome.append(outcomeLabel, outcomeText);
  const stack = el("ul", "detail__stack");
  stack.setAttribute("aria-label", "Stack");
  const details = el("ul", "detail__details");
  const signals = el("section", "signals");
  signals.setAttribute("aria-label", "Field response");
  const signalsTitle = el("h3", "signals__title", "Field response");
  const primary = metric("Primary");
  const secondary = metric("Secondary");
  const metrics = el("div", "signals__metrics");
  metrics.append(primary.label.parentElement, secondary.label.parentElement);
  const charts = el("div", "signals__charts");
  const mohr = buildMohrChart();
  const trace = buildTraceChart();
  charts.append(mohr.figure, trace.figure);
  signals.append(signalsTitle, metrics, charts);
  const actions = el("div", "detail__actions");
  const linkActions = el("div", "detail__links");
  const nextButton = el("button", "button", "Next project");
  nextButton.type = "button";
  actions.append(linkActions, nextButton);
  detail.append(closeButton, title, role, state, summary, outcome, stack, details, signals, actions);
  const hint = el("p", "stage-hint", "Scroll into the galaxy. Hover a world to inspect it. Click a world to open its live demo.");
  let reducedMotionEnabled = initialReducedMotion ?? false;
  let hoverPosition = { x: 0, y: 0 };
  const scrollProgress = el("div", "scroll-progress");
  const worldBadge = el("div", "world-badge");
  const bodyTooltip = el("div", "body-tooltip");
  const reducedMotionToggle = el("button", "reduced-motion-toggle");
  const fallbackList = el("div", "fallback-list");
  stage.append(markerLayer, index, detail, hint, scrollProgress, worldBadge, bodyTooltip);
  shell.append(masthead, stage);
  root.replaceChildren(grid, shell);
  reducedMotionToggle.type = "button";
  reducedMotionToggle.setAttribute("aria-pressed", reducedMotionEnabled ? "true" : "false");
  reducedMotionToggle.textContent = reducedMotionEnabled ? "Disable reduced motion" : "Enable reduced motion";
  masthead.append(reducedMotionToggle);
  reducedMotionToggle.addEventListener("click", () => {
    reducedMotionEnabled = !reducedMotionEnabled;
    setReducedMotion?.(reducedMotionEnabled);
    reducedMotionToggle.textContent = reducedMotionEnabled ? "Disable reduced motion" : "Enable reduced motion";
    reducedMotionToggle.setAttribute("aria-pressed", reducedMotionEnabled ? "true" : "false");
  });
  const markers = [];
  const indexBindings = [];
  const tracePoints = [];
  let activeIndex = -1;
  let hoverIndex = -1;
  let pinnedIndex = -1;
  let hoverCloseTimer = 0;
  let lastTelemetryAt = 0;
  let lastMetricAt = 0;
  let maxTraceStrain = 0;
  let lastTrigger = null;
  let suppressFocusPreview = false;
  let fieldPress = false;
  let disposed = false;
  let viewportState = null;
  let cameraState = { x: 0, y: 0, tilt: 0, zoom: 1, station: 0 };
  const bodyAt = (clientX, clientY) => {
    if (viewportState === null || introProgressForStation(cameraState.station) < 0.72) {
      return -1;
    }
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = rect.height - (clientY - rect.top);
    const bodies = projectCorridorBodies(bodyStationForScroll(cameraState.station), viewportState, cameraState, manifest.projects.length);
    let best = -1;
    let bestScore = Number.POSITIVE_INFINITY;
    for (const body of bodies) {
      if (!body.visible || body.opacity < 0.18) {
        continue;
      }
      const distance = Math.hypot(x - body.screenX, y - body.screenY);
      const score = distance / Math.max(1, body.radius);
      if (score <= 1.15 && score < bestScore) {
        best = body.index;
        bestScore = score;
      }
    }
    return best;
  };
  const clearHoverTimer = () => {
    if (hoverCloseTimer !== 0) {
      window.clearTimeout(hoverCloseTimer);
      hoverCloseTimer = 0;
    }
  };
  const setPanelOpen = (open, focusTrigger = null) => {
    detail.dataset.open = open ? "true" : "false";
    detail.setAttribute("aria-hidden", open ? "false" : "true");
    detail.toggleAttribute("inert", !open);
    if (open) {
      closeButton.focus({ preventScroll: true });
    } else if (focusTrigger) {
      focusTrigger.focus({ preventScroll: true });
    }
  };
  const renderActive = (index2) => {
    activeIndex = index2;
    for (const marker of markers) {
      const isActive = marker.index === index2;
      marker.button.classList.toggle("is-active", isActive);
      marker.button.setAttribute("aria-expanded", isActive ? "true" : "false");
    }
    for (const binding of indexBindings) {
      const isActive = binding.index === index2;
      binding.button.classList.toggle("is-active", isActive);
      binding.button.setAttribute("aria-expanded", isActive ? "true" : "false");
      if (isActive) {
        binding.button.setAttribute("aria-current", "true");
        binding.button.scrollIntoView({ block: "nearest", inline: "nearest" });
      } else {
        binding.button.removeAttribute("aria-current");
      }
    }
    if (index2 < 0) {
      setPanelOpen(false);
      return;
    }
    const project = manifest.projects[index2];
    title.textContent = project.title;
    if (project.sample) {
      const sampleBadge = el("span", "body-badge", "Sample study");
      title.append(sampleBadge);
    }
    role.textContent = `${project.role} · ${project.year} · ${project.provenance}`;
    summary.textContent = project.summary;
    outcomeText.textContent = project.outcome;
    stack.replaceChildren(...project.stack.map((entry) => el("li", undefined, entry)));
    details.replaceChildren(...project.details.map((detailText) => el("li", undefined, detailText)));
    primary.label.textContent = project.telemetry.primaryLabel;
    primary.unit.textContent = project.telemetry.unit;
    secondary.label.textContent = project.telemetry.secondaryLabel;
    secondary.unit.textContent = project.telemetry.secondaryUnit;
    trace.caption.textContent = project.stateMachine.kind === "hysteresis" ? "Hysteresis trace" : "Creep recovery";
    trace.figure.setAttribute("aria-label", project.stateMachine.kind === "hysteresis" ? "Hysteresis response trace" : "Creep recovery trace");
    linkActions.replaceChildren();
    for (const link of project.links) {
      const href = resolveOpenableHref(link.href);
      if (href === null) {
        continue;
      }
      const anchor = el("a", linkActions.childElementCount === 0 ? "button button--primary" : "button", link.label);
      anchor.href = href;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      linkActions.append(anchor);
    }
    if (linkActions.childElementCount === 0) {
      const unavailable = el("span", "button button--static", "No public link");
      unavailable.setAttribute("aria-disabled", "true");
      linkActions.append(unavailable);
    }
    tracePoints.length = 0;
    maxTraceStrain = 0;
    state.textContent = "At rest";
    primary.value.textContent = "—";
    secondary.value.textContent = "—";
    mohr.stateCircle.setAttribute("r", "0.12");
    mohr.stateCircle.setAttribute("cx", "0");
    mohr.yieldCircle.setAttribute("r", "0.42");
    trace.trace.setAttribute("points", "");
    setPanelOpen(true);
  };
  const syncActive = () => {
    const next = pinnedIndex >= 0 ? pinnedIndex : hoverIndex;
    if (next === activeIndex) {
      return;
    }
    renderActive(next);
  };
  const setHover = (index2) => {
    if (introProgressForStation(cameraState.station) < 0.72) {
      clearHoverTimer();
      hoverIndex = -1;
      syncActive();
      return;
    }
    clearHoverTimer();
    hoverIndex = index2;
    syncActive();
  };
  const scheduleHoverClose = () => {
    if (pinnedIndex >= 0) {
      return;
    }
    clearHoverTimer();
    hoverCloseTimer = window.setTimeout(() => {
      hoverCloseTimer = 0;
      if (pinnedIndex < 0) {
        hoverIndex = -1;
        syncActive();
      }
    }, HOVER_CLOSE_MS);
  };
  const togglePin = (index2, trigger) => {
    clearHoverTimer();
    if (pinnedIndex === index2) {
      pinnedIndex = -1;
      hoverIndex = -1;
      a11y.announce(`${manifest.projects[index2].title} closed.`);
      syncActive();
      suppressFocusPreview = true;
      trigger.focus({ preventScroll: true });
      suppressFocusPreview = false;
      return;
    }
    pinnedIndex = index2;
    hoverIndex = index2;
    lastTrigger = trigger;
    const project = manifest.projects[index2];
    a11y.announce(`${project.title}. ${project.role}. ${project.summary}`);
    syncActive();
  };
  const closePanel = () => {
    clearHoverTimer();
    const trigger = pinnedIndex >= 0 ? lastTrigger : activeIndex >= 0 ? markers[activeIndex]?.button ?? null : null;
    pinnedIndex = -1;
    hoverIndex = -1;
    syncActive();
    if (trigger !== null && trigger.isConnected && !detail.contains(trigger)) {
      suppressFocusPreview = true;
      trigger.focus({ preventScroll: true });
      suppressFocusPreview = false;
    }
  };
  for (let projectIndex = 0;projectIndex < manifest.projects.length; projectIndex += 1) {
    const project = manifest.projects[projectIndex];
    const wrap = el("div", "marker");
    const button = el("button", "marker__button");
    button.type = "button";
    button.dataset.index = String(projectIndex);
    button.setAttribute("aria-controls", "project-detail");
    button.setAttribute("aria-expanded", "false");
    const number = el("span", "marker__index", String(projectIndex + 1).padStart(2, "0"));
    const markerTitle = el("span", "marker__title", project.title);
    const markerMeta = el("span", "marker__meta");
    const markerRole = el("span", "marker__role", project.role);
    const metricValue = el("span", "marker__metric", "—");
    markerMeta.append(markerRole, metricValue);
    button.append(number, markerTitle, markerMeta);
    button.addEventListener("pointerenter", () => {
      clearHoverTimer();
      setHover(projectIndex);
    });
    button.addEventListener("pointerleave", scheduleHoverClose);
    button.addEventListener("focus", () => {
      if (suppressFocusPreview) {
        return;
      }
      clearHoverTimer();
      setHover(projectIndex);
    });
    button.addEventListener("blur", scheduleHoverClose);
    button.addEventListener("click", (event) => {
      event.preventDefault();
      options.onFocusProject?.(projectIndex);
      togglePin(projectIndex, button);
    });
    wrap.append(button);
    markerLayer.append(wrap);
    markers.push({ index: projectIndex, wrap, button, metric: metricValue, project });
    const item = el("li", "project-index__item-wrap");
    const indexButton = el("button", "project-index__item");
    indexButton.type = "button";
    indexButton.setAttribute("aria-controls", "project-detail");
    indexButton.setAttribute("aria-expanded", "false");
    const indexNumber = el("span", "project-index__num", String(projectIndex + 1).padStart(2, "0"));
    const indexTitle = el("span", "project-index__title", project.title);
    const indexYear = el("span", "project-index__year", String(project.year));
    indexButton.append(indexNumber, indexTitle, indexYear);
    indexButton.addEventListener("pointerenter", () => {
      clearHoverTimer();
      setHover(projectIndex);
    });
    indexButton.addEventListener("pointerleave", scheduleHoverClose);
    indexButton.addEventListener("focus", () => {
      if (suppressFocusPreview) {
        return;
      }
      clearHoverTimer();
      setHover(projectIndex);
    });
    indexButton.addEventListener("blur", scheduleHoverClose);
    indexButton.addEventListener("click", (event) => {
      event.preventDefault();
      options.onFocusProject?.(projectIndex);
      togglePin(projectIndex, indexButton);
    });
    item.append(indexButton);
    indexList.append(item);
    indexBindings.push({ index: projectIndex, button: indexButton, project });
  }
  detail.addEventListener("pointerenter", clearHoverTimer);
  detail.addEventListener("pointerleave", scheduleHoverClose);
  closeButton.addEventListener("click", closePanel);
  nextButton.addEventListener("click", () => {
    const current = pinnedIndex >= 0 ? pinnedIndex : activeIndex;
    const next = current < 0 ? 0 : (current + 1) % manifest.projects.length;
    options.onFocusProject?.(next);
    togglePin(next, indexBindings[next].button);
  });
  const endFieldPress = () => {
    fieldPress = false;
  };
  canvas.addEventListener("pointerdown", () => {
    fieldPress = true;
    if (pinnedIndex < 0 && hoverIndex >= 0) {
      hoverIndex = -1;
      syncActive();
    }
  }, { signal });
  canvas.addEventListener("pointerup", endFieldPress, { signal });
  canvas.addEventListener("pointercancel", endFieldPress, { signal });
  canvas.addEventListener("lostpointercapture", endFieldPress, { signal });
  window.addEventListener("pointermove", (event) => {
    if (event.target !== canvas || fieldPress) {
      return;
    }
    const index2 = bodyAt(event.clientX, event.clientY);
    if (hoverCloseTimer !== 0 && index2 < 0) {
      return;
    }
    hoverPosition = index2 >= 0 ? { x: event.clientX, y: event.clientY } : { x: 0, y: 0 };
    setHover(index2);
  }, { passive: true, signal });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && (pinnedIndex >= 0 || activeIndex >= 0)) {
      closePanel();
    }
  }, { signal });
  window.addEventListener("blur", () => {
    fieldPress = false;
    if (pinnedIndex < 0) {
      hoverIndex = -1;
      syncActive();
    }
  }, { signal });
  const updateMarkers = (runtime, viewport, time, camera) => {
    const shouldUpdateMetric = time - lastMetricAt >= 1 / METRIC_HZ;
    if (shouldUpdateMetric) {
      lastMetricAt = time;
    }
    const focusIndex = focusIndexForStation(camera.station, manifest.projects.length);
    const bodies = projectCorridorBodies(bodyStationForScroll(camera.station), viewport, camera, manifest.projects.length);
    const showScene = introProgressForStation(camera.station) >= 0.72;
    const margin = viewport.cssWidth <= 760 ? 92 : 0;
    for (let projectIndex = 0;projectIndex < markers.length; projectIndex += 1) {
      const marker = markers[projectIndex];
      const body = bodies[projectIndex];
      const base = projectIndex * 32;
      const isNearFocus = projectIndex === focusIndex || projectIndex === activeIndex || projectIndex === pinnedIndex;
      const visible = showScene && body.visible && body.opacity > 0.18 && isNearFocus;
      const markerX = clamp(body.screenX, margin, viewport.cssWidth - margin);
      const markerY = clamp(viewport.cssHeight - body.screenY - body.radius + 4, 92, viewport.cssHeight - 24);
      marker.wrap.style.transform = `matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,${markerX.toFixed(2)},${markerY.toFixed(2)},0,1)`;
      marker.wrap.style.opacity = visible ? String(0.36 + body.opacity * 0.64) : "0";
      marker.wrap.style.pointerEvents = visible ? "auto" : "none";
      marker.button.tabIndex = visible ? 0 : -1;
      marker.button.classList.toggle("is-focus", projectIndex === focusIndex);
      marker.button.style.setProperty("--marker-accent", bodyColorCss(projectIndex));
      if (shouldUpdateMetric) {
        marker.metric.textContent = formatWithUnit(runtime.data[base + 27], marker.project.telemetry.unit);
      }
    }
  };
  const updateTelemetry = (runtime, index2, time) => {
    if (time - lastTelemetryAt < 1 / TELEMETRY_HZ) {
      return;
    }
    lastTelemetryAt = time;
    const project = manifest.projects[index2];
    const base = index2 * 32;
    const tableBase = index2 * 16;
    const data = runtime.data;
    const primaryValue = data[base + 27];
    const secondaryValue = project.stateMachine.kind === "hysteresis" ? data[base + 6] * 1000 : Math.abs(data[base + 2]) * 1000;
    const phase = data[base + 10];
    const stressValue = data[base + 4];
    const plastic = data[base + 5];
    const yieldStress = compiled.inclusionTable[tableBase + 7];
    const stressScale = Math.max(yieldStress * 2.4, 0.0001);
    const sigmaOne = stressValue;
    const sigmaTwo = stressValue * 0.28 - plastic * 0.45;
    const center = clamp((sigmaOne + sigmaTwo) * 0.5 / stressScale, -0.92, 0.92);
    const radius = clamp(Math.abs(sigmaOne - sigmaTwo) * 0.5 / stressScale, 0.018, 1.05);
    primary.value.textContent = formatValue(primaryValue, project.telemetry.unit);
    secondary.value.textContent = formatValue(secondaryValue, project.telemetry.secondaryUnit);
    state.textContent = phaseLabel(phase);
    mohr.stateCircle.setAttribute("cx", center.toFixed(4));
    mohr.stateCircle.setAttribute("r", radius.toFixed(4));
    mohr.yieldCircle.setAttribute("r", clamp(yieldStress / stressScale, 0.06, 1.05).toFixed(4));
    const load = data[base];
    const amplitude = Math.max(data[base + 17], 0.0001);
    const x = clamp(load / amplitude, -1.08, 1.08);
    const strain = data[base + 2];
    maxTraceStrain = Math.max(maxTraceStrain * 0.995, Math.abs(strain));
    const strainScale = Math.max(0.0005, maxTraceStrain * 1.1);
    const y = clamp(strain / strainScale, -1.08, 1.08);
    tracePoints.push([x, y]);
    if (tracePoints.length > TRACE_POINTS) {
      tracePoints.shift();
    }
    trace.trace.setAttribute("points", tracePoints.map(([px, py]) => `${px.toFixed(3)},${py.toFixed(3)}`).join(" "));
  };
  return {
    update(runtime, viewport, _pointerX, _pointerY, time, camera) {
      if (disposed) {
        return;
      }
      cameraState = camera;
      viewportState = viewport;
      updateMarkers(runtime, viewport, time, camera);
      const totalStations = Math.max(1, manifest.projects.length);
      const progress = clamp(camera.station / totalStations, 0, 1);
      scrollProgress.style.width = `${progress * 100}%`;
      const focusIndex = focusIndexForStation(camera.station, manifest.projects.length);
      worldBadge.textContent = introProgressForStation(camera.station) < 0.72 ? "Galaxy" : focusIndex >= 0 && focusIndex < manifest.projects.length ? `Focused world: ${manifest.projects[focusIndex].title}` : "Galaxy";
      if (hoverIndex >= 0 && hoverIndex < manifest.projects.length) {
        const project = manifest.projects[hoverIndex];
        bodyTooltip.textContent = project.title;
        bodyTooltip.style.display = "block";
        bodyTooltip.style.left = `${hoverPosition.x}px`;
        bodyTooltip.style.top = `${hoverPosition.y}px`;
      } else {
        bodyTooltip.style.display = "none";
      }
      fallbackList.replaceChildren(...manifest.projects.filter((project) => project.links.every((link) => resolveOpenableHref(link.href) === null)).map((project) => el("span", "fallback-list__item", project.title)));
      if (activeIndex >= 0) {
        updateTelemetry(runtime, activeIndex, time);
      }
    },
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      clearHoverTimer();
      controller.abort();
      root.replaceChildren();
    }
  };
}

// src/app/a11y.ts
var nextId = 1;
function installA11y(root, manifest) {
  const id = nextId;
  nextId += 1;
  const titleId = `residual-a11y-title-${id}`;
  const instructionsId = `residual-a11y-instructions-${id}`;
  const section = document.createElement("section");
  section.className = "sr-only";
  section.setAttribute("aria-labelledby", titleId);
  section.setAttribute("aria-describedby", instructionsId);
  const title = document.createElement("h1");
  title.id = titleId;
  title.textContent = "RESIDUAL";
  const instructions = document.createElement("p");
  instructions.id = instructionsId;
  instructions.textContent = "A photoelastic web developer portfolio. Use the project index or specimen markers to inspect work. Hover or focus a marker to preview, click to pin, or hold a specimen until it yields to open its public link. Arrow keys move the indenter; Space applies load.";
  const list = document.createElement("ul");
  for (const project of manifest.projects) {
    const item = document.createElement("li");
    const article = document.createElement("article");
    const heading = document.createElement("h2");
    heading.textContent = project.title;
    const meta = document.createElement("p");
    meta.textContent = `${project.role} - ${project.year} - ${project.provenance} - ${project.subtitle}`;
    const summary = document.createElement("p");
    summary.textContent = project.summary;
    const outcome = document.createElement("p");
    outcome.textContent = `Outcome: ${project.outcome}`;
    const stack = document.createElement("p");
    stack.textContent = `Stack: ${project.stack.join(", ")}`;
    const details = document.createElement("ul");
    for (const detail of project.details) {
      const item2 = document.createElement("li");
      item2.textContent = detail;
      details.append(item2);
    }
    const telemetry = document.createElement("p");
    telemetry.textContent = `${project.telemetry.primaryLabel} / ${project.telemetry.secondaryLabel} (${project.telemetry.unit} / ${project.telemetry.secondaryUnit})`;
    article.append(heading, meta, summary, outcome, stack, details, telemetry);
    item.append(article);
    list.append(item);
  }
  const status = document.createElement("div");
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  status.textContent = "Ready.";
  const announcement = document.createElement("div");
  announcement.setAttribute("role", "status");
  announcement.setAttribute("aria-live", "assertive");
  announcement.setAttribute("aria-atomic", "true");
  section.append(title, instructions, list, status, announcement);
  root.append(section);
  let disposed = false;
  return {
    setStatus(message) {
      if (!disposed) {
        status.textContent = message;
      }
    },
    announce(message) {
      if (!disposed) {
        announcement.textContent = message;
      }
    },
    dispose() {
      if (disposed) {
        return;
      }
      disposed = true;
      section.remove();
    }
  };
}

// src/app/input.ts
class IndenterController {
  canvas;
  readout;
  onPressStart;
  onPressEnd;
  mapPointer;
  smoothing;
  keyboardSpeed;
  hoverLoad;
  keys = new Set;
  targetX = DOMAIN_WIDTH * 0.5;
  targetY = DOMAIN_HEIGHT * 0.5;
  targetLoad = 0;
  currentX = DOMAIN_WIDTH * 0.5;
  currentY = DOMAIN_HEIGHT * 0.5;
  currentLoad = 0;
  pointerId = null;
  pressStartX = 0;
  pressStartY = 0;
  pressStartClientX = 0;
  pressStartClientY = 0;
  pressStartTime = 0;
  pressDragged = false;
  hovering = false;
  disposed = false;
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.onPressStart = options.onPressStart;
    this.onPressEnd = options.onPressEnd;
    this.mapPointer = options.mapPointer;
    this.smoothing = options.smoothing ?? 0.045;
    this.keyboardSpeed = options.keyboardSpeed ?? 0.4;
    this.hoverLoad = clamp(options.hoverLoad ?? 0.18, 0, 1);
    this.readout = {
      x: this.currentX,
      y: this.currentY,
      load: 0,
      active: false
    };
    canvas.addEventListener("pointerenter", this.handlePointerEnter, {
      passive: true
    });
    canvas.addEventListener("pointerleave", this.handlePointerLeave, {
      passive: true
    });
    canvas.addEventListener("pointerdown", this.handlePointerDown, {
      passive: false
    });
    canvas.addEventListener("pointermove", this.handlePointerMove, {
      passive: false
    });
    canvas.addEventListener("pointerup", this.handlePointerUp);
    canvas.addEventListener("pointercancel", this.handlePointerUp);
    canvas.addEventListener("lostpointercapture", this.handlePointerUp);
    canvas.addEventListener("keydown", this.handleKeyDown);
    canvas.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);
  }
  setDomainTarget(x, y) {
    this.targetX = clamp(x, 0, DOMAIN_WIDTH);
    this.targetY = clamp(y, 0, DOMAIN_HEIGHT);
  }
  update(dt) {
    if (this.disposed || !Number.isFinite(dt) || dt <= 0) {
      return;
    }
    let moveX = 0;
    let moveY = 0;
    if (this.keys.has("ArrowLeft"))
      moveX -= 1;
    if (this.keys.has("ArrowRight"))
      moveX += 1;
    if (this.keys.has("ArrowDown"))
      moveY -= 1;
    if (this.keys.has("ArrowUp"))
      moveY += 1;
    const moveLength = Math.hypot(moveX, moveY);
    if (moveLength > 0) {
      const step = this.keyboardSpeed * dt / moveLength;
      this.targetX += moveX * step * DOMAIN_WIDTH;
      this.targetY += moveY * step * DOMAIN_HEIGHT;
      this.targetX = clamp(this.targetX, 0, DOMAIN_WIDTH);
      this.targetY = clamp(this.targetY, 0, DOMAIN_HEIGHT);
    }
    const alpha = 1 - Math.exp(-dt / this.smoothing);
    this.currentX += (this.targetX - this.currentX) * alpha;
    this.currentY += (this.targetY - this.currentY) * alpha;
    this.currentLoad += (this.targetLoad - this.currentLoad) * alpha;
    this.readout.x = this.currentX;
    this.readout.y = this.currentY;
    this.readout.load = this.currentLoad;
    this.readout.active = this.pointerId !== null || this.keys.has("Space") || this.hovering;
  }
  dispose() {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.canvas.removeEventListener("pointerenter", this.handlePointerEnter);
    this.canvas.removeEventListener("pointerleave", this.handlePointerLeave);
    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    this.canvas.removeEventListener("pointermove", this.handlePointerMove);
    this.canvas.removeEventListener("pointerup", this.handlePointerUp);
    this.canvas.removeEventListener("pointercancel", this.handlePointerUp);
    this.canvas.removeEventListener("lostpointercapture", this.handlePointerUp);
    this.canvas.removeEventListener("keydown", this.handleKeyDown);
    this.canvas.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleBlur);
    this.keys.clear();
    this.pointerId = null;
    this.hovering = false;
  }
  setTargetFromPointer(event) {
    if (this.mapPointer !== undefined) {
      const mapped = this.mapPointer(event.clientX, event.clientY);
      this.targetX = clamp(mapped.x, 0, DOMAIN_WIDTH);
      this.targetY = clamp(mapped.y, 0, DOMAIN_HEIGHT);
      return;
    }
    const rect = this.canvas.getBoundingClientRect();
    const u = rect.width > 0 ? (event.clientX - rect.left) / rect.width : 0.5;
    const v = rect.height > 0 ? (event.clientY - rect.top) / rect.height : 0.5;
    this.targetX = clamp(u, 0, 1) * DOMAIN_WIDTH;
    this.targetY = (1 - clamp(v, 0, 1)) * DOMAIN_HEIGHT;
  }
  handlePointerEnter = (event) => {
    if (event.pointerType !== "mouse" || this.pointerId !== null) {
      return;
    }
    this.hovering = true;
    this.setTargetFromPointer(event);
    this.targetLoad = this.hoverLoad;
  };
  handlePointerLeave = (event) => {
    if (event.pointerType !== "mouse" || this.pointerId !== null) {
      return;
    }
    this.hovering = false;
    this.targetLoad = this.keys.has("Space") ? 1 : 0;
  };
  handlePointerDown = (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") {
      return;
    }
    if (event.pointerType !== "touch") {
      event.preventDefault();
      this.canvas.setPointerCapture(event.pointerId);
    }
    this.canvas.focus({ preventScroll: true });
    this.pointerId = event.pointerId;
    this.setTargetFromPointer(event);
    this.pressStartX = this.targetX;
    this.pressStartY = this.targetY;
    this.pressStartClientX = event.clientX;
    this.pressStartClientY = event.clientY;
    this.pressStartTime = performance.now();
    this.pressDragged = false;
    if (event.pointerType === "mouse") {
      this.hovering = true;
    }
    this.targetLoad = 1;
    this.onPressStart?.(this.targetX, this.targetY, event.clientX, event.clientY);
  };
  handlePointerMove = (event) => {
    if (this.pointerId !== event.pointerId) {
      if (event.pointerType === "mouse" && this.pointerId === null) {
        this.hovering = true;
        this.setTargetFromPointer(event);
        this.targetLoad = this.hoverLoad;
      }
      return;
    }
    if (event.pointerType !== "touch") {
      event.preventDefault();
    }
    this.setTargetFromPointer(event);
    if (Math.hypot(event.clientX - this.pressStartClientX, event.clientY - this.pressStartClientY) > 6) {
      this.pressDragged = true;
    }
  };
  handlePointerUp = (event) => {
    if (this.pointerId !== event.pointerId) {
      return;
    }
    const press = {
      x: this.targetX,
      y: this.targetY,
      startX: this.pressStartX,
      startY: this.pressStartY,
      duration: Math.max(0, (performance.now() - this.pressStartTime) / 1000),
      dragged: this.pressDragged,
      clean: event.type === "pointerup"
    };
    this.pointerId = null;
    this.targetLoad = this.hovering ? this.hoverLoad : 0;
    if (this.canvas.hasPointerCapture(event.pointerId)) {
      this.canvas.releasePointerCapture(event.pointerId);
    }
    this.onPressEnd?.(press);
  };
  handleKeyDown = (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "ArrowUp" && event.key !== "ArrowDown" && event.key !== "Space") {
      return;
    }
    event.preventDefault();
    this.keys.add(event.key);
    if (event.key === "Space") {
      this.targetLoad = 1;
    }
  };
  handleKeyUp = (event) => {
    if (!this.keys.has(event.key)) {
      return;
    }
    this.keys.delete(event.key);
    if (event.key === "Space") {
      this.targetLoad = 0;
    }
  };
  handleBlur = () => {
    this.keys.clear();
    this.hovering = false;
    this.targetLoad = 0;
    this.pointerId = null;
    this.pressDragged = true;
  };
}

// src/app/boot.ts
var MAX_DPR = 2;
var XPBD_ITERATIONS = 6;
var WARMUP_ITERATIONS = 8;
var WARMUP_SUBSTEPS = 32;
var VELOCITY_DAMPING = 0.996;
var WARMUP_DAMPING = 0.98;
var INDENTER_RADIUS = 0.035;
var INDENTER_MAX_LOAD = 0.08;
var INDENTER_STRENGTH = 0.12;
var SETTLE_P0 = 0.03;
var SETTLE_TAU = 0.9;
var SETTLE_FREQ = 0.7;
var J2_REF = 0.02;
var FRINGE_MAX_ORDER = 8;
var COMPRESSION_SCALE = 12;
var CAMERA_SMOOTHING = 0.22;
var CAMERA_OFFSET_X = 0.018;
var CAMERA_OFFSET_Y = 0.013;
var CAMERA_TILT = 0.034;
var CAMERA_ZOOM = 0.006;

class ViewportTracker {
  canvas;
  viewport;
  onChange;
  observer;
  disposed = false;
  constructor(canvas, onChange) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.viewport = {
      cssWidth: 1,
      cssHeight: 1,
      pixelWidth: 1,
      pixelHeight: 1,
      dpr: 1,
      aspect: 1
    };
    this.observer = typeof ResizeObserver === "function" ? new ResizeObserver(this.handleResize) : null;
    this.observer?.observe(canvas);
    window.addEventListener("resize", this.handleWindowResize, {
      passive: true
    });
    const width = canvas.clientWidth || window.innerWidth || 1;
    const height = canvas.clientHeight || window.innerHeight || 1;
    this.sync(width, height, window.devicePixelRatio || 1);
  }
  dispose() {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.observer?.disconnect();
    window.removeEventListener("resize", this.handleWindowResize);
  }
  sync(cssWidth, cssHeight, rawDpr) {
    if (this.disposed) {
      return;
    }
    const dpr = Math.max(1, Math.min(rawDpr, MAX_DPR));
    const width = Math.max(1, cssWidth);
    const height = Math.max(1, cssHeight);
    const pixelWidth = Math.max(1, Math.round(width * dpr));
    const pixelHeight = Math.max(1, Math.round(height * dpr));
    if (this.canvas.width !== pixelWidth) {
      this.canvas.width = pixelWidth;
    }
    if (this.canvas.height !== pixelHeight) {
      this.canvas.height = pixelHeight;
    }
    this.viewport.cssWidth = width;
    this.viewport.cssHeight = height;
    this.viewport.pixelWidth = pixelWidth;
    this.viewport.pixelHeight = pixelHeight;
    this.viewport.dpr = dpr;
    this.viewport.aspect = pixelWidth / pixelHeight;
    this.onChange?.(this.viewport);
  }
  handleResize = (entries) => {
    const entry = entries[entries.length - 1];
    if (entry === undefined) {
      return;
    }
    this.sync(entry.contentRect.width, entry.contentRect.height, window.devicePixelRatio || 1);
  };
  handleWindowResize = () => {
    const width = this.canvas.clientWidth || window.innerWidth || 1;
    const height = this.canvas.clientHeight || window.innerHeight || 1;
    this.sync(width, height, window.devicePixelRatio || 1);
  };
}
function bootApp(options) {
  const { canvas, a11yRoot, uiRoot } = options;
  const manifest = validateManifest(options.manifest);
  const compiled = compileContent(manifest);
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
    powerPreference: "high-performance"
  });
  if (gl === null) {
    throw new Error("RESIDUAL requires WebGL2.");
  }
  const floatColorBuffer = gl.getExtension("EXT_color_buffer_float");
  if (floatColorBuffer === null) {
    throw new Error("RESIDUAL requires EXT_color_buffer_float.");
  }
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.disable(gl.CULL_FACE);
  gl.disable(gl.SCISSOR_TEST);
  gl.clearColor(CLEAR_R, CLEAR_G, CLEAR_B, CLEAR_A);
  let reducedMotion = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const settlingSeconds = reducedMotion ? 0 : manifest.specimen.settlingSeconds;
  const frameState = {
    renderWidth: 1,
    renderHeight: 1,
    time: 0,
    dt: FIXED_DT,
    pointerX: DOMAIN_WIDTH * 0.5,
    pointerY: DOMAIN_HEIGHT * 0.5,
    pointerLoad: 0,
    pointerRadius: INDENTER_RADIUS,
    domainWidth: DOMAIN_WIDTH,
    domainHeight: DOMAIN_HEIGHT,
    dx: LATTICE_DX,
    dy: LATTICE_DY,
    damping: VELOCITY_DAMPING,
    settleP0: reducedMotion ? 0 : SETTLE_P0,
    settleTau: SETTLE_TAU,
    settleFreq: SETTLE_FREQ,
    settleDuration: settlingSeconds,
    indenterStrength: INDENTER_STRENGTH,
    maxLoad: INDENTER_MAX_LOAD,
    warmup: 0,
    fringeScale: FRINGE_SCALE,
    j2Ref: J2_REF,
    maxFringe: FRINGE_MAX_ORDER,
    compressionScale: COMPRESSION_SCALE,
    nx: SIM_NX,
    ny: SIM_NY,
    cellsX: SIM_NX - 1,
    cellsY: SIM_NY - 1,
    pointerVx: 0,
    pointerVy: 0,
    pointerActive: 0,
    frameIndex: 0,
    timeSeconds: 0,
    reducedMotion: reducedMotion ? 1 : 0,
    cameraX: 0,
    cameraY: 0,
    cameraTilt: 0,
    cameraZoom: 1,
    scrollStation: 0,
    focusIndex: 0,
    bodyCount: compiled.projectCount
  };
  const setReducedMotion = (enabled) => {
    reducedMotion = enabled;
    frameState.reducedMotion = enabled ? 1 : 0;
  };
  const viewport = new ViewportTracker(canvas, (next) => {
    gl.viewport(0, 0, next.pixelWidth, next.pixelHeight);
  });
  const frameUBO = new FrameUBO(gl);
  const xpbd = new XpbdSolver(gl, compiled);
  const stress = new StressSolver(gl, xpbd.materialATexture, xpbd.inclusionIdTexture);
  const polariscope = new Polariscope(gl);
  const runtime = new ProjectRuntime(compiled);
  const a11y = installA11y(a11yRoot, manifest);
  const stationCount = compiled.projectCount + 1;
  const syncScrollTrack = () => {
    options.scrollTrack.style.height = `${Math.max(1, window.innerHeight) * stationCount}px`;
  };
  let scrollTargetStation = 0;
  let scrollCurrentStation = 0;
  const readScroll = () => {
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    scrollTargetStation = maxScroll <= 0 || stationCount <= 1 ? 0 : window.scrollY / maxScroll * (stationCount - 1);
    scrollTargetStation = Math.max(0, Math.min(stationCount - 1, scrollTargetStation));
  };
  const scrollToStation = (index) => {
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const station = Math.max(0, Math.min(stationCount - 1, projectStation(index)));
    const top = stationCount <= 1 || maxScroll <= 0 ? 0 : station / (stationCount - 1) * maxScroll;
    window.scrollTo({
      top,
      behavior: reducedMotion ? "auto" : "smooth"
    });
  };
  const handleScroll = () => readScroll();
  const handleResize = () => {
    syncScrollTrack();
    readScroll();
  };
  window.addEventListener("scroll", handleScroll, { passive: true });
  window.addEventListener("resize", handleResize, { passive: true });
  syncScrollTrack();
  readScroll();
  scrollCurrentStation = scrollTargetStation;
  let cameraX = 0;
  let cameraY = 0;
  let cameraView = {
    x: 0,
    y: 0,
    tilt: 0,
    zoom: 1,
    station: scrollTargetStation
  };
  let focusIndex = focusIndexForStation(scrollTargetStation, compiled.projectCount);
  const projectedBodies = () => projectCorridorBodies(bodyStationForScroll(cameraView.station), viewport.viewport, cameraView, compiled.projectCount);
  const bodyAtScreen = (clientX, clientY) => {
    if (introProgressForStation(cameraView.station) < 0.72) {
      return -1;
    }
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = rect.height - (clientY - rect.top);
    const bodies = projectedBodies();
    let best = -1;
    let bestScore = Number.POSITIVE_INFINITY;
    for (const body of bodies) {
      if (!body.visible || body.opacity < 0.18) {
        continue;
      }
      const distance = Math.hypot(x - body.screenX, y - body.screenY);
      const score = distance / Math.max(1, body.radius);
      if (score <= 1.15 && score < bestScore) {
        best = body.index;
        bestScore = score;
      }
    }
    return best;
  };
  const mapPointerToDomain = (clientX, clientY) => {
    const bodies = projectedBodies();
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = rect.height - (clientY - rect.top);
    const target = bodyAtScreen(clientX, clientY);
    const body = (target >= 0 ? bodies[target] : undefined) ?? bodies[focusIndex] ?? bodies[0];
    if (body === undefined) {
      return { x: DOMAIN_WIDTH * 0.5, y: DOMAIN_HEIGHT * 0.5 };
    }
    const tableBase = body.index * 16;
    const cx = compiled.inclusionTable[tableBase];
    const cy = compiled.inclusionTable[tableBase + 1];
    const rx = Math.max(0.001, compiled.inclusionTable[tableBase + 2]);
    const ry = Math.max(0.001, compiled.inclusionTable[tableBase + 3]);
    const localX = Math.max(-1.35, Math.min(1.35, (x - body.screenX) / Math.max(1, body.radius)));
    const localY = Math.max(-1.35, Math.min(1.35, (y - body.screenY) / Math.max(1, body.radius)));
    return {
      x: Math.max(0, Math.min(DOMAIN_WIDTH, cx + localX * rx * 1.08)),
      y: Math.max(0, Math.min(DOMAIN_HEIGHT, cy + localY * ry * 1.08))
    };
  };
  const openProject = (index) => {
    const project = manifest.projects[index];
    const href = project.links.map((entry) => resolveOpenableHref(entry.href)).find((value) => value !== null);
    if (href === undefined || href === null) {
      a11y.announce(`No public link is available for ${project.title}.`);
      return;
    }
    openExternalHref(href);
    a11y.announce(`Opening ${project.title} in a new tab.`);
  };
  let pressedProject = -1;
  let pressedYielded = false;
  const indenter = new IndenterController(canvas, {
    mapPointer: mapPointerToDomain,
    onPressStart: (_x, _y, clientX, clientY) => {
      pressedProject = bodyAtScreen(clientX, clientY);
      pressedYielded = false;
    },
    onPressEnd: (press) => {
      const projectIndex = pressedProject;
      if (!press.clean || press.dragged || projectIndex < 0) {
        pressedProject = -1;
        pressedYielded = false;
        return;
      }
      const base = projectIndex * 32;
      const tableBase = projectIndex * 16;
      const localLoad = runtime.data[base];
      const stressValue = Math.abs(runtime.data[base + 4]);
      const yieldStress = compiled.inclusionTable[tableBase + 7];
      const loaded = localLoad > 0.002 || stressValue > yieldStress * 0.1;
      const yielded = pressedYielded || runtime.data[base + 5] > 0.00001 || stressValue >= yieldStress * 0.98;
      const quick = press.duration <= 0.35;
      if (quick && loaded || yielded && press.duration > 0.2) {
        openProject(projectIndex);
      }
      pressedProject = -1;
      pressedYielded = false;
    }
  });
  indenter.setDomainTarget(compiled.inclusionTable[focusIndex * 16], compiled.inclusionTable[focusIndex * 16 + 1]);
  const ui = installPortfolioUi({
    root: uiRoot,
    manifest,
    compiled,
    indenter,
    a11y,
    onFocusProject: scrollToStation,
    setReducedMotion,
    initialReducedMotion: reducedMotion
  });
  const scheduler = new FixedStepScheduler;
  let frameId = 0;
  let running = true;
  let simTime = 0;
  let frameIndex = 0;
  frameState.renderWidth = viewport.viewport.pixelWidth;
  frameState.renderHeight = viewport.viewport.pixelHeight;
  frameState.damping = WARMUP_DAMPING;
  frameState.settleP0 = 0;
  frameState.settleDuration = 0;
  frameState.warmup = 1;
  frameUBO.update(gl, frameState);
  xpbd.warmup(WARMUP_SUBSTEPS, WARMUP_ITERATIONS);
  stress.step(xpbd.stateTexture);
  frameState.damping = VELOCITY_DAMPING;
  frameState.settleP0 = reducedMotion ? 0 : SETTLE_P0;
  frameState.settleDuration = settlingSeconds;
  frameState.warmup = 0;
  const buildCosmicBodies = () => {
    const height = Math.max(1, viewport.viewport.cssHeight);
    const intro = smoothstep(0.62, 1, cameraView.station);
    return projectedBodies().filter((body) => body.visible && body.opacity * intro > 0.015).sort((a, b) => b.depth - a.depth).slice(0, 8).map((body) => {
      const tableBase = body.index * 16;
      const project = manifest.projects[body.index];
      const shape = project.shape;
      const color = bodyColor(body.index);
      const opacity = body.opacity * intro;
      return {
        shape: [
          body.screenX / height,
          body.screenY / height,
          body.radius / height,
          opacity
        ],
        color: [color[0], color[1], color[2], opacity],
        domain: [
          compiled.inclusionTable[tableBase] / DOMAIN_WIDTH,
          compiled.inclusionTable[tableBase + 1] / DOMAIN_HEIGHT,
          compiled.inclusionTable[tableBase + 2] / DOMAIN_WIDTH,
          compiled.inclusionTable[tableBase + 3] / DOMAIN_HEIGHT
        ],
        look: [
          shape.angle,
          shape.kind === "superellipse" ? shape.exponent : 2,
          body.focus,
          project.placementSeed
        ]
      };
    });
  };
  const renderFrame = (nowMs) => {
    if (!running) {
      return;
    }
    scheduler.advance(nowMs / 1000, (dt) => {
      indenter.update(dt);
      const pointerX2 = indenter.readout.x;
      const pointerY2 = indenter.readout.y;
      runtime.update(dt, indenter.readout);
      scrollCurrentStation = scrollTargetStation;
      const nextFocus = focusIndexForStation(scrollCurrentStation, compiled.projectCount);
      if (nextFocus !== focusIndex) {
        focusIndex = nextFocus;
        indenter.setDomainTarget(compiled.inclusionTable[focusIndex * 16], compiled.inclusionTable[focusIndex * 16 + 1]);
      }
      const focusTableBase = focusIndex * 16;
      const focusCx = compiled.inclusionTable[focusTableBase];
      const focusCy = compiled.inclusionTable[focusTableBase + 1];
      const focusRx = Math.max(0.001, compiled.inclusionTable[focusTableBase + 2]);
      const focusRy = Math.max(0.001, compiled.inclusionTable[focusTableBase + 3]);
      const cameraTargetX = reducedMotion || !indenter.readout.active ? 0 : Math.max(-1, Math.min(1, (pointerX2 - focusCx) / focusRx));
      const cameraTargetY = reducedMotion || !indenter.readout.active ? 0 : Math.max(-1, Math.min(1, (pointerY2 - focusCy) / focusRy));
      const cameraAlpha = 1 - Math.exp(-dt / CAMERA_SMOOTHING);
      cameraX += (cameraTargetX - cameraX) * cameraAlpha;
      cameraY += (cameraTargetY - cameraY) * cameraAlpha;
      cameraView = {
        x: -cameraX * CAMERA_OFFSET_X,
        y: -cameraY * CAMERA_OFFSET_Y,
        tilt: cameraX * CAMERA_TILT,
        zoom: 1 + Math.hypot(cameraX, cameraY) * CAMERA_ZOOM,
        station: scrollCurrentStation
      };
      if (pressedProject >= 0) {
        const base = pressedProject * 32;
        const tableBase = pressedProject * 16;
        const plastic = runtime.data[base + 5];
        const stressValue = Math.abs(runtime.data[base + 4]);
        const yieldStress = compiled.inclusionTable[tableBase + 7];
        const phase = runtime.data[base + 10];
        if (plastic > 0.00001 || stressValue >= yieldStress * 0.98 || phase === 3 || phase === 5) {
          pressedYielded = true;
        }
      }
      simTime += dt;
      frameState.time = simTime;
      frameState.dt = dt;
      frameState.pointerX = pointerX2;
      frameState.pointerY = pointerY2;
      frameState.pointerLoad = indenter.readout.load * INDENTER_MAX_LOAD;
      frameState.pointerActive = indenter.readout.active ? 1 : 0;
      frameState.cameraX = cameraView.x;
      frameState.cameraY = cameraView.y;
      frameState.cameraTilt = cameraView.tilt;
      frameState.cameraZoom = cameraView.zoom;
      frameState.reducedMotion = reducedMotion ? 1 : 0;
      frameState.scrollStation = cameraView.station;
      frameState.focusIndex = focusIndex;
      frameState.bodyCount = compiled.projectCount;
      frameUBO.update(gl, frameState);
      xpbd.step(XPBD_ITERATIONS);
      stress.step(xpbd.stateTexture);
    });
    frameState.renderWidth = viewport.viewport.pixelWidth;
    frameState.renderHeight = viewport.viewport.pixelHeight;
    frameState.time = simTime;
    frameState.dt = FIXED_DT;
    frameState.pointerX = indenter.readout.x;
    frameState.pointerY = indenter.readout.y;
    frameState.pointerLoad = indenter.readout.load * INDENTER_MAX_LOAD;
    frameState.pointerActive = indenter.readout.active ? 1 : 0;
    frameState.cameraX = cameraView.x;
    frameState.cameraY = cameraView.y;
    frameState.cameraTilt = cameraView.tilt;
    frameState.cameraZoom = cameraView.zoom;
    frameState.reducedMotion = reducedMotion ? 1 : 0;
    frameState.scrollStation = cameraView.station;
    frameState.focusIndex = focusIndex;
    frameState.bodyCount = compiled.projectCount;
    frameState.frameIndex = frameIndex;
    frameState.timeSeconds = simTime;
    frameUBO.update(gl, frameState);
    const width = viewport.viewport.pixelWidth;
    const height = viewport.viewport.pixelHeight;
    const pointerX = indenter.readout.x;
    const pointerY = indenter.readout.y;
    gl.clear(gl.COLOR_BUFFER_BIT);
    polariscope.render(null, width, height, stress.stressTexture, stress.invariantsTexture, stress.auxTexture, xpbd.inclusionIdTexture, buildCosmicBodies());
    ui.update(runtime, viewport.viewport, pointerX, pointerY, simTime, cameraView);
    frameIndex += 1;
    frameId = requestAnimationFrame(renderFrame);
  };
  gl.clear(gl.COLOR_BUFFER_BIT);
  frameId = requestAnimationFrame(renderFrame);
  return {
    gl,
    compiled,
    scheduler,
    viewport,
    indenter,
    a11y,
    runtime,
    ui,
    dispose() {
      if (!running) {
        return;
      }
      running = false;
      cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleResize);
      indenter.dispose();
      ui.dispose();
      viewport.dispose();
      a11y.dispose();
      polariscope.dispose();
      stress.dispose();
      xpbd.dispose();
      frameUBO.dispose(gl);
    }
  };
}

// src/app/fallback.ts
function renderStaticPortfolio(root, manifest, message) {
  const page = document.createElement("main");
  page.className = "fallback";
  const header = document.createElement("header");
  header.className = "fallback__header";
  const title = document.createElement("h1");
  title.className = "fallback__title";
  title.textContent = "RESIDUAL";
  const note = document.createElement("p");
  note.className = "fallback__note";
  note.textContent = message;
  header.append(title, note);
  const list = document.createElement("ol");
  list.className = "fallback__list";
  for (const project of manifest.projects) {
    const item = document.createElement("li");
    item.className = "fallback__item";
    const heading = document.createElement("h2");
    heading.className = "fallback__project-title";
    heading.textContent = project.title;
    if (project.sample) {
      const sampleBadge = document.createElement("span");
      sampleBadge.className = "body-badge";
      sampleBadge.textContent = "Sample study";
      heading.append(sampleBadge);
    }
    const meta = document.createElement("p");
    meta.className = "fallback__meta";
    meta.textContent = `${project.role} · ${project.year} · ${project.provenance} · ${project.subtitle}`;
    const summary = document.createElement("p");
    summary.className = "fallback__summary";
    summary.textContent = project.summary;
    const outcome = document.createElement("p");
    outcome.className = "fallback__outcome";
    outcome.textContent = project.outcome;
    const stack = document.createElement("ul");
    stack.className = "fallback__stack";
    stack.setAttribute("aria-label", "Stack");
    for (const entry of project.stack) {
      const item2 = document.createElement("li");
      item2.textContent = entry;
      stack.append(item2);
    }
    const details = document.createElement("ul");
    details.className = "fallback__details";
    for (const detail of project.details) {
      const entry = document.createElement("li");
      entry.textContent = detail;
      details.append(entry);
    }
    const links = document.createElement("div");
    links.className = "fallback__links";
    for (const link of project.links) {
      const href = resolveOpenableHref(link.href);
      if (href === null) {
        const unavailable = document.createElement("span");
        unavailable.className = "button button--static";
        unavailable.setAttribute("aria-disabled", "true");
        unavailable.textContent = "Link unavailable";
        links.append(unavailable);
        continue;
      }
      const anchor = document.createElement("a");
      anchor.className = "button button--primary";
      anchor.href = href;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      anchor.textContent = link.label;
      links.append(anchor);
    }
    item.append(heading, meta, summary, outcome, stack, details, links);
    list.append(item);
  }
  page.append(header, list);
  root.replaceChildren(page);
}

// src/main.ts
var portfolioManifest = {
  schemaVersion: 1,
  specimen: {
    matrix: {
      lambda: 1,
      mu: 1,
      yieldStress: 0.03,
      hardening: 0.05,
      viscosity: 2,
      prestress: 0,
      density: 1
    },
    placement: "halton-relaxed",
    settlingSeconds: 2.5,
    ambientGain: 0.06
  },
  projects: [
    {
      id: asProjectId("morent"),
      title: "Morent",
      subtitle: "Full-stack car rental with Stripe fulfilment",
      role: "Full-stack engineering",
      sample: true,
      summary: "A complete car-rental flow — browse, quote, book, pay, and manage — with separate customer and owner workspaces. Auth is self-hosted and payment fulfilment is driven by signed webhooks rather than a client-side redirect.",
      outcome: "192 automated tests · Stripe test-mode demo",
      stack: [
        "Next.js 16",
        "FastAPI",
        "Neon Postgres",
        "Stripe",
        "Better Auth",
        "SSE"
      ],
      provenance: "Independent build · Live demo",
      details: [
        "Built the Next.js 16 App Router frontend and FastAPI API on Neon Postgres, with Better Auth, JWKS verification, and Alembic migration checks in CI.",
        "Implemented Stripe Payment Element checkout and durable-idempotent webhook fulfilment; the server prices every booking and stores integer-cent totals.",
        "Added in-process SSE for booking messages and notifications, plus role-gated owner tools for fleet, bookings, and calendar."
      ],
      year: 2026,
      links: [
        {
          label: "Live demo",
          href: "https://morent-mu-two.vercel.app"
        },
        {
          label: "Source",
          href: "https://github.com/Mhammadkhan17/Morent"
        }
      ],
      material: {
        lambda: 1.35,
        mu: 2.05,
        yieldStress: 0.0135,
        hardening: 0.14,
        viscosity: 1.7,
        prestress: 0.016,
        density: 1.06
      },
      shape: {
        kind: "ellipse",
        rx: 0.088,
        ry: 0.062,
        angle: 0.36
      },
      stateMachine: {
        kind: "creep",
        loadAmplitude: 0.045,
        holdSeconds: 2.8,
        creepCompliance: 0.011,
        relaxationTime: 1.5,
        recoveryTime: 4.5
      },
      telemetry: {
        primaryLabel: "Probe response",
        secondaryLabel: "Residual strain",
        unit: "idx",
        secondaryUnit: "mε"
      },
      placementSeed: 0.173
    },
    {
      id: asProjectId("policy-qa"),
      title: "Policy Q&A",
      subtitle: "Grounded answers over versioned policy documents",
      sample: true,
      role: "AI engineering / Retrieval",
      summary: "A retrieval-augmented assistant for long-form governance documents. It answers with document, section, version, and effective-date citations, resolves as-of questions against historical versions, and refuses or asks for clarification when evidence is weak.",
      outcome: "recall@5 0.990 · 50-question golden set",
      stack: [
        "Next.js 16",
        "FastAPI",
        "LangGraph",
        "Qdrant",
        "Gemini",
        "BM25"
      ],
      provenance: "Independent build · Live demo",
      details: [
        "Built a LangGraph pipeline that validates, rewrites, retrieves, grades, generates structured claims, and verifies citations before returning an answer.",
        "Fused Gemini embeddings with in-memory BM25 via reciprocal rank fusion; calibrated dense-score gates route each question to answer, clarify, or refuse.",
        "Evaluated against a 50-question golden set with 11 policy documents; retrieval reached recall@5 0.990."
      ],
      year: 2026,
      links: [
        {
          label: "Live demo",
          href: "https://qa-bot-gamma.vercel.app"
        },
        {
          label: "Source",
          href: "https://github.com/Mhammadkhan17/Policy-QA-Bot"
        }
      ],
      material: {
        lambda: 0.92,
        mu: 1.45,
        yieldStress: 0.019,
        hardening: 0.2,
        viscosity: 2.3,
        prestress: 0.01,
        density: 0.94
      },
      shape: {
        kind: "superellipse",
        rx: 0.072,
        ry: 0.092,
        angle: -0.3,
        exponent: 3.2
      },
      stateMachine: {
        kind: "hysteresis",
        loadAmplitude: 0.047,
        cycles: 9,
        frequency: 0.19,
        hardening: 0.16,
        dissipation: 0.62
      },
      telemetry: {
        primaryLabel: "Probe response",
        secondaryLabel: "Retained strain",
        unit: "idx",
        secondaryUnit: "mε"
      },
      placementSeed: 0.417
    },
    {
      id: asProjectId("cloud-kitchen-erp"),
      title: "Cloud Kitchen ERP",
      subtitle: "Real-time operations for multi-brand kitchens",
      sample: true,
      role: "Product engineering / Realtime",
      summary: "A working ERP for dark kitchens that run several brands from one shared inventory. Orders move through a live kitchen display, recipes resolve to ingredient quantities, and public tracking pages stay in sync with the pass.",
      outcome: "12 menu items · 3 brands · 25 ingredients",
      stack: [
        "Vue 3",
        "TypeScript",
        "Socket.IO",
        "PrimeVue",
        "TanStack Query",
        "JSON Server"
      ],
      provenance: "Independent build · Case study",
      details: [
        "Built the Vue 3 operations UI around a Socket.IO order feed with a 30-second polling fallback and full lifecycle timestamps.",
        "Connected recipes to shared inventory so 12 menu items across 3 brands resolve to ingredient-level quantities and stock movements.",
        "Added brand analytics, wastage logging, and customer tracking and portal views fed by the same real-time source."
      ],
      year: 2026,
      links: [
        {
          label: "Live demo",
          href: "https://erp-kitchen-five.vercel.app/"
        },
        {
          label: "Source",
          href: "https://github.com/Mhammadkhan17/ERP_Kitchen"
        }
      ],
      material: {
        lambda: 1.7,
        mu: 2.6,
        yieldStress: 0.011,
        hardening: 0.09,
        viscosity: 1.1,
        prestress: 0.021,
        density: 1.18
      },
      shape: {
        kind: "ellipse",
        rx: 0.105,
        ry: 0.074,
        angle: 0.08
      },
      stateMachine: {
        kind: "hysteresis",
        loadAmplitude: 0.05,
        cycles: 7,
        frequency: 0.24,
        hardening: 0.13,
        dissipation: 0.55
      },
      telemetry: {
        primaryLabel: "Probe response",
        secondaryLabel: "Residual strain",
        unit: "idx",
        secondaryUnit: "mε"
      },
      placementSeed: 0.732
    },
    {
      id: asProjectId("todoflow"),
      title: "TodoFlow",
      subtitle: "Tasks, statistics, and document-grounded chat",
      role: "Full-stack engineering / AI tools",
      summary: "A production-shaped task manager with JWT auth, filters, statistics, an AI assistant that calls task tools, and per-user RAG over uploaded documents. The same five task tools are exposed through an MCP server.",
      outcome: "69 backend tests · 5 MCP tools",
      stack: [
        "Next.js 16",
        "FastAPI",
        "PostgreSQL",
        "Qdrant",
        "LangChain",
        "MCP"
      ],
      provenance: "Independent build · Source available",
      details: [
        "Built JWT auth with refresh and revoke flows, Argon2id hashing, rate limiting, and a PostgreSQL-only FastAPI backend.",
        "Implemented per-user document ingestion and retrieval with a local ONNX MiniLM model and Qdrant, returning file-name and score sources.",
        "Added a function-calling chat assistant and MCP server over add, list, complete, update, and delete task tools."
      ],
      year: 2026,
      links: [
        {
          label: "Live demo",
          href: "https://new-todo-app-frontend.vercel.app/"
        },
        {
          label: "Source",
          href: "https://github.com/Mhammadkhan17/Todo_App"
        }
      ],
      material: {
        lambda: 1.1,
        mu: 1.7,
        yieldStress: 0.016,
        hardening: 0.16,
        viscosity: 2,
        prestress: 0.013,
        density: 1
      },
      shape: {
        kind: "superellipse",
        rx: 0.06,
        ry: 0.08,
        angle: 0.55,
        exponent: 2.7
      },
      stateMachine: {
        kind: "creep",
        loadAmplitude: 0.038,
        holdSeconds: 3.4,
        creepCompliance: 0.009,
        relaxationTime: 1.9,
        recoveryTime: 3.6
      },
      telemetry: {
        primaryLabel: "Probe response",
        secondaryLabel: "Residual strain",
        unit: "idx",
        secondaryUnit: "mε"
      },
      placementSeed: 0.281
    },
    {
      id: asProjectId("computer-lot"),
      title: "Computer-Lot",
      subtitle: "Hybrid B2B and B2C lot liquidation",
      role: "Full-stack engineering / Commerce",
      summary: "A liquidation platform for computer lots where checkout creates no payment charge. Orders are fulfilled over WhatsApp Business with a generated deep link, keeping the flow fee-free and outside PCI scope.",
      outcome: "12 migrations · $0 checkout · WhatsApp fulfilment",
      stack: [
        "Next.js 15",
        "FastAPI",
        "Supabase",
        "Postgres",
        "Zustand",
        "Tailwind"
      ],
      provenance: "Independent build · Source available",
      details: [
        "Built the Next.js App Router frontend and FastAPI write layer on Supabase Postgres, with server components for reads and authenticated writes.",
        "Implemented lot pricing, cart persistence, buyer JWT verification, rate limiting, and a WhatsApp checkout handoff.",
        "Authored twelve Supabase migrations, row-level security policies, and a seeded catalogue of ten reference products."
      ],
      year: 2026,
      links: [
        {
          label: "Live demo",
          href: "https://frontend-lac-psi-20.vercel.app/"
        },
        {
          label: "Source",
          href: "https://github.com/Mhammadkhan17/Computer-Lot"
        }
      ],
      material: {
        lambda: 1.55,
        mu: 2.2,
        yieldStress: 0.0125,
        hardening: 0.11,
        viscosity: 1.3,
        prestress: 0.019,
        density: 1.12
      },
      shape: {
        kind: "ellipse",
        rx: 0.093,
        ry: 0.058,
        angle: -0.58
      },
      stateMachine: {
        kind: "hysteresis",
        loadAmplitude: 0.052,
        cycles: 6,
        frequency: 0.21,
        hardening: 0.14,
        dissipation: 0.58
      },
      telemetry: {
        primaryLabel: "Probe response",
        secondaryLabel: "Residual strain",
        unit: "idx",
        secondaryUnit: "mε"
      },
      placementSeed: 0.594
    },
    {
      id: asProjectId("humanoid-robotics"),
      title: "Physical AI & Humanoid Robotics",
      subtitle: "AI-native textbook with a selection-aware tutor",
      role: "AI engineering / Documentation",
      summary: "A Docusaurus textbook on physical AI with a built-in RAG tutor. Readers can highlight a passage, ask about it, and receive a streamed answer grounded in the book's own content.",
      outcome: "Local embeddings · streamed answers · Urdu RTL",
      stack: [
        "Docusaurus 3.9",
        "React 19",
        "FastAPI",
        "Qdrant",
        "ONNX",
        "OpenRouter"
      ],
      provenance: "Independent build · Live site",
      details: [
        "Built a selection-aware FastAPI chat endpoint that scopes retrieval to the highlighted text and current chapter.",
        "Ran embeddings locally with ONNX MiniLM and Qdrant; only the generation call leaves the machine.",
        "Added incremental MDX ingestion, streamed answers, quiz-driven personalization, and right-to-left Urdu translation."
      ],
      year: 2026,
      links: [
        {
          label: "Live site",
          href: "https://physical-ai-humanoid-robotics-cours-zeta.vercel.app"
        },
        {
          label: "Source",
          href: "https://github.com/Mhammadkhan17/Physical-AI-Humanoid-Robotics-Course"
        }
      ],
      material: {
        lambda: 0.78,
        mu: 1.15,
        yieldStress: 0.022,
        hardening: 0.22,
        viscosity: 2.7,
        prestress: 0.008,
        density: 0.9
      },
      shape: {
        kind: "superellipse",
        rx: 0.076,
        ry: 0.098,
        angle: 0.18,
        exponent: 3.7
      },
      stateMachine: {
        kind: "creep",
        loadAmplitude: 0.035,
        holdSeconds: 2.4,
        creepCompliance: 0.014,
        relaxationTime: 1.2,
        recoveryTime: 3.2
      },
      telemetry: {
        primaryLabel: "Probe response",
        secondaryLabel: "Residual strain",
        unit: "idx",
        secondaryUnit: "mε"
      },
      placementSeed: 0.86
    },
    {
      id: asProjectId("resume-builder"),
      title: "Resume Builder",
      subtitle: "Local-first resume editing and export",
      role: "Frontend engineering / Privacy",
      summary: "A browser-only resume builder with ten templates, live paper preview, print-to-PDF, DOCX, Markdown, and JSON export, plus 200-step undo. Data stays in local storage; there is no account or backend.",
      outcome: "10 templates · offline-first · no backend",
      stack: [
        "Svelte 5",
        "SvelteKit",
        "TypeScript",
        "Tailwind",
        "Playwright",
        "DOCX"
      ],
      provenance: "Independent build · Local-first",
      details: [
        "Built the editor in Svelte 5 and SvelteKit with drag-and-drop section ordering and a print-accurate paper preview.",
        "Added a command palette, named versions, completeness checks, job-description keyword matching, and PDF and JSON import.",
        "Kept the product local-first: autosave to localStorage, no tracking, and no server-side data path."
      ],
      year: 2026,
      links: [
        {
          label: "Live demo",
          href: "https://free-resume-builder-orcin.vercel.app/"
        },
        {
          label: "Source",
          href: "https://github.com/Mhammadkhan17/Free-Resume-Builder"
        }
      ],
      material: {
        lambda: 1,
        mu: 1.55,
        yieldStress: 0.017,
        hardening: 0.19,
        viscosity: 2.1,
        prestress: 0.011,
        density: 0.97
      },
      shape: {
        kind: "ellipse",
        rx: 0.062,
        ry: 0.062,
        angle: 0
      },
      stateMachine: {
        kind: "hysteresis",
        loadAmplitude: 0.042,
        cycles: 10,
        frequency: 0.18,
        hardening: 0.18,
        dissipation: 0.66
      },
      telemetry: {
        primaryLabel: "Probe response",
        secondaryLabel: "Residual strain",
        unit: "idx",
        secondaryUnit: "mε"
      },
      placementSeed: 0.049
    }
  ]
};
function resolveCanvas() {
  const element = document.getElementById("specimen");
  if (!(element instanceof HTMLCanvasElement)) {
    throw new Error("RESIDUAL: canvas #specimen was not found.");
  }
  return element;
}
function resolveRoot(id) {
  const element = document.getElementById(id);
  if (!(element instanceof HTMLElement)) {
    throw new Error(`RESIDUAL: #${id} was not found.`);
  }
  return element;
}
var isBrowser = typeof document !== "undefined";
if (!isBrowser) {
  console.error("RESIDUAL: cannot initialize in Node.js environment (no document).");
} else {
  try {
    const canvas = resolveCanvas();
    const app = bootApp({
      canvas,
      a11yRoot: resolveRoot("a11y-root"),
      uiRoot: resolveRoot("ui-root"),
      scrollTrack: resolveRoot("scroll-track"),
      manifest: portfolioManifest
    });
    window.addEventListener("pagehide", () => {
      app.dispose();
    }, { once: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "RESIDUAL failed to initialize.";
    const canvas = document.getElementById("specimen");
    if (canvas instanceof HTMLCanvasElement) {
      canvas.hidden = true;
    }
    const uiRoot = document.getElementById("ui-root");
    if (uiRoot instanceof HTMLElement) {
      renderStaticPortfolio(uiRoot, portfolioManifest, `The interactive field could not start: ${message}`);
    }
    console.error(error);
  }
}
