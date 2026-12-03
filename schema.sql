-- =========================================================
--  ECHOES · Arena del Tempo — Schema logico SQL (v4)
--  Generato dallo schema E/R dell'app (db.js).
--  Generalizzazione Personaggio -> 6 classi: una tabella per il padre + una per ogni figlia.
--  La modalità Infinita è una riga di 'missioni' con modalita = 'infinita'; le partite salvano lo stage.
--  Le chiavi esterne sono aggiunte in fondo con ALTER TABLE.
-- =========================================================

-- Giocatore · Entità
CREATE TABLE giocatori (
  id                  INTEGER NOT NULL,
  username            VARCHAR(30) NOT NULL UNIQUE,
  email               VARCHAR(80),
  avatar              VARCHAR(8) NOT NULL,
  data_iscrizione     DATE NOT NULL,
  monete              INTEGER CHECK (monete >= 0) NOT NULL,
  pass_xp             INTEGER CHECK (pass_xp >= 0) NOT NULL,
  id_gilda            INTEGER,
  ruolo_gilda         VARCHAR(20) CHECK (ruolo_gilda IN ('capo','membro')),
  id_compagno_attivo  INTEGER,
  PRIMARY KEY (id)
);

-- Gilda · Entità
CREATE TABLE gilde (
  id                  INTEGER NOT NULL,
  nome                VARCHAR(40) NOT NULL UNIQUE,
  motto               VARCHAR(120),
  emblema             VARCHAR(8) NOT NULL,
  colore              CHAR(7) NOT NULL,
  data_fondazione     DATE NOT NULL,
  livello             INTEGER NOT NULL,
  PRIMARY KEY (id)
);

-- Personaggio · Entità (padre della generalizzazione)
CREATE TABLE personaggi (
  id                  INTEGER NOT NULL,
  nome                VARCHAR(30) NOT NULL,
  tipo                VARCHAR(20) NOT NULL,
  livello             INTEGER NOT NULL,
  esperienza          INTEGER NOT NULL,
  punti_abilita       INTEGER NOT NULL,
  hp_max              INTEGER NOT NULL,
  attacco             INTEGER NOT NULL,
  velocita            DECIMAL(3,1) NOT NULL,
  colore              CHAR(7) NOT NULL,
  data_creazione      DATE NOT NULL,
  cosm_cappello       INTEGER,
  cosm_scia           INTEGER,
  cosm_aura           INTEGER,
  id_giocatore        INTEGER NOT NULL,
  PRIMARY KEY (id)
);

-- Guerriero · Sotto-entità (ISA Personaggio)
CREATE TABLE guerrieri (
  id_personaggio      INTEGER NOT NULL,
  forza               INTEGER NOT NULL,
  PRIMARY KEY (id_personaggio)
);

-- Mago · Sotto-entità (ISA Personaggio)
CREATE TABLE maghi (
  id_personaggio      INTEGER NOT NULL,
  mana                INTEGER NOT NULL,
  PRIMARY KEY (id_personaggio)
);

-- Arciere · Sotto-entità (ISA Personaggio)
CREATE TABLE arcieri (
  id_personaggio      INTEGER NOT NULL,
  precisione          INTEGER NOT NULL,
  PRIMARY KEY (id_personaggio)
);

-- Ninja · Sotto-entità (ISA Personaggio)
CREATE TABLE ninja (
  id_personaggio      INTEGER NOT NULL,
  agilita             INTEGER NOT NULL,
  PRIMARY KEY (id_personaggio)
);

-- Paladino · Sotto-entità (ISA Personaggio)
CREATE TABLE paladini (
  id_personaggio      INTEGER NOT NULL,
  fede                INTEGER NOT NULL,
  PRIMARY KEY (id_personaggio)
);

-- Alchimista · Sotto-entità (ISA Personaggio)
CREATE TABLE alchimisti (
  id_personaggio      INTEGER NOT NULL,
  alchimia            INTEGER NOT NULL,
  PRIMARY KEY (id_personaggio)
);

-- Oggetto · Entità
CREATE TABLE oggetti (
  id                  INTEGER NOT NULL,
  nome                VARCHAR(40) NOT NULL UNIQUE,
  tipo                VARCHAR(20) CHECK (tipo IN ('arma','armatura','elmo','accessorio')) NOT NULL,
  rarita              VARCHAR(20) CHECK (rarita IN ('comune','raro','epico','leggendario')) NOT NULL,
  forma               VARCHAR(20) NOT NULL,
  colore              CHAR(7) NOT NULL,
  colore2             CHAR(7) NOT NULL,
  bonus_attacco       INTEGER NOT NULL,
  bonus_hp            INTEGER NOT NULL,
  bonus_velocita      DECIMAL(3,1) NOT NULL,
  bonus_cadenza       DECIMAL(3,2) NOT NULL,
  effetto             VARCHAR(20) CHECK (effetto IN ('critico','magnete','eco','rigenera','fortuna')),
  descrizione         VARCHAR(200),
  PRIMARY KEY (id)
);

-- Negozio · Entità
CREATE TABLE negozi (
  id                  INTEGER NOT NULL,
  nome                VARCHAR(40) NOT NULL UNIQUE,
  gestore             VARCHAR(40) NOT NULL,
  icona               VARCHAR(8) NOT NULL,
  descrizione         VARCHAR(200),
  PRIMARY KEY (id)
);

-- Acquisto · Entità
CREATE TABLE acquisti (
  id                  INTEGER NOT NULL,
  data                TIMESTAMP NOT NULL,
  prezzo_pagato       INTEGER NOT NULL,
  id_giocatore        INTEGER NOT NULL,
  id_oggetto          INTEGER NOT NULL,
  id_negozio          INTEGER NOT NULL,
  PRIMARY KEY (id)
);

-- Missione · Entità
CREATE TABLE missioni (
  id                  INTEGER NOT NULL,
  titolo              VARCHAR(60) NOT NULL UNIQUE,
  descrizione         VARCHAR(250),
  icona               VARCHAR(8) NOT NULL,
  difficolta          INTEGER NOT NULL,
  mondo               INTEGER NOT NULL,
  modalita            VARCHAR(20) CHECK (modalita IN ('storia','infinita')) NOT NULL,
  ondate              INTEGER NOT NULL,
  ricompensa_monete   INTEGER NOT NULL,
  ricompensa_exp      INTEGER NOT NULL,
  ambientazione       CHAR(7) NOT NULL,
  PRIMARY KEY (id)
);

-- Obiettivo · Entità DEBOLE (dipende da Missione)
CREATE TABLE obiettivi (
  id_missione         INTEGER NOT NULL,
  numero              INTEGER NOT NULL,
  descrizione         VARCHAR(120) NOT NULL,
  tipo                VARCHAR(20) NOT NULL,
  target              INTEGER NOT NULL,
  id_nemico           INTEGER,
  PRIMARY KEY (id_missione, numero)
);

-- Nemico · Entità
CREATE TABLE nemici (
  id                  INTEGER NOT NULL,
  nome                VARCHAR(40) NOT NULL UNIQUE,
  hp                  INTEGER NOT NULL,
  danno               INTEGER NOT NULL,
  velocita            DECIMAL(3,1) NOT NULL,
  comportamento       VARCHAR(20) NOT NULL,
  punti               INTEGER NOT NULL,
  exp                 INTEGER NOT NULL,
  colore              CHAR(7) NOT NULL,
  PRIMARY KEY (id)
);

-- Partita · Entità
CREATE TABLE partite (
  id                  INTEGER NOT NULL,
  data_inizio         TIMESTAMP NOT NULL,
  durata              INTEGER NOT NULL,
  punteggio           INTEGER NOT NULL,
  esito               VARCHAR(20) CHECK (esito IN ('vittoria','sconfitta')) NOT NULL,
  stelle              INTEGER NOT NULL,
  monete_raccolte     INTEGER NOT NULL,
  forzieri_aperti     INTEGER NOT NULL,
  stage               INTEGER,
  id_personaggio      INTEGER NOT NULL,
  id_missione         INTEGER NOT NULL,
  PRIMARY KEY (id)
);

-- Cosmetico · Entità
CREATE TABLE cosmetici (
  id                  INTEGER NOT NULL,
  nome                VARCHAR(40) NOT NULL UNIQUE,
  tipo                VARCHAR(20) CHECK (tipo IN ('cappello','scia','aura')) NOT NULL,
  forma               VARCHAR(20) NOT NULL,
  colore              VARCHAR(10) NOT NULL,
  rarita              VARCHAR(20) NOT NULL,
  prezzo              INTEGER,
  solo_pass           BOOLEAN NOT NULL,
  PRIMARY KEY (id)
);

-- Specie · Entità
CREATE TABLE specie (
  id                  INTEGER NOT NULL,
  nome                VARCHAR(40) NOT NULL UNIQUE,
  forma               VARCHAR(20) NOT NULL,
  rarita              VARCHAR(20) NOT NULL,
  colore              CHAR(7) NOT NULL,
  colore2             CHAR(7) NOT NULL,
  abilita             VARCHAR(20) CHECK (abilita IN ('attacca','raccoglie','velocita','scudo','fortuna','eco','cura','fuoco','arcobaleno','rinascita','gelo','fulmine','critico','esperienza')) NOT NULL,
  valore              DECIMAL(5,2) NOT NULL,
  descrizione         VARCHAR(120) NOT NULL,
  PRIMARY KEY (id)
);

-- Uovo · Entità
CREATE TABLE uova (
  id                  INTEGER NOT NULL,
  nome                VARCHAR(40) NOT NULL UNIQUE,
  prezzo              INTEGER NOT NULL,
  colore              CHAR(7) NOT NULL,
  colore2             CHAR(7) NOT NULL,
  motivo              VARCHAR(10) NOT NULL,
  prob_comune         INTEGER NOT NULL,
  prob_raro           INTEGER NOT NULL,
  prob_epico          INTEGER NOT NULL,
  prob_leggendario    INTEGER NOT NULL,
  PRIMARY KEY (id)
);

-- Compagno · Entità
CREATE TABLE compagni (
  id                  INTEGER NOT NULL,
  nome                VARCHAR(30) NOT NULL,
  livello             INTEGER NOT NULL,
  esperienza          INTEGER NOT NULL,
  stelle              INTEGER NOT NULL,
  copie               INTEGER CHECK (copie >= 0) NOT NULL,
  data_schiusa        TIMESTAMP NOT NULL,
  id_giocatore        INTEGER NOT NULL,
  id_specie           INTEGER NOT NULL,
  id_uovo             INTEGER,
  PRIMARY KEY (id)
);

-- Sfida · Entità
CREATE TABLE sfide (
  id                  INTEGER NOT NULL,
  descrizione         VARCHAR(100) NOT NULL,
  tipo                VARCHAR(20) NOT NULL,
  target              INTEGER NOT NULL,
  id_nemico           INTEGER,
  ricompensa_monete   INTEGER NOT NULL,
  ricompensa_xp       INTEGER NOT NULL,
  PRIMARY KEY (id)
);

-- LivelloPass · Entità
CREATE TABLE livelli_pass (
  numero              INTEGER NOT NULL,
  xp_richiesta        INTEGER NOT NULL,
  ricompensa_tipo     VARCHAR(20) CHECK (ricompensa_tipo IN ('monete','oggetto','cosmetico','uovo')) NOT NULL,
  id_ricompensa       INTEGER,
  quantita            INTEGER NOT NULL,
  PRIMARY KEY (numero)
);

-- Inventario · Relazione N:M Personaggio ↔ Oggetto
CREATE TABLE inventario (
  id_personaggio      INTEGER NOT NULL,
  id_oggetto          INTEGER NOT NULL,
  quantita            INTEGER NOT NULL,
  livello             INTEGER NOT NULL,
  equipaggiato        BOOLEAN NOT NULL,
  PRIMARY KEY (id_personaggio, id_oggetto)
);

-- Catalogo · Relazione N:M Negozio ↔ Oggetto
CREATE TABLE catalogo (
  id_negozio          INTEGER NOT NULL,
  id_oggetto          INTEGER NOT NULL,
  prezzo              INTEGER NOT NULL,
  scorta              INTEGER,
  PRIMARY KEY (id_negozio, id_oggetto)
);

-- Comparsa · Relazione N:M Missione ↔ Nemico
CREATE TABLE comparse (
  id_missione         INTEGER NOT NULL,
  id_nemico           INTEGER NOT NULL,
  ondata              INTEGER NOT NULL,
  quantita            INTEGER NOT NULL,
  PRIMARY KEY (id_missione, id_nemico, ondata)
);

-- Abbattimento · Relazione N:M Partita ↔ Nemico
CREATE TABLE abbattimenti (
  id_partita          INTEGER NOT NULL,
  id_nemico           INTEGER NOT NULL,
  quantita            INTEGER NOT NULL,
  PRIMARY KEY (id_partita, id_nemico)
);

-- Bottino · Relazione N:M Partita ↔ Oggetto
CREATE TABLE bottini (
  id_partita          INTEGER NOT NULL,
  id_oggetto          INTEGER NOT NULL,
  quantita            INTEGER NOT NULL,
  PRIMARY KEY (id_partita, id_oggetto)
);

-- Guardaroba · Relazione N:M Giocatore ↔ Cosmetico
CREATE TABLE guardaroba (
  id_giocatore        INTEGER NOT NULL,
  id_cosmetico        INTEGER NOT NULL,
  data                DATE NOT NULL,
  PRIMARY KEY (id_giocatore, id_cosmetico)
);

-- Progresso · Relazione N:M Giocatore ↔ Sfida
CREATE TABLE progressi (
  id_giocatore        INTEGER NOT NULL,
  id_sfida            INTEGER NOT NULL,
  data                DATE NOT NULL,
  progresso           INTEGER NOT NULL,
  riscattata          BOOLEAN NOT NULL,
  PRIMARY KEY (id_giocatore, id_sfida, data)
);

-- Riscatto · Relazione N:M Giocatore ↔ LivelloPass
CREATE TABLE riscatti_pass (
  id_giocatore        INTEGER NOT NULL,
  numero              INTEGER NOT NULL,
  data                DATE NOT NULL,
  PRIMARY KEY (id_giocatore, numero)
);

-- ---------- Chiavi esterne ----------
ALTER TABLE giocatori ADD FOREIGN KEY (id_gilda) REFERENCES gilde(id);
ALTER TABLE giocatori ADD FOREIGN KEY (id_compagno_attivo) REFERENCES compagni(id);
ALTER TABLE personaggi ADD FOREIGN KEY (cosm_cappello) REFERENCES cosmetici(id);
ALTER TABLE personaggi ADD FOREIGN KEY (cosm_scia) REFERENCES cosmetici(id);
ALTER TABLE personaggi ADD FOREIGN KEY (cosm_aura) REFERENCES cosmetici(id);
ALTER TABLE personaggi ADD FOREIGN KEY (id_giocatore) REFERENCES giocatori(id);
ALTER TABLE guerrieri ADD FOREIGN KEY (id_personaggio) REFERENCES personaggi(id) ON DELETE CASCADE;
ALTER TABLE maghi ADD FOREIGN KEY (id_personaggio) REFERENCES personaggi(id) ON DELETE CASCADE;
ALTER TABLE arcieri ADD FOREIGN KEY (id_personaggio) REFERENCES personaggi(id) ON DELETE CASCADE;
ALTER TABLE ninja ADD FOREIGN KEY (id_personaggio) REFERENCES personaggi(id) ON DELETE CASCADE;
ALTER TABLE paladini ADD FOREIGN KEY (id_personaggio) REFERENCES personaggi(id) ON DELETE CASCADE;
ALTER TABLE alchimisti ADD FOREIGN KEY (id_personaggio) REFERENCES personaggi(id) ON DELETE CASCADE;
ALTER TABLE acquisti ADD FOREIGN KEY (id_giocatore) REFERENCES giocatori(id);
ALTER TABLE acquisti ADD FOREIGN KEY (id_oggetto) REFERENCES oggetti(id);
ALTER TABLE acquisti ADD FOREIGN KEY (id_negozio) REFERENCES negozi(id);
ALTER TABLE obiettivi ADD FOREIGN KEY (id_missione) REFERENCES missioni(id) ON DELETE CASCADE;
ALTER TABLE obiettivi ADD FOREIGN KEY (id_nemico) REFERENCES nemici(id);
ALTER TABLE partite ADD FOREIGN KEY (id_personaggio) REFERENCES personaggi(id);
ALTER TABLE partite ADD FOREIGN KEY (id_missione) REFERENCES missioni(id);
ALTER TABLE compagni ADD FOREIGN KEY (id_giocatore) REFERENCES giocatori(id) ON DELETE CASCADE;
ALTER TABLE compagni ADD FOREIGN KEY (id_specie) REFERENCES specie(id);
ALTER TABLE compagni ADD FOREIGN KEY (id_uovo) REFERENCES uova(id);
ALTER TABLE sfide ADD FOREIGN KEY (id_nemico) REFERENCES nemici(id);
ALTER TABLE inventario ADD FOREIGN KEY (id_personaggio) REFERENCES personaggi(id) ON DELETE CASCADE;
ALTER TABLE inventario ADD FOREIGN KEY (id_oggetto) REFERENCES oggetti(id);
ALTER TABLE catalogo ADD FOREIGN KEY (id_negozio) REFERENCES negozi(id);
ALTER TABLE catalogo ADD FOREIGN KEY (id_oggetto) REFERENCES oggetti(id);
ALTER TABLE comparse ADD FOREIGN KEY (id_missione) REFERENCES missioni(id) ON DELETE CASCADE;
ALTER TABLE comparse ADD FOREIGN KEY (id_nemico) REFERENCES nemici(id);
ALTER TABLE abbattimenti ADD FOREIGN KEY (id_partita) REFERENCES partite(id) ON DELETE CASCADE;
ALTER TABLE abbattimenti ADD FOREIGN KEY (id_nemico) REFERENCES nemici(id);
ALTER TABLE bottini ADD FOREIGN KEY (id_partita) REFERENCES partite(id) ON DELETE CASCADE;
ALTER TABLE bottini ADD FOREIGN KEY (id_oggetto) REFERENCES oggetti(id);
ALTER TABLE guardaroba ADD FOREIGN KEY (id_giocatore) REFERENCES giocatori(id) ON DELETE CASCADE;
ALTER TABLE guardaroba ADD FOREIGN KEY (id_cosmetico) REFERENCES cosmetici(id);
ALTER TABLE progressi ADD FOREIGN KEY (id_giocatore) REFERENCES giocatori(id) ON DELETE CASCADE;
ALTER TABLE progressi ADD FOREIGN KEY (id_sfida) REFERENCES sfide(id);
ALTER TABLE riscatti_pass ADD FOREIGN KEY (id_giocatore) REFERENCES giocatori(id) ON DELETE CASCADE;
ALTER TABLE riscatti_pass ADD FOREIGN KEY (numero) REFERENCES livelli_pass(numero);

-- ---------- Esempi di query ----------
-- Classifica della modalità Infinita (stage più alto)
-- SELECT g.username, p.nome, pa.stage, pa.punteggio FROM partite pa
--   JOIN personaggi p ON p.id = pa.id_personaggio JOIN giocatori g ON g.id = p.id_giocatore
--   JOIN missioni m ON m.id = pa.id_missione WHERE m.modalita = 'infinita'
--   ORDER BY pa.stage DESC, pa.punteggio DESC LIMIT 10;
--
-- Stelle ottenute per ogni mondo da un giocatore
-- SELECT m.mondo, SUM(best.stelle) FROM missioni m JOIN (
--   SELECT pa.id_missione, MAX(pa.stelle) AS stelle FROM partite pa JOIN personaggi p ON p.id = pa.id_personaggio
--   WHERE p.id_giocatore = 1 GROUP BY pa.id_missione) best ON best.id_missione = m.id GROUP BY m.mondo;
--
-- Pet di ogni giocatore con specie e rarità
-- SELECT g.username, c.nome, s.nome AS specie, s.rarita, c.livello FROM compagni c
--   JOIN giocatori g ON g.id = c.id_giocatore JOIN specie s ON s.id = c.id_specie;
