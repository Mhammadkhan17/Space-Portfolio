import { describe, expect, test } from "bun:test";
import { portfolioManifest } from "./projects";
import { ManifestError, validateManifest } from "./schema";

describe("portfolio manifest", () => {
  test("validates the manifest", () => {
    const parsed = validateManifest(portfolioManifest);
    expect(parsed.projects).toHaveLength(7);
    expect(new Set(parsed.projects.map((project) => project.id)).size).toBe(7);
    for (const project of parsed.projects) {
      expect(project.caseStudy.approach.length).toBeGreaterThan(0);
      expect(project.caseStudy.result.length).toBeGreaterThan(0);
      expect(project.caseStudy.tradeoffs.length).toBeGreaterThan(0);
    }
  });

  test("rejects an unknown provenance kind", () => {
    const first = portfolioManifest.projects[0]!;
    const invalid = {
      ...portfolioManifest,
      projects: [{ ...first, provenanceKind: "borrowed" }],
    };
    expect(() => validateManifest(invalid)).toThrow(ManifestError);
  });

  test("rejects duplicate project ids", () => {
    const first = portfolioManifest.projects[0]!;
    const invalid = {
      ...portfolioManifest,
      projects: [first, first],
    };
    expect(() => validateManifest(invalid)).toThrow(/duplicate project id/);
  });

  test("rejects a missing case study", () => {
    const first = portfolioManifest.projects[0]!;
    const invalid = {
      ...portfolioManifest,
      projects: [{ ...first, caseStudy: undefined }],
    };
    expect(() => validateManifest(invalid)).toThrow(ManifestError);
  });

  test("keeps every project personal, open source, and complete", () => {
    const parsed = validateManifest(portfolioManifest);
    expect(parsed.projects.every((project) => project.provenanceKind === "personal")).toBe(true);
    expect(parsed.projects.every((project) => project.status === "complete")).toBe(true);
    expect(parsed.projects.every((project) => project.provenance.includes("Open source"))).toBe(true);
  });
});

describe("reading routes", () => {
  test("treats the empty hash as the galaxy", async () => {
    const { isReadingRoute } = await import("../ui/reading");
    expect(isReadingRoute("")).toBe(false);
    expect(isReadingRoute("#/")).toBe(false);
    expect(isReadingRoute("#/work")).toBe(true);
    expect(isReadingRoute("#/work/morent")).toBe(true);
  });
});
