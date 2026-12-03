# Logy klienta v trainings

Datum: 2026-11-18

`client_uxB` a `trainings/server` dostanou jednu frontu záznamů. Klient do ní posílá pád rozhraní a délku vytvoření termínu. Administrátor je čte na cestě `/logs`. Zapomenuté heslo v tomhle kroku není. Ostatní klienti (`client_ux`, `client_bootstrap`, `client_uu5`) se nemění.

## Rozhodnutí

- Jedna kolekce `logs`, jeden `POST /api/logs`, jeden `GET /api/logs`. Druh záznamu je pole `kind`: `error` nebo `measure`.
- Zapisuje každý přihlášený uživatel. Čte jen administrátor.
- Server drží nejvýš 200 záznamů. Reset dema kolekci vyprázdní.
- Chyby z toastu, validace a selhání API se nezapisují. Zapisuje se pád panelu na servisní obrazovce, `window.onerror`, `unhandledrejection` a úspěšné vytvoření termínu.
- Délka se měří od připojení `CreateModal` do úspěšného zavření. Zrušení formuláře se nezapisuje.
- Odeslání logu, které selže, uživatel nevidí a další log se z toho nezakládá.

## Mimo rozsah

- Zapomenuté heslo a e-mail.
- Druhý endpoint, druhá kolekce, OpenTelemetry, mazací tlačítko na obrazovce.
- Logování toastů a validačních hlášek.
- Změna `client_ux`, `client_bootstrap` a `client_uu5`.
- Test kliknutí v prohlížeči. Klient nemá běh rozhraní, jen `node --test`.

## Záznam a API

Dokument v `logs`:

| pole | význam |
|---|---|
| `at` | čas zápisu na serveru, ISO řetězec |
| `kind` | `error` nebo `measure` |
| `name` | u chyby z boundary `ui`, u chyby z window `window`, u měření `session.create` |
| `userId`, `username` | přihlášený uživatel, z tokenu, ne z těla |
| `message`, `stack` | u chyby, jinak `null` |
| `durationMs` | u měření, jinak `null` |

`userId` a `username` bere server z `req.user`. Tělo je nesmí přepsat. Heslo, token ani tělo jiného požadavku se neukládá. Pole, která tělo navíc obsahuje, se ignorují.

`POST /api/logs` vyžaduje přihlášení. Bez tokenu vrací `401` s `error: "unauthenticated"`. Odpověď úspěchu je `204` a prázdné tělo.

Tělo musí být objekt. `kind` je přesně `error` nebo `measure`. `name` je řetězec, po ořezání mezer dlouhý 1 až 80 znaků. Jiný `kind`, chybějící `name`, prázdné `name` i `name`, které není řetězec, vrací `400` s `error: "invalidDtoIn"`. `userId` se ukládá jako `String(req.user._id)`, `username` jako `req.user.username`.

U `error` jsou `message` a `stack` volitelné řetězce. Chybí-li, uloží se `null`. Neřetězec vrací `400`. `message` se ořízne na 500 znaků, `stack` na 4000, podle délky JavaScriptového řetězce, bez výpustky. `durationMs` v těle chyby se ignoruje a uloží se `null`.

U `measure` je `durationMs` povinné číslo a `Number.isInteger` ho přijme, hodnota je `>= 0`. Řetězec `"10"` neprojde. Chybí-li, není celé, nebo je záporné, odpověď je `400` a dokument se neuloží. Hodnota nad 86 400 000 se uloží jako 86 400 000. `message` a `stack` se u měření ignorují a uloží se `null`.

Po vložení server nechá nejvýš 200 dokumentů. Pořadí je `at` sestupně, při shodě `_id` sestupně. Zbytek smaže. `prepareDatabase` založí index na `at`. `resetDatabase` zavolá na `logs` `deleteMany({})`, takže reset dema i `beforeEach` v testech frontu vyprázdní.

`GET /api/logs` smí jen administrátor. Trenér i člen dostanou `403` s `error: "forbidden"`. Bez tokenu `401`. Odpověď:

```json
{
  "itemList": [],
  "summary": {
    "name": "session.create",
    "count": 0,
    "lastDurationMs": null,
    "medianDurationMs": null
  }
}
```

`itemList` jsou všechny uložené záznamy, nejnovější první, stejné pořadí jako při ořezu. Položka má `id` (řetězec `_id`), `at`, `kind`, `name`, `userId`, `username`, `message`, `stack`, `durationMs`.

`summary` počítá jen uložené dokumenty s `kind: "measure"` a `name: "session.create"`. `count` je jejich počet. `lastDurationMs` je `durationMs` nejnovějšího z nich, nebo `null`. `medianDurationMs` je medián jejich délek: lichý počet vezme prostřední po seřazení vzestupně, sudý počet vezme průměr dvou prostředních a zaokrouhlí ho `Math.round` na celé milisekundy. U nuly je `null`. Měření s jiným `name` v souhrnu není, v `itemList` ano.

## Klient

Nové soubory:

```
trainings/client_uxB/src/log/
  report.js
  format-duration.js
  crash-panel.jsx
  use-log-list.js
  view.jsx
  list.jsx
```

`report.js` exportuje `createReporter(post)`. Vrácený objekt má `setToken(token)` a `async report(entry)`. `report` nikdy nehází. Bez tokenu `post` nezavolá a vrátí `false`. S tokenem zavolá `post(token, entry)`, po splnění vrátí `true` a po odmítnutí vrátí `false`. Modul drží jednu výchozí instanci, jejíž `post` je `api.postLog`. `AuthProvider` při každé změně session zavolá `setToken` s tokenem, nebo s `null` po odhlášení.

`api.postLog(token, body)` je `POST /api/logs`. `api.listLogs(token)` je `GET /api/logs`.

`main.jsx` ještě před `createRoot` jednou zaregistruje `error` a `unhandledrejection` na `window`. Oba volají `report` s `kind: "error"` a `name: "window"`. U `Error` je zpráva `error.message` a stack `error.stack`. U rejection, jejíž `reason` není `Error`, je zpráva `String(reason)` a stack se neposílá. Listener visí v `main.jsx`, ne v komponentě, aby StrictMode nezaložil dva.

Panel na servisní obrazovce má vlastní error boundary, třídu, protože boundary musí být třída. Tlačítko přepne stav a dítě při vykreslení hodí `new Error("The log panel crashed on purpose.")`. Boundary v `componentDidCatch` pošle `kind: "error"`, `name: "ui"`, `message` a `stack` a počká na návratovou hodnotu `report`. `true` ukáže `logs.crashed` a obnoví seznam. `false` ukáže `logs.notWritten`, seznam nechá být a toast neukáže. V obou případech je v panelu tlačítko, které boundary vynuluje. Zbytek obrazovky boundary neobepíná. Chybu chycenou boundary window už nedostane, proto jeden pád není v logu dvakrát.

`CreateModal` si při připojení uloží `Date.now()` do refu. Inicializace je na refu, ne v efektu. Tři úspěšné cesty (jeden termín, šablona týdne, přenos rozvrhu) volají `finish(count)` a `onCreated` přímo nevolají. `finish` není `async`. Zavolá `report` s `kind: "measure"`, `name: "session.create"` a `durationMs: Math.max(0, Date.now() - startedAt)`, na výsledek nečeká, a potom zavolá `onCreated(count)`. Zrušení, validace a chyba API `finish` nevolají. Tlačítko zrušení zůstane `onClick={onHide}`.

`format-duration.js` exportuje `formatDuration(ms, locale)`. Pod 1000 ms vrátí celé číslo a ` ms`. Od 1000 ms vrátí sekundy na jedno desetinné místo přes `toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })` a ` s`. `999` a `en` je `999 ms`. `1000` a `en` je `1.0 s`. `1000` a `cs` je `1,0 s`.

## Servisní obrazovka

Cesta je `/logs`. V `Shell` ji smí vykreslit jen `session.user.role === "admin"`. Trenér a člen, kteří na ni přijdou, uvidí rozvrh a efekt přepíše adresu na `/`, stejným způsobem jako `/members` pro nestaff.

Tlačítko `logs.open` je v `session/list/toolbar.jsx`, jen pro administrátora, hned za tlačítkem členů. Otevře `/logs`.

Stránka používá `AppNavbar` a v liště tlačítko zpět na `/`. Načtení jde přes `AsyncRegion`: čekání, chyba s obnovením, hotovo. Data bere `use-log-list.js` z `listLogs`, se stavy jako seznam členů.

Shora dolů:

1. Panel úmyslné chyby.
2. Souhrn `session.create`: počet, poslední délka, medián. Při `count === 0` je věta, že měření ještě není, a tři čísla se nevykreslí.
3. Chyby, z `itemList` kde `kind === "error"`, v pořadí odpovědi. Řádek ukáže místní čas přes `toLocaleString(locale)`, `username`, `name` a `message`. Stack je v `<details>`, sbalený. Prázdný seznam má vlastní větu.
4. Měření, z `itemList` kde `kind === "measure"`, v pořadí odpovědi. Řádek ukáže místní čas, `username`, `name` a `formatDuration(durationMs, locale)`. Prázdný seznam má větu `logs.emptyMeasures`.

Stránkování ani mazání na obrazovce není.

Texty v `i18n.jsx`, anglicky i česky:

| klíč | en | cs |
|---|---|---|
| `logs.open` | Logs | Logy |
| `logs.back` | Back to the board | Zpět na rozvrh |
| `logs.loading` | Loading logs. | Načítám logy. |
| `logs.crash` | Break this panel | Shodit tento panel |
| `logs.crashed` | The error was written to the log. | Chyba se zapsala do logu. |
| `logs.notWritten` | The error was not written. | Chyba se nezapsala. |
| `logs.again` | Try again | Znovu |
| `logs.summary` | Creating a training | Vytvoření termínu |
| `logs.count` | Count | Počet |
| `logs.last` | Last | Poslední |
| `logs.median` | Median | Medián |
| `logs.emptyMeasure` | No measurement yet. | Zatím žádné měření. |
| `logs.errors` | Errors | Chyby |
| `logs.measures` | Measurements | Měření |
| `logs.emptyErrors` | No errors. | Žádné chyby. |
| `logs.emptyMeasures` | No measurements. | Žádná měření. |
| `logs.stack` | Stack | Stack |

`logs.back` má stejný text jako `members.back` a vrací na `/`. Klíč je vlastní, aby obrazovka logů neimportovala texty členů.

## Testy

Serverové testy přibudou do stávajícího `describe` v `trainings/server/test/api.test.js`. Sdílejí paměťovou MongoDB a `resetDatabase` v `beforeEach`.

- Člen zapíše chybu s `message` a `stack`. Administrátor v `GET` vidí `kind: "error"`, `username` toho člena, zprávu, stack a `durationMs: null`.
- Měření `10`, `30`, `20` v tomto pořadí dají `count: 3`, `lastDurationMs: 20`, `medianDurationMs: 20`. Dvě měření `10` a `40` dají medián `25`.
- Prázdná fronta má `count: 0` a obě délky `null`.
- Trenér na `GET` dostane `403`. Anonym na `POST` dostane `401`.
- Špatný `kind`, měření bez `durationMs` a záporná délka vrací `400` a nic neuloží.
- Délka `86400001` se uloží jako `86400000`. Zpráva delší než 500 znaků se uloží oříznutá na 500. Stack delší než 4000 se uloží oříznutý na 4000.
- 201. zápis smaže nejstarší podle `at`, při shodě podle `_id`. Administrátor po existujícím záznamu zavolá `POST /api/admin/reset` a další `GET` má prázdné `itemList`.

Klientské testy v `trainings/client_uxB/test/`:

- `formatDuration(999, "en")` je `999 ms`, `formatDuration(1000, "en")` je `1.0 s`, `formatDuration(1000, "cs")` je `1,0 s`.
- `createReporter`: `setToken(null)` a `report` nezavolá `post` a vrátí `false`. `setToken("t")` a `post`, který odmítne, nechá `report` doběhnout a vrátit `false`. Splněný `post` vrátí `true`.
- Čtení zdroje, ve stylu `test/shell.test.js`: `app.jsx` pustí `/logs` jen při `role === "admin"`, `toolbar.jsx` vykreslí `logs.open` jen pro administrátora, `create-modal.jsx` má na třech úspěšných cestách `finish(` a tlačítko zrušení má `onClick={onHide}`, `crash-panel.jsx` obsahuje `The log panel crashed on purpose.` a `componentDidCatch`.

Medián se na klientu nepočítá. Test kliknutí v prohlížeči není.
