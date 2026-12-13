import type { PortfolioManifest } from "../content/schema";
import { resolveOpenableHref } from "./links";

export function renderStaticPortfolio(
  root: HTMLElement,
  manifest: PortfolioManifest,
  message: string,
): void {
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
      const item = document.createElement("li");
      item.textContent = entry;
      stack.append(item);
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
