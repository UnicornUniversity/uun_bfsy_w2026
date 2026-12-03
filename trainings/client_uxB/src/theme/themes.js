export const STORAGE_KEY = "gym-training-uxb-theme";
export const RADIUS_KEY = "gym-training-uxb-radius";

export const RADII = {
  none: "0",
  slight: "0.25rem",
  soft: "0.5rem",
  round: "1rem",
};

function rgb(hex) {
  const value = hex.replace("#", "");
  return (
    parseInt(value.slice(0, 2), 16) +
    ", " +
    parseInt(value.slice(2, 4), 16) +
    ", " +
    parseInt(value.slice(4, 6), 16)
  );
}

function palette(id, on, page, ink, muted, surface, border, primary, hover, active, onPrimary, link) {
  return { id, on, page, ink, muted, surface, border, primary, hover, active, onPrimary, link };
}

export const PALETTES = [
  palette("lime", "dark", "#e4efe4", "#17211a", "#5c675e", "#ffffff", "#d5e0d4", "#d6f25c", "#c4e24a", "#b0cc38", "#1c2b08", "#1e5c32"),
  palette("clay", "light", "#f6efe6", "#2a2118", "#6e6256", "#fffaf5", "#e4d5c4", "#c46a12", "#a85a0f", "#8c4b0c", "#ffffff", "#c46a12"),
  palette("navy", "light", "#e8eef6", "#142033", "#5a6a80", "#ffffff", "#d0d9e6", "#1d4e89", "#184274", "#14365f", "#ffffff", "#1d4e89"),
  palette("forest", "light", "#e7f2ea", "#14261c", "#4e6558", "#ffffff", "#c9ddd0", "#1f7a4d", "#196640", "#145233", "#ffffff", "#1f7a4d"),
  palette("ocean", "light", "#e6f3f4", "#123036", "#4d656b", "#ffffff", "#c5dce0", "#0e7490", "#0c637a", "#0a5266", "#ffffff", "#0e7490"),
  palette("lagoon", "light", "#e5f6f4", "#12332e", "#4d6b64", "#ffffff", "#c3e0da", "#0f766e", "#0c615b", "#0a4f4a", "#ffffff", "#0f766e"),
  palette("sky", "light", "#e8f1fb", "#15283d", "#55687f", "#ffffff", "#cddcf0", "#2563eb", "#1d4fd0", "#1842ad", "#ffffff", "#2563eb"),
  palette("berry", "light", "#f6eaf3", "#311628", "#6d5164", "#ffffff", "#e4cfe0", "#9d174d", "#831343", "#6b1037", "#ffffff", "#9d174d"),
  palette("grape", "light", "#f1eef8", "#24183a", "#64597a", "#ffffff", "#ddd6ee", "#6d28d9", "#5b21b6", "#4c1d95", "#ffffff", "#6d28d9"),
  palette("rose", "light", "#fbeeee", "#3a1c1c", "#7a5c5c", "#ffffff", "#f0d4d4", "#e11d48", "#be123c", "#9f1239", "#ffffff", "#be123c"),
  palette("coral", "light", "#fbf1ea", "#3a2418", "#7a6456", "#ffffff", "#f0ddd0", "#ea580c", "#c2410c", "#9a3412", "#ffffff", "#c2410c"),
  palette("sand", "light", "#f7f1e6", "#2c2618", "#6e6756", "#fffdf8", "#e6dcc8", "#a16207", "#854d0e", "#713f12", "#ffffff", "#854d0e"),
  palette("moss", "light", "#eef2e4", "#1e2914", "#5c674e", "#ffffff", "#d5dfc4", "#4d7c0f", "#3f6212", "#365314", "#ffffff", "#3f6212"),
  palette("slate", "light", "#eef1f4", "#1c2430", "#5c6775", "#ffffff", "#d5dbe3", "#334155", "#1e293b", "#0f172a", "#ffffff", "#334155"),
  palette("wine", "light", "#f6ecee", "#2e161c", "#73555c", "#ffffff", "#ead6db", "#9f1239", "#881337", "#6b102e", "#ffffff", "#9f1239"),
  palette("ink", "light", "#eceff3", "#121418", "#5a616b", "#ffffff", "#d5d8de", "#111827", "#1f2937", "#030712", "#ffffff", "#1f2937"),
  palette("gold", "dark", "#f8f4e8", "#2a230c", "#6e6548", "#fffdf8", "#e7dcb8", "#e8c547", "#d4b03a", "#b8962c", "#2a230c", "#8a6d12"),
  palette("mint", "dark", "#e7f6ef", "#10281c", "#4d6b5c", "#ffffff", "#c6e4d4", "#b6f2c8", "#9ae6b0", "#7dcca0", "#10281c", "#1f7a4d"),
];

const BY_ID = new Map(PALETTES.map((item) => [item.id, item]));

export function paletteById(value) {
  return BY_ID.get(value) || PALETTES[0];
}

export function themeIdOrDefault(value) {
  return BY_ID.has(value) ? value : "lime";
}

export function radiusOrDefault(value) {
  return Object.prototype.hasOwnProperty.call(RADII, value) ? value : "round";
}

export function readStoredTheme(storage) {
  try {
    return themeIdOrDefault(storage.getItem(STORAGE_KEY));
  } catch {
    return themeIdOrDefault(null);
  }
}

export function writeStoredTheme(storage, themeId) {
  const id = themeIdOrDefault(themeId);
  try {
    storage.setItem(STORAGE_KEY, id);
  } catch {
    // ignore quota / privacy errors
  }
  return id;
}

export function readStoredRadius(storage) {
  try {
    return radiusOrDefault(storage.getItem(RADIUS_KEY));
  } catch {
    return radiusOrDefault(null);
  }
}

export function writeStoredRadius(storage, radius) {
  const id = radiusOrDefault(radius);
  try {
    storage.setItem(RADIUS_KEY, id);
  } catch {
    // ignore quota / privacy errors
  }
  return id;
}

export function applyTheme(root, themeId, radius) {
  const palette = paletteById(themeId);
  const radiusId = radiusOrDefault(radius);
  root.dataset.theme = palette.id;
  root.dataset.on = palette.on;
  root.style.setProperty("--uxb-radius", RADII[radiusId]);
  root.style.setProperty("--uxb-page", palette.page);
  root.style.setProperty("--uxb-ink", palette.ink);
  root.style.setProperty("--uxb-muted", palette.muted);
  root.style.setProperty("--uxb-surface", palette.surface);
  root.style.setProperty("--uxb-border", palette.border);
  root.style.setProperty("--uxb-primary", palette.primary);
  root.style.setProperty("--uxb-primary-hover", palette.hover);
  root.style.setProperty("--uxb-primary-active", palette.active);
  root.style.setProperty("--uxb-on-primary", palette.onPrimary);
  root.style.setProperty("--uxb-link", palette.link);
  root.style.setProperty("--uxb-primary-rgb", rgb(palette.primary));
  root.style.setProperty("--uxb-ink-rgb", rgb(palette.ink));
  root.style.setProperty("--uxb-page-rgb", rgb(palette.page));
  root.style.setProperty("--uxb-link-rgb", rgb(palette.link));
  return { themeId: palette.id, radius: radiusId };
}
