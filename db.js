/* =========================================================
   ECHOES · Arena del Tempo — Livello dati
   Il "database" è salvato nel browser (localStorage) ma è
   organizzato ESATTAMENTE come le tabelle dell'E/R
   (vedi database/schema.sql e docs/ER.md).
   ========================================================= */
'use strict';

const DB_KEY = 'echoes-db-v1';
const DB_VERSION = 1;

/* ---------- Schema: entità, attributi, relazioni ---------- */
// attributo: [nome, tipo, chiave, obbligatorio]
const SCHEMA = [
  { nome: 'Giocatore', tabella: 'giocatori', tipo: 'Entità', desc: "L'account di chi gioca. Può far parte di una gilda.", attr: [
    ['id', 'INTEGER', 'PK', true], ['username', 'VARCHAR(30)', 'UNIQUE', true], ['email', 'VARCHAR(80)', '', false],
    ['avatar', 'VARCHAR(8)', '', true], ['data_iscrizione', 'DATE', '', true], ['monete', 'INTEGER ≥ 0', '', true],
    ['id_gilda', 'INTEGER', 'FK → Gilda', false], ['ruolo_gilda', "ENUM('capo','membro')", '', false]] },
  { nome: 'Gilda', tabella: 'gilde', tipo: 'Entità', desc: 'Gruppo di giocatori. I membri ottengono +10% monete.', attr: [
    ['id', 'INTEGER', 'PK', true], ['nome', 'VARCHAR(40)', 'UNIQUE', true], ['motto', 'VARCHAR(120)', '', false],
    ['emblema', 'VARCHAR(8)', '', true], ['colore', 'CHAR(7)', '', true], ['data_fondazione', 'DATE', '', true], ['livello', 'INTEGER', '', true]] },
  { nome: 'Personaggio', tabella: 'personaggi', tipo: 'Entità (padre della generalizzazione)', desc: 'Eroe controllato da un giocatore. Generalizzazione totale ed esclusiva in Guerriero, Mago, Arciere.', attr: [
    ['id', 'INTEGER', 'PK', true], ['nome', 'VARCHAR(30)', '', true], ['tipo', "ENUM('guerriero','mago','arciere')", 'discriminatore', true],
    ['livello', 'INTEGER', '', true], ['esperienza', 'INTEGER', '', true], ['hp_max', 'INTEGER', '', true], ['attacco', 'INTEGER', '', true],
    ['velocita', 'DECIMAL(3,1)', '', true], ['colore', 'CHAR(7)', '', true], ['data_creazione', 'DATE', '', true], ['id_giocatore', 'INTEGER', 'FK → Giocatore', true]] },
  { nome: 'Guerriero', tabella: 'guerrieri', tipo: 'Sotto-entità (ISA Personaggio)', virtual: 'guerriero', desc: 'Molta vita, lancia asce che perforano. La forza aumenta il danno.', attr: [
    ['id_personaggio', 'INTEGER', 'PK, FK → Personaggio', true], ['forza', 'INTEGER', '', true]] },
  { nome: 'Mago', tabella: 'maghi', tipo: 'Sotto-entità (ISA Personaggio)', virtual: 'mago', desc: 'Sfere magiche a ricerca. Il mana aumenta il danno delle sfere.', attr: [
    ['id_personaggio', 'INTEGER', 'PK, FK → Personaggio', true], ['mana', 'INTEGER', '', true]] },
  { nome: 'Arciere', tabella: 'arcieri', tipo: 'Sotto-entità (ISA Personaggio)', virtual: 'arciere', desc: 'Frecce velocissime. La precisione aumenta la probabilità di colpo critico.', attr: [
    ['id_personaggio', 'INTEGER', 'PK, FK → Personaggio', true], ['precisione', 'INTEGER', '', true]] },
  { nome: 'Oggetto', tabella: 'oggetti', tipo: 'Entità', desc: 'Equipaggiamento che modifica le statistiche del personaggio.', attr: [
    ['id', 'INTEGER', 'PK', true], ['nome', 'VARCHAR(40)', 'UNIQUE', true], ['tipo', "ENUM('arma','armatura','accessorio')", '', true],
    ['rarita', "ENUM('comune','raro','epico','leggendario')", '', true], ['icona', 'VARCHAR(8)', '', true],
    ['bonus_attacco', 'INTEGER', '', true], ['bonus_hp', 'INTEGER', '', true], ['bonus_velocita', 'DECIMAL(3,1)', '', true],
    ['bonus_cadenza', 'DECIMAL(3,2)', '', true], ['descrizione', 'VARCHAR(200)', '', false]] },
  { nome: 'Negozio', tabella: 'negozi', tipo: 'Entità', desc: 'Bottega che vende oggetti a un certo prezzo.', attr: [
    ['id', 'INTEGER', 'PK', true], ['nome', 'VARCHAR(40)', 'UNIQUE', true], ['gestore', 'VARCHAR(40)', '', true],
    ['icona', 'VARCHAR(8)', '', true], ['descrizione', 'VARCHAR(200)', '', false]] },
  { nome: 'Acquisto', tabella: 'acquisti', tipo: 'Entità', desc: 'Storico: quale giocatore ha comprato quale oggetto, in quale negozio.', attr: [
    ['id', 'INTEGER', 'PK', true], ['data', 'DATETIME', '', true], ['prezzo_pagato', 'INTEGER', '', true],
    ['id_giocatore', 'INTEGER', 'FK → Giocatore', true], ['id_oggetto', 'INTEGER', 'FK → Oggetto', true], ['id_negozio', 'INTEGER', 'FK → Negozio', true]] },
  { nome: 'Missione', tabella: 'missioni', tipo: 'Entità', desc: 'Livello giocabile composto da ondate di nemici.', attr: [
    ['id', 'INTEGER', 'PK', true], ['titolo', 'VARCHAR(60)', 'UNIQUE', true], ['descrizione', 'VARCHAR(250)', '', false],
    ['icona', 'VARCHAR(8)', '', true], ['difficolta', 'INTEGER 1-5', '', true], ['ondate', 'INTEGER', '', true],
    ['ricompensa_monete', 'INTEGER', '', true], ['ricompensa_exp', 'INTEGER', '', true], ['ambientazione', 'CHAR(7)', '', true]] },
  { nome: 'Obiettivo', tabella: 'obiettivi', tipo: 'Entità DEBOLE (dipende da Missione)', desc: 'Ogni obiettivo esiste solo dentro la sua missione: chiave = id_missione + numero. Ogni obiettivo raggiunto vale una stella.', attr: [
    ['id_missione', 'INTEGER', 'PK, FK → Missione', true], ['numero', 'INTEGER', 'PK (parziale)', true], ['descrizione', 'VARCHAR(120)', '', true],
    ['tipo', "ENUM('completa','uccisioni','eco','raccogli','intatto','tempo')", '', true], ['target', 'INTEGER', '', true], ['id_nemico', 'INTEGER', 'FK → Nemico', false]] },
  { nome: 'Nemico', tabella: 'nemici', tipo: 'Entità', desc: 'Tipo di mostro (bestiario).', attr: [
    ['id', 'INTEGER', 'PK', true], ['nome', 'VARCHAR(40)', 'UNIQUE', true], ['hp', 'INTEGER', '', true], ['danno', 'INTEGER', '', true],
    ['velocita', 'DECIMAL(3,1)', '', true], ['comportamento', "ENUM('insegui','zigzag','tank','fantasma','sparatore','boss')", '', true],
    ['punti', 'INTEGER', '', true], ['exp', 'INTEGER', '', true], ['colore', 'CHAR(7)', '', true]] },
  { nome: 'Partita', tabella: 'partite', tipo: 'Entità', desc: 'Una partita giocata da un personaggio su una missione.', attr: [
    ['id', 'INTEGER', 'PK', true], ['data_inizio', 'DATETIME', '', true], ['durata', 'INTEGER (s)', '', true], ['punteggio', 'INTEGER', '', true],
    ['esito', "ENUM('vittoria','sconfitta')", '', true], ['stelle', 'INTEGER 0-3', '', true], ['monete_raccolte', 'INTEGER', '', true],
    ['id_personaggio', 'INTEGER', 'FK → Personaggio', true], ['id_missione', 'INTEGER', 'FK → Missione', true]] },
  // ---- Relazioni N:M (diventano tabelle) ----
  { nome: 'Inventario', tabella: 'inventario', tipo: 'Relazione N:M Personaggio ↔ Oggetto', desc: 'Oggetti posseduti da ogni personaggio (max 3 equipaggiati).', attr: [
    ['id_personaggio', 'INTEGER', 'PK, FK → Personaggio', true], ['id_oggetto', 'INTEGER', 'PK, FK → Oggetto', true],
    ['quantita', 'INTEGER', '', true], ['equipaggiato', 'BOOLEAN', '', true]] },
  { nome: 'Catalogo', tabella: 'catalogo', tipo: 'Relazione N:M Negozio ↔ Oggetto', desc: 'Quali oggetti vende ogni negozio e a che prezzo.', attr: [
    ['id_negozio', 'INTEGER', 'PK, FK → Negozio', true], ['id_oggetto', 'INTEGER', 'PK, FK → Oggetto', true],
    ['prezzo', 'INTEGER', '', true], ['scorta', 'INTEGER', '', false]] },
  { nome: 'Comparsa', tabella: 'comparse', tipo: 'Relazione N:M Missione ↔ Nemico', desc: 'Quali nemici compaiono in ogni ondata di una missione.', attr: [
    ['id_missione', 'INTEGER', 'PK, FK → Missione', true], ['id_nemico', 'INTEGER', 'PK, FK → Nemico', true], ['ondata', 'INTEGER', 'PK', true], ['quantita', 'INTEGER', '', true]] },
  { nome: 'Abbattimento', tabella: 'abbattimenti', tipo: 'Relazione N:M Partita ↔ Nemico', desc: 'Quanti nemici di ogni tipo sono stati sconfitti in una partita.', attr: [
    ['id_partita', 'INTEGER', 'PK, FK → Partita', true], ['id_nemico', 'INTEGER', 'PK, FK → Nemico', true], ['quantita', 'INTEGER', '', true]] },
];

const RELAZIONI = [
  ['Appartiene', 'Giocatore (0,1)', 'Gilda (0,N)', '1:N'],
  ['Possiede', 'Giocatore (1,N)', 'Personaggio (1,1)', '1:N'],
  ['Effettua', 'Giocatore (0,N)', 'Acquisto (1,1)', '1:N'],
  ['Presso', 'Negozio (0,N)', 'Acquisto (1,1)', '1:N'],
  ['Riguarda', 'Oggetto (0,N)', 'Acquisto (1,1)', '1:N'],
  ['Inventario', 'Personaggio (0,N)', 'Oggetto (0,N)', 'N:M'],
  ['Catalogo', 'Negozio (1,N)', 'Oggetto (0,N)', 'N:M'],
  ['Gioca', 'Personaggio (0,N)', 'Partita (1,1)', '1:N'],
  ['Relativa', 'Missione (0,N)', 'Partita (1,1)', '1:N'],
  ['Abbattimento', 'Partita (0,N)', 'Nemico (0,N)', 'N:M'],
  ['Comparsa', 'Missione (1,N)', 'Nemico (0,N)', 'N:M'],
  ['Composta (identificante)', 'Missione (1,N)', 'Obiettivo (1,1)', '1:N'],
  ['ISA (totale, esclusiva)', 'Personaggio', 'Guerriero / Mago / Arciere', 'Generalizzazione'],
];

/* ---------- Regole di gioco legate ai dati ---------- */
const CLASSI = {
  guerriero: { nome: 'Guerriero', icona: '🪓', colore: '#ff8a5c', hp: 140, atk: 14, vel: 3.0, spec: 'forza', specVal: 8, fire: 0.55,
    desc: 'Tanta vita. Lancia asce rotanti che trapassano i nemici.' },
  mago: { nome: 'Mago', icona: '🔮', colore: '#8f7bff', hp: 95, atk: 11, vel: 3.3, spec: 'mana', specVal: 10, fire: 0.42,
    desc: 'Sfere magiche che inseguono i nemici da sole.' },
  arciere: { nome: 'Arciere', icona: '🏹', colore: '#4fd18b', hp: 105, atk: 8, vel: 3.6, spec: 'precisione', specVal: 8, fire: 0.26,
    desc: 'Velocissimo, frecce a raffica e colpi critici.' },
};
const RARITA = { comune: '#9aa5b8', raro: '#3da5ff', epico: '#b05cff', leggendario: '#ffb400' };
const expNeeded = (lvl) => 80 + lvl * 40;

/* ---------- RNG deterministico per i dati demo ---------- */
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- Dati iniziali ---------- */
function seed() {
  const d = {
    meta: { version: DB_VERSION, currentPlayer: null, activeChar: null, sound: true },
    giocatori: [], gilde: [], personaggi: [], oggetti: [], inventario: [], negozi: [], catalogo: [], acquisti: [],
    missioni: [], obiettivi: [], nemici: [], comparse: [], partite: [], abbattimenti: [],
  };

  d.gilde = [
    { id: 1, nome: 'Draghi di Biscotto', motto: 'Croccanti fuori, feroci dentro', emblema: '🐉', colore: '#ff8a3d', data_fondazione: '2026-09-01', livello: 4 },
    { id: 2, nome: 'Gufi della Mezzanotte', motto: 'Vediamo il futuro... e anche il passato', emblema: '🦉', colore: '#7c5cff', data_fondazione: '2026-09-14', livello: 5 },
    { id: 3, nome: 'Clessidre Ribelli', motto: 'Il tempo è dalla nostra parte', emblema: '⏳', colore: '#19c3a6', data_fondazione: '2026-10-03', livello: 3 },
    { id: 4, nome: 'Ciambelle Cosmiche', motto: 'Rotolando tra le stelle', emblema: '🍩', colore: '#ff5fa2', data_fondazione: '2026-10-20', livello: 2 },
  ];

  d.oggetti = [
    { id: 1, nome: 'Spada di Legno', tipo: 'arma', rarita: 'comune', icona: '🗡️', bonus_attacco: 3, bonus_hp: 0, bonus_velocita: 0, bonus_cadenza: 0, descrizione: 'Sa di pino. Fa male lo stesso.' },
    { id: 2, nome: 'Arco Elfico', tipo: 'arma', rarita: 'raro', icona: '🏹', bonus_attacco: 5, bonus_hp: 0, bonus_velocita: 0, bonus_cadenza: 0.10, descrizione: 'Leggero come una piuma.' },
    { id: 3, nome: 'Bacchetta Stellare', tipo: 'arma', rarita: 'epico', icona: '🪄', bonus_attacco: 8, bonus_hp: 0, bonus_velocita: 0, bonus_cadenza: 0.12, descrizione: 'Lascia glitter ovunque.' },
    { id: 4, nome: 'Martello del Tuono', tipo: 'arma', rarita: 'leggendario', icona: '🔨', bonus_attacco: 15, bonus_hp: 10, bonus_velocita: 0, bonus_cadenza: 0, descrizione: 'BOOM. Solo BOOM.' },
    { id: 5, nome: 'Scudo di Latta', tipo: 'armatura', rarita: 'comune', icona: '🛡️', bonus_attacco: 0, bonus_hp: 20, bonus_velocita: 0, bonus_cadenza: 0, descrizione: 'Ex coperchio di pentola.' },
    { id: 6, nome: 'Corazza di Drago', tipo: 'armatura', rarita: 'epico', icona: '🐲', bonus_attacco: 0, bonus_hp: 60, bonus_velocita: -0.2, bonus_cadenza: 0, descrizione: 'Pesante ma quasi indistruttibile.' },
    { id: 7, nome: "Mantello d'Ombra", tipo: 'armatura', rarita: 'raro', icona: '🧥', bonus_attacco: 0, bonus_hp: 25, bonus_velocita: 0.3, bonus_cadenza: 0, descrizione: 'Ti rende un po\' più sfuggente.' },
    { id: 8, nome: 'Stivali Razzo', tipo: 'accessorio', rarita: 'raro', icona: '👟', bonus_attacco: 0, bonus_hp: 0, bonus_velocita: 0.6, bonus_cadenza: 0, descrizione: 'Attenzione agli spigoli.' },
    { id: 9, nome: 'Anello del Tempo', tipo: 'accessorio', rarita: 'leggendario', icona: '💍', bonus_attacco: 4, bonus_hp: 0, bonus_velocita: 0.2, bonus_cadenza: 0.25, descrizione: 'Il tempo scorre più lento... per gli altri.' },
    { id: 10, nome: 'Amuleto Fortunato', tipo: 'accessorio', rarita: 'comune', icona: '🍀', bonus_attacco: 1, bonus_hp: 10, bonus_velocita: 0, bonus_cadenza: 0, descrizione: 'Quadrifoglio garantito.' },
    { id: 11, nome: 'Clessidra Tascabile', tipo: 'accessorio', rarita: 'epico', icona: '⌛', bonus_attacco: 2, bonus_hp: 0, bonus_velocita: 0.2, bonus_cadenza: 0.15, descrizione: 'Sabbia che scende all\'insù.' },
    { id: 12, nome: 'Bussola Fatata', tipo: 'accessorio', rarita: 'raro', icona: '🧭', bonus_attacco: 3, bonus_hp: 0, bonus_velocita: 0.2, bonus_cadenza: 0, descrizione: 'Punta sempre verso i guai.' },
  ];

  d.negozi = [
    { id: 1, nome: 'Bottega di Nonna Clessidra', gestore: 'Nonna Clessidra', icona: '👵', descrizione: 'Prezzi onesti e biscotti gratis.' },
    { id: 2, nome: 'Forgia del Drago', gestore: 'Mastro Fumo', icona: '🔥', descrizione: 'Armi forgiate nel fuoco di drago.' },
    { id: 3, nome: 'Mercato di Mezzanotte', gestore: 'Il Mercante Velato', icona: '🌙', descrizione: 'Rarità che spuntano solo al buio.' },
  ];
  const prezzo = (r) => ({ comune: 50, raro: 150, epico: 350, leggendario: 800 })[r];
  const cat = [[1, [1, 5, 10, 8, 2, 12]], [2, [1, 2, 3, 4, 6]], [3, [7, 9, 11, 3, 8]]];
  cat.forEach(([n, ids]) => ids.forEach((io, k) => {
    const o = d.oggetti.find(x => x.id === io);
    const base = prezzo(o.rarita);
    const p = n === 1 ? Math.round(base * 0.9) : n === 3 ? Math.round(base * 1.1) : base;
    d.catalogo.push({ id_negozio: n, id_oggetto: io, prezzo: p, scorta: o.rarita === 'leggendario' ? 3 : (o.rarita === 'epico' ? 6 : null) });
  }));

  d.nemici = [
    { id: 1, nome: 'Slime Gommoso', hp: 22, danno: 8, velocita: 1.3, comportamento: 'insegui', punti: 10, exp: 4, colore: '#5fd35f' },
    { id: 2, nome: 'Pipistrello Pazzo', hp: 14, danno: 6, velocita: 2.4, comportamento: 'zigzag', punti: 12, exp: 4, colore: '#9b6bff' },
    { id: 3, nome: 'Golem di Marzapane', hp: 110, danno: 18, velocita: 0.75, comportamento: 'tank', punti: 40, exp: 14, colore: '#d49a6a' },
    { id: 4, nome: 'Spettro Sbadato', hp: 34, danno: 10, velocita: 1.6, comportamento: 'fantasma', punti: 20, exp: 8, colore: '#bfe8ff' },
    { id: 5, nome: 'Fungo Cannoniere', hp: 40, danno: 9, velocita: 0.9, comportamento: 'sparatore', punti: 25, exp: 10, colore: '#ff6b6b' },
    { id: 6, nome: 'Re Clessidra', hp: 1600, danno: 22, velocita: 1.0, comportamento: 'boss', punti: 500, exp: 120, colore: '#ffcc33' },
  ];

  d.missioni = [
    { id: 1, titolo: 'Il Prato dei Primi Passi', icona: '🌱', difficolta: 1, ondate: 3, ricompensa_monete: 60, ricompensa_exp: 60, ambientazione: '#bdf0c4', descrizione: 'Gli slime hanno invaso il prato. Impara a usare la tua Eco!' },
    { id: 2, titolo: 'La Caverna dei Pipistrelli', icona: '🦇', difficolta: 2, ondate: 4, ricompensa_monete: 90, ricompensa_exp: 90, ambientazione: '#d8ccff', descrizione: 'Svolazzi impazziti ovunque. Non farti accerchiare.' },
    { id: 3, titolo: 'Il Forno del Golem', icona: '🧁', difficolta: 3, ondate: 4, ricompensa_monete: 130, ricompensa_exp: 130, ambientazione: '#ffe0c2', descrizione: 'I golem di marzapane sono lenti... ma picchiano duro.' },
    { id: 4, titolo: 'Il Cimitero Smemorato', icona: '👻', difficolta: 3, ondate: 4, ricompensa_monete: 150, ricompensa_exp: 150, ambientazione: '#cfe6f7', descrizione: 'Spettri che appaiono e scompaiono. Fidati della tua Eco.' },
    { id: 5, titolo: 'La Foresta dei Funghi', icona: '🍄', difficolta: 4, ondate: 5, ricompensa_monete: 200, ricompensa_exp: 200, ambientazione: '#ffd6dd', descrizione: 'I funghi sparano spore. Muoviti sempre!' },
    { id: 6, titolo: 'La Torre del Re Clessidra', icona: '⏳', difficolta: 5, ondate: 3, ricompensa_monete: 400, ricompensa_exp: 350, ambientazione: '#fff1b8', descrizione: 'Il boss finale controlla il tempo. Usa il passato contro di lui!' },
  ];

  const C = (m, w, n, q) => d.comparse.push({ id_missione: m, id_nemico: n, ondata: w, quantita: q });
  // Missione 1
  C(1, 1, 1, 8); C(1, 2, 1, 10); C(1, 2, 2, 4); C(1, 3, 1, 12); C(1, 3, 2, 8);
  // Missione 2
  C(2, 1, 2, 10); C(2, 2, 2, 14); C(2, 2, 1, 6); C(2, 3, 2, 18); C(2, 3, 3, 1); C(2, 4, 2, 20); C(2, 4, 1, 10);
  // Missione 3
  C(3, 1, 1, 12); C(3, 1, 3, 1); C(3, 2, 3, 3); C(3, 2, 2, 10); C(3, 3, 3, 4); C(3, 3, 1, 14); C(3, 4, 3, 6); C(3, 4, 2, 12);
  // Missione 4
  C(4, 1, 4, 8); C(4, 2, 4, 12); C(4, 2, 1, 8); C(4, 3, 4, 14); C(4, 3, 2, 10); C(4, 4, 4, 18); C(4, 4, 3, 3);
  // Missione 5
  C(5, 1, 5, 4); C(5, 1, 1, 8); C(5, 2, 5, 6); C(5, 2, 2, 10); C(5, 3, 5, 8); C(5, 3, 4, 8); C(5, 4, 5, 8); C(5, 4, 3, 3); C(5, 4, 2, 10); C(5, 5, 5, 10); C(5, 5, 4, 10); C(5, 5, 3, 4);
  // Missione 6 (boss)
  C(6, 1, 1, 14); C(6, 1, 2, 10); C(6, 1, 5, 4); C(6, 2, 3, 4); C(6, 2, 4, 10); C(6, 2, 5, 6); C(6, 3, 6, 1);

  const O = (m, n, desc, tipo, target, id_nemico = null) => d.obiettivi.push({ id_missione: m, numero: n, descrizione: desc, tipo, target, id_nemico });
  O(1, 1, 'Completa tutte le ondate', 'completa', 1); O(1, 2, 'Sconfiggi 25 Slime Gommosi', 'uccisioni', 25, 1); O(1, 3, 'Sconfiggi 3 nemici con la tua Eco', 'eco', 3);
  O(2, 1, 'Completa tutte le ondate', 'completa', 1); O(2, 2, 'Raccogli 40 monete', 'raccogli', 40); O(2, 3, 'Finisci con almeno il 50% di vita', 'intatto', 50);
  O(3, 1, 'Completa tutte le ondate', 'completa', 1); O(3, 2, 'Sconfiggi 5 Golem di Marzapane', 'uccisioni', 5, 3); O(3, 3, 'Sconfiggi 10 nemici con la tua Eco', 'eco', 10);
  O(4, 1, 'Completa tutte le ondate', 'completa', 1); O(4, 2, 'Sconfiggi 25 Spettri Sbadati', 'uccisioni', 25, 4); O(4, 3, 'Vinci in meno di 150 secondi', 'tempo', 150);
  O(5, 1, 'Completa tutte le ondate', 'completa', 1); O(5, 2, 'Sconfiggi 120 nemici', 'uccisioni', 120); O(5, 3, 'Finisci con almeno il 40% di vita', 'intatto', 40);
  O(6, 1, 'Sconfiggi il Re Clessidra', 'completa', 1); O(6, 2, 'Sconfiggi 15 nemici con la tua Eco', 'eco', 15); O(6, 3, 'Raccogli 80 monete', 'raccogli', 80);

  // Giocatori demo (gli "altri giocatori online")
  const npc = [
    ['LunaPixel', '🦊', 1, 'capo', 'Volpina', 'arciere', 7], ['Turbo_Tommy', '🐢', 1, 'membro', 'Guscio', 'guerriero', 4],
    ['MagoMerlo', '🐦', 2, 'capo', 'Merlino Jr', 'mago', 9], ['Giuly99', '🐱', 2, 'membro', 'Micia', 'arciere', 5],
    ['SirPanino', '🥪', 3, 'capo', 'Sir Crosta', 'guerriero', 8], ['Kira_Zero', '🐼', 3, 'membro', 'Bambù', 'mago', 6],
    ['BitBoss', '🤖', 4, 'capo', 'Byte', 'guerriero', 10], ['Nebbia', '👻', null, null, 'Foschia', 'mago', 3],
  ];
  const rnd = mulberry32(42);
  let pid = 1;
  npc.forEach(([user, av, g, ruolo, pnome, tipo, lvl], i) => {
    const id = i + 1;
    d.giocatori.push({ id, username: user, email: null, avatar: av, data_iscrizione: `2026-${g ? '09' : '10'}-${String(3 + i * 3).padStart(2, '0')}`, monete: Math.round(200 + rnd() * 900), id_gilda: g, ruolo_gilda: ruolo });
    const c = CLASSI[tipo];
    const pers = { id: pid, nome: pnome, tipo, livello: lvl, esperienza: Math.round(rnd() * 60), hp_max: c.hp + (lvl - 1) * 8, attacco: c.atk + (lvl - 1) * 2,
      velocita: c.vel, colore: c.colore, data_creazione: '2026-10-01', id_giocatore: id, forza: null, mana: null, precisione: null };
    pers[c.spec] = c.specVal + lvl - 1;
    d.personaggi.push(pers);
    // inventario demo
    const items = [1 + Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 12)].filter((v, k, a) => a.indexOf(v) === k);
    items.forEach(io => d.inventario.push({ id_personaggio: pid, id_oggetto: io, quantita: 1, equipaggiato: true }));
    items.forEach((io, k) => d.acquisti.push({ id: d.acquisti.length + 1, data: `2026-11-${String(2 + k + i).padStart(2, '0')}T1${k}:30:00`, prezzo_pagato: prezzo(d.oggetti[io - 1].rarita), id_giocatore: id, id_oggetto: io, id_negozio: 1 + Math.floor(rnd() * 3) }));
    // partite demo
    const nPart = 3 + Math.floor(rnd() * 3);
    for (let k = 0; k < nPart; k++) {
      const m = 1 + Math.min(5, Math.floor(rnd() * Math.min(6, 1 + lvl / 2)));
      const win = rnd() > 0.25;
      const part = { id: d.partite.length + 1, data_inizio: `2026-11-${String(5 + Math.floor(rnd() * 24)).padStart(2, '0')}T${String(14 + Math.floor(rnd() * 8))}:${String(Math.floor(rnd() * 60)).padStart(2, '0')}:00`,
        durata: Math.round(90 + rnd() * 200), punteggio: Math.round((win ? 600 : 200) * m + rnd() * 900 * m), esito: win ? 'vittoria' : 'sconfitta',
        stelle: win ? 1 + Math.floor(rnd() * 3) : 0, monete_raccolte: Math.round(20 + rnd() * 80), id_personaggio: pid, id_missione: m };
      d.partite.push(part);
      d.comparse.filter(cp => cp.id_missione === m).forEach(cp => {
        const ex = d.abbattimenti.find(a => a.id_partita === part.id && a.id_nemico === cp.id_nemico);
        const q = Math.round(cp.quantita * (win ? 1 : rnd()));
        if (q <= 0) return;
        if (ex) ex.quantita += q; else d.abbattimenti.push({ id_partita: part.id, id_nemico: cp.id_nemico, quantita: q });
      });
    }
    pid++;
  });
  return d;
}

/* ---------- API del database ---------- */
const NO_ID = new Set(['inventario', 'catalogo', 'obiettivi', 'comparse', 'abbattimenti']);

const DB = {
  data: null,
  load() {
    try { this.data = JSON.parse(localStorage.getItem(DB_KEY)); } catch (e) { this.data = null; }
    if (!this.data || !this.data.meta || this.data.meta.version !== DB_VERSION) { this.data = seed(); this.save(); }
  },
  save() { try { localStorage.setItem(DB_KEY, JSON.stringify(this.data)); } catch (e) { console.warn('Salvataggio fallito', e); } },
  all(t) { return this.data[t]; },
  get(t, id) { return this.data[t].find(r => r.id === id); },
  where(t, fn) { return this.data[t].filter(fn); },
  nextId(t) { return this.data[t].reduce((m, r) => Math.max(m, r.id || 0), 0) + 1; },
  insert(t, rec) { if (!NO_ID.has(t) && rec.id == null) rec.id = this.nextId(t); this.data[t].push(rec); this.save(); return rec; },
  update(t, id, patch) { const r = this.get(t, id); if (r) Object.assign(r, patch); this.save(); return r; },
  remove(t, fn) { this.data[t] = this.data[t].filter(r => !fn(r)); this.save(); },
  reset() { localStorage.removeItem(DB_KEY); this.load(); },
  me() { return this.data.meta.currentPlayer ? this.get('giocatori', this.data.meta.currentPlayer) : null; },
  myChars() { const me = this.me(); return me ? this.where('personaggi', p => p.id_giocatore === me.id) : []; },
  activeChar() {
    const mine = this.myChars();
    return mine.find(p => p.id === this.data.meta.activeChar) || mine[0] || null;
  },
  /* tabella "virtuale" per le sotto-entità della generalizzazione */
  subTable(tipo) {
    const spec = CLASSI[tipo].spec;
    return this.where('personaggi', p => p.tipo === tipo).map(p => ({ id_personaggio: p.id, [spec]: p[spec] }));
  },
};

/* Statistiche effettive = base del personaggio + oggetti equipaggiati */
function charStats(p) {
  const items = DB.where('inventario', i => i.id_personaggio === p.id && i.equipaggiato).map(i => DB.get('oggetti', i.id_oggetto)).filter(Boolean);
  let atk = p.attacco, hp = p.hp_max, vel = p.velocita, cad = 0;
  items.forEach(o => { atk += o.bonus_attacco; hp += o.bonus_hp; vel += o.bonus_velocita; cad += o.bonus_cadenza; });
  const cls = CLASSI[p.tipo];
  return { atk, hp, vel: Math.round(vel * 10) / 10, cad, speed: vel * 70, fireDelay: cls.fire * Math.max(0.45, 1 - cad), items,
    spec: cls.spec, specVal: p[cls.spec] || 0 };
}

function playerTotalScore(idGiocatore) {
  const chars = DB.where('personaggi', p => p.id_giocatore === idGiocatore).map(p => p.id);
  return DB.where('partite', pa => chars.includes(pa.id_personaggio)).reduce((s, pa) => s + pa.punteggio, 0);
}
