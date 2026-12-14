import { asProjectId, type PortfolioManifest } from "./schema";

export const portfolioManifest: PortfolioManifest = {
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
      title: "MoRent",
      subtitle: "Full-stack car rental with Stripe fulfilment",
      role: "Full-stack engineering",
      summary:
        "A two-sided car-rental marketplace with self-hosted auth, Stripe payments, and a booking engine that prevents double-booking at the database level. Owners list vehicles, renters book and pay, and fulfillment runs through signature-verified webhooks.",
      outcome: "MVP deployed · Stripe test-mode demo",
      stack: [
        "Next.js 16",
        "FastAPI",
        "Neon Postgres",
        "Stripe",
        "Better Auth",
        "SSE",
      ],
      provenance: "Team build · CODEMIGOS-6",
      provenanceKind: "team",
      status: "shipped",
      duration: "6 weeks + rebuild",
      industry: "Marketplace",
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
      caseStudy: {
        problem:
          "Peer-to-peer car rental needs trust on both sides: the owner needs to know who is driving, the renter needs payment protection, and neither side can tolerate a double booking. The existing options were a spreadsheet and bank transfer or enterprise fleet software. There was no middle ground for a small marketplace that needed real payments, real authentication, and real availability management.",
        approach: [
          "Built a Next.js 16 frontend over a FastAPI backend with SQLModel, Alembic migrations, and Neon Postgres, rebuilding the original Next.js 14 / Prisma / NextAuth cohort project around the new stack.",
          "Used Stripe Payment Element with signature-verified webhooks and a webhook_events claim table, so retries and duplicate deliveries cannot double-confirm a booking.",
          "Ran Better Auth self-hosted in the frontend and verified JWTs via JWKS in FastAPI. The same account carries distinct customer and owner roles through the flow.",
          "Enforced overlapping-date checks in the database and modeled fleet quantity, so a multi-unit listing only rejects a booking when every unit is held.",
        ],
        result: [
          "The marketplace is deployed and functional: owners list vehicles, renters browse, book, and pay through Stripe, and bookings confirm through webhook fulfillment.",
          "The booking engine prevents double-booking at the database level, and the webhook path is idempotent under retries.",
          "The stack runs on Next.js 16, FastAPI, SQLModel with Alembic, Neon Postgres, Better Auth, and Stripe.",
        ],
        context:
          "MoRent began as the CodeMigos cohort 6 build on Next.js 14, Prisma, and NextAuth. After the cohort I rebuilt it around FastAPI and self-hosted Better Auth while keeping the core two-sided marketplace. I chose the domain because it forces auth, payments, relational constraints, and booking correctness into one project. The trust problem framed the design: in peer-to-peer rental, neither side knows the other, so roles, payment fulfillment, and availability cannot be trusted to the client.",
        tradeoffs: [
          "Stripe Checkout over manual payouts: Stripe keeps card data out of the app and makes fulfillment auditable, at the cost of webhook complexity and processor fees.",
          "Database-level overlap checking over application-level locking: the query is more complex, but two concurrent bookings cannot both succeed.",
          "Server-side pricing over browser quotes: every quote costs a round trip, but the number the renter sees is the number the server charges.",
        ],
        reflection:
          "The hard part was not any single integration; it was making the booking engine correct. The naive check-then-insert flow is subtly wrong under concurrency. Testing that path with simulated concurrent requests was the moment the project felt solid. If I extended it, I would add trip reviews, weekend and weekday pricing rules, and a refund path for contested bookings.",
      },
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
      role: "AI engineering / Retrieval",
      summary:
        "A retrieval-augmented assistant for long-form governance documents. It answers with document, section, version, and effective-date citations, resolves as-of questions against historical versions, and refuses or asks for clarification when evidence is weak.",
      outcome: "Recall@5 0.990 on a 50-question golden set",
      stack: [
        "Next.js 16",
        "FastAPI",
        "LangGraph",
        "Qdrant",
        "Gemini",
        "BM25",
      ],
      provenance: "Personal build · Live demo",
      provenanceKind: "personal",
      status: "live",
      duration: "4 weeks",
      industry: "Governance / AI",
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
      caseStudy: {
        problem:
          "Policy teams need answers that can be defended. A generic retrieval bot that returns a plausible paragraph without a version is a liability. Long-form governance documents change by version and effective date, so the system has to know which version it is answering from and when a question is asking about a historical state.",
        approach: [
          "Built a LangGraph pipeline that validates, rewrites, retrieves, grades, generates structured claims, and verifies citations before returning an answer.",
          "Fused Gemini embeddings with in-memory BM25 via reciprocal rank fusion, then used calibrated dense-score gates to route each question to answer, clarify, or refuse.",
          "Resolved as-of questions against historical versions and required document, section, version, and effective-date citations.",
        ],
        result: [
          "Retrieval reached recall@5 0.990 on a 50-question golden set across 11 policy documents.",
          "The assistant refuses or asks for clarification when evidence is weak instead of guessing.",
          "Answers carry document, section, version, and effective-date citations, including historical as-of queries.",
        ],
        context:
          "This was a personal build to test whether retrieval quality could be measured separately from generation. The evaluation set came first, then the pipeline was shaped around it. The project treats provenance as part of the answer rather than an afterthought, because a policy answer without a version is not actionable.",
        tradeoffs: [
          "Structured claims plus citation verification over free-form answers: more latency and pipeline complexity, but every claim can be traced.",
          "Hybrid dense plus BM25 retrieval over embeddings alone: better recall on exact policy terms, at the cost of maintaining two indexes.",
          "Refusal gates over always answering: some users get a clarification request instead of an answer, but the system avoids confident fabrication.",
        ],
        reflection:
          "The evaluation set changed the design more than any model choice. Once retrieval was measured separately, the gates and citation checks became obvious. If I extended it, I would add answer-level regression tests for version changes and a reviewer workflow for disputed citations.",
      },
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
      role: "Product engineering / Realtime",
      summary:
        "A working ERP for dark kitchens that run several brands from one shared inventory. Orders move through a live kitchen display, recipes resolve to ingredient quantities, and public tracking pages stay in sync with the pass.",
      outcome: "5 real-time modules · 3 brands · 25 ingredients",
      stack: [
        "Vue 3",
        "TypeScript",
        "Socket.IO",
        "PrimeVue",
        "TanStack Query",
        "JSON Server",
      ],
      provenance: "Confidential client · Cloud kitchen operator",
      provenanceKind: "client",
      status: "in-progress",
      duration: "Ongoing",
      industry: "Operations",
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
      caseStudy: {
        problem:
          "A cloud kitchen is a shared production line wearing several brand costumes: one team of cooks, one set of ingredient bins, one dispatch window, but multiple menus, brand identities, and delivery channels funneling tickets into the same pass. Generic tooling breaks because orders, stock, and brand reporting all need one source of truth.",
        approach: [
          "Built a Vue 3 operations UI around a Socket.IO order feed with a 30-second polling fallback and full lifecycle timestamps.",
          "Implemented a Kanban kitchen display for Pending to Preparing to Ready to Dispatched, with item breakdown, brand, source channel, and prep timers.",
          "Connected recipes to shared inventory so 12 menu items across 3 brands resolve to ingredient-level quantities and stock movements.",
          "Added brand analytics, wastage logging, and public tracking and customer portal views fed by the same real-time source.",
        ],
        result: [
          "Five modules are wired by one live feed: kitchen display, inventory, recipes, analytics, and customer tracking.",
          "Stock is tracked at kitchen level, and every dish resolves to ingredient quantities so sales can be tied back to consumption.",
          "The client socket is reference-counted and reconnects with exponential backoff, so navigating between modules does not kill the feed.",
        ],
        context:
          "Orders arrive from several delivery channels and need one place to be seen, prioritized, and moved along. Ingredients are shared across brands, so stock must be tracked at kitchen level, not per menu. Recipes are the contract between menu and inventory. The system runs on a JSON Server mock backend with no authentication: it is a complete working demonstration of the domain, not a production deployment.",
        tradeoffs: [
          "Socket.IO push over polling: a kitchen display cannot afford three-second stale tickets during a rush, at the cost of socket lifecycle and cache-patching complexity.",
          "Recipe-linked inventory over separate stock counting: selling a burger decrements bun, patty, and cheese automatically, but recipes must be maintained accurately or inventory drifts.",
          "Mock backend over premature productionization: JSON Server proved the real-time domain quickly, but the production path still needs PostgreSQL, atomic status transitions, role auth, validation, and pagination.",
        ],
        reflection:
          "The trickiest piece was the reference-counted socket singleton. Early versions disconnected whenever any consumer unmounted, so navigating from the kitchen display to analytics killed the feed underneath. Counting consumers fixed a class of bugs that looked like flakiness but were lifecycle errors. The next step is the production path, not more mock features.",
      },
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
      provenance: "Personal build · Live",
      provenanceKind: "personal",
      status: "live",
      duration: "5 weeks",
      industry: "Productivity",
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
      caseStudy: {
        problem:
          "Most task managers are databases with a UI. You add tasks, check them off, and the tool's job is done. But managing work also means prioritizing, connecting related items, and pulling context from documents. Tasks live in one tool, documents in another, and an AI assistant in a third, so context gets copied by hand between systems.",
        approach: [
          "Built JWT auth with refresh and revoke flows, Argon2id hashing, rate limiting, and a PostgreSQL-only FastAPI backend.",
          "Implemented per-user document ingestion and retrieval with a local ONNX MiniLM model and Qdrant, returning file-name and score sources.",
          "Added a function-calling chat assistant and an MCP server over add, list, complete, update, and delete task tools.",
        ],
        result: [
          "The task manager is AI-native as a layer: RAG answers cite the user's documents, chat can query task data, and external MCP agents can operate on the same tasks.",
          "The core task database stays a task database; the AI layer reads from it rather than replacing it.",
          "69 backend tests cover the auth, task, retrieval, and tool paths.",
        ],
        context:
          "TodoFlow started from a frustration: every tool for tasks, documents, and AI chat was a separate silo. The goal was to prove that a traditional CRUD application could gain real AI capabilities by adding retrieval, embeddings, and an agent-facing protocol alongside the existing task database, not by rewriting the core.",
        tradeoffs: [
          "FastAPI plus Next.js over a single Next.js app: the AI pipeline lives in Python where the ML ecosystem is, at the cost of two services and a CORS boundary.",
          "Qdrant plus local ONNX embeddings over hosted embeddings: retrieval stays free and offline-capable, but MiniLM is less precise than larger hosted models.",
          "MCP over a custom agent API: compatibility with Claude Desktop and other MCP clients comes for free, at the cost of learning a newer protocol.",
        ],
        reflection:
          "The surprising part was how much of the work was plumbing: chunking, embedding, cache invalidation on edits and deletes, versus the AI call itself. The RAG chain is short; making it reliable across the document lifecycle was the real work. If I extended it, I would add streaming retrieval, hybrid BM25 plus vector search, and a background re-indexing job.",
      },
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
      outcome: "12 migrations · 0% platform fees · WhatsApp fulfilment",
      stack: [
        "Next.js 15",
        "FastAPI",
        "Supabase",
        "Postgres",
        "Zustand",
        "Tailwind",
      ],
      provenance: "Confidential client · Liquidation startup",
      provenanceKind: "client",
      status: "shipped",
      duration: "8 weeks",
      industry: "E-Commerce",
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
      caseStudy: {
        problem:
          "Computer liquidation is a high-volume, low-margin business. Lots of returned, refurbished, or end-of-life hardware need to move quickly, sometimes to a business buying fifty units and sometimes to a consumer buying one. Existing marketplaces take 10 to 15 percent per transaction, which on thin margins is the difference between profit and loss.",
        approach: [
          "Built the Next.js 15 frontend and FastAPI write layer on Supabase Postgres, with server components for reads and authenticated writes.",
          "Implemented reservation-based checkout: stock is soft-reserved at checkout entry with a timeout, and the reservation is atomic at the database level so concurrent buyers cannot oversell.",
          "Kept one product catalog and branched only the pricing logic: bulk tiers and purchase orders for B2B, single-unit checkout for B2C.",
          "Integrated WhatsApp Business for fulfillment; the platform coordinates the order and lets the parties settle directly, keeping checkout fee-free and outside PCI scope.",
        ],
        result: [
          "The platform operates at zero percent platform transaction fees, which is the entire value proposition.",
          "Atomic checkout handles concurrent purchases without overselling, and one catalog serves both B2B and B2C flows.",
          "Twelve Supabase migrations and row-level security policies back the catalogue and write path.",
        ],
        context:
          "Computer-Lot came from a conversation with a liquidator paying thousands per month in marketplace fees. On thin margins, a percentage per transaction is not a cost; it is the business. They needed their own channel, not a better marketplace. Inventory arrives in pallets but sells both ways, so the system had to treat a lot as splittable inventory without overselling it across both channels.",
        tradeoffs: [
          "Reservation-based checkout over cart locks: abandoned carts do not starve inventory, but a buyer can lose an item if their reservation expires.",
          "One catalog with branching pricing over two catalogs: pricing code is slightly more complex, but product data stays unified.",
          "WhatsApp coordination over integrated payments: this removes fees and settlement delays, but also removes escrow and buyer protection. It works for a liquidator with existing relationships, not anonymous buyers.",
        ],
        reflection:
          "The interesting problem was atomic checkout. Checking stock and then decrementing oversells under concurrency. Moving the check-and-reserve into one atomic database operation with a timeout made it correct without distributed locks. If I extended it, I would add optional Stripe buyer protection, lot photography and grading tiers, and a credit system for repeat B2B buyers.",
      },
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
      provenance: "Personal / educational · Live",
      provenanceKind: "personal",
      status: "live",
      duration: "Ongoing",
      industry: "AI / Education",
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
      caseStudy: {
        problem:
          "Learning physical AI and humanoid robotics means reading dense technical material: ROS 2 nodes, URDF models, Gazebo physics, Isaac Sim, Nav2 path planning. A static textbook can present the content, but it cannot answer what a passage means in context when a reader gets stuck. Generic AI tutors answer from general knowledge, not from the textbook, and they do not know which chapter the reader is in.",
        approach: [
          "Built a Docusaurus textbook with 12 MDX chapters across 4 modules and a FastAPI backend for a selection-aware RAG tutor.",
          "Scoped retrieval to the current chapter with a chapter_id filter, and used the highlighted passage to anchor the query.",
          "Ran embeddings locally with ONNX MiniLM and Qdrant; only the generation call leaves the machine.",
          "Added incremental MDX ingestion, streamed answers, quiz-driven personalization, and right-to-left Urdu translation.",
        ],
        result: [
          "Readers can highlight a passage, ask about it, and get a streamed answer grounded in the book's own content.",
          "The only remote call in the answer path is the LLM; retrieval and embeddings are local.",
          "Seven backend tests and vitest/jsdom frontend suites run without real credentials or a live Qdrant.",
        ],
        context:
          "This project treats the textbook as the source of truth. The reader's highlighted text is an unambiguous signal of intent that a typed question alone cannot match. The design challenge was keeping answers grounded in the current chapter without making cross-chapter questions impossible.",
        tradeoffs: [
          "Chapter-scoped retrieval over global search: answers stay pedagogically grounded, but cross-chapter questions get weaker answers.",
          "Local ONNX embeddings over an embedding API: no per-call cost, rate limits, or network dependency, but 384-dim MiniLM retrieves less precisely than larger hosted models.",
          "Docusaurus plus FastAPI over a custom Next.js app: MDX, sidebar navigation, search, and a static build come for free, at the cost of a two-process deployment.",
        ],
        reflection:
          "Selection-aware retrieval solves a real problem generic chatbots do not: the highlighted text is an unambiguous signal of intent. What does this mean is useless without context; the same question plus a highlighted URDF snippet is precise. If I extended it, I would add cross-chapter retrieval as an explicit mode, citation links that scroll to the source paragraph, and spaced-repetition flashcards.",
      },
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
      provenance: "Personal build · Live demo",
      provenanceKind: "personal",
      status: "live",
      duration: "3 weeks",
      industry: "Career tools",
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
      caseStudy: {
        problem:
          "Most resume builders are account-first and upload personal data. Users who want a quick, private edit have to create an account, hand over a document full of personal information, and hope the export looks right. The product also has to produce a clean PDF without a backend.",
        approach: [
          "Built the editor in Svelte 5 and SvelteKit with drag-and-drop section ordering and a print-accurate paper preview.",
          "Added ten templates, a command palette, named versions, completeness checks, job-description keyword matching, and PDF and JSON import.",
          "Kept the product local-first: autosave to localStorage, no tracking, and no server-side data path.",
        ],
        result: [
          "Users can edit, preview, and export a resume without creating an account or sending personal data to a backend.",
          "The builder supports print-to-PDF, DOCX, Markdown, and JSON export, plus 200-step undo.",
          "The product is offline-capable after load because there is no backend dependency.",
        ],
        context:
          "This was a deliberate local-first build. Most resume tools treat the account and the cloud as defaults; this one treats the browser as the product. That constraint keeps privacy simple and makes the export path the main engineering problem.",
        tradeoffs: [
          "Local-first over cloud sync: no account, no backend, and no data leaving the browser, but no cross-device sync or collaboration.",
          "Print-accurate preview over a generic HTML preview: users see what they will export, at the cost of more CSS and layout work.",
          "Ten templates over a template marketplace: a focused set is easier to keep print-correct, but it will not fit every taste.",
        ],
        reflection:
          "The hard part was making the preview match the export across browsers. Once the paper model was fixed, the features were mostly composition. If I extended it, I would add optional encrypted sync and a real accessibility audit of the editor.",
      },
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
