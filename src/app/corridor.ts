import { clamp } from "../core/math";

export interface CorridorViewport {
  readonly cssWidth: number;
  readonly cssHeight: number;
}

export interface CorridorCamera {
  readonly x: number;
  readonly y: number;
  readonly tilt: number;
  readonly zoom: number;
  readonly station: number;
}

export interface ProjectedBody {
  readonly index: number;
  readonly screenX: number;
  readonly screenY: number;
  readonly radius: number;
  readonly depth: number;
  readonly opacity: number;
  readonly scale: number;
  readonly focus: number;
  readonly visible: boolean;
}

const SPACING = 2.6;
const LEAD = 2.2;
const FOCAL = 1.4;
const BODY_RADIUS = 0.55;
const FAR_FADE_START = 17;
const FAR_FADE_END = 26;

const WORLD_X = [-0.3, 0.26, -0.08, 0.33, -0.28, 0.12, -0.18] as const;
const WORLD_Y = [0.1, -0.13, -0.03, 0.15, -0.09, 0.11, -0.05] as const;

const BODY_COLORS = [
  [1, 0.66, 0.38],
  [0.48, 0.73, 1],
  [1, 0.48, 0.42],
  [0.4, 0.94, 0.78],
  [0.74, 0.6, 1],
  [1, 0.46, 0.82],
  [1, 0.89, 0.68],
] as const;

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp((value - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function bodyColor(index: number): readonly [number, number, number] {
  return BODY_COLORS[index % BODY_COLORS.length] ?? BODY_COLORS[0]!;
}

export function bodyColorCss(index: number): string {
  const color = bodyColor(index);
  return `rgb(${Math.round(color[0] * 255)} ${Math.round(color[1] * 255)} ${Math.round(color[2] * 255)})`;
}

export function projectStation(index: number): number {
  return index + 1;
}

export function bodyStationForScroll(station: number): number {
  return Math.max(0, station - 1);
}

export function focusIndexForStation(
  station: number,
  projectCount: number,
): number {
  return clamp(
    Math.round(station - 1),
    0,
    Math.max(0, projectCount - 1),
  );
}

export function introProgressForStation(station: number): number {
  return clamp(station, 0, 1);
}

export function projectCorridorBodies(
  station: number,
  viewport: CorridorViewport,
  camera: CorridorCamera,
  projectCount: number,
): readonly ProjectedBody[] {
  const width = Math.max(1, viewport.cssWidth);
  const height = Math.max(1, viewport.cssHeight);
  const centerX = width * 0.5;
  const centerY = height * 0.5;
  const cos = Math.cos(camera.tilt);
  const sin = Math.sin(camera.tilt);
  const cameraZ = station * SPACING - LEAD;
  const bodies: ProjectedBody[] = [];

  for (let index = 0; index < projectCount; index += 1) {
    const worldX = WORLD_X[index % WORLD_X.length] ?? 0;
    const worldY = WORLD_Y[index % WORLD_Y.length] ?? 0;
    const worldZ = index * SPACING;
    const depth = worldZ - cameraZ;
    const safeDepth = Math.max(0.001, depth);
    const perspective = FOCAL / safeDepth;
    const focusDistance = Math.abs(depth - LEAD);
    const departure = smoothstep(0, 6.2, focusDistance);
    const side = index % 2 === 0 ? -1 : 1;
    const curve =
      side * smoothstep(0, 6, focusDistance) * height * 0.38;
    const baseX =
      centerX +
      curve +
      (worldX * perspective * height * 0.5) * departure;
    const baseY =
      centerY - (worldY * perspective * height * 0.5) * departure;
    const dx = baseX - centerX;
    const dy = baseY - centerY;
    const screenX =
      centerX +
      (dx * cos - dy * sin) * camera.zoom +
      camera.x * width;
    const screenY =
      centerY +
      (dx * sin + dy * cos) * camera.zoom +
      camera.y * height;
    const radius = Math.max(
      0.001,
      ((BODY_RADIUS * perspective * height) / 2) * camera.zoom,
    );
    const passFade = smoothstep(0.8, 1.45, depth);
    const farFade = 1 - smoothstep(FAR_FADE_START, FAR_FADE_END, depth);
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
      visible,
    });
  }

  return bodies;
}
