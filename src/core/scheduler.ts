import { FIXED_DT, MAX_SUBSTEPS } from "./constants";

export type FixedStepCallback = (dt: number, tick: number) => void;

export interface FixedStepSchedulerOptions {
  readonly fixedDt?: number;
  readonly maxSubSteps?: number;
}

export class FixedStepScheduler {
  readonly fixedDt: number;
  readonly maxSubSteps: number;

  private accumulator = 0;
  private lastTime: number | null = null;
  private elapsedTime = 0;
  private currentTick = 0;

  constructor(options: FixedStepSchedulerOptions = {}) {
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

  get tick(): number {
    return this.currentTick;
  }

  get elapsed(): number {
    return this.elapsedTime;
  }

  get interpolation(): number {
    return this.accumulator / this.fixedDt;
  }

  reset(nowSeconds: number | null = null): void {
    if (nowSeconds !== null && !Number.isFinite(nowSeconds)) {
      throw new RangeError("FixedStepScheduler.reset: nowSeconds must be finite");
    }
    this.accumulator = 0;
    this.lastTime = nowSeconds;
    this.elapsedTime = 0;
    this.currentTick = 0;
  }

  advance(nowSeconds: number, step: FixedStepCallback): number {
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
