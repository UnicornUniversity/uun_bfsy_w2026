import { createContext, useEffect, useMemo, useState } from "react";
import { readStoredTheme, themeIdOrDefault, writeStoredTheme } from "./themes.js";

export const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [themeId, setThemeIdState] = useState(() => readStoredTheme(localStorage));

  useEffect(() => {
    document.documentElement.dataset.theme = themeId;
    writeStoredTheme(localStorage, themeId);
  }, [themeId]);

  const value = useMemo(
    () => ({
      themeId,
      setThemeId: (next) => setThemeIdState(themeIdOrDefault(next)),
    }),
    [themeId],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
