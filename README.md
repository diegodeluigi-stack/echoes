# ⏳ ECHOES · Arena del Tempo

> **Il videogioco in cui il tuo passato combatte al tuo fianco.**
> Progetto individuale "Progettare un database" — Classe 5G · Informatica · **Tema A: Videogioco online**

ECHOES è una **PWA** (app web installabile su telefono e PC) con un videogioco d'azione completo.
Tutti i dati del gioco sono organizzati secondo le entità del **diagramma E/R**.

🎮 **Gioca online:** https://diegodeluigi-stack.github.io/echoes/

![Diagramma E/R](er-diagram.png)

---

## 💡 L'idea originale: l'Eco

- **Spari solo quando sei fermo**: in automatico, al nemico più vicino (il mirino rosso ti mostra il bersaglio).
- Il gioco registra gli ultimi secondi dei tuoi movimenti (la scia tratteggiata).
- Premendo **SPAZIO** (o 🌀 sul telefono) nasce la tua **Eco**: un clone fantasma che **ripete il percorso che hai fatto**.
  L'Eco **spara anche mentre ti muovi**, para i proiettili nemici e alla fine **esplode**.

Strategia: corri per schivare e lascia combattere il tuo passato. I nemici sconfitti dall'Eco valgono **doppi punti**.

## 🕹️ Comandi

| Azione | PC | Telefono |
|---|---|---|
| Muoversi | `WASD` o frecce | trascina il dito (joystick virtuale) |
| Sparare | resta **fermo** | lascia il dito |
| Creare l'Eco | `SPAZIO` (o `E`) | pulsante 🌀 |
| Scegliere un potenziamento | clic o tasti `1` `2` `3` | tocco |
| Pausa | `P` / `Esc` | pulsante ⏸ |

## ✨ Contenuti

- **6 classi di eroe**, ognuna con la sua arma e il suo attributo speciale:
  - Guerriero (asce)
  - Mago (sfere a ricerca)
  - Arciere (frecce e colpi critici)
  - Ninja (shuriken che rimbalzano)
  - Paladino (martello sacro e cura)
  - Alchimista (pozioni esplosive)
- **25 oggetti** in 4 slot (arma, armatura, elmo, accessorio) e 4 rarità.
  - Si vedono addosso all'eroe e si **potenziano** fino a ★★★★★.
  - Alcuni hanno effetti speciali: critico, magnete, rigenerazione, fortuna, Eco più veloce.
- **Fusione degli oggetti doppi**: con le monete un oggetto arriva fino a ★5. Se hai più copie dello stesso oggetto (comprate o trovate nei forzieri) puoi **fonderle** per salire fino a **★10**. Le armi oltre ★5 brillano.
- **Evoluzione dei pet**: quando da un uovo nasce un pet che hai già ottieni una **copia**. Con copia + monete il pet **evolve** fino a 5 stelle: +25% di forza per stella e diventa più grande in battaglia.
- **Punti abilità**: 2 per ogni livello, da spendere in vita, attacco, velocità o nell'attributo della classe.
- **20 cosmetici** (cappelli, scie, aure) per l'aspetto dell'eroe, venduti nel Guardaroba o sbloccati col Pass.
- **Forzieri casuali** sulla mappa, di legno, argento o magici. Contengono oggetti veri, che restano nell'inventario dopo la partita.
- **Nemici élite** con corona: hanno più vita e lasciano un forziere quando vengono sconfitti.
- **Pet**: si comprano **uova** (5 tipi, con probabilità diverse per ogni rarità) e si schiudono con un'animazione. Ci sono **32 specie**.
  - Il pet ti segue in battaglia e ti aiuta: graffia, raccoglie monete, para i colpi, cura, sputa fuoco, congela, lancia fulmini a catena, ti fa rinascere…
  - Sale di livello mentre giochi.
- **Potenziamenti a rarità** tra un'ondata e l'altra: carte comuni, rare, epiche o leggendarie, con la possibilità di cambiarle.
- **Missioni giornaliere**: 3 sfide nuove ogni giorno.
- **Pass battaglia a 100 livelli**: avanza con l'XP e dà monete, oggetti, uova e cosmetici esclusivi.
- **18 missioni della Storia in 3 mondi** (Le Terre Gentili, I Confini Selvaggi, Il Regno Oscuro), con 12 tipi di nemici e 2 boss.
- **Modalità Infinita**: stage senza fine. Ogni stage superato i nemici diventano più forti, ogni 5 stage arriva un boss e l'arena cambia colore. Si gioca finché non si viene sconfitti e c'è una classifica dedicata al record di stage.
- Gilde, classifica, ricerca, effetti sonori, coriandoli, vibrazione su telefono, impostazioni, menu hub per telefono e tablet.

## 🌍 Gioco online (Supabase)

ECHOES può funzionare come **gioco online vero**. Si accede in quattro modi:
- con **Google**;
- con **email e password**;
- con il **telefono** (codice via SMS);
- come **ospite**.

I progressi vengono **salvati nel cloud**, mentre **gilde e classifiche** sono condivise tra tutti i giocatori.
- **Ospiti**: giocano subito ma **non possono usare gilde e classifiche**. Possono creare un account in qualsiasi momento senza perdere i progressi.
- **Configurazione**: guida passo passo in **[SETUP-ONLINE.md](SETUP-ONLINE.md)**. Bastano `supabase-setup.sql` e due valori in `config.js`.
- **Sicurezza**: regole RLS sul database e funzioni che controllano punteggi e gilde. Ogni giocatore può eliminare il proprio account.
- **Senza configurazione** il gioco resta in modalità offline, con salvataggio sul dispositivo e dati dimostrativi.

File online: `config.js` (impostazioni), `supabase.js` (libreria ufficiale Supabase v2.120.0, licenza MIT), `cloud.js` (accessi, salvataggi, gilde e classifiche), `online.js` (schermate), `supabase-setup.sql` (database), `privacy.html`, `termini.html`.

## 🇬🇧 Lingue

Il gioco è in **italiano e inglese**. La lingua si sceglie da sola in base al browser e si cambia in
⚙️ Impostazioni → 🌐 Lingua · Language (oppure con `?lang=en` / `?lang=it` nell'indirizzo).
La traduzione è in `i18n.js`: un dizionario italiano → inglese applicato a tutto ciò che compare a schermo.

## 🗄️ Il database

| Requisito della consegna | Soluzione |
|---|---|
| ≥ 10 entità | **16 entità + 6 sotto-entità** |
| ≥ 2 relazioni N:M | **8**: Inventario, Catalogo, Comparsa, Abbattimento, Bottino, Guardaroba, Progresso, Riscatto |
| 1 generalizzazione | **Personaggio → Guerriero / Mago / Arciere / Ninja / Paladino / Alchimista** (totale, esclusiva) |
| 1 entità debole | **Obiettivo**, identificata da `id_missione + numero` |

- Entità, attributi (tipo, chiave, obbligatorio/opzionale) e cardinalità: **[ER.md](ER.md)**
- Diagramma principale: **[er-diagram.svg](er-diagram.svg)**
- Estensioni (pet, pass, cosmetici, sfide): **[er-estensioni.svg](er-estensioni.svg)**
- Schema logico SQL: **[schema.sql](schema.sql)**

I dati sono salvati nel browser (`localStorage`) con **la stessa struttura delle tabelle SQL**: le colonne e le chiavi esterne sono le stesse.
Gli altri giocatori in classifica sono dati dimostrativi.

> 🔒 La pagina tecnica **Database**, con le tabelle dal vivo e i diagrammi, è **nascosta ai giocatori**: nel menu non c'è nessun link.
> Per mostrarla in presentazione apri `https://diegodeluigi-stack.github.io/echoes/#/database`.

## 🧱 File del progetto

```
index.html              pagina unica dell'app (SPA)
manifest.webmanifest    manifest PWA (nome, icone, colori)
sw.js                   service worker: funziona offline e si installa
style.css               grafica (tema "candy arcade", responsive)
db.js                   schema E/R, dati iniziali, funzioni del database
gfx.js                  grafica disegnata via codice: eroi, armi, monete, pet, uova, forzieri, cappelli
game.js                 motore di gioco (Eco, nemici, forzieri, pet, potenziamenti)
app.js                  pagine e interfaccia
i18n.js                 versione inglese: traduce al volo testi, dati e scritte della battaglia
og-image.jpg            immagine di anteprima quando il link viene condiviso
icon*.png, icon.svg     icone dell'app
er-diagram.*, er-estensioni.*, ER.md, schema.sql   documentazione del database
```

Tecnologie: **HTML5, CSS3 e JavaScript puro**, senza librerie e senza build.
Tutta la grafica è disegnata da codice su Canvas 2D e i suoni sono generati con la Web Audio API.

## 🚀 Pubblicazione

GitHub Pages: **Settings → Pages → Deploy from a branch → `main` / `(root)`**.
Tutti i file stanno nella cartella principale, senza sottocartelle.
