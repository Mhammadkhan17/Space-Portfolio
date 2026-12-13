import { DOMAIN_HEIGHT, DOMAIN_WIDTH } from "../core/constants";
import { clamp } from "../core/math";

export interface IndenterReadout {
  x: number;
  y: number;
  load: number;
  active: boolean;
}

export interface IndenterPress {
  readonly x: number;
  readonly y: number;
  readonly startX: number;
  readonly startY: number;
  readonly duration: number;
  readonly dragged: boolean;
  readonly clean: boolean;
}

export interface PointerDomainPoint {
  readonly x: number;
  readonly y: number;
}

export interface IndenterOptions {
  readonly onPressStart?: (
    x: number,
    y: number,
    clientX: number,
    clientY: number,
  ) => void;
  readonly onPressEnd?: (press: IndenterPress) => void;
  readonly mapPointer?: (clientX: number, clientY: number) => PointerDomainPoint;
  readonly smoothing?: number;
  readonly keyboardSpeed?: number;
  readonly hoverLoad?: number;
}

export class IndenterController {
  readonly canvas: HTMLCanvasElement;
  readonly readout: IndenterReadout;

  private readonly onPressStart?: (
    x: number,
    y: number,
    clientX: number,
    clientY: number,
  ) => void;
  private readonly onPressEnd?: (press: IndenterPress) => void;
  private readonly mapPointer?: (clientX: number, clientY: number) => PointerDomainPoint;
  private readonly smoothing: number;
  private readonly keyboardSpeed: number;
  private readonly hoverLoad: number;
  private readonly keys = new Set<string>();

  private targetX = DOMAIN_WIDTH * 0.5;
  private targetY = DOMAIN_HEIGHT * 0.5;
  private targetLoad = 0;
  private currentX = DOMAIN_WIDTH * 0.5;
  private currentY = DOMAIN_HEIGHT * 0.5;
  private currentLoad = 0;
  private pointerId: number | null = null;
  private pressStartX = 0;
  private pressStartY = 0;
  private pressStartClientX = 0;
  private pressStartClientY = 0;
  private pressStartTime = 0;
  private pressDragged = false;
  private hovering = false;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement, options: IndenterOptions = {}) {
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
      active: false,
    };

    canvas.addEventListener("pointerenter", this.handlePointerEnter, {
      passive: true,
    });
    canvas.addEventListener("pointerleave", this.handlePointerLeave, {
      passive: true,
    });
    canvas.addEventListener("pointerdown", this.handlePointerDown, {
      passive: false,
    });
    canvas.addEventListener("pointermove", this.handlePointerMove, {
      passive: false,
    });
    canvas.addEventListener("pointerup", this.handlePointerUp);
    canvas.addEventListener("pointercancel", this.handlePointerUp);
    canvas.addEventListener("lostpointercapture", this.handlePointerUp);
    canvas.addEventListener("keydown", this.handleKeyDown);
    canvas.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);
  }

  setDomainTarget(x: number, y: number): void {
    this.targetX = clamp(x, 0, DOMAIN_WIDTH);
    this.targetY = clamp(y, 0, DOMAIN_HEIGHT);
  }

  update(dt: number): void {
    if (this.disposed || !Number.isFinite(dt) || dt <= 0) {
      return;
    }

    let moveX = 0;
    let moveY = 0;
    if (this.keys.has("ArrowLeft")) moveX -= 1;
    if (this.keys.has("ArrowRight")) moveX += 1;
    if (this.keys.has("ArrowDown")) moveY -= 1;
    if (this.keys.has("ArrowUp")) moveY += 1;

    const moveLength = Math.hypot(moveX, moveY);
    if (moveLength > 0) {
      const step = (this.keyboardSpeed * dt) / moveLength;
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
    this.readout.active =
      this.pointerId !== null ||
      this.keys.has("Space") ||
      this.hovering;
  }

  dispose(): void {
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

  private setTargetFromPointer(event: PointerEvent): void {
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

  private readonly handlePointerEnter = (event: PointerEvent): void => {
    if (event.pointerType !== "mouse" || this.pointerId !== null) {
      return;
    }
    this.hovering = true;
    this.setTargetFromPointer(event);
    this.targetLoad = this.hoverLoad;
  };

  private readonly handlePointerLeave = (event: PointerEvent): void => {
    if (event.pointerType !== "mouse" || this.pointerId !== null) {
      return;
    }
    this.hovering = false;
    this.targetLoad = this.keys.has("Space") ? 1 : 0;
  };

  private readonly handlePointerDown = (event: PointerEvent): void => {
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
    this.onPressStart?.(
      this.targetX,
      this.targetY,
      event.clientX,
      event.clientY,
    );
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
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
    if (
      Math.hypot(
        event.clientX - this.pressStartClientX,
        event.clientY - this.pressStartClientY,
      ) > 6
    ) {
      this.pressDragged = true;
    }
  };

  private readonly handlePointerUp = (event: PointerEvent): void => {
    if (this.pointerId !== event.pointerId) {
      return;
    }
    const press: IndenterPress = {
      x: this.targetX,
      y: this.targetY,
      startX: this.pressStartX,
      startY: this.pressStartY,
      duration: Math.max(0, (performance.now() - this.pressStartTime) / 1000),
      dragged: this.pressDragged,
      clean: event.type === "pointerup",
    };
    this.pointerId = null;
    this.targetLoad = this.hovering ? this.hoverLoad : 0;
    if (this.canvas.hasPointerCapture(event.pointerId)) {
      this.canvas.releasePointerCapture(event.pointerId);
    }
    this.onPressEnd?.(press);
  };

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (
      event.key !== "ArrowLeft" &&
      event.key !== "ArrowRight" &&
      event.key !== "ArrowUp" &&
      event.key !== "ArrowDown" &&
      event.key !== "Space"
    ) {
      return;
    }
    event.preventDefault();
    this.keys.add(event.key);
    if (event.key === "Space") {
      this.targetLoad = 1;
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    if (!this.keys.has(event.key)) {
      return;
    }
    this.keys.delete(event.key);
    if (event.key === "Space") {
      this.targetLoad = 0;
    }
  };

  private readonly handleBlur = (): void => {
    this.keys.clear();
    this.hovering = false;
    this.targetLoad = 0;
    this.pointerId = null;
    this.pressDragged = true;
  };
}
