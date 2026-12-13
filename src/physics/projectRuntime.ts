import { clamp, TAU } from "../core/math";
import type { CompiledContent } from "../content/compile";

export interface RuntimeInput {
  readonly x: number;
  readonly y: number;
  readonly load: number;
}

export class ProjectRuntime {
  readonly data: Float32Array;

  private readonly inclusionTable: Float32Array;
  private readonly projectCount: number;
  private readonly manifest: CompiledContent["manifest"];
  private elapsed = 0;

  constructor(compiled: CompiledContent) {
    this.data = compiled.projectRuntime;
    this.inclusionTable = compiled.inclusionTable;
    this.projectCount = compiled.projectCount;
    this.manifest = compiled.manifest;

    for (let index = 0; index < this.projectCount; index += 1) {
      const project = this.manifest.projects[index]!;
      const tableBase = index * 16;
      const base = index * 32;
      const lambda = this.inclusionTable[tableBase + 5]!;
      const mu = this.inclusionTable[tableBase + 6]!;
      const stiffness = Math.max(lambda + 2 * mu, 1e-3);
      const state = project.stateMachine;
      const compliance =
        state.kind === "creep"
          ? state.creepCompliance
          : 1 / Math.max(stiffness * state.frequency, 1e-3);
      const throughput =
        project.telemetry.unit === "req/s" && state.kind === "hysteresis";
      const baseline = throughput
        ? stiffness * state.frequency * 60 * 1000 * (1 + state.dissipation * 0.072)
        : 0.55 + stiffness * 0.15 + Math.max(0, 0.012 - compliance) * 600;
      this.data[base + 26] = baseline;
      this.data[base + 27] = baseline;
      this.data[base + 28] = throughput ? 1 : 0;
    }
  }

  update(dt: number, input: RuntimeInput): void {
    if (!(dt > 0)) {
      return;
    }

    this.elapsed += dt;

    for (let index = 0; index < this.projectCount; index += 1) {
      const base = index * 32;
      const tableBase = index * 16;
      const cx = this.inclusionTable[tableBase]!;
      const cy = this.inclusionTable[tableBase + 1]!;
      const lambda = this.inclusionTable[tableBase + 5]!;
      const mu = this.inclusionTable[tableBase + 6]!;
      const yieldStress = this.inclusionTable[tableBase + 7]!;
      const hardening = this.inclusionTable[tableBase + 8]!;
      const viscosity = this.inclusionTable[tableBase + 9]!;
      const density = this.manifest.projects[index]!.material.density;
      const stiffness = Math.max(lambda + 2 * mu, 1e-3);
      const dx = cx - input.x;
      const dy = cy - input.y;
      const influence = 1 / (1 + (dx * dx + dy * dy) * 64);
      const loadAmplitude = this.data[base + 17]!;
      const localLoad = input.load * influence * loadAmplitude;

      const oldLoad = this.data[base]!;
      const oldStrain = this.data[base + 2]!;
      const oldPhase = this.data[base + 10]!;
      let strain = oldStrain;
      let stress = this.data[base + 4]!;
      let plastic = this.data[base + 5]!;
      let work = this.data[base + 6]!;
      let phase = oldPhase;
      let timer = this.data[base + 25]! + dt;

      if (this.data[base + 16]! < 0.5) {
        const compliance = this.data[base + 7]!;
        const relaxation = Math.max(this.data[base + 8]!, 1e-3);
        const target = localLoad / stiffness + localLoad * compliance;
        const alpha = 1 - Math.exp(-dt / relaxation);
        strain = oldStrain + (target - oldStrain) * alpha;
        stress = strain * stiffness;

        const over = Math.abs(stress) - yieldStress - hardening * plastic;
        if (over > 0) {
          const delta = (over * viscosity * dt) / stiffness;
          plastic += delta;
          work += yieldStress * delta;
        }

        const hold = Math.max(this.data[base + 18]!, 0.1);
        const recovery = Math.max(this.data[base + 19]!, 0.1);
        let nextPhase = 0;
        if (localLoad > 0.001) {
          nextPhase = over > 0 ? 3 : timer > hold ? 2 : 1;
        } else if (plastic > 1e-6) {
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
        const frequency = Math.max(this.data[base + 21]!, 0.01);
        const target = localLoad / stiffness;
        const alpha = 1 - Math.exp(-dt * frequency * TAU);
        strain = oldStrain + (target - oldStrain) * alpha;
        stress = strain * stiffness;

        const over =
          Math.abs(stress) -
          yieldStress -
          (hardening + this.data[base + 22]!) * plastic;
        if (over > 0) {
          const delta = (over * viscosity * dt) / stiffness;
          plastic += delta;
          work += yieldStress * delta;
        }

        const dissipation = Math.max(this.data[base + 23]!, 0);
        this.data[base + 9] += Math.abs(localLoad * (strain - oldStrain)) * dissipation;
        phase = localLoad > 0.001 ? 5 : this.data[base + 9]! > 1e-6 ? 4 : 0;
        this.data[base + 13] = this.data[base + 9]!;
        this.data[base + 14] = strain;
      }

      if (phase !== oldPhase && phase !== 0) {
        this.data[base + 11] = this.elapsed;
      }

      const baseline = this.data[base + 26]!;
      const throughput = this.data[base + 28]! > 0.5;
      const loadRatio = clamp(localLoad / Math.max(loadAmplitude, 1e-4), 0, 1.5);
      const plasticBoost = Math.min(0.4, plastic * 10);
      const phaseBoost =
        phase === 3 || phase === 5 ? 0.16 : phase === 2 ? 0.08 : 0;
      const modulation = 1 + loadRatio * 0.24 + plasticBoost + phaseBoost;
      this.data[base + 27] = throughput
        ? baseline / modulation
        : baseline * modulation;

      this.data[base] = localLoad;
      this.data[base + 1] = (localLoad - oldLoad) / dt;
      this.data[base + 2] = strain;
      this.data[base + 3] = (strain - oldStrain) / dt;
      this.data[base + 4] = stress;
      this.data[base + 5] = plastic;
      this.data[base + 6] = work;
      this.data[base + 10] = phase;
      this.data[base + 12] = Math.sqrt(stiffness / Math.max(density, 1e-3)) / TAU;
      this.data[base + 15] = influence > 0.01 ? 1 : 0;
      this.data[base + 25] = timer;
    }
  }
}
