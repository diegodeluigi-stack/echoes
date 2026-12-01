-- =========================================================
--  ECHOES · Arena del Tempo — Schema logico (SQL standard / MySQL)
--  Derivato dal diagramma E/R in docs/er-diagram.svg
--  Generalizzazione Personaggio -> Guerriero/Mago/Arciere tradotta
--  con una tabella per la entità padre + una per ogni figlia.
-- =========================================================

CREATE TABLE gilde (
  id               INTEGER      PRIMARY KEY,
  nome             VARCHAR(40)  NOT NULL UNIQUE,
  motto            VARCHAR(120),
  emblema          VARCHAR(8)   NOT NULL,
  colore           CHAR(7)      NOT NULL,
  data_fondazione  DATE         NOT NULL,
  livello          INTEGER      NOT NULL DEFAULT 1 CHECK (livello >= 1)
);

CREATE TABLE giocatori (
  id               INTEGER      PRIMARY KEY,
  username         VARCHAR(30)  NOT NULL UNIQUE,
  email            VARCHAR(80),
  avatar           VARCHAR(8)   NOT NULL,
  data_iscrizione  DATE         NOT NULL,
  monete           INTEGER      NOT NULL DEFAULT 0 CHECK (monete >= 0),
  id_gilda         INTEGER      REFERENCES gilde(id) ON DELETE SET NULL,     -- Appartiene (0,1)-(0,N)
  ruolo_gilda      VARCHAR(20)  CHECK (ruolo_gilda IN ('capo','membro'))
);

CREATE TABLE personaggi (
  id               INTEGER      PRIMARY KEY,
  nome             VARCHAR(30)  NOT NULL,
  tipo             VARCHAR(10)  NOT NULL CHECK (tipo IN ('guerriero','mago','arciere')), -- discriminatore ISA
  livello          INTEGER      NOT NULL DEFAULT 1,
  esperienza       INTEGER      NOT NULL DEFAULT 0,
  hp_max           INTEGER      NOT NULL,
  attacco          INTEGER      NOT NULL,
  velocita         DECIMAL(3,1) NOT NULL,
  colore           CHAR(7)      NOT NULL,
  data_creazione   DATE         NOT NULL,
  id_giocatore     INTEGER      NOT NULL REFERENCES giocatori(id) ON DELETE CASCADE  -- Possiede (1,N)-(1,1)
);

-- Sotto-entità della generalizzazione (totale, esclusiva)
CREATE TABLE guerrieri (id_personaggio INTEGER PRIMARY KEY REFERENCES personaggi(id) ON DELETE CASCADE, forza      INTEGER NOT NULL);
CREATE TABLE maghi     (id_personaggio INTEGER PRIMARY KEY REFERENCES personaggi(id) ON DELETE CASCADE, mana       INTEGER NOT NULL);
CREATE TABLE arcieri   (id_personaggio INTEGER PRIMARY KEY REFERENCES personaggi(id) ON DELETE CASCADE, precisione INTEGER NOT NULL);

CREATE TABLE oggetti (
  id               INTEGER      PRIMARY KEY,
  nome             VARCHAR(40)  NOT NULL UNIQUE,
  tipo             VARCHAR(12)  NOT NULL CHECK (tipo IN ('arma','armatura','accessorio')),
  rarita           VARCHAR(12)  NOT NULL CHECK (rarita IN ('comune','raro','epico','leggendario')),
  icona            VARCHAR(8)   NOT NULL,
  bonus_attacco    INTEGER      NOT NULL DEFAULT 0,
  bonus_hp         INTEGER      NOT NULL DEFAULT 0,
  bonus_velocita   DECIMAL(3,1) NOT NULL DEFAULT 0,
  bonus_cadenza    DECIMAL(3,2) NOT NULL DEFAULT 0,
  descrizione      VARCHAR(200)
);

CREATE TABLE negozi (
  id               INTEGER      PRIMARY KEY,
  nome             VARCHAR(40)  NOT NULL UNIQUE,
  gestore          VARCHAR(40)  NOT NULL,
  icona            VARCHAR(8)   NOT NULL,
  descrizione      VARCHAR(200)
);

-- N:M Personaggio <-> Oggetto
CREATE TABLE inventario (
  id_personaggio   INTEGER      NOT NULL REFERENCES personaggi(id) ON DELETE CASCADE,
  id_oggetto       INTEGER      NOT NULL REFERENCES oggetti(id),
  quantita         INTEGER      NOT NULL DEFAULT 1 CHECK (quantita > 0),
  equipaggiato     BOOLEAN      NOT NULL DEFAULT FALSE,
  PRIMARY KEY (id_personaggio, id_oggetto)
);

-- N:M Negozio <-> Oggetto
CREATE TABLE catalogo (
  id_negozio       INTEGER      NOT NULL REFERENCES negozi(id) ON DELETE CASCADE,
  id_oggetto       INTEGER      NOT NULL REFERENCES oggetti(id),
  prezzo           INTEGER      NOT NULL CHECK (prezzo > 0),
  scorta           INTEGER      CHECK (scorta >= 0),           -- NULL = illimitata
  PRIMARY KEY (id_negozio, id_oggetto)
);

CREATE TABLE acquisti (
  id               INTEGER      PRIMARY KEY,
  data             TIMESTAMP    NOT NULL,
  prezzo_pagato    INTEGER      NOT NULL,
  id_giocatore     INTEGER      NOT NULL REFERENCES giocatori(id),  -- Effettua
  id_oggetto       INTEGER      NOT NULL REFERENCES oggetti(id),    -- Riguarda
  id_negozio       INTEGER      NOT NULL REFERENCES negozi(id)      -- Presso
);

CREATE TABLE nemici (
  id               INTEGER      PRIMARY KEY,
  nome             VARCHAR(40)  NOT NULL UNIQUE,
  hp               INTEGER      NOT NULL,
  danno            INTEGER      NOT NULL,
  velocita         DECIMAL(3,1) NOT NULL,
  comportamento    VARCHAR(12)  NOT NULL CHECK (comportamento IN ('insegui','zigzag','tank','fantasma','sparatore','boss')),
  punti            INTEGER      NOT NULL,
  exp              INTEGER      NOT NULL,
  colore           CHAR(7)      NOT NULL
);

CREATE TABLE missioni (
  id                 INTEGER     PRIMARY KEY,
  titolo             VARCHAR(60) NOT NULL UNIQUE,
  descrizione        VARCHAR(250),
  icona              VARCHAR(8)  NOT NULL,
  difficolta         INTEGER     NOT NULL CHECK (difficolta BETWEEN 1 AND 5),
  ondate             INTEGER     NOT NULL CHECK (ondate > 0),
  ricompensa_monete  INTEGER     NOT NULL,
  ricompensa_exp     INTEGER     NOT NULL,
  ambientazione      CHAR(7)     NOT NULL
);

-- Entità DEBOLE: identificata da Missione + numero
CREATE TABLE obiettivi (
  id_missione      INTEGER      NOT NULL REFERENCES missioni(id) ON DELETE CASCADE,
  numero           INTEGER      NOT NULL,
  descrizione      VARCHAR(120) NOT NULL,
  tipo             VARCHAR(10)  NOT NULL CHECK (tipo IN ('completa','uccisioni','eco','raccogli','intatto','tempo')),
  target           INTEGER      NOT NULL,
  id_nemico        INTEGER      REFERENCES nemici(id),
  PRIMARY KEY (id_missione, numero)
);

-- N:M Missione <-> Nemico
CREATE TABLE comparse (
  id_missione      INTEGER      NOT NULL REFERENCES missioni(id) ON DELETE CASCADE,
  id_nemico        INTEGER      NOT NULL REFERENCES nemici(id),
  ondata           INTEGER      NOT NULL,
  quantita         INTEGER      NOT NULL CHECK (quantita > 0),
  PRIMARY KEY (id_missione, id_nemico, ondata)
);

CREATE TABLE partite (
  id               INTEGER      PRIMARY KEY,
  data_inizio      TIMESTAMP    NOT NULL,
  durata           INTEGER      NOT NULL,          -- secondi
  punteggio        INTEGER      NOT NULL,
  esito            VARCHAR(10)  NOT NULL CHECK (esito IN ('vittoria','sconfitta')),
  stelle           INTEGER      NOT NULL CHECK (stelle BETWEEN 0 AND 3),
  monete_raccolte  INTEGER      NOT NULL,
  id_personaggio   INTEGER      NOT NULL REFERENCES personaggi(id) ON DELETE CASCADE, -- Gioca
  id_missione      INTEGER      NOT NULL REFERENCES missioni(id)                      -- Relativa
);

-- N:M Partita <-> Nemico
CREATE TABLE abbattimenti (
  id_partita       INTEGER      NOT NULL REFERENCES partite(id) ON DELETE CASCADE,
  id_nemico        INTEGER      NOT NULL REFERENCES nemici(id),
  quantita         INTEGER      NOT NULL CHECK (quantita > 0),
  PRIMARY KEY (id_partita, id_nemico)
);

-- ---------- Esempi di query ----------
-- Classifica: le 10 migliori partite con eroe e giocatore
-- SELECT g.username, p.nome, m.titolo, pa.punteggio
-- FROM partite pa JOIN personaggi p ON p.id = pa.id_personaggio
--   JOIN giocatori g ON g.id = p.id_giocatore JOIN missioni m ON m.id = pa.id_missione
-- ORDER BY pa.punteggio DESC LIMIT 10;
--
-- Punteggio totale di ogni gilda
-- SELECT gi.nome, SUM(pa.punteggio) AS totale
-- FROM gilde gi JOIN giocatori g ON g.id_gilda = gi.id JOIN personaggi p ON p.id_giocatore = g.id
--   JOIN partite pa ON pa.id_personaggio = p.id
-- GROUP BY gi.id, gi.nome ORDER BY totale DESC;
