# ECHOES · Entità, attributi e relazioni

Documento generato dallo schema dell'app (`js/db.js`). Diagramma: [er-diagram.svg](er-diagram.svg).

## Requisiti della consegna

| Requisito | Come è soddisfatto |
|---|---|
| Almeno 10 entità | 10 entità + 3 sotto-entità: Giocatore, Gilda, Personaggio (Guerriero, Mago, Arciere), Oggetto, Negozio, Acquisto, Missione, Obiettivo, Nemico, Partita |
| 2 relazioni N:M | 4: Inventario, Catalogo, Comparsa, Abbattimento |
| 1 generalizzazione | Personaggio → Guerriero / Mago / Arciere (totale, esclusiva) |
| 1 entità debole | Obiettivo, identificata da Missione + numero |

## Giocatore

*Entità* — L'account di chi gioca. Può far parte di una gilda.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| username | VARCHAR(30) | UNIQUE | sì |
| email | VARCHAR(80) |  | no |
| avatar | VARCHAR(8) |  | sì |
| data_iscrizione | DATE |  | sì |
| monete | INTEGER ≥ 0 |  | sì |
| id_gilda | INTEGER | FK → Gilda | no |
| ruolo_gilda | ENUM('capo','membro') |  | no |

## Gilda

*Entità* — Gruppo di giocatori. I membri ottengono +10% monete.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| nome | VARCHAR(40) | UNIQUE | sì |
| motto | VARCHAR(120) |  | no |
| emblema | VARCHAR(8) |  | sì |
| colore | CHAR(7) |  | sì |
| data_fondazione | DATE |  | sì |
| livello | INTEGER |  | sì |

## Personaggio

*Entità (padre della generalizzazione)* — Eroe controllato da un giocatore. Generalizzazione totale ed esclusiva in Guerriero, Mago, Arciere.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| nome | VARCHAR(30) |  | sì |
| tipo | ENUM('guerriero','mago','arciere') | discriminatore | sì |
| livello | INTEGER |  | sì |
| esperienza | INTEGER |  | sì |
| hp_max | INTEGER |  | sì |
| attacco | INTEGER |  | sì |
| velocita | DECIMAL(3,1) |  | sì |
| colore | CHAR(7) |  | sì |
| data_creazione | DATE |  | sì |
| id_giocatore | INTEGER | FK → Giocatore | sì |

## Guerriero

*Sotto-entità (ISA Personaggio)* — Molta vita, lancia asce che perforano. La forza aumenta il danno.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_personaggio | INTEGER | PK, FK → Personaggio | sì |
| forza | INTEGER |  | sì |

## Mago

*Sotto-entità (ISA Personaggio)* — Sfere magiche a ricerca. Il mana aumenta il danno delle sfere.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_personaggio | INTEGER | PK, FK → Personaggio | sì |
| mana | INTEGER |  | sì |

## Arciere

*Sotto-entità (ISA Personaggio)* — Frecce velocissime. La precisione aumenta la probabilità di colpo critico.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_personaggio | INTEGER | PK, FK → Personaggio | sì |
| precisione | INTEGER |  | sì |

## Oggetto

*Entità* — Equipaggiamento che modifica le statistiche del personaggio.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| nome | VARCHAR(40) | UNIQUE | sì |
| tipo | ENUM('arma','armatura','accessorio') |  | sì |
| rarita | ENUM('comune','raro','epico','leggendario') |  | sì |
| icona | VARCHAR(8) |  | sì |
| bonus_attacco | INTEGER |  | sì |
| bonus_hp | INTEGER |  | sì |
| bonus_velocita | DECIMAL(3,1) |  | sì |
| bonus_cadenza | DECIMAL(3,2) |  | sì |
| descrizione | VARCHAR(200) |  | no |

## Negozio

*Entità* — Bottega che vende oggetti a un certo prezzo.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| nome | VARCHAR(40) | UNIQUE | sì |
| gestore | VARCHAR(40) |  | sì |
| icona | VARCHAR(8) |  | sì |
| descrizione | VARCHAR(200) |  | no |

## Acquisto

*Entità* — Storico: quale giocatore ha comprato quale oggetto, in quale negozio.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| data | DATETIME |  | sì |
| prezzo_pagato | INTEGER |  | sì |
| id_giocatore | INTEGER | FK → Giocatore | sì |
| id_oggetto | INTEGER | FK → Oggetto | sì |
| id_negozio | INTEGER | FK → Negozio | sì |

## Missione

*Entità* — Livello giocabile composto da ondate di nemici.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| titolo | VARCHAR(60) | UNIQUE | sì |
| descrizione | VARCHAR(250) |  | no |
| icona | VARCHAR(8) |  | sì |
| difficolta | INTEGER 1-5 |  | sì |
| ondate | INTEGER |  | sì |
| ricompensa_monete | INTEGER |  | sì |
| ricompensa_exp | INTEGER |  | sì |
| ambientazione | CHAR(7) |  | sì |

## Obiettivo

*Entità DEBOLE (dipende da Missione)* — Ogni obiettivo esiste solo dentro la sua missione: chiave = id_missione + numero. Ogni obiettivo raggiunto vale una stella.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_missione | INTEGER | PK, FK → Missione | sì |
| numero | INTEGER | PK (parziale) | sì |
| descrizione | VARCHAR(120) |  | sì |
| tipo | ENUM('completa','uccisioni','eco','raccogli','intatto','tempo') |  | sì |
| target | INTEGER |  | sì |
| id_nemico | INTEGER | FK → Nemico | no |

## Nemico

*Entità* — Tipo di mostro (bestiario).

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| nome | VARCHAR(40) | UNIQUE | sì |
| hp | INTEGER |  | sì |
| danno | INTEGER |  | sì |
| velocita | DECIMAL(3,1) |  | sì |
| comportamento | ENUM('insegui','zigzag','tank','fantasma','sparatore','boss') |  | sì |
| punti | INTEGER |  | sì |
| exp | INTEGER |  | sì |
| colore | CHAR(7) |  | sì |

## Partita

*Entità* — Una partita giocata da un personaggio su una missione.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| data_inizio | DATETIME |  | sì |
| durata | INTEGER (s) |  | sì |
| punteggio | INTEGER |  | sì |
| esito | ENUM('vittoria','sconfitta') |  | sì |
| stelle | INTEGER 0-3 |  | sì |
| monete_raccolte | INTEGER |  | sì |
| id_personaggio | INTEGER | FK → Personaggio | sì |
| id_missione | INTEGER | FK → Missione | sì |

## Inventario

*Relazione N:M Personaggio ↔ Oggetto* — Oggetti posseduti da ogni personaggio (max 3 equipaggiati).

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_personaggio | INTEGER | PK, FK → Personaggio | sì |
| id_oggetto | INTEGER | PK, FK → Oggetto | sì |
| quantita | INTEGER |  | sì |
| equipaggiato | BOOLEAN |  | sì |

## Catalogo

*Relazione N:M Negozio ↔ Oggetto* — Quali oggetti vende ogni negozio e a che prezzo.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_negozio | INTEGER | PK, FK → Negozio | sì |
| id_oggetto | INTEGER | PK, FK → Oggetto | sì |
| prezzo | INTEGER |  | sì |
| scorta | INTEGER |  | no |

## Comparsa

*Relazione N:M Missione ↔ Nemico* — Quali nemici compaiono in ogni ondata di una missione.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_missione | INTEGER | PK, FK → Missione | sì |
| id_nemico | INTEGER | PK, FK → Nemico | sì |
| ondata | INTEGER | PK | sì |
| quantita | INTEGER |  | sì |

## Abbattimento

*Relazione N:M Partita ↔ Nemico* — Quanti nemici di ogni tipo sono stati sconfitti in una partita.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_partita | INTEGER | PK, FK → Partita | sì |
| id_nemico | INTEGER | PK, FK → Nemico | sì |
| quantita | INTEGER |  | sì |

## Relazioni e cardinalità

| Relazione | Lato A | Lato B | Tipo |
|---|---|---|---|
| Appartiene | Giocatore (0,1) | Gilda (0,N) | 1:N |
| Possiede | Giocatore (1,N) | Personaggio (1,1) | 1:N |
| Effettua | Giocatore (0,N) | Acquisto (1,1) | 1:N |
| Presso | Negozio (0,N) | Acquisto (1,1) | 1:N |
| Riguarda | Oggetto (0,N) | Acquisto (1,1) | 1:N |
| Inventario | Personaggio (0,N) | Oggetto (0,N) | N:M |
| Catalogo | Negozio (1,N) | Oggetto (0,N) | N:M |
| Gioca | Personaggio (0,N) | Partita (1,1) | 1:N |
| Relativa | Missione (0,N) | Partita (1,1) | 1:N |
| Abbattimento | Partita (0,N) | Nemico (0,N) | N:M |
| Comparsa | Missione (1,N) | Nemico (0,N) | N:M |
| Composta (identificante) | Missione (1,N) | Obiettivo (1,1) | 1:N |
| ISA (totale, esclusiva) | Personaggio | Guerriero / Mago / Arciere | Generalizzazione |
