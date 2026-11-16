# client_uxB

Datum: 2026-11-12

Vedle `trainings/client_ux` vznikne `trainings/client_uxB`. Stejné API, stejné přihlášení tokenem, stejné obrazovky a stejné texty. Vykreslení obstará React Bootstrap 2 a Bootstrap 5.3. Vzhled drží pojmenované téma přepínané za běhu. `client_ux` zůstane ručně stylovaná varianta. `client_bootstrap` zůstane Bootstrap bez vlastního tématu.

## Rozhodnutí

- Hostitel je Vite. Dev server poslouchá na portu `5177` se `strictPort`. `/api` se proxyuje na `http://127.0.0.1:4080`.
- Závislosti jsou `bootstrap` `^5.3.8`, `react-bootstrap` `^2.10.10`, `react` a `react-dom` `^19.1.0`, stejně jako v `client_bootstrap`. Instalace jde přes `npx uu-safe-install`. Sass pipeline není.
- Funkce a věty se převezmou z `client_ux`: přihlášení, rozvrh, účast, hosté, docházka, mazání jedné hodiny, nový trénink, kopie týdne, členové, permanentky, čeština a angličtina. Pravidla, kdo které tlačítko vidí, se nemění.
- Pohled na server nesahá. Načtení a změny jdou přes handler v provideru, stejně jako v `client_uu5`.
- Kontext seznamu nese `state` (`pending`, `error`, `ready`), `data`, `error` a `handlerMap`. `data` začíná jako `null`. Prázdné pole je hotový výsledek.
- `state` mění jen načtení toho seznamu. Chyba akce nad řádkem nebo ve formuláři jde do toastu a seznam nepřepne. Modal při takové chybě zůstane otevřený.
- Téma je atribut `data-theme` na `<html>` a sada CSS proměnných. Uloží se do `localStorage` pod klíčem `gym-training-uxb-theme`. Výchozí je `lime`. Na serveru téma není.
- Jeden soubor obsahuje jeden komponent. `view.jsx` jen skládá ostatní soubory a drží otevření modalů.
- `trainings/client`, `client_ux`, `client_bootstrap`, `client_uu5` a server se nemění.

## Mimo rozsah

- Pixelová kopie `client_ux`. `client_uxB` je tematizovaný Bootstrap.
- Uložení tématu u organizátora na serveru.
- Sass build a samostatné CSS na každou tělocvičnu.
- Změna zobrazení `pending` v `client_uu5`. Tam seznam při `pending` dál mizí.
- Katalog aktivit, trvalá týdenní šablona, plánování z účtu trenéra, stránkování, export.

## Skladba

```
trainings/client_uxB/src/
  main.jsx
  app.jsx
  api.js
  i18n.jsx
  ui/async-region.jsx
  ui/reload-button.jsx
  ui/toasts.jsx
  ui/navbar.jsx
  theme/provider.jsx
  theme/use-theme.js
  theme/themes.css
  auth/provider.jsx
  auth/use-auth.js
  auth/login.jsx
  session/list-provider.jsx
  session/use-session-list.js
  session/use-list-provider.js
  session/pass-provider.jsx
  session/use-pass.js
  session/list/view.jsx
  session/list/toolbar.jsx
  session/list/day-nav.jsx
  session/list/day-section.jsx
  session/list/card.jsx
  session/list/create-modal.jsx
  session/list/attendance-modal.jsx
  session/list/delete-dialog.jsx
  session/list/pass-history-modal.jsx
  member/list-provider.jsx
  member/use-member-list.js
  member/use-list-provider.js
  member/list/view.jsx
  member/list/toolbar.jsx
  member/list/table.jsx
  member/list/grant-dialog.jsx
  member/list/revoke-dialog.jsx
  member/list/history-modal.jsx
```

`app.jsx` složí `LocaleProvider`, `ThemeProvider`, `AuthProvider` a `ToastProvider`. Podle `location.pathname` ukáže přihlášení, rozvrh nebo členy. Na `/members` pustí jen role `admin` a `trainer`. Jinak vrátí na `/`.

`api.js` je kopie volání z `client_ux/src/api.js`. Chyba nese `status`, `code` a `message`.

## Téma

Každé téma nastaví na `<html>`:

| Proměnná | Význam |
|---|---|
| `--uxb-page` | pozadí stránky, `--bs-body-bg` |
| `--uxb-ink` | text, `--bs-body-color` |
| `--uxb-muted` | vedlejší text, `--bs-secondary-color` |
| `--uxb-surface` | karta, modal, dropdown, toast, navbar |
| `--uxb-border` | `--bs-border-color` |
| `--uxb-border-width` | `--bs-border-width` |
| `--uxb-radius` | `--bs-border-radius`, `--bs-border-radius-sm`, `--bs-border-radius-lg`, `--bs-border-radius-xl` i `--bs-border-radius-xxl` mají tuto jednu hodnotu; pill zůstane `50rem` |
| `--uxb-primary` | akcent |
| `--uxb-primary-hover` | hover akcentu |
| `--uxb-primary-active` | stisk akcentu |
| `--uxb-on-primary` | text a ikona na akcentu |
| `--uxb-link` | barva odkazu a focus ring |

Karta, input, modal, dropdown, toast a navbar berou plochu, rámeček a zaoblení z těchto proměnných. `--bs-card-bg`, `--bs-modal-bg` a `--bs-dropdown-bg` se nastaví na `--uxb-surface`, protože v Bootstrapu jinak sledují `--bs-body-bg`. Navbar má neprůhledné `--uxb-surface`.

Bootstrap 5.3 má barvu `.btn-primary`, aktivní položky nav a dropdownu, aktivní položky list group, zaškrtnutého checkboxu a focus inputu zapsanou jako hex v komponentě. Samotné `--bs-primary` je nepřebarví. `themes.css` proto jedním společným blokem napojí tyto komponenty na `--uxb-primary`, `--uxb-on-primary` a hover/active. Zaškrtnutá fajfka a tečka v radiu mají barvu `--uxb-on-primary`. Na limetkové žluti je to tmavý ink, ne bílá.

Tři témata:

| | Limetka `lime` | Cihla `clay` | Modř `navy` |
|---|---|---|---|
| stránka | `#e4efe4` | `#f6efe6` | `#e8eef6` |
| text | `#17211a` | `#2a2118` | `#142033` |
| vedlejší text | `#5c675e` | `#6e6256` | `#5a6a80` |
| plocha | `#ffffff` | `#fffaf5` | `#ffffff` |
| rámeček | `#d5e0d4` | `#e4d5c4` | `#d0d9e6` |
| šířka rámečku | `1px` | `1px` | `2px` |
| zaoblení | `1rem` | `0.375rem` | `0.125rem` |
| akcent | `#d6f25c` | `#c46a12` | `#1d4e89` |
| text na akcentu | `#1c2b08` | `#ffffff` | `#ffffff` |
| hover | `#c4e24a` | `#a85a0f` | `#184274` |
| active | `#b0cc38` | `#8c4b0c` | `#14365f` |
| odkaz | `#1e5c32` | `#c46a12` | `#1d4e89` |

Přepínač je `Dropdown` se třemi položkami. Popisky jsou „Limetka / Lime“, „Cihla / Clay“, „Modř / Navy“. Na rozvrhu a na členech je v navbaru. Na přihlášení je v hlavičce karty, spolu s přepínačem jazyka.

## Lišta, kalendář, toast

Přihlášení je vystředěná `Card` na výšku viewportu. Fixed navbar na ní není.

`ui/navbar.jsx` je `Navbar` `fixed-top` pro rozvrh a členy. `z-index` je 1030, lišta začíná na horní hraně viewportu a má neprůhlednou plochu. Vlevo je název aplikace. Vpravo je přepínač tématu, jazyk a odhlášení. Na rozvrhu je vlevo pod názvem jméno, role a čip permanentky. `toolbar.jsx` dané stránky je druhý řádek téhož navbaru: na rozvrhu rozsah (všechny / moje / předchozí), nový trénink, členové a Reload; na členech návrat a Reload. Obsah stránky má `padding-top` rovný výšce celého navbaru. Výšku měří `ResizeObserver` na prvku navbaru a zapíše ji do `--uxb-navbar-height`, protože na úzké šířce se lišta zalamuje.

Pás dní je ve toku stránky a pak `position: sticky` s `top: var(--uxb-navbar-height)` a `z-index: 2`. Nemá `scroll-snap`. Vodorovný posun zůstane, když se dny nevejdou. Sekce dne má `scroll-margin-top` rovný výšce navbaru plus výšce pásu. Klik na den tedy zastaví nadpis pod oběma lištami. Pás dní je na stránce jen když seznam má aspoň jeden den.

Menu účasti a hostů je `Dropdown`. Jeho vrstva zůstane na výchozím `z-index` Bootstrapu (1000), tedy nad pásem dní a pod navbarem. `popperConfig.strategy` je `fixed`, ať menu nezmizí pod overflow předka.

Toast je `ToastContainer` `position="top-center"`, odsazený pod navbar. Úspěch zmizí po 4 sekundách, chyba po 6. Úspěch má `role="status"`, chyba `role="alert"`. Toast hlásí výsledek akce a chybu načtení, když už seznam na stránce je. Načítání seznamu toast není.

## Načítání

`AsyncRegion` je jediné místo, které z `state` a `data` skládá obrazovku.

| `data` | `state` | Obraz |
|---|---|---|
| `null` | `pending` | spinner a věta, že se načítá; seznam se nevykreslí |
| pole | `pending` | původní seznam; `ReloadButton` ukazuje spinner a je zakázané |
| `null` | `error` | text chyby a `ReloadButton`; seznam se nevykreslí |
| pole | `error` | původní seznam, toast s chybou, `ReloadButton` ve variantě `danger` |
| pole | `ready` | seznam, `ReloadButton` v klidové variantě |

`reload` nastaví `state` na `pending` a nesmaže `data` ani `error`. Úspěch zapíše nové pole, `error` na `null` a `state` na `ready`. Neúspěch zapíše objekt chyby do `error`, nechá `data` a nastaví `state` na `error`. Odpověď 401 smaže session a ukáže přihlášení, bez toastu.

`ReloadButton` volá `handlerMap.reload`. Text je „Obnovit“ / „Reload“. Je v liště rozvrhu a v liště členů. Po dobu `pending` je zakázané. Řádky seznamu se dál dají použít. Věta u spinneru při prvním načtení je stávající `board.loading`, na členech věta ve stejném tvaru.

Přepínač „Předchozí“ mění query `past` a volá stejný `reload`. „Jen moje“ je filtr `confirmedByMe` nad aktuálním polem a server nevolá.

## Rozvrh

`SessionListProvider` obalí jen stránku rozvrhu. `handlerMap` umí `reload`, `confirm`, `leave`, `setGuests`, `loadRoster`, `setAttendance`, `remove`, `create`, `loadTrainers` a `planWeek`. Těla volání jsou ta z `client_ux`. Po `create` a po smazání provider seznam znovu načte. Účast a hosté vymění jeden řádek, bez `pending` celého seznamu.

`PassProvider` je druhý kontext na stejné stránce, se stejnou trojicí pro `GET` permanentky přihlášeného člena. `data` je objekt permanentky, nebo `null`. Čip si pravidlo skládá sám, `AsyncRegion` je pro seznamy:

- `null` a `pending`: malý spinner na místě čipu
- objekt a `pending`: poslední zůstatek a malý spinner
- `null` a `error`: čip není, chyba je toast
- objekt a `error`: poslední zůstatek a toast

Chyba permanentky neschová rozvrh. Historie permanentky je modal a načte události až po otevření.

Karta hodiny je `Card`. Nový trénink, docházka, smazání a historie jsou `Modal`.

Docházka má vlastní `state` / `data` / `error` uvnitř modalu a obalí seznam do `AsyncRegion`. Tlačítko Reload v modalu není. Neúspěch ukáže text v těle modalu. Zavření a nové otevření načte docházku znovu.

## Členové

`MemberListProvider` obalí jen stránku členů. `handlerMap` umí `reload`, `grant`, `revoke` a `history`. `grant` a `revoke` po úspěchu zavolají `reload`. Historie se načte až v modalu.

Tabulka je `Table` v `Card`. Přidat, odebrat a historie jsou `Modal`.

## Ověření

Proti běžícímu API na `127.0.0.1:4080`, v prohlížeči na `http://localhost:5177/`:

- Přihlášení `admin` / `admin`. Rozvrh má neprůhledný navbar. Po odskrolování není nad lištou vidět karta.
- Pás dní zůstane pod navbarem. Klik na den zastaví nadpis dne pod lištou, ne pod ní schovaný.
- Přepnutí Limetka, Cihla a Modř změní plochu, akcent, text na akcentu, rámeček i zaoblení karty, tlačítka, inputu a modalu. Po obnovení stránky téma zůstane.
- Reload při načteném seznamu nechá karty na místě a na tlačítku je spinner. První načtení, dokud `data` není pole, ukáže jen pending.
- Úspěšná účast ukáže toast a toast sám zmizí. Chyba načtení při viditelném seznamu nechá seznam a toast; Reload zůstane ve variantě danger, i když toast zmizí.
- Nový trénink, docházka a členové se otevřou jako modal Bootstrapu a křížek je zavře bez uložení.
- Odhlášení a přihlášení `adam` / `adam`.

`npm run build` v `trainings/client_uxB` projde.

## Hotovo, když

`client`, `client_ux`, `client_bootstrap`, `client_uu5` a server jsou beze změny. `client_uxB` běží na 5177, komponenty obrazovek jsou z React Bootstrapu, tři témata jedou z `themes.css` a seznamy drží pravidlo `AsyncRegion`.
