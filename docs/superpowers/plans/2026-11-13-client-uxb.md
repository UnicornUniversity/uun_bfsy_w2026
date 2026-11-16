# client_uxB Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Postavit `trainings/client_uxB` se stejnými obrazovkami jako `client_ux`, vykreslenými React Bootstrapem, se třemi tématy a s načítáním, které při reloadu nechá starý seznam na místě.

**Architecture:** Vite na portu 5177 proxyuje `/api` na stávající server. Bootstrap CSS se načte jednou a `themes.css` přepíše jeho proměnné i barvy, které má knihovna zapsané natvrdo. Seznamy drží kontext `{ state, data, error, handlerMap }` a `AsyncRegion` z toho skládá pending, chybu, nebo starý seznam. Pohledy server nevolají.

**Tech Stack:** Vite 6.3, React 19.1, ReactDOM 19.1, Bootstrap 5.3.8, React Bootstrap 2.10, node:test.

**Spec:** `docs/superpowers/specs/2026-11-12-client-uxb-design.md`

## Global Constraints

- Hostitel je Vite. Dev server poslouchá na portu `5177` se `strictPort`. `/api` se proxyuje na `http://127.0.0.1:4080`.
- Závislosti jsou `bootstrap` `^5.3.8`, `react-bootstrap` `^2.10.10`, `react` a `react-dom` `^19.1.0`. Sass pipeline není.
- Instalace jde přes `npx uu-safe-install`. Příkaz `npm install`, `npm ci` a `npm update` se nespouští.
- Funkce a věty se převezmou z `client_ux`. Pravidla, kdo které tlačítko vidí, se nemění.
- Pohled na server nesahá. Načtení a změny jdou přes handler v provideru.
- Kontext seznamu nese `state` (`pending`, `error`, `ready`), `data`, `error` a `handlerMap`. `data` začíná jako `null`. Prázdné pole je hotový výsledek.
- `state` mění jen načtení toho seznamu. Chyba akce nebo formuláře jde do toastu. Modal při takové chybě zůstane otevřený.
- Téma je atribut `data-theme` na `<html>`. `localStorage` klíč je `gym-training-uxb-theme`. Výchozí je `lime`.
- Jeden soubor obsahuje jeden komponent. `view.jsx` jen skládá ostatní soubory a drží otevření modalů.
- `trainings/client`, `client_ux`, `client_bootstrap`, `client_uu5` a server se nemění.
- Docházka v `client_ux` volá `listParticipations` a `deleteParticipation`. Handlery se jmenují `loadParticipations` a `removeParticipation`. `loadRoster` a `setAttendance` z uu5 se nepřenášejí.
- Adresář projektu není git repozitář. Commit krok spusť jen když `git rev-parse --is-inside-work-tree` vypíše `true`. Jinak krok přeskoč a pokračuj.

---

### Task 1: Kostra Vite a závislosti

**Files:**
- Create: `trainings/client_uxB/package.json`
- Create: `trainings/client_uxB/.npmrc`
- Create: `trainings/client_uxB/.gitignore`
- Create: `trainings/client_uxB/index.html`
- Create: `trainings/client_uxB/vite.config.js`
- Create: `trainings/client_uxB/src/main.jsx`
- Create: `trainings/client_uxB/src/app.jsx`
- Test: `trainings/client_uxB/test/package.test.js`

**Interfaces:**
- Consumes: nic
- Produces: balíček `gym-training-client-uxb`, skript `dev` na portu 5177, skript `test` přes `node --test`, `App` vrací text `Rozvrh`

- [ ] **Step 1: Write the failing test**

Vytvoř `trainings/client_uxB/test/package.test.js`:

```js
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

test("uxb client pins bootstrap and react 19 and skips sass", () => {
  assert.equal(pkg.name, "gym-training-client-uxb");
  assert.equal(pkg.dependencies.react, "^19.1.0");
  assert.equal(pkg.dependencies["react-dom"], "^19.1.0");
  assert.equal(pkg.dependencies.bootstrap, "^5.3.8");
  assert.equal(pkg.dependencies["react-bootstrap"], "^2.10.10");
  assert.equal(pkg.scripts.test, "node --test test/*.test.js");
  const names = Object.keys(pkg.dependencies).concat(Object.keys(pkg.devDependencies || {}));
  assert.equal(names.some((name) => name === "sass" || name.startsWith("sass-")), false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test trainings/client_uxB/test/package.test.js`
Expected: FAIL, `package.json` chybí.

- [ ] **Step 3: Write the package and the Vite shell**

`trainings/client_uxB/.npmrc`:

```
ignore-scripts=true
```

`trainings/client_uxB/.gitignore`:

```
node_modules
dist
```

`trainings/client_uxB/package.json`:

```json
{
  "name": "gym-training-client-uxb",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "test": "node --test test/*.test.js"
  },
  "dependencies": {
    "bootstrap": "^5.3.8",
    "react": "^19.1.0",
    "react-bootstrap": "^2.10.10",
    "react-dom": "^19.1.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.7.0",
    "vite": "^6.3.5"
  }
}
```

`trainings/client_uxB/vite.config.js`:

```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5177,
    strictPort: true,
    proxy: {
      "/api": "http://127.0.0.1:4080",
    },
  },
});
```

`trainings/client_uxB/index.html`:

```html
<!doctype html>
<html lang="cs">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Rozvrh</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

`trainings/client_uxB/src/main.jsx`:

```jsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app.jsx";
import "bootstrap/dist/css/bootstrap.min.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

`trainings/client_uxB/src/app.jsx`:

```jsx
export function App() {
  return <main className="container py-4">Rozvrh</main>;
}
```

Pak ze `trainings/client_uxB` spusť `npx uu-safe-install`.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test trainings/client_uxB/test/package.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add trainings/client_uxB/package.json trainings/client_uxB/package-lock.json trainings/client_uxB/.npmrc trainings/client_uxB/.gitignore trainings/client_uxB/index.html trainings/client_uxB/vite.config.js trainings/client_uxB/src/main.jsx trainings/client_uxB/src/app.jsx trainings/client_uxB/test/package.test.js
git commit -m "Scaffold the Bootstrap schedule client."
```

### Task 2: Tři témata a most k Bootstrapu

**Files:**
- Create: `trainings/client_uxB/src/theme/themes.js`
- Create: `trainings/client_uxB/src/theme/themes.css`
- Create: `trainings/client_uxB/src/theme/provider.jsx`
- Create: `trainings/client_uxB/src/theme/use-theme.js`
- Modify: `trainings/client_uxB/src/main.jsx`
- Test: `trainings/client_uxB/test/theme.test.js`

**Interfaces:**
- Consumes: nic
- Produces: `themeIdOrDefault(value)` vrací `lime`, `clay` nebo `navy`. `STORAGE_KEY` je `gym-training-uxb-theme`. `ThemeProvider` nastaví `document.documentElement.dataset.theme` a uloží id. `useTheme()` vrací `{ themeId, setThemeId }`.

- [ ] **Step 1: Write the failing test**

`trainings/client_uxB/test/theme.test.js`:

```js
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { STORAGE_KEY, themeIdOrDefault } from "../src/theme/themes.js";

test("unknown theme falls back to lime", () => {
  assert.equal(themeIdOrDefault(null), "lime");
  assert.equal(themeIdOrDefault("nope"), "lime");
  assert.equal(themeIdOrDefault("clay"), "clay");
  assert.equal(themeIdOrDefault("navy"), "navy");
  assert.equal(STORAGE_KEY, "gym-training-uxb-theme");
});

test("theme css defines the three palettes and the button bridge", () => {
  const css = readFileSync(new URL("../src/theme/themes.css", import.meta.url), "utf8");
  for (const id of ["lime", "clay", "navy"]) {
    assert.equal(css.includes('[data-theme="' + id + '"]'), true);
  }
  assert.equal(css.includes("--uxb-primary: #d6f25c"), true);
  assert.equal(css.includes("--uxb-primary: #c46a12"), true);
  assert.equal(css.includes("--uxb-primary: #1d4e89"), true);
  assert.equal(css.includes("--uxb-on-primary: #1c2b08"), true);
  assert.equal(css.includes("--bs-border-radius: var(--uxb-radius)"), true);
  assert.equal(css.includes(".btn-primary"), true);
  assert.equal(css.includes("--bs-btn-bg: var(--uxb-primary)"), true);
  assert.equal(css.includes("--bs-card-bg: var(--uxb-surface)"), true);
  assert.equal(css.includes("stroke='%231c2b08'"), true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test trainings/client_uxB/test/theme.test.js`
Expected: FAIL na importu `themes.js`.

- [ ] **Step 3: Write the theme module and the stylesheet**

`trainings/client_uxB/src/theme/themes.js`:

```js
export const STORAGE_KEY = "gym-training-uxb-theme";
const IDS = ["lime", "clay", "navy"];

export function themeIdOrDefault(value) {
  return IDS.includes(value) ? value : "lime";
}
```

`trainings/client_uxB/src/theme/themes.css`:

```css
:root {
  --uxb-navbar-height: 0px;
  --uxb-daynav-height: 0px;
}

[data-theme="lime"] {
  --uxb-page: #e4efe4;
  --uxb-ink: #17211a;
  --uxb-muted: #5c675e;
  --uxb-surface: #ffffff;
  --uxb-border: #d5e0d4;
  --uxb-border-width: 1px;
  --uxb-radius: 1rem;
  --uxb-primary: #d6f25c;
  --uxb-primary-hover: #c4e24a;
  --uxb-primary-active: #b0cc38;
  --uxb-on-primary: #1c2b08;
  --uxb-link: #1e5c32;
  --uxb-primary-rgb: 214, 242, 92;
  --uxb-ink-rgb: 23, 33, 26;
  --uxb-page-rgb: 228, 239, 228;
}

[data-theme="clay"] {
  --uxb-page: #f6efe6;
  --uxb-ink: #2a2118;
  --uxb-muted: #6e6256;
  --uxb-surface: #fffaf5;
  --uxb-border: #e4d5c4;
  --uxb-border-width: 1px;
  --uxb-radius: 0.375rem;
  --uxb-primary: #c46a12;
  --uxb-primary-hover: #a85a0f;
  --uxb-primary-active: #8c4b0c;
  --uxb-on-primary: #ffffff;
  --uxb-link: #c46a12;
  --uxb-primary-rgb: 196, 106, 18;
  --uxb-ink-rgb: 42, 33, 24;
  --uxb-page-rgb: 246, 239, 230;
}

[data-theme="navy"] {
  --uxb-page: #e8eef6;
  --uxb-ink: #142033;
  --uxb-muted: #5a6a80;
  --uxb-surface: #ffffff;
  --uxb-border: #d0d9e6;
  --uxb-border-width: 2px;
  --uxb-radius: 0.125rem;
  --uxb-primary: #1d4e89;
  --uxb-primary-hover: #184274;
  --uxb-primary-active: #14365f;
  --uxb-on-primary: #ffffff;
  --uxb-link: #1d4e89;
  --uxb-primary-rgb: 29, 78, 137;
  --uxb-ink-rgb: 20, 32, 51;
  --uxb-page-rgb: 232, 238, 246;
}

[data-theme] {
  --bs-primary: var(--uxb-primary);
  --bs-primary-rgb: var(--uxb-primary-rgb);
  --bs-body-bg: var(--uxb-page);
  --bs-body-bg-rgb: var(--uxb-page-rgb);
  --bs-body-color: var(--uxb-ink);
  --bs-body-color-rgb: var(--uxb-ink-rgb);
  --bs-emphasis-color: var(--uxb-ink);
  --bs-emphasis-color-rgb: var(--uxb-ink-rgb);
  --bs-secondary-color: var(--uxb-muted);
  --bs-border-color: var(--uxb-border);
  --bs-border-color-translucent: var(--uxb-border);
  --bs-border-width: var(--uxb-border-width);
  --bs-border-radius: var(--uxb-radius);
  --bs-border-radius-sm: var(--uxb-radius);
  --bs-border-radius-lg: var(--uxb-radius);
  --bs-border-radius-xl: var(--uxb-radius);
  --bs-border-radius-xxl: var(--uxb-radius);
  --bs-link-color: var(--uxb-link);
  --bs-link-hover-color: var(--uxb-link);
  --bs-focus-ring-color: rgba(var(--uxb-primary-rgb), 0.25);
  --bs-card-bg: var(--uxb-surface);
  --bs-card-border-color: var(--uxb-border);
  --bs-card-cap-bg: var(--uxb-surface);
  --bs-modal-bg: var(--uxb-surface);
  --bs-dropdown-bg: var(--uxb-surface);
  --bs-dropdown-link-active-bg: var(--uxb-primary);
  --bs-dropdown-link-active-color: var(--uxb-on-primary);
  --bs-toast-bg: var(--uxb-surface);
  --bs-toast-header-bg: var(--uxb-surface);
  --bs-toast-color: var(--uxb-ink);
  --bs-list-group-active-bg: var(--uxb-primary);
  --bs-list-group-active-border-color: var(--uxb-primary);
  --bs-list-group-active-color: var(--uxb-on-primary);
  --bs-nav-pills-link-active-bg: var(--uxb-primary);
  --bs-nav-pills-link-active-color: var(--uxb-on-primary);
  background: var(--uxb-page);
  color: var(--uxb-ink);
}

[data-theme] .btn-primary {
  --bs-btn-color: var(--uxb-on-primary);
  --bs-btn-bg: var(--uxb-primary);
  --bs-btn-border-color: var(--uxb-primary);
  --bs-btn-hover-color: var(--uxb-on-primary);
  --bs-btn-hover-bg: var(--uxb-primary-hover);
  --bs-btn-hover-border-color: var(--uxb-primary-hover);
  --bs-btn-active-color: var(--uxb-on-primary);
  --bs-btn-active-bg: var(--uxb-primary-active);
  --bs-btn-active-border-color: var(--uxb-primary-active);
  --bs-btn-disabled-color: var(--uxb-on-primary);
  --bs-btn-disabled-bg: var(--uxb-primary);
  --bs-btn-disabled-border-color: var(--uxb-primary);
}

[data-theme] .form-control,
[data-theme] .form-select {
  background-color: var(--uxb-surface);
}

[data-theme] .form-control:focus,
[data-theme] .form-select:focus {
  background-color: var(--uxb-surface);
  border-color: var(--uxb-link);
  box-shadow: 0 0 0 0.25rem rgba(var(--uxb-primary-rgb), 0.25);
}

[data-theme] .form-check-input:checked {
  background-color: var(--uxb-primary);
  border-color: var(--uxb-primary);
}

[data-theme="lime"] .form-check-input:checked[type="checkbox"] {
  --bs-form-check-bg-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20'%3e%3cpath fill='none' stroke='%231c2b08' stroke-linecap='round' stroke-linejoin='round' stroke-width='3' d='m6 10 3 3 6-6'/%3e%3c/svg%3e");
}

[data-theme="lime"] .form-check-input:checked[type="radio"] {
  --bs-form-check-bg-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='-4 -4 8 8'%3e%3ccircle r='2' fill='%231c2b08'/%3e%3c/svg%3e");
}

[data-theme] .navbar {
  background: var(--uxb-surface);
}

.uxb-page {
  padding-top: var(--uxb-navbar-height);
}

.uxb-days {
  position: sticky;
  top: var(--uxb-navbar-height);
  z-index: 2;
  background: var(--uxb-page);
}

.uxb-day {
  scroll-margin-top: calc(var(--uxb-navbar-height) + var(--uxb-daynav-height));
}

.uxb-toasts {
  top: calc(var(--uxb-navbar-height) + 0.75rem) !important;
}
```

`trainings/client_uxB/src/theme/provider.jsx`:

```jsx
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
```

`trainings/client_uxB/src/theme/use-theme.js`:

```js
import { useContext } from "react";
import { ThemeContext } from "./provider.jsx";

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside ThemeProvider.");
  return value;
}
```

V `main.jsx` přidej import `./theme/themes.css` hned za import Bootstrap CSS. `ThemeProvider` se zapojí v tasku 6. V tomhle tasku v `app.jsx` obal text do `<ThemeProvider>`, ať se téma na prázdné stránce nastaví:

```jsx
import { ThemeProvider } from "./theme/provider.jsx";

export function App() {
  return (
    <ThemeProvider>
      <main className="container py-4">Rozvrh</main>
    </ThemeProvider>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test trainings/client_uxB/test/theme.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add trainings/client_uxB/src/theme trainings/client_uxB/src/main.jsx trainings/client_uxB/src/app.jsx trainings/client_uxB/test/theme.test.js
git commit -m "Add runtime gym themes on top of Bootstrap."
```

### Task 3: API, texty, přihlašovací session a čistá pravidla

**Files:**
- Create: `trainings/client_uxB/src/api.js`
- Create: `trainings/client_uxB/src/i18n.jsx`
- Create: `trainings/client_uxB/src/format.js`
- Create: `trainings/client_uxB/src/week.js`
- Create: `trainings/client_uxB/src/plan-dates.js`
- Create: `trainings/client_uxB/src/auth/provider.jsx`
- Create: `trainings/client_uxB/src/auth/use-auth.js`
- Modify: `trainings/client_uxB/src/i18n.jsx` (nové klíče po kopii)
- Test: `trainings/client_uxB/test/copy.test.js`

**Interfaces:**
- Consumes: soubory `trainings/client_ux/src/api.js`, `i18n.jsx`, `format.js`, `week.js`, `plan-dates.js`, `auth.jsx`
- Produces: stejné exporty jako zdroj. `useAuth()` vrací `{ session, signIn, signOut, clear }`. `session` je `{ token, user }` nebo `null`. Nové klíče: `board.reload`, `theme.label`, `theme.lime`, `theme.clay`, `theme.navy`. `members.loading` už v `i18n.jsx` je, podruhé ho nepřidávej.

- [ ] **Step 1: Write the failing test**

`trainings/client_uxB/test/copy.test.js`:

```js
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { canChangeOwnAttendance, managesAttendance, seesAttendance } from "../src/format.js";
import { planFromThisWeek } from "../src/week.js";

const i18n = readFileSync(new URL("../src/i18n.jsx", import.meta.url), "utf8");

test("both locales name reload and the three themes", () => {
  for (const key of ["board.reload", "theme.label", "theme.lime", "theme.clay", "theme.navy", "members.loading"]) {
    const hits = i18n.split('"' + key + '"').length - 1;
    assert.equal(hits >= 2, true, key);
  }
  assert.equal(i18n.includes("Obnovit"), true);
  assert.equal(i18n.includes("Reload"), true);
  assert.equal(i18n.includes("Limetka"), true);
  assert.equal(i18n.includes("Lime"), true);
});

test("trainer cannot confirm their own class and admin can after the start", () => {
  const session = { id: "s", trainerId: "t", start: "2000-01-01T10:00" };
  assert.equal(canChangeOwnAttendance({ id: "t", role: "trainer" }, session), false);
  assert.equal(canChangeOwnAttendance({ id: "a", role: "admin" }, session), true);
  assert.equal(managesAttendance({ id: "t", role: "trainer" }, session), true);
  assert.equal(seesAttendance({ id: "m", role: "member" }, session), true);
});

test("planFromThisWeek moves this week by seven local days", () => {
  const plan = planFromThisWeek(
    [{ trainerId: "t", start: "2026-11-09T18:00", name: "Kruháč", room: "A", durationMin: 60, capacity: 12 }],
    "t",
    new Date(2026, 10, 12),
  );
  assert.equal(plan.items.length, 1);
  assert.equal(plan.items[0].start, "2026-11-16T18:00");
  assert.equal(plan.already, 0);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test trainings/client_uxB/test/copy.test.js`
Expected: FAIL, soubory chybí.

- [ ] **Step 3: Copy the modules and add the keys**

```bash
cp trainings/client_ux/src/api.js trainings/client_uxB/src/api.js
cp trainings/client_ux/src/i18n.jsx trainings/client_uxB/src/i18n.jsx
cp trainings/client_ux/src/format.js trainings/client_uxB/src/format.js
cp trainings/client_ux/src/week.js trainings/client_uxB/src/week.js
cp trainings/client_ux/src/plan-dates.js trainings/client_uxB/src/plan-dates.js
```

Do obou objektů `MESSAGES` v `i18n.jsx`, hned za klíč `board.loading`, vlož:

Angličtina:

```js
"board.reload": "Reload",
"theme.label": "Theme",
"theme.lime": "Lime",
"theme.clay": "Clay",
"theme.navy": "Navy",
```

Čeština:

```js
"board.reload": "Obnovit",
"theme.label": "Téma",
"theme.lime": "Limetka",
"theme.clay": "Cihla",
"theme.navy": "Modř",
```

`trainings/client_uxB/src/auth/provider.jsx` je obsah `trainings/client_ux/src/auth.jsx` s těmito změnami: import API je `import * as api from "../api.js"`. Kontext exportuj. `useAuth` v tomhle souboru nezůstane.

```jsx
import { createContext, useCallback, useEffect, useMemo, useState } from "react";
import * as api from "../api.js";

const STORAGE_KEY = "gym-training-session";
export const AuthContext = createContext(null);

function readStoredSession() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.token !== "string" || !parsed.user) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readStoredSession);

  const clear = useCallback(() => {
    sessionStorage.removeItem(STORAGE_KEY);
    setSession(null);
  }, []);

  const signIn = useCallback(async (username, password) => {
    const result = await api.login(username, password);
    const next = { token: result.token, user: result.user };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSession(next);
  }, []);

  const signOut = useCallback(async () => {
    const token = session && session.token;
    clear();
    if (!token) return;
    try {
      await api.logout(token);
    } catch {
      // The local session is already gone. A failed logout must not trap the user.
    }
  }, [session, clear]);

  useEffect(() => {
    if (!session) return undefined;
    let cancelled = false;
    api.me(session.token).catch((error) => {
      if (!cancelled && error.status === 401) clear();
    });
    return () => {
      cancelled = true;
    };
  }, [session, clear]);

  const value = useMemo(() => ({ session, signIn, signOut, clear }), [session, signIn, signOut, clear]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
```

`trainings/client_uxB/src/auth/use-auth.js`:

```js
import { useContext } from "react";
import { AuthContext } from "./provider.jsx";

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider.");
  return value;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test trainings/client_uxB/test/copy.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add trainings/client_uxB/src/api.js trainings/client_uxB/src/i18n.jsx trainings/client_uxB/src/format.js trainings/client_uxB/src/week.js trainings/client_uxB/src/plan-dates.js trainings/client_uxB/src/auth trainings/client_uxB/test/copy.test.js
git commit -m "Carry the schedule API, copy, and sign-in session into uxb."
```

### Task 4: Pravidlo AsyncRegion

**Files:**
- Create: `trainings/client_uxB/src/ui/async-view.js`
- Create: `trainings/client_uxB/src/ui/async-region.jsx`
- Create: `trainings/client_uxB/src/ui/reload-button.jsx`
- Test: `trainings/client_uxB/test/async-view.test.js`

**Interfaces:**
- Consumes: `useI18n()`, `translateError` z tasku 3. Toast se zapojí v tasku 5 přes volitelný `onStaleError`.
- Produces: `asyncView(state, data)` vrací `"pending"`, `"error"`, `"stale-pending"`, `"stale-error"` nebo `"ready"`. `beginReload`, `finishReload(data)`, `failReload(current, error)` vrací další `{ state, data, error }`. `AsyncRegion` má props `{ state, data, error, pendingLabel, onStaleError, children }`. `ReloadButton` má props `{ state, hasData, onReload }`.

- [ ] **Step 1: Write the failing test**

`trainings/client_uxB/test/async-view.test.js`:

```js
import assert from "node:assert/strict";
import test from "node:test";
import { asyncView, beginReload, failReload, finishReload } from "../src/ui/async-view.js";

const rows = [{ id: "s1" }];

test("asyncView keeps a loaded list on screen while a reload is in flight", () => {
  assert.equal(asyncView("pending", null), "pending");
  assert.equal(asyncView("error", null), "error");
  assert.equal(asyncView("pending", rows), "stale-pending");
  assert.equal(asyncView("pending", []), "stale-pending");
  assert.equal(asyncView("error", rows), "stale-error");
  assert.equal(asyncView("ready", rows), "ready");
  assert.equal(asyncView("ready", []), "ready");
});

test("reload does not wipe data and a failure keeps it", () => {
  const ready = { state: "ready", data: rows, error: null };
  const pending = beginReload(ready);
  assert.deepEqual(pending, { state: "pending", data: rows, error: null });
  assert.deepEqual(finishReload(rows), { state: "ready", data: rows, error: null });
  const error = { status: 500, code: "failed", message: "no" };
  assert.deepEqual(failReload(pending, error), { state: "error", data: rows, error });
  assert.deepEqual(failReload({ state: "pending", data: null, error: null }, error), {
    state: "error",
    data: null,
    error,
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test trainings/client_uxB/test/async-view.test.js`
Expected: FAIL na importu `async-view.js`.

- [ ] **Step 3: Write the view rule and the two components**

`trainings/client_uxB/src/ui/async-view.js`:

```js
export function asyncView(state, data) {
  if (data == null && state === "pending") return "pending";
  if (data == null && state === "error") return "error";
  if (state === "pending") return "stale-pending";
  if (state === "error") return "stale-error";
  return "ready";
}

export function beginReload(current) {
  return { state: "pending", data: current.data, error: current.error };
}

export function finishReload(data) {
  return { state: "ready", data, error: null };
}

export function failReload(current, error) {
  return { state: "error", data: current.data, error };
}
```

`trainings/client_uxB/src/ui/async-region.jsx`:

```jsx
import { useEffect, useRef } from "react";
import { Alert, Spinner } from "react-bootstrap";
import { translateError, useI18n } from "../i18n.jsx";
import { ReloadButton } from "./reload-button.jsx";
import { asyncView } from "./async-view.js";

export function AsyncRegion({ state, data, error, pendingLabel, onReload, onStaleError, children }) {
  const { t } = useI18n();
  const view = asyncView(state, data);
  const sent = useRef("");

  useEffect(() => {
    if (view !== "stale-error") {
      sent.current = "";
      return;
    }
    const message = translateError(t, error);
    if (!onStaleError || sent.current === message) return;
    sent.current = message;
    onStaleError(message);
  }, [view, error, onStaleError, t]);

  if (view === "pending") {
    return (
      <div className="d-flex align-items-center gap-2 py-4" role="status">
        <Spinner animation="border" size="sm" />
        <span>{pendingLabel}</span>
      </div>
    );
  }

  if (view === "error") {
    return (
      <Alert variant="danger">
        <p className="mb-2">{translateError(t, error)}</p>
        <ReloadButton state={state} hasData={false} onReload={onReload} />
      </Alert>
    );
  }

  return children;
}
```

`trainings/client_uxB/src/ui/reload-button.jsx`:

```jsx
import { Button, Spinner } from "react-bootstrap";
import { useI18n } from "../i18n.jsx";

export function ReloadButton({ state, hasData, onReload }) {
  const { t } = useI18n();
  const pending = state === "pending";
  const variant = state === "error" && hasData ? "danger" : "outline-secondary";
  return (
    <Button type="button" variant={variant} disabled={pending} onClick={onReload}>
      {pending && hasData ? <Spinner animation="border" size="sm" className="me-2" /> : null}
      {t("board.reload")}
    </Button>
  );
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test trainings/client_uxB/test/async-view.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add trainings/client_uxB/src/ui/async-view.js trainings/client_uxB/src/ui/async-region.jsx trainings/client_uxB/src/ui/reload-button.jsx trainings/client_uxB/test/async-view.test.js
git commit -m "Keep the previous list on screen while a reload runs."
```

### Task 5: Toasty

**Files:**
- Create: `trainings/client_uxB/src/ui/toast-delay.js`
- Create: `trainings/client_uxB/src/ui/toasts.jsx`
- Test: `trainings/client_uxB/test/toast-delay.test.js`

**Interfaces:**
- Consumes: nic z předchozích tasků kromě Reactu
- Produces: `toastDelay("success")` je `4000`, `toastDelay("danger")` je `6000`. `useToasts()` vrací `{ show }`. `show({ message, variant })` přidá toast. `variant` je `"success"` nebo `"danger"`. Úspěch má `role="status"`, chyba `role="alert"`. `ToastProvider` obalí děti a vykreslí `ToastContainer` s `position="top-center"` a `className="uxb-toasts"`.

- [ ] **Step 1: Write the failing test**

```js
import assert from "node:assert/strict";
import test from "node:test";
import { toastDelay } from "../src/ui/toast-delay.js";

test("success toasts leave sooner than errors", () => {
  assert.equal(toastDelay("success"), 4000);
  assert.equal(toastDelay("danger"), 6000);
});
```

Soubor: `trainings/client_uxB/test/toast-delay.test.js`.

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test trainings/client_uxB/test/toast-delay.test.js`
Expected: FAIL na importu.

- [ ] **Step 3: Write the delay and the provider**

`trainings/client_uxB/src/ui/toast-delay.js`:

```js
export function toastDelay(variant) {
  return variant === "danger" ? 6000 : 4000;
}
```

`trainings/client_uxB/src/ui/toasts.jsx`:

```jsx
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Toast, ToastContainer } from "react-bootstrap";
import { toastDelay } from "./toast-delay.js";

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);

  const show = useCallback(({ message, variant }) => {
    const id = crypto.randomUUID();
    setItems((current) => current.concat({ id, message, variant: variant === "danger" ? "danger" : "success" }));
  }, []);

  const hide = useCallback((id) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer position="top-center" className="uxb-toasts p-3">
        {items.map((item) => (
          <Toast
            key={item.id}
            bg={item.variant}
            autohide
            delay={toastDelay(item.variant)}
            onClose={() => hide(item.id)}
            role={item.variant === "danger" ? "alert" : "status"}
          >
            <Toast.Body className={item.variant === "danger" ? "text-white" : undefined}>{item.message}</Toast.Body>
          </Toast>
        ))}
      </ToastContainer>
    </ToastContext.Provider>
  );
}

export function useToasts() {
  const value = useContext(ToastContext);
  if (!value) throw new Error("useToasts must be used inside ToastProvider.");
  return value;
}
```

Úspěch na limetce má tmavý text, protože pozadí toastu s `bg="success"` je Bootstrap zelená, ne akcent tématu. Akcentové toasty nebarvi přes `bg`. Použij výchozí povrch toastu z `themes.css` a variantu jen pro roli a delay. Uprav `Toast` tak, aby neměl `bg`. Chybový toast dostane třídu `border-danger`, úspěch `border-success`, text zůstane `--uxb-ink`.

```jsx
<Toast
  key={item.id}
  autohide
  delay={toastDelay(item.variant)}
  onClose={() => hide(item.id)}
  role={item.variant === "danger" ? "alert" : "status"}
  className={item.variant === "danger" ? "border-danger" : "border-success"}
>
  <Toast.Body>{item.message}</Toast.Body>
</Toast>
```

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test trainings/client_uxB/test/toast-delay.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add trainings/client_uxB/src/ui/toast-delay.js trainings/client_uxB/src/ui/toasts.jsx trainings/client_uxB/test/toast-delay.test.js
git commit -m "Show action results as toasts that close themselves."
```

### Task 6: Přihlášení a přepínání stránek

**Files:**
- Create: `trainings/client_uxB/src/ui/language-switch.jsx`
- Create: `trainings/client_uxB/src/ui/theme-switch.jsx`
- Create: `trainings/client_uxB/src/auth/login.jsx`
- Modify: `trainings/client_uxB/src/app.jsx`

**Interfaces:**
- Consumes: `useAuth()`, `useI18n()`, `useTheme()`, `useToasts()`, `translateError`
- Produces: `App` bez session kreslí `Login`. S session na `/` kreslí text `board`, na `/members` text `members` jen pro `admin` a `trainer`, jinak `go("/")`. `go(path)` používá `history.pushState`.

- [ ] **Step 1: Write the failing test**

`trainings/client_uxB/test/shell.test.js`:

```js
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("login is a card with the theme switch and the shell guards members", () => {
  const login = readFileSync(new URL("../src/auth/login.jsx", import.meta.url), "utf8");
  const app = readFileSync(new URL("../src/app.jsx", import.meta.url), "utf8");
  assert.equal(login.includes("<Card"), true);
  assert.equal(login.includes("ThemeSwitch"), true);
  assert.equal(login.includes("LanguageSwitch"), true);
  assert.equal(login.includes("Navbar"), false);
  assert.equal(app.includes("<Login"), true);
  assert.equal(app.includes('path === "/members"'), true);
  assert.equal(app.includes("ToastProvider"), true);
  assert.equal(app.includes("ThemeProvider"), true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test trainings/client_uxB/test/shell.test.js`
Expected: FAIL, `login.jsx` chybí.

- [ ] **Step 3: Write login and the shell**

`ui/language-switch.jsx` je `ButtonGroup` s `role="group"` a `aria-label={t("lang.label")}`. Tlačítka `CS` a `EN` volají `setLocale("cs")` a `setLocale("en")`. Aktivní má `variant="primary"`, druhé `variant="outline-secondary"`. `aria-pressed` podle `locale`.

`ui/theme-switch.jsx`:

```jsx
import { Dropdown } from "react-bootstrap";
import { useI18n } from "../i18n.jsx";
import { useTheme } from "../theme/use-theme.js";

const IDS = ["lime", "clay", "navy"];

export function ThemeSwitch() {
  const { t } = useI18n();
  const { themeId, setThemeId } = useTheme();
  return (
    <Dropdown>
      <Dropdown.Toggle variant="outline-secondary" id="theme-switch">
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
```

`Dropdown` má `aria-label` přes `title={t("theme.label")}` na toggleru.

`auth/login.jsx` opakuje stav z `trainings/client_ux/src/login.jsx`: `username`, `password`, `pending`. Chybu neukládej do stránky. V `catch` zavolej `show({ message: translateError(t, err), variant: "danger" })`. Úspěch řeší `signIn`, stránka se přepne v `App`.

Vzhled je `Container` s `min-vh-100 d-flex align-items-center`. Uvnitř `Card` široká `style={{ maxWidth: "26rem" }}`. `Card.Header` je flex: `h1` s `t("app.title")`, `ThemeSwitch`, `LanguageSwitch`. `Card.Body` je `Form` s `onSubmit`. Pole `Form.Group` / `Form.Label` / `Form.Control` pro jméno (`name="username"`, `autoComplete="username"`, `required`) a heslo (`type="password"`, `autoComplete="current-password"`, `required`). Texty `login.lede`, `login.name`, `login.password`, `login.hint`. Submit je `Button type="submit" variant="primary" disabled={pending}` s textem `login.pending` nebo `login.submit`. Fixed navbar tu není.

`app.jsx`:

```jsx
import { useCallback, useEffect, useState } from "react";
import { AuthProvider } from "./auth/provider.jsx";
import { useAuth } from "./auth/use-auth.js";
import { Login } from "./auth/login.jsx";
import { LocaleProvider } from "./i18n.jsx";
import { ThemeProvider } from "./theme/provider.jsx";
import { ToastProvider } from "./ui/toasts.jsx";

function currentPath() {
  const path = window.location.pathname.replace(/\/+$/, "");
  return path || "/";
}

function useRoute() {
  const [path, setPath] = useState(currentPath);
  useEffect(() => {
    const onPop = () => setPath(currentPath());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  const go = useCallback((next) => {
    if (currentPath() !== next) window.history.pushState(null, "", next);
    setPath(next);
  }, []);
  return [path, go];
}

function Shell() {
  const { session } = useAuth();
  const [path, go] = useRoute();
  const staff = session && (session.user.role === "admin" || session.user.role === "trainer");

  useEffect(() => {
    if (session && path === "/members" && !staff) go("/");
  }, [session, path, staff, go]);

  if (!session) return <Login />;
  if (path === "/members" && staff) return <main className="uxb-page container py-3">members</main>;
  return <main className="uxb-page container py-3">board</main>;
}

export function App() {
  return (
    <LocaleProvider>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <Shell />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </LocaleProvider>
  );
}
```

- [ ] **Step 4: Run tests and build**

Run ze `trainings/client_uxB`: `npm test && npm run build`
Expected: testy PASS, build končí 0.

- [ ] **Step 5: Commit**

```bash
git add trainings/client_uxB/src/app.jsx trainings/client_uxB/src/auth/login.jsx trainings/client_uxB/src/ui/language-switch.jsx trainings/client_uxB/src/ui/theme-switch.jsx trainings/client_uxB/test/shell.test.js
git commit -m "Sign in and route the Bootstrap schedule shell."
```

### Task 7: Pevný navbar

**Files:**
- Create: `trainings/client_uxB/src/ui/navbar.jsx`
- Test: `trainings/client_uxB/test/navbar.test.js`

**Interfaces:**
- Consumes: `useAuth()`, `useI18n()`, `LanguageSwitch`, `ThemeSwitch`
- Produces: `AppNavbar({ toolbar, identity })`. `toolbar` a `identity` jsou uzly. Navbar je `fixed-top`, má `ref` a `ResizeObserver`, který píše `--uxb-navbar-height` v pixelech na `documentElement`. `z-index` nech na Bootstrapu (`fixed-top` je 1030). Odhlášení volá `signOut`.

- [ ] **Step 1: Write the failing test**

`trainings/client_uxB/test/navbar.test.js`:

```js
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the navbar is fixed and publishes its height", () => {
  const source = readFileSync(new URL("../src/ui/navbar.jsx", import.meta.url), "utf8");
  assert.equal(source.includes('fixed="top"'), true);
  assert.equal(source.includes("ResizeObserver"), true);
  assert.equal(source.includes("--uxb-navbar-height"), true);
  assert.equal(source.includes("signOut"), true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test trainings/client_uxB/test/navbar.test.js`
Expected: FAIL, `navbar.jsx` chybí.

- [ ] **Step 3: Write the navbar**

`trainings/client_uxB/src/ui/navbar.jsx`:

```jsx
import { useEffect, useRef } from "react";
import { Button, Container, Navbar } from "react-bootstrap";
import { useAuth } from "../auth/use-auth.js";
import { useI18n } from "../i18n.jsx";
import { LanguageSwitch } from "./language-switch.jsx";
import { ThemeSwitch } from "./theme-switch.jsx";

export function AppNavbar({ identity, toolbar }) {
  const { signOut } = useAuth();
  const { t } = useI18n();
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const write = () => {
      document.documentElement.style.setProperty("--uxb-navbar-height", node.offsetHeight + "px");
    };
    write();
    const observer = new ResizeObserver(write);
    observer.observe(node);
    return () => {
      observer.disconnect();
      document.documentElement.style.setProperty("--uxb-navbar-height", "0px");
    };
  }, []);

  return (
    <Navbar ref={ref} fixed="top" className="border-bottom">
      <Container className="flex-column align-items-stretch">
        <div className="d-flex align-items-start justify-content-between gap-3 py-1">
          <div>
            <Navbar.Brand className="mb-0">{t("app.title")}</Navbar.Brand>
            {identity}
          </div>
          <div className="d-flex align-items-center gap-2">
            <ThemeSwitch />
            <LanguageSwitch />
            <Button variant="outline-secondary" type="button" onClick={signOut}>
              {t("board.logout")}
            </Button>
          </div>
        </div>
        {toolbar ? <div className="d-flex flex-wrap gap-2 pb-2">{toolbar}</div> : null}
      </Container>
    </Navbar>
  );
}
```

V tomhle tasku navbar ještě nikdo nerenderuje. Zapojení je v tasku 8 a 11.

- [ ] **Step 4: Run tests and build**

Run ze `trainings/client_uxB`: `npm test && npm run build`
Expected: PASS a build 0.

- [ ] **Step 5: Commit**

```bash
git add trainings/client_uxB/src/ui/navbar.jsx trainings/client_uxB/test/navbar.test.js
git commit -m "Add a fixed navbar whose height the page can follow."
```

### Task 8: Rozvrh, který se načítá bez schování seznamu

**Files:**
- Create: `trainings/client_uxB/src/session/group-by-day.js`
- Create: `trainings/client_uxB/src/session/use-session-list.js`
- Create: `trainings/client_uxB/src/session/use-list-provider.js`
- Create: `trainings/client_uxB/src/session/list-provider.jsx`
- Create: `trainings/client_uxB/src/session/use-pass.js`
- Create: `trainings/client_uxB/src/session/pass-provider.jsx`
- Create: `trainings/client_uxB/src/session/list/day-nav.jsx`
- Create: `trainings/client_uxB/src/session/list/day-section.jsx`
- Create: `trainings/client_uxB/src/session/list/card.jsx`
- Create: `trainings/client_uxB/src/session/list/toolbar.jsx`
- Create: `trainings/client_uxB/src/session/list/view.jsx`
- Create: `trainings/client_uxB/src/session/list.jsx`
- Modify: `trainings/client_uxB/src/app.jsx`
- Test: `trainings/client_uxB/test/group-by-day.test.js`

**Interfaces:**
- Consumes: `listSessions`, `getPass`, `beginReload`, `finishReload`, `failReload`, `asyncView`, `AppNavbar`, `AsyncRegion`, `ReloadButton`, `useToasts`, `useAuth`
- Produces: `useSessionList()` vrací `{ state, data, error, scope, setScope, handlerMap }`. `scope` je `"all"`, `"mine"` nebo `"past"`. `handlerMap.reload()` je v tomhle tasku jediný handler, který něco dělá. Ostatní handlery z tasku 9 zatím neexportuj. `usePass()` vrací `{ state, data, error, handlerMap }` a `handlerMap.reload()`. `data` permanentky je objekt nebo `null`. `groupByDay(rows)` vrací `{ key, start, rows }[]`. `SessionList` přijímá `onOpenMembers`.

- [ ] **Step 1: Write the failing test**

`trainings/client_uxB/test/group-by-day.test.js`:

```js
import assert from "node:assert/strict";
import test from "node:test";
import { groupByDay } from "../src/session/group-by-day.js";

test("groupByDay keeps already sorted rows in day buckets", () => {
  const groups = groupByDay([
    { id: "a", start: "2026-11-16T18:00:00" },
    { id: "b", start: "2026-11-16T19:00:00" },
    { id: "c", start: "2026-11-17T09:00:00" },
  ]);
  assert.equal(groups.length, 2);
  assert.equal(groups[0].key, "2026-11-16");
  assert.equal(groups[0].rows.length, 2);
  assert.equal(groups[1].key, "2026-11-17");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test trainings/client_uxB/test/group-by-day.test.js`
Expected: FAIL na importu.

- [ ] **Step 3: Implement the list and the pass chip**

`session/group-by-day.js`:

```js
function dayKey(iso) {
  const date = new Date(iso);
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}

export function groupByDay(rows) {
  const groups = [];
  for (const row of rows) {
    const key = dayKey(row.start);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.rows.push(row);
    else groups.push({ key, start: row.start, rows: [row] });
  }
  return groups;
}
```

`use-session-list.js`:

```js
import { createContext, useContext } from "react";

export const SessionListContext = createContext(null);

export function useSessionList() {
  const value = useContext(SessionListContext);
  if (!value) throw new Error("useSessionList must be used inside SessionListProvider.");
  return value;
}
```

`use-list-provider.js` drží `state` `"pending"`, `data` `null`, `error` `null`, `scope` `"all"`. `past` je `scope === "past"`. `reload`:

```js
const reload = useCallback(async () => {
  if (!token) return;
  setSnapshot((current) => beginReload(current));
  try {
    const result = await listSessions(token, past ? { past: true } : {});
    setSnapshot(finishReload(result.itemList || []));
  } catch (error) {
    if (error.status === 401) {
      clear();
      return;
    }
    setSnapshot((current) => failReload(current, error));
  }
}, [token, past, clear]);
```

`useEffect` volá `reload`, když se změní `reload`. `setScope(next)` jen nastaví scope. Přechod `all` ↔ `mine` tedy server nevolá, protože `past` zůstane `false`. Přechod na `past` nebo z `past` změní `reload` a efekt načte znovu. `handlerMap` je `{ reload }`.

`list-provider.jsx` zavolá `useListProvider()` a dá hodnotu do `SessionListContext.Provider`.

`use-pass.js` a `pass-provider.jsx` jsou stejný tvar pro `getPass(token)` bez `userId`. `reload` používá `beginReload` / `finishReload` / `failReload`. 401 volá `clear()`. Při `failReload` a `data != null` provider zavolá `show({ message: translateError(t, error), variant: "danger" })`. Při `data == null` toast neposílá, čip se schová. `handlerMap` je `{ reload }`. Provider se renderuje jen když `session.user.role === "member"`.

Čip ve `view.jsx` podle `asyncView(pass.state, pass.data)`:

- `"pending"`: `Spinner` `size="sm"`
- `"error"`: nic
- `"stale-pending"` a `"ready"` a `"stale-error"`: text `pass.line` když `pass.data.issued > 0`, jinak `pass.empty`. U `"stale-pending"` za textem `Spinner` `size="sm"`.

`day-nav.jsx` dostane `groups`. Když je pole prázdné, vrátí `null`. Jinak `nav` s třídou `uxb-days`, `aria-label={t("board.list")}`, vodorovný `d-flex gap-2 overflow-auto`. Každý den je `Button` `variant={key === today ? "primary" : "light"}`. Text je `t("day.short." + date.getDay())` a `date.getDate()`. Klik zavolá `document.getElementById("day-" + key)?.scrollIntoView({ behavior: "smooth", block: "start" })`. `ResizeObserver` na navu zapíše `--uxb-daynav-height`. `scroll-snap` nepoužívej.

`day-section.jsx` je `section` s `id={"day-" + group.key}` a třídou `uxb-day`. Nadpis je `t("day.long." + date.getDay())` a datum `date.getDate() + ". " + (date.getMonth() + 1) + "."`. Dovnitř dostane `children`.

`card.jsx` v tomhle tasku je `Card` s časem z `formatStart`, názvem, trenérem, místností a `taken/capacity`. Akce nepřidávej. Props: `{ session }`.

`toolbar.jsx` čte `useSessionList()`. `ButtonGroup` se třemi tlačítky `board.all`, `board.mine`, `board.previous`. Aktivní má `variant="primary"`, ostatní `outline-secondary`. `setScope("all" | "mine" | "past")`. Pro admin tlačítko `board.new` `disabled`. Pro `admin` a `trainer` tlačítko `members.title`, které zavolá `onOpenMembers`. `ReloadButton` s `state`, `hasData={data != null}`, `onReload={() => handlerMap.reload()}`.

`view.jsx` složí `AppNavbar`, `AsyncRegion` a skupiny. `pendingLabel` je `t("board.loading")`. `onStaleError` je `(message) => show({ message, variant: "danger" })`. `onReload` je `handlerMap.reload`. Viditelné řádky: když `scope === "mine"` a `data` je pole, `data.filter((row) => row.confirmedByMe)`, jinak `data || []`. Seřaď podle `new Date(a.start) - new Date(b.start)` až potom `groupByDay`. Prázdný ready seznam ukáže `board.emptyMine`, `board.emptyAll` nebo `board.emptyUpcoming` podle scope a podle toho, jestli je past. `identity` navbaru je jméno, `role.admin` / `role.trainer` / `role.member` a čip, když je provider permanentky.

`list.jsx`:

```jsx
import { ListProvider } from "./list-provider.jsx";
import { PassProvider } from "./pass-provider.jsx";
import { View } from "./list/view.jsx";

export function SessionList({ onOpenMembers }) {
  return (
    <ListProvider>
      <PassProvider>
        <View onOpenMembers={onOpenMembers} />
      </PassProvider>
    </ListProvider>
  );
}
```

`PassProvider` pro nečlena vrátí jen `children` a kontext s `{ state: "ready", data: null, error: null, handlerMap: { reload() {} } }`, ať `usePass` v pohledu nespadne.

V `app.jsx` nahraď text `board` za `<SessionList onOpenMembers={() => go("/members")} />`.

- [ ] **Step 4: Run tests and build**

Run ze `trainings/client_uxB`: `npm test && npm run build`
Expected: PASS a build 0.

- [ ] **Step 5: Commit**

```bash
git add trainings/client_uxB/src/session trainings/client_uxB/src/app.jsx trainings/client_uxB/test/group-by-day.test.js
git commit -m "Load the schedule without hiding rows that are already on screen."
```

### Task 9: Účast, hosté, docházka a smazání

**Files:**
- Modify: `trainings/client_uxB/src/session/use-list-provider.js`
- Modify: `trainings/client_uxB/src/session/pass-provider.jsx` (jen když `handlerMap.reload` už existuje, karta ho zavolá)
- Modify: `trainings/client_uxB/src/session/list/card.jsx`
- Create: `trainings/client_uxB/src/session/list/attendance-modal.jsx`
- Create: `trainings/client_uxB/src/session/list/delete-dialog.jsx`
- Modify: `trainings/client_uxB/src/session/list/view.jsx`

**Interfaces:**
- Consumes: `confirmSession`, `leaveSession`, `setGuests`, `deleteSession`, `listParticipations`, `deleteParticipation`, `getSession` z `api.js`. `canChangeOwnAttendance`, `managesAttendance`, `seesAttendance`, `sessionHasStarted` z `format.js`. `useToasts()`.
- Produces: `handlerMap.confirm(row)`, `leave(row)`, `setGuests(row, guestCount)`, `remove(row)`, `loadParticipations(sessionId)`, `removeParticipation(participationId, sessionId)`. `confirm`, `leave` a `setGuests` vymění jeden řádek v `data` a nespustí `beginReload`. `remove` po úspěchu zavolá `reload`. Docházkový modal má vlastní `{ state, data, error }` a `AsyncRegion` bez `onReload`.

- [ ] **Step 1: Write the failing test**

Do `test/async-view.test.js` přidej test, že výměna řádku není reload:

```js
import { replaceRow } from "../src/session/replace-row.js";

test("replaceRow swaps one session and leaves the list state alone", () => {
  const current = [{ id: "a", name: "old" }, { id: "b", name: "stay" }];
  const next = replaceRow(current, { id: "a", name: "new" });
  assert.equal(next[0].name, "new");
  assert.equal(next[1].name, "stay");
  assert.equal(current[0].name, "old");
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test trainings/client_uxB/test/async-view.test.js`
Expected: FAIL na importu `replace-row.js`.

- [ ] **Step 3: Add the handlers and the dialogs**

`trainings/client_uxB/src/session/replace-row.js`:

```js
export function replaceRow(rows, updated) {
  if (!rows || !updated) return rows;
  return rows.map((row) => (row.id === updated.id ? updated : row));
}
```

V provideru po úspěchu `confirmSession`, `leaveSession` nebo `setGuests` zavolej `setSnapshot((current) => ({ ...current, data: replaceRow(current.data, updated) }))`. `state` neměň. Chybu jiné než 401 pošli do `show({ message: translateError(t, error), variant: "danger" })`. 401 je `clear()` a bez toastu. `confirm` a `leave` potom zavolají `onPassChanged`, což je `reload` z `usePass`, předaný do provideru jako argument není potřeba: karta po návratu handleru zavolá `usePass().handlerMap.reload()` sama, když role je `member`.

`remove` zavolá `deleteSession`, pak `reload()`. Toast `{ key: "notice.deleted", name }` skládá pohled, ne provider. Provider vrací `{ name: row.name }` po úspěchu, ať pohled umí text. Když `remove` hodí, pohled modal nezavře.

`loadParticipations` vrací `itemList`. Chybu hodí dál, toast neposílá. Modal ji uloží do svého `error`. `removeParticipation` smaže účast, znovu načte `listParticipations` a `getSession`, řádek vymění přes `replaceRow` a vrátí nové `itemList`.

`card.jsx` podle `trainings/client_ux/src/class-row.jsx`:

- `canChange` je `canChangeOwnAttendance`. Když je false, dropdown účasti není.
- Když `confirmedByMe`, `Dropdown` má položky `row.go` a `row.stay`. `row.go` volá `handlerMap.confirm(session)`, `row.stay` volá `handlerMap.leave(session)`.
- Hosté jsou druhý `Dropdown` jen při `confirmedByMe`. Položky 0 až 4. Text aktuální hodnoty je `row.extraOne` / `row.extraFew` / `row.extraMany` podle `myGuestCount`, u 0 klidně `row.stay` nepoužívej. Volba zavolá `handlerMap.setGuests(session, count)`. Po úspěchu pohled ukáže toast `notice.confirmedGuests` nebo `notice.guestsNone`.
- Po `confirm` toast podle `updated.myPayment`: `pass` → `notice.confirmedPass`, `door` → `notice.confirmedDoor`, jinak `notice.confirmed`. Pak `usePass().handlerMap.reload()` pro člena.
- Po `leave` toast `notice.left` a stejný reload permanentky.
- `Dropdown` má `popperConfig={{ strategy: "fixed" }}`.
- Docházka je tlačítko, když `seesAttendance`. Smazat je tlačítko, když `user.role === "admin"`. Otevření drží `view.jsx` v jednom stavu `{ kind: "attendance" | "delete", session }`, ne stav v každé kartě. Karta dostane `onAttendance` a `onDelete`.

`attendance-modal.jsx` je `Modal` `show` `onHide`. Při otevření nastav `data` na `null`, `state` na `pending`, zavolej `handlerMap.loadParticipations`. Úspěch: `finishReload`. Neúspěch: `failReload`. Tělo je `AsyncRegion` s `pendingLabel={t("row.loadingAttendance")}` a bez `onReload` a bez `onStaleError`. Seznam lidí je `ListGroup`. Jméno je `item.user.name` nebo `row.unknown`. Hosté přes stejné klíče jako `class-row.jsx` (`row.extraOne`, `row.extraFew`, `row.extraMany`). Personál (`admin`, nebo trenér té hodiny) vidí `pass.used` nebo `pass.noEntries`. Odebrat vidí `canManage`, tedy `managesAttendance(user, session) && (user.role === "admin" || !sessionHasStarted(session))`. Odebrání zavolá `handlerMap.removeParticipation` a zapíše vrácené pole jako `finishReload`. Chyba odebrání je toast a modal zůstane. Prázdný seznam je `row.nobody`. `session.othersCount > 0` přidá `row.anonymous`.

`delete-dialog.jsx` je `Modal`. Text je `row.confirmDelete` nebo `row.confirmDeleteSeries`, když `session.recurrence !== "none"`. Zrušit a křížek zavřou. Potvrdit je `Button variant="danger"`. Během mazání je disabled a text je `row.deleting`. Úspěch zavře modal a pohled ukáže toast `notice.deleted`. Neúspěch nechá modal otevřený a ukáže toast.

- [ ] **Step 4: Run tests and build**

Run ze `trainings/client_uxB`: `npm test && npm run build`
Expected: PASS a build 0.

- [ ] **Step 5: Commit**

```bash
git add trainings/client_uxB/src/session trainings/client_uxB/test/async-view.test.js
git commit -m "Confirm attendance and delete one class from Bootstrap dialogs."
```

### Task 10: Nový trénink a kopie týdne

**Files:**
- Modify: `trainings/client_uxB/src/session/use-list-provider.js`
- Create: `trainings/client_uxB/src/session/list/create-modal.jsx`
- Modify: `trainings/client_uxB/src/session/list/toolbar.jsx`
- Modify: `trainings/client_uxB/src/session/list/view.jsx`

**Interfaces:**
- Consumes: `createSessions`, `listTrainers`, `listSessions`, `planFromThisWeek`, `planDates`, `stampDate`, `WEEKDAY_VALUES`
- Produces: `handlerMap.loadTrainers()` vrací pole trenérů. `handlerMap.planWeek(trainerId)` vrací `{ items, already, trainerName }`. `handlerMap.create(body)` uloží a pak zavolá `reload`. Vrací počet vytvořených hodin. Modal `api.js` neimportuje.

- [ ] **Step 1: Write the failing test**

`trainings/client_uxB/test/create-modal.test.js`:

```js
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("the create modal talks to the provider and not to api.js", () => {
  const source = readFileSync(new URL("../src/session/list/create-modal.jsx", import.meta.url), "utf8");
  assert.equal(source.includes("api.js"), false);
  assert.equal(source.includes("handlerMap.create"), true);
  assert.equal(source.includes("handlerMap.planWeek"), true);
  assert.equal(source.includes("handlerMap.loadTrainers"), true);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test trainings/client_uxB/test/create-modal.test.js`
Expected: FAIL, `create-modal.jsx` chybí.

- [ ] **Step 3: Move create onto the provider and open it from the toolbar**

`loadTrainers` volá `api.listTrainers` a vrací `itemList`. Chybu hodí dál.

`planWeek` udělá to, co `loadCarry` v `trainings/client_ux/src/create-dialog.jsx`: načte `listSessions(token, { past: true })` a trenéry, spočítá `planFromThisWeek(schedule.itemList, trainerId)` a doplní `trainerName`.

`create`:

```js
async create(body) {
  const created = await createSessions(token, body);
  await reload();
  return created.itemList ? created.itemList.length : 0;
}
```

401 v těchto třech handlerech volá `clear()` a dál nehází. Jiná chyba se hází volajícímu.

`create-modal.jsx` převeď `trainings/client_ux/src/create-dialog.jsx` na `Modal` a `Form`. `EMPTY` nech stejný. Validační kódy `needWeekday`, `needUntil`, `needIntegers` ukaž jako toast `variant: "danger"` přes `translateError`. Chyba ze serveru je taky toast a modal zůstane otevřený. Úspěch zavolá `onCreated(count)` a modal zavře rodič.

Tělo `onSubmit` nech stejné jako ve zdroji, jen místo `api.createSessions` volej `handlerMap.create(body)`:

```js
const body = {
  name: form.name.trim(),
  trainerId: form.trainerId,
  room: form.room.trim(),
  durationMin,
  capacity,
  recurrence: form.recurrence,
  start: form.start.slice(0, 16),
};
if (form.recurrence === "weekly") body.weekdays = form.weekdays;
if (form.recurrence !== "none") {
  body.until = form.until;
  if (skipped.size > 0) body.starts = kept.map((date) => stampDate(date));
}
const count = await handlerMap.create(body);
onCreated(count);
```

Pole: název, trenér (`Form.Select` z `loadTrainers`), místnost, délka, kapacita, začátek (`datetime-local`), opakování `none` / `daily` / `weekdays` / `weekly`. U `weekly` checkboxy `WEEKDAY_VALUES`. U opakování datum `until` a seznam termínů z `planDates` s vyřazením. Tlačítko kopie týdne není submit. Zavolá `planWeek`, vyřazení je lokální `Set`, uložení pošle zbylé položky jako samostatné `create` s `recurrence: "none"`. Prázdný návrh nic neodešle. Změna trenéra návrh zahodí. Popisky jsou stávající klíče `create.*`.

`toolbar.jsx`: tlačítko `board.new` je `disabled` jen když role není `admin`. `onClick` volá `onCreate` z props.

`view.jsx` drží `creating`. Po `onCreated(count)` zavře modal a ukáže toast `notice.added` nebo `notice.addedMany` s `sessionUnit`.

- [ ] **Step 4: Run tests and build**

Run ze `trainings/client_uxB`: `npm test && npm run build`
Expected: PASS a build 0.

- [ ] **Step 5: Commit**

```bash
git add trainings/client_uxB/src/session trainings/client_uxB/test/create-modal.test.js
git commit -m "Create a class and copy a week from a Bootstrap modal."
```

### Task 11: Členové a permanentky

**Files:**
- Create: `trainings/client_uxB/src/member/use-member-list.js`
- Create: `trainings/client_uxB/src/member/use-list-provider.js`
- Create: `trainings/client_uxB/src/member/list-provider.jsx`
- Create: `trainings/client_uxB/src/member/list/toolbar.jsx`
- Create: `trainings/client_uxB/src/member/list/table.jsx`
- Create: `trainings/client_uxB/src/member/list/grant-dialog.jsx`
- Create: `trainings/client_uxB/src/member/list/revoke-dialog.jsx`
- Create: `trainings/client_uxB/src/member/list/history-modal.jsx`
- Create: `trainings/client_uxB/src/member/list/view.jsx`
- Create: `trainings/client_uxB/src/member/list.jsx`
- Create: `trainings/client_uxB/src/session/list/pass-history-modal.jsx`
- Modify: `trainings/client_uxB/src/session/pass-provider.jsx`
- Modify: `trainings/client_uxB/src/session/list/view.jsx`
- Modify: `trainings/client_uxB/src/app.jsx`

**Interfaces:**
- Consumes: `listMembers`, `addPass`, `revokePass`, `listPassEvents`, `AsyncRegion`, `ReloadButton`, `AppNavbar`
- Produces: `useMemberList()` vrací `{ state, data, error, handlerMap }`. `handlerMap` má `reload`, `grant(userId)`, `revoke(userId)`, `history(userId)`. `grant` a `revoke` po úspěchu zavolají `reload` a vrátí objekt permanentky. `history` vrací `itemList` a do `state` seznamu nesahá. `PassProvider.handlerMap.history()` načte události přihlášeného člena.

- [ ] **Step 1: Write the failing test**

Do `test/copy.test.js` ověř, že člen bez deseti vstupů permanentku nezruší. Pravidlo je v pohledu, čistá funkce ho uzamkne.

```js
import { canRevokePass } from "../src/member/can-revoke-pass.js";

test("revoke is offered only when ten entries remain", () => {
  assert.equal(canRevokePass({ remaining: 10 }), true);
  assert.equal(canRevokePass({ remaining: 9 }), false);
  assert.equal(canRevokePass(null), false);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test trainings/client_uxB/test/copy.test.js`
Expected: FAIL na importu `can-revoke-pass.js`.

- [ ] **Step 3: Build the member page and both histories**

`member/can-revoke-pass.js`:

```js
export function canRevokePass(member) {
  return Boolean(member) && member.remaining >= 10;
}
```

Provider členů je stejná mašina jako rozvrh: `data` začíná `null`, `reload` používá `beginReload` / `finishReload` / `failReload` a `listMembers`. 401 je `clear()`.

`grant` zavolá `addPass(token, userId)`, pak `reload()`, a vrátí objekt z `addPass`. `revoke` stejně s `revokePass`. `history` zavolá `listPassEvents` a vrátí `itemList`. Chybu hodí dál.

`toolbar.jsx`: `Button` s textem `t("members.back")` volá `onBack`. `ReloadButton` má `state`, `hasData={data != null}` a `onReload={() => handlerMap.reload()}`.

`table.jsx` je `Table` v `Card`. Sloupce: jméno, zůstatek, akce. Zůstatek je `member.remaining`, když `member.issued > 0`, jinak `–` a `pass.noneShort`. Akce: historie, přidat, a odebrat jen když `canRevokePass(member)`. Tlačítka volají `onHistory`, `onGrant`, `onRevoke` s členem.

`grant-dialog.jsx` a `revoke-dialog.jsx` jsou `Modal`. Text je `pass.confirmAdd` a `pass.confirmRevoke`. Zrušit a křížek nic nevolají. Potvrdit zavolá `handlerMap.grant` nebo `revoke`. Úspěch: rodič zavře modal a ukáže toast `pass.added` nebo `pass.revoked` s `name` a `count` z vráceného objektu (`remaining`). Neúspěch: toast a modal zůstane.

`history-modal.jsx` má vlastní snapshot. Po otevření `data` je `null` a `state` je `pending`, pak `handlerMap.history(member.id)`. `AsyncRegion` bez reloadu. `pendingLabel` je `pass.historyLoading`. Prázdné pole je `pass.historyEmpty`. Řádky převeď z `trainings/client_ux/src/pass-history.jsx` do `ListGroup`: druh události, čas, delta. Importy z `../format.js` uprav na `../../format.js`.

`view.jsx` složí `AppNavbar` bez čipu permanentky, `toolbar`, `AsyncRegion` s `pendingLabel={t("members.loading")}` a `onStaleError` do toastu. Jeden stav drží otevřený modal: `grant`, `revoke` nebo `history`.

`list.jsx` je `ListProvider` kolem `View`. `View` dostane `onBack`.

`app.jsx` na `/members` renderuje `<MemberList onBack={() => go("/")} />` místo textu `members`.

`pass-history-modal.jsx` na rozvrhu je stejný seznam událostí. Otevře ho tlačítko `pass.history` v čipu. `PassProvider.handlerMap.history` zavolá `listPassEvents(token, session.user.id)`. Modal použije `AsyncRegion` bez reloadu. Čip bez `issued > 0` tlačítko historie pořád ukáže, stejně jako `client_ux`.

- [ ] **Step 4: Run tests and build**

Run ze `trainings/client_uxB`: `npm test && npm run build`
Expected: PASS a build 0.

- [ ] **Step 5: Commit**

```bash
git add trainings/client_uxB/src/member trainings/client_uxB/src/session trainings/client_uxB/src/app.jsx trainings/client_uxB/test/copy.test.js
git commit -m "List members and pass history without hiding a loaded table."
```

### Task 12: README a ověření v prohlížeči

**Files:**
- Create: `trainings/client_uxB/README.md`

**Interfaces:**
- Consumes: hotový klient z tasků 1–11
- Produces: README s příkazem `npx uu-safe-install`, `npm run dev` a adresou `http://localhost:5177/`

- [ ] **Step 1: Write the README**

`trainings/client_uxB/README.md`:

```markdown
# Rozvrh, varianta client_uxB

Stejná aplikace jako `client_ux`. Vykreslení dělá React Bootstrap. Barvy, rámeček a zaoblení drží téma Limetka, Cihla nebo Modř. Téma zůstane v prohlížeči.

```bash
npx uu-safe-install
npm run dev
```

Běží na http://localhost:5177/ a volá API přes proxy na `http://127.0.0.1:4080`.
```

- [ ] **Step 2: Run the suite and the build**

Run ze `trainings/client_uxB`: `npm test && npm run build`
Expected: PASS a build 0.

- [ ] **Step 3: Check the browser against the spec**

Server API musí běžet na `127.0.0.1:4080`. Dev server je `npm run dev` v `trainings/client_uxB`. V prohlížeči na `http://localhost:5177/` projdi:

- Přihlášení `admin` / `admin`. Navbar je neprůhledný. Po odskrolování není nad lištou vidět karta.
- Pás dní zůstane pod navbarem. Klik na den zastaví nadpis dne pod oběma lištami.
- Přepnutí Limetka, Cihla a Modř změní plochu, akcent, text na akcentu, rámeček a zaoblení karty, tlačítka, inputu a modalu. Po obnovení stránky téma zůstane.
- Reload při načteném seznamu nechá karty na místě a na tlačítku Obnovit je spinner. První načtení, dokud data nejsou pole, ukáže jen pending.
- Úspěšná účast ukáže toast a toast sám zmizí.
- Nový trénink, docházka a členové se otevřou jako modal a křížek je zavře bez uložení.
- Odhlášení a přihlášení `adam` / `adam`.

Když některý bod nesedí, oprav ho v tomhle tasku a znovu ho projdi. `client_ux`, `client_bootstrap`, `client_uu5` a server nesahej.

- [ ] **Step 4: Commit**

```bash
git add trainings/client_uxB/README.md
git commit -m "Document how to run the themed Bootstrap schedule."
```
