import { createContext, useEffect, useMemo, useState } from "react";
import { STORAGE_KEY, themeIdOrDefault } from "./themes.js";

export const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [themeId, setThemeId] = useState(() => themeIdOrDefault(localStorage.getItem(STORAGE_KEY)));

  useEffect(() => {
    document.documentElement.dataset.theme = themeId;
    localStorage.setItem(STORAGE_KEY, themeId);
  }, [themeId]);

  const value = useMemo(() => ({ themeId, setThemeId }), [themeId]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
