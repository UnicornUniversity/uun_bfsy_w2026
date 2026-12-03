import { createContext, useLayoutEffect, useMemo, useState } from "react";
import {
  applyTheme,
  readStoredRadius,
  readStoredTheme,
  radiusOrDefault,
  themeIdOrDefault,
  writeStoredRadius,
  writeStoredTheme,
} from "./themes.js";

export const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [themeId, setThemeIdState] = useState(() => readStoredTheme(localStorage));
  const [radius, setRadiusState] = useState(() => readStoredRadius(localStorage));

  useLayoutEffect(() => {
    applyTheme(document.documentElement, themeId, radius);
    writeStoredTheme(localStorage, themeId);
    writeStoredRadius(localStorage, radius);
  }, [themeId, radius]);

  const value = useMemo(
    () => ({
      themeId,
      radius,
      setThemeId: (next) => setThemeIdState(themeIdOrDefault(next)),
      setRadius: (next) => setRadiusState(radiusOrDefault(next)),
    }),
    [themeId, radius],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
