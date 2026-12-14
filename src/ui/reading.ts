import { profile } from "../content/profile";
import type {
  PortfolioManifest,
  ProjectSpec,
  ProjectStatus,
  ProvenanceKind,
} from "../content/schema";
import { resolveOpenableHref } from "../app/links";

export interface ReadingLayerOptions {
  readonly root: HTMLElement;
  readonly manifest: PortfolioManifest;
  readonly onRouteChange?: (isReading: boolean) => void;
}

export interface ReadingLayer {
  dispose(): void;
}

type Route =
  | { readonly kind: "home" }
  | { readonly kind: "work" }
  | { readonly kind: "project"; readonly project: ProjectSpec }
  | { readonly kind: "about" }
  | { readonly kind: "contact" }
  | { readonly kind: "not-found" };

const STATUS_LABEL: Record<ProjectStatus, string> = {
  live: "Live",
  shipped: "Shipped",
  "in-progress": "In progress",
};

const PROVENANCE_LABEL: Record<ProvenanceKind, string> = {
  personal: "Personal",
  team: "Team",
  client: "Client",
};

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

function link(
  href: string,
  label: string,
  className?: string,
  external = false,
): HTMLAnchorElement {
  const anchor = el("a", className, label);
  anchor.href = href;
  if (external) {
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
  }
  return anchor;
}

function parseRoute(hash: string, manifest: PortfolioManifest): Route {
  const path = hash.replace(/^#\/?/, "").replace(/\/+$/, "");
  if (path === "") {
    return { kind: "home" };
  }
  if (path === "work") {
    return { kind: "work" };
  }
  if (path === "about") {
    return { kind: "about" };
  }
  if (path === "contact") {
    return { kind: "contact" };
  }
  if (path.startsWith("work/")) {
    const id = path.slice("work/".length);
    const project = manifest.projects.find((entry) => entry.id === id);
    if (project !== undefined) {
      return { kind: "project", project };
    }
  }
  return { kind: "not-found" };
}

function buildHeader(active: "work" | "about" | "contact" | null): HTMLElement {
  const header = el("header", "reading-header");
  const brand = link("#/", "", "reading-brand");
  brand.append(
    el("span", "reading-brand__mark", profile.brand),
    el("span", "reading-brand__lab", profile.lab),
  );

  const nav = el("nav", "reading-nav");
  nav.setAttribute("aria-label", "Portfolio");
  for (const entry of [
    { key: "work", label: "Work", href: "#/work" },
    { key: "about", label: "About", href: "#/about" },
    { key: "contact", label: "Contact", href: "#/contact" },
  ] as const) {
    const anchor = link(entry.href, entry.label);
    if (active === entry.key) {
      anchor.setAttribute("aria-current", "page");
    }
    nav.append(anchor);
  }

  const full = link(profile.livePortfolio, "Full portfolio", "reading-nav__external", true);
  nav.append(full);

  const cta = link(
    `mailto:${profile.email}?subject=${encodeURIComponent("A project I need shipped")}`,
    "Start a conversation",
    "reading-cta",
  );

  header.append(brand, nav, cta);
  return header;
}

function buildFooter(): HTMLElement {
  const footer = el("footer", "reading-footer");
  const left = el("div", "reading-footer__brand");
  left.append(
    el("p", "reading-footer__mark", `${profile.brand} / ${profile.lab}`),
    el("p", "reading-footer__note", profile.summary),
  );

  const connect = el("div", "reading-footer__links");
  connect.append(
    el("p", "reading-footer__label", "Connect"),
    link(profile.github, "GitHub", undefined, true),
    link(profile.linkedin, "LinkedIn", undefined, true),
    link(`mailto:${profile.email}`, "Email"),
  );

  const note = el("p", "reading-footer__fine", `© 2026 ${profile.brand}. The Lab is an interactive front door; the full written portfolio lives at DEAIDEV.`);
  footer.append(left, connect, note);
  return footer;
}

function buildPage(
  route: Exclude<Route, { kind: "home" }>,
  manifest: PortfolioManifest,
): HTMLElement {
  const page = el("div", "reading");
  const active =
    route.kind === "work" || route.kind === "project"
      ? "work"
      : route.kind === "about"
        ? "about"
        : route.kind === "contact"
          ? "contact"
          : null;
  page.append(link("#reading-content", "Skip to content", "skip-link"), buildHeader(active));

  const main = el("main", "reading-main");
  main.id = "reading-content";
  main.tabIndex = -1;

  if (route.kind === "work") {
    main.append(buildWorkIndex(manifest));
  } else if (route.kind === "project") {
    main.append(buildCaseStudy(route.project, manifest));
  } else if (route.kind === "about") {
    main.append(buildAbout());
  } else if (route.kind === "contact") {
    main.append(buildContact());
  } else {
    main.append(buildNotFound());
  }

  page.append(main, buildFooter());
  return page;
}

function section(title: string, className = "reading-section"): HTMLElement {
  const node = el("section", className);
  node.append(el("h2", "reading-section__title", title));
  return node;
}

function paragraphList(items: readonly string[], className?: string): HTMLUListElement {
  const list = el("ul", className);
  for (const item of items) {
    list.append(el("li", undefined, item));
  }
  return list;
}

function statusLine(project: ProjectSpec): HTMLElement {
  const line = el("p", "reading-project__meta");
  line.append(
    el("span", "reading-chip", PROVENANCE_LABEL[project.provenanceKind]),
    el("span", "reading-chip", STATUS_LABEL[project.status]),
    el("span", undefined, project.industry),
    el("span", undefined, project.duration),
  );
  return line;
}

function projectLinks(project: ProjectSpec, includeCaseStudy = true): HTMLElement {
  const actions = el("div", "reading-actions");
  if (includeCaseStudy) {
    actions.append(link(`#/work/${project.id}`, "Read case study", "reading-button reading-button--primary"));
  }
  for (const entry of project.links) {
    const href = resolveOpenableHref(entry.href);
    if (href !== null) {
      actions.append(link(href, entry.label, "reading-button", true));
    }
  }
  return actions;
}

function buildWorkIndex(manifest: PortfolioManifest): HTMLElement {
  const wrap = el("div", "reading-shell");
  const header = el("div", "reading-page-header");
  header.append(
    el("p", "reading-eyebrow", "Selected work / 2026"),
    el("h1", "reading-title", "Seven builds, seven problems worth solving."),
    el(
      "p",
      "reading-lede",
      "Every project states its provenance. Some are personal, one was a team build, and two are client systems I cannot name. No invented logos, no borrowed quotes, no numbers I cannot stand behind.",
    ),
  );
  wrap.append(header);

  const list = el("ol", "reading-work");
  manifest.projects.forEach((project) => {
    const item = el("li", "reading-work__item");
    const article = el("article", "reading-work__card");
    const top = el("div", "reading-work__top");
    top.append(
      el("p", "reading-work__index", String(manifest.projects.indexOf(project) + 1).padStart(2, "0")),
      el("p", "reading-work__industry", project.industry),
    );
    article.append(
      top,
      el("h2", "reading-work__title", project.title),
      statusLine(project),
      el("p", "reading-work__subtitle", project.subtitle),
      el("p", "reading-work__summary", project.summary),
      el("p", "reading-work__outcome", project.outcome),
    );
    article.append(projectLinks(project));
    item.append(article);
    list.append(item);
  });
  wrap.append(list);
  return wrap;
}

function buildCaseStudy(project: ProjectSpec, manifest: PortfolioManifest): HTMLElement {
  const wrap = el("div", "reading-shell reading-shell--article");
  const top = el("div", "reading-breadcrumb");
  top.append(
    link("#/work", "All work"),
    el("span", undefined, "/"),
    el("span", undefined, project.title),
  );

  const header = el("header", "reading-article__header");
  header.append(
    top,
    el("p", "reading-eyebrow", `${project.industry} / ${project.year}`),
    el("h1", "reading-title", project.title),
    el("p", "reading-lede", project.subtitle),
    statusLine(project),
    el("p", "reading-article__summary", project.summary),
    el("p", "reading-outcome", project.outcome),
    projectLinks(project, false),
  );
  wrap.append(header);

  const details = el("div", "reading-article__grid");
  const decisions = el("section", "reading-aside");
  decisions.append(el("h2", "reading-aside__title", "Key decisions"));
  const decisionList = el("ul", "reading-aside__list");
  for (const detail of project.details) {
    decisionList.append(el("li", undefined, detail));
  }
  decisions.append(decisionList);

  const stack = el("section", "reading-aside");
  stack.append(el("h2", "reading-aside__title", "Stack"));
  const tags = el("ul", "reading-tags");
  for (const entry of project.stack) {
    tags.append(el("li", undefined, entry));
  }
  stack.append(tags);
  details.append(decisions, stack);
  wrap.append(details);

  const problem = section("The problem");
  problem.append(el("p", undefined, project.caseStudy.problem));
  wrap.append(problem);

  const approach = section("The approach");
  approach.append(paragraphList(project.caseStudy.approach, "reading-list"));
  wrap.append(approach);

  const result = section("The result");
  result.append(paragraphList(project.caseStudy.result, "reading-list"));
  wrap.append(result);

  const context = section("Context");
  context.append(el("p", undefined, project.caseStudy.context));
  wrap.append(context);

  const tradeoffs = section("Decisions & trade-offs");
  tradeoffs.append(paragraphList(project.caseStudy.tradeoffs, "reading-list"));
  wrap.append(tradeoffs);

  const reflection = section("Reflection");
  reflection.append(el("p", undefined, project.caseStudy.reflection));
  wrap.append(reflection);

  const cta = el("section", "reading-callout");
  cta.append(
    el("h2", "reading-callout__title", "Have a similar problem?"),
    el("p", undefined, "I design and ship full-stack products end to end. Tell me where this one is stuck."),
    link(`mailto:${profile.email}?subject=${encodeURIComponent(`Question about ${project.title}`)}`, "Start a conversation", "reading-button reading-button--primary"),
  );
  wrap.append(cta);

  const more = el("section", "reading-more");
  more.append(el("h2", "reading-section__title", "More work"));
  const moreList = el("div", "reading-more__list");
  const others = manifest.projects.filter((entry) => entry.id !== project.id).slice(0, 3);
  for (const entry of others) {
    moreList.append(
      link(`#/work/${entry.id}`, `${entry.title} — ${entry.subtitle}`, "reading-more__item"),
    );
  }
  more.append(moreList, link("#/work", "All projects", "reading-more__all"));
  wrap.append(more);

  return wrap;
}

function buildAbout(): HTMLElement {
  const wrap = el("div", "reading-shell");
  const header = el("header", "reading-page-header");
  header.append(
    el("p", "reading-eyebrow", `Operator ID / ${profile.brand} / 01`),
    el("h1", "reading-title", "I build things that work."),
    el("p", "reading-lede", profile.summary),
    link("#/work", "See the projects", "reading-button reading-button--primary"),
  );
  wrap.append(header);

  const principles = el("section", "reading-principles");
  principles.append(el("h2", "reading-section__title", "How I think about software"));
  for (const principle of profile.principles) {
    const item = el("article", "reading-principle");
    item.append(
      el("h3", "reading-principle__title", principle.title),
      el("p", undefined, principle.body),
    );
    principles.append(item);
  }
  wrap.append(principles);

  const tools = el("section", "reading-tools");
  tools.append(el("h2", "reading-section__title", "Tools I use"));
  for (const tool of profile.tools) {
    const row = el("div", "reading-tool");
    row.append(
      el("p", "reading-tool__label", tool.label),
      el("p", "reading-tool__value", tool.value),
    );
    tools.append(row);
  }
  wrap.append(tools);

  const note = el("section", "reading-callout");
  note.append(
    el("h2", "reading-callout__title", "A note on the work"),
    el(
      "p",
      undefined,
      "The case studies are not padded with invented logos or client quotes. Some are personal or educational, one was built with a team, and two are client systems I cannot name. Each case study says which, because proof you cannot trust is worse than no proof at all.",
    ),
    link(profile.livePortfolio, "Read the full portfolio", "reading-button", true),
  );
  wrap.append(note);
  return wrap;
}

function buildContact(): HTMLElement {
  const wrap = el("div", "reading-shell reading-shell--narrow");
  const header = el("header", "reading-page-header");
  header.append(
    el("p", "reading-eyebrow", "Contact / 04"),
    el("h1", "reading-title", "Let's talk about your project."),
    el(
      "p",
      "reading-lede",
      "Tell me what you are building and where it is stuck. I read every message myself and reply with honest feedback, even if I am not the right fit.",
    ),
  );

  const include = el("section", "reading-contact__include");
  include.append(
    el("h2", "reading-section__title", "What to include"),
    paragraphList(
      ["What the product is", "What is stuck", "Timeline", "Budget range"],
      "reading-list",
    ),
  );

  const form = el("form", "reading-form");
  form.setAttribute("aria-label", "Project enquiry");
  const fields: Array<{
    name: string;
    label: string;
    type?: string;
    required?: boolean;
    multiline?: boolean;
  }> = [
    { name: "name", label: "Name", required: true },
    { name: "email", label: "Email", type: "email", required: true },
    { name: "project", label: "Project type" },
    { name: "budget", label: "Budget range" },
    { name: "timeline", label: "Timeline" },
    { name: "message", label: "What are you building?", required: true, multiline: true },
  ];
  for (const field of fields) {
    const label = el("label", "reading-field");
    const caption = el("span", "reading-field__label", field.label);
    const input: HTMLInputElement | HTMLTextAreaElement = field.multiline
      ? el("textarea", "reading-field__input")
      : el("input", "reading-field__input");
    input.name = field.name;
    if (input instanceof HTMLInputElement && field.type !== undefined) {
      input.type = field.type;
    }
    if (field.required === true) {
      input.required = true;
      caption.append(el("span", "reading-field__required", " *"));
    }
    if (input instanceof HTMLTextAreaElement) {
      input.rows = 5;
    }
    label.append(caption, input);
    form.append(label);
  }

  const submit = el("button", "reading-button reading-button--primary", "Create email draft");
  submit.type = "submit";
  const note = el(
    "p",
    "reading-form__note",
    "This form opens a draft in your email app. Nothing is sent until you send it yourself.",
  );
  form.append(submit, note);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const projectType = String(data.get("project") ?? "").trim();
    const budget = String(data.get("budget") ?? "").trim();
    const timeline = String(data.get("timeline") ?? "").trim();
    const message = String(data.get("message") ?? "").trim();
    const subject = `Project enquiry${name ? ` from ${name}` : ""}`;
    const body = [
      name ? `Name: ${name}` : "",
      email ? `Email: ${email}` : "",
      projectType ? `Project type: ${projectType}` : "",
      budget ? `Budget: ${budget}` : "",
      timeline ? `Timeline: ${timeline}` : "",
      "",
      message,
    ]
      .filter((line) => line !== "")
      .join("\n");
    window.location.href = `mailto:${profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });

  const elsewhere = el("section", "reading-contact__elsewhere");
  elsewhere.append(
    el("h2", "reading-section__title", "Elsewhere"),
    link(profile.github, "GitHub", "reading-button", true),
    link(profile.linkedin, "LinkedIn", "reading-button", true),
    link(`mailto:${profile.email}`, "Email", "reading-button"),
  );

  const process = el("section", "reading-process");
  process.append(
    el("h2", "reading-section__title", "What happens next"),
    paragraphList(
      [
        "I read your message and look at whether the project fits.",
        "I reply with questions or honest feedback on the approach.",
        "If it makes sense, we book a 30-minute discovery call.",
        "You get a one-page proposal with scope, timeline, and cost.",
      ],
      "reading-process__list",
    ),
  );

  wrap.append(header, include, form, elsewhere, process);
  return wrap;
}

function buildNotFound(): HTMLElement {
  const wrap = el("div", "reading-shell reading-shell--narrow");
  wrap.append(
    el("p", "reading-eyebrow", "404"),
    el("h1", "reading-title", "This route is not in the lab."),
    el("p", "reading-lede", "The page you asked for is not here. Start from the work index or head back to the galaxy."),
    link("#/work", "All work", "reading-button reading-button--primary"),
    link("#/", "Back to the galaxy", "reading-button"),
  );
  return wrap;
}

export function installReadingLayer(options: ReadingLayerOptions): ReadingLayer {
  const { root, manifest, onRouteChange } = options;

  const render = (): void => {
    const route = parseRoute(window.location.hash, manifest);
    if (route.kind === "home") {
      root.replaceChildren();
      document.body.dataset.route = "home";
      document.title = `${profile.brand} ${profile.lab} — ${profile.name}`;
      onRouteChange?.(false);
      return;
    }

    const page = buildPage(route, manifest);
    root.replaceChildren(page);
    document.body.dataset.route = "reading";
    const title =
      route.kind === "project"
        ? `${route.project.title} — ${profile.brand}`
        : route.kind === "work"
          ? `Work — ${profile.brand}`
          : route.kind === "about"
            ? `About — ${profile.brand}`
            : route.kind === "contact"
              ? `Contact — ${profile.brand}`
              : `Not found — ${profile.brand}`;
    document.title = title;
    onRouteChange?.(true);
    const main = root.querySelector<HTMLElement>("#reading-content");
    main?.focus({ preventScroll: true });
    root.scrollTo({ top: 0, behavior: "auto" });
  };

  window.addEventListener("hashchange", render);
  render();

  return {
    dispose(): void {
      window.removeEventListener("hashchange", render);
      root.replaceChildren();
      document.body.dataset.route = "home";
    },
  };
}

export function isReadingRoute(hash: string): boolean {
  return hash.replace(/^#\/?/, "").replace(/\/+$/, "") !== "";
}
