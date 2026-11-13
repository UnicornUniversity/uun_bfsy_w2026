export const STORAGE_KEY = "gym-training-uxb-theme";
const IDS = ["lime", "clay", "navy"];

export function themeIdOrDefault(value) {
  return IDS.includes(value) ? value : "lime";
}
