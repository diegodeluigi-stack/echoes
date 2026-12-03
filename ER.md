# ECHOES · Entità, attributi e relazioni (v4)

Generato dallo schema dell'app (`db.js`). Diagrammi: [er-diagram.svg](er-diagram.svg) (principale) e [er-estensioni.svg](er-estensioni.svg) (pet, pass, cosmetici, sfide).

## Requisiti della consegna

| Requisito | Come è soddisfatto |
|---|---|
| Almeno 10 entità | 16 entità + 6 sotto-entità |
| 2 relazioni N:M | 8: Inventario, Catalogo, Comparsa, Abbattimento, Bottino, Guardaroba, Progresso, Riscatto |
| 1 generalizzazione | Personaggio → Guerriero / Mago / Arciere / Ninja / Paladino / Alchimista (totale, esclusiva) |
| 1 entità debole | Obiettivo, identificata da Missione + numero |

## Contenuti dei dati

- 18 missioni della Storia in 3 mondi + 1 missione speciale per la **modalità Infinita** (`modalita = 'infinita'`)
- 12 tipi di nemici (2 boss)
- 32 specie di pet e 5 tipi di uova
- 25 oggetti, 20 cosmetici, 12 sfide giornaliere, 100 livelli del pass

## Giocatore

*Entità* — L'account di chi gioca.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| username | VARCHAR(30) | UNIQUE | sì |
| email | VARCHAR(80) |  | no |
| avatar | VARCHAR(8) |  | sì |
| data_iscrizione | DATE |  | sì |
| monete | INTEGER ≥ 0 |  | sì |
| pass_xp | INTEGER ≥ 0 |  | sì |
| id_gilda | INTEGER | FK → Gilda | no |
| ruolo_gilda | ENUM('capo','membro') |  | no |
| id_compagno_attivo | INTEGER | FK → Compagno | no |

## Gilda

*Entità* — Gruppo di giocatori (+10% monete).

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

*Entità (padre della generalizzazione)* — Eroe di un giocatore. Generalizzazione totale ed esclusiva in 6 classi.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| nome | VARCHAR(30) |  | sì |
| tipo | ENUM(6 classi) | discriminatore | sì |
| livello | INTEGER |  | sì |
| esperienza | INTEGER |  | sì |
| punti_abilita | INTEGER |  | sì |
| hp_max | INTEGER |  | sì |
| attacco | INTEGER |  | sì |
| velocita | DECIMAL(3,1) |  | sì |
| colore | CHAR(7) |  | sì |
| data_creazione | DATE |  | sì |
| cosm_cappello | INTEGER | FK → Cosmetico | no |
| cosm_scia | INTEGER | FK → Cosmetico | no |
| cosm_aura | INTEGER | FK → Cosmetico | no |
| id_giocatore | INTEGER | FK → Giocatore | sì |

## Guerriero

*Sotto-entità (ISA Personaggio)* — Asce che perforano.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_personaggio | INTEGER | PK, FK | sì |
| forza | INTEGER |  | sì |

## Mago

*Sotto-entità (ISA Personaggio)* — Sfere a ricerca.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_personaggio | INTEGER | PK, FK | sì |
| mana | INTEGER |  | sì |

## Arciere

*Sotto-entità (ISA Personaggio)* — Frecce e critici.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_personaggio | INTEGER | PK, FK | sì |
| precisione | INTEGER |  | sì |

## Ninja

*Sotto-entità (ISA Personaggio)* — Shuriken che rimbalzano.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_personaggio | INTEGER | PK, FK | sì |
| agilita | INTEGER |  | sì |

## Paladino

*Sotto-entità (ISA Personaggio)* — Martello sacro e rigenerazione.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_personaggio | INTEGER | PK, FK | sì |
| fede | INTEGER |  | sì |

## Alchimista

*Sotto-entità (ISA Personaggio)* — Pozioni esplosive ad area.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_personaggio | INTEGER | PK, FK | sì |
| alchimia | INTEGER |  | sì |

## Oggetto

*Entità* — Arma, armatura, elmo o accessorio.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| nome | VARCHAR(40) | UNIQUE | sì |
| tipo | ENUM('arma','armatura','elmo','accessorio') |  | sì |
| rarita | ENUM('comune','raro','epico','leggendario') |  | sì |
| forma | VARCHAR(20) |  | sì |
| colore | CHAR(7) |  | sì |
| colore2 | CHAR(7) |  | sì |
| bonus_attacco | INTEGER |  | sì |
| bonus_hp | INTEGER |  | sì |
| bonus_velocita | DECIMAL(3,1) |  | sì |
| bonus_cadenza | DECIMAL(3,2) |  | sì |
| effetto | ENUM('critico','magnete','eco','rigenera','fortuna') |  | no |
| descrizione | VARCHAR(200) |  | no |

## Negozio

*Entità* — Bottega di oggetti.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| nome | VARCHAR(40) | UNIQUE | sì |
| gestore | VARCHAR(40) |  | sì |
| icona | VARCHAR(8) |  | sì |
| descrizione | VARCHAR(200) |  | no |

## Acquisto

*Entità* — Storico acquisti di oggetti.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| data | DATETIME |  | sì |
| prezzo_pagato | INTEGER |  | sì |
| id_giocatore | INTEGER | FK → Giocatore | sì |
| id_oggetto | INTEGER | FK → Oggetto | sì |
| id_negozio | INTEGER | FK → Negozio | sì |

## Missione

*Entità* — Livello con ondate di nemici, diviso in 3 mondi. La missione speciale con modalita = infinita è la modalità Infinita (stage senza fine).

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| titolo | VARCHAR(60) | UNIQUE | sì |
| descrizione | VARCHAR(250) |  | no |
| icona | VARCHAR(8) |  | sì |
| difficolta | INTEGER 1-10 |  | sì |
| mondo | INTEGER |  | sì |
| modalita | ENUM('storia','infinita') |  | sì |
| ondate | INTEGER |  | sì |
| ricompensa_monete | INTEGER |  | sì |
| ricompensa_exp | INTEGER |  | sì |
| ambientazione | CHAR(7) |  | sì |

## Obiettivo

*Entità DEBOLE (dipende da Missione)* — Chiave = id_missione + numero. Ogni obiettivo vale una stella.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_missione | INTEGER | PK, FK → Missione | sì |
| numero | INTEGER | PK (parziale) | sì |
| descrizione | VARCHAR(120) |  | sì |
| tipo | ENUM(...) |  | sì |
| target | INTEGER |  | sì |
| id_nemico | INTEGER | FK → Nemico | no |

## Nemico

*Entità* — Bestiario.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| nome | VARCHAR(40) | UNIQUE | sì |
| hp | INTEGER |  | sì |
| danno | INTEGER |  | sì |
| velocita | DECIMAL(3,1) |  | sì |
| comportamento | ENUM(...) |  | sì |
| punti | INTEGER |  | sì |
| exp | INTEGER |  | sì |
| colore | CHAR(7) |  | sì |

## Partita

*Entità* — Una partita giocata. In modalità Infinita salva anche lo stage raggiunto.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| data_inizio | DATETIME |  | sì |
| durata | INTEGER (s) |  | sì |
| punteggio | INTEGER |  | sì |
| esito | ENUM('vittoria','sconfitta') |  | sì |
| stelle | INTEGER 0-3 |  | sì |
| monete_raccolte | INTEGER |  | sì |
| forzieri_aperti | INTEGER |  | sì |
| stage | INTEGER |  | no |
| id_personaggio | INTEGER | FK → Personaggio | sì |
| id_missione | INTEGER | FK → Missione | sì |

## Cosmetico

*Entità* — Cappelli, scie e aure per personalizzare gli eroi.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| nome | VARCHAR(40) | UNIQUE | sì |
| tipo | ENUM('cappello','scia','aura') |  | sì |
| forma | VARCHAR(20) |  | sì |
| colore | VARCHAR(10) |  | sì |
| rarita | ENUM(...) |  | sì |
| prezzo | INTEGER |  | no |
| solo_pass | BOOLEAN |  | sì |

## Specie

*Entità* — Tipi di pet che possono nascere dalle uova.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| nome | VARCHAR(40) | UNIQUE | sì |
| forma | VARCHAR(20) |  | sì |
| rarita | ENUM(...) |  | sì |
| colore | CHAR(7) |  | sì |
| colore2 | CHAR(7) |  | sì |
| abilita | ENUM('attacca','raccoglie','velocita','scudo','fortuna','eco','cura','fuoco','arcobaleno','rinascita','gelo','fulmine','critico','esperienza') |  | sì |
| valore | DECIMAL(5,2) |  | sì |
| descrizione | VARCHAR(120) |  | sì |

## Uovo

*Entità* — Uova acquistabili: ognuna ha probabilità diverse per rarità.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| nome | VARCHAR(40) | UNIQUE | sì |
| prezzo | INTEGER |  | sì |
| colore | CHAR(7) |  | sì |
| colore2 | CHAR(7) |  | sì |
| motivo | VARCHAR(10) |  | sì |
| prob_comune | INTEGER % |  | sì |
| prob_raro | INTEGER % |  | sì |
| prob_epico | INTEGER % |  | sì |
| prob_leggendario | INTEGER % |  | sì |

## Compagno

*Entità* — Pet posseduto da un giocatore, nato da un uovo. I doppioni diventano copie che servono per farlo evolvere (stelle).

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| nome | VARCHAR(30) |  | sì |
| livello | INTEGER 1-10 |  | sì |
| esperienza | INTEGER |  | sì |
| stelle | INTEGER 0-5 |  | sì |
| copie | INTEGER ≥ 0 |  | sì |
| data_schiusa | DATETIME |  | sì |
| id_giocatore | INTEGER | FK → Giocatore | sì |
| id_specie | INTEGER | FK → Specie | sì |
| id_uovo | INTEGER | FK → Uovo | no |

## Sfida

*Entità* — Catalogo delle missioni giornaliere.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id | INTEGER | PK | sì |
| descrizione | VARCHAR(100) |  | sì |
| tipo | ENUM(...) |  | sì |
| target | INTEGER |  | sì |
| id_nemico | INTEGER | FK → Nemico | no |
| ricompensa_monete | INTEGER |  | sì |
| ricompensa_xp | INTEGER |  | sì |

## LivelloPass

*Entità* — I 100 livelli del pass battaglia e le loro ricompense.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| numero | INTEGER 1-100 | PK | sì |
| xp_richiesta | INTEGER |  | sì |
| ricompensa_tipo | ENUM('monete','oggetto','cosmetico','uovo') |  | sì |
| id_ricompensa | INTEGER |  | no |
| quantita | INTEGER |  | sì |

## Inventario

*Relazione N:M Personaggio ↔ Oggetto* — Oggetti posseduti (1 equipaggiato per slot), numero di copie e livello di potenziamento: le copie doppie si fondono per salire fino a ★10.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_personaggio | INTEGER | PK, FK | sì |
| id_oggetto | INTEGER | PK, FK | sì |
| quantita | INTEGER |  | sì |
| livello | INTEGER 1-10 |  | sì |
| equipaggiato | BOOLEAN |  | sì |

## Catalogo

*Relazione N:M Negozio ↔ Oggetto* — Cosa vende ogni negozio.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_negozio | INTEGER | PK, FK | sì |
| id_oggetto | INTEGER | PK, FK | sì |
| prezzo | INTEGER |  | sì |
| scorta | INTEGER |  | no |

## Comparsa

*Relazione N:M Missione ↔ Nemico* — Nemici per ondata.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_missione | INTEGER | PK, FK | sì |
| id_nemico | INTEGER | PK, FK | sì |
| ondata | INTEGER | PK | sì |
| quantita | INTEGER |  | sì |

## Abbattimento

*Relazione N:M Partita ↔ Nemico* — Nemici sconfitti in una partita.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_partita | INTEGER | PK, FK | sì |
| id_nemico | INTEGER | PK, FK | sì |
| quantita | INTEGER |  | sì |

## Bottino

*Relazione N:M Partita ↔ Oggetto* — Oggetti trovati nei forzieri durante una partita.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_partita | INTEGER | PK, FK | sì |
| id_oggetto | INTEGER | PK, FK | sì |
| quantita | INTEGER |  | sì |

## Guardaroba

*Relazione N:M Giocatore ↔ Cosmetico* — Cosmetici sbloccati.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_giocatore | INTEGER | PK, FK | sì |
| id_cosmetico | INTEGER | PK, FK | sì |
| data | DATE |  | sì |

## Progresso

*Relazione N:M Giocatore ↔ Sfida* — Missioni giornaliere assegnate e loro avanzamento.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_giocatore | INTEGER | PK, FK | sì |
| id_sfida | INTEGER | PK, FK | sì |
| data | DATE | PK | sì |
| progresso | INTEGER |  | sì |
| riscattata | BOOLEAN |  | sì |

## Riscatto

*Relazione N:M Giocatore ↔ LivelloPass* — Ricompense del pass già riscattate.

| Attributo | Tipo | Chiave | Obbligatorio |
|---|---|---|---|
| id_giocatore | INTEGER | PK, FK | sì |
| numero | INTEGER | PK, FK | sì |
| data | DATE |  | sì |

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
| Bottino | Partita (0,N) | Oggetto (0,N) | N:M |
| Composta (identificante) | Missione (1,N) | Obiettivo (1,1) | 1:N |
| Guardaroba | Giocatore (0,N) | Cosmetico (0,N) | N:M |
| Indossa | Personaggio (0,3) | Cosmetico (0,N) | 1:N ×3 |
| Alleva | Giocatore (0,N) | Compagno (1,1) | 1:N |
| Appartiene a specie | Specie (0,N) | Compagno (1,1) | 1:N |
| Nasce da | Uovo (0,N) | Compagno (0,1) | 1:N |
| Progresso | Giocatore (0,N) | Sfida (0,N) | N:M |
| Riscatto | Giocatore (0,N) | LivelloPass (0,N) | N:M |
| ISA (totale, esclusiva) | Personaggio | Guerriero / Mago / Arciere / Ninja / Paladino / Alchimista | Generalizzazione |
