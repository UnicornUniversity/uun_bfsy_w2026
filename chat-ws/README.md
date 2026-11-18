# Chat — WebSocket

Jedna místnost. Nová zpráva přijde do ostatních oken přes WebSocket.

## Server

V `chat-ws/server`:

```sh
npx uu-safe-install
node server.js
```

Server poslouchá na `http://127.0.0.1:4091`.

## Klient

V `chat-ws/client`:

```sh
npx uu-safe-install
npm run dev
```

Otevři `http://127.0.0.1:5181` ve dvou oknech. V každém vyber jiné jméno. Zpráva odeslaná v jednom okně se ve druhém objeví bez obnovení stránky.

Stejná místnost přes Server-Sent Events je `chat-sse` na `http://127.0.0.1:5180`.
