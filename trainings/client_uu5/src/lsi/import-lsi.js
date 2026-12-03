import { useLsi } from "uu5g05";
import cs from "./cs.json";
import en from "./en.json";

function section(dict, path) {
  return path.reduce((value, key) => (value ? value[key] : undefined), dict) || {};
}

export function useAppLsi(path) {
  return useLsi({
    cs: section(cs, path),
    en: section(en, path),
  });
}

export default function importLsi(language) {
  const code = String(language || "cs").toLowerCase();
  const data = code.startsWith("en") ? en : cs;
  return Promise.resolve({ default: data });
}
