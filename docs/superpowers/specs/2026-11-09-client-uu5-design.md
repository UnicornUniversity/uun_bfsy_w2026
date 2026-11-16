# uu5 klient rozvrhu

Datum: 2026-11-09

Vedle stávajícího klienta `trainings/client` vznikne druhý frontend `trainings/client_uu5`. Stejné API, stejné přihlášení tokenem, stejné obrazovky. Vykreslení obstarájí knihovny uu5. Plus4U shell ani SPA v tomhle klientovi nejsou.

## Rozhodnutí

- Hostitel je Vite. Dev server poslouchá na portu `5174` se `strictPort`. `/api` se proxyuje na `http://127.0.0.1:4080`.
- Závislosti jsou `uu5g05`, `uu5g05-elements`, `uu5g05-forms`, `uu5tilesg02`, `uu5tilesg02-elements`, `uu5tilesg02-controls`. Verze Reactu a ReactDOM se vezme z `peerDependencies` balíčku `uu5g05`, ne z Reactu 19 ve stávajícím klientovi.
- V `package.json` nesmí být `uu_plus4u5g02`, `uu_plus4u5g02-app` ani `uu_plus4u5g02-elements`.
- Aplikace nemá `*-core` balíček. Obrazovky žijí přímo v `src/`.
- Přihlášení je stávající `POST /api/auth/login`. Odpověď `{ token, user }` se uloží do `sessionStorage`. Odhlášení volá `POST /api/auth/logout` a token smaže.
- Kolem stromu jsou jen `LanguageProvider`, `AlertBus` a `ModalBus`. `RouteProvider`, `withRoute`, `SessionProvider` z Plus4U a `ContentContainer` se nepoužijí.
- Rám stránky je `Uu5Elements.Block`.
- Rozvrh i členové jsou `Uu5TilesElements.List` pod `Uu5Tiles.ControllerProvider` a `Uu5Tiles.ViewProvider`. `Uu5TilesControls.ViewButton` přepíná tabulku a karty. Na šířce `m`–`xl` je výchozí tabulka, na `xs`–`s` karty.
- Data načítá provider přes `calls.js`. `useDataList` se nepoužije, protože API nevrací stránkovaný uuApp `pageInfo`.
- Kontext vzniká přes `Utils.Context.create()` z `uu5g05`.
- Texty jsou v `src/lsi/cs.json` a `src/lsi/en.json`. Výchozí jazyk je čeština. Přepínač je cs / en.
- Stávající `trainings/client` a server se nemění. HTML mockupy se nemění.

## Mimo rozsah

- Katalog aktivit.
- Trvalá týdenní šablona uložená na serveru. Šablonou je aktuální kalendářní týden.
- Plánování z účtu trenéra. Nový trénink má jen administrátor.
- Číslované stránkování a export.

## Skladba

```
trainings/client_uu5/src/
  index.js
  app.js
  calls.js
  lsi/cs.json
  lsi/en.json
  auth/provider.js
  auth/use-auth.js
  auth/login.js
  auth/login/view.js
  session/list.js
  session/list/view.js
  session/list/tile.js
  session/list/create-modal.js
  session/list/delete-dialog.js
  session/list/attendance-modal.js
  session/list-provider.js
  session/use-session-list.js
  session/use-list-provider.js
  member/list.js
  member/list/view.js
  member/list/grant-dialog.js
  member/list/revoke-dialog.js
  member/list/history-modal.js
  member/list-provider.js
  member/use-member-list.js
  member/use-list-provider.js
  utils/session.js
  utils/member.js
```

`app.js` jen složí providery a podle `location.pathname` ukáže přihlášení, rozvrh nebo členy. Na `/members` pustí jen role `admin` a `trainer`. Jinak vrátí na `/`.

`calls.js` opakuje funkce dnešního `trainings/client/src/api.js`: login, logout, me, sessions, confirm, guests, leave, participations, trainers, passes, members, users. Chyba nese `status`, `code` a `message`. Síťová chyba má `status` 0 a `code` `network`.

Pohled nesahá na server. Načtení, vytvoření, smazání, účast a permanentky jdou přes handler v provideru.

## Rozvrh

Provider načte `GET /api/sessions`. Přepínač v liště bloku má tři hodnoty a znovu načte data:

- Všechny: bez query.
- Jen moje: stejný seznam, na klientovi zůstanou řádky s `confirmedByMe`.
- Předchozí: `GET /api/sessions?past=true`.

Řazení podle začátku, názvu a trenéra počítá `ControllerProvider` nad načteným polem. Výchozí je začátek vzestupně.

Sloupce tabulky: začátek, název, trenér, místnost, délka, obsazenost (`taken/capacity`), akce. Karta v `tile.js` ukáže čas, datum, název, řádek trenér · místnost · délka, obsazenost a stejné akce. Text o opakování se nevykresluje.

Akce hodiny, shodně v tabulce a na kartě:

- **Jdu** volá confirm. **Nejdu** volá leave. Hosté se nastavují až po potvrzení vlastní účasti.
- Tlačítka účasti zmizí, když `session.trainerId === user.id`.
- Administrátor je může použít i po začátku hodiny. Ostatní jen dokud hodina nezačala.
- **Docházka** otevře jeden `attendance-modal.js` na celý seznam. Modal dostane id hodiny a sám nenačítá seznam rozvrhu. Účastníky načte provider hodiny, ne buňka.
- Personál vidí u osoby „Z permanentky“ nebo „Bez vstupů“. Zůstatek permanentky v docházce není. Odebrat vidí jen personál.
- Člen vidí jména a počty hostů. Odebrat nevidí.
- **Smazat** vidí jen administrátor. Tlačítko má význam negative. `delete-dialog.js` pojmenuje hodinu a datum. U řady doplní, že ostatní termíny zůstanou. Zrušit a křížek nic nesmažou. Potvrzení volá `DELETE /api/sessions/:id` a řádek zmizí.

Nový trénink je v liště jen pro administrátora a otevře `create-modal.js`. Formulář je `Uu5Forms.Form.Provider` v modalu. Pole: název, trenér, místnost, délka, kapacita, začátek, opakování. Aktivita ve formuláři není. Opakování `none`, `daily`, `weekdays`, `weekly`. U `weekly` jsou dny v týdnu. U opakování je datum „do“ a seznam termínů s vyřazením. Odeslání volá `POST /api/sessions` se stejným tělem jako dnešní klient. `activity` se neposílá.

Převzít z tohoto týdne je samostatné tlačítko, ne submit formuláře. Spočítá se z načtených hodin vybraného trenéra. Týden je pondělí 00:00 až další pondělí 00:00 v místním čase. Každá hodina se posune o 7 kalendářních dní (`setDate`, ne přičtení milisekund). Hodina, jejíž příští výskyt už v dalším týdnu ve stejnou místní minutu je, se do návrhu nedostane a v textu se řekne, kolik jich už je. Prázdný týden trenéra řekne, že žádný trénink nemá. Změna trenéra návrh zahodí. Vyřadit schová jeden navrhovaný termín. Naplánovat příští týden uloží zbylé jako samostatné hodiny (`recurrence: "none"`). Když je návrh prázdný, tlačítko nic neodešle.

## Členové

Provider načte `GET /api/members`. Sloupce: jméno, zůstatek, akce. Karta ukáže totéž. Text zůstatku je „Na permanentce zbývá {count} {vstupů}“. Člen bez permanentky má velké „–“ a popisek „Bez permanentky“.

- Přidat otevře `grant-dialog.js`. Text: „{name} dostane permanentku na 10 vstupů. Vstupy z dnešních tréninků se z ní odečtou.“ Potvrzení volá `POST /api/passes`.
- Odebrat je vidět, jen když `remaining >= 10`. Text: „{name} přijde o jeden nepoužitý balíček 10 vstupů.“ Potvrzení volá `DELETE /api/passes/:userId`.
- Historie otevře jeden `history-modal.js` a načte `GET /api/passes/:userId/events`.
- Zrušit a křížek u obou dialogů nic nemění.

## Chyby

- Odpověď 401 smaže session a ukáže přihlášení.
- Ostatní chyby zůstanou v otevřeném dialogu nebo jako alert. Zavření dialogu není úspěch.
- Když Naplánovat příští týden spadne uprostřed série jednotlivých vytvoření, dialog zůstane otevřený a už uložené hodiny se nevrací. Další pokus přeskočí minuty, které už v dalším týdnu jsou.
- Trenér, který potvrdí vlastní hodinu, dostane 409 `trainer`. Tlačítko pro ten případ na vlastní hodině není. Kdyby odpověď stejně přišla, alert řekne, že trenér té hodiny se do účastníků nepočítá.

## Ověření

Proti běžícímu API na `127.0.0.1:4080`, v prohlížeči na `http://localhost:5174/`:

- Přihlášení `admin` / `admin`, čeština, rozvrh jako tabulka.
- Zúžení pod breakpoint karet a přepínač pohledu ukážou kartu bez řádku o opakování.
- Nový trénink se zruší bez uložení.
- Převzetí týdne se ověří na jedné dočasné hodině v aktuálním týdnu. Po uložení se zdroj i kopie smažou. Kruháč, Yoga flow a Evening mobility se nemažou.
- Dialog smazání se jednou zruší a hodina zůstane.
- Docházka na existující hodině se otevře a zavře bez odebrání Jany.
- Členové: dialog přidání permanentky Petrovi se otevře a zruší. Jana má 9 vstupů, odebrání u ní není.
- Odhlášení a přihlášení `adam` / `adam`: u vlastního Kruháče není Jdu, u cizí hodiny je.
- Nakonec je přihlášený admin, dialogy zavřené, filtr Všechny.

## Hotovo, když

`trainings/client` se nezměnil. `client_uu5` se spustí na 5174, používá jen vyjmenované uu5 knihovny a projde ověřením výše.
