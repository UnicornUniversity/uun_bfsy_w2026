# Rozvrh, varianta client_ux

Stejná aplikace jako `client`, jen s jiným vzhledem. Funkce se nemění: přihlášení, rozvrh, účast, hosté, docházka, mazání jedné hodiny, nový trénink, kopie týdne, členové a permanentky, čeština a angličtina.

Vzhled bere vrstvy a hierarchii tlačítek z Material Design 3 a barvu z rozvrhů lekcí: světle zelená plocha, bílé karty, citronová jen na hlavní akci a na dnešním dni. Účast je jeden přepínač, který ukazuje současný stav (Jdu / Nejdu).

```
npx uu-safe-install
npm run dev
```

Běží na http://localhost:5176/ a volá API přes proxy na `http://127.0.0.1:4080`.
