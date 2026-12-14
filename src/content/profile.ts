export interface ProfilePrinciple {
  readonly title: string;
  readonly body: string;
}

export interface Profile {
  readonly name: string;
  readonly brand: string;
  readonly lab: string;
  readonly role: string;
  readonly positioning: string;
  readonly summary: string;
  readonly email: string;
  readonly github: string;
  readonly linkedin: string;
  readonly livePortfolio: string;
  readonly principles: readonly ProfilePrinciple[];
  readonly tools: readonly {
    readonly label: string;
    readonly value: string;
  }[];
}

export const profile: Profile = {
  name: "Hammad Khan",
  brand: "DEAIDEV",
  lab: "Lab",
  role: "Solo full-stack developer",
  positioning: "I build the product you've been planning.",
  summary:
    "Solo full-stack development for founders who need a working product, not another planning document. I take early-stage products from idea to deploy and care about the person who inherits the code.",
  email: "mhammadkhan740@gmail.com",
  github: "https://github.com/Mhammadkhan17",
  linkedin: "https://www.linkedin.com/in/hammad-khan-32b7972b7",
  livePortfolio: "https://de-ai-dev-portfolio.vercel.app/",
  principles: [
    {
      title: "Most MVPs are over-built.",
      body: "The best version of your product is version 1.1, not version 1.0. Ship the smallest thing that solves the real problem, then iterate on what users actually do.",
    },
    {
      title: "Every line of code is for the person who inherits it.",
      body: "Clear naming, simple abstractions, and documentation that explains the why. I think about the developer who joins six months from now and needs to understand the file without asking me.",
    },
    {
      title: "The best technical decision is usually the boring one.",
      body: "A well-chosen database index will outlast a shiny framework. I reach for proven tools and patterns, not whatever is trending.",
    },
    {
      title: "I am honest about tradeoffs.",
      body: "Every technical decision is a tradeoff. I will tell you what I recommend, why, and what we are giving up. You make the final call — it is your product.",
    },
  ],
  tools: [
    { label: "Frontend", value: "React, Next.js, TypeScript, Tailwind CSS" },
    { label: "Backend", value: "Node.js, PostgreSQL, FastAPI, REST APIs" },
    { label: "AI", value: "RAG pipelines, Qdrant, ONNX" },
    { label: "Delivery", value: "Vercel, Git" },
  ],
};
