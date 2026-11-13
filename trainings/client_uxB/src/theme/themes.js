export const STORAGE_KEY = "gym-training-uxb-theme";
const IDS = ["lime", "clay", "navy"];

export function themeIdOrDefault(value) {
  return IDS.includes(value) ? value : "lime";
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
