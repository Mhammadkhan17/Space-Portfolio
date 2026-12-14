import type { PortfolioManifest, ProjectStatus, ProvenanceKind } from "../content/schema";
import { profile } from "../content/profile";
import { resolveOpenableHref } from "./links";

const STATUS_LABEL: Record<ProjectStatus, string> = {
  live: "Live",
  shipped: "Shipped",
  complete: "Complete",
  "in-progress": "In progress",
};

const PROVENANCE_LABEL: Record<ProvenanceKind, string> = {
  personal: "Personal",
  team: "Team",
  client: "Client",
};

function anchor(href: string, label: string, className: string, external = false): HTMLAnchorElement {
  const node = document.createElement("a");
  node.className = className;
  node.href = href;
  node.textContent = label;
  if (external) {
    node.target = "_blank";
    node.rel = "noopener noreferrer";
  }
  return node;
}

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
  title.textContent = `${profile.brand} / ${profile.lab}`;

  const identity = document.createElement("p");
  identity.className = "fallback__identity";
  identity.textContent = `${profile.name} — ${profile.role}`;

  const note = document.createElement("p");
  note.className = "fallback__note";
  note.textContent = message;

  const intro = document.createElement("p");
  intro.className = "fallback__intro";
  intro.textContent = profile.summary;

  const headerNav = document.createElement("nav");
  headerNav.className = "fallback__nav";
  headerNav.setAttribute("aria-label", "Portfolio pages");
  headerNav.append(
    anchor("#/work", "Work", "button"),
    anchor("#/about", "About", "button"),
    anchor("#/contact", "Contact", "button"),
    anchor(profile.livePortfolio, "Full portfolio", "button", true),
  );

  header.append(title, identity, note, intro, headerNav);

  const list = document.createElement("ol");
  list.className = "fallback__list";

  for (const project of manifest.projects) {
    const item = document.createElement("li");
    item.className = "fallback__item";

    const heading = document.createElement("h2");
    heading.className = "fallback__project-title";
    heading.textContent = project.title;
    const badge = document.createElement("span");
    badge.className = "body-badge";
    badge.textContent = PROVENANCE_LABEL[project.provenanceKind];
    heading.append(badge);

    const meta = document.createElement("p");
    meta.className = "fallback__meta";
    meta.textContent = `${project.role} · ${project.year} · ${STATUS_LABEL[project.status]} · ${project.provenance} · ${project.industry} · ${project.scope} · ${project.subtitle}`;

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
      const entryItem = document.createElement("li");
      entryItem.textContent = entry;
      stack.append(entryItem);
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
    links.append(
      anchor(`#/work/${project.id}`, "Read case study", "button button--primary"),
    );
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
      links.append(anchor(href, link.label, "button", true));
    }

    item.append(heading, meta, summary, outcome, stack, details, links);
    list.append(item);
  }

  const footer = document.createElement("footer");
  footer.className = "fallback__footer";
  const footerNote = document.createElement("p");
  footerNote.textContent = "The interactive layer could not start, but the written portfolio still works.";
  const contact = document.createElement("div");
  contact.className = "fallback__links";
  contact.append(
    anchor(`mailto:${profile.email}`, "Email", "button"),
    anchor(profile.github, "GitHub", "button", true),
    anchor(profile.linkedin, "LinkedIn", "button", true),
  );
  footer.append(footerNote, contact);

  page.append(header, list, footer);
  root.replaceChildren(page);
}
