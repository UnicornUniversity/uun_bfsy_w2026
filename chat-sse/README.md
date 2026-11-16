# Chat — Server-Sent Events

Jedna místnost. Nová zpráva přijde do ostatních oken jako Server-Sent Events.

## Server

V `chat-sse/server`:

```sh
npx uu-safe-install
node server.js
```

Server poslouchá na `http://127.0.0.1:4090`.

## Klient

V `chat-sse/client`:

```sh
npx uu-safe-install
npm run dev
```

Otevři `http://127.0.0.1:5180` ve dvou oknech. V každém vyber jiné jméno. Zpráva odeslaná v jednom okně se ve druhém objeví bez obnovení stránky.

Stejná místnost přes WebSocket je `chat-ws` na `http://127.0.0.1:5181`.
