export function resolveOpenableHref(href: string): string | null {
  const trimmed = href.trim();
  if (trimmed.length === 0 || trimmed.startsWith("#")) {
    return null;
  }
  try {
    const url = new URL(trimmed, window.location.href);
    if (
      url.protocol !== "http:" &&
      url.protocol !== "https:" &&
      url.protocol !== "mailto:"
    ) {
      return null;
    }
    return url.href;
  } catch {
    return null;
  }
}

export function openExternalHref(href: string): boolean {
  const resolved = resolveOpenableHref(href);
  if (resolved === null) {
    return false;
  }
  const anchor = document.createElement("a");
  anchor.href = resolved;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  anchor.style.display = "none";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  return true;
}
