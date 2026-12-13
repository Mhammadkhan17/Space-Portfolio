import type { PortfolioManifest } from "../content/schema";

export interface A11yHandle {
  setStatus(message: string): void;
  announce(message: string): void;
  dispose(): void;
}

let nextId = 1;

export function installA11y(
  root: HTMLElement,
  manifest: PortfolioManifest,
): A11yHandle {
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
  instructions.textContent =
    "A photoelastic web developer portfolio. Use the project index or specimen markers to inspect work. Hover or focus a marker to preview, click to pin, or hold a specimen until it yields to open its public link. Arrow keys move the indenter; Space applies load.";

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
      const item = document.createElement("li");
      item.textContent = detail;
      details.append(item);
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
    setStatus(message: string): void {
      if (!disposed) {
        status.textContent = message;
      }
    },
    announce(message: string): void {
      if (!disposed) {
        announcement.textContent = message;
      }
    },
    dispose(): void {
      if (disposed) {
        return;
      }
      disposed = true;
      section.remove();
    },
  };
}
