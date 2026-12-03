import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getSettings } from "../api.js";
import { useI18n } from "../i18n.jsx";
import { useTheme } from "../theme/use-theme.js";

export const DEFAULT_SETTINGS = {
  themeId: "lime",
  radius: "round",
  defaultRoom: "",
  defaultCapacity: 12,
  passesEnabled: true,
  appTitle: "",
  weekTemplate: { name: "", room: "", durationMin: 60, slots: [] },
};

export function visibleTitle(settings, t) {
  const custom = settings && typeof settings.appTitle === "string" ? settings.appTitle.trim() : "";
  return custom || t("app.title");
}

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const { setThemeId, setRadius } = useTheme();
  const { locale, t } = useI18n();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const apply = useCallback(
    (next) => {
      setSettings(next);
      setThemeId(next.themeId);
      setRadius(next.radius);
    },
    [setThemeId, setRadius],
  );

  useEffect(() => {
    document.title = visibleTitle(settings, t);
  }, [settings, locale, t]);

  useEffect(() => {
    let cancelled = false;
    getSettings()
      .then((next) => {
        if (!cancelled) apply(next);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [apply]);

  const value = useMemo(() => ({ settings, apply }), [settings, apply]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const value = useContext(SettingsContext);
  if (!value) throw new Error("useSettings must be used inside SettingsProvider.");
  return value;
}
