import { Dropdown } from "react-bootstrap";
import { useI18n } from "../i18n.jsx";
import { useTheme } from "../theme/use-theme.js";

const IDS = ["lime", "clay", "navy"];

export function ThemeSwitch() {
  const { t } = useI18n();
  const { themeId, setThemeId } = useTheme();
  return (
    <Dropdown>
      <Dropdown.Toggle variant="outline-secondary" id="theme-switch" title={t("theme.label")}>
        {t("theme." + themeId)}
      </Dropdown.Toggle>
      <Dropdown.Menu>
        {IDS.map((id) => (
          <Dropdown.Item key={id} active={id === themeId} onClick={() => setThemeId(id)}>
            {t("theme." + id)}
          </Dropdown.Item>
        ))}
      </Dropdown.Menu>
    </Dropdown>
  );
}
