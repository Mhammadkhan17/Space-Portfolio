import {
  CLEAR_A,
  CLEAR_B,
  CLEAR_G,
  CLEAR_R,
  DOMAIN_HEIGHT,
  DOMAIN_WIDTH,
  FIXED_DT,
  FRINGE_SCALE,
  LATTICE_DX,
  LATTICE_DY,
  SIM_NX,
  SIM_NY,
} from "../core/constants";
import { smoothstep } from "../core/math";
import { FixedStepScheduler } from "../core/scheduler";
import {
  compileContent,
  type CompiledContent,
} from "../content/compile";
import { validateManifest, type PortfolioManifest } from "../content/schema";
import { ProjectRuntime } from "../physics/projectRuntime";
import { StressSolver } from "../physics/stress";
import { XpbdSolver } from "../physics/xpbd";
import { FrameUBO, type FrameState } from "../render/gl";
import {
  Polariscope,
  type CosmicBodyUniform,
} from "../render/polariscope";
import {
  installPortfolioUi,
  type PortfolioUi,
} from "../ui/interface";
import { installA11y, type A11yHandle } from "./a11y";
import {
  bodyColor,
  bodyStationForScroll,
  focusIndexForStation,
  introProgressForStation,
  projectCorridorBodies,
  projectStation,
  type ProjectedBody,
} from "./corridor";
import { IndenterController } from "./input";
import { openExternalHref, resolveOpenableHref } from "./links";

export interface Viewport {
  cssWidth: number;
  cssHeight: number;
  pixelWidth: number;
  pixelHeight: number;
  dpr: number;
  aspect: number;
}

export type ViewportCallback = (viewport: Viewport) => void;

export interface CameraView {
  readonly x: number;
  readonly y: number;
  readonly tilt: number;
  readonly zoom: number;
  readonly station: number;
}

const MAX_DPR = 2;
const XPBD_ITERATIONS = 6;
const WARMUP_ITERATIONS = 8;
const WARMUP_SUBSTEPS = 32;
const VELOCITY_DAMPING = 0.996;
const WARMUP_DAMPING = 0.98;
const INDENTER_RADIUS = 0.035;
const INDENTER_MAX_LOAD = 0.08;
const INDENTER_STRENGTH = 0.12;
const SETTLE_P0 = 0.03;
const SETTLE_TAU = 0.9;
const SETTLE_FREQ = 0.7;
const J2_REF = 0.02;
const FRINGE_MAX_ORDER = 8;
const COMPRESSION_SCALE = 12;
const CAMERA_SMOOTHING = 0.22;
const CAMERA_OFFSET_X = 0.018;
const CAMERA_OFFSET_Y = 0.013;
const CAMERA_TILT = 0.034;
const CAMERA_ZOOM = 0.006;

export class ViewportTracker {
  readonly canvas: HTMLCanvasElement;
  readonly viewport: Viewport;

  private readonly onChange?: ViewportCallback;
  private readonly observer: ResizeObserver | null;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, onChange?: ViewportCallback) {
    this.canvas = canvas;
    this.onChange = onChange;
    this.viewport = {
      cssWidth: 1,
      cssHeight: 1,
      pixelWidth: 1,
      pixelHeight: 1,
      dpr: 1,
      aspect: 1,
    };

    this.observer =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(this.handleResize)
        : null;
    this.observer?.observe(canvas);
    window.addEventListener("resize", this.handleWindowResize, {
      passive: true,
    });

    const width = canvas.clientWidth || window.innerWidth || 1;
    const height = canvas.clientHeight || window.innerHeight || 1;
    this.sync(width, height, window.devicePixelRatio || 1);
  }

  dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.observer?.disconnect();
    window.removeEventListener("resize", this.handleWindowResize);
  }

  private sync(cssWidth: number, cssHeight: number, rawDpr: number): void {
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

  private readonly handleResize = (entries: ResizeObserverEntry[]): void => {
    const entry = entries[entries.length - 1];
    if (entry === undefined) {
      return;
    }
    this.sync(
      entry.contentRect.width,
      entry.contentRect.height,
      window.devicePixelRatio || 1,
    );
  };

  private readonly handleWindowResize = (): void => {
    const width = this.canvas.clientWidth || window.innerWidth || 1;
    const height = this.canvas.clientHeight || window.innerHeight || 1;
    this.sync(width, height, window.devicePixelRatio || 1);
  };
}

export interface BootOptions {
  readonly canvas: HTMLCanvasElement;
  readonly a11yRoot: HTMLElement;
  readonly uiRoot: HTMLElement;
  readonly scrollTrack: HTMLElement;
  readonly manifest: PortfolioManifest;
}

export interface AppHandle {
  readonly gl: WebGL2RenderingContext;
  readonly compiled: CompiledContent;
  readonly scheduler: FixedStepScheduler;
  readonly viewport: ViewportTracker;
  readonly indenter: IndenterController;
  readonly a11y: A11yHandle;
  readonly runtime: ProjectRuntime;
  readonly ui: PortfolioUi;
  setPaused(paused: boolean): void;
  dispose(): void;
}

export function bootApp(options: BootOptions): AppHandle {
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
    powerPreference: "high-performance",
  });

  if (gl === null) {
    throw new Error("DEAIDEV Lab requires WebGL2.");
  }

  const floatColorBuffer = gl.getExtension("EXT_color_buffer_float");
  if (floatColorBuffer === null) {
    throw new Error("DEAIDEV Lab requires EXT_color_buffer_float.");
  }

  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.disable(gl.CULL_FACE);
  gl.disable(gl.SCISSOR_TEST);
  gl.clearColor(CLEAR_R, CLEAR_G, CLEAR_B, CLEAR_A);

  let reducedMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const settlingSeconds = reducedMotion ? 0 : manifest.specimen.settlingSeconds;

  const frameState: FrameState = {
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
    bodyCount: compiled.projectCount,
  };

  const viewport = new ViewportTracker(canvas, (next) => {
    gl.viewport(0, 0, next.pixelWidth, next.pixelHeight);
  });
  const frameUBO = new FrameUBO(gl);
  const xpbd = new XpbdSolver(gl, compiled);
  const stress = new StressSolver(
    gl,
    xpbd.materialATexture,
    xpbd.inclusionIdTexture,
  );
  const polariscope = new Polariscope(gl);
  const runtime = new ProjectRuntime(compiled);
  const a11y = installA11y(a11yRoot, manifest);
  const stationCount = compiled.projectCount + 1;

  const syncScrollTrack = (): void => {
    options.scrollTrack.style.height = `${Math.max(1, window.innerHeight) * stationCount}px`;
  };
  let scrollTargetStation = 0;
  let scrollCurrentStation = 0;
  const readScroll = (): void => {
    const maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    scrollTargetStation =
      maxScroll <= 0 || stationCount <= 1
        ? 0
        : (window.scrollY / maxScroll) * (stationCount - 1);
    scrollTargetStation = Math.max(
      0,
      Math.min(stationCount - 1, scrollTargetStation),
    );
  };
  const scrollToStation = (index: number): void => {
    const maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    const station = Math.max(
      0,
      Math.min(stationCount - 1, projectStation(index)),
    );
    const top =
      stationCount <= 1 || maxScroll <= 0
        ? 0
        : (station / (stationCount - 1)) * maxScroll;
    window.scrollTo({
      top,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  const handleScroll = (): void => readScroll();
  const handleResize = (): void => {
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
  let cameraView: CameraView = {
    x: 0,
    y: 0,
    tilt: 0,
    zoom: 1,
    station: scrollTargetStation,
  };
  let focusIndex = focusIndexForStation(scrollTargetStation, compiled.projectCount);

  const projectedBodies = (): readonly ProjectedBody[] =>
    projectCorridorBodies(
      bodyStationForScroll(cameraView.station),
      viewport.viewport,
      cameraView,
      compiled.projectCount,
    );

  const bodyAtScreen = (clientX: number, clientY: number): number => {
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

  const mapPointerToDomain = (
    clientX: number,
    clientY: number,
  ): { x: number; y: number } => {
    const bodies = projectedBodies();
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = rect.height - (clientY - rect.top);
    const target = bodyAtScreen(clientX, clientY);
    const body =
      (target >= 0 ? bodies[target] : undefined) ??
      bodies[focusIndex] ??
      bodies[0];
    if (body === undefined) {
      return { x: DOMAIN_WIDTH * 0.5, y: DOMAIN_HEIGHT * 0.5 };
    }
    const tableBase = body.index * 16;
    const cx = compiled.inclusionTable[tableBase]!;
    const cy = compiled.inclusionTable[tableBase + 1]!;
    const rx = Math.max(0.001, compiled.inclusionTable[tableBase + 2]!);
    const ry = Math.max(0.001, compiled.inclusionTable[tableBase + 3]!);
    const localX = Math.max(-1.35, Math.min(1.35, (x - body.screenX) / Math.max(1, body.radius)));
    const localY = Math.max(-1.35, Math.min(1.35, (y - body.screenY) / Math.max(1, body.radius)));
    return {
      x: Math.max(0, Math.min(DOMAIN_WIDTH, cx + localX * rx * 1.08)),
      y: Math.max(0, Math.min(DOMAIN_HEIGHT, cy + localY * ry * 1.08)),
    };
  };

  const openProject = (index: number): void => {
    const project = manifest.projects[index]!;
    const href = project.links
      .map((entry) => resolveOpenableHref(entry.href))
      .find((value) => value !== null);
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
      const localLoad = runtime.data[base]!;
      const stressValue = Math.abs(runtime.data[base + 4]!);
      const yieldStress = compiled.inclusionTable[tableBase + 7]!;
      const loaded = localLoad > 0.002 || stressValue > yieldStress * 0.1;
      const yielded =
        pressedYielded ||
        runtime.data[base + 5]! > 1e-5 ||
        stressValue >= yieldStress * 0.98;
      const quick = press.duration <= 0.35;
      if ((quick && loaded) || (yielded && press.duration > 0.2)) {
        openProject(projectIndex);
      }
      pressedProject = -1;
      pressedYielded = false;
    },
  });
  indenter.setDomainTarget(
    compiled.inclusionTable[focusIndex * 16]!,
    compiled.inclusionTable[focusIndex * 16 + 1]!,
  );
  const ui = installPortfolioUi({
    root: uiRoot,
    manifest,
    compiled,
    indenter,
    a11y,
    onFocusProject: scrollToStation,
  });
  const scheduler = new FixedStepScheduler();
  let frameId = 0;
  let running = true;
  let paused = false;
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

  const buildCosmicBodies = (): readonly CosmicBodyUniform[] => {
    const height = Math.max(1, viewport.viewport.cssHeight);
    const intro = smoothstep(0.62, 1.0, cameraView.station);
    return projectedBodies()
      .filter((body) => body.visible && body.opacity * intro > 0.015)
      .sort((a, b) => b.depth - a.depth)
      .slice(0, 8)
      .map((body) => {
        const tableBase = body.index * 16;
        const project = manifest.projects[body.index]!;
        const shape = project.shape;
        const color = bodyColor(body.index);
        const opacity = body.opacity * intro;
        return {
          shape: [
            body.screenX / height,
            body.screenY / height,
            body.radius / height,
            opacity,
          ],
          color: [color[0], color[1], color[2], opacity],
          domain: [
            compiled.inclusionTable[tableBase]! / DOMAIN_WIDTH,
            compiled.inclusionTable[tableBase + 1]! / DOMAIN_HEIGHT,
            compiled.inclusionTable[tableBase + 2]! / DOMAIN_WIDTH,
            compiled.inclusionTable[tableBase + 3]! / DOMAIN_HEIGHT,
          ],
          look: [
            shape.angle,
            shape.kind === "superellipse" ? shape.exponent : 2,
            body.focus,
            project.placementSeed,
          ],
        };
      });
  };

  const renderFrame = (nowMs: number): void => {
    if (!running || paused) {
      return;
    }

    scheduler.advance(nowMs / 1000, (dt) => {
      indenter.update(dt);
      const pointerX = indenter.readout.x;
      const pointerY = indenter.readout.y;
      runtime.update(dt, indenter.readout);

      scrollCurrentStation = scrollTargetStation;
      const nextFocus = focusIndexForStation(
        scrollCurrentStation,
        compiled.projectCount,
      );
      if (nextFocus !== focusIndex) {
        focusIndex = nextFocus;
        indenter.setDomainTarget(
          compiled.inclusionTable[focusIndex * 16]!,
          compiled.inclusionTable[focusIndex * 16 + 1]!,
        );
      }
      const focusTableBase = focusIndex * 16;
      const focusCx = compiled.inclusionTable[focusTableBase]!;
      const focusCy = compiled.inclusionTable[focusTableBase + 1]!;
      const focusRx = Math.max(0.001, compiled.inclusionTable[focusTableBase + 2]!);
      const focusRy = Math.max(0.001, compiled.inclusionTable[focusTableBase + 3]!);
      const cameraTargetX =
        reducedMotion || !indenter.readout.active
          ? 0
          : Math.max(-1, Math.min(1, (pointerX - focusCx) / focusRx));
      const cameraTargetY =
        reducedMotion || !indenter.readout.active
          ? 0
          : Math.max(-1, Math.min(1, (pointerY - focusCy) / focusRy));
      const cameraAlpha = 1 - Math.exp(-dt / CAMERA_SMOOTHING);
      cameraX += (cameraTargetX - cameraX) * cameraAlpha;
      cameraY += (cameraTargetY - cameraY) * cameraAlpha;
      cameraView = {
        x: -cameraX * CAMERA_OFFSET_X,
        y: -cameraY * CAMERA_OFFSET_Y,
        tilt: cameraX * CAMERA_TILT,
        zoom: 1 + Math.hypot(cameraX, cameraY) * CAMERA_ZOOM,
        station: scrollCurrentStation,
      };
      if (pressedProject >= 0) {
        const base = pressedProject * 32;
        const tableBase = pressedProject * 16;
        const plastic = runtime.data[base + 5]!;
        const stressValue = Math.abs(runtime.data[base + 4]!);
        const yieldStress = compiled.inclusionTable[tableBase + 7]!;
        const phase = runtime.data[base + 10]!;
        if (
          plastic > 1e-5 ||
          stressValue >= yieldStress * 0.98 ||
          phase === 3 ||
          phase === 5
        ) {
          pressedYielded = true;
        }
      }
      simTime += dt;
      frameState.time = simTime;
      frameState.dt = dt;
      frameState.pointerX = pointerX;
      frameState.pointerY = pointerY;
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
    polariscope.render(
      null,
      width,
      height,
      stress.stressTexture,
      stress.invariantsTexture,
      stress.auxTexture,
      xpbd.inclusionIdTexture,
      buildCosmicBodies(),
    );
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
    setPaused(next: boolean): void {
      if (!running || paused === next) {
        return;
      }
      paused = next;
      if (paused) {
        cancelAnimationFrame(frameId);
        frameId = 0;
      } else {
        frameId = requestAnimationFrame(renderFrame);
      }
    },
    dispose(): void {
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
    },
  };
}
