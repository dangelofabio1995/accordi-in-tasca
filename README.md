# Accordi in tasca

Web-app/PWA personale per iPhone che importa, organizza e visualizza canzoni in formato ChordPro. I dati restano nel browser del dispositivo: per la V1 non serve Supabase.

## Funzioni

- Import da file, testo incollato, URL raw o intero repository GitHub
- Formati `.cho`, `.chopro`, `.pro`, `.crd` (fino a 500 file per repository)
- Ricerca titolo/artista, preferiti, recenti e setlist
- Accordi internazionali o italiani, incluse alterazioni, accordi composti e suffissi
- Trasposizione cromatica, tonalità e capo
- Modalità Live fullscreen, dimensione testo e auto-scroll
- Installabile e utilizzabile offline dopo la prima apertura
- `source` e `sourceUrl` conservati per ogni brano

## Avvio

Richiede Node.js 20 o successivo.

```bash
npm install
npm run dev
```

Apri `http://localhost:3000`. Per verificare la versione finale:

```bash
npm run build
npm start
```

## Uso da iPhone

Un iPhone non può raggiungere `localhost` del computer. Pubblica la cartella statica `out/` generata da `npm run build` su un host HTTPS (per esempio Vercel, Netlify o Cloudflare Pages), poi:

1. Apri l'indirizzo in Safari.
2. Tocca **Condividi**.
3. Scegli **Aggiungi alla schermata Home**.
4. Apri l'app una volta online per completare la cache; da quel momento libreria e interfaccia funzionano offline.

I dati sono locali a quel browser. Prima di cancellare i dati di Safari è opportuno conservare i file ChordPro originali. La sincronizzazione multi-dispositivo è il momento giusto per aggiungere Supabase in una versione successiva.

## Sorgenti GitHub

L'importatore accetta qualsiasi repository pubblico contenente file ChordPro. Le raccolte pubbliche possono contenere materiale con diritti differenti: verifica sempre la licenza e usa soltanto contenuti che puoi usare. Una sorgente prudente per provare il flusso è il repository ufficiale `ChordPro/chordpro`, che include esempi e materiale di test:

- `https://github.com/ChordPro/chordpro`

Le raccolte personali trovate online non sono incluse automaticamente nell'app: l'utente decide consapevolmente quali URL importare. L'app conserva l'URL preciso del file come provenienza.

## Architettura

- `lib/chordpro.ts`: parser, rendering, localizzazione e trasposizione
- `lib/github.ts`: adattatore URL/repository GitHub; nuovi provider possono essere aggiunti qui
- `lib/storage.ts`: persistenza locale sostituibile con IndexedDB/Supabase
- `public/sw.js`: cache PWA

Nota: per semplicità la V1 usa `localStorage`. È sufficiente per collezioni personali moderate; per migliaia di brani o allegati, il passo successivo è IndexedDB.
