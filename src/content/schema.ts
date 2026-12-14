import { MAX_PROJECTS } from "../core/constants";

export type ProjectId = string & { readonly __projectId: unique symbol };

export function asProjectId(value: string): ProjectId {
  return value as ProjectId;
}

export interface EllipseShape {
  readonly kind: "ellipse";
  readonly rx: number;
  readonly ry: number;
  readonly angle: number;
}

export interface SuperellipseShape {
  readonly kind: "superellipse";
  readonly rx: number;
  readonly ry: number;
  readonly angle: number;
  readonly exponent: number;
}

export type InclusionShape = EllipseShape | SuperellipseShape;

export interface MaterialSpec {
  readonly lambda: number;
  readonly mu: number;
  readonly yieldStress: number;
  readonly hardening: number;
  readonly viscosity: number;
  readonly prestress: number;
  readonly density: number;
}

export interface CreepStateMachine {
  readonly kind: "creep";
  readonly loadAmplitude: number;
  readonly holdSeconds: number;
  readonly creepCompliance: number;
  readonly relaxationTime: number;
  readonly recoveryTime: number;
}

export interface HysteresisStateMachine {
  readonly kind: "hysteresis";
  readonly loadAmplitude: number;
  readonly cycles: number;
  readonly frequency: number;
  readonly hardening: number;
  readonly dissipation: number;
}

export type StateMachineSpec = CreepStateMachine | HysteresisStateMachine;

export interface ProjectLink {
  readonly label: string;
  readonly href: string;
}

export interface ProjectTelemetry {
  readonly primaryLabel: string;
  readonly secondaryLabel: string;
  readonly unit: string;
  readonly secondaryUnit: string;
}

export type ProvenanceKind = "personal" | "team" | "client";
export type ProjectStatus = "live" | "shipped" | "complete" | "in-progress";

export interface ProjectCaseStudy {
  readonly problem: string;
  readonly approach: readonly string[];
  readonly result: readonly string[];
  readonly context: string;
  readonly tradeoffs: readonly string[];
  readonly reflection: string;
}

export interface ProjectSpec {
  readonly id: ProjectId;
  readonly title: string;
  readonly subtitle: string;
  readonly role: string;
  readonly summary: string;
  readonly outcome: string;
  readonly stack: readonly string[];
  readonly provenance: string;
  readonly provenanceKind: ProvenanceKind;
  readonly status: ProjectStatus;
  readonly scope: string;
  readonly industry: string;
  readonly details: readonly string[];
  readonly year: number;
  readonly links: readonly ProjectLink[];
  readonly caseStudy: ProjectCaseStudy;
  readonly material: MaterialSpec;
  readonly shape: InclusionShape;
  readonly stateMachine: StateMachineSpec;
  readonly telemetry: ProjectTelemetry;
  readonly placementSeed: number;
}

export interface SpecimenSpec {
  readonly matrix: MaterialSpec;
  readonly placement: "halton-relaxed";
  readonly settlingSeconds: number;
  readonly ambientGain: number;
}

export interface PortfolioManifest {
  readonly schemaVersion: 1;
  readonly specimen: SpecimenSpec;
  readonly projects: readonly ProjectSpec[];
}

export class ManifestError extends Error {
  readonly path: string;

  constructor(path: string, message: string) {
    super(`${path}: ${message}`);
    this.name = "ManifestError";
    this.path = path;
  }
}

function fail(path: string, message: string): never {
  throw new ManifestError(path, message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function expectRecord(value: unknown, path: string): Record<string, unknown> {
  if (!isRecord(value)) {
    fail(path, "expected an object");
  }
  return value;
}

function expectArray(
  value: unknown,
  path: string,
  minLength: number,
  maxLength: number,
): readonly unknown[] {
  if (!Array.isArray(value)) {
    fail(path, "expected an array");
  }
  if (value.length < minLength || value.length > maxLength) {
    fail(path, `expected ${minLength}..${maxLength} items, received ${value.length}`);
  }
  return value;
}

function expectString(
  value: unknown,
  path: string,
  minLength: number,
  maxLength: number,
): string {
  if (typeof value !== "string") {
    fail(path, "expected a string");
  }
  if (value.length < minLength || value.length > maxLength) {
    fail(path, `expected length ${minLength}..${maxLength}, received ${value.length}`);
  }
  return value;
}

function expectEnum<T extends string>(
  value: unknown,
  path: string,
  allowed: readonly T[],
): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    fail(path, `expected one of ${allowed.map((entry) => `"${entry}"`).join(", ")}`);
  }
  return value as T;
}

function expectFiniteNumber(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    fail(path, "expected a finite number");
  }
  return value;
}

function expectNumberInRange(
  value: unknown,
  path: string,
  min: number,
  max: number,
): number {
  const number = expectFiniteNumber(value, path);
  if (number < min || number > max) {
    fail(path, `expected a number in [${min}, ${max}]`);
  }
  return number;
}

function expectPositiveNumber(value: unknown, path: string): number {
  const number = expectFiniteNumber(value, path);
  if (number <= 0) {
    fail(path, "expected a number > 0");
  }
  return number;
}

function expectInteger(value: unknown, path: string): number {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    fail(path, "expected an integer");
  }
  return value;
}

function expectIntegerInRange(
  value: unknown,
  path: string,
  min: number,
  max: number,
): number {
  const number = expectInteger(value, path);
  if (number < min || number > max) {
    fail(path, `expected an integer in [${min}, ${max}]`);
  }
  return number;
}

function validateMaterial(value: unknown, path: string): MaterialSpec {
  const record = expectRecord(value, path);
  return {
    lambda: expectNumberInRange(record.lambda, `${path}.lambda`, 0.2, 8),
    mu: expectNumberInRange(record.mu, `${path}.mu`, 0.2, 8),
    yieldStress: expectNumberInRange(
      record.yieldStress,
      `${path}.yieldStress`,
      0.002,
      0.05,
    ),
    hardening: expectNumberInRange(record.hardening, `${path}.hardening`, 0, 0.5),
    viscosity: expectNumberInRange(record.viscosity, `${path}.viscosity`, 0.1, 10),
    prestress: expectNumberInRange(record.prestress, `${path}.prestress`, 0, 0.04),
    density: expectNumberInRange(record.density, `${path}.density`, 0.5, 2),
  };
}

function validateShape(value: unknown, path: string): InclusionShape {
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
    exponent: expectNumberInRange(record.exponent, `${path}.exponent`, 2, 8),
  };
}

function validateStateMachine(value: unknown, path: string): StateMachineSpec {
  const record = expectRecord(value, path);
  const kind = record.kind;
  if (kind === "creep") {
    return {
      kind,
      loadAmplitude: expectNumberInRange(
        record.loadAmplitude,
        `${path}.loadAmplitude`,
        0.01,
        0.1,
      ),
      holdSeconds: expectNumberInRange(
        record.holdSeconds,
        `${path}.holdSeconds`,
        0.5,
        8,
      ),
      creepCompliance: expectNumberInRange(
        record.creepCompliance,
        `${path}.creepCompliance`,
        0.001,
        0.05,
      ),
      relaxationTime: expectNumberInRange(
        record.relaxationTime,
        `${path}.relaxationTime`,
        0.2,
        10,
      ),
      recoveryTime: expectNumberInRange(
        record.recoveryTime,
        `${path}.recoveryTime`,
        0.2,
        20,
      ),
    };
  }

  if (kind === "hysteresis") {
    return {
      kind,
      loadAmplitude: expectNumberInRange(
        record.loadAmplitude,
        `${path}.loadAmplitude`,
        0.01,
        0.1,
      ),
      cycles: expectIntegerInRange(record.cycles, `${path}.cycles`, 1, 32),
      frequency: expectNumberInRange(
        record.frequency,
        `${path}.frequency`,
        0.05,
        1,
      ),
      hardening: expectNumberInRange(record.hardening, `${path}.hardening`, 0, 0.5),
      dissipation: expectNumberInRange(
        record.dissipation,
        `${path}.dissipation`,
        0,
        1,
      ),
    };
  }

  fail(`${path}.kind`, 'expected "creep" or "hysteresis"');
}

function validateLinks(value: unknown, path: string): readonly ProjectLink[] {
  const raw = expectArray(value, path, 0, 8);
  return raw.map((link, index) => {
    const record = expectRecord(link, `${path}[${index}]`);
    return {
      label: expectString(record.label, `${path}[${index}].label`, 1, 80),
      href: expectString(record.href, `${path}[${index}].href`, 1, 2048),
    };
  });
}

function validateTelemetry(value: unknown, path: string): ProjectTelemetry {
  const record = expectRecord(value, path);
  return {
    primaryLabel: expectString(
      record.primaryLabel,
      `${path}.primaryLabel`,
      1,
      60,
    ),
    secondaryLabel: expectString(
      record.secondaryLabel,
      `${path}.secondaryLabel`,
      1,
      60,
    ),
    unit: expectString(record.unit, `${path}.unit`, 1, 24),
    secondaryUnit: expectString(record.secondaryUnit, `${path}.secondaryUnit`, 1, 24),
  };
}

function validateStringList(
  value: unknown,
  path: string,
  minLength: number,
  maxLength: number,
  maxEntryLength: number,
): readonly string[] {
  return expectArray(value, path, minLength, maxLength).map((entry, index) =>
    expectString(entry, `${path}[${index}]`, 1, maxEntryLength),
  );
}

function validateCaseStudy(value: unknown, path: string): ProjectCaseStudy {
  const record = expectRecord(value, path);
  return {
    problem: expectString(record.problem, `${path}.problem`, 1, 1600),
    approach: validateStringList(record.approach, `${path}.approach`, 1, 6, 600),
    result: validateStringList(record.result, `${path}.result`, 1, 6, 600),
    context: expectString(record.context, `${path}.context`, 1, 1600),
    tradeoffs: validateStringList(
      record.tradeoffs,
      `${path}.tradeoffs`,
      1,
      8,
      700,
    ),
    reflection: expectString(record.reflection, `${path}.reflection`, 1, 1600),
  };
}

function validateProject(value: unknown, path: string): ProjectSpec {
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
    stack: expectArray(record.stack, `${path}.stack`, 1, 8).map(
      (entry, index) =>
        expectString(entry, `${path}.stack[${index}]`, 1, 40),
    ),
    provenance: expectString(record.provenance, `${path}.provenance`, 1, 80),
    provenanceKind: expectEnum(record.provenanceKind, `${path}.provenanceKind`, [
      "personal",
      "team",
      "client",
    ] as const),
    status: expectEnum(record.status, `${path}.status`, [
      "live",
      "shipped",
      "complete",
      "in-progress",
    ] as const),
    scope: expectString(record.scope, `${path}.scope`, 1, 60),
    industry: expectString(record.industry, `${path}.industry`, 1, 80),
    details: expectArray(record.details, `${path}.details`, 1, 4).map(
      (detail, index) =>
        expectString(detail, `${path}.details[${index}]`, 1, 220),
    ),
    year: expectInteger(record.year, `${path}.year`),
    links: validateLinks(record.links, `${path}.links`),
    caseStudy: validateCaseStudy(record.caseStudy, `${path}.caseStudy`),
    material: validateMaterial(record.material, `${path}.material`),
    shape: validateShape(record.shape, `${path}.shape`),
    stateMachine: validateStateMachine(record.stateMachine, `${path}.stateMachine`),
    telemetry: validateTelemetry(record.telemetry, `${path}.telemetry`),
    placementSeed: expectFiniteNumber(record.placementSeed, `${path}.placementSeed`),
  };
}

function validateSpecimen(value: unknown, path: string): SpecimenSpec {
  const record = expectRecord(value, path);
  if (record.placement !== "halton-relaxed") {
    fail(`${path}.placement`, 'expected "halton-relaxed"');
  }

  return {
    matrix: validateMaterial(record.matrix, `${path}.matrix`),
    placement: "halton-relaxed",
    settlingSeconds: expectNumberInRange(
      record.settlingSeconds,
      `${path}.settlingSeconds`,
      0,
      10,
    ),
    ambientGain: expectNumberInRange(record.ambientGain, `${path}.ambientGain`, 0, 1),
  };
}

export function validateManifest(input: unknown): PortfolioManifest {
  const root = expectRecord(input, "manifest");
  const schemaVersion = expectInteger(root.schemaVersion, "manifest.schemaVersion");
  if (schemaVersion !== 1) {
    fail("manifest.schemaVersion", "expected schemaVersion 1");
  }

  const projectsRaw = expectArray(
    root.projects,
    "manifest.projects",
    1,
    MAX_PROJECTS,
  );
  const projects = projectsRaw.map((project, index) =>
    validateProject(project, `manifest.projects[${index}]`),
  );

  const seen = new Set<string>();
  for (const project of projects) {
    if (seen.has(project.id)) {
      fail("manifest.projects", `duplicate project id "${project.id}"`);
    }
    seen.add(project.id);
  }

  return {
    schemaVersion: 1,
    specimen: validateSpecimen(root.specimen, "manifest.specimen"),
    projects,
  };
}
