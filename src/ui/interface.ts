import type { CameraView, Viewport } from "../app/boot";
import type { A11yHandle } from "../app/a11y";
import type { IndenterController } from "../app/input";
import {
  bodyColorCss,
  bodyStationForScroll,
  focusIndexForStation,
  introProgressForStation,
  projectCorridorBodies,
} from "../app/corridor";
import { resolveOpenableHref } from "../app/links";
import { clamp } from "../core/math";
import type { CompiledContent } from "../content/compile";
import type {
  PortfolioManifest,
  ProjectSpec,
} from "../content/schema";
import type { ProjectRuntime } from "../physics/projectRuntime";

export interface PortfolioUiOptions {
  readonly root: HTMLElement;
  readonly manifest: PortfolioManifest;
  readonly compiled: CompiledContent;
  readonly indenter: IndenterController;
  readonly a11y: A11yHandle;
  readonly onFocusProject?: (index: number) => void;
  readonly setReducedMotion?: (enabled: boolean) => void;
  readonly initialReducedMotion?: boolean;
}

export interface PortfolioUi {
  update(
    runtime: ProjectRuntime,
    viewport: Viewport,
    pointerX: number,
    pointerY: number,
    time: number,
    camera: CameraView,
  ): void;
  dispose(): void;
}

interface MarkerBinding {
  readonly index: number;
  readonly wrap: HTMLDivElement;
  readonly button: HTMLButtonElement;
  readonly metric: HTMLSpanElement;
  readonly project: ProjectSpec;
}

interface IndexBinding {
  readonly index: number;
  readonly button: HTMLButtonElement;
  readonly project: ProjectSpec;
}

interface MetricElements {
  readonly label: HTMLSpanElement;
  readonly value: HTMLSpanElement;
  readonly unit: HTMLSpanElement;
}

interface MohrChart {
  readonly figure: HTMLElement;
  readonly stateCircle: SVGCircleElement;
  readonly yieldCircle: SVGCircleElement;
}

interface TraceChart {
  readonly figure: HTMLElement;
  readonly trace: SVGPolylineElement;
  readonly caption: HTMLElement;
}

const SVG_NS = "http://www.w3.org/2000/svg";
const HOVER_CLOSE_MS = 400;
const TELEMETRY_HZ = 30;
const METRIC_HZ = 15;
const TRACE_POINTS = 96;

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className !== undefined) {
    node.className = className;
  }
  if (text !== undefined) {
    node.textContent = text;
  }
  return node;
}

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  className?: string,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  if (className !== undefined) {
    node.setAttribute("class", className);
  }
  return node;
}

function formatValue(value: number, unit: string): string {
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

function formatWithUnit(value: number, unit: string): string {
  const formatted = formatValue(value, unit);
  return formatted === "—" ? formatted : `${formatted} ${unit}`;
}

function phaseLabel(phase: number): string {
  if (phase === 1) return "Loading";
  if (phase === 2) return "Relaxing";
  if (phase === 3) return "Yielding";
  if (phase === 4) return "Recovering";
  if (phase === 5) return "Cyclic load";
  return "At rest";
}

function metric(labelText: string): MetricElements {
  const wrap = el("div", "metric");
  const label = el("span", "metric__label", labelText);
  const row = el("span", "metric__row");
  const value = el("span", "metric__value", "—");
  const unit = el("span", "metric__unit");
  row.append(value, unit);
  wrap.append(label, row);
  return { label, value, unit };
}

function buildMohrChart(): MohrChart {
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

function buildTraceChart(): TraceChart {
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

export function installPortfolioUi(options: PortfolioUiOptions): PortfolioUi {
  const {
    root,
    manifest,
    compiled,
    indenter,
    a11y,
    setReducedMotion,
    initialReducedMotion,
  } = options;
  const canvas = indenter.canvas;
  const controller = new AbortController();
  const { signal } = controller;

  const grid = el("div", "grid-field");
  grid.setAttribute("aria-hidden", "true");

  const shell = el("div", "ui-shell");
  const masthead = el("header", "masthead");
  const brand = el("div", "masthead__brand");
  const mark = el("p", "masthead__mark", "RESIDUAL");
  const brandLine = el(
    "p",
    "masthead__line",
    "A web developer portfolio across seven cosmic project worlds",
  );
  brand.append(mark, brandLine);

  const meta = el("div", "masthead__meta");
  meta.append(
    el("p", "masthead__meta-line", "Selected builds / 2026"),
    el("p", "masthead__meta-line", "Scroll to travel · Move to probe"),
  );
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
  metrics.append(primary.label.parentElement!, secondary.label.parentElement!);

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

  detail.append(
    closeButton,
    title,
    role,
    state,
    summary,
    outcome,
    stack,
    details,
    signals,
    actions,
  );

  const hint = el(
    "p",
    "stage-hint",
    "Scroll into the galaxy. Hover a world to inspect it. Click a world to open its live demo.",
  );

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
  reducedMotionToggle.textContent = reducedMotionEnabled
    ? "Disable reduced motion"
    : "Enable reduced motion";
  masthead.append(reducedMotionToggle);
  reducedMotionToggle.addEventListener("click", () => {
    reducedMotionEnabled = !reducedMotionEnabled;
    setReducedMotion?.(reducedMotionEnabled);
    reducedMotionToggle.textContent = reducedMotionEnabled
      ? "Disable reduced motion"
      : "Enable reduced motion";
    reducedMotionToggle.setAttribute("aria-pressed", reducedMotionEnabled ? "true" : "false");
  });

  const markers: MarkerBinding[] = [];
  const indexBindings: IndexBinding[] = [];
  const tracePoints: Array<[number, number]> = [];

  let activeIndex = -1;
  let hoverIndex = -1;
  let pinnedIndex = -1;
  let hoverCloseTimer = 0;
  let lastTelemetryAt = 0;
  let lastMetricAt = 0;
  let maxTraceStrain = 0;
  let lastTrigger: HTMLElement | null = null;
  let suppressFocusPreview = false;
  let fieldPress = false;
  let disposed = false;
  let viewportState: Viewport | null = null;
  let cameraState: CameraView = { x: 0, y: 0, tilt: 0, zoom: 1, station: 0 };
  const bodyAt = (clientX: number, clientY: number): number => {
    if (
      viewportState === null ||
      introProgressForStation(cameraState.station) < 0.72
    ) {
      return -1;
    }
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = rect.height - (clientY - rect.top);
    const bodies = projectCorridorBodies(
      bodyStationForScroll(cameraState.station),
      viewportState,
      cameraState,
      manifest.projects.length,
    );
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

  const clearHoverTimer = (): void => {
    if (hoverCloseTimer !== 0) {
      window.clearTimeout(hoverCloseTimer);
      hoverCloseTimer = 0;
    }
  };

  const setPanelOpen = (open: boolean, focusTrigger: HTMLElement | null = null): void => {
    detail.dataset.open = open ? "true" : "false";
    detail.setAttribute("aria-hidden", open ? "false" : "true");
    detail.toggleAttribute("inert", !open);
    if (open) {
      closeButton.focus({ preventScroll: true });
    } else if (focusTrigger) {
      focusTrigger.focus({ preventScroll: true });
    }
  };

  const renderActive = (index: number): void => {
    activeIndex = index;
    for (const marker of markers) {
      const isActive = marker.index === index;
      marker.button.classList.toggle("is-active", isActive);
      marker.button.setAttribute("aria-expanded", isActive ? "true" : "false");
    }
    for (const binding of indexBindings) {
      const isActive = binding.index === index;
      binding.button.classList.toggle("is-active", isActive);
      binding.button.setAttribute("aria-expanded", isActive ? "true" : "false");
      if (isActive) {
        binding.button.setAttribute("aria-current", "true");
        binding.button.scrollIntoView({ block: "nearest", inline: "nearest" });
      } else {
        binding.button.removeAttribute("aria-current");
      }
    }

    if (index < 0) {
      setPanelOpen(false);
      return;
    }

    const project = manifest.projects[index]!;
    title.textContent = project.title;
    if (project.sample) {
      const sampleBadge = el("span", "body-badge", "Sample study");
      title.append(sampleBadge);
    }
    role.textContent = `${project.role} · ${project.year} · ${project.provenance}`;
    summary.textContent = project.summary;
    outcomeText.textContent = project.outcome;
    stack.replaceChildren(
      ...project.stack.map((entry) => el("li", undefined, entry)),
    );
    details.replaceChildren(
      ...project.details.map((detailText) => el("li", undefined, detailText)),
    );

    primary.label.textContent = project.telemetry.primaryLabel;
    primary.unit.textContent = project.telemetry.unit;
    secondary.label.textContent = project.telemetry.secondaryLabel;
    secondary.unit.textContent = project.telemetry.secondaryUnit;
    trace.caption.textContent =
      project.stateMachine.kind === "hysteresis"
        ? "Hysteresis trace"
        : "Creep recovery";
    trace.figure.setAttribute(
      "aria-label",
      project.stateMachine.kind === "hysteresis"
        ? "Hysteresis response trace"
        : "Creep recovery trace",
    );

    linkActions.replaceChildren();
    for (const link of project.links) {
      const href = resolveOpenableHref(link.href);
      if (href === null) {
        continue;
      }
      const anchor = el(
        "a",
        linkActions.childElementCount === 0
          ? "button button--primary"
          : "button",
        link.label,
      );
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

  const syncActive = (): void => {
    const next = pinnedIndex >= 0 ? pinnedIndex : hoverIndex;
    if (next === activeIndex) {
      return;
    }
    renderActive(next);
  };

  const setHover = (index: number): void => {
    if (introProgressForStation(cameraState.station) < 0.72) {
      clearHoverTimer();
      hoverIndex = -1;
      syncActive();
      return;
    }
    clearHoverTimer();
    hoverIndex = index;
    syncActive();
  };

  const scheduleHoverClose = (): void => {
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

  const togglePin = (index: number, trigger: HTMLElement): void => {
    clearHoverTimer();
    if (pinnedIndex === index) {
      pinnedIndex = -1;
      hoverIndex = -1;
      a11y.announce(`${manifest.projects[index]!.title} closed.`);
      syncActive();
      suppressFocusPreview = true;
      trigger.focus({ preventScroll: true });
      suppressFocusPreview = false;
      return;
    }
    pinnedIndex = index;
    hoverIndex = index;
    lastTrigger = trigger;
    const project = manifest.projects[index]!;
    a11y.announce(`${project.title}. ${project.role}. ${project.summary}`);
    syncActive();
  };

  const closePanel = (): void => {
    clearHoverTimer();
    const trigger =
      pinnedIndex >= 0
        ? lastTrigger
        : activeIndex >= 0
          ? (markers[activeIndex]?.button ?? null)
          : null;
    pinnedIndex = -1;
    hoverIndex = -1;
    syncActive();
    if (
      trigger !== null &&
      trigger.isConnected &&
      !detail.contains(trigger)
    ) {
      suppressFocusPreview = true;
      trigger.focus({ preventScroll: true });
      suppressFocusPreview = false;
    }
  };

  for (let projectIndex = 0; projectIndex < manifest.projects.length; projectIndex += 1) {
    const project = manifest.projects[projectIndex]!;
    const wrap = el("div", "marker");
    const button = el("button", "marker__button");
    button.type = "button";
    button.dataset.index = String(projectIndex);
    button.setAttribute("aria-controls", "project-detail");
    button.setAttribute("aria-expanded", "false");

    const number = el(
      "span",
      "marker__index",
      String(projectIndex + 1).padStart(2, "0"),
    );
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
    const indexNumber = el(
      "span",
      "project-index__num",
      String(projectIndex + 1).padStart(2, "0"),
    );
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
    const next =
      current < 0 ? 0 : (current + 1) % manifest.projects.length;
    options.onFocusProject?.(next);
    togglePin(next, indexBindings[next]!.button);
  });
  const endFieldPress = (): void => {
    fieldPress = false;
  };

  canvas.addEventListener(
    "pointerdown",
    () => {
      fieldPress = true;
      if (pinnedIndex < 0 && hoverIndex >= 0) {
        hoverIndex = -1;
        syncActive();
      }
    },
    { signal },
  );
  canvas.addEventListener("pointerup", endFieldPress, { signal });
  canvas.addEventListener("pointercancel", endFieldPress, { signal });
  canvas.addEventListener("lostpointercapture", endFieldPress, { signal });

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.target !== canvas || fieldPress) {
        return;
      }
      const index = bodyAt(event.clientX, event.clientY);
      if (hoverCloseTimer !== 0 && index < 0) {
        return;
      }
      hoverPosition = index >= 0 ? { x: event.clientX, y: event.clientY } : { x: 0, y: 0 };
      setHover(index);
    },
    { passive: true, signal },
  );

  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" && (pinnedIndex >= 0 || activeIndex >= 0)) {
        closePanel();
      }
    },
    { signal },
  );

  window.addEventListener(
    "blur",
    () => {
      fieldPress = false;
      if (pinnedIndex < 0) {
        hoverIndex = -1;
        syncActive();
      }
    },
    { signal },
  );

  const updateMarkers = (
    runtime: ProjectRuntime,
    viewport: Viewport,
    time: number,
    camera: CameraView,
  ): void => {
    const shouldUpdateMetric = time - lastMetricAt >= 1 / METRIC_HZ;
    if (shouldUpdateMetric) {
      lastMetricAt = time;
    }

    const focusIndex = focusIndexForStation(
      camera.station,
      manifest.projects.length,
    );
    const bodies = projectCorridorBodies(
      bodyStationForScroll(camera.station),
      viewport,
      camera,
      manifest.projects.length,
    );
    const showScene =
      introProgressForStation(camera.station) >= 0.72;
    const margin = viewport.cssWidth <= 760 ? 92 : 0;
    for (let projectIndex = 0; projectIndex < markers.length; projectIndex += 1) {
      const marker = markers[projectIndex]!;
      const body = bodies[projectIndex]!;
      const base = projectIndex * 32;
      const isNearFocus =
        projectIndex === focusIndex ||
        projectIndex === activeIndex ||
        projectIndex === pinnedIndex;
      const visible =
        showScene &&
        body.visible &&
        body.opacity > 0.18 &&
        isNearFocus;
      const markerX = clamp(
        body.screenX,
        margin,
        viewport.cssWidth - margin,
      );
      const markerY = clamp(
        viewport.cssHeight - body.screenY - body.radius + 4,
        92,
        viewport.cssHeight - 24,
      );
      marker.wrap.style.transform = `matrix3d(1,0,0,0,0,1,0,0,0,0,1,0,${markerX.toFixed(2)},${markerY.toFixed(2)},0,1)`;
      marker.wrap.style.opacity = visible
        ? String(0.36 + body.opacity * 0.64)
        : "0";
      marker.wrap.style.pointerEvents = visible ? "auto" : "none";
      marker.button.tabIndex = visible ? 0 : -1;
      marker.button.classList.toggle("is-focus", projectIndex === focusIndex);
      marker.button.style.setProperty(
        "--marker-accent",
        bodyColorCss(projectIndex),
      );
      if (shouldUpdateMetric) {
        marker.metric.textContent = formatWithUnit(
          runtime.data[base + 27]!,
          marker.project.telemetry.unit,
        );
      }
    }
  };

  const updateTelemetry = (
    runtime: ProjectRuntime,
    index: number,
    time: number,
  ): void => {
    if (time - lastTelemetryAt < 1 / TELEMETRY_HZ) {
      return;
    }
    lastTelemetryAt = time;

    const project = manifest.projects[index]!;
    const base = index * 32;
    const tableBase = index * 16;
    const data = runtime.data;
    const primaryValue = data[base + 27]!;
    const secondaryValue =
      project.stateMachine.kind === "hysteresis"
        ? data[base + 6]! * 1000
        : Math.abs(data[base + 2]!) * 1000;
    const phase = data[base + 10]!;
    const stressValue = data[base + 4]!;
    const plastic = data[base + 5]!;
    const yieldStress = compiled.inclusionTable[tableBase + 7]!;
    const stressScale = Math.max(yieldStress * 2.4, 1e-4);
    const sigmaOne = stressValue;
    const sigmaTwo = stressValue * 0.28 - plastic * 0.45;
    const center = clamp((sigmaOne + sigmaTwo) * 0.5 / stressScale, -0.92, 0.92);
    const radius = clamp(
      Math.abs(sigmaOne - sigmaTwo) * 0.5 / stressScale,
      0.018,
      1.05,
    );

    primary.value.textContent = formatValue(primaryValue, project.telemetry.unit);
    secondary.value.textContent = formatValue(
      secondaryValue,
      project.telemetry.secondaryUnit,
    );
    state.textContent = phaseLabel(phase);
    mohr.stateCircle.setAttribute("cx", center.toFixed(4));
    mohr.stateCircle.setAttribute("r", radius.toFixed(4));
    mohr.yieldCircle.setAttribute("r", clamp(yieldStress / stressScale, 0.06, 1.05).toFixed(4));

    const load = data[base]!;
    const amplitude = Math.max(data[base + 17]!, 1e-4);
    const x = clamp(load / amplitude, -1.08, 1.08);
    const strain = data[base + 2]!;
    maxTraceStrain = Math.max(maxTraceStrain * 0.995, Math.abs(strain));
    const strainScale = Math.max(0.0005, maxTraceStrain * 1.1);
    const y = clamp(strain / strainScale, -1.08, 1.08);
    tracePoints.push([x, y]);
    if (tracePoints.length > TRACE_POINTS) {
      tracePoints.shift();
    }
    trace.trace.setAttribute(
      "points",
      tracePoints.map(([px, py]) => `${px.toFixed(3)},${py.toFixed(3)}`).join(" "),
    );
  };

  return {
    update(runtime, viewport, _pointerX, _pointerY, time, camera): void {
      if (disposed) {
        return;
      }
      cameraState = camera;
      viewportState = viewport;
      updateMarkers(runtime, viewport, time, camera);

      const totalStations = Math.max(1, manifest.projects.length);
      const progress = clamp(camera.station / totalStations, 0, 1);
      scrollProgress.style.width = `${progress * 100}%`;

      const focusIndex = focusIndexForStation(
        camera.station,
        manifest.projects.length,
      );
      worldBadge.textContent =
        introProgressForStation(camera.station) < 0.72
          ? "Galaxy"
          : focusIndex >= 0 && focusIndex < manifest.projects.length
            ? `Focused world: ${manifest.projects[focusIndex]!.title}`
            : "Galaxy";

      if (hoverIndex >= 0 && hoverIndex < manifest.projects.length) {
        const project = manifest.projects[hoverIndex]!;
        bodyTooltip.textContent = project.title;
        bodyTooltip.style.display = "block";
        bodyTooltip.style.left = `${hoverPosition.x}px`;
        bodyTooltip.style.top = `${hoverPosition.y}px`;
      } else {
        bodyTooltip.style.display = "none";
      }

      fallbackList.replaceChildren(
        ...manifest.projects
          .filter(
            (project) =>
              project.links.every(
                (link) => resolveOpenableHref(link.href) === null,
              ),
          )
          .map((project) => el("span", "fallback-list__item", project.title)),
      );

      if (activeIndex >= 0) {
        updateTelemetry(runtime, activeIndex, time);
      }
    },
    dispose(): void {
      if (disposed) {
        return;
      }
      disposed = true;
      clearHoverTimer();
      controller.abort();
      root.replaceChildren();
    },
  };
}
