import { bootApp } from "./app/boot";
import { renderStaticPortfolio } from "./app/fallback";
import { asProjectId, type PortfolioManifest } from "./content/schema";

const portfolioManifest: PortfolioManifest = {
  schemaVersion: 1,
  specimen: {
    matrix: {
      lambda: 1,
      mu: 1,
      yieldStress: 0.03,
      hardening: 0.05,
      viscosity: 2,
      prestress: 0,
      density: 1,
    },
    placement: "halton-relaxed",
    settlingSeconds: 2.5,
    ambientGain: 0.06,
  },
  projects: [
    {
      id: asProjectId("morent"),
      title: "Morent",
      subtitle: "Full-stack car rental with Stripe fulfilment",
      role: "Full-stack engineering",
      sample: true,
      summary:
        "A complete car-rental flow — browse, quote, book, pay, and manage — with separate customer and owner workspaces. Auth is self-hosted and payment fulfilment is driven by signed webhooks rather than a client-side redirect.",
      outcome: "192 automated tests · Stripe test-mode demo",
      stack: [
        "Next.js 16",
        "FastAPI",
        "Neon Postgres",
        "Stripe",
        "Better Auth",
        "SSE",
      ],
      provenance: "Independent build · Live demo",
      details: [
        "Built the Next.js 16 App Router frontend and FastAPI API on Neon Postgres, with Better Auth, JWKS verification, and Alembic migration checks in CI.",
        "Implemented Stripe Payment Element checkout and durable-idempotent webhook fulfilment; the server prices every booking and stores integer-cent totals.",
        "Added in-process SSE for booking messages and notifications, plus role-gated owner tools for fleet, bookings, and calendar.",
      ],
      year: 2026,
      links: [
        {
          label: "Live demo",
          href: "https://morent-mu-two.vercel.app",
        },
        {
          label: "Source",
          href: "https://github.com/Mhammadkhan17/Morent",
        },
      ],
      material: {
        lambda: 1.35,
        mu: 2.05,
        yieldStress: 0.0135,
        hardening: 0.14,
        viscosity: 1.7,
        prestress: 0.016,
        density: 1.06,
      },
      shape: {
        kind: "ellipse",
        rx: 0.088,
        ry: 0.062,
        angle: 0.36,
      },
      stateMachine: {
        kind: "creep",
        loadAmplitude: 0.045,
        holdSeconds: 2.8,
        creepCompliance: 0.011,
        relaxationTime: 1.5,
        recoveryTime: 4.5,
      },
      telemetry: {
        primaryLabel: "Probe response",
        secondaryLabel: "Residual strain",
        unit: "idx",
        secondaryUnit: "mε",
      },
      placementSeed: 0.173,
    },
    {
      id: asProjectId("policy-qa"),
      title: "Policy Q&A",
      subtitle: "Grounded answers over versioned policy documents",
      sample: true,
      role: "AI engineering / Retrieval",
      summary:
        "A retrieval-augmented assistant for long-form governance documents. It answers with document, section, version, and effective-date citations, resolves as-of questions against historical versions, and refuses or asks for clarification when evidence is weak.",
      outcome: "recall@5 0.990 · 50-question golden set",
      stack: [
        "Next.js 16",
        "FastAPI",
        "LangGraph",
        "Qdrant",
        "Gemini",
        "BM25",
      ],
      provenance: "Independent build · Live demo",
      details: [
        "Built a LangGraph pipeline that validates, rewrites, retrieves, grades, generates structured claims, and verifies citations before returning an answer.",
        "Fused Gemini embeddings with in-memory BM25 via reciprocal rank fusion; calibrated dense-score gates route each question to answer, clarify, or refuse.",
        "Evaluated against a 50-question golden set with 11 policy documents; retrieval reached recall@5 0.990.",
      ],
      year: 2026,
      links: [
        {
          label: "Live demo",
          href: "https://qa-bot-gamma.vercel.app",
        },
        {
          label: "Source",
          href: "https://github.com/Mhammadkhan17/Policy-QA-Bot",
        },
      ],
      material: {
        lambda: 0.92,
        mu: 1.45,
        yieldStress: 0.019,
        hardening: 0.2,
        viscosity: 2.3,
        prestress: 0.01,
        density: 0.94,
      },
      shape: {
        kind: "superellipse",
        rx: 0.072,
        ry: 0.092,
        angle: -0.3,
        exponent: 3.2,
      },
      stateMachine: {
        kind: "hysteresis",
        loadAmplitude: 0.047,
        cycles: 9,
        frequency: 0.19,
        hardening: 0.16,
        dissipation: 0.62,
      },
      telemetry: {
        primaryLabel: "Probe response",
        secondaryLabel: "Retained strain",
        unit: "idx",
        secondaryUnit: "mε",
      },
      placementSeed: 0.417,
    },
    {
      id: asProjectId("cloud-kitchen-erp"),
      title: "Cloud Kitchen ERP",
      subtitle: "Real-time operations for multi-brand kitchens",
      sample: true,
      role: "Product engineering / Realtime",
      summary:
        "A working ERP for dark kitchens that run several brands from one shared inventory. Orders move through a live kitchen display, recipes resolve to ingredient quantities, and public tracking pages stay in sync with the pass.",
      outcome: "12 menu items · 3 brands · 25 ingredients",
      stack: [
        "Vue 3",
        "TypeScript",
        "Socket.IO",
        "PrimeVue",
        "TanStack Query",
        "JSON Server",
      ],
      provenance: "Independent build · Case study",
      details: [
        "Built the Vue 3 operations UI around a Socket.IO order feed with a 30-second polling fallback and full lifecycle timestamps.",
        "Connected recipes to shared inventory so 12 menu items across 3 brands resolve to ingredient-level quantities and stock movements.",
        "Added brand analytics, wastage logging, and customer tracking and portal views fed by the same real-time source.",
      ],
      year: 2026,
      links: [
        {
          label: "Live demo",
          href: "https://erp-kitchen-five.vercel.app/",
        },
        {
          label: "Source",
          href: "https://github.com/Mhammadkhan17/ERP_Kitchen",
        },
      ],
      material: {
        lambda: 1.7,
        mu: 2.6,
        yieldStress: 0.011,
        hardening: 0.09,
        viscosity: 1.1,
        prestress: 0.021,
        density: 1.18,
      },
      shape: {
        kind: "ellipse",
        rx: 0.105,
        ry: 0.074,
        angle: 0.08,
      },
      stateMachine: {
        kind: "hysteresis",
        loadAmplitude: 0.05,
        cycles: 7,
        frequency: 0.24,
        hardening: 0.13,
        dissipation: 0.55,
      },
      telemetry: {
        primaryLabel: "Probe response",
        secondaryLabel: "Residual strain",
        unit: "idx",
        secondaryUnit: "mε",
      },
      placementSeed: 0.732,
    },
    {
      id: asProjectId("todoflow"),
      title: "TodoFlow",
      subtitle: "Tasks, statistics, and document-grounded chat",
      role: "Full-stack engineering / AI tools",
      summary:
        "A production-shaped task manager with JWT auth, filters, statistics, an AI assistant that calls task tools, and per-user RAG over uploaded documents. The same five task tools are exposed through an MCP server.",
      outcome: "69 backend tests · 5 MCP tools",
      stack: [
        "Next.js 16",
        "FastAPI",
        "PostgreSQL",
        "Qdrant",
        "LangChain",
        "MCP",
      ],
      provenance: "Independent build · Source available",
      details: [
        "Built JWT auth with refresh and revoke flows, Argon2id hashing, rate limiting, and a PostgreSQL-only FastAPI backend.",
        "Implemented per-user document ingestion and retrieval with a local ONNX MiniLM model and Qdrant, returning file-name and score sources.",
        "Added a function-calling chat assistant and MCP server over add, list, complete, update, and delete task tools.",
      ],
      year: 2026,
      links: [
        {
          label: "Live demo",
          href: "https://new-todo-app-frontend.vercel.app/",
        },
        {
          label: "Source",
          href: "https://github.com/Mhammadkhan17/Todo_App",
        },
      ],
      material: {
        lambda: 1.1,
        mu: 1.7,
        yieldStress: 0.016,
        hardening: 0.16,
        viscosity: 2,
        prestress: 0.013,
        density: 1,
      },
      shape: {
        kind: "superellipse",
        rx: 0.06,
        ry: 0.08,
        angle: 0.55,
        exponent: 2.7,
      },
      stateMachine: {
        kind: "creep",
        loadAmplitude: 0.038,
        holdSeconds: 3.4,
        creepCompliance: 0.009,
        relaxationTime: 1.9,
        recoveryTime: 3.6,
      },
      telemetry: {
        primaryLabel: "Probe response",
        secondaryLabel: "Residual strain",
        unit: "idx",
        secondaryUnit: "mε",
      },
      placementSeed: 0.281,
    },
    {
      id: asProjectId("computer-lot"),
      title: "Computer-Lot",
      subtitle: "Hybrid B2B and B2C lot liquidation",
      role: "Full-stack engineering / Commerce",
      summary:
        "A liquidation platform for computer lots where checkout creates no payment charge. Orders are fulfilled over WhatsApp Business with a generated deep link, keeping the flow fee-free and outside PCI scope.",
      outcome: "12 migrations · $0 checkout · WhatsApp fulfilment",
      stack: [
        "Next.js 15",
        "FastAPI",
        "Supabase",
        "Postgres",
        "Zustand",
        "Tailwind",
      ],
      provenance: "Independent build · Source available",
      details: [
        "Built the Next.js App Router frontend and FastAPI write layer on Supabase Postgres, with server components for reads and authenticated writes.",
        "Implemented lot pricing, cart persistence, buyer JWT verification, rate limiting, and a WhatsApp checkout handoff.",
        "Authored twelve Supabase migrations, row-level security policies, and a seeded catalogue of ten reference products.",
      ],
      year: 2026,
      links: [
        {
          label: "Live demo",
          href: "https://frontend-lac-psi-20.vercel.app/",
        },
        {
          label: "Source",
          href: "https://github.com/Mhammadkhan17/Computer-Lot",
        },
      ],
      material: {
        lambda: 1.55,
        mu: 2.2,
        yieldStress: 0.0125,
        hardening: 0.11,
        viscosity: 1.3,
        prestress: 0.019,
        density: 1.12,
      },
      shape: {
        kind: "ellipse",
        rx: 0.093,
        ry: 0.058,
        angle: -0.58,
      },
      stateMachine: {
        kind: "hysteresis",
        loadAmplitude: 0.052,
        cycles: 6,
        frequency: 0.21,
        hardening: 0.14,
        dissipation: 0.58,
      },
      telemetry: {
        primaryLabel: "Probe response",
        secondaryLabel: "Residual strain",
        unit: "idx",
        secondaryUnit: "mε",
      },
      placementSeed: 0.594,
    },
    {
      id: asProjectId("humanoid-robotics"),
      title: "Physical AI & Humanoid Robotics",
      subtitle: "AI-native textbook with a selection-aware tutor",
      role: "AI engineering / Documentation",
      summary:
        "A Docusaurus textbook on physical AI with a built-in RAG tutor. Readers can highlight a passage, ask about it, and receive a streamed answer grounded in the book's own content.",
      outcome: "Local embeddings · streamed answers · Urdu RTL",
      stack: [
        "Docusaurus 3.9",
        "React 19",
        "FastAPI",
        "Qdrant",
        "ONNX",
        "OpenRouter",
      ],
      provenance: "Independent build · Live site",
      details: [
        "Built a selection-aware FastAPI chat endpoint that scopes retrieval to the highlighted text and current chapter.",
        "Ran embeddings locally with ONNX MiniLM and Qdrant; only the generation call leaves the machine.",
        "Added incremental MDX ingestion, streamed answers, quiz-driven personalization, and right-to-left Urdu translation.",
      ],
      year: 2026,
      links: [
        {
          label: "Live site",
          href: "https://physical-ai-humanoid-robotics-cours-zeta.vercel.app",
        },
        {
          label: "Source",
          href: "https://github.com/Mhammadkhan17/Physical-AI-Humanoid-Robotics-Course",
        },
      ],
      material: {
        lambda: 0.78,
        mu: 1.15,
        yieldStress: 0.022,
        hardening: 0.22,
        viscosity: 2.7,
        prestress: 0.008,
        density: 0.9,
      },
      shape: {
        kind: "superellipse",
        rx: 0.076,
        ry: 0.098,
        angle: 0.18,
        exponent: 3.7,
      },
      stateMachine: {
        kind: "creep",
        loadAmplitude: 0.035,
        holdSeconds: 2.4,
        creepCompliance: 0.014,
        relaxationTime: 1.2,
        recoveryTime: 3.2,
      },
      telemetry: {
        primaryLabel: "Probe response",
        secondaryLabel: "Residual strain",
        unit: "idx",
        secondaryUnit: "mε",
      },
      placementSeed: 0.86,
    },
    {
      id: asProjectId("resume-builder"),
      title: "Resume Builder",
      subtitle: "Local-first resume editing and export",
      role: "Frontend engineering / Privacy",
      summary:
        "A browser-only resume builder with ten templates, live paper preview, print-to-PDF, DOCX, Markdown, and JSON export, plus 200-step undo. Data stays in local storage; there is no account or backend.",
      outcome: "10 templates · offline-first · no backend",
      stack: [
        "Svelte 5",
        "SvelteKit",
        "TypeScript",
        "Tailwind",
        "Playwright",
        "DOCX",
      ],
      provenance: "Independent build · Local-first",
      details: [
        "Built the editor in Svelte 5 and SvelteKit with drag-and-drop section ordering and a print-accurate paper preview.",
        "Added a command palette, named versions, completeness checks, job-description keyword matching, and PDF and JSON import.",
        "Kept the product local-first: autosave to localStorage, no tracking, and no server-side data path.",
      ],
      year: 2026,
      links: [
        {
          label: "Live demo",
          href: "https://free-resume-builder-orcin.vercel.app/",
        },
        {
          label: "Source",
          href: "https://github.com/Mhammadkhan17/Free-Resume-Builder",
        },
      ],
      material: {
        lambda: 1,
        mu: 1.55,
        yieldStress: 0.017,
        hardening: 0.19,
        viscosity: 2.1,
        prestress: 0.011,
        density: 0.97,
      },
      shape: {
        kind: "ellipse",
        rx: 0.062,
        ry: 0.062,
        angle: 0,
      },
      stateMachine: {
        kind: "hysteresis",
        loadAmplitude: 0.042,
        cycles: 10,
        frequency: 0.18,
        hardening: 0.18,
        dissipation: 0.66,
      },
      telemetry: {
        primaryLabel: "Probe response",
        secondaryLabel: "Residual strain",
        unit: "idx",
        secondaryUnit: "mε",
      },
      placementSeed: 0.049,
    },
  ],
};

function resolveCanvas(): HTMLCanvasElement {
  const element = document.getElementById("specimen");
  if (!(element instanceof HTMLCanvasElement)) {
    throw new Error("RESIDUAL: canvas #specimen was not found.");
  }
  return element;
}

function resolveRoot(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!(element instanceof HTMLElement)) {
    throw new Error(`RESIDUAL: #${id} was not found.`);
  }
  return element;
}

const isBrowser = typeof document !== "undefined";

if (!isBrowser) {
  // Running in a Node.js environment (e.g., Vercel); cannot initialize WebGL.
  console.error("RESIDUAL: cannot initialize in Node.js environment (no document).");
  // Fall through: the canvas will remain hidden and the page will load without the interactive field.
} else {
  try {
    const canvas = resolveCanvas();
    const app = bootApp({
      canvas,
      a11yRoot: resolveRoot("a11y-root"),
      uiRoot: resolveRoot("ui-root"),
      scrollTrack: resolveRoot("scroll-track"),
      manifest: portfolioManifest,
    });
    window.addEventListener(
      "pagehide",
      () => {
        app.dispose();
      },
      { once: true },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "RESIDUAL failed to initialize.";
    const canvas = document.getElementById("specimen");
    if (canvas instanceof HTMLCanvasElement) {
      canvas.hidden = true;
    }
    const uiRoot = document.getElementById("ui-root");
    if (uiRoot instanceof HTMLElement) {
      renderStaticPortfolio(
        uiRoot,
        portfolioManifest,
        `The interactive field could not start: ${message}`,
      );
    }
    console.error(error);
  }
}