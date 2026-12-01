# ⏳ ECHOES · Arena del Tempo

> **Il videogioco in cui il tuo passato combatte al tuo fianco.**
> Progetto individuale "Progettare un database" — Classe 5G · Informatica · **Tema A: Videogioco online**

ECHOES è una **PWA** (app web installabile su telefono e PC) che contiene un videogioco d'azione completo
e mostra tutti i dati del gioco organizzati secondo le entità del **diagramma E/R**.

🎮 **Gioca online:** `https://<tuo-username>.github.io/<nome-repo>/` *(vedi "Pubblicazione" più sotto)*

![Diagramma E/R](docs/er-diagram.png)

---

## 💡 L'idea originale: l'Eco

Il gioco registra continuamente gli ultimi secondi dei tuoi movimenti (vedi la scia tratteggiata dietro all'eroe).
Premendo **SPAZIO** (o il pulsante 🌀 su telefono) nasce la tua **Eco**: un clone fantasma che
**ripete esattamente il percorso che hai fatto**, spara insieme a te, para i proiettili nemici e alla fine **esplode**.
I nemici sconfitti dall'Eco valgono **doppi punti**. Così ogni movimento diventa una strategia:
"dove passo adesso è dove la mia Eco combatterà tra poco".

## 🕹️ Come si gioca

| Azione | PC | Telefono |
|---|---|---|
| Muoversi | `WASD` o frecce | trascina il dito (joystick virtuale) |
| Sparare | automatico al nemico più vicino | automatico |
| Creare l'Eco | `SPAZIO` (o `E`) | pulsante 🌀 |
| Pausa | `P` / `Esc` | pulsante ⏸ |

- 6 missioni a difficoltà crescente, ognuna con ondate di nemici e **3 obiettivi** (= 3 stelle)
- Tra un'ondata e l'altra scegli **1 potenziamento su 3** (stile roguelite)
- 3 classi di eroe (Guerriero, Mago, Arciere) con armi diverse
- Missione finale con il boss **Re Clessidra**
- Monete ed esperienza: l'eroe sale di livello, compri oggetti nei negozi e li equipaggi
- Gilde con bonus monete, classifica, ricerca, effetti sonori sintetizzati

## 📱 Pagine dell'app

| Pagina | Cosa mostra | Entità coinvolte |
|---|---|---|
| **Home** | giocatore, eroe attivo, accesso rapido | Giocatore, Personaggio, Gilda |
| **Missioni** (elenco) | missioni, obiettivi, nemici, stelle | Missione, Obiettivo, Comparsa, Nemico, Partita |
| **Partita** | il gioco | tutte; a fine partita salva Partita + Abbattimenti |
| **Eroi** (elenco + **dettaglio**) | statistiche, inventario, storico partite | Personaggio + Guerriero/Mago/Arciere, Inventario, Oggetto, Partita |
| **Negozio** | 3 negozi, catalogo, acquisti | Negozio, Catalogo, Oggetto, Acquisto |
| **Gilde** (elenco + dettaglio) | membri, punteggi, unisciti/fonda | Gilda, Giocatore |
| **Classifica** | migliori partite e giocatori | Partita, Personaggio, Giocatore, Missione |
| **Cerca** | ricerca in tutte le entità | tutte |
| **Database** | diagramma E/R, attributi e record di ogni tabella | tutte |

## 🗄️ Il database

| Requisito della consegna | Soluzione |
|---|---|
| ≥ 10 entità | **10 entità + 3 sotto-entità**: Giocatore, Gilda, Personaggio (Guerriero, Mago, Arciere), Oggetto, Negozio, Acquisto, Missione, Obiettivo, Nemico, Partita |
| ≥ 2 relazioni N:M | **4**: Inventario (Personaggio–Oggetto), Catalogo (Negozio–Oggetto), Comparsa (Missione–Nemico), Abbattimento (Partita–Nemico) |
| 1 generalizzazione | **Personaggio → Guerriero / Mago / Arciere** (totale, esclusiva) |
| 1 entità debole | **Obiettivo**, identificata da `id_missione + numero` |

- Elenco completo di entità, attributi (tipo, chiave, obbligatorio/opzionale) e cardinalità: **[docs/ER.md](docs/ER.md)**
- Diagramma E/R: **[docs/er-diagram.svg](docs/er-diagram.svg)**
- Schema logico SQL (CREATE TABLE con chiavi e vincoli): **[database/schema.sql](database/schema.sql)**

Nell'app i dati sono salvati nel browser (`localStorage`) con **la stessa struttura delle tabelle SQL**:
ogni entità è un array di record con le stesse colonne e chiavi esterne. La pagina **Database** li mostra dal vivo,
e si possono esportare in JSON. Gli altri giocatori in classifica sono dati dimostrativi pre-caricati.

## 🧱 Struttura del progetto

```
index.html              pagina unica dell'app (SPA)
manifest.webmanifest    manifest PWA (nome, icone, colori)
sw.js                   service worker: cache offline + installabilità
css/style.css           grafica (tema "candy arcade", responsive)
js/db.js                schema E/R, dati iniziali, funzioni del database
js/game.js              motore di gioco su <canvas> (fisica, nemici, Eco, disegno, audio)
js/app.js               router, pagine, interfaccia, collegamento gioco ⇄ database
icons/                  icone dell'app
docs/                   diagramma E/R (svg/png) e documentazione entità
database/schema.sql     schema SQL
```

Tecnologie: **HTML5, CSS3, JavaScript puro** (nessuna libreria, nessun build). Grafica disegnata via codice su Canvas 2D,
suoni generati con la Web Audio API.

## 🚀 Pubblicazione su GitHub Pages

1. Crea un nuovo repository su GitHub (es. `echoes`) e carica tutti i file di questa cartella.
2. Nel repository: **Settings → Pages → Build and deployment → Source: "Deploy from a branch"**,
   Branch: `main`, cartella `/ (root)` → **Save**.
3. Dopo 1-2 minuti l'app è online su `https://<tuo-username>.github.io/echoes/`.
4. Aprila dal telefono e scegli **"Aggiungi a schermata Home" / "Installa app"**.

Per provarla in locale serve un piccolo server (il service worker non funziona aprendo il file direttamente):

```bash
python3 -m http.server 8000
```

poi apri `http://localhost:8000`.
