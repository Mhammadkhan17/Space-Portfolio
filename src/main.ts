import { bootApp, type AppHandle } from "./app/boot";
import { renderStaticPortfolio } from "./app/fallback";
import { portfolioManifest } from "./content/projects";
import { installReadingLayer, isReadingRoute } from "./ui/reading";

function resolveCanvas(): HTMLCanvasElement {
  const element = document.getElementById("specimen");
  if (!(element instanceof HTMLCanvasElement)) {
    throw new Error("DEAIDEV Lab: canvas #specimen was not found.");
  }
  return element;
}

function resolveRoot(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!(element instanceof HTMLElement)) {
    throw new Error(`DEAIDEV Lab: #${id} was not found.`);
  }
  return element;
}

const isBrowser = typeof document !== "undefined";

if (!isBrowser) {
  console.error("DEAIDEV Lab: cannot initialize in a Node.js environment (no document).");
} else {
  const readingRoot = resolveRoot("reading-root");
  let app: AppHandle | null = null;

  installReadingLayer({
    root: readingRoot,
    manifest: portfolioManifest,
    onRouteChange: (isReading) => {
      app?.setPaused(isReading);
    },
  });

  try {
    const canvas = resolveCanvas();
    app = bootApp({
      canvas,
      a11yRoot: resolveRoot("a11y-root"),
      uiRoot: resolveRoot("ui-root"),
      scrollTrack: resolveRoot("scroll-track"),
      manifest: portfolioManifest,
    });

    if (isReadingRoute(window.location.hash)) {
      app.setPaused(true);
    }

    window.addEventListener(
      "pagehide",
      () => {
        app?.dispose();
      },
      { once: true },
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "DEAIDEV Lab failed to initialize.";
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
