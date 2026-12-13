import {
  DOMAIN_HEIGHT,
  DOMAIN_WIDTH,
  LATTICE_DIAGONAL,
  LATTICE_DX,
  LATTICE_DY,
  MAX_INCLUSIONS,
  MAX_PROJECTS,
  SIM_CELLS,
  SIM_N,
  SIM_NX,
  SIM_NY,
} from "../core/constants";
import { clamp, GOLDEN_RATIO_CONJUGATE, TAU } from "../core/math";
import { halton } from "../core/rng";
import type {
  InclusionShape,
  PortfolioManifest,
  ProjectSpec,
} from "./schema";

export interface CompiledContent {
  readonly manifest: PortfolioManifest;
  readonly projectCount: number;
  readonly inclusionTable: Float32Array;
  readonly projectRuntime: Float32Array;
  readonly materialA: Float32Array;
  readonly materialB: Float32Array;
  readonly inclusionId: Uint8Array;
  readonly restLengths: Float32Array;
}

interface MutablePlacement {
  readonly project: ProjectSpec;
  readonly radius: number;
  cx: number;
  cy: number;
}

const MIN_GAP = 0.28;
const PLACEMENT_X_MIN = 0.18 * DOMAIN_WIDTH;
const PLACEMENT_X_MAX = 0.82 * DOMAIN_WIDTH;
const PLACEMENT_Y_MIN = 0.24 * DOMAIN_HEIGHT;
const PLACEMENT_Y_MAX = 0.76 * DOMAIN_HEIGHT;

function inclusionRadius(shape: InclusionShape): number {
  return Math.max(shape.rx, shape.ry);
}

export function inclusionContains(
  x: number,
  y: number,
  shape: InclusionShape,
  cx: number,
  cy: number,
): boolean {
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

  return (
    Math.pow(Math.abs(nx), shape.exponent) +
      Math.pow(Math.abs(ny), shape.exponent) <=
    1
  );
}

function resolvePlacements(manifest: PortfolioManifest): MutablePlacement[] {
  const placements: MutablePlacement[] = manifest.projects.map(
    (project, index) => {
      const u = halton(index + 1, 2) - 0.5;
      const v = halton(index + 1, 3) - 0.5;
      const angle =
        TAU * (project.placementSeed * GOLDEN_RATIO_CONJUGATE - Math.floor(project.placementSeed * GOLDEN_RATIO_CONJUGATE));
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
        cy,
      };
    },
  );

  for (let iteration = 0; iteration < 64; iteration += 1) {
    let moved = false;

    for (let i = 0; i < placements.length; i += 1) {
      const a = placements[i]!;
      for (let j = i + 1; j < placements.length; j += 1) {
        const b = placements[j]!;
        let dx = b.cx - a.cx;
        let dy = b.cy - a.cy;
        let distance = Math.hypot(dx, dy);
        const minimum = a.radius + b.radius + MIN_GAP;

        if (distance >= minimum) {
          continue;
        }

        if (distance < 1e-9) {
          const fallback =
            (i * 2.399963229728653 + j * 4.71238898038469) % TAU;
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

export function compileContent(manifest: PortfolioManifest): CompiledContent {
  const materialA = new Float32Array(SIM_N * 4);
  const materialB = new Float32Array(SIM_N * 2);
  const inclusionId = new Uint8Array(SIM_N);
  const restLengths = new Float32Array(SIM_CELLS * 4);
  const inclusionTable = new Float32Array(MAX_INCLUSIONS * 16);
  const projectRuntime = new Float32Array(MAX_PROJECTS * 32);
  const matrix = manifest.specimen.matrix;

  for (let node = 0; node < SIM_N; node += 1) {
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

  for (let projectIndex = 0; projectIndex < placements.length; projectIndex += 1) {
    const placement = placements[projectIndex]!;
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

    const minIx = Math.max(
      0,
      Math.floor((placement.cx - placement.radius) / LATTICE_DX),
    );
    const maxIx = Math.min(
      SIM_NX - 1,
      Math.ceil((placement.cx + placement.radius) / LATTICE_DX),
    );
    const minIy = Math.max(
      0,
      Math.floor((placement.cy - placement.radius) / LATTICE_DY),
    );
    const maxIy = Math.min(
      SIM_NY - 1,
      Math.ceil((placement.cy + placement.radius) / LATTICE_DY),
    );

    for (let iy = minIy; iy <= maxIy; iy += 1) {
      const y = iy * LATTICE_DY;
      for (let ix = minIx; ix <= maxIx; ix += 1) {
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
    projectRuntime[runtimeBase + 7] =
      project.stateMachine.kind === "creep"
        ? project.stateMachine.creepCompliance
        : 0;
    projectRuntime[runtimeBase + 8] =
      project.stateMachine.kind === "creep"
        ? project.stateMachine.relaxationTime
        : 1 / project.stateMachine.frequency;
    projectRuntime[runtimeBase + 12] =
      Math.sqrt((material.lambda + 2 * material.mu) / material.density) / TAU;
    projectRuntime[runtimeBase + 16] =
      project.stateMachine.kind === "creep" ? 0 : 1;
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

  for (let iy = 0; iy < SIM_NY - 1; iy += 1) {
    for (let ix = 0; ix < SIM_NX - 1; ix += 1) {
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
      restLengths[cellBase + 2] =
        LATTICE_DIAGONAL * (1 + 0.5 * (p00 + p11));
      restLengths[cellBase + 3] =
        LATTICE_DIAGONAL * (1 + 0.5 * (p01 + p10));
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
    restLengths,
  };
}
