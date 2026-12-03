/* =========================================================
   ECHOES · Arena del Tempo — Livello dati (v2)
   Il "database" è salvato nel browser (localStorage) ed è
   organizzato come le tabelle dell'E/R (vedi schema.sql, ER.md).
   ========================================================= */
'use strict';

const DB_KEY = 'echoes-db-v2';
const DB_VERSION = 4;
const STATIC_TABLES = ['specie', 'uova', 'missioni', 'comparse', 'obiettivi', 'nemici', 'sfide', 'livelli_pass', 'oggetti', 'negozi', 'cosmetici'];
const ENDLESS_ID = 99; // missione speciale: modalità infinita
const CATALOGO = ['specie', 'uova', 'missioni', 'comparse', 'obiettivi', 'nemici', 'sfide', 'livelli_pass'];

/* ---------- Schema: entità, attributi ---------- */
// attributo: [nome, tipo, chiave, obbligatorio]
const A = (n, t, k = '', r = true) => [n, t, k, r];
const SCHEMA = [
  { nome: 'Giocatore', tabella: 'giocatori', tipo: 'Entità', desc: "L'account di chi gioca.", attr: [
    A('id', 'INTEGER', 'PK'), A('username', 'VARCHAR(30)', 'UNIQUE'), A('email', 'VARCHAR(80)', '', false), A('avatar', 'VARCHAR(8)'),
    A('data_iscrizione', 'DATE'), A('monete', 'INTEGER ≥ 0'), A('pass_xp', 'INTEGER ≥ 0'),
    A('id_gilda', 'INTEGER', 'FK → Gilda', false), A('ruolo_gilda', "ENUM('capo','membro')", '', false), A('id_compagno_attivo', 'INTEGER', 'FK → Compagno', false)] },
  { nome: 'Gilda', tabella: 'gilde', tipo: 'Entità', desc: 'Gruppo di giocatori (+10% monete).', attr: [
    A('id', 'INTEGER', 'PK'), A('nome', 'VARCHAR(40)', 'UNIQUE'), A('motto', 'VARCHAR(120)', '', false), A('emblema', 'VARCHAR(8)'),
    A('colore', 'CHAR(7)'), A('data_fondazione', 'DATE'), A('livello', 'INTEGER')] },
  { nome: 'Personaggio', tabella: 'personaggi', tipo: 'Entità (padre della generalizzazione)', desc: 'Eroe di un giocatore. Generalizzazione totale ed esclusiva in 6 classi.', attr: [
    A('id', 'INTEGER', 'PK'), A('nome', 'VARCHAR(30)'), A('tipo', "ENUM(6 classi)", 'discriminatore'), A('livello', 'INTEGER'), A('esperienza', 'INTEGER'),
    A('punti_abilita', 'INTEGER'), A('hp_max', 'INTEGER'), A('attacco', 'INTEGER'), A('velocita', 'DECIMAL(3,1)'), A('colore', 'CHAR(7)'), A('data_creazione', 'DATE'),
    A('cosm_cappello', 'INTEGER', 'FK → Cosmetico', false), A('cosm_scia', 'INTEGER', 'FK → Cosmetico', false), A('cosm_aura', 'INTEGER', 'FK → Cosmetico', false),
    A('id_giocatore', 'INTEGER', 'FK → Giocatore')] },
  { nome: 'Guerriero', tabella: 'guerrieri', tipo: 'Sotto-entità (ISA Personaggio)', virtual: 'guerriero', desc: 'Asce che perforano.', attr: [A('id_personaggio', 'INTEGER', 'PK, FK'), A('forza', 'INTEGER')] },
  { nome: 'Mago', tabella: 'maghi', tipo: 'Sotto-entità (ISA Personaggio)', virtual: 'mago', desc: 'Sfere a ricerca.', attr: [A('id_personaggio', 'INTEGER', 'PK, FK'), A('mana', 'INTEGER')] },
  { nome: 'Arciere', tabella: 'arcieri', tipo: 'Sotto-entità (ISA Personaggio)', virtual: 'arciere', desc: 'Frecce e critici.', attr: [A('id_personaggio', 'INTEGER', 'PK, FK'), A('precisione', 'INTEGER')] },
  { nome: 'Ninja', tabella: 'ninja', tipo: 'Sotto-entità (ISA Personaggio)', virtual: 'ninja', desc: 'Shuriken che rimbalzano.', attr: [A('id_personaggio', 'INTEGER', 'PK, FK'), A('agilita', 'INTEGER')] },
  { nome: 'Paladino', tabella: 'paladini', tipo: 'Sotto-entità (ISA Personaggio)', virtual: 'paladino', desc: 'Martello sacro e rigenerazione.', attr: [A('id_personaggio', 'INTEGER', 'PK, FK'), A('fede', 'INTEGER')] },
  { nome: 'Alchimista', tabella: 'alchimisti', tipo: 'Sotto-entità (ISA Personaggio)', virtual: 'alchimista', desc: 'Pozioni esplosive ad area.', attr: [A('id_personaggio', 'INTEGER', 'PK, FK'), A('alchimia', 'INTEGER')] },
  { nome: 'Oggetto', tabella: 'oggetti', tipo: 'Entità', desc: 'Arma, armatura, elmo o accessorio.', attr: [
    A('id', 'INTEGER', 'PK'), A('nome', 'VARCHAR(40)', 'UNIQUE'), A('tipo', "ENUM('arma','armatura','elmo','accessorio')"), A('rarita', "ENUM('comune','raro','epico','leggendario')"),
    A('forma', 'VARCHAR(20)'), A('colore', 'CHAR(7)'), A('colore2', 'CHAR(7)'), A('bonus_attacco', 'INTEGER'), A('bonus_hp', 'INTEGER'), A('bonus_velocita', 'DECIMAL(3,1)'),
    A('bonus_cadenza', 'DECIMAL(3,2)'), A('effetto', "ENUM('critico','magnete','eco','rigenera','fortuna')", '', false), A('descrizione', 'VARCHAR(200)', '', false)] },
  { nome: 'Negozio', tabella: 'negozi', tipo: 'Entità', desc: 'Bottega di oggetti.', attr: [A('id', 'INTEGER', 'PK'), A('nome', 'VARCHAR(40)', 'UNIQUE'), A('gestore', 'VARCHAR(40)'), A('icona', 'VARCHAR(8)'), A('descrizione', 'VARCHAR(200)', '', false)] },
  { nome: 'Acquisto', tabella: 'acquisti', tipo: 'Entità', desc: 'Storico acquisti di oggetti.', attr: [
    A('id', 'INTEGER', 'PK'), A('data', 'DATETIME'), A('prezzo_pagato', 'INTEGER'), A('id_giocatore', 'INTEGER', 'FK → Giocatore'), A('id_oggetto', 'INTEGER', 'FK → Oggetto'), A('id_negozio', 'INTEGER', 'FK → Negozio')] },
  { nome: 'Missione', tabella: 'missioni', tipo: 'Entità', desc: 'Livello con ondate di nemici, diviso in 3 mondi. La missione speciale con modalita = infinita è la modalità Infinita (stage senza fine).', attr: [
    A('id', 'INTEGER', 'PK'), A('titolo', 'VARCHAR(60)', 'UNIQUE'), A('descrizione', 'VARCHAR(250)', '', false), A('icona', 'VARCHAR(8)'), A('difficolta', 'INTEGER 1-10'), A('mondo', 'INTEGER'), A('modalita', "ENUM('storia','infinita')"),
    A('ondate', 'INTEGER'), A('ricompensa_monete', 'INTEGER'), A('ricompensa_exp', 'INTEGER'), A('ambientazione', 'CHAR(7)')] },
  { nome: 'Obiettivo', tabella: 'obiettivi', tipo: 'Entità DEBOLE (dipende da Missione)', desc: 'Chiave = id_missione + numero. Ogni obiettivo vale una stella.', attr: [
    A('id_missione', 'INTEGER', 'PK, FK → Missione'), A('numero', 'INTEGER', 'PK (parziale)'), A('descrizione', 'VARCHAR(120)'), A('tipo', 'ENUM(...)'), A('target', 'INTEGER'), A('id_nemico', 'INTEGER', 'FK → Nemico', false)] },
  { nome: 'Nemico', tabella: 'nemici', tipo: 'Entità', desc: 'Bestiario.', attr: [
    A('id', 'INTEGER', 'PK'), A('nome', 'VARCHAR(40)', 'UNIQUE'), A('hp', 'INTEGER'), A('danno', 'INTEGER'), A('velocita', 'DECIMAL(3,1)'), A('comportamento', 'ENUM(...)'), A('punti', 'INTEGER'), A('exp', 'INTEGER'), A('colore', 'CHAR(7)')] },
  { nome: 'Partita', tabella: 'partite', tipo: 'Entità', desc: 'Una partita giocata. In modalità Infinita salva anche lo stage raggiunto.', attr: [
    A('id', 'INTEGER', 'PK'), A('data_inizio', 'DATETIME'), A('durata', 'INTEGER (s)'), A('punteggio', 'INTEGER'), A('esito', "ENUM('vittoria','sconfitta')"), A('stelle', 'INTEGER 0-3'),
    A('monete_raccolte', 'INTEGER'), A('forzieri_aperti', 'INTEGER'), A('stage', 'INTEGER', '', false), A('id_personaggio', 'INTEGER', 'FK → Personaggio'), A('id_missione', 'INTEGER', 'FK → Missione')] },
  { nome: 'Cosmetico', tabella: 'cosmetici', tipo: 'Entità', desc: 'Cappelli, scie e aure per personalizzare gli eroi.', attr: [
    A('id', 'INTEGER', 'PK'), A('nome', 'VARCHAR(40)', 'UNIQUE'), A('tipo', "ENUM('cappello','scia','aura')"), A('forma', 'VARCHAR(20)'), A('colore', 'VARCHAR(10)'), A('rarita', 'ENUM(...)'), A('prezzo', 'INTEGER', '', false), A('solo_pass', 'BOOLEAN')] },
  { nome: 'Specie', tabella: 'specie', tipo: 'Entità', desc: 'Tipi di pet che possono nascere dalle uova.', attr: [
    A('id', 'INTEGER', 'PK'), A('nome', 'VARCHAR(40)', 'UNIQUE'), A('forma', 'VARCHAR(20)'), A('rarita', 'ENUM(...)'), A('colore', 'CHAR(7)'), A('colore2', 'CHAR(7)'),
    A('abilita', "ENUM('attacca','raccoglie','velocita','scudo','fortuna','eco','cura','fuoco','arcobaleno','rinascita','gelo','fulmine','critico','esperienza')"), A('valore', 'DECIMAL(5,2)'), A('descrizione', 'VARCHAR(120)')] },
  { nome: 'Uovo', tabella: 'uova', tipo: 'Entità', desc: 'Uova acquistabili: ognuna ha probabilità diverse per rarità.', attr: [
    A('id', 'INTEGER', 'PK'), A('nome', 'VARCHAR(40)', 'UNIQUE'), A('prezzo', 'INTEGER'), A('colore', 'CHAR(7)'), A('colore2', 'CHAR(7)'), A('motivo', 'VARCHAR(10)'),
    A('prob_comune', 'INTEGER %'), A('prob_raro', 'INTEGER %'), A('prob_epico', 'INTEGER %'), A('prob_leggendario', 'INTEGER %')] },
  { nome: 'Compagno', tabella: 'compagni', tipo: 'Entità', desc: 'Pet posseduto da un giocatore, nato da un uovo. I doppioni diventano copie che servono per farlo evolvere (stelle).', attr: [
    A('id', 'INTEGER', 'PK'), A('nome', 'VARCHAR(30)'), A('livello', 'INTEGER 1-10'), A('esperienza', 'INTEGER'), A('stelle', 'INTEGER 0-5'), A('copie', 'INTEGER ≥ 0'), A('data_schiusa', 'DATETIME'),
    A('id_giocatore', 'INTEGER', 'FK → Giocatore'), A('id_specie', 'INTEGER', 'FK → Specie'), A('id_uovo', 'INTEGER', 'FK → Uovo', false)] },
  { nome: 'Sfida', tabella: 'sfide', tipo: 'Entità', desc: 'Catalogo delle missioni giornaliere.', attr: [
    A('id', 'INTEGER', 'PK'), A('descrizione', 'VARCHAR(100)'), A('tipo', 'ENUM(...)'), A('target', 'INTEGER'), A('id_nemico', 'INTEGER', 'FK → Nemico', false), A('ricompensa_monete', 'INTEGER'), A('ricompensa_xp', 'INTEGER')] },
  { nome: 'LivelloPass', tabella: 'livelli_pass', tipo: 'Entità', desc: 'I 100 livelli del pass battaglia e le loro ricompense.', attr: [
    A('numero', 'INTEGER 1-100', 'PK'), A('xp_richiesta', 'INTEGER'), A('ricompensa_tipo', "ENUM('monete','oggetto','cosmetico','uovo')"), A('id_ricompensa', 'INTEGER', '', false), A('quantita', 'INTEGER')] },
  // ---- Relazioni N:M e associative ----
  { nome: 'Inventario', tabella: 'inventario', tipo: 'Relazione N:M Personaggio ↔ Oggetto', desc: 'Oggetti posseduti (1 equipaggiato per slot), numero di copie e livello di potenziamento: le copie doppie si fondono per salire fino a ★10.', attr: [
    A('id_personaggio', 'INTEGER', 'PK, FK'), A('id_oggetto', 'INTEGER', 'PK, FK'), A('quantita', 'INTEGER'), A('livello', 'INTEGER 1-10'), A('equipaggiato', 'BOOLEAN')] },
  { nome: 'Catalogo', tabella: 'catalogo', tipo: 'Relazione N:M Negozio ↔ Oggetto', desc: 'Cosa vende ogni negozio.', attr: [A('id_negozio', 'INTEGER', 'PK, FK'), A('id_oggetto', 'INTEGER', 'PK, FK'), A('prezzo', 'INTEGER'), A('scorta', 'INTEGER', '', false)] },
  { nome: 'Comparsa', tabella: 'comparse', tipo: 'Relazione N:M Missione ↔ Nemico', desc: 'Nemici per ondata.', attr: [A('id_missione', 'INTEGER', 'PK, FK'), A('id_nemico', 'INTEGER', 'PK, FK'), A('ondata', 'INTEGER', 'PK'), A('quantita', 'INTEGER')] },
  { nome: 'Abbattimento', tabella: 'abbattimenti', tipo: 'Relazione N:M Partita ↔ Nemico', desc: 'Nemici sconfitti in una partita.', attr: [A('id_partita', 'INTEGER', 'PK, FK'), A('id_nemico', 'INTEGER', 'PK, FK'), A('quantita', 'INTEGER')] },
  { nome: 'Bottino', tabella: 'bottini', tipo: 'Relazione N:M Partita ↔ Oggetto', desc: 'Oggetti trovati nei forzieri durante una partita.', attr: [A('id_partita', 'INTEGER', 'PK, FK'), A('id_oggetto', 'INTEGER', 'PK, FK'), A('quantita', 'INTEGER')] },
  { nome: 'Guardaroba', tabella: 'guardaroba', tipo: 'Relazione N:M Giocatore ↔ Cosmetico', desc: 'Cosmetici sbloccati.', attr: [A('id_giocatore', 'INTEGER', 'PK, FK'), A('id_cosmetico', 'INTEGER', 'PK, FK'), A('data', 'DATE')] },
  { nome: 'Progresso', tabella: 'progressi', tipo: 'Relazione N:M Giocatore ↔ Sfida', desc: 'Missioni giornaliere assegnate e loro avanzamento.', attr: [
    A('id_giocatore', 'INTEGER', 'PK, FK'), A('id_sfida', 'INTEGER', 'PK, FK'), A('data', 'DATE', 'PK'), A('progresso', 'INTEGER'), A('riscattata', 'BOOLEAN')] },
  { nome: 'Riscatto', tabella: 'riscatti_pass', tipo: 'Relazione N:M Giocatore ↔ LivelloPass', desc: 'Ricompense del pass già riscattate.', attr: [A('id_giocatore', 'INTEGER', 'PK, FK'), A('numero', 'INTEGER', 'PK, FK'), A('data', 'DATE')] },
];

const RELAZIONI = [
  ['Appartiene', 'Giocatore (0,1)', 'Gilda (0,N)', '1:N'], ['Possiede', 'Giocatore (1,N)', 'Personaggio (1,1)', '1:N'],
  ['Effettua', 'Giocatore (0,N)', 'Acquisto (1,1)', '1:N'], ['Presso', 'Negozio (0,N)', 'Acquisto (1,1)', '1:N'], ['Riguarda', 'Oggetto (0,N)', 'Acquisto (1,1)', '1:N'],
  ['Inventario', 'Personaggio (0,N)', 'Oggetto (0,N)', 'N:M'], ['Catalogo', 'Negozio (1,N)', 'Oggetto (0,N)', 'N:M'],
  ['Gioca', 'Personaggio (0,N)', 'Partita (1,1)', '1:N'], ['Relativa', 'Missione (0,N)', 'Partita (1,1)', '1:N'],
  ['Abbattimento', 'Partita (0,N)', 'Nemico (0,N)', 'N:M'], ['Comparsa', 'Missione (1,N)', 'Nemico (0,N)', 'N:M'], ['Bottino', 'Partita (0,N)', 'Oggetto (0,N)', 'N:M'],
  ['Composta (identificante)', 'Missione (1,N)', 'Obiettivo (1,1)', '1:N'],
  ['Guardaroba', 'Giocatore (0,N)', 'Cosmetico (0,N)', 'N:M'], ['Indossa', 'Personaggio (0,3)', 'Cosmetico (0,N)', '1:N ×3'],
  ['Alleva', 'Giocatore (0,N)', 'Compagno (1,1)', '1:N'], ['Appartiene a specie', 'Specie (0,N)', 'Compagno (1,1)', '1:N'], ['Nasce da', 'Uovo (0,N)', 'Compagno (0,1)', '1:N'],
  ['Progresso', 'Giocatore (0,N)', 'Sfida (0,N)', 'N:M'], ['Riscatto', 'Giocatore (0,N)', 'LivelloPass (0,N)', 'N:M'],
  ['ISA (totale, esclusiva)', 'Personaggio', 'Guerriero / Mago / Arciere / Ninja / Paladino / Alchimista', 'Generalizzazione'],
];

/* ---------- Regole di gioco ---------- */
const CLASSI = {
  guerriero: { nome: 'Guerriero', icona: '🪓', colore: '#ff8a5c', hp: 140, atk: 14, vel: 3.0, spec: 'forza', specNome: 'Forza', specVal: 8, fire: 0.55, desc: 'Tanta vita. Asce rotanti che trapassano i nemici.', specDesc: '+2% danno per punto' },
  mago: { nome: 'Mago', icona: '🔮', colore: '#8f7bff', hp: 95, atk: 11, vel: 3.3, spec: 'mana', specNome: 'Mana', specVal: 10, fire: 0.42, desc: 'Sfere magiche che inseguono i nemici.', specDesc: '+1.7% danno per punto' },
  arciere: { nome: 'Arciere', icona: '🏹', colore: '#4fd18b', hp: 105, atk: 8, vel: 3.6, spec: 'precisione', specNome: 'Precisione', specVal: 8, fire: 0.26, desc: 'Frecce a raffica e colpi critici.', specDesc: '+1.5% critico per punto' },
  ninja: { nome: 'Ninja', icona: '🥷', colore: '#7b8cff', hp: 90, atk: 9, vel: 4.0, spec: 'agilita', specNome: 'Agilità', specVal: 8, fire: 0.32, desc: 'Velocissimo. Shuriken che rimbalzano tra i nemici.', specDesc: '+1 rimbalzo ogni 8 punti' },
  paladino: { nome: 'Paladino', icona: '⚜️', colore: '#ffcf5c', hp: 165, atk: 12, vel: 2.8, spec: 'fede', specNome: 'Fede', specVal: 8, fire: 0.6, desc: 'Martello sacro che respinge. Si cura da solo.', specDesc: '+0.15 HP/s per punto' },
  alchimista: { nome: 'Alchimista', icona: '⚗️', colore: '#3ddbb0', hp: 100, atk: 10, vel: 3.2, spec: 'alchimia', specNome: 'Alchimia', specVal: 8, fire: 0.75, desc: 'Lancia pozioni che esplodono ad area.', specDesc: '+area e danno delle esplosioni' },
};
const SPEC_KEYS = Object.values(CLASSI).map(c => c.spec);
const SLOTS = { arma: { nome: 'Arma', icona: '⚔️' }, armatura: { nome: 'Armatura', icona: '🛡️' }, elmo: { nome: 'Elmo', icona: '⛑️' }, accessorio: { nome: 'Accessorio', icona: '💍' } };
const RARITA = { comune: '#9aa5b8', raro: '#3da5ff', epico: '#b05cff', leggendario: '#ffb400' };
const RARITA_ORD = ['comune', 'raro', 'epico', 'leggendario'];
const PREZZO_RAR = { comune: 50, raro: 150, epico: 350, leggendario: 800 };
const EFFETTI = { critico: '🎯 +8% critico', magnete: '🧲 raccogli da lontano', eco: '🌀 Eco -1s', rigenera: '💚 +1 HP/s', fortuna: '🍀 +20% monete' };
const MAX_HEROES = 6, MAX_ITEM_LVL = 10, COIN_ITEM_LVL = 5, MAX_PET_STARS = 5, PASS_XP_LVL = 150, PASS_MAX = 100, MAX_PET_LVL = 10;
const expNeeded = (lvl) => 80 + lvl * 40;
const petExpNeeded = (lvl) => 100 * lvl;
const upgradeCost = (o, lvl) => Math.round(PREZZO_RAR[o.rarita] * 0.4 * lvl);            // solo monete, fino a ★5
const fuseCost = (o, lvl) => Math.round(PREZZO_RAR[o.rarita] * 0.2 * lvl);              // copia doppia + monete, fino a ★10
const evolveCost = (sp, stelle) => Math.round([400, 800, 1300, 2000, 3000][stelle] * { comune: 1, raro: 1.4, epico: 1.9, leggendario: 2.6 }[sp.rarita]);
const petPower = (c) => (1 + 0.1 * (c.livello - 1)) * (1 + 0.25 * (c.stelle || 0)); // forza del pet: livello × stelle
const itemMul = (lvl) => 1 + 0.25 * ((lvl || 1) - 1);

function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/* ---------- Dati iniziali ---------- */
function seed({ demo = true } = {}) {
  const d = {
    meta: { version: DB_VERSION, currentPlayer: null, activeChar: null, sound: true, shake: true },
    giocatori: [], gilde: [], personaggi: [], oggetti: [], inventario: [], negozi: [], catalogo: [], acquisti: [],
    missioni: [], obiettivi: [], nemici: [], comparse: [], partite: [], abbattimenti: [], bottini: [],
    cosmetici: [], guardaroba: [], specie: [], uova: [], compagni: [], sfide: [], progressi: [], livelli_pass: [], riscatti_pass: [],
  };
  if (demo) d.gilde = [
    { id: 1, nome: 'Draghi di Biscotto', motto: 'Croccanti fuori, feroci dentro', emblema: '🐉', colore: '#ff8a3d', data_fondazione: '2026-09-01', livello: 4 },
    { id: 2, nome: 'Gufi della Mezzanotte', motto: 'Vediamo il futuro... e anche il passato', emblema: '🦉', colore: '#7c5cff', data_fondazione: '2026-09-14', livello: 5 },
    { id: 3, nome: 'Clessidre Ribelli', motto: 'Il tempo è dalla nostra parte', emblema: '⏳', colore: '#19c3a6', data_fondazione: '2026-10-03', livello: 3 },
    { id: 4, nome: 'Ciambelle Cosmiche', motto: 'Rotolando tra le stelle', emblema: '🍩', colore: '#ff5fa2', data_fondazione: '2026-10-20', livello: 2 },
  ];
  // id, nome, tipo, rarita, forma, colore, colore2, atk, hp, vel, cad, effetto, descrizione
  const O = [
    [1, 'Spada di Legno', 'arma', 'comune', 'spada', '#d9a066', '#8a5a2b', 3, 0, 0, 0, null, 'Sa di pino. Fa male lo stesso.'],
    [2, 'Pugnale Rapido', 'arma', 'comune', 'pugnale', '#dfe6f0', '#7c5cff', 2, 0, 0.1, 0.08, null, 'Piccolo, leggero, velocissimo.'],
    [3, 'Arco Elfico', 'arma', 'raro', 'arco', '#7bd389', '#3a7d44', 5, 0, 0, 0.1, null, 'Leggero come una piuma.'],
    [4, 'Ascia Vichinga', 'arma', 'raro', 'ascia', '#d0d6e0', '#c9a24b', 8, 10, 0, 0, null, 'Pesante, rumorosa, efficace.'],
    [5, 'Bacchetta Stellare', 'arma', 'epico', 'bastone', '#b18cff', '#ffd84d', 8, 0, 0, 0.12, null, 'Lascia glitter ovunque.'],
    [6, 'Katana Lunare', 'arma', 'epico', 'spada', '#e6f0ff', '#5b3cc4', 11, 0, 0.2, 0.05, 'critico', 'Taglia anche la luce della luna.'],
    [7, 'Martello del Tuono', 'arma', 'leggendario', 'martello', '#ffd84d', '#3da5ff', 15, 15, 0, 0, null, 'BOOM. Solo BOOM.'],
    [8, 'Arco della Fenice', 'arma', 'leggendario', 'arco', '#ff7b39', '#ffd84d', 12, 0, 0.2, 0.15, 'critico', 'Le frecce sanno di fuoco.'],
    [9, 'Corazza di Cuoio', 'armatura', 'comune', 'corazza', '#c08850', '#7a4f2b', 0, 20, 0, 0, null, 'Comoda e profumata di cuoio.'],
    [10, 'Scudo di Latta', 'armatura', 'comune', 'scudo', '#c3cde0', '#ff4d6d', 0, 25, -0.1, 0, null, 'Ex coperchio di pentola.'],
    [11, 'Cotta di Maglia', 'armatura', 'raro', 'corazza', '#aab4c8', '#3da5ff', 0, 40, 0, 0, null, 'Tintinna quando corri.'],
    [12, "Mantello d'Ombra", 'armatura', 'raro', 'mantello', '#5a4b8a', '#ffd84d', 0, 25, 0.3, 0, null, "Ti rende un po' più sfuggente."],
    [13, 'Corazza di Drago', 'armatura', 'epico', 'corazza', '#3ddbb0', '#ff5f5f', 2, 65, -0.1, 0, 'rigenera', 'Squame vere. Si ripara da sola.'],
    [14, 'Armatura Celeste', 'armatura', 'leggendario', 'corazza', '#fff3b0', '#5cc8ff', 4, 90, 0.1, 0, 'rigenera', 'Forgiata tra le nuvole.'],
    [15, 'Cappuccio da Ladro', 'elmo', 'comune', 'cappuccio', '#6b8f5a', '#3f5a33', 1, 8, 0.1, 0, null, 'Nessuno ti nota. Quasi.'],
    [16, 'Elmo di Ferro', 'elmo', 'raro', 'elmo', '#c3cde0', '#ff4d6d', 0, 25, 0, 0, null, 'Con pennacchio d\'ordinanza.'],
    [17, 'Elmo Alato', 'elmo', 'epico', 'alato', '#e6f0ff', '#ffd84d', 3, 30, 0.2, 0, null, 'Le ali sbattono quando sei felice.'],
    [18, 'Corona del Re', 'elmo', 'leggendario', 'corona', '#ffd84d', '#ff4d6d', 5, 30, 0, 0.1, 'fortuna', 'Rubata al Re Clessidra in persona.'],
    [19, 'Amuleto Fortunato', 'accessorio', 'comune', 'amuleto', '#3ddbb0', '#ffd84d', 1, 10, 0, 0, 'fortuna', 'Quadrifoglio garantito.'],
    [20, 'Stivali Razzo', 'accessorio', 'raro', 'stivali', '#ff5f5f', '#ffd84d', 0, 0, 0.6, 0, null, 'Attenzione agli spigoli.'],
    [21, "Calamita d'Oro", 'accessorio', 'raro', 'calamita', '#ff4d6d', '#e6ecf5', 0, 0, 0, 0, 'magnete', 'Le monete ti adorano.'],
    [22, 'Anello di Rubino', 'accessorio', 'raro', 'anello', '#ffd84d', '#ff4d6d', 4, 0, 0, 0.05, 'critico', 'Brilla quando colpisci forte.'],
    [23, 'Clessidra Tascabile', 'accessorio', 'epico', 'clessidra', '#ffd84d', '#5cc8ff', 2, 0, 0.2, 0.15, 'eco', "Sabbia che scende all'insù."],
    [24, 'Anello del Tempo', 'accessorio', 'leggendario', 'anello', '#c3cde0', '#2fd8ff', 4, 0, 0.2, 0.25, 'eco', 'Il tempo scorre più lento... per gli altri.'],
    [25, 'Piuma della Fenice', 'accessorio', 'leggendario', 'piuma', '#ff7b39', '#ffd84d', 3, 20, 0.2, 0.1, 'rigenera', 'Calda al tatto.'],
  ];
  d.oggetti = O.map(([id, nome, tipo, rarita, forma, colore, colore2, a, h, v, c, effetto, descrizione]) =>
    ({ id, nome, tipo, rarita, forma, colore, colore2, bonus_attacco: a, bonus_hp: h, bonus_velocita: v, bonus_cadenza: c, effetto, descrizione }));

  d.negozi = [
    { id: 1, nome: 'Bottega di Nonna Clessidra', gestore: 'Nonna Clessidra', icona: '👵', descrizione: 'Prezzi onesti e biscotti gratis.' },
    { id: 2, nome: 'Forgia del Drago', gestore: 'Mastro Fumo', icona: '🔥', descrizione: 'Armi e armature forgiate nel fuoco di drago.' },
    { id: 3, nome: 'Mercato di Mezzanotte', gestore: 'Il Mercante Velato', icona: '🌙', descrizione: 'Rarità che spuntano solo al buio.' },
  ];
  [[1, [1, 2, 9, 10, 15, 19, 3, 20]], [2, [1, 4, 6, 7, 11, 16, 13, 8]], [3, [5, 12, 21, 22, 23, 17, 24, 18, 14, 25]]].forEach(([n, ids]) => ids.forEach(io => {
    const o = d.oggetti[io - 1], base = PREZZO_RAR[o.rarita];
    d.catalogo.push({ id_negozio: n, id_oggetto: io, prezzo: n === 1 ? Math.round(base * 0.9) : n === 3 ? Math.round(base * 1.1) : base, scorta: o.rarita === 'leggendario' ? 3 : (o.rarita === 'epico' ? 6 : null) });
  }));

  // Cosmetici: id, nome, tipo, forma, colore, colore2, rarita, prezzo, solo_pass
  const CS = [
    [1, 'Fiocco Rosa', 'cappello', 'fiocco', '#ff5fa2', null, 'comune', 120], [2, 'Orecchie da Gatto', 'cappello', 'gatto', '#ff9f45', null, 'comune', 150],
    [3, 'Cappello da Pirata', 'cappello', 'pirata', '#2b2140', null, 'raro', 250], [4, 'Cilindro Elegante', 'cappello', 'cilindro', '#2b2140', '#ff4d6d', 'raro', 300],
    [5, 'Cappello da Chef', 'cappello', 'chef', '#ffffff', null, 'comune', 200], [6, 'Corona di Fiori', 'cappello', 'fiori', '#ff7eb6', null, 'raro', 220],
    [7, 'Aureola', 'cappello', 'aureola', '#ffd84d', null, 'epico', null], [8, 'Corna da Diavoletto', 'cappello', 'corna', '#ff4d6d', null, 'raro', null],
    [9, 'Cappello Cosmico', 'cappello', 'cosmico', '#2b2d7a', null, 'leggendario', null], [10, 'Antenne Aliene', 'cappello', 'antenne', '#7bd389', null, 'epico', null],
    [11, 'Scia di Stelline', 'scia', 'stelle', '#ffd84d', null, 'comune', 180], [12, 'Scia di Bolle', 'scia', 'bolle', '#7be0ff', null, 'comune', 150],
    [13, 'Scia di Cuoricini', 'scia', 'cuori', '#ff5fa2', null, 'raro', 200], [14, 'Scia di Fiamme', 'scia', 'fiamme', '#ff7b39', null, 'epico', null],
    [15, 'Scia Arcobaleno', 'scia', 'arcobaleno', '#ff5fa2', null, 'leggendario', null], [16, 'Scia di Fulmini', 'scia', 'fulmini', '#5cc8ff', null, 'epico', null],
    [17, 'Aura Dorata', 'aura', 'aura', '#ffd84d', null, 'epico', 400], [18, 'Aura Glaciale', 'aura', 'aura', '#7be0ff', null, 'epico', 400],
    [19, 'Aura Ombra', 'aura', 'aura', '#7c5cff', null, 'leggendario', null], [20, 'Aura Cosmica', 'aura', 'aura', 'cosmica', null, 'leggendario', null],
  ];
  d.cosmetici = CS.map(([id, nome, tipo, forma, colore, colore2, rarita, prezzo]) => ({ id, nome, tipo, forma, colore, colore2, rarita, prezzo, solo_pass: prezzo == null }));

  d.specie = [
    { id: 1, nome: 'Micio Biscotto', forma: 'gatto', rarita: 'comune', colore: '#ffb36b', colore2: '#fff3e0', abilita: 'attacca', valore: 0.5, descrizione: 'Graffia i nemici vicini.' },
    { id: 2, nome: 'Cucciolo Pallino', forma: 'cane', rarita: 'comune', colore: '#e9c08f', colore2: '#9a6a3a', abilita: 'raccoglie', valore: 150, descrizione: 'Riporta monete e gemme da lontano.' },
    { id: 3, nome: 'Coniglietto Sprint', forma: 'coniglio', rarita: 'comune', colore: '#ffffff', colore2: '#ffb3c8', abilita: 'velocita', valore: 0.12, descrizione: '+12% velocità di movimento.' },
    { id: 4, nome: 'Slimy', forma: 'slime', rarita: 'comune', colore: '#7be0ff', colore2: '#3da5ff', abilita: 'scudo', valore: 12, descrizione: 'Una bolla para un colpo ogni 12s.' },
    { id: 5, nome: 'Volpe Furbetta', forma: 'volpe', rarita: 'raro', colore: '#ff8a3d', colore2: '#ffffff', abilita: 'fortuna', valore: 0.3, descrizione: '+30% monete a fine partita.' },
    { id: 6, nome: 'Gufo Saggio', forma: 'gufo', rarita: 'raro', colore: '#b08968', colore2: '#ffe9a8', abilita: 'eco', valore: 1.5, descrizione: "L'Eco si ricarica 1.5s prima." },
    { id: 7, nome: 'Panda Coccolone', forma: 'panda', rarita: 'raro', colore: '#ffffff', colore2: '#2b2140', abilita: 'cura', valore: 2, descrizione: 'Ti cura di 2 HP al secondo.' },
    { id: 8, nome: 'Draghetto Brace', forma: 'drago', rarita: 'epico', colore: '#ff6b6b', colore2: '#ffd84d', abilita: 'fuoco', valore: 1, descrizione: 'Sputa palle di fuoco sui nemici.' },
    { id: 9, nome: 'Unicorno Glitter', forma: 'unicorno', rarita: 'epico', colore: '#fff0fb', colore2: '#b18cff', abilita: 'arcobaleno', valore: 3, descrizione: 'Cura 3 HP/s e +15% danno.' },
    { id: 10, nome: 'Fenice Solare', forma: 'fenice', rarita: 'leggendario', colore: '#ff7b39', colore2: '#ffd84d', abilita: 'rinascita', valore: 0.5, descrizione: 'Ti fa rinascere una volta e lancia fuoco.' },
  ];
  // nuove specie (v3)
  [
    [11, 'Pinguino Ciuffo', 'pinguino', 'comune', '#3d4a6b', '#ffffff', 'scudo', 10, 'Una bolla para un colpo ogni 10s.'],
    [12, 'Ranocchio Salterino', 'rana', 'comune', '#7bd389', '#e8ffd0', 'velocita', 0.15, '+15% velocità di movimento.'],
    [13, 'Criceto Guanciotto', 'criceto', 'comune', '#f2c38f', '#fff3e0', 'raccoglie', 170, 'Infila monete nelle guance e te le porta.'],
    [14, 'Pulcino Pio', 'pulcino', 'comune', '#ffe14d', '#ff9f45', 'fortuna', 0.2, '+20% monete a fine partita.'],
    [15, 'Orsetto Miele', 'orso', 'comune', '#b9824f', '#f2d2a9', 'cura', 1.5, 'Ti cura di 1.5 HP al secondo.'],
    [16, 'Riccio Spillo', 'riccio', 'raro', '#a5764a', '#f3dcc0', 'attacca', 0.7, 'Punge forte i nemici vicini.'],
    [17, 'Ape Ronzina', 'ape', 'raro', '#ffd23f', '#2b2140', 'fulmine', 0.6, 'Scarica fulmini a catena su 3 nemici.'],
    [18, 'Polpo Inchiostro', 'polpo', 'raro', '#b18cff', '#ffd6ff', 'gelo', 0.7, 'Spruzza inchiostro che rallenta i nemici.'],
    [19, 'Koala Dormiglione', 'koala', 'raro', '#b8bfcc', '#f3d0e0', 'eco', 1.2, "L'Eco si ricarica 1.2s prima."],
    [20, 'Lupetto Ululà', 'lupo', 'raro', '#8e9aaf', '#ffffff', 'attacca', 0.9, 'Morde i nemici con grinta.'],
    [21, 'Axolotl Rosa', 'axolotl', 'raro', '#ffb3d1', '#ff5fa2', 'cura', 2.5, 'Ti cura di 2.5 HP al secondo.'],
    [22, 'Capibara Zen', 'capibara', 'raro', '#b08060', '#e0c0a0', 'esperienza', 0.25, '+25% esperienza a fine partita.'],
    [23, 'Tartaruga Saggia', 'tartaruga', 'epico', '#7bd389', '#c08850', 'scudo', 7, 'Guscio magico: para un colpo ogni 7s.'],
    [24, 'Fantasmino Bu', 'fantasmino', 'epico', '#f2f0ff', '#b18cff', 'gelo', 1, 'Soffio gelido che rallenta e ferisce.'],
    [25, 'Leoncino Re', 'leone', 'epico', '#ffc857', '#ff8a3d', 'critico', 0.12, '+12% probabilità di colpo critico.'],
    [26, 'Robottino Bip', 'robot', 'epico', '#c3cde0', '#5cc8ff', 'fulmine', 1, 'Laser elettrico a catena.'],
    [27, 'Draghetto Glaciale', 'drago', 'epico', '#7be0ff', '#e6f8ff', 'gelo', 1.2, 'Palle di ghiaccio che congelano.'],
    [28, 'Gatto Spaziale', 'gatto', 'epico', '#7c5cff', '#ffd84d', 'attacca', 1.2, 'Graffi cosmici fortissimi.'],
    [29, 'Slime Dorato', 'slime', 'leggendario', '#ffd84d', '#ffb400', 'fortuna', 0.6, '+60% monete a fine partita!'],
    [30, 'Unicorno Notturno', 'unicorno', 'leggendario', '#3b3d8f', '#ffd84d', 'arcobaleno', 5, 'Cura 5 HP/s e +15% danno.'],
    [31, 'Fenice di Ghiaccio', 'fenice', 'leggendario', '#7be0ff', '#ffffff', 'rinascita', 0.6, 'Rinasci una volta e congeli i nemici.'],
    [32, 'Drago Cosmico', 'drago', 'leggendario', '#5b3cc4', '#ffd84d', 'fuoco', 1.8, 'Fuoco stellare potentissimo.'],
  ].forEach(([id, nome, forma, rarita, colore, colore2, abilita, valore, descrizione]) => d.specie.push({ id, nome, forma, rarita, colore, colore2, abilita, valore, descrizione }));
  d.uova = [
    { id: 1, nome: 'Uovo del Prato', prezzo: 250, colore: '#c9f5d0', colore2: '#4fd18b', motivo: 'macchie', prob_comune: 70, prob_raro: 25, prob_epico: 5, prob_leggendario: 0 },
    { id: 2, nome: 'Uovo Stellato', prezzo: 600, colore: '#e3dbff', colore2: '#7c5cff', motivo: 'stelle', prob_comune: 30, prob_raro: 45, prob_epico: 22, prob_leggendario: 3 },
    { id: 3, nome: 'Uovo del Drago', prezzo: 1500, colore: '#ffd8b8', colore2: '#ff5f5f', motivo: 'squame', prob_comune: 0, prob_raro: 30, prob_epico: 50, prob_leggendario: 20 },
    { id: 4, nome: "Uovo dell'Oceano", prezzo: 900, colore: '#d6f3ff', colore2: '#3da5ff', motivo: 'onde', prob_comune: 15, prob_raro: 55, prob_epico: 27, prob_leggendario: 3 },
    { id: 5, nome: 'Uovo Arcobaleno', prezzo: 3000, colore: '#fff0fb', colore2: '#ff7eb6', motivo: 'arcobaleno', prob_comune: 0, prob_raro: 5, prob_epico: 55, prob_leggendario: 40 },
  ];
  d.sfide = [
    { id: 1, descrizione: 'Sconfiggi 60 nemici', tipo: 'uccisioni', target: 60, id_nemico: null, ricompensa_monete: 80, ricompensa_xp: 150 },
    { id: 2, descrizione: "Sconfiggi 15 nemici con l'Eco", tipo: 'eco', target: 15, id_nemico: null, ricompensa_monete: 90, ricompensa_xp: 170 },
    { id: 3, descrizione: "Usa l'Eco 12 volte", tipo: 'eco_usi', target: 12, id_nemico: null, ricompensa_monete: 70, ricompensa_xp: 140 },
    { id: 4, descrizione: 'Raccogli 80 monete in battaglia', tipo: 'monete', target: 80, id_nemico: null, ricompensa_monete: 60, ricompensa_xp: 150 },
    { id: 5, descrizione: 'Apri 3 forzieri', tipo: 'forzieri', target: 3, id_nemico: null, ricompensa_monete: 100, ricompensa_xp: 180 },
    { id: 6, descrizione: 'Vinci 2 missioni', tipo: 'vittorie', target: 2, id_nemico: null, ricompensa_monete: 120, ricompensa_xp: 200 },
    { id: 7, descrizione: 'Gioca 3 partite', tipo: 'partite', target: 3, id_nemico: null, ricompensa_monete: 60, ricompensa_xp: 120 },
    { id: 8, descrizione: 'Ottieni 5 stelle', tipo: 'stelle', target: 5, id_nemico: null, ricompensa_monete: 110, ricompensa_xp: 200 },
    { id: 9, descrizione: 'Sconfiggi 3 Golem di Marzapane', tipo: 'nemico', target: 3, id_nemico: 3, ricompensa_monete: 90, ricompensa_xp: 160 },
    { id: 10, descrizione: 'Sconfiggi 40 Slime Gommosi', tipo: 'nemico', target: 40, id_nemico: 1, ricompensa_monete: 70, ricompensa_xp: 140 },
    { id: 11, descrizione: 'Raggiungi lo stage 8 in modalità Infinita', tipo: 'stage', target: 8, id_nemico: null, ricompensa_monete: 130, ricompensa_xp: 220 },
    { id: 12, descrizione: 'Sconfiggi 3 nemici élite', tipo: 'elite', target: 3, id_nemico: null, ricompensa_monete: 110, ricompensa_xp: 190 },
  ];
  // Pass battaglia: 100 livelli
  const passCosm = { 10: 8, 20: 14, 30: 10, 40: 16, 50: 7, 60: 19, 70: 15, 80: 9, 100: 20 };
  const rp = mulberry32(777);
  for (let n = 1; n <= PASS_MAX; n++) {
    let rec;
    if (passCosm[n]) rec = { ricompensa_tipo: 'cosmetico', id_ricompensa: passCosm[n], quantita: 1 };
    else if (n === 90) rec = { ricompensa_tipo: 'uovo', id_ricompensa: 3, quantita: 1 };
    else if (n % 5 === 0) rec = { ricompensa_tipo: 'uovo', id_ricompensa: n < 30 ? 1 : 2, quantita: 1 };
    else if (n % 3 === 0) {
      const pool = n < 30 ? ['comune', 'raro'] : n < 70 ? ['raro', 'epico'] : ['epico', 'leggendario'];
      const rar = pool[rp() < 0.65 ? 0 : 1], opts = d.oggetti.filter(o => o.rarita === rar);
      rec = { ricompensa_tipo: 'oggetto', id_ricompensa: opts[Math.floor(rp() * opts.length)].id, quantita: 1 };
    } else rec = { ricompensa_tipo: 'monete', id_ricompensa: null, quantita: 40 + n * 4 };
    d.livelli_pass.push({ numero: n, xp_richiesta: (n - 1) * PASS_XP_LVL, ...rec });
  }

  d.nemici = [
    { id: 1, nome: 'Slime Gommoso', hp: 22, danno: 8, velocita: 1.3, comportamento: 'insegui', punti: 10, exp: 4, colore: '#5fd35f' },
    { id: 2, nome: 'Pipistrello Pazzo', hp: 14, danno: 6, velocita: 2.4, comportamento: 'zigzag', punti: 12, exp: 4, colore: '#9b6bff' },
    { id: 3, nome: 'Golem di Marzapane', hp: 110, danno: 18, velocita: 0.75, comportamento: 'tank', punti: 40, exp: 14, colore: '#d49a6a' },
    { id: 4, nome: 'Spettro Sbadato', hp: 34, danno: 10, velocita: 1.6, comportamento: 'fantasma', punti: 20, exp: 8, colore: '#bfe8ff' },
    { id: 5, nome: 'Fungo Cannoniere', hp: 40, danno: 9, velocita: 0.9, comportamento: 'sparatore', punti: 25, exp: 10, colore: '#ff6b6b' },
    { id: 6, nome: 'Re Clessidra', hp: 1600, danno: 22, velocita: 1.0, comportamento: 'boss', punti: 500, exp: 120, colore: '#ffcc33' },
    { id: 7, nome: 'Slime di Lava', hp: 34, danno: 11, velocita: 1.4, comportamento: 'insegui', punti: 15, exp: 6, colore: '#ff7b39' },
    { id: 8, nome: 'Pipistrello Glaciale', hp: 22, danno: 8, velocita: 2.7, comportamento: 'zigzag', punti: 16, exp: 6, colore: '#7be0ff' },
    { id: 9, nome: 'Golem di Cioccolato', hp: 160, danno: 22, velocita: 0.8, comportamento: 'tank', punti: 55, exp: 18, colore: '#8a5a3b' },
    { id: 10, nome: 'Spettro Reale', hp: 50, danno: 13, velocita: 1.8, comportamento: 'fantasma', punti: 28, exp: 11, colore: '#d8b4ff' },
    { id: 11, nome: 'Fungo Velenoso', hp: 55, danno: 12, velocita: 1.0, comportamento: 'sparatore', punti: 32, exp: 13, colore: '#b05cff' },
    { id: 12, nome: 'Re Clessidra Oscuro', hp: 2400, danno: 26, velocita: 1.1, comportamento: 'boss', punti: 800, exp: 180, colore: '#9b7bff' },
  ];
  d.missioni = [
    { id: 1, titolo: 'Il Prato dei Primi Passi', icona: '🌱', difficolta: 1, ondate: 3, ricompensa_monete: 60, ricompensa_exp: 60, ambientazione: '#bdf0c4', descrizione: 'Gli slime hanno invaso il prato. Impara: fermati per sparare, muoviti e lascia combattere la tua Eco!' },
    { id: 2, titolo: 'La Caverna dei Pipistrelli', icona: '🦇', difficolta: 2, ondate: 4, ricompensa_monete: 90, ricompensa_exp: 90, ambientazione: '#d8ccff', descrizione: 'Svolazzi impazziti ovunque. Non farti accerchiare.' },
    { id: 3, titolo: 'Il Forno del Golem', icona: '🧁', difficolta: 3, ondate: 4, ricompensa_monete: 130, ricompensa_exp: 130, ambientazione: '#ffe0c2', descrizione: 'I golem di marzapane sono lenti... ma picchiano duro.' },
    { id: 4, titolo: 'Il Cimitero Smemorato', icona: '👻', difficolta: 3, ondate: 4, ricompensa_monete: 150, ricompensa_exp: 150, ambientazione: '#cfe6f7', descrizione: 'Spettri che appaiono e scompaiono. Fidati della tua Eco.' },
    { id: 5, titolo: 'La Foresta dei Funghi', icona: '🍄', difficolta: 4, ondate: 5, ricompensa_monete: 200, ricompensa_exp: 200, ambientazione: '#ffd6dd', descrizione: 'I funghi sparano spore. Muoviti sempre!' },
    { id: 6, titolo: 'La Torre del Re Clessidra', icona: '⏳', difficolta: 5, ondate: 3, ricompensa_monete: 400, ricompensa_exp: 350, ambientazione: '#fff1b8', descrizione: 'Il boss finale controlla il tempo. Usa il passato contro di lui!' },
  ];
  d.missioni.forEach(m => { m.mondo = 1; m.modalita = 'storia'; });
  // id, titolo, icona, difficolta, ondate, ambientazione, nemici, boss, descrizione
  const NUOVE = [
    [7, 'La Spiaggia dei Granchi', '🦀', 3, 4, '#ffe9b0', [1, 2, 5], 0, 'Sabbia, sole e funghi che sparano dalle dune.'],
    [8, 'Il Vulcano Pepato', '🌋', 3, 4, '#ffc9b0', [7, 3, 2], 0, 'Gli slime qui sono fatti di lava. Scotta!'],
    [9, 'Il Ghiacciaio Brrr', '🧊', 4, 5, '#d6f3ff', [8, 4, 1], 0, 'Pipistrelli glaciali velocissimi tra il ghiaccio.'],
    [10, 'La Palude Gommosa', '🐸', 4, 5, '#cfe8c0', [1, 7, 11], 0, 'Funghi velenosi nascosti tra le canne.'],
    [11, 'La Biblioteca Infestata', '📚', 5, 5, '#e8d8ff', [4, 10, 2], 0, 'Spettri reali che leggono... e mordono.'],
    [12, 'Il Ritorno del Re', '👑', 5, 4, '#fff1b8', [7, 8, 5], 6, 'Il Re Clessidra è tornato, più arrabbiato di prima!'],
    [13, 'Il Luna Park Stregato', '🎡', 5, 5, '#ffd1ec', [2, 8, 10, 5], 0, 'Giostre infestate e zucchero filato maledetto.'],
    [14, 'Il Deserto delle Clessidre', '🏜️', 6, 5, '#f5e0b8', [9, 3, 11], 0, 'Golem di cioccolato che non si sciolgono mai.'],
    [15, 'Le Nuvole di Zucchero', '☁️', 6, 6, '#eaf2ff', [8, 2, 10], 0, 'Combatti tra le nuvole, attento a non cadere!'],
    [16, 'Il Laboratorio Pazzo', '🧪', 7, 6, '#d9f7e6', [7, 11, 9, 4], 0, 'Esperimenti scappati dalle provette.'],
    [17, 'Il Castello di Cioccolato', '🏰', 7, 6, '#e8cdb0', [9, 10, 11, 7], 0, "L'ultima difesa prima dell'Abisso."],
    [18, "L'Abisso del Tempo", '🌀', 8, 5, '#d0c8f0', [7, 8, 9, 10, 11], 12, 'Il Re Clessidra Oscuro ti aspetta. Finale epico!'],
  ];
  NUOVE.forEach(([id, titolo, icona, difficolta, ondate, ambientazione, , , descrizione]) =>
    d.missioni.push({ id, titolo, icona, difficolta, ondate, ricompensa_monete: 60 + difficolta * 45, ricompensa_exp: 60 + difficolta * 40, ambientazione, descrizione, mondo: id <= 12 ? 2 : 3, modalita: 'storia' }));
  d.missioni.push({ id: ENDLESS_ID, titolo: 'Modalità Infinita', icona: '♾️', difficolta: 1, ondate: 0, ricompensa_monete: 0, ricompensa_exp: 0, ambientazione: '#bdf0c4', descrizione: 'Stage senza fine: ogni stage superato i nemici diventano più forti. Quanto resisti?', mondo: 0, modalita: 'infinita' });
  const C = (m, w, n, q) => d.comparse.push({ id_missione: m, id_nemico: n, ondata: w, quantita: q });
  C(1, 1, 1, 8); C(1, 2, 1, 10); C(1, 2, 2, 4); C(1, 3, 1, 12); C(1, 3, 2, 8);
  C(2, 1, 2, 10); C(2, 2, 2, 14); C(2, 2, 1, 6); C(2, 3, 2, 18); C(2, 3, 3, 1); C(2, 4, 2, 20); C(2, 4, 1, 10);
  C(3, 1, 1, 12); C(3, 1, 3, 1); C(3, 2, 3, 3); C(3, 2, 2, 10); C(3, 3, 3, 4); C(3, 3, 1, 14); C(3, 4, 3, 6); C(3, 4, 2, 12);
  C(4, 1, 4, 8); C(4, 2, 4, 12); C(4, 2, 1, 8); C(4, 3, 4, 14); C(4, 3, 2, 10); C(4, 4, 4, 18); C(4, 4, 3, 3);
  C(5, 1, 5, 4); C(5, 1, 1, 8); C(5, 2, 5, 6); C(5, 2, 2, 10); C(5, 3, 5, 8); C(5, 3, 4, 8); C(5, 4, 5, 8); C(5, 4, 3, 3); C(5, 4, 2, 10); C(5, 5, 5, 10); C(5, 5, 4, 10); C(5, 5, 3, 4);
  C(6, 1, 1, 14); C(6, 1, 2, 10); C(6, 1, 5, 4); C(6, 2, 3, 4); C(6, 2, 4, 10); C(6, 2, 5, 6); C(6, 3, 6, 1);
  // ondate delle nuove missioni (generate in modo deterministico)
  const nomeNem = (id) => [, 'Slime Gommosi', 'Pipistrelli Pazzi', 'Golem di Marzapane', 'Spettri Sbadati', 'Funghi Cannonieri', '', 'Slime di Lava', 'Pipistrelli Glaciali', 'Golem di Cioccolato', 'Spettri Reali', 'Funghi Velenosi'][id];
  const obNuove = [];
  NUOVE.forEach(([id, , , diff, ondate, , pool, boss]) => {
    let tot = 0;
    for (let w = 1; w <= ondate; w++) {
      if (boss && w === ondate) { C(id, w, boss, 1); C(id, w, pool[0], 6 + diff); tot += 6 + diff; continue; }
      const n = 7 + w * 3 + diff * 2, kinds = pool.filter((_, i) => (i + w) % pool.length !== 0 || pool.length < 3);
      kinds.forEach((k, i) => { const nem = d.nemici.find(x => x.id === k); const q = Math.max(1, Math.round(n / kinds.length * (nem.comportamento === 'tank' ? 0.35 : 1) * (i === 0 ? 1.2 : 1))); C(id, w, k, q); tot += q; });
    }
    const k1 = pool.find(k => d.nemici.find(x => x.id === k).comportamento !== 'tank') || pool[0];
    const quanti = Math.round(d.comparse.filter(c => c.id_missione === id && c.id_nemico === k1).reduce((s, c) => s + c.quantita, 0) * 0.7);
    obNuove.push([id, 1, boss ? `Sconfiggi il ${d.nemici.find(x => x.id === boss).nome}` : 'Completa tutte le ondate', 'completa', 1]);
    obNuove.push(id % 2 ? [id, 2, `Sconfiggi ${quanti} ${nomeNem(k1)}`, 'uccisioni', quanti, k1] : [id, 2, `Sconfiggi ${Math.round(tot * 0.8)} nemici`, 'uccisioni', Math.round(tot * 0.8)]);
    obNuove.push([[id, 3, `Sconfiggi ${8 + diff * 2} nemici con la tua Eco`, 'eco', 8 + diff * 2], [id, 3, `Raccogli ${40 + diff * 10} monete`, 'raccogli', 40 + diff * 10], [id, 3, `Finisci con almeno il ${30 + diff * 3}% di vita`, 'intatto', 30 + diff * 3]][id % 3]);
  });
  const Ob = (m, n, desc, tipo, target, id_nemico = null) => d.obiettivi.push({ id_missione: m, numero: n, descrizione: desc, tipo, target, id_nemico });
  obNuove.forEach(o => Ob(...o));
  Ob(ENDLESS_ID, 1, 'Raggiungi lo stage 10', 'stage', 10); Ob(ENDLESS_ID, 2, 'Sconfiggi 200 nemici', 'uccisioni', 200); Ob(ENDLESS_ID, 3, 'Sconfiggi 50 nemici con la tua Eco', 'eco', 50);
  Ob(1, 1, 'Completa tutte le ondate', 'completa', 1); Ob(1, 2, 'Sconfiggi 25 Slime Gommosi', 'uccisioni', 25, 1); Ob(1, 3, 'Sconfiggi 3 nemici con la tua Eco', 'eco', 3);
  Ob(2, 1, 'Completa tutte le ondate', 'completa', 1); Ob(2, 2, 'Raccogli 40 monete', 'raccogli', 40); Ob(2, 3, 'Finisci con almeno il 50% di vita', 'intatto', 50);
  Ob(3, 1, 'Completa tutte le ondate', 'completa', 1); Ob(3, 2, 'Sconfiggi 5 Golem di Marzapane', 'uccisioni', 5, 3); Ob(3, 3, 'Sconfiggi 10 nemici con la tua Eco', 'eco', 10);
  Ob(4, 1, 'Completa tutte le ondate', 'completa', 1); Ob(4, 2, 'Sconfiggi 25 Spettri Sbadati', 'uccisioni', 25, 4); Ob(4, 3, 'Vinci in meno di 170 secondi', 'tempo', 170);
  Ob(5, 1, 'Completa tutte le ondate', 'completa', 1); Ob(5, 2, 'Sconfiggi 120 nemici', 'uccisioni', 120); Ob(5, 3, 'Finisci con almeno il 40% di vita', 'intatto', 40);
  Ob(6, 1, 'Sconfiggi il Re Clessidra', 'completa', 1); Ob(6, 2, 'Sconfiggi 15 nemici con la tua Eco', 'eco', 15); Ob(6, 3, 'Raccogli 80 monete', 'raccogli', 80);

  // Giocatori demo (solo nella modalità offline)
  const npc = !demo ? [] : [
    ['LunaPixel', '🦊', 1, 'capo', 'Volpina', 'arciere', 7, 5], ['Turbo_Tommy', '🐢', 1, 'membro', 'Guscio', 'paladino', 4, 3],
    ['MagoMerlo', '🐦', 2, 'capo', 'Merlino Jr', 'mago', 9, 6], ['Giuly99', '🐱', 2, 'membro', 'Micia', 'ninja', 5, 1],
    ['SirPanino', '🥪', 3, 'capo', 'Sir Crosta', 'guerriero', 8, 7], ['Kira_Zero', '🐼', 3, 'membro', 'Bambù', 'alchimista', 6, 9],
    ['BitBoss', '🤖', 4, 'capo', 'Byte', 'guerriero', 10, 8], ['Nebbia', '👻', null, null, 'Foschia', 'mago', 3, 4],
  ];
  const rnd = mulberry32(42);
  npc.forEach(([user, av, g, ruolo, pnome, tipo, lvl, pet], i) => {
    const id = i + 1;
    d.compagni.push({ id, nome: d.specie[pet - 1].nome.split(' ')[0], livello: 1 + Math.floor(rnd() * 5), esperienza: 0, data_schiusa: '2026-11-01T10:00:00', id_giocatore: id, id_specie: pet, id_uovo: 1 + Math.floor(rnd() * 3), stelle: Math.floor(rnd() * 3), copie: 0 });
    d.giocatori.push({ id, username: user, email: null, avatar: av, data_iscrizione: `2026-${g ? '09' : '10'}-${String(3 + i * 3).padStart(2, '0')}`, monete: Math.round(200 + rnd() * 900),
      pass_xp: Math.round(rnd() * 6000), id_gilda: g, ruolo_gilda: ruolo, id_compagno_attivo: id });
    const c = CLASSI[tipo];
    const pers = { id, nome: pnome, tipo, livello: lvl, esperienza: Math.round(rnd() * 60), punti_abilita: 0, hp_max: c.hp + (lvl - 1) * 5, attacco: c.atk + (lvl - 1), velocita: c.vel, colore: c.colore,
      data_creazione: '2026-10-01', id_giocatore: id, cosm_cappello: rnd() < 0.5 ? 1 + Math.floor(rnd() * 6) : null, cosm_scia: rnd() < 0.4 ? 11 + Math.floor(rnd() * 3) : null, cosm_aura: null };
    SPEC_KEYS.forEach(k => pers[k] = null); pers[c.spec] = c.specVal + lvl - 1;
    d.personaggi.push(pers);
    const bySlot = {};
    [1 + Math.floor(rnd() * 25), 1 + Math.floor(rnd() * 25), 1 + Math.floor(rnd() * 25)].forEach(io => { const o = d.oggetti[io - 1]; if (bySlot[o.tipo]) return; bySlot[o.tipo] = io;
      d.inventario.push({ id_personaggio: id, id_oggetto: io, quantita: 1, livello: 1 + Math.floor(rnd() * 3), equipaggiato: true });
      d.acquisti.push({ id: d.acquisti.length + 1, data: `2026-11-${String(2 + i).padStart(2, '0')}T15:30:00`, prezzo_pagato: PREZZO_RAR[o.rarita], id_giocatore: id, id_oggetto: io, id_negozio: 1 + Math.floor(rnd() * 3) }); });
    const nPart = 3 + Math.floor(rnd() * 3);
    for (let k = 0; k < nPart; k++) {
      const m = 1 + Math.min(5, Math.floor(rnd() * Math.min(6, 1 + lvl / 2))), win = rnd() > 0.25;
      const part = { id: d.partite.length + 1, data_inizio: `2026-11-${String(5 + Math.floor(rnd() * 24)).padStart(2, '0')}T${14 + Math.floor(rnd() * 8)}:${String(Math.floor(rnd() * 60)).padStart(2, '0')}:00`,
        durata: Math.round(90 + rnd() * 200), punteggio: Math.round((win ? 600 : 200) * m + rnd() * 900 * m), esito: win ? 'vittoria' : 'sconfitta',
        stelle: win ? 1 + Math.floor(rnd() * 3) : 0, monete_raccolte: Math.round(20 + rnd() * 80), forzieri_aperti: Math.floor(rnd() * 4), id_personaggio: id, id_missione: m };
      d.partite.push(part);
      d.comparse.filter(cp => cp.id_missione === m).forEach(cp => {
        const q = Math.round(cp.quantita * (win ? 1 : rnd())); if (q <= 0) return;
        const ex = d.abbattimenti.find(a => a.id_partita === part.id && a.id_nemico === cp.id_nemico);
        if (ex) ex.quantita += q; else d.abbattimenti.push({ id_partita: part.id, id_nemico: cp.id_nemico, quantita: q });
      });
    }
  });
  if (demo) endlessDemo(d, rnd);
  return d;
}
/* corse dimostrative in modalità Infinita per la classifica */
function endlessDemo(d, rnd) {
  d.personaggi.filter(p => p.id <= 8).forEach(p => {
    const stage = 3 + Math.floor(rnd() * 14);
    d.partite.push({ id: d.partite.reduce((m, r) => Math.max(m, r.id), 0) + 1, data_inizio: `2026-11-${String(10 + Math.floor(rnd() * 18)).padStart(2, '0')}T18:${String(Math.floor(rnd() * 60)).padStart(2, '0')}:00`,
      durata: 40 + stage * 25, punteggio: stage * 650 + Math.round(rnd() * 900), esito: 'sconfitta', stelle: stage >= 10 ? 2 : 1, monete_raccolte: stage * 12,
      forzieri_aperti: Math.floor(stage / 3), stage, id_personaggio: p.id, id_missione: ENDLESS_ID });
  });
}

/* ---------- API del database ---------- */
const NO_ID = new Set(['inventario', 'catalogo', 'obiettivi', 'comparse', 'abbattimenti', 'bottini', 'guardaroba', 'progressi', 'livelli_pass', 'riscatti_pass']);
const DB = {
  data: null,
  key: DB_KEY,     // offline: 'echoes-db-v2' · online: 'echoes-cloud-v1:<id utente>'
  demo: true,      // offline ci sono giocatori, gilde e partite dimostrative
  load() {
    try { this.data = this.key ? JSON.parse(localStorage.getItem(this.key)) : null; } catch (e) { this.data = null; }
    if (this.data && this.data.meta && this.data.meta.version === 2) this.migrate();
    if (this.data && this.data.meta && this.data.meta.version === 3) this.migrate4();
    if (!this.data || !this.data.meta || this.data.meta.version !== DB_VERSION) { this.data = seed({ demo: this.demo }); this.save(true); }
    if (this.demo) try { localStorage.removeItem('echoes-db-v1'); } catch (e) { /* vecchia versione */ }
  },
  useOffline() { this.key = DB_KEY; this.demo = true; this.load(); },
  useCloudUser(uid) { this.key = 'echoes-cloud-v1:' + uid; this.demo = false; this.load(); },
  memoryOnly() { this.key = null; this.demo = false; this.data = seed({ demo: false }); },   // prima dell'accesso
  /* salvataggio da mandare nel cloud: solo i progressi, non i cataloghi del gioco */
  exportSave() {
    const out = {};
    for (const k in this.data) if (!STATIC_TABLES.includes(k)) out[k] = this.data[k];
    out.meta = { ...this.data.meta }; delete out.meta.dirty; delete out.meta.cloudRev;
    return out;
  },
  /* carica un salvataggio (dal cloud o dalla versione offline) e lo aggiorna all'ultima versione */
  adopt(data, rev) {
    const fresh = seed({ demo: false });
    const d = { ...fresh, ...data };
    STATIC_TABLES.forEach(t => { d[t] = fresh[t]; });
    d.meta = { ...fresh.meta, ...data.meta };
    this.data = d;
    if (d.meta.version === 2) this.migrate();
    if (this.data.meta.version === 3) this.migrate4();
    this.data.meta.version = DB_VERSION; this.data.meta.cloudRev = rev || 0; this.data.meta.dirty = false;
    this.save(true);
  },
  /* progressi della modalità offline (prima che esistessero gli account), ripuliti dai dati finti */
  legacyOffline() {
    let d = null; try { d = JSON.parse(localStorage.getItem(DB_KEY)); } catch (e) { return null; }
    if (!d || !d.meta || !d.meta.currentPlayer || d.meta.importedCloud) return null;
    const me = d.meta.currentPlayer, has = (t) => Array.isArray(d[t]) ? d[t] : [];
    const chars = new Set(has('personaggi').filter(p => p.id_giocatore === me).map(p => p.id));
    const parts = new Set(has('partite').filter(p => chars.has(p.id_personaggio)).map(p => p.id));
    const out = { ...d, gilde: [] };
    out.giocatori = has('giocatori').filter(g => g.id === me).map(g => ({ ...g, id_gilda: null, ruolo_gilda: null }));
    out.personaggi = has('personaggi').filter(p => chars.has(p.id));
    out.inventario = has('inventario').filter(i => chars.has(i.id_personaggio));
    out.partite = has('partite').filter(p => parts.has(p.id));
    out.abbattimenti = has('abbattimenti').filter(a => parts.has(a.id_partita));
    out.bottini = has('bottini').filter(a => parts.has(a.id_partita));
    ['acquisti', 'compagni'].forEach(t => { out[t] = has(t).filter(r => r.id_giocatore === me); });
    ['guardaroba', 'progressi', 'riscatti_pass'].forEach(t => { out[t] = has(t).filter(r => r.id_giocatore === me); });
    try { d.meta.importedCloud = true; localStorage.setItem(DB_KEY, JSON.stringify(d)); } catch (e) { /* niente */ }
    return out;
  },
  migrate() {
    // v2 -> v3: nuovi pet, uova, missioni, nemici e sfide SENZA perdere i progressi del giocatore
    const fresh = seed();
    CATALOGO.forEach(t => { this.data[t] = fresh[t]; });
    if (this.demo) { const rnd = mulberry32(99), tmp = { personaggi: this.data.personaggi, partite: this.data.partite }; endlessDemo(tmp, rnd); }
    this.data.meta.version = 3; this.save();
  },
  migrate4() {
    // v3 -> v4: stelle e copie dei pet; i livelli degli oggetti restano
    this.data.compagni.forEach(c => { if (c.stelle == null) c.stelle = 0; if (c.copie == null) c.copie = 0; });
    this.data.meta.version = 4; this.save();
  },
  /* salva sul dispositivo; se c'è un account, segna le modifiche e le manda nel cloud (internal = salvataggio tecnico) */
  save(internal = false) {
    const online = !internal && typeof Cloud !== 'undefined' && Cloud.user;
    if (online) this.data.meta.dirty = true;
    if (this.key) try { localStorage.setItem(this.key, JSON.stringify(this.data)); } catch (e) { console.warn('Salvataggio fallito', e); }
    if (online) Cloud.queueSave();
  },
  all(t) { return this.data[t]; },
  get(t, id) { return this.data[t].find(r => r.id === id); },
  where(t, fn) { return this.data[t].filter(fn); },
  nextId(t) { return this.data[t].reduce((m, r) => Math.max(m, r.id || 0), 0) + 1; },
  insert(t, rec) { if (!NO_ID.has(t) && rec.id == null) rec.id = this.nextId(t); this.data[t].push(rec); this.save(); return rec; },
  remove(t, fn) { this.data[t] = this.data[t].filter(r => !fn(r)); this.save(); },
  reset() { if (this.key) localStorage.removeItem(this.key); this.load(); },
  me() { return this.data.meta.currentPlayer ? this.get('giocatori', this.data.meta.currentPlayer) : null; },
  myChars() { const me = this.me(); return me ? this.where('personaggi', p => p.id_giocatore === me.id) : []; },
  activeChar() { const mine = this.myChars(); return mine.find(p => p.id === this.data.meta.activeChar) || mine[0] || null; },
  myPets() { const me = this.me(); return me ? this.where('compagni', c => c.id_giocatore === me.id) : []; },
  activePet() { const me = this.me(); return me && me.id_compagno_attivo ? this.get('compagni', me.id_compagno_attivo) : null; },
  owns(idCosm) { const me = this.me(); return !!me && this.data.guardaroba.some(g => g.id_giocatore === me.id && g.id_cosmetico === idCosm); },
  subTable(tipo) { const spec = CLASSI[tipo].spec; return this.where('personaggi', p => p.tipo === tipo).map(p => ({ id_personaggio: p.id, [spec]: p[spec] })); },
};

/* Oggetti equipaggiati per slot */
function equipped(p) {
  const out = {};
  DB.where('inventario', i => i.id_personaggio === p.id && i.equipaggiato).forEach(i => { const o = DB.get('oggetti', i.id_oggetto); if (o) out[o.tipo] = { ...o, livello: i.livello || 1 }; });
  return out;
}
/* Statistiche effettive = base + oggetti (con potenziamento) */
function charStats(p) {
  const eq = equipped(p);
  let atk = p.attacco, hp = p.hp_max, vel = p.velocita, cad = 0;
  const fx = { critico: 0, magnete: 0, eco: 0, rigenera: 0, fortuna: 0 };
  Object.values(eq).forEach(o => {
    const m = itemMul(o.livello);
    atk += Math.round(o.bonus_attacco * m); hp += Math.round(o.bonus_hp * m); vel += o.bonus_velocita * m; cad += o.bonus_cadenza * m;
    if (o.effetto) fx[o.effetto] += { critico: 0.08, magnete: 120, eco: 1, rigenera: 1, fortuna: 0.2 }[o.effetto] * m;
  });
  const cls = CLASSI[p.tipo];
  return { atk: Math.round(atk), hp: Math.round(hp), vel: Math.round(vel * 10) / 10, cad, speed: vel * 70, fireDelay: cls.fire * Math.max(0.45, 1 - cad), eq, fx, spec: cls.spec, specVal: p[cls.spec] || 0 };
}
/* Aspetto dell'eroe per il disegno */
function heroLook(p) {
  const eq = equipped(p);
  return { tipo: p.tipo, colore: p.colore, arma: eq.arma, armatura: eq.armatura, elmo: eq.elmo,
    cappello: p.cosm_cappello ? DB.get('cosmetici', p.cosm_cappello) : null, aura: p.cosm_aura ? DB.get('cosmetici', p.cosm_aura) : null,
    scia: p.cosm_scia ? DB.get('cosmetici', p.cosm_scia) : null, seed: p.id * 0.77 };
}
function playerTotalScore(idGiocatore) {
  const chars = DB.where('personaggi', p => p.id_giocatore === idGiocatore).map(p => p.id);
  return DB.where('partite', pa => chars.includes(pa.id_personaggio)).reduce((s, pa) => s + pa.punteggio, 0);
}
const storyMissions = () => DB.where('missioni', m => m.modalita !== 'infinita');
function bestStage(idGiocatore) {
  const chars = DB.where('personaggi', p => p.id_giocatore === idGiocatore).map(p => p.id);
  return Math.max(0, ...DB.where('partite', pa => pa.id_missione === ENDLESS_ID && chars.includes(pa.id_personaggio)).map(pa => pa.stage || 0));
}
/* Pass battaglia */
const passLevel = (xp) => Math.min(PASS_MAX, 1 + Math.floor(xp / PASS_XP_LVL));
/* Missioni giornaliere: 3 al giorno, uguali per tutto il giorno */
function dailyQuests() {
  const me = DB.me(); if (!me) return [];
  const d = today();
  let rows = DB.where('progressi', r => r.id_giocatore === me.id && r.data === d);
  if (!rows.length) {
    const rng = mulberry32(hashStr(d + ':' + me.id)), ids = DB.all('sfide').map(s => s.id);
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    ids.slice(0, 3).forEach(id => DB.data.progressi.push({ id_giocatore: me.id, id_sfida: id, data: d, progresso: 0, riscattata: false }));
    DB.save(); rows = DB.where('progressi', r => r.id_giocatore === me.id && r.data === d);
  }
  return rows.map(r => ({ ...r, sfida: DB.get('sfide', r.id_sfida), ref: r }));
}
