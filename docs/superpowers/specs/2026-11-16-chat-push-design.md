# Chat SSE a Chat WebSocket

Datum: 2026-11-16

Vedle `sudoku` a `trainings` vzniknou dvě samostatné demo aplikace, `chat-sse` a `chat-ws`. Obě jsou jedna společná místnost. Liší se jen kanálem, kterým nová zpráva dorazí do ostatních oken: Server-Sent Events, nebo WebSocket. Kód se nesdílí. `sudoku` a `trainings` se nemění.

## Rozhodnutí

- Každá aplikace má vlastní Express server a vlastního Vite klienta. Server je CommonJS jako `trainings/server`. Klient je JSX, `type: module`, bez TypeScriptu.
- Porty jsou pevné. SSE server `4090`, klient `5180`. WebSocket server `4091`, klient `5181`. Obojí poslouchá jen na `127.0.0.1`, klient má `strictPort` a `host: "127.0.0.1"`. Stránka se otevírá na `http://127.0.0.1:5180` nebo `http://127.0.0.1:5181`. `localhost` není povolený původ.
- REST jde přes Vite proxy `/api` na výchozí port svého serveru. Živý kanál přes proxy nejde. `EventSource` a `WebSocket` se připojí přímo na port serveru, aby proud nebyl buffrovaný a byl vidět v Network panelu.
- SSE posílá `Access-Control-Allow-Origin: http://127.0.0.1:5180`. WebSocket přijme upgrade jen z `Origin: http://127.0.0.1:5181` a jiný handshake zavře.
- Odeslání je v obou demech `POST`. Push je jen příjem. Zpráva, kterou klient pošle po WebSocketu, se ignoruje.
- Jména jsou Anna, Eva a Petr. Heslo není. Server jméno zkontroluje proti tomuto seznamu.
- Závislosti klienta jsou `react` a `react-dom` `^19.1.0`, `vite` `^6.3.5`, `@vitejs/plugin-react` `^4.7.0`. Server má `express` `^5.1.0`. Jen `chat-ws` má navíc `ws` `^8.18.0`. Node je `>=20`. Instalace jde přes `npx uu-safe-install`.
- `server.js` čte `PORT`. Když chybí, použije výchozí port aplikace. Test předá port `0`.

## Mimo rozsah

- Vlákna odpovědí, úprava a mazání zpráv, víc místností, stránkování.
- Přihlášení a systémová notifikace prohlížeče.
- Sdílená knihovna mezi oběma demy.
- Spuštění na jiném hostu než `127.0.0.1`. Klient má adresu proudu zapsanou natvrdo na výchozí port.
- Test, který by čekal na ping posílaný každých 15 s.

## Úložiště

Soubor `server/data/messages.json` má tvar `{ "nextId": 1, "messages": [] }`. Když adresář nebo soubor chybí, server založí prázdný stav. `server/.gitignore` obsahuje `data/messages.json`.

Zpráva je `{ "id": 1, "author": "Anna", "text": "Ahoj", "createdAt": "<ISO>" }`. `id` začíná na 1 a roste po jedné. `createdAt` je `toISOString()` v okamžiku zápisu.

Zápisy i dohánění při připojení jdou za sebou jednou frontou, ať se zpráva neztratí ani nepošle dvakrát. Server zapíše `messages.json.tmp` vedle cíle a přejmenuje ho na `messages.json`. Když přejmenování selže, odpověď je `500` a odběratelé nic nedostanou.

Tři jména žijí v jedné konstantě na serveru. Z ní čte `GET /api/users` i kontrola `author`. `author` musí být přesně jedno z nich. `text` musí být string. Server ho ořízne a přijme délku 1 až 500 znaků. Jiný typ, jiné jméno, prázdný text i tělo, které není JSON, vrací `400` a soubor nezmění. Další pole v těle se ignorují.

Chybové tělo je JSON `{ "error": "invalid", "message": "..." }` pro `400` a `{ "error": "failed", "message": "..." }` pro `500`.

## Rozhraní

`GET /api/users` vrací `["Anna", "Eva", "Petr"]`.

`GET /api/messages` vrací pole zpráv seřazené podle `id`. `nextId` v odpovědi není.

`POST /api/messages` s `{ "author", "text" }` uloží zprávu, rozešle ji odběratelům a vrátí ji se stavem `201`.

`GET /api/stream` u SSE je proud. U WebSocketu je na stejné cestě upgrade. Obyčejný GET bez upgrade na WebSocket serveru vrací `400`.

Hodnota `after` je nezáporné celé číslo. Chybí-li, je prázdná nebo to číslo není, platí `0`. U SSE má hlavička `Last-Event-ID` přednost před query `after`, když je v ní platné číslo. Při připojení server ve stejné frontě jako zápis přečte zprávy s vyšším `id`, zaregistruje odběratele a teprve potom frontu pustí. Dožení je pošle v pořadí `id`. Zpráva uložená až po registraci jde jen jako živá událost.

SSE událost:

```
id: 4
event: message
data: {"id":4,"author":"Eva","text":"Ahoj","createdAt":"2026-11-16T07:47:00.000Z"}

```

Hlavičky proudu jsou `Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-cache`, `Connection: keep-alive` a `X-Accel-Buffering: no`. Každých 15 s server zapíše komentář `: ping` bez pole `id`. Odpojení klienta odběratele smaže.

WebSocket posílá `{ "type": "message", "message": { "id", "author", "text", "createdAt" } }`. Každých 15 s server pošle protokolový ping. Jiný `Origin` upgrade ukončí. Odpojení smaže odběratele.

## Klient

Strom je v obou klientech stejný. Liší se `use-stream.js`, nadpis a klíče.

```
client/src/
  main.jsx
  app.jsx
  api.js
  add-message.js
  use-stream.js
  styles.css
```

Načtení stáhne uživatele i zprávy. Než obě odpovědi dorazí, na místě seznamu je `Načítám zprávy.` a formulář ani stav spojení se nevykreslí. Selhání kteréhokoli požadavku ukáže `Server neběží.` a tlačítko `Znovu`. Seznam se nevykreslí. Úspěch otevře proud s `after` rovným nejvyššímu `id`, nebo `0`, když je místnost prázdná.

`add-message` vloží zprávu podle `id`. Když už `id` v seznamu je, vrátí totéž pole. Odpověď POST i událost proudu jdou přes tuto funkci. Výběr jména proud nepřepojuje a seznam nefiltruje. Jméno je jen autor dalších zpráv.

`use-stream.js` se po odpojení efektu zavře a zruší časovač. SSE nechá reconnect na `EventSource`. Ten při něm pošle `Last-Event-ID`. WebSocket po zavření otevře nové spojení s `after` na posledním známém `id`, s odstupem 1 s, 2 s, 4 s a dál 8 s. Úspěšné otevření vrátí odstup na 1 s. Stav `Připojeno` je jen při otevřeném spojení. Jinak je `Obnovuji spojení`. Rozpad proudu seznam nemaže.

Vybrané jméno je v `localStorage` pod `chat-sse-user` nebo `chat-ws-user`. Hodnota mimo seznam ze serveru se zahodí. Select pak ukáže prázdnou volbu `Vyber jméno`.

Obrazovka je jeden sloupec, `max-width: 40rem`, systémové písmo, základní velikost `1.125rem`. Pozadí stránky je `#f4f1ea`, text `#1c1915`. Cizí zpráva je bílá plocha s rámečkem. Vlastní zpráva, tedy zpráva vybraného jména, je `#1f4b3a` s bílým textem a je zarovnaná k pravému okraji. Nadpis je `Chat — Server-Sent Events` nebo `Chat — WebSocket`, stejný text je v `<title>`. Pod nadpisem je stav. Stav i seznam mají `aria-live="polite"`.

Každá zpráva ukáže jméno, čas `createdAt` přes `toLocaleTimeString("cs-CZ", { hour: "2-digit", minute: "2-digit" })` a text. Prázdná místnost říká `Zatím tu nic není.`

Dole je pole s popiskem `Zpráva` a tlačítko `Odeslat`. Enter odešle. Tlačítko je nedostupné bez jména, s prázdným oříznutým textem a po dobu požadavku. Selhání POST nechá text v poli a pod formulář napíše `Zprávu se nepodařilo odeslat.`

`api.js` volá `/api`. Adresa proudu je v `use-stream.js`: `http://127.0.0.1:4090/api/stream` nebo `ws://127.0.0.1:4091/api/stream`.

## Server

```
server/
  server.js
  app.js
  store.js
  stream.js
  test/store.test.js
  test/stream.test.js
  .gitignore
```

`createApp({ store })` vrátí Express aplikaci. `server.js` ji poslouchá a napojí `stream.js`. Testy použijí dočasný soubor a port `0`.

## Ověření

`package.json` serveru i klienta má `"test": "node --test"`. Server tím pouští `test/`. Klient pouští `src/add-message.test.js`.

`node --test` na serveru:

- Chybějící soubor začne s `nextId` 1 a prázdným polem.
- Dva souběžné zápisy uloží obě zprávy a jejich `id` jsou 1 a 2.
- Špatné jméno, prázdný text, text nad 500 znaků a tělo, které není JSON, vrací `400` a soubor nezmění.
- Proud s `after` menším, než je uložené `id`, tu zprávu dožene. Další POST přijde po stejném spojení.
- WebSocket z jiného `Origin` se nepřipojí.

`node --test` v klientovi ověří `add-message.js`: vložení srovná podle `id`, druhé vložení téhož `id` vrátí původní pole.

Ručně, dvě okna na stejném klientovi, dvě jména: zpráva odeslaná v jednom okně se ve druhém objeví bez reloadu. Po zastavení serveru stav přejde na `Obnovuji spojení` a seznam zůstane. Po novém startu zpráva poslaná mezitím v druhém okně dojde.

`README.md` v kořeni každé aplikace uvede `npx uu-safe-install`, `node server.js`, `npm run dev` a postup se dvěma okny.

## Hotovo, když

Obě dema jdou spustit vedle sebe. Rozdíl mezi nimi je `stream.js`, `use-stream.js` a adresy portů. Zpráva z jednoho okna se ve druhém objeví bez reloadu. `sudoku` a `trainings` jsou beze změny.
