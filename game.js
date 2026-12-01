/* =========================================================
   ECHOES · Arena del Tempo — Motore di gioco (Canvas 2D)
   Meccanica originale: l'ECO.
   Il gioco registra gli ultimi secondi del tuo movimento.
   Premendo SPAZIO (o il pulsante ECO) crei un clone fantasma
   che RIPETE il tuo percorso passato sparando con te e,
   alla fine, esplode. Il tuo passato combatte al tuo fianco!
   ========================================================= */
'use strict';

const WORLD = { w: 1600, h: 1000 };
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const TAU = Math.PI * 2;

function shade(hex, amt) {
  // amt > 0 schiarisce, amt < 0 scurisce (percentuale)
  const n = parseInt(hex.slice(1), 16);
  const t = (c) => amt > 0 ? c + (255 - c) * amt / 100 : c * (1 + amt / 100);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(c => clamp(Math.round(t(c)), 0, 255).toString(16).padStart(2, '0')).join('');
}

/* ---------------- Audio sintetizzato (nessun file) ---------------- */
const Sfx = {
  ctx: null, on: true, last: {},
  init() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(freq, dur, type = 'sine', vol = 0.15, slide = 0) {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  },
  play(name) {
    const now = performance.now(); const gap = { shoot: 110, hit: 60, coin: 45 }[name] || 0;
    if (gap && now - (this.last[name] || 0) < gap) return; this.last[name] = now;
    const seq = (fs, d, type, v, step) => fs.forEach((f, i) => setTimeout(() => this.tone(f, d, type, v), i * step));
    switch (name) {
      case 'shoot': this.tone(620, 0.06, 'square', 0.025, -280); break;
      case 'hit': this.tone(240, 0.07, 'triangle', 0.07, -120); break;
      case 'coin': seq([988, 1319], 0.09, 'sine', 0.07, 55); break;
      case 'gem': this.tone(1500, 0.06, 'sine', 0.04); break;
      case 'echo': this.tone(260, 0.45, 'sawtooth', 0.05, 700); this.tone(390, 0.45, 'sine', 0.08, 900); break;
      case 'hurt': this.tone(170, 0.25, 'sawtooth', 0.1, -100); break;
      case 'boom': this.tone(110, 0.45, 'square', 0.1, -70); break;
      case 'wave': seq([523, 659, 784], 0.15, 'triangle', 0.1, 90); break;
      case 'win': seq([523, 659, 784, 1047, 1319], 0.22, 'triangle', 0.11, 120); break;
      case 'lose': seq([392, 330, 262, 196], 0.28, 'sine', 0.11, 160); break;
      case 'click': this.tone(880, 0.05, 'sine', 0.05); break;
      case 'buy': seq([784, 1175, 1568], 0.12, 'sine', 0.09, 70); break;
      case 'level': seq([523, 784, 1047, 1568], 0.18, 'square', 0.05, 90); break;
    }
  },
};

/* ---------------- Disegno eroe (usato anche per i ritratti) ---------------- */
function drawHero(ctx, x, y, r, tipo, color, look = { x: 1, y: 0 }, t = 0, alpha = 1, ghost = false) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
  const ink = ghost ? '#1d5f80' : '#2b2140';
  if (!ghost) { ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(0, r * 0.95, r * 0.85, r * 0.26, 0, 0, TAU); ctx.fill(); }
  ctx.translate(0, Math.sin(t * 9) * r * 0.05);
  ctx.lineJoin = 'round';
  ctx.fillStyle = color; ctx.strokeStyle = ink; ctx.lineWidth = r * 0.13;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(-r * 0.4, -r * 0.42, r * 0.26, r * 0.15, -0.6, 0, TAU); ctx.fill();
  const lx = look.x * r * 0.16, ly = look.y * r * 0.16;
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#fff'; ctx.lineWidth = r * 0.07;
    ctx.beginPath(); ctx.ellipse(s * r * 0.33 + lx * 0.5, -r * 0.05 + ly * 0.5, r * 0.22, r * 0.27, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(s * r * 0.33 + lx, -r * 0.03 + ly, r * 0.11, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s * r * 0.33 + lx + r * 0.04, -r * 0.08 + ly, r * 0.04, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,90,140,.45)';
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * r * 0.6, r * 0.32, r * 0.14, r * 0.08, 0, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = ink; ctx.lineWidth = r * 0.08; ctx.beginPath(); ctx.arc(0, r * 0.3, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.lineWidth = r * 0.1; ctx.strokeStyle = ink;
  if (tipo === 'mago') {
    ctx.fillStyle = ghost ? color : '#5b3cc4';
    ctx.beginPath(); ctx.moveTo(-r * 0.85, -r * 0.62); ctx.quadraticCurveTo(0, -r * 0.42, r * 0.85, -r * 0.62); ctx.lineTo(r * 0.3, -r * 1.8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffd84d'; ctx.beginPath(); ctx.arc(r * 0.05, -r * 1.05, r * 0.13, 0, TAU); ctx.fill();
  } else if (tipo === 'guerriero') {
    ctx.fillStyle = ghost ? color : '#c3cde0';
    ctx.beginPath(); ctx.arc(0, -r * 0.18, r * 0.98, Math.PI * 1.08, Math.PI * 1.92); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ghost ? color : '#ff4d6d';
    ctx.beginPath(); ctx.ellipse(0, -r * 1.25, r * 0.16, r * 0.34, 0, 0, TAU); ctx.fill(); ctx.stroke();
  } else {
    ctx.fillStyle = ghost ? color : '#2f9e5b';
    ctx.beginPath(); ctx.moveTo(-r * 0.95, -r * 0.45); ctx.quadraticCurveTo(0, -r * 1.55, r * 0.95, -r * 0.45); ctx.quadraticCurveTo(0, -r * 0.75, -r * 0.95, -r * 0.45); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ghost ? color : '#ffd84d';
    ctx.beginPath(); ctx.ellipse(r * 0.55, -r * 1.05, r * 0.12, r * 0.45, 0.7, 0, TAU); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

function drawEnemy(ctx, e, t, target) {
  const r = e.r;
  ctx.save(); ctx.translate(e.x, e.y);
  ctx.globalAlpha = e.alpha ?? 1;
  ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.beginPath(); ctx.ellipse(0, r * 0.9, r * 0.85, r * 0.25, 0, 0, TAU); ctx.fill();
  const sq = 1 + Math.sin(t * 7 + e.seed) * 0.07;
  ctx.scale(1 / sq, sq);
  const fill = e.flash > 0 ? '#ffffff' : e.color;
  ctx.fillStyle = fill; ctx.strokeStyle = '#2b2140'; ctx.lineWidth = Math.max(2.5, r * 0.12); ctx.lineJoin = 'round';
  ctx.beginPath();
  switch (e.comp) {
    case 'insegui':
      ctx.moveTo(-r, r * 0.7); ctx.quadraticCurveTo(-r * 1.05, -r * 1.1, 0, -r); ctx.quadraticCurveTo(r * 1.05, -r * 1.1, r, r * 0.7); ctx.quadraticCurveTo(0, r * 0.95, -r, r * 0.7); break;
    case 'zigzag': {
      const flap = Math.sin(t * 22 + e.seed) * r * 0.5;
      ctx.moveTo(-r * 0.5, 0); ctx.lineTo(-r * 1.7, -r * 0.4 - flap); ctx.lineTo(-r * 1.2, r * 0.2); ctx.lineTo(-r * 0.6, r * 0.3); ctx.closePath();
      ctx.moveTo(r * 0.5, 0); ctx.lineTo(r * 1.7, -r * 0.4 - flap); ctx.lineTo(r * 1.2, r * 0.2); ctx.lineTo(r * 0.6, r * 0.3); ctx.closePath();
      ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, TAU);
      ctx.moveTo(-r * 0.5, -r * 0.6); ctx.lineTo(-r * 0.35, -r * 1.15); ctx.lineTo(-r * 0.1, -r * 0.75);
      ctx.moveTo(r * 0.5, -r * 0.6); ctx.lineTo(r * 0.35, -r * 1.15); ctx.lineTo(r * 0.1, -r * 0.75);
      break;
    }
    case 'tank':
      if (ctx.roundRect) ctx.roundRect(-r, -r, r * 2, r * 1.9, r * 0.35); else ctx.rect(-r, -r, r * 2, r * 1.9); break;
    case 'fantasma':
      ctx.moveTo(-r, r * 0.8); ctx.lineTo(-r, -r * 0.1); ctx.arc(0, -r * 0.1, r, Math.PI, 0);
      ctx.lineTo(r, r * 0.8);
      for (let i = 0; i < 4; i++) { const x0 = r - (i + 0.5) * r * 0.5; ctx.quadraticCurveTo(x0, r * (i % 2 ? 1.25 : 0.5), r - (i + 1) * r * 0.5, r * 0.8); }
      break;
    case 'sparatore':
      ctx.moveTo(-r * 0.45, r * 0.9); ctx.lineTo(-r * 0.4, 0); ctx.lineTo(r * 0.4, 0); ctx.lineTo(r * 0.45, r * 0.9); ctx.closePath();
      ctx.fillStyle = e.flash > 0 ? '#fff' : '#fff2df'; ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.fillStyle = fill; ctx.moveTo(-r * 1.1, r * 0.1); ctx.quadraticCurveTo(-r * 1.1, -r * 1.2, 0, -r * 1.1); ctx.quadraticCurveTo(r * 1.1, -r * 1.2, r * 1.1, r * 0.1); ctx.closePath();
      break;
    case 'boss':
      ctx.arc(0, 0, r, 0, TAU); break;
  }
  ctx.fill(); ctx.stroke();

  if (e.comp === 'sparatore') {
    ctx.fillStyle = '#fff'; [[-0.55, -0.45, 0.18], [0.35, -0.7, 0.14], [0.6, -0.2, 0.12]].forEach(([a, b, c]) => { ctx.beginPath(); ctx.arc(a * r, b * r, c * r, 0, TAU); ctx.fill(); });
  }
  if (e.comp === 'tank') {
    ctx.strokeStyle = '#ffffffaa'; ctx.lineWidth = r * 0.12;
    ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 0.65); for (let i = 0; i < 5; i++) ctx.lineTo(-r * 0.7 + i * r * 0.35, -r * 0.65 + (i % 2 ? r * 0.18 : 0)); ctx.stroke();
  }
  if (e.comp === 'boss') {
    ctx.fillStyle = '#fff8e0'; ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#2b2140'; ctx.lineWidth = r * 0.07;
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); ctx.lineTo(Math.cos(a) * r * 0.68, Math.sin(a) * r * 0.68); ctx.stroke(); }
    ctx.lineWidth = r * 0.08; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(t * 2) * r * 0.5, Math.sin(t * 2) * r * 0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(-t * 0.5) * r * 0.35, Math.sin(-t * 0.5) * r * 0.35); ctx.stroke();
    ctx.fillStyle = '#ffd84d'; ctx.lineWidth = r * 0.06; ctx.beginPath();
    ctx.moveTo(-r * 0.6, -r * 0.85); ctx.lineTo(-r * 0.6, -r * 1.35); ctx.lineTo(-r * 0.3, -r * 1.1); ctx.lineTo(0, -r * 1.45); ctx.lineTo(r * 0.3, -r * 1.1); ctx.lineTo(r * 0.6, -r * 1.35); ctx.lineTo(r * 0.6, -r * 0.85); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // occhi che guardano il bersaglio
  const ang = Math.atan2(target.y - e.y, target.x - e.x);
  const ox = Math.cos(ang) * r * 0.1, oy = Math.sin(ang) * r * 0.1;
  const ey = e.comp === 'sparatore' ? r * 0.35 : (e.comp === 'boss' ? -r * 0.25 : -r * 0.1);
  const es = e.comp === 'boss' ? 0.14 : 0.2;
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2b2140'; ctx.lineWidth = r * 0.06;
    ctx.beginPath(); ctx.arc(s * r * 0.32, ey, r * es, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2b2140'; ctx.beginPath(); ctx.arc(s * r * 0.32 + ox, ey + oy, r * es * 0.5, 0, TAU); ctx.fill();
    if (e.comp !== 'fantasma') { ctx.lineWidth = r * 0.08; ctx.beginPath(); ctx.moveTo(s * r * 0.55, ey - r * 0.3); ctx.lineTo(s * r * 0.12, ey - r * 0.18); ctx.stroke(); }
  }
  ctx.restore();
  if (e.hp < e.maxHp && e.comp !== 'boss') {
    const w = r * 1.8;
    ctx.fillStyle = 'rgba(43,33,64,.6)'; ctx.fillRect(e.x - w / 2, e.y - r - 14, w, 6);
    ctx.fillStyle = '#ff4d6d'; ctx.fillRect(e.x - w / 2 + 1, e.y - r - 13, (w - 2) * Math.max(0, e.hp / e.maxHp), 4);
  }
}

/* ---------------- Potenziamenti tra un'ondata e l'altra ---------------- */
const PERKS = [
  { id: 'danno', icona: '💥', nome: 'Pugno Pepato', desc: '+25% danno' },
  { id: 'cadenza', icona: '⚡', nome: 'Grilletto Facile', desc: 'Spari il 18% più spesso' },
  { id: 'velocita', icona: '👟', nome: 'Scarpe Frizzanti', desc: '+12% velocità' },
  { id: 'cura', icona: '🍰', nome: 'Merenda Magica', desc: 'Cura 40% e +15 vita max' },
  { id: 'eco_cd', icona: '🌀', nome: 'Eco Rapida', desc: "L'Eco si ricarica 1.2s prima" },
  { id: 'eco_dur', icona: '⏪', nome: 'Eco Lunga', desc: "L'Eco ricorda 1.5s in più" },
  { id: 'multi', icona: '✨', nome: 'Colpo Doppio', desc: '+1 proiettile per colpo' },
  { id: 'pierce', icona: '🎯', nome: 'Perforazione', desc: 'I colpi trapassano +1 nemico' },
  { id: 'boom', icona: '🎆', nome: 'Big Bang', desc: "L'esplosione dell'Eco è +60% più forte" },
];

/* =========================================================
   Classe Game
   ========================================================= */
class Game {
  constructor(canvas, o) {
    this.cv = canvas; this.ctx = canvas.getContext('2d'); this.o = o;
    const s = o.stats, ch = o.char;
    // arena orizzontale su PC, verticale su telefono in verticale
    const portrait = (canvas.clientHeight || innerHeight) > (canvas.clientWidth || innerWidth) * 1.15;
    WORLD.w = portrait ? 1000 : 1600; WORLD.h = portrait ? 1500 : 1000;
    this.p = { x: WORLD.w / 2, y: WORLD.h / 2, r: 24, hp: s.hp, maxHp: s.hp, speed: s.speed, atk: s.atk, fireDelay: s.fireDelay, fireT: 0.3,
      inv: 0, look: { x: 1, y: 0 }, tipo: ch.tipo, color: ch.colore, multi: 0, pierce: 0, dmgMul: 1, spec: s.specVal, moving: false };
    this.echo = { charge: 2, cd: 6, dur: 4, mul: 0.6, boom: 1 };
    this.enemies = []; this.bullets = []; this.ebullets = []; this.pickups = []; this.parts = []; this.texts = []; this.echoes = []; this.hist = []; this.rings = [];
    this.mission = o.mission; this.comparse = o.comparse; this.obiettivi = o.obiettivi; this.nemici = o.nemici;
    this.hpMul = 1 + 0.15 * (o.mission.difficolta - 1);
    this.wave = 0; this.queue = []; this.spawnT = 0; this.time = 0; this.score = 0; this.kills = {}; this.totalKills = 0; this.echoKills = 0;
    this.coins = 0; this.xp = 0; this.state = 'playing'; this.won = false; this.banner = null; this.shake = 0; this.cam = { x: this.p.x, y: this.p.y };
    this.keys = {}; this.joy = null; this.hudT = 0; this.slow = 1; this.waveDone = true; this.boss = null;
    this.deco = Array.from({ length: 70 }, () => ({ x: rand(40, WORLD.w - 40), y: rand(40, WORLD.h - 40), k: Math.floor(rand(0, 3)), s: rand(0.6, 1.2) }));
    this.bg = o.mission.ambientazione;
    this._bind(); this._resize();
    this.startWave(1);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this._loop = this.loop.bind(this));
  }

  /* ---------- input ---------- */
  _bind() {
    this._kd = (e) => {
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      this.keys[k] = true;
      if (k === ' ' || k === 'e' || k === 'shift') this.triggerEcho();
      if ((k === 'p' || k === 'escape') && this.o.onPause) this.o.onPause();
    };
    this._ku = (e) => { this.keys[e.key.toLowerCase()] = false; };
    this._blur = () => { this.keys = {}; this.joy = null; };
    this._rs = () => this._resize();
    this._pd = (e) => {
      if (this.joy) return;
      try { this.cv.setPointerCapture(e.pointerId); } catch (err) { /* non critico */ }
      this.joy = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY };
    };
    this._pm = (e) => { if (this.joy && e.pointerId === this.joy.id) { this.joy.x = e.clientX; this.joy.y = e.clientY; } };
    this._pu = (e) => { if (this.joy && e.pointerId === this.joy.id) this.joy = null; };
    window.addEventListener('keydown', this._kd); window.addEventListener('keyup', this._ku);
    window.addEventListener('blur', this._blur); window.addEventListener('resize', this._rs);
    this.cv.addEventListener('pointerdown', this._pd); window.addEventListener('pointermove', this._pm);
    window.addEventListener('pointerup', this._pu); window.addEventListener('pointercancel', this._pu);
  }
  destroy() {
    cancelAnimationFrame(this.raf); this.dead = true;
    window.removeEventListener('keydown', this._kd); window.removeEventListener('keyup', this._ku);
    window.removeEventListener('blur', this._blur); window.removeEventListener('resize', this._rs);
    this.cv.removeEventListener('pointerdown', this._pd); window.removeEventListener('pointermove', this._pm);
    window.removeEventListener('pointerup', this._pu); window.removeEventListener('pointercancel', this._pu);
  }
  _resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = this.cv.clientWidth || window.innerWidth, h = this.cv.clientHeight || window.innerHeight;
    this.vw = w; this.vh = h; this.dpr = dpr;
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.zoom = clamp(Math.min(w, h) / 640, 0.58, 1.25);
  }
  pause() { if (this.state === 'playing') this.state = 'paused'; }
  resume() { if (this.state === 'paused') { this.state = 'playing'; this.last = performance.now(); } }

  /* ---------- ondate ---------- */
  startWave(n) {
    this.wave = n; this.waveDone = false;
    const list = [];
    this.comparse.filter(c => c.ondata === n).forEach(c => { for (let i = 0; i < c.quantita; i++) list.push(c.id_nemico); });
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    const bi = list.findIndex(id => this.nemici[id].comportamento === 'boss');
    if (bi >= 0) { const [bid] = list.splice(bi, 1); list.unshift(bid); }
    this.queue = list; this.spawnT = 1.6;
    const isBoss = bi >= 0;
    this.banner = { text: isBoss ? 'ARRIVA IL BOSS!' : `Ondata ${n}/${this.mission.ondate}`, sub: isBoss ? 'Usa la tua Eco!' : (n === 1 ? 'Premi SPAZIO per creare la tua Eco' : ''), t: 2.2 };
    Sfx.play('wave');
  }
  spawnEnemy(idN) {
    const n = this.nemici[idN];
    let x, y, tries = 0;
    do {
      const side = Math.floor(Math.random() * 4);
      x = side === 0 ? 40 : side === 1 ? WORLD.w - 40 : rand(40, WORLD.w - 40);
      y = side === 2 ? 40 : side === 3 ? WORLD.h - 40 : rand(40, WORLD.h - 40);
      tries++;
    } while (Math.hypot(x - this.p.x, y - this.p.y) < 380 && tries < 20);
    const r = { insegui: 20, zigzag: 15, tank: 34, fantasma: 22, sparatore: 24, boss: 70 }[n.comportamento];
    const hp = Math.round(n.hp * this.hpMul);
    const e = { id: idN, x, y, r, hp, maxHp: hp, dmg: n.danno, speed: n.velocita * 70 * (0.9 + Math.random() * 0.2), comp: n.comportamento, color: n.colore,
      punti: n.punti, exp: n.exp, seed: Math.random() * 10, flash: 0, t: 0, timer: rand(1, 3), alpha: 0, spawnIn: 0.5, vx: 0, vy: 0 };
    if (e.comp === 'boss') { e.x = WORLD.w / 2; e.y = 120; this.boss = e; e.timer = 2.5; e.timer2 = 6; }
    this.enemies.push(e);
    this.burst(e.x, e.y, '#ffffff', 8, 120);
  }

  /* ---------- eco ---------- */
  triggerEcho() {
    if (this.state !== 'playing') return;
    if (this.echo.charge < this.echo.cd || this.hist.length < 20) { this.denied = 0.3; return; }
    this.echo.charge = 0;
    const path = this.hist.map(h => ({ x: h.x, y: h.y, t: h.t - this.hist[0].t }));
    this.echoes.push({ path, len: path[path.length - 1].t, t: 0, i: 0, x: path[0].x, y: path[0].y, fireT: 0, look: { x: 1, y: 0 } });
    this.rings.push({ x: path[0].x, y: path[0].y, r: 10, max: 90, color: '#7ef9ff', t: 0 });
    this.texts.push({ x: this.p.x, y: this.p.y - 40, text: 'ECO!', color: '#2fd8ff', t: 0, big: true });
    Sfx.play('echo');
  }

  /* ---------- combattimento ---------- */
  nearest(x, y, range) {
    let best = null, bd = range * range;
    for (const e of this.enemies) {
      if (e.spawnIn > 0 || (e.comp === 'fantasma' && e.alpha < 0.4)) continue;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  fire(src, tgt, mul, fromEcho) {
    const p = this.p, ang = Math.atan2(tgt.y - src.y, tgt.x - src.x);
    const shots = 1 + p.multi + (p.tipo === 'arciere' && p.spec >= 14 ? 1 : 0);
    for (let i = 0; i < shots; i++) {
      const a = ang + (i - (shots - 1) / 2) * 0.16;
      let b;
      if (p.tipo === 'arciere') b = { speed: 900, r: 7, life: 0.85, dmg: p.atk, pierce: 0, kind: 'freccia' };
      else if (p.tipo === 'mago') b = { speed: 470, r: 10, life: 1.7, dmg: p.atk * 1.25 * (1 + p.spec / 60), pierce: 0, kind: 'sfera', homing: true };
      else b = { speed: 520, r: 15, life: 0.75, dmg: p.atk * 1.35 * (1 + p.spec / 50), pierce: 2, kind: 'ascia' };
      Object.assign(b, { x: src.x, y: src.y, vx: Math.cos(a) * b.speed, vy: Math.sin(a) * b.speed, rot: 0, echo: fromEcho, hit: new Set() });
      b.dmg *= mul * p.dmgMul; b.pierce += p.pierce;
      this.bullets.push(b);
    }
    if (!fromEcho) Sfx.play('shoot');
  }
  damage(e, dmg, fromEcho, kx = 0, ky = 0) {
    let crit = false;
    const cc = this.p.tipo === 'arciere' ? 0.05 + this.p.spec * 0.015 : 0.06;
    if (Math.random() < cc) { dmg *= 2; crit = true; }
    dmg = Math.round(dmg);
    e.hp -= dmg; e.flash = 0.09;
    if (e.comp !== 'boss') { e.x += kx * (e.comp === 'tank' ? 4 : 10); e.y += ky * (e.comp === 'tank' ? 4 : 10); }
    this.texts.push({ x: e.x + rand(-8, 8), y: e.y - e.r, text: crit ? `${dmg}!` : `${dmg}`, color: crit ? '#ff9f1c' : (fromEcho ? '#22c9f0' : '#ffffff'), t: 0, big: crit });
    Sfx.play('hit');
    if (e.hp <= 0) this.kill(e, fromEcho);
  }
  kill(e, fromEcho) {
    if (e.dead) return; e.dead = true;
    this.kills[e.id] = (this.kills[e.id] || 0) + 1; this.totalKills++; if (fromEcho) this.echoKills++;
    this.score += e.punti * (fromEcho ? 2 : 1);
    if (fromEcho) this.texts.push({ x: e.x, y: e.y - e.r - 18, text: 'ECO x2', color: '#22c9f0', t: 0 });
    this.burst(e.x, e.y, e.color, e.comp === 'boss' ? 80 : 14, e.comp === 'boss' ? 420 : 230);
    this.shake = Math.max(this.shake, e.comp === 'boss' ? 26 : 3);
    this.pickups.push({ x: e.x, y: e.y, type: 'gem', val: e.exp, t: 0, vx: rand(-60, 60), vy: rand(-60, 60) });
    const nc = e.comp === 'boss' ? 30 : e.comp === 'tank' ? 3 : (Math.random() < 0.55 ? 1 : 0);
    for (let i = 0; i < nc; i++) this.pickups.push({ x: e.x, y: e.y, type: 'coin', val: 1, t: 0, vx: rand(-200, 200), vy: rand(-200, 200) });
    if (Math.random() < 0.05) this.pickups.push({ x: e.x, y: e.y, type: 'heart', val: 1, t: 0, vx: 0, vy: 0 });
    if (e === this.boss) this.boss = null;
  }
  hurtPlayer(dmg) {
    const p = this.p; if (p.inv > 0 || this.state !== 'playing') return;
    p.hp -= dmg; p.inv = 0.75; this.shake = Math.max(this.shake, 10);
    this.texts.push({ x: p.x, y: p.y - 30, text: `-${dmg}`, color: '#ff4d6d', t: 0, big: true });
    this.burst(p.x, p.y, '#ff4d6d', 10, 200); Sfx.play('hurt');
    if (p.hp <= 0) { p.hp = 0; this.end(false); }
  }
  burst(x, y, color, n, sp) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = rand(sp * 0.3, sp); this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.3, 0.7), t: 0, color, r: rand(2, 6) }); }
  }
  explode(x, y) {
    const R = 130 * (this.echo.boom > 1 ? 1.25 : 1), dmg = this.p.atk * 2.2 * this.echo.boom * this.p.dmgMul;
    this.rings.push({ x, y, r: 10, max: R, color: '#7ef9ff', t: 0, fill: true });
    this.burst(x, y, '#7ef9ff', 26, 320); this.shake = Math.max(this.shake, 8); Sfx.play('boom');
    for (const e of this.enemies) { if (!e.dead && Math.hypot(e.x - x, e.y - y) < R + e.r) this.damage(e, dmg, true, (e.x - x) / R, (e.y - y) / R); }
  }

  /* ---------- obiettivi ---------- */
  objProgress(o) {
    const hpPct = Math.round(this.p.hp / this.p.maxHp * 100);
    switch (o.tipo) {
      case 'completa': return { cur: this.won ? 1 : 0, label: this.won ? '✔' : `${Math.max(0, this.wave - 1)}/${this.mission.ondate}`, done: this.won };
      case 'uccisioni': { const c = o.id_nemico ? (this.kills[o.id_nemico] || 0) : this.totalKills; return { label: `${Math.min(c, o.target)}/${o.target}`, done: c >= o.target }; }
      case 'eco': return { label: `${Math.min(this.echoKills, o.target)}/${o.target}`, done: this.echoKills >= o.target };
      case 'raccogli': return { label: `${Math.min(this.coins, o.target)}/${o.target}`, done: this.coins >= o.target };
      case 'intatto': return { label: `${hpPct}%`, done: this.won && hpPct >= o.target, pending: !this.won && hpPct >= o.target };
      case 'tempo': return { label: `${Math.floor(this.time)}s`, done: this.won && this.time <= o.target, pending: !this.won && this.time <= o.target };
    }
    return { label: '', done: false };
  }

  end(win) {
    if (this.state === 'ended') return;
    this.state = 'ended'; this.won = win; this.slow = 0.25;
    Sfx.play(win ? 'win' : 'lose');
    const hpPct = Math.round(this.p.hp / this.p.maxHp * 100);
    const obj = this.obiettivi.map(o => ({ ...o, ...this.objProgress(o) }));
    const stelle = win ? obj.filter(x => x.done).length : 0;
    let punteggio = this.score + this.coins * 5;
    if (win) punteggio += 200 * this.mission.difficolta + hpPct * 3 + Math.max(0, 300 - Math.floor(this.time)) * 2 + stelle * 150;
    const res = { esito: win ? 'vittoria' : 'sconfitta', durata: Math.round(this.time), punteggio: Math.round(punteggio), monete: this.coins, xp: this.xp,
      kills: { ...this.kills }, totalKills: this.totalKills, echoKills: this.echoKills, hpPct, obiettivi: obj, stelle };
    setTimeout(() => { if (!this.dead) this.o.onEnd(res); }, 1300);
  }

  applyPerk(id) {
    const p = this.p;
    switch (id) {
      case 'danno': p.dmgMul *= 1.25; break;
      case 'cadenza': p.fireDelay *= 0.82; break;
      case 'velocita': p.speed *= 1.12; break;
      case 'cura': p.maxHp += 15; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.4); break;
      case 'eco_cd': this.echo.cd = Math.max(2.5, this.echo.cd - 1.2); break;
      case 'eco_dur': this.echo.dur += 1.5; break;
      case 'multi': p.multi += 1; break;
      case 'pierce': p.pierce += 1; break;
      case 'boom': this.echo.boom *= 1.6; break;
    }
    this.state = 'playing'; this.last = performance.now();
    this.startWave(this.wave + 1);
  }

  /* ---------- ciclo principale ---------- */
  loop(ts) {
    if (this.dead) return;
    let dt = Math.min(0.033, (ts - this.last) / 1000); this.last = ts;
    if (this.state === 'playing' || this.state === 'ended') this.update(dt * this.slow);
    this.draw(ts / 1000);
    this.raf = requestAnimationFrame(this._loop);
  }

  update(dt) {
    const p = this.p;
    this.time += this.state === 'playing' ? dt : 0;
    // --- movimento
    let mx = 0, my = 0; const k = this.keys;
    if (k['a'] || k['arrowleft'] || k['q']) mx -= 1; if (k['d'] || k['arrowright']) mx += 1;
    if (k['w'] || k['arrowup'] || k['z']) my -= 1; if (k['s'] || k['arrowdown']) my += 1;
    if (this.joy) { const dx = this.joy.x - this.joy.sx, dy = this.joy.y - this.joy.sy, l = Math.hypot(dx, dy); if (l > 8) { mx += dx / Math.max(l, 50); my += dy / Math.max(l, 50); } }
    const ml = Math.hypot(mx, my);
    if (this.state === 'playing' && ml > 0) {
      if (ml > 1) { mx /= ml; my /= ml; }
      p.x = clamp(p.x + mx * p.speed * dt, p.r, WORLD.w - p.r); p.y = clamp(p.y + my * p.speed * dt, p.r, WORLD.h - p.r);
      const l2 = Math.hypot(mx, my); p.look = { x: mx / l2, y: my / l2 }; p.moving = true;
    } else p.moving = false;
    if (Math.random() < (p.moving ? 0.4 : 0)) this.parts.push({ x: p.x + rand(-8, 8), y: p.y + p.r * 0.8, vx: rand(-20, 20), vy: rand(-40, -10), life: 0.4, t: 0, color: '#ffffffaa', r: rand(2, 4) });
    p.inv -= dt;
    // --- memoria del passato per l'eco
    this.hist.push({ x: p.x, y: p.y, t: this.time });
    while (this.hist.length && this.time - this.hist[0].t > this.echo.dur) this.hist.shift();
    this.echo.charge = Math.min(this.echo.cd, this.echo.charge + dt);
    if (this.denied) this.denied -= dt;

    // --- spawn
    if (this.state === 'playing') {
      if (this.queue.length) { this.spawnT -= dt; if (this.spawnT <= 0) { this.spawnEnemy(this.queue.shift()); this.spawnT = rand(0.25, 0.6) / Math.sqrt(this.mission.difficolta * 0.5 + 0.5); } }
      else if (!this.enemies.length && !this.waveDone) {
        // ondata finita: tutte le monete/gemme volano verso il giocatore
        if (this.vacuum == null) { this.vacuum = this.pickups.length ? 1.1 : 0; }
        this.vacuum -= dt;
        if (this.vacuum > 0) { /* attende la raccolta */ }
        else { this.vacuum = null; this.waveDone = true;
        if (this.wave >= this.mission.ondate) this.end(true);
        else {
          this.state = 'perk';
          const pool = [...PERKS].sort(() => Math.random() - 0.5).slice(0, 3);
          setTimeout(() => { if (!this.dead) this.o.onPerk(pool); }, 500);
        } }
      }
    }
    // --- sparo automatico
    p.fireT -= dt;
    if (p.fireT <= 0 && this.state === 'playing') { const tg = this.nearest(p.x, p.y, 640); if (tg) { this.fire(p, tg, 1, false); p.fireT = p.fireDelay; } }

    // --- eco: ripete il percorso passato
    for (const ec of this.echoes) {
      ec.t += dt;
      while (ec.i < ec.path.length - 1 && ec.path[ec.i + 1].t <= ec.t) ec.i++;
      const a = ec.path[ec.i], b = ec.path[Math.min(ec.i + 1, ec.path.length - 1)];
      const f = b.t > a.t ? clamp((ec.t - a.t) / (b.t - a.t), 0, 1) : 0;
      const nx = a.x + (b.x - a.x) * f, ny = a.y + (b.y - a.y) * f;
      const dl = Math.hypot(nx - ec.x, ny - ec.y); if (dl > 0.5) ec.look = { x: (nx - ec.x) / dl, y: (ny - ec.y) / dl };
      ec.x = nx; ec.y = ny;
      ec.fireT -= dt;
      if (ec.fireT <= 0) { const tg = this.nearest(ec.x, ec.y, 600); if (tg) { this.fire(ec, tg, this.echo.mul, true); ec.fireT = p.fireDelay * 1.1; } }
      if (Math.random() < 0.5) this.parts.push({ x: ec.x + rand(-10, 10), y: ec.y + rand(-10, 10), vx: 0, vy: -30, life: 0.5, t: 0, color: '#7ef9ff', r: rand(2, 5) });
      if (ec.t >= ec.len) { ec.done = true; this.explode(ec.x, ec.y); }
    }
    this.echoes = this.echoes.filter(e => !e.done);

    // --- nemici
    for (const e of this.enemies) {
      e.t += dt; e.flash -= dt;
      if (e.spawnIn > 0) { e.spawnIn -= dt; e.alpha = 1 - e.spawnIn / 0.5; continue; }
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      let sp = e.speed;
      switch (e.comp) {
        case 'insegui': e.vx = ux * sp; e.vy = uy * sp; break;
        case 'zigzag': { const w = Math.sin(e.t * 5 + e.seed) * 1.1; e.vx = (ux - uy * w) * sp; e.vy = (uy + ux * w) * sp; break; }
        case 'tank':
          e.timer -= dt;
          if (e.timer <= 0 && !e.charging) { e.charging = 0.7; e.timer = rand(3.5, 5); }
          if (e.charging) { e.charging -= dt; sp *= 3.4; if (e.charging <= 0) e.charging = 0; }
          e.vx = ux * sp; e.vy = uy * sp; break;
        case 'fantasma':
          e.timer -= dt;
          if (e.timer <= 0) { e.phase = 'out'; e.timer = rand(4, 6); }
          if (e.phase === 'out') { e.alpha -= dt * 2.5; if (e.alpha <= 0.05) { const a = Math.random() * TAU; e.x = clamp(p.x + Math.cos(a) * 230, 40, WORLD.w - 40); e.y = clamp(p.y + Math.sin(a) * 230, 40, WORLD.h - 40); e.phase = 'in'; } }
          else if (e.phase === 'in') { e.alpha += dt * 2; if (e.alpha >= 1) { e.alpha = 1; e.phase = null; } }
          else e.alpha = 0.75 + Math.sin(e.t * 4) * 0.2;
          e.vx = ux * sp; e.vy = uy * sp; break;
        case 'sparatore': {
          const want = d > 320 ? 1 : d < 240 ? -1 : 0; e.vx = ux * sp * want + -uy * sp * 0.4; e.vy = uy * sp * want + ux * sp * 0.4;
          e.timer -= dt;
          if (e.timer <= 0) { e.timer = rand(1.8, 2.6); const a = Math.atan2(dy, dx); this.ebullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 270, vy: Math.sin(a) * 270, r: 9, dmg: e.dmg, life: 4 }); }
          break;
        }
        case 'boss':
          e.vx = ux * sp; e.vy = uy * sp;
          e.timer -= dt; e.timer2 -= dt;
          if (e.timer <= 0) {
            e.timer = e.hp < e.maxHp / 2 ? 1.9 : 2.8; const n = e.hp < e.maxHp / 2 ? 18 : 13, off = Math.random();
            for (let i = 0; i < n; i++) { const a = off + i / n * TAU; this.ebullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 11, dmg: 12, life: 5 }); }
            this.rings.push({ x: e.x, y: e.y, r: e.r, max: e.r + 60, color: '#ffcc33', t: 0 });
          }
          if (e.timer2 <= 0) { e.timer2 = 7; for (let i = 0; i < 4; i++) { this.spawnEnemy(i % 2 ? 2 : 1); const m = this.enemies[this.enemies.length - 1]; m.x = e.x + rand(-80, 80); m.y = e.y + rand(-80, 80); } }
          break;
      }
      e.x = clamp(e.x + e.vx * dt, e.r, WORLD.w - e.r); e.y = clamp(e.y + e.vy * dt, e.r, WORLD.h - e.r);
      if (d < p.r + e.r * 0.85 && (e.comp !== 'fantasma' || e.alpha > 0.5)) this.hurtPlayer(e.dmg);
    }
    // separazione tra nemici
    const es = this.enemies;
    for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
      const a = es[i], b = es[j], dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r, d2 = dx * dx + dy * dy;
      if (d2 < min * min && d2 > 0.01) { const d = Math.sqrt(d2), push = (min - d) / 2, ux = dx / d, uy = dy / d;
        const wa = a.comp === 'boss' ? 0 : 1, wb = b.comp === 'boss' ? 0 : 1;
        a.x -= ux * push * wa; a.y -= uy * push * wa; b.x += ux * push * wb; b.y += uy * push * wb; }
    }

    // --- proiettili del giocatore
    for (const b of this.bullets) {
      b.life -= dt; b.rot += dt * 18;
      if (b.homing) { const tg = this.nearest(b.x, b.y, 300); if (tg) { const a = Math.atan2(tg.y - b.y, tg.x - b.x), cur = Math.atan2(b.vy, b.vx); let da = a - cur; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; const na = cur + clamp(da, -6 * dt, 6 * dt); b.vx = Math.cos(na) * b.speed; b.vy = Math.sin(na) * b.speed; } }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < -20 || b.y < -20 || b.x > WORLD.w + 20 || b.y > WORLD.h + 20) b.life = 0;
      for (const e of this.enemies) {
        if (b.life <= 0) break;
        if (e.dead || e.spawnIn > 0 || b.hit.has(e) || (e.comp === 'fantasma' && e.alpha < 0.4)) continue;
        if ((e.x - b.x) ** 2 + (e.y - b.y) ** 2 < (e.r + b.r) ** 2) {
          b.hit.add(e); const l = Math.hypot(b.vx, b.vy) || 1;
          this.damage(e, b.dmg, b.echo, b.vx / l, b.vy / l);
          this.burst(b.x, b.y, b.echo ? '#7ef9ff' : '#fff6b0', 4, 120);
          if (b.pierce-- <= 0) b.life = 0;
        }
      }
    }
    this.bullets = this.bullets.filter(b => b.life > 0);
    this.enemies = this.enemies.filter(e => !e.dead);

    // --- proiettili nemici (le eco li distruggono!)
    for (const b of this.ebullets) {
      b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 < (b.r + p.r * 0.8) ** 2) { b.life = 0; this.hurtPlayer(b.dmg); }
      for (const ec of this.echoes) if ((b.x - ec.x) ** 2 + (b.y - ec.y) ** 2 < (b.r + 24) ** 2) { b.life = 0; this.burst(b.x, b.y, '#7ef9ff', 5, 100); }
      if (b.x < -30 || b.y < -30 || b.x > WORLD.w + 30 || b.y > WORLD.h + 30) b.life = 0;
    }
    this.ebullets = this.ebullets.filter(b => b.life > 0);

    // --- raccolta
    for (const it of this.pickups) {
      it.t += dt; it.x += it.vx * dt; it.y += it.vy * dt; it.vx *= 0.9; it.vy *= 0.9;
      const dx = p.x - it.x, dy = p.y - it.y, d = Math.hypot(dx, dy);
      if (this.vacuum != null && it.t > 0.2) { const s = Math.max(700, d * 3); it.x += dx / d * Math.min(d, s * dt); it.y += dy / d * Math.min(d, s * dt); }
      else if (d < 170 && it.t > 0.3) { const s = 520 * (1 - d / 190) + 140; it.x += dx / d * s * dt; it.y += dy / d * s * dt; }
      if (d < p.r + 12 && it.t > 0.3) {
        it.got = true;
        if (it.type === 'coin') { this.coins += it.val; this.score += 5; Sfx.play('coin'); }
        else if (it.type === 'gem') { this.xp += it.val; Sfx.play('gem'); }
        else { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.2); this.texts.push({ x: p.x, y: p.y - 30, text: '+♥', color: '#ff4d6d', t: 0, big: true }); Sfx.play('buy'); }
      }
      if (it.t > 40 && this.vacuum == null) it.got = true;
    }
    this.pickups = this.pickups.filter(i => !i.got);

    for (const q of this.parts) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.92; q.vy *= 0.92; }
    this.parts = this.parts.filter(q => q.t < q.life);
    if (this.parts.length > 500) this.parts.splice(0, this.parts.length - 500);
    for (const t of this.texts) t.t += dt; this.texts = this.texts.filter(t => t.t < 0.9);
    for (const r of this.rings) r.t += dt; this.rings = this.rings.filter(r => r.t < 0.45);
    this.shake = Math.max(0, this.shake - dt * 40);
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }

    this.hudT -= dt;
    if (this.hudT <= 0 && this.o.onHud) {
      this.hudT = 0.1;
      this.o.onHud({ hp: p.hp, maxHp: p.maxHp, wave: this.wave, ondate: this.mission.ondate, score: this.score, coins: this.coins, time: this.time,
        echo: this.echo.charge / this.echo.cd, boss: this.boss ? this.boss.hp / this.boss.maxHp : null, obj: this.obiettivi.map(o => ({ d: o.descrizione, ...this.objProgress(o) })) });
    }
  }

  /* ---------- disegno ---------- */
  draw(t) {
    const c = this.ctx, p = this.p, z = this.zoom, vw = this.vw, vh = this.vh;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.fillStyle = shade(this.bg, -35); c.fillRect(0, 0, vw, vh);
    // camera
    const hw = vw / 2 / z, hh = vh / 2 / z;
    // margini oltre i bordi (in px schermo), così l'HUD non copre mai l'eroe
    const mg = 90 / z, mt = (vw < 860 ? 190 : 120) / z, mb = 130 / z;
    const tx = WORLD.w + mg * 2 < hw * 2 ? WORLD.w / 2 : clamp(p.x, hw - mg, WORLD.w - hw + mg);
    const ty = WORLD.h + mt + mb < hh * 2 ? WORLD.h / 2 : clamp(p.y, hh - mt, WORLD.h - hh + mb);
    this.cam.x += (tx - this.cam.x) * 0.12; this.cam.y += (ty - this.cam.y) * 0.12;
    const sx = (Math.random() - 0.5) * this.shake, sy = (Math.random() - 0.5) * this.shake;
    c.save(); c.translate(vw / 2, vh / 2); c.scale(z, z); c.translate(-this.cam.x + sx, -this.cam.y + sy);

    // arena
    c.fillStyle = this.bg; c.beginPath(); c.roundRect ? c.roundRect(0, 0, WORLD.w, WORLD.h, 40) : c.rect(0, 0, WORLD.w, WORLD.h); c.fill();
    c.save(); c.clip();
    c.fillStyle = shade(this.bg, 25);
    for (let x = 0; x < WORLD.w; x += 100) for (let y = 0; y < WORLD.h; y += 100) if (((x + y) / 100) % 2 === 0) c.fillRect(x, y, 100, 100);
    for (const d of this.deco) {
      c.fillStyle = shade(this.bg, -15);
      if (d.k === 0) { c.beginPath(); c.arc(d.x, d.y, 5 * d.s, 0, TAU); c.fill(); }
      else if (d.k === 1) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; c.beginPath(); c.arc(d.x + Math.cos(a) * 7 * d.s, d.y + Math.sin(a) * 7 * d.s, 4 * d.s, 0, TAU); c.fill(); } c.fillStyle = '#fff6'; c.beginPath(); c.arc(d.x, d.y, 3.5 * d.s, 0, TAU); c.fill(); }
      else { c.strokeStyle = shade(this.bg, -18); c.lineWidth = 3; c.beginPath(); c.moveTo(d.x - 6, d.y + 6); c.lineTo(d.x - 2, d.y - 6); c.moveTo(d.x + 2, d.y + 6); c.lineTo(d.x + 5, d.y - 4); c.stroke(); }
    }
    c.restore();
    c.strokeStyle = '#2b2140'; c.lineWidth = 8; c.beginPath(); c.roundRect ? c.roundRect(0, 0, WORLD.w, WORLD.h, 40) : c.rect(0, 0, WORLD.w, WORLD.h); c.stroke();

    // anteprima percorso eco (il passato che verrà ripetuto)
    if (this.hist.length > 2 && this.state === 'playing') {
      const ready = this.echo.charge >= this.echo.cd;
      c.strokeStyle = ready ? 'rgba(47,216,255,.55)' : 'rgba(255,255,255,.35)'; c.lineWidth = 4; c.setLineDash([2, 12]); c.lineCap = 'round';
      c.beginPath(); this.hist.forEach((h, i) => (i ? c.lineTo(h.x, h.y) : c.moveTo(h.x, h.y))); c.stroke(); c.setLineDash([]);
      if (ready) { const h = this.hist[0]; c.strokeStyle = 'rgba(47,216,255,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(h.x, h.y, 12 + Math.sin(t * 8) * 3, 0, TAU); c.stroke(); }
    }
    // pickups
    for (const it of this.pickups) {
      const bob = Math.sin(it.t * 6) * 3;
      if (it.type === 'coin') { c.fillStyle = '#ffd84d'; c.strokeStyle = '#b8860b'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(it.x, it.y + bob, 8 * Math.abs(Math.cos(it.t * 4)) + 2, 9, 0, 0, TAU); c.fill(); c.stroke(); }
      else if (it.type === 'gem') { c.fillStyle = '#4fe3ff'; c.strokeStyle = '#2b2140'; c.lineWidth = 2; c.beginPath(); c.moveTo(it.x, it.y - 8 + bob); c.lineTo(it.x + 6, it.y + bob); c.lineTo(it.x, it.y + 8 + bob); c.lineTo(it.x - 6, it.y + bob); c.closePath(); c.fill(); c.stroke(); }
      else { c.font = '26px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('❤️', it.x, it.y + bob); }
    }
    // anelli
    for (const r of this.rings) {
      const k = r.t / 0.45, rr = r.r + (r.max - r.r) * Math.sqrt(k);
      c.globalAlpha = 1 - k; c.strokeStyle = r.color; c.lineWidth = 8 * (1 - k) + 2; c.beginPath(); c.arc(r.x, r.y, rr, 0, TAU); c.stroke();
      if (r.fill) { c.fillStyle = r.color; c.globalAlpha = (1 - k) * 0.25; c.fill(); }
      c.globalAlpha = 1;
    }
    // eco
    for (const ec of this.echoes) {
      c.strokeStyle = 'rgba(47,216,255,.5)'; c.lineWidth = 3; c.setLineDash([8, 8]); c.lineDashOffset = -t * 40;
      c.beginPath(); c.moveTo(ec.x, ec.y); for (let i = ec.i + 1; i < ec.path.length; i += 3) c.lineTo(ec.path[i].x, ec.path[i].y); c.stroke(); c.setLineDash([]);
      const end = ec.path[ec.path.length - 1]; c.strokeStyle = 'rgba(47,216,255,.7)'; c.beginPath(); c.arc(end.x, end.y, 18, 0, TAU); c.stroke();
      drawHero(c, ec.x, ec.y, p.r, p.tipo, '#9ff6ff', ec.look, t, 0.6, true);
    }
    // entità ordinate per profondità
    const ents = [...this.enemies.map(e => ({ y: e.y, e })), { y: p.y, me: true }].sort((a, b) => a.y - b.y);
    for (const o of ents) {
      if (o.me) { if (this.state === 'ended' && !this.won) continue; const blink = p.inv > 0 && Math.floor(t * 20) % 2 === 0; drawHero(c, p.x, p.y, p.r, p.tipo, p.color, p.look, p.moving ? t : t * 0.3, blink ? 0.4 : 1); }
      else drawEnemy(c, o.e, t, p);
    }
    // proiettili
    for (const b of this.bullets) {
      c.save(); c.translate(b.x, b.y);
      if (b.kind === 'freccia') {
        c.rotate(Math.atan2(b.vy, b.vx)); c.strokeStyle = b.echo ? '#2fd8ff' : '#6b3f1d'; c.lineWidth = 4; c.beginPath(); c.moveTo(-16, 0); c.lineTo(10, 0); c.stroke();
        c.fillStyle = b.echo ? '#bff8ff' : '#e8e8f0'; c.beginPath(); c.moveTo(16, 0); c.lineTo(6, -6); c.lineTo(6, 6); c.closePath(); c.fill();
        c.fillStyle = b.echo ? '#2fd8ff' : '#ff5fa2'; c.fillRect(-18, -5, 6, 10);
      } else if (b.kind === 'sfera') {
        c.fillStyle = b.echo ? 'rgba(126,249,255,.35)' : 'rgba(180,140,255,.35)'; c.beginPath(); c.arc(0, 0, b.r * 1.8, 0, TAU); c.fill();
        c.fillStyle = b.echo ? '#7ef9ff' : '#b18cff'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, b.r, 0, TAU); c.fill(); c.stroke();
      } else {
        c.rotate(b.rot); c.fillStyle = b.echo ? '#9ff6ff' : '#c3cde0'; c.strokeStyle = '#2b2140'; c.lineWidth = 3;
        for (let i = 0; i < 2; i++) { c.rotate(Math.PI); c.beginPath(); c.moveTo(0, -3); c.quadraticCurveTo(b.r * 1.3, -b.r * 1.2, b.r * 0.9, b.r * 0.4); c.lineTo(0, 3); c.closePath(); c.fill(); c.stroke(); }
        c.fillStyle = '#8a5a2b'; c.beginPath(); c.arc(0, 0, 4, 0, TAU); c.fill();
      }
      c.restore();
    }
    for (const b of this.ebullets) {
      c.fillStyle = '#ff4d6d'; c.strokeStyle = '#2b2140'; c.lineWidth = 3; c.beginPath(); c.arc(b.x, b.y, b.r, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.3, 0, TAU); c.fill();
    }
    for (const q of this.parts) { c.globalAlpha = 1 - q.t / q.life; c.fillStyle = q.color; c.beginPath(); c.arc(q.x, q.y, q.r, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    for (const tx of this.texts) {
      const k = tx.t / 0.9; c.globalAlpha = 1 - k * k;
      c.font = `700 ${tx.big ? 28 : 19}px Fredoka, system-ui, sans-serif`;
      c.strokeStyle = '#2b2140'; c.lineWidth = 5; c.strokeText(tx.text, tx.x, tx.y - k * 40); c.fillStyle = tx.color; c.fillText(tx.text, tx.x, tx.y - k * 40);
    }
    c.globalAlpha = 1;
    c.restore();

    // --- overlay schermo
    if (this.p.hp / this.p.maxHp < 0.3 && this.state === 'playing') {
      const g = c.createRadialGradient(vw / 2, vh / 2, Math.min(vw, vh) * 0.3, vw / 2, vh / 2, Math.max(vw, vh) * 0.7);
      g.addColorStop(0, 'rgba(255,0,60,0)'); g.addColorStop(1, `rgba(255,0,60,${0.25 + Math.sin(t * 6) * 0.1})`); c.fillStyle = g; c.fillRect(0, 0, vw, vh);
    }
    if (this.joy) {
      const dx = this.joy.x - this.joy.sx, dy = this.joy.y - this.joy.sy, l = Math.min(50, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
      c.fillStyle = 'rgba(255,255,255,.25)'; c.strokeStyle = 'rgba(43,33,64,.5)'; c.lineWidth = 3;
      c.beginPath(); c.arc(this.joy.sx, this.joy.sy, 55, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(this.joy.sx + Math.cos(a) * l, this.joy.sy + Math.sin(a) * l, 26, 0, TAU); c.fill(); c.stroke();
    }
    if (this.banner) {
      const k = this.banner.t, s = k > 1.9 ? 1 + (k - 1.9) * 2 : 1, a = Math.min(1, k * 2);
      c.save(); c.globalAlpha = a; c.translate(vw / 2, vh * 0.32); c.scale(s, s);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      const fs = Math.min(64, vw / 9);
      c.font = `700 ${fs}px Fredoka, system-ui, sans-serif`; c.lineWidth = 10; c.strokeStyle = '#2b2140'; c.strokeText(this.banner.text, 0, 0);
      c.fillStyle = '#ffd84d'; c.fillText(this.banner.text, 0, 0);
      if (this.banner.sub) { c.font = `600 ${fs * 0.36}px Fredoka, system-ui, sans-serif`; c.lineWidth = 6; c.strokeText(this.banner.sub, 0, fs * 0.8); c.fillStyle = '#fff'; c.fillText(this.banner.sub, 0, fs * 0.8); }
      c.restore();
    }
    if (this.state === 'ended') {
      c.fillStyle = 'rgba(43,33,64,.25)'; c.fillRect(0, 0, vw, vh);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.min(80, vw / 7)}px Fredoka, system-ui, sans-serif`;
      c.lineWidth = 12; c.strokeStyle = '#2b2140'; const txt = this.won ? 'VITTORIA!' : 'K.O.!';
      c.strokeText(txt, vw / 2, vh / 2); c.fillStyle = this.won ? '#3ddbb0' : '#ff4d6d'; c.fillText(txt, vw / 2, vh / 2);
    }
  }
}
