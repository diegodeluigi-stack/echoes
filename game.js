/* =========================================================
   ECHOES · Arena del Tempo — Motore di gioco (Canvas 2D) v2
   - L'ECO ripete il tuo percorso passato e combatte con te
   - Spari SOLO quando sei fermo: muoviti e lascia sparare l'Eco!
   - Forzieri casuali sulla mappa con oggetti veri
   - Pet compagni con abilità
   - Potenziamenti a rarità tra le ondate
   ========================================================= */
'use strict';

const WORLD = { w: 1600, h: 1000 };
/* Modalità Infinita: colori dell'arena che cambiano ogni 5 stage e nemici che si sbloccano */
const ENDLESS_BG = ['#bdf0c4', '#d8ccff', '#ffe0c2', '#cfe6f7', '#ffd6dd', '#fff1b8', '#ffc9b0', '#d6f3ff', '#e8d8ff', '#d0c8f0'];
const ENDLESS_UNLOCK = [[1, 1], [2, 2], [3, 4], [4, 5], [5, 6], [7, 8], [8, 9], [9, 11], [10, 12], [11, 14]]; // [id nemico, dallo stage]
const easeOutBack = (k) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };

/* ---------------- Audio sintetizzato ---------------- */
const Sfx = {
  ctx: null, on: true, last: {},
  init() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.ctx = null; } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },
  tone(freq, dur, type = 'sine', vol = 0.15, slide = 0, delay = 0) {
    if (!this.on || !this.ctx) return;
    const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.ctx.destination); o.start(t); o.stop(t + dur + 0.03);
  },
  seq(fs, d, type, v, step) { fs.forEach((f, i) => this.tone(f, d, type, v, 0, i * step)); },
  play(name) {
    const now = performance.now(), gap = { shoot: 110, hit: 55, coin: 40, gem: 40, pet: 200 }[name] || 0;
    if (gap && now - (this.last[name] || 0) < gap) return; this.last[name] = now;
    switch (name) {
      case 'shoot': this.tone(620, 0.06, 'square', 0.022, -280); break;
      case 'hit': this.tone(240, 0.07, 'triangle', 0.06, -120); break;
      case 'crit': this.tone(880, 0.1, 'square', 0.05, 400); break;
      case 'coin': this.seq([988, 1319], 0.08, 'sine', 0.06, 0.05); break;
      case 'gem': this.tone(1500, 0.06, 'sine', 0.035); break;
      case 'echo': this.tone(260, 0.45, 'sawtooth', 0.04, 700); this.tone(390, 0.45, 'sine', 0.07, 900); break;
      case 'hurt': this.tone(170, 0.25, 'sawtooth', 0.09, -100); break;
      case 'block': this.tone(700, 0.15, 'triangle', 0.08, 300); break;
      case 'boom': this.tone(110, 0.45, 'square', 0.09, -70); break;
      case 'wave': this.seq([523, 659, 784], 0.15, 'triangle', 0.1, 0.09); break;
      case 'win': this.seq([523, 659, 784, 1047, 1319], 0.22, 'triangle', 0.1, 0.12); break;
      case 'lose': this.seq([392, 330, 262, 196], 0.28, 'sine', 0.1, 0.16); break;
      case 'click': this.tone(880, 0.05, 'sine', 0.04); break;
      case 'buy': this.seq([784, 1175, 1568], 0.12, 'sine', 0.08, 0.07); break;
      case 'level': this.seq([523, 784, 1047, 1568], 0.18, 'square', 0.045, 0.09); break;
      case 'chest': this.seq([392, 523, 659, 784, 1047], 0.14, 'triangle', 0.09, 0.06); break;
      case 'perk': this.seq([659, 988, 1319], 0.16, 'triangle', 0.08, 0.06); break;
      case 'legend': this.seq([523, 659, 784, 1047, 1319, 1568, 2093], 0.2, 'triangle', 0.08, 0.07); break;
      case 'pet': this.tone(1200, 0.08, 'sine', 0.05, 300); break;
      case 'crack': this.tone(300, 0.08, 'square', 0.07, -150); this.tone(1800, 0.04, 'triangle', 0.04); break;
      case 'hatch': this.seq([523, 784, 1047, 1319, 1568, 2093], 0.25, 'triangle', 0.09, 0.08); break;
      case 'equip': this.tone(520, 0.08, 'square', 0.05, 200); this.tone(1040, 0.1, 'sine', 0.05, 0, 0.06); break;
      case 'reroll': this.seq([400, 600, 800, 1000], 0.06, 'sine', 0.05, 0.03); break;
    }
  },
};
const vibrate = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* non supportato */ } };

/* ---------------- Nemici ---------------- */
function drawEnemy(c, e, t, target) {
  let r = e.r;
  c.save(); c.translate(e.x, e.y); c.lineJoin = 'round'; c.lineCap = 'round';
  let sc = 1, alpha = e.alpha ?? 1;
  if (e.spawnIn > 0) {
    const k = 1 - e.spawnIn / 0.7;
    c.save(); c.scale(1, 0.38); c.rotate(t * 4);
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(0, r * 0.9 / 0.38 * 0.3, r * (1.6 - i * 0.4) * Math.min(1, k * 2), 0, TAU); c.strokeStyle = ['#7c5cff', '#b18cff', '#ff5fa2'][i]; c.lineWidth = 5; c.setLineDash([10, 8]); c.stroke(); }
    c.setLineDash([]); c.restore();
    sc = Math.max(0.01, easeOutBack(clamp((k - 0.2) / 0.8, 0, 1))); alpha *= clamp(k * 2, 0, 1);
  }
  c.globalAlpha = alpha;
  // altezza/animazione per comportamento
  let hy = 0, sx = 1, sy = 1, rot = 0;
  const ph = e.t * 7 + e.seed;
  switch (e.comp) {
    case 'insegui': { const h = Math.abs(Math.sin(ph)); hy = -h * r * 0.5; const land = 1 - Math.min(1, h * 4); sx = 1 + land * 0.22; sy = 1 - land * 0.2 + h * 0.08; break; }
    case 'zigzag': hy = -r * 0.9 + Math.sin(e.t * 6 + e.seed) * r * 0.25; break;
    case 'tank': rot = Math.sin(e.t * (e.charging ? 14 : 5)) * 0.08; sy = 1 + Math.abs(Math.sin(e.t * 5)) * 0.04; break;
    case 'fantasma': hy = -r * 0.35 + Math.sin(e.t * 2.5 + e.seed) * r * 0.18; break;
    case 'sparatore': { const w = e.windup > 0 ? 1 - e.windup / 0.45 : 0; sx = 1 + w * 0.25 + Math.sin(e.t * 4) * 0.03; sy = 1 + w * 0.2 - Math.sin(e.t * 4) * 0.03; break; }
    case 'boss': sx = sy = 1 + Math.sin(e.t * 3) * 0.03 + (e.windup > 0 ? (1 - e.windup / 0.6) * 0.12 : 0); break;
  }
  if (e.hurt > 0) { sx *= 1.15; sy *= 0.88; }
  // ombra
  c.fillStyle = 'rgba(30,10,60,.16)'; c.beginPath(); c.ellipse(0, r * 0.92, r * 0.85 * (1 + hy / (r * 4)), r * 0.24, 0, 0, TAU); c.fill();
  // elite
  if (e.elite) { c.fillStyle = rad(c, 0, hy, r * 0.5, r * 1.8, ['rgba(255,216,77,.55)', 'rgba(255,216,77,0)']); c.beginPath(); c.arc(0, hy, r * 1.8, 0, TAU); c.fill(); }
  // telegrafi
  if (e.comp === 'tank' && e.windup > 0) {
    c.save(); c.strokeStyle = `rgba(255,60,90,${0.5 + Math.sin(t * 30) * 0.3})`; c.lineWidth = 6; c.setLineDash([14, 10]);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(e.cdx * 260, e.cdy * 260); c.stroke(); c.setLineDash([]);
    c.translate(e.cdx * 270, e.cdy * 270); c.rotate(Math.atan2(e.cdy, e.cdx)); c.beginPath(); c.moveTo(14, 0); c.lineTo(-8, -12); c.lineTo(-8, 12); c.closePath(); c.fillStyle = '#ff3c5a'; c.fill(); c.restore();
  }
  if (e.comp === 'boss' && e.windup > 0) { c.beginPath(); c.arc(0, 0, r + (1 - e.windup / 0.6) * 80, 0, TAU); c.strokeStyle = 'rgba(255,60,90,.6)'; c.lineWidth = 6; c.setLineDash([10, 10]); c.stroke(); c.setLineDash([]); }
  c.translate(0, hy); c.rotate(rot); c.scale(sc * sx, sc * sy);
  const fl = e.flash > 0;
  const fill = (col) => fl ? '#ffffff' : col;
  const bodyG = (col) => fl ? '#ffffff' : rad(c, -r * 0.35, -r * 0.4, r * 0.1, r * 1.2, [shade(col, 45), col, shade(col, -20)]);
  const lw = Math.max(2.5, r * 0.12);
  c.strokeStyle = INK; c.lineWidth = lw;
  switch (e.comp) {
    case 'insegui':
      c.beginPath(); c.moveTo(-r, r * 0.7); c.quadraticCurveTo(-r * 1.05, -r * 1.1, 0, -r); c.quadraticCurveTo(r * 1.05, -r * 1.1, r, r * 0.7); c.quadraticCurveTo(0, r * 0.95, -r, r * 0.7);
      fs(c, bodyG(e.color), lw);
      if (!fl) { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-r * 0.45, -r * 0.5, r * 0.22, r * 0.12, -0.6, 0, TAU); c.fill();
        c.fillStyle = rgba('#ffffff', 0.35); [[0.4, 0.35, 0.1], [0.55, 0.05, 0.07]].forEach(([a, b, s]) => { c.beginPath(); c.arc(a * r, b * r, s * r, 0, TAU); c.fill(); }); }
      break;
    case 'zigzag': {
      const flap = Math.sin(e.t * 24 + e.seed);
      for (const s of [-1, 1]) {
        c.save(); c.scale(s, 1); c.rotate(flap * 0.5);
        c.beginPath(); c.moveTo(r * 0.5, -r * 0.1); c.quadraticCurveTo(r * 1.3, -r * 1.0, r * 1.9, -r * 0.35); c.quadraticCurveTo(r * 1.6, -r * 0.1, r * 1.65, r * 0.25); c.quadraticCurveTo(r * 1.3, 0, r * 1.2, r * 0.35); c.quadraticCurveTo(r * 0.9, r * 0.1, r * 0.6, r * 0.35); c.closePath();
        fs(c, fill(shade(e.color, -15)), lw * 0.8); c.restore();
      }
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * r * 0.3, -r * 0.6); c.lineTo(s * r * 0.55, -r * 1.25); c.lineTo(s * r * 0.75, -r * 0.45); c.closePath(); fs(c, fill(e.color), lw * 0.7); }
      c.beginPath(); c.arc(0, 0, r * 0.82, 0, TAU); fs(c, bodyG(e.color), lw);
      c.fillStyle = '#fff'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * r * 0.15, r * 0.35); c.lineTo(s * r * 0.25, r * 0.6); c.lineTo(s * r * 0.35, r * 0.33); c.closePath(); c.fill(); }
      break;
    }
    case 'tank':
      rr(c, -r, -r, r * 2, r * 1.9, r * 0.4); fs(c, bodyG(e.color), lw);
      if (!fl) {
        c.strokeStyle = '#fff'; c.lineWidth = r * 0.12; c.beginPath(); c.moveTo(-r * 0.75, -r * 0.62);
        for (let i = 1; i <= 6; i++) c.lineTo(-r * 0.75 + i * r * 0.25, -r * 0.62 + (i % 2 ? r * 0.16 : 0)); c.stroke();
        [['#ff5fa2', -0.35], ['#5cc8ff', 0.05], ['#ffd84d', 0.45]].forEach(([cc, y]) => { c.beginPath(); c.arc(0, r * y + r * 0.25, r * 0.1, 0, TAU); fs(c, cc, r * 0.05); });
      }
      break;
    case 'fantasma': {
      c.beginPath(); c.moveTo(-r, r * 0.7); c.lineTo(-r, -r * 0.1); c.arc(0, -r * 0.1, r, Math.PI, 0); c.lineTo(r, r * 0.7);
      for (let i = 0; i < 4; i++) { const x0 = r - (i + 0.5) * r * 0.5, wv = Math.sin(e.t * 8 + i) * r * 0.15; c.quadraticCurveTo(x0, r * (i % 2 ? 1.25 : 0.55) + wv, r - (i + 1) * r * 0.5, r * 0.7); }
      fs(c, fl ? '#fff' : rad(c, -r * 0.3, -r * 0.4, r * 0.1, r * 1.2, ['#ffffff', e.color, shade(e.color, -15)]), lw);
      c.fillStyle = 'rgba(80,140,255,.35)'; c.beginPath(); c.ellipse(-r * 0.55, r * 0.15, r * 0.14, r * 0.08, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(r * 0.55, r * 0.15, r * 0.14, r * 0.08, 0, 0, TAU); c.fill();
      break;
    }
    case 'sparatore':
      c.beginPath(); c.moveTo(-r * 0.45, r * 0.9); c.quadraticCurveTo(-r * 0.5, r * 0.1, -r * 0.38, 0); c.lineTo(r * 0.38, 0); c.quadraticCurveTo(r * 0.5, r * 0.1, r * 0.45, r * 0.9); c.closePath();
      fs(c, fl ? '#fff' : '#fff2df', lw);
      c.beginPath(); c.moveTo(-r * 1.15, r * 0.12); c.quadraticCurveTo(-r * 1.2, -r * 1.25, 0, -r * 1.15); c.quadraticCurveTo(r * 1.2, -r * 1.25, r * 1.15, r * 0.12); c.quadraticCurveTo(0, r * 0.32, -r * 1.15, r * 0.12);
      fs(c, bodyG(e.color), lw);
      if (!fl) { c.fillStyle = '#fff'; [[-0.55, -0.45, 0.2], [0.3, -0.72, 0.15], [0.65, -0.2, 0.13], [-0.1, -0.2, 0.1]].forEach(([a, b, s]) => { c.beginPath(); c.arc(a * r, b * r, s * r, 0, TAU); fs(c, '#fff', r * 0.04); }); }
      if (e.windup > 0) { c.fillStyle = `rgba(255,80,80,${(1 - e.windup / 0.45) * 0.5})`; c.beginPath(); c.arc(0, -r * 0.5, r * 1.2, 0, TAU); c.fill(); }
      break;
    case 'boss':
      c.beginPath(); c.arc(0, 0, r, 0, TAU); fs(c, bodyG(e.color), lw);
      c.beginPath(); c.arc(0, 0, r * 0.74, 0, TAU); fs(c, fl ? '#fff' : '#fff8e0', lw * 0.8);
      c.lineWidth = r * 0.05;
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); c.lineTo(Math.cos(a) * r * 0.69, Math.sin(a) * r * 0.69); c.stroke(); }
      c.lineWidth = r * 0.07; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(t * 2) * r * 0.52, Math.sin(t * 2) * r * 0.52); c.stroke();
      c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(-t * 0.5) * r * 0.36, Math.sin(-t * 0.5) * r * 0.36); c.stroke();
      c.beginPath(); c.moveTo(-r * 0.6, -r * 0.85); c.lineTo(-r * 0.62, -r * 1.38); c.lineTo(-r * 0.3, -r * 1.1); c.lineTo(0, -r * 1.5); c.lineTo(r * 0.3, -r * 1.1); c.lineTo(r * 0.62, -r * 1.38); c.lineTo(r * 0.6, -r * 0.85); c.closePath();
      fs(c, lin(c, 0, -r * 1.5, 0, -r * 0.85, ['#fff3a0', '#ffd84d', '#f0a500']), r * 0.05);
      ['#ff4d6d', '#5cc8ff', '#4fd18b'].forEach((cc, i) => { c.beginPath(); c.arc((i - 1) * r * 0.3, -r * 1.0, r * 0.07, 0, TAU); c.fillStyle = cc; c.fill(); });
      break;
  }
  if (e.elite) { c.save(); c.translate(0, e.comp === 'boss' ? 0 : -r * 1.05); c.scale(r / 60, r / 60); drawHeadwear(c, 40, 'corona', '#ffd84d', '#ff4d6d', INK, t); c.restore(); }
  // occhi
  const ang = Math.atan2(target.y - e.y, target.x - e.x), ox = Math.cos(ang) * r * 0.09, oy = Math.sin(ang) * r * 0.09;
  const ey = e.comp === 'sparatore' ? r * 0.38 : (e.comp === 'boss' ? -r * 0.25 : e.comp === 'zigzag' ? -r * 0.05 : -r * 0.1);
  const es = e.comp === 'boss' ? 0.13 : 0.2;
  const blink = ((e.t + e.seed) % 3.2) < 0.1;
  for (const s of [-1, 1]) {
    const x = s * r * 0.32;
    if (e.hurt > 0) { c.strokeStyle = INK; c.lineWidth = r * 0.08; const q = r * es * 0.7; c.beginPath(); c.moveTo(x - q, ey - q); c.lineTo(x + q, ey + q); c.moveTo(x + q, ey - q); c.lineTo(x - q, ey + q); c.stroke(); continue; }
    if (blink) { c.strokeStyle = INK; c.lineWidth = r * 0.07; c.beginPath(); c.moveTo(x - r * es, ey); c.lineTo(x + r * es, ey); c.stroke(); continue; }
    c.beginPath(); c.arc(x, ey, r * es, 0, TAU); fs(c, '#fff', r * 0.06);
    c.fillStyle = e.comp === 'boss' || e.elite ? '#d61f45' : INK; c.beginPath(); c.arc(x + ox, ey + oy, r * es * 0.52, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x + ox + r * 0.03, ey + oy - r * 0.04, r * es * 0.18, 0, TAU); c.fill();
    if (e.comp !== 'fantasma') { c.strokeStyle = INK; c.lineWidth = r * 0.08; c.beginPath(); c.moveTo(x + s * r * 0.24, ey - r * 0.3); c.lineTo(x - s * r * 0.2, ey - r * 0.17); c.stroke(); }
  }
  if (e.comp === 'insegui' || e.comp === 'tank') { c.strokeStyle = INK; c.lineWidth = r * 0.07; c.beginPath(); c.arc(0, ey + r * 0.42, r * 0.14, 1.15 * Math.PI, 1.85 * Math.PI); c.stroke(); }
  if (e.comp === 'fantasma') { c.beginPath(); c.ellipse(0, ey + r * 0.38, r * 0.1, r * 0.14, 0, 0, TAU); c.fillStyle = INK; c.fill(); }
  c.restore();
  if (e.hp < e.maxHp && e.comp !== 'boss' && !(e.spawnIn > 0)) {
    const w = Math.max(30, r * 1.8), y0 = e.y - r * (e.elite ? 2.1 : 1.6) - 6;
    rr(c, e.x - w / 2, y0, w, 8, 4); c.fillStyle = 'rgba(43,33,64,.75)'; c.fill();
    rr(c, e.x - w / 2 + 1.5, y0 + 1.5, (w - 3) * Math.max(0, e.hp / e.maxHp), 5, 2.5); c.fillStyle = e.elite ? '#ffb400' : '#ff4d6d'; c.fill();
  }
}

/* ---------------- Potenziamenti a rarità ---------------- */
const PERK_RAR = { comune: { w: 56, m: 1, n: 1 }, raro: { w: 30, m: 1.6, n: 1 }, epico: { w: 11, m: 2.4, n: 2 }, leggendario: { w: 3, m: 3.6, n: 3 } };
const PERKS = [
  { id: 'danno', icona: '💥', nome: 'Pugno Pepato', base: 15, fmt: v => `+${v}% danno`, apply: (g, v) => { g.p.dmgMul *= 1 + v / 100; } },
  { id: 'cadenza', icona: '⚡', nome: 'Grilletto Facile', base: 10, fmt: v => `Spari il ${v}% più spesso`, apply: (g, v) => { g.p.fireDelay /= 1 + v / 100; } },
  { id: 'velocita', icona: '👟', nome: 'Scarpe Frizzanti', base: 8, fmt: v => `+${v}% velocità`, apply: (g, v) => { g.p.speed *= 1 + v / 100; } },
  { id: 'cura', icona: '🍰', nome: 'Merenda Magica', base: 25, fmt: v => `Cura ${v}% e +${Math.round(v / 2.5)} vita max`, apply: (g, v) => { g.p.maxHp += Math.round(v / 2.5); g.p.hp = Math.min(g.p.maxHp, g.p.hp + g.p.maxHp * v / 100); } },
  { id: 'eco_cd', icona: '🌀', nome: 'Eco Rapida', base: 0.6, dec: 1, fmt: v => `L'Eco si ricarica ${v}s prima`, apply: (g, v) => { g.echo.cd = Math.max(2, g.echo.cd - v); } },
  { id: 'eco_dur', icona: '⏪', nome: 'Eco Lunga', base: 0.8, dec: 1, fmt: v => `L'Eco ricorda ${v}s in più`, apply: (g, v) => { g.echo.dur += v; } },
  { id: 'multi', icona: '✨', nome: 'Colpo Multiplo', int: true, min: 'raro', fmt: v => `+${v} proiettil${v > 1 ? 'i' : 'e'} per colpo`, apply: (g, v) => { g.p.multi += v; } },
  { id: 'pierce', icona: '🎯', nome: 'Perforazione', int: true, fmt: v => `I colpi trapassano +${v} nemic${v > 1 ? 'i' : 'o'}`, apply: (g, v) => { g.p.pierce += v; } },
  { id: 'boom', icona: '🎆', nome: 'Big Bang', base: 30, fmt: v => `Esplosione dell'Eco +${v}%`, apply: (g, v) => { g.echo.boom *= 1 + v / 100; } },
  { id: 'vampiro', icona: '🧛', nome: 'Morso Vampiro', int: true, fmt: v => `+${v} HP per ogni nemico sconfitto`, apply: (g, v) => { g.p.vamp += v; } },
  { id: 'critico', icona: '🎲', nome: 'Occhio di Falco', base: 5, fmt: v => `+${v}% colpo critico`, apply: (g, v) => { g.p.crit += v / 100; } },
  { id: 'magnete', icona: '🧲', nome: 'Super Calamita', base: 60, fmt: v => `+${v} raggio di raccolta`, apply: (g, v) => { g.p.magnet += v; } },
  { id: 'scudo', icona: '🫧', nome: 'Bolla Protettiva', int: true, min: 'raro', fmt: v => `Para ${v} colp${v > 1 ? 'i' : 'o'} a ogni ondata`, apply: (g, v) => { g.p.waveShield += v; } },
  { id: 'pet', icona: '🐾', nome: 'Amico Fedele', base: 25, needPet: true, fmt: v => `Il tuo pet è +${v}% più forte`, apply: (g, v) => { g.petMul *= 1 + v / 100; } },
];

/* =========================================================
   Classe Game
   ========================================================= */
class Game {
  constructor(canvas, o) {
    this.cv = canvas; this.ctx = canvas.getContext('2d'); this.o = o;
    const portrait = (canvas.clientHeight || innerHeight) > (canvas.clientWidth || innerWidth) * 1.15;
    WORLD.w = portrait ? 1000 : 1600; WORLD.h = portrait ? 1500 : 1000;
    const s = o.stats, ch = o.char, fx = s.fx;
    this.look = o.look;
    this.p = { x: WORLD.w / 2, y: WORLD.h / 2, r: 24, hp: s.hp, maxHp: s.hp, speed: s.speed, atk: s.atk, fireDelay: s.fireDelay, fireT: 0.3, still: 0,
      inv: 0, look: { x: 1, y: 0 }, aim: null, tipo: ch.tipo, multi: 0, pierce: 0, dmgMul: 1, spec: s.specVal, moving: false,
      crit: 0.06 + fx.critico + (ch.tipo === 'arciere' ? s.specVal * 0.015 : 0), regen: fx.rigenera + (ch.tipo === 'paladino' ? s.specVal * 0.15 : 0),
      magnet: 150 + fx.magnete, vamp: 0, shield: 0, waveShield: 0, trailT: 0 };
    this.coinMul = 1 + fx.fortuna;
    this.echo = { charge: 2, cd: Math.max(2, 6 - fx.eco), dur: 4, mul: 0.65, boom: 1 };
    this.enemies = []; this.bullets = []; this.ebullets = []; this.pickups = []; this.parts = []; this.texts = []; this.echoes = []; this.hist = []; this.rings = [];
    this.corpses = []; this.chests = []; this.pops = [];
    this.mission = o.mission; this.comparse = o.comparse; this.obiettivi = o.obiettivi; this.nemici = o.nemici; this.oggetti = o.oggetti || [];
    this.endless = !!o.endless;
    this.hpMul = 1 + 0.15 * (o.mission.difficolta - 1); this.dmgMul = 1; this.xpMul = 1; this.eliteKills = 0; this.bolts = [];
    this.wave = 0; this.queue = []; this.spawnT = 0; this.time = 0; this.score = 0; this.kills = {}; this.totalKills = 0; this.echoKills = 0; this.echoUses = 0;
    this.coins = 0; this.xp = 0; this.loot = []; this.chestsOpened = 0; this.chestT = rand(9, 14);
    this.state = 'playing'; this.won = false; this.banner = null; this.shake = 0; this.cam = { x: this.p.x, y: this.p.y };
    this.keys = {}; this.joy = null; this.hudT = 0; this.slow = 1; this.waveDone = true; this.boss = null; this.vacuum = null;
    this.perkLv = {}; this.perkList = []; this.rerolls = 0; this.petMul = 1;
    this.deco = Array.from({ length: 80 }, () => ({ x: rand(40, WORLD.w - 40), y: rand(40, WORLD.h - 40), k: Math.floor(rand(0, 4)), s: rand(0.6, 1.3), r: rand(0, TAU) }));
    this.amb = Array.from({ length: 26 }, () => ({ x: rand(0, WORLD.w), y: rand(0, WORLD.h), s: rand(2, 5), ph: rand(0, TAU), v: rand(8, 22) }));
    this.bg = o.mission.ambientazione;
    // pet
    this.pet = null;
    if (o.pet) {
      const sp = o.pet.specie, lm = o.pet.power || (1 + 0.1 * (o.pet.livello - 1));
      this.pet = { sp, lvl: o.pet.livello, lm, stelle: o.pet.stelle || 0, x: this.p.x - 50, y: this.p.y + 30, look: { x: 1, y: 0 }, cd: 1.5, moving: false, dash: 0, shieldT: 0, revived: false, nome: o.pet.nome };
      if (sp.abilita === 'velocita') this.p.speed *= 1 + sp.valore * lm;
      if (sp.abilita === 'eco') this.echo.cd = Math.max(2, this.echo.cd - sp.valore * lm);
      if (sp.abilita === 'fortuna') this.coinMul += sp.valore * lm;
      if (sp.abilita === 'raccoglie') this.p.magnet += sp.valore * 0.5;
      if (sp.abilita === 'arcobaleno') this.p.dmgMul *= 1.15;
      if (sp.abilita === 'critico') this.p.crit += sp.valore * lm;
      if (sp.abilita === 'esperienza') this.xpMul += sp.valore * lm;
    }
    this._bind(); this._resize();
    this.startWave(1);
    this.last = performance.now();
    this.raf = requestAnimationFrame(this._loop = this.loop.bind(this));
  }

  /* ---------- input ---------- */
  _bind() {
    this._kd = (e) => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      this.keys[k] = true;
      if ((k === ' ' || k === 'e' || k === 'shift') && !e.repeat) this.triggerEcho();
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
    this.zoom = clamp(Math.min(w, h) / (Math.min(w, h) < 600 ? 540 : 640), 0.62, 1.25);
  }
  pause() { if (this.state === 'playing') this.state = 'paused'; }
  resume() { if (this.state === 'paused') { this.state = 'playing'; this.last = performance.now(); } }

  /* ---------- ondate ---------- */
  startWave(n) {
    this.wave = n; this.waveDone = false; this.rerolls = 0;
    this.p.shield = this.p.waveShield;
    let list = [];
    if (this.endless) list = this.endlessWave(n);
    else this.comparse.filter(c => c.ondata === n).forEach(c => { for (let i = 0; i < c.quantita; i++) list.push(c.id_nemico); });
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    const bi = list.findIndex(id => this.nemici[id].comportamento === 'boss');
    if (bi >= 0) { const [bid] = list.splice(bi, 1); list.unshift(bid); }
    this.queue = list; this.spawnT = 1.6;
    const isBoss = bi >= 0;
    if (this.endless) {
      const nuovo = ENDLESS_UNLOCK.find(([, st]) => st === n);
      this.banner = { text: isBoss ? `STAGE ${n} · BOSS!` : `Stage ${n}`, sub: n === 1 ? 'Resisti il più a lungo possibile!' : nuovo ? `Nuovo nemico: ${this.nemici[nuovo[0]].nome}` : `Nemici +${Math.round((this.hpMul - 1) * 100)}% più forti`, t: 2.3 };
      Sfx.play('wave'); return;
    }
    this.banner = { text: isBoss ? 'ARRIVA IL BOSS!' : `Ondata ${n}/${this.mission.ondate}`, sub: isBoss ? 'Usa la tua Eco!' : (n === 1 ? 'Fermati per sparare · SPAZIO per l\'Eco' : ''), t: 2.3 };
    Sfx.play('wave');
  }
  effDiff() { return this.endless ? 1 + Math.floor(this.wave / 3) : this.mission.difficolta; }
  endlessWave(n) {
    // difficoltà crescente: più nemici, più vita, più danno, nuovi tipi ogni pochi stage
    this.hpMul = 1 + 0.13 * (n - 1); this.dmgMul = 1 + 0.045 * (n - 1);
    const old = this.bg; this.bg = ENDLESS_BG[Math.floor((n - 1) / 5) % ENDLESS_BG.length];
    if (old !== this.bg) for (let i = 0; i < 40; i++) this.part(this.p.x + rand(-300, 300), this.p.y + rand(-200, 200), this.bg, 200, 'star');
    const pool = ENDLESS_UNLOCK.filter(([, st]) => st <= n).map(([id]) => id);
    const boss = n % 5 === 0;
    let count = Math.min(70, Math.round(6 + n * 2.4)); if (boss) count = Math.round(count * 0.5);
    const list = [];
    for (let i = 0; i < count; i++) {
      const recent = pool.slice(-3), id = Math.random() < 0.55 ? recent[Math.floor(Math.random() * recent.length)] : pool[Math.floor(Math.random() * pool.length)];
      if (this.nemici[id].comportamento === 'tank' && Math.random() < 0.5) continue;
      list.push(id);
    }
    if (boss) list.push(n >= 15 ? 12 : 6);
    return list;
  }
  spawnEnemy(idN) {
    const n = this.nemici[idN];
    let x, y, tries = 0;
    do {
      const side = Math.floor(Math.random() * 4);
      x = side === 0 ? 50 : side === 1 ? WORLD.w - 50 : rand(50, WORLD.w - 50);
      y = side === 2 ? 50 : side === 3 ? WORLD.h - 50 : rand(50, WORLD.h - 50);
      tries++;
    } while (Math.hypot(x - this.p.x, y - this.p.y) < 380 && tries < 20);
    const diff = this.effDiff();
    const elite = n.comportamento !== 'boss' && diff >= 2 && Math.random() < 0.025 + 0.01 * Math.min(diff, 8);
    let r = { insegui: 20, zigzag: 15, tank: 34, fantasma: 22, sparatore: 24, boss: 70 }[n.comportamento];
    if (elite) r *= 1.35;
    const hp = Math.round(n.hp * (n.comportamento === 'boss' && this.endless ? 0.3 + 0.06 * this.wave : this.hpMul) * (elite ? 3 : 1));
    const e = { id: idN, x, y, r, hp, maxHp: hp, dmg: Math.round(n.danno * this.dmgMul * (elite ? 1.3 : 1)), speed: n.velocita * 70 * (0.9 + Math.random() * 0.2), comp: n.comportamento, color: n.colore,
      punti: n.punti * (elite ? 3 : 1), exp: n.exp * (elite ? 3 : 1), seed: Math.random() * 10, flash: 0, hurt: 0, t: 0, timer: rand(1, 3), alpha: 1, spawnIn: 0.7, vx: 0, vy: 0, windup: 0, elite };
    if (e.comp === 'boss') { e.x = WORLD.w / 2; e.y = 140; this.boss = e; e.timer = 2.5; e.timer2 = 6; }
    this.enemies.push(e);
  }

  /* ---------- eco ---------- */
  triggerEcho() {
    if (this.state !== 'playing') return;
    if (this.echo.charge < this.echo.cd || this.hist.length < 20) { this.denied = 0.3; return; }
    this.echo.charge = 0; this.echoUses++;
    const path = this.hist.map(h => ({ x: h.x, y: h.y, t: h.t - this.hist[0].t }));
    this.echoes.push({ path, len: path[path.length - 1].t, t: 0, i: 0, x: path[0].x, y: path[0].y, fireT: 0, look: { x: 1, y: 0 }, moving: true });
    this.rings.push({ x: path[0].x, y: path[0].y, r: 10, max: 90, color: '#7ef9ff', t: 0 });
    this.texts.push({ x: this.p.x, y: this.p.y - 50, text: 'ECO!', color: '#2fd8ff', t: 0, big: true });
    for (let i = 0; i < 14; i++) this.part(path[0].x, path[0].y, '#7ef9ff', 220, 'star');
    Sfx.play('echo'); vibrate(15);
  }

  /* ---------- combattimento ---------- */
  nearest(x, y, range, skip) {
    let best = null, bd = range * range;
    for (const e of this.enemies) {
      if (e.dead || e.spawnIn > 0 || (e.comp === 'fantasma' && e.alpha < 0.4) || (skip && skip.has(e))) continue;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2; if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  fire(src, tgt, mul, fromEcho) {
    const p = this.p, ang = Math.atan2(tgt.y - src.y, tgt.x - src.x);
    const shots = 1 + p.multi;
    for (let i = 0; i < shots; i++) {
      const a = ang + (i - (shots - 1) / 2) * 0.17;
      let b;
      switch (p.tipo) {
        case 'arciere': b = { speed: 900, r: 7, life: 0.85, dmg: p.atk, pierce: 0, kind: 'freccia' }; break;
        case 'mago': b = { speed: 470, r: 10, life: 1.7, dmg: p.atk * 1.25 * (1 + p.spec / 60), pierce: 0, kind: 'sfera', homing: true }; break;
        case 'ninja': b = { speed: 760, r: 10, life: 0.9, dmg: p.atk * 1.05, pierce: 0, kind: 'shuriken', bounces: 1 + Math.floor(p.spec / 8) }; break;
        case 'paladino': b = { speed: 500, r: 16, life: 0.7, dmg: p.atk * 1.5, pierce: 1, kind: 'martello', knock: 2.2 }; break;
        case 'alchimista': {
          const tx = tgt.x + (i - (shots - 1) / 2) * 40, ty = tgt.y + (i - (shots - 1) / 2) * 20, d = Math.hypot(tx - src.x, ty - src.y);
          b = { kind: 'pozione', sx: src.x, sy: src.y, tx, ty, x: src.x, y: src.y, t: 0, dur: clamp(d / 560, 0.25, 0.9), r: 10, dmg: p.atk * 1.4 * (1 + p.spec / 60), aoe: 62 + p.spec * 2, life: 2, z: 0 };
          break;
        }
        default: b = { speed: 520, r: 15, life: 0.75, dmg: p.atk * 1.35 * (1 + p.spec / 50), pierce: 2, kind: 'ascia' };
      }
      if (b.kind !== 'pozione') Object.assign(b, { x: src.x, y: src.y, vx: Math.cos(a) * b.speed, vy: Math.sin(a) * b.speed });
      Object.assign(b, { rot: 0, echo: fromEcho, hit: new Set(), trail: [] });
      b.dmg *= mul * p.dmgMul; if (b.pierce != null) b.pierce += p.pierce;
      this.bullets.push(b);
    }
    if (!fromEcho) Sfx.play('shoot');
  }
  damage(e, dmg, fromEcho, kx = 0, ky = 0, knock = 1) {
    if (e.dead) return;
    let crit = false;
    if (Math.random() < this.p.crit) { dmg *= 2; crit = true; }
    dmg = Math.max(1, Math.round(dmg));
    e.hp -= dmg; e.flash = 0.08; e.hurt = 0.14;
    if (e.comp !== 'boss') { const k = (e.comp === 'tank' ? 4 : 10) * knock * (e.elite ? 0.5 : 1); e.x += kx * k; e.y += ky * k; }
    this.texts.push({ x: e.x + rand(-10, 10), y: e.y - e.r, text: crit ? `${dmg}!` : `${dmg}`, color: crit ? '#ff9f1c' : (fromEcho ? '#22c9f0' : '#ffffff'), t: 0, big: crit, pop: true });
    Sfx.play(crit ? 'crit' : 'hit');
    if (e.hp <= 0) this.kill(e, fromEcho);
  }
  kill(e, fromEcho) {
    if (e.dead) return; e.dead = true;
    this.kills[e.id] = (this.kills[e.id] || 0) + 1; this.totalKills++; if (fromEcho) this.echoKills++;
    this.score += e.punti * (fromEcho ? 2 : 1);
    if (fromEcho) this.texts.push({ x: e.x, y: e.y - e.r - 20, text: 'ECO ×2', color: '#22c9f0', t: 0 });
    this.corpses.push({ ...e, t: 0 });
    const big = e.comp === 'boss';
    for (let i = 0; i < (big ? 60 : 12); i++) this.part(e.x, e.y, i % 3 ? e.color : '#ffffff', big ? 420 : 240);
    for (let i = 0; i < (big ? 14 : 4); i++) this.part(e.x + rand(-10, 10), e.y + rand(-10, 10), '#ffffff', 60, 'smoke');
    this.shake = Math.max(this.shake, big ? 26 : (e.elite ? 10 : 3));
    const drop = (type, val, sp) => this.pickups.push({ x: e.x, y: e.y, type, val, t: 0, vx: rand(-sp, sp), vy: rand(-sp, sp), z: 0, vz: rand(220, 380), ph: Math.random() * 6 });
    drop('gem', e.exp, 60);
    const nc = big ? 30 : e.elite ? 6 : e.comp === 'tank' ? 3 : (Math.random() < 0.55 ? 1 : 0);
    for (let i = 0; i < nc; i++) drop('coin', 1, 200);
    if (Math.random() < 0.05) drop('heart', 1, 40);
    if (e.elite) this.eliteKills++;
    if (e.elite) this.spawnChest(e.x, e.y, Math.random() < 0.3 ? 2 : 1);
    if (this.p.vamp) { this.p.hp = Math.min(this.p.maxHp, this.p.hp + this.p.vamp); }
    if (e === this.boss) this.boss = null;
  }
  hurtPlayer(dmg) {
    const p = this.p; if (p.inv > 0 || this.state !== 'playing') return;
    const pet = this.pet;
    if (p.shield > 0 || (pet && pet.sp.abilita === 'scudo' && pet.shieldT <= 0)) {
      if (p.shield > 0) p.shield--; else pet.shieldT = pet.sp.valore / pet.lm;
      p.inv = 0.6; this.rings.push({ x: p.x, y: p.y, r: 30, max: 70, color: '#7be0ff', t: 0 });
      this.texts.push({ x: p.x, y: p.y - 40, text: 'PARATO!', color: '#7be0ff', t: 0, big: true }); Sfx.play('block'); return;
    }
    p.hp -= dmg; p.inv = 0.75; if (DB.data.meta.shake !== false) this.shake = Math.max(this.shake, 10);
    this.texts.push({ x: p.x, y: p.y - 34, text: `-${dmg}`, color: '#ff4d6d', t: 0, big: true });
    for (let i = 0; i < 10; i++) this.part(p.x, p.y, '#ff4d6d', 200);
    Sfx.play('hurt'); vibrate(40);
    if (p.hp <= 0) {
      if (pet && pet.sp.abilita === 'rinascita' && !pet.revived) {
        pet.revived = true; p.hp = p.maxHp * 0.5; p.inv = 2;
        this.texts.push({ x: p.x, y: p.y - 50, text: 'RINASCITA!', color: '#ff7b39', t: 0, big: true });
        this.rings.push({ x: p.x, y: p.y, r: 20, max: 260, color: '#ff7b39', t: 0, fill: true }); Sfx.play('legend');
        for (const e of this.enemies) if (Math.hypot(e.x - p.x, e.y - p.y) < 260) { if (pet.sp.colore2 === '#ffffff') e.slow = 4; this.damage(e, p.atk * 4, false, 0, 0); }
        for (let i = 0; i < 40; i++) this.part(p.x, p.y, i % 2 ? '#ffd84d' : '#ff7b39', 400, 'star');
        return;
      }
      p.hp = 0; this.end(false);
    }
  }
  part(x, y, color, sp, kind = 'dot') {
    const a = Math.random() * TAU, v = rand(sp * 0.3, sp);
    this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: kind === 'smoke' ? rand(0.5, 0.8) : rand(0.3, 0.7), t: 0, color, r: kind === 'smoke' ? rand(8, 16) : rand(2, 6), kind, rot: rand(0, TAU), vr: rand(-8, 8) });
  }
  explode(x, y, R, dmg, color = '#7ef9ff', fromEcho = true) {
    this.rings.push({ x, y, r: 10, max: R, color, t: 0, fill: true });
    for (let i = 0; i < 24; i++) this.part(x, y, color, 320, i % 4 ? 'dot' : 'star');
    for (let i = 0; i < 5; i++) this.part(x, y, '#ffffff', 80, 'smoke');
    this.shake = Math.max(this.shake, 7); Sfx.play('boom');
    for (const e of this.enemies) { if (!e.dead && e.spawnIn <= 0 && Math.hypot(e.x - x, e.y - y) < R + e.r) this.damage(e, dmg, fromEcho, (e.x - x) / R, (e.y - y) / R); }
  }

  /* ---------- forzieri ---------- */
  spawnChest(x, y, tier) {
    if (x == null) {
      let tries = 0;
      do { x = rand(120, WORLD.w - 120); y = rand(120, WORLD.h - 120); tries++; } while (Math.hypot(x - this.p.x, y - this.p.y) < 260 && tries < 20);
      const r = Math.random(); tier = r < 0.6 ? 0 : r < 0.9 ? 1 : 2;
    }
    this.chests.push({ x, y, tier, t: 0, open: 0, opening: false, life: 32 });
    this.rings.push({ x, y, r: 10, max: 70, color: ['#ffd84d', '#e6f0ff', '#b18cff'][tier], t: 0 });
  }
  openChest(ch) {
    ch.opening = true; this.chestsOpened++; Sfx.play('chest'); vibrate(25);
    const itemChance = [0.4, 0.6, 0.9][ch.tier];
    const coins = 6 + ch.tier * 8;
    for (let i = 0; i < coins; i++) this.pickups.push({ x: ch.x, y: ch.y, type: 'coin', val: 1, t: 0, vx: rand(-220, 220), vy: rand(-220, 220), z: 0, vz: rand(300, 520), ph: Math.random() * 6 });
    for (let i = 0; i < 20; i++) this.part(ch.x, ch.y - 20, ['#ffd84d', '#fff', '#ff5fa2'][i % 3], 300, 'star');
    if (Math.random() < itemChance && this.oggetti.length) {
      const d = Math.min(8, this.effDiff()), w = [[60 - d * 6, 32, 7 + d * 3, 1 + d], [30 - d * 3, 45, 20 + d * 2, 5 + d], [5, 35, 42, 18 + d * 2]][ch.tier];
      let r = Math.random() * w.reduce((a, b) => a + b, 0), rar = 'comune';
      for (let i = 0; i < 4; i++) { r -= w[i]; if (r <= 0) { rar = RARITA_ORD[i]; break; } }
      const pool = this.oggetti.filter(o => o.rarita === rar);
      const it = pool[Math.floor(Math.random() * pool.length)];
      if (it) {
        this.loot.push(it.id);
        this.pops.push({ x: ch.x, y: ch.y - 30, it, t: 0 });
        this.texts.push({ x: ch.x, y: ch.y - 110, text: it.nome, color: RARITA[it.rarita], t: -0.4, big: true, long: true });
        if (rar === 'leggendario' || rar === 'epico') Sfx.play('legend');
      }
    } else { this.p.hp = Math.min(this.p.maxHp, this.p.hp + this.p.maxHp * 0.15); this.texts.push({ x: ch.x, y: ch.y - 70, text: '+15% ♥', color: '#ff4d6d', t: 0, big: true }); }
  }

  /* ---------- potenziamenti ---------- */
  rollPerks() {
    const pool = PERKS.filter(k => !k.needPet || this.pet).sort(() => Math.random() - 0.5).slice(0, 3);
    return pool.map(k => {
      let r = Math.random() * 100, rar = 'comune';
      for (const n of RARITA_ORD) { r -= PERK_RAR[n].w; if (r <= 0) { rar = n; break; } }
      if (k.min === 'raro' && rar === 'comune') rar = 'raro';
      const R = PERK_RAR[rar];
      const val = k.int ? R.n : (k.dec ? Math.round(k.base * R.m * 10) / 10 : Math.round(k.base * R.m));
      return { id: k.id, icona: k.icona, nome: k.nome, rar, val, text: k.fmt(val), lv: this.perkLv[k.id] || 0 };
    });
  }
  rerollCost() { return 10 + this.rerolls * 15; }
  reroll() { const c = this.rerollCost(); if (this.coins < c) return null; this.coins -= c; this.rerolls++; Sfx.play('reroll'); return this.rollPerks(); }
  applyPerk(ch) {
    const k = PERKS.find(x => x.id === ch.id);
    k.apply(this, ch.val); this.perkLv[ch.id] = (this.perkLv[ch.id] || 0) + 1;
    const ex = this.perkList.find(x => x.id === ch.id); if (ex) { ex.lv++; ex.rar = RARITA_ORD.indexOf(ch.rar) > RARITA_ORD.indexOf(ex.rar) ? ch.rar : ex.rar; } else this.perkList.push({ id: ch.id, icona: ch.icona, lv: 1, rar: ch.rar });
    Sfx.play(ch.rar === 'leggendario' ? 'legend' : 'perk');
    this.state = 'playing'; this.last = performance.now();
    this.startWave(this.wave + 1);
  }

  /* ---------- obiettivi ---------- */
  objProgress(o) {
    const hpPct = Math.round(this.p.hp / this.p.maxHp * 100);
    switch (o.tipo) {
      case 'stage': { const c2 = Math.max(0, this.wave - 1); return { label: `${Math.min(c2, o.target)}/${o.target}`, done: c2 >= o.target }; }
      case 'completa': return { label: this.won ? '✔' : `${Math.max(0, this.wave - 1)}/${this.mission.ondate}`, done: this.won };
      case 'uccisioni': { const c = o.id_nemico ? (this.kills[o.id_nemico] || 0) : this.totalKills; return { label: `${Math.min(c, o.target)}/${o.target}`, done: c >= o.target }; }
      case 'eco': return { label: `${Math.min(this.echoKills, o.target)}/${o.target}`, done: this.echoKills >= o.target };
      case 'raccogli': return { label: `${Math.min(this.coins, o.target)}/${o.target}`, done: this.coins >= o.target };
      case 'intatto': return { label: `${hpPct}%`, done: this.won && hpPct >= o.target };
      case 'tempo': return { label: `${Math.floor(this.time)}s`, done: this.won && this.time <= o.target };
    }
    return { label: '', done: false };
  }
  end(win) {
    if (this.state === 'ended') return;
    this.state = 'ended'; this.won = win; this.slow = 0.25;
    Sfx.play(win ? 'win' : 'lose');
    const hpPct = Math.round(this.p.hp / this.p.maxHp * 100);
    const obj = this.obiettivi.map(o => ({ ...o, ...this.objProgress(o) }));
    const stelle = (win || this.endless) ? obj.filter(x => x.done).length : 0;
    let punteggio = this.score + this.coins * 5;
    if (this.endless) punteggio += Math.max(0, this.wave - 1) * 150 + stelle * 150;
    if (win) punteggio += 200 * this.mission.difficolta + hpPct * 3 + Math.max(0, 300 - Math.floor(this.time)) * 2 + stelle * 150;
    if (win) for (let i = 0; i < 80; i++) this.parts.push({ x: this.p.x + rand(-300, 300), y: this.p.y - rand(300, 500), vx: rand(-60, 60), vy: rand(100, 300), life: 3, t: 0, color: ['#ffd84d', '#ff5fa2', '#5cc8ff', '#3ddbb0', '#b18cff'][i % 5], r: rand(4, 8), kind: 'conf', rot: rand(0, TAU), vr: rand(-10, 10), g: 1 });
    const res = { esito: win ? 'vittoria' : 'sconfitta', durata: Math.round(this.time), punteggio: Math.round(punteggio), monete: Math.round(this.coins * this.coinMul), moneteBase: this.coins, xp: Math.round(this.xp * this.xpMul), endless: this.endless, stage: this.endless ? this.wave : null, stageDone: Math.max(0, this.wave - 1), eliteKills: this.eliteKills,
      kills: { ...this.kills }, totalKills: this.totalKills, echoKills: this.echoKills, echoUses: this.echoUses, hpPct, obiettivi: obj, stelle, loot: [...this.loot], forzieri: this.chestsOpened };
    setTimeout(() => { if (!this.dead) this.o.onEnd(res); }, 1400);
  }

  /* ---------- ciclo ---------- */
  loop(ts) {
    if (this.dead) return;
    const dt = Math.min(0.033, (ts - this.last) / 1000); this.last = ts;
    if (this.state === 'playing' || this.state === 'ended') this.update(dt * this.slow);
    else if (this.state === 'perk') this.updateIdle(dt);
    this.draw(ts / 1000);
    this.raf = requestAnimationFrame(this._loop);
  }
  updateIdle(dt) {
    for (const q of this.parts) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.92; q.vy *= 0.92; }
    this.parts = this.parts.filter(q => q.t < q.life);
    for (const t of this.texts) t.t += dt; this.texts = this.texts.filter(t => t.t < (t.long ? 1.8 : 0.9));
  }

  update(dt) {
    const p = this.p, playing = this.state === 'playing';
    if (playing) this.time += dt;
    // --- movimento
    let mx = 0, my = 0; const k = this.keys;
    if (k['a'] || k['arrowleft'] || k['q']) mx -= 1; if (k['d'] || k['arrowright']) mx += 1;
    if (k['w'] || k['arrowup'] || k['z']) my -= 1; if (k['s'] || k['arrowdown']) my += 1;
    if (this.joy) { const dx = this.joy.x - this.joy.sx, dy = this.joy.y - this.joy.sy, l = Math.hypot(dx, dy); if (l > 10) { mx += dx / Math.max(l, 50); my += dy / Math.max(l, 50); } }
    const ml = Math.hypot(mx, my);
    if (playing && ml > 0) {
      if (ml > 1) { mx /= ml; my /= ml; }
      p.x = clamp(p.x + mx * p.speed * dt, p.r, WORLD.w - p.r); p.y = clamp(p.y + my * p.speed * dt, p.r, WORLD.h - p.r);
      const l2 = Math.hypot(mx, my); p.look = { x: mx / l2, y: my / l2 }; p.moving = true; p.aim = null;
    } else p.moving = false;
    if (p.moving) { p.trailT -= dt; if (p.trailT <= 0) { p.trailT = 0.05; if (this.look.scia) this.parts.push({ x: p.x + rand(-10, 10), y: p.y + rand(0, 18), vx: rand(-15, 15), vy: rand(-50, -15), life: 0.7, t: 0, kind: 'trail', cos: this.look.scia, r: rand(5, 8) }); else this.parts.push({ x: p.x + rand(-8, 8), y: p.y + p.r * 0.85, vx: rand(-20, 20), vy: rand(-30, -10), life: 0.4, t: 0, color: '#ffffffaa', r: rand(2, 4), kind: 'dot' }); } }
    p.inv -= dt;
    if (p.regen && playing) p.hp = Math.min(p.maxHp, p.hp + p.regen * dt);
    // --- memoria del passato
    this.hist.push({ x: p.x, y: p.y, t: this.time });
    while (this.hist.length && this.time - this.hist[0].t > this.echo.dur) this.hist.shift();
    this.echo.charge = Math.min(this.echo.cd, this.echo.charge + dt);
    if (this.denied) this.denied -= dt;

    // --- spawn ondate
    if (playing) {
      if (this.queue.length) { this.spawnT -= dt; if (this.spawnT <= 0) { this.spawnEnemy(this.queue.shift()); this.spawnT = rand(0.25, 0.6) / Math.sqrt(this.mission.difficolta * 0.5 + 0.5); } }
      else if (!this.enemies.length && !this.waveDone) {
        if (this.vacuum == null) this.vacuum = this.pickups.length ? 1.1 : 0;
        this.vacuum -= dt;
        if (this.vacuum <= 0) {
          this.vacuum = null; this.waveDone = true;
          if (this.endless) { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.12); this.texts.push({ x: p.x, y: p.y - 50, text: `STAGE ${this.wave} SUPERATO!`, color: '#ffd84d', t: 0, big: true, long: true }); }
          if (!this.endless && this.wave >= this.mission.ondate) this.end(true);
          else { this.state = 'perk'; const pool = this.rollPerks(); setTimeout(() => { if (!this.dead) this.o.onPerk(pool); }, 450); }
        }
      }
      // forzieri casuali
      this.chestT -= dt;
      if (this.chestT <= 0) { this.chestT = rand(16, 26); if (this.chests.filter(c => !c.opening).length < 2) this.spawnChest(); }
    }
    // --- sparo: SOLO DA FERMO
    p.fireT -= dt;
    if (!p.moving && playing) {
      p.still += dt;
      const tg = this.nearest(p.x, p.y, 640);
      if (tg) { p.aim = Math.atan2(tg.y - p.y, tg.x - p.x); this.target = tg; if (p.fireT <= 0 && p.still > 0.06) { this.fire(p, tg, 1, false); p.fireT = p.fireDelay; } }
      else { p.aim = null; this.target = null; }
    } else { p.still = 0; this.target = null; }

    // --- eco
    for (const ec of this.echoes) {
      ec.t += dt;
      while (ec.i < ec.path.length - 1 && ec.path[ec.i + 1].t <= ec.t) ec.i++;
      const a = ec.path[ec.i], b = ec.path[Math.min(ec.i + 1, ec.path.length - 1)];
      const f = b.t > a.t ? clamp((ec.t - a.t) / (b.t - a.t), 0, 1) : 0;
      const nx = a.x + (b.x - a.x) * f, ny = a.y + (b.y - a.y) * f;
      const dl = Math.hypot(nx - ec.x, ny - ec.y); ec.moving = dl > 0.3; if (dl > 0.5) ec.look = { x: (nx - ec.x) / dl, y: (ny - ec.y) / dl };
      ec.x = nx; ec.y = ny;
      ec.fireT -= dt;
      const tg = this.nearest(ec.x, ec.y, 600);
      ec.aim = tg ? Math.atan2(tg.y - ec.y, tg.x - ec.x) : null;
      if (ec.fireT <= 0 && tg) { this.fire(ec, tg, this.echo.mul, true); ec.fireT = p.fireDelay * 1.05; }
      if (Math.random() < 0.5) this.parts.push({ x: ec.x + rand(-10, 10), y: ec.y + rand(-10, 10), vx: 0, vy: -30, life: 0.5, t: 0, color: '#7ef9ff', r: rand(2, 5), kind: 'dot' });
      if (ec.t >= ec.len) { ec.done = true; this.explode(ec.x, ec.y, 130 * (this.echo.boom > 1 ? 1.2 : 1), p.atk * 2.2 * this.echo.boom * p.dmgMul); }
    }
    this.echoes = this.echoes.filter(e => !e.done);

    // --- pet
    this.updatePet(dt, playing);

    // --- nemici
    for (const e of this.enemies) {
      e.t += dt; e.flash -= dt; e.hurt -= dt;
      if (e.spawnIn > 0) { e.spawnIn -= dt; if (e.spawnIn <= 0) { for (let i = 0; i < 8; i++) this.part(e.x, e.y + e.r * 0.6, '#ffffff', 120, 'smoke'); } continue; }
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      let sp = e.speed;
      if (e.slow > 0) { e.slow -= dt; sp *= 0.45; if (Math.random() < 0.08) this.part(e.x + rand(-e.r, e.r), e.y + rand(-e.r, e.r), '#bff4ff', 40, 'star'); }
      switch (e.comp) {
        case 'insegui': { const h = Math.abs(Math.sin(e.t * 7 + e.seed)); sp *= 0.4 + h * 1.0; e.vx = ux * sp; e.vy = uy * sp; break; }
        case 'zigzag': { const w = Math.sin(e.t * 5 + e.seed) * 1.1; e.vx = (ux - uy * w) * sp; e.vy = (uy + ux * w) * sp; break; }
        case 'tank':
          if (e.windup > 0) { e.windup -= dt; e.vx = 0; e.vy = 0; if (e.windup <= 0) e.charging = 0.75; break; }
          if (e.charging > 0) { e.charging -= dt; e.vx = e.cdx * sp * 4; e.vy = e.cdy * sp * 4; if (Math.random() < 0.5) this.part(e.x, e.y + e.r * 0.8, '#e8d5c0', 60, 'smoke'); break; }
          e.timer -= dt;
          if (e.timer <= 0 && d < 520) { e.windup = 0.55; e.timer = rand(3.5, 5); e.cdx = ux; e.cdy = uy; }
          e.vx = ux * sp; e.vy = uy * sp;
          if (Math.floor(e.t * 2.5) !== Math.floor((e.t - dt) * 2.5)) this.part(e.x + rand(-e.r, e.r) * 0.6, e.y + e.r * 0.85, '#e8d5c0', 40, 'smoke');
          break;
        case 'fantasma':
          e.timer -= dt;
          if (e.timer <= 0) { e.phase = 'out'; e.timer = rand(4, 6); }
          if (e.phase === 'out') { e.alpha -= dt * 2.5; if (e.alpha <= 0.05) { const a = Math.random() * TAU; e.x = clamp(p.x + Math.cos(a) * 230, 40, WORLD.w - 40); e.y = clamp(p.y + Math.sin(a) * 230, 40, WORLD.h - 40); e.phase = 'in'; for (let i = 0; i < 6; i++) this.part(e.x, e.y, '#bfe8ff', 90, 'smoke'); } }
          else if (e.phase === 'in') { e.alpha += dt * 2; if (e.alpha >= 1) { e.alpha = 1; e.phase = null; } }
          else e.alpha = 0.78 + Math.sin(e.t * 4) * 0.18;
          e.vx = ux * sp; e.vy = uy * sp; break;
        case 'sparatore': {
          const want = d > 320 ? 1 : d < 240 ? -1 : 0; e.vx = ux * sp * want - uy * sp * 0.4; e.vy = uy * sp * want + ux * sp * 0.4;
          if (e.windup > 0) { e.windup -= dt; e.vx *= 0.2; e.vy *= 0.2; if (e.windup <= 0) { const a = Math.atan2(dy, dx); this.ebullets.push({ x: e.x, y: e.y - e.r * 0.4, vx: Math.cos(a) * 270, vy: Math.sin(a) * 270, r: 9, dmg: e.dmg, life: 4, t: 0 }); for (let i = 0; i < 5; i++) this.part(e.x, e.y - e.r * 0.4, '#ff9fb0', 120); } }
          else { e.timer -= dt; if (e.timer <= 0) { e.timer = rand(1.8, 2.6); e.windup = 0.45; } }
          break;
        }
        case 'boss':
          e.vx = ux * sp; e.vy = uy * sp;
          if (e.windup > 0) { e.windup -= dt; e.vx *= 0.3; e.vy *= 0.3;
            if (e.windup <= 0) { const n = e.hp < e.maxHp / 2 ? 18 : 13, off = Math.random(); for (let i = 0; i < n; i++) { const a = off + i / n * TAU; this.ebullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 11, dmg: 12, life: 5, t: 0 }); } this.rings.push({ x: e.x, y: e.y, r: e.r, max: e.r + 70, color: '#ffcc33', t: 0 }); this.shake = Math.max(this.shake, 6); } }
          e.timer -= dt; e.timer2 -= dt;
          if (e.timer <= 0) { e.timer = e.hp < e.maxHp / 2 ? 1.9 : 2.8; e.windup = 0.6; }
          if (e.timer2 <= 0) { e.timer2 = 7; for (let i = 0; i < 4; i++) { this.spawnEnemy(i % 2 ? 2 : 1); const m = this.enemies[this.enemies.length - 1]; m.x = e.x + rand(-90, 90); m.y = e.y + rand(-90, 90); } }
          break;
      }
      e.x = clamp(e.x + e.vx * dt, e.r, WORLD.w - e.r); e.y = clamp(e.y + e.vy * dt, e.r, WORLD.h - e.r);
      if (d < p.r + e.r * 0.85 && (e.comp !== 'fantasma' || e.alpha > 0.5)) this.hurtPlayer(e.dmg);
    }
    const es = this.enemies;
    for (let i = 0; i < es.length; i++) for (let j = i + 1; j < es.length; j++) {
      const a = es[i], b = es[j], dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r, d2 = dx * dx + dy * dy;
      if (d2 < min * min && d2 > 0.01) { const d = Math.sqrt(d2), push = (min - d) / 2, ux = dx / d, uy = dy / d;
        const wa = a.comp === 'boss' ? 0 : 1, wb = b.comp === 'boss' ? 0 : 1;
        a.x -= ux * push * wa; a.y -= uy * push * wa; b.x += ux * push * wb; b.y += uy * push * wb; }
    }

    // --- proiettili
    for (const b of this.bullets) {
      b.life -= dt; b.rot += dt * (b.kind === 'shuriken' ? 26 : 16);
      if (b.kind === 'pozione') {
        b.t += dt; const k = Math.min(1, b.t / b.dur);
        b.x = b.sx + (b.tx - b.sx) * k; b.y = b.sy + (b.ty - b.sy) * k; b.z = Math.sin(k * Math.PI) * 90;
        if (k >= 1) { b.life = 0; this.explode(b.x, b.y, b.aoe, b.dmg, b.echo ? '#7ef9ff' : '#7bf0b0', b.echo); }
        continue;
      }
      if (b.homing) { const tg = this.nearest(b.x, b.y, 300); if (tg) { const a = Math.atan2(tg.y - b.y, tg.x - b.x), cur = Math.atan2(b.vy, b.vx); let da = a - cur; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; const na = cur + clamp(da, -6 * dt, 6 * dt); b.vx = Math.cos(na) * b.speed; b.vy = Math.sin(na) * b.speed; } }
      b.trail.push({ x: b.x, y: b.y }); if (b.trail.length > 7) b.trail.shift();
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.x < -20 || b.y < -20 || b.x > WORLD.w + 20 || b.y > WORLD.h + 20) b.life = 0;
      for (const e of this.enemies) {
        if (b.life <= 0) break;
        if (e.dead || e.spawnIn > 0 || b.hit.has(e) || (e.comp === 'fantasma' && e.alpha < 0.4)) continue;
        if ((e.x - b.x) ** 2 + (e.y - b.y) ** 2 < (e.r + b.r) ** 2) {
          b.hit.add(e); const l = Math.hypot(b.vx, b.vy) || 1;
          if (b.kind === 'gelo') e.slow = 2.2;
          this.damage(e, b.dmg, b.echo, b.vx / l, b.vy / l, b.knock || 1);
          for (let i = 0; i < 5; i++) this.part(b.x, b.y, b.echo ? '#7ef9ff' : '#fff6b0', 140);
          if (b.kind === 'shuriken' && b.bounces > 0) {
            const nt = this.nearest(b.x, b.y, 280, b.hit);
            if (nt) { b.bounces--; const a = Math.atan2(nt.y - b.y, nt.x - b.x); b.vx = Math.cos(a) * b.speed; b.vy = Math.sin(a) * b.speed; b.life = 0.7; continue; }
            b.life = 0;
          } else if (b.pierce-- <= 0) b.life = 0;
        }
      }
    }
    this.bullets = this.bullets.filter(b => b.life > 0);
    this.enemies = this.enemies.filter(e => !e.dead);
    for (const cp of this.corpses) cp.t += dt; this.corpses = this.corpses.filter(cp => cp.t < 0.22);

    for (const b of this.ebullets) {
      b.life -= dt; b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt;
      if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 < (b.r + p.r * 0.8) ** 2) { b.life = 0; this.hurtPlayer(b.dmg); }
      for (const ec of this.echoes) if ((b.x - ec.x) ** 2 + (b.y - ec.y) ** 2 < (b.r + 24) ** 2) { b.life = 0; for (let i = 0; i < 5; i++) this.part(b.x, b.y, '#7ef9ff', 100); }
      if (b.x < -30 || b.y < -30 || b.x > WORLD.w + 30 || b.y > WORLD.h + 30) b.life = 0;
    }
    this.ebullets = this.ebullets.filter(b => b.life > 0);

    // --- forzieri
    for (const ch of this.chests) {
      ch.t += dt;
      if (ch.opening) { ch.open = Math.min(1, ch.open + dt * 2.5); if (ch.open >= 1) ch.gone = (ch.gone || 0) + dt; continue; }
      ch.life -= dt; if (ch.life <= 0) { ch.gone = 9; for (let i = 0; i < 8; i++) this.part(ch.x, ch.y, '#ffffff', 80, 'smoke'); continue; }
      if (playing && Math.hypot(ch.x - p.x, ch.y - p.y) < p.r + 34) this.openChest(ch);
    }
    this.chests = this.chests.filter(ch => !(ch.gone > 1.2));
    for (const pp of this.pops) pp.t += dt; this.pops = this.pops.filter(pp => pp.t < 1.8);

    // --- raccolta
    for (const it of this.pickups) {
      it.t += dt; it.x += it.vx * dt; it.y += it.vy * dt; it.vx *= 0.9; it.vy *= 0.9;
      it.vz -= 1100 * dt; it.z += it.vz * dt; if (it.z < 0) { it.z = 0; it.vz = Math.abs(it.vz) > 80 ? -it.vz * 0.4 : 0; }
      const dx = p.x - it.x, dy = p.y - it.y, d = Math.hypot(dx, dy) || 1;
      if (this.vacuum != null && it.t > 0.2) { const s = Math.max(700, d * 3); it.x += dx / d * Math.min(d, s * dt); it.y += dy / d * Math.min(d, s * dt); }
      else if (d < p.magnet && it.t > 0.35) { const s = 520 * (1 - d / (p.magnet + 20)) + 160; it.x += dx / d * s * dt; it.y += dy / d * s * dt; }
      if (d < p.r + 14 && it.t > 0.3) this.collect(it);
      if (it.t > 40 && this.vacuum == null) it.got = true;
    }
    this.pickups = this.pickups.filter(i => !i.got);

    for (const q of this.parts) {
      q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.kind === 'conf') { q.vx *= 0.99; q.rot += q.vr * dt; q.vx += Math.sin(q.t * 5 + q.rot) * 30 * dt; }
      else if (q.kind === 'smoke') { q.vx *= 0.94; q.vy *= 0.94; q.vy -= 20 * dt; }
      else { q.vx *= 0.92; q.vy *= 0.92; q.rot += q.vr * dt; }
    }
    this.parts = this.parts.filter(q => q.t < q.life);
    if (this.parts.length > 600) this.parts.splice(0, this.parts.length - 600);
    for (const t of this.texts) t.t += dt; this.texts = this.texts.filter(t => t.t < (t.long ? 1.8 : 0.9));
    for (const r of this.rings) r.t += dt; this.rings = this.rings.filter(r => r.t < 0.45);
    for (const bo of this.bolts) bo.t += dt; this.bolts = this.bolts.filter(bo => bo.t < 0.25);
    for (const a of this.amb) { a.y -= a.v * dt; a.x += Math.sin(this.time + a.ph) * 10 * dt; if (a.y < -10) { a.y = WORLD.h + 10; a.x = rand(0, WORLD.w); } }
    this.shake = Math.max(0, this.shake - dt * 40);
    if (this.banner) { this.banner.t -= dt; if (this.banner.t <= 0) this.banner = null; }

    this.hudT -= dt;
    if (this.hudT <= 0 && this.o.onHud) {
      this.hudT = 0.1;
      this.o.onHud({ endless: this.endless, hp: p.hp, maxHp: p.maxHp, wave: this.wave, ondate: this.mission.ondate, score: this.score, coins: this.coins, time: this.time, moving: p.moving, shield: p.shield,
        echo: this.echo.charge / this.echo.cd, boss: this.boss ? this.boss.hp / this.boss.maxHp : null, bossName: this.boss ? this.nemici[this.boss.id].nome : null, perks: this.perkList, loot: this.loot.length,
        obj: this.obiettivi.map(o => ({ d: o.descrizione, ...this.objProgress(o) })) });
    }
  }
  collect(it) {
    const p = this.p; it.got = true;
    if (it.type === 'coin') { this.coins += it.val; this.score += 5; Sfx.play('coin'); for (let i = 0; i < 3; i++) this.part(it.x, it.y, '#ffd84d', 90, 'star'); }
    else if (it.type === 'gem') { this.xp += it.val; Sfx.play('gem'); }
    else { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.2); this.texts.push({ x: p.x, y: p.y - 34, text: '+♥', color: '#ff4d6d', t: 0, big: true }); Sfx.play('buy'); }
  }
  updatePet(dt, playing) {
    const pet = this.pet; if (!pet) return;
    const p = this.p, sp = pet.sp, pow = pet.lm * this.petMul;
    let tx = p.x - p.look.x * 48 - 20, ty = p.y - p.look.y * 48 + 18;
    if (sp.abilita === 'raccoglie' && this.pickups.length) {
      let best = null, bd = 320 * 320; for (const it of this.pickups) { const d = (it.x - pet.x) ** 2 + (it.y - pet.y) ** 2; if (d < bd && it.t > 0.4) { bd = d; best = it; } }
      if (best) { tx = best.x; ty = best.y; }
      for (const it of this.pickups) if (it.t > 0.4 && (it.x - pet.x) ** 2 + (it.y - pet.y) ** 2 < 30 * 30) this.collect(it);
    }
    if (pet.dash > 0) { pet.dash -= dt; tx = pet.dx; ty = pet.dy; }
    const dx = tx - pet.x, dy = ty - pet.y, d = Math.hypot(dx, dy);
    const spd = pet.dash > 0 ? 900 : Math.min(d * 5, p.speed * 1.5 + 80);
    pet.moving = d > 6;
    if (d > 1) { pet.x += dx / d * Math.min(d, spd * dt); pet.y += dy / d * Math.min(d, spd * dt); pet.look = { x: dx / d, y: dy / d }; }
    if (!playing) return;
    pet.cd -= dt; if (pet.shieldT > 0) pet.shieldT -= dt;
    switch (sp.abilita) {
      case 'attacca':
        if (pet.cd <= 0) { const tg = this.nearest(pet.x, pet.y, 190); if (tg) { pet.cd = 0.85; pet.dash = 0.15; pet.dx = tg.x; pet.dy = tg.y; this.damage(tg, Math.max(6, p.atk * sp.valore * pow), false, 0, 0); this.rings.push({ x: tg.x, y: tg.y, r: 6, max: 34, color: '#ffb36b', t: 0 }); Sfx.play('pet'); } } break;
      case 'gelo':
        if (pet.cd <= 0) { const tg = this.nearest(pet.x, pet.y, 520); if (tg) { pet.cd = 1.0; const a = Math.atan2(tg.y - pet.y, tg.x - pet.x);
          this.bullets.push({ kind: 'gelo', x: pet.x, y: pet.y - 20, vx: Math.cos(a) * 460, vy: Math.sin(a) * 460, speed: 460, r: 11, life: 1.4, dmg: Math.max(6, p.atk * 0.55 * sp.valore * pow), pierce: 1, homing: true, rot: 0, echo: false, hit: new Set(), trail: [] }); Sfx.play('pet'); } } break;
      case 'fulmine':
        if (pet.cd <= 0) { let from = { x: pet.x, y: pet.y - 20 }; const hit = new Set(); let n = 0;
          for (let k = 0; k < 3; k++) { const tg = this.nearest(from.x, from.y, k ? 240 : 420, hit); if (!tg) break; hit.add(tg); this.bolts.push({ x1: from.x, y1: from.y, x2: tg.x, y2: tg.y, t: 0 }); this.damage(tg, Math.max(6, p.atk * 0.8 * sp.valore * pow), false); from = tg; n++; }
          if (n) { pet.cd = 2.0; Sfx.play('crit'); } } break;
      case 'fuoco': case 'rinascita':
        if (pet.cd <= 0) { const tg = this.nearest(pet.x, pet.y, 520); if (tg) { pet.cd = sp.abilita === 'fuoco' ? 1.1 : 1.6; const a = Math.atan2(tg.y - pet.y, tg.x - pet.x);
          this.bullets.push({ kind: 'fuoco', x: pet.x, y: pet.y - 20, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480, speed: 480, r: 11, life: 1.4, dmg: Math.max(8, p.atk * (sp.abilita === 'fuoco' ? 0.9 : 0.6) * pow), pierce: 0, homing: true, rot: 0, echo: false, hit: new Set(), trail: [] }); Sfx.play('pet'); } } break;
      case 'cura': case 'arcobaleno': p.hp = Math.min(p.maxHp, p.hp + sp.valore * pow * dt);
        if (Math.random() < dt * 3) this.parts.push({ x: p.x + rand(-20, 20), y: p.y + rand(-10, 20), vx: 0, vy: -40, life: 0.8, t: 0, kind: 'trail', cos: { forma: 'cuori', colore: sp.abilita === 'cura' ? '#4fd18b' : '#ff7eb6' }, r: 6 }); break;
    }
  }

  /* ---------- disegno ---------- */
  draw(t) {
    const c = this.ctx, p = this.p, z = this.zoom, vw = this.vw, vh = this.vh;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.fillStyle = shade(this.bg, -45); c.fillRect(0, 0, vw, vh);
    const hw = vw / 2 / z, hh = vh / 2 / z;
    const mg = 90 / z, mt = (vw < 860 ? 190 : 120) / z, mb = 130 / z;
    const tx = WORLD.w + mg * 2 < hw * 2 ? WORLD.w / 2 : clamp(p.x, hw - mg, WORLD.w - hw + mg);
    const ty = WORLD.h + mt + mb < hh * 2 ? WORLD.h / 2 : clamp(p.y, hh - mt, WORLD.h - hh + mb);
    this.cam.x += (tx - this.cam.x) * 0.12; this.cam.y += (ty - this.cam.y) * 0.12;
    const sx = (Math.random() - 0.5) * this.shake, sy = (Math.random() - 0.5) * this.shake;
    c.save(); c.translate(vw / 2, vh / 2); c.scale(z, z); c.translate(-this.cam.x + sx, -this.cam.y + sy);
    c.lineJoin = 'round'; c.lineCap = 'round';

    // arena: muro, pavimento a piastrelle, decorazioni
    rr(c, -26, -26, WORLD.w + 52, WORLD.h + 52, 60); c.fillStyle = shade(this.bg, -28); c.fill(); c.lineWidth = 8; c.strokeStyle = INK; c.stroke();
    rr(c, 0, 0, WORLD.w, WORLD.h, 40); c.fillStyle = this.bg; c.fill();
    c.save(); c.clip();
    const light = shade(this.bg, 28);
    for (let x = 0; x < WORLD.w; x += 100) for (let y = 0; y < WORLD.h; y += 100) if (((x + y) / 100) % 2 === 0) { rr(c, x + 4, y + 4, 92, 92, 14); c.fillStyle = light; c.fill(); }
    for (const d of this.deco) {
      c.save(); c.translate(d.x, d.y); c.rotate(d.r); c.scale(d.s, d.s);
      const dc = shade(this.bg, -16);
      if (d.k === 0) { c.fillStyle = dc; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); }
      else if (d.k === 1) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(Math.cos(a) * 7, Math.sin(a) * 7, 4.5, 0, TAU); c.fill(); } c.fillStyle = '#ffd84d'; c.beginPath(); c.arc(0, 0, 3.5, 0, TAU); c.fill(); }
      else if (d.k === 2) { c.strokeStyle = dc; c.lineWidth = 3; c.beginPath(); c.moveTo(-6, 6); c.quadraticCurveTo(-6, -2, -2, -7); c.moveTo(2, 6); c.quadraticCurveTo(3, 0, 6, -4); c.stroke(); }
      else { c.fillStyle = shade(this.bg, -10); c.beginPath(); c.ellipse(0, 0, 12, 7, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(-3, -2, 5, 2.5, 0, 0, TAU); c.fill(); }
      c.restore();
    }
    c.fillStyle = rad(c, WORLD.w / 2, WORLD.h / 2, Math.min(WORLD.w, WORLD.h) * 0.3, Math.max(WORLD.w, WORLD.h) * 0.75, ['rgba(255,255,255,0)', 'rgba(40,20,80,.16)']); c.fillRect(0, 0, WORLD.w, WORLD.h);
    c.restore();
    rr(c, 0, 0, WORLD.w, WORLD.h, 40); c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.5)'; c.stroke();

    // percorso dell'eco in registrazione
    if (this.hist.length > 2 && this.state === 'playing') {
      const ready = this.echo.charge >= this.echo.cd;
      c.strokeStyle = ready ? 'rgba(47,216,255,.6)' : 'rgba(255,255,255,.35)'; c.lineWidth = 5; c.setLineDash([2, 13]);
      c.beginPath(); this.hist.forEach((h, i) => (i ? c.lineTo(h.x, h.y) : c.moveTo(h.x, h.y))); c.stroke(); c.setLineDash([]);
      if (ready) { const h = this.hist[0]; c.strokeStyle = 'rgba(47,216,255,.85)'; c.lineWidth = 3; c.beginPath(); c.arc(h.x, h.y, 13 + Math.sin(t * 8) * 3, 0, TAU); c.stroke(); }
    }
    // forzieri
    for (const ch of this.chests) {
      const a = ch.gone ? Math.max(0, 1 - ch.gone / 1.2) : (ch.life < 5 && Math.floor(t * 8) % 2 ? 0.45 : 1);
      c.save(); c.globalAlpha = a;
      if (!ch.opening) { c.fillStyle = rgba(['#ffd84d', '#e6f0ff', '#b18cff'][ch.tier], 0.25 + Math.sin(t * 4) * 0.1); c.beginPath(); c.ellipse(ch.x, ch.y + 22, 46, 16, 0, 0, TAU); c.fill(); }
      drawChest(c, ch.x, ch.y - (ch.opening ? 0 : Math.abs(Math.sin(ch.t * 3)) * 6), 26, ch.tier, t, ch.open);
      c.restore();
    }
    // raccoglibili
    for (const it of this.pickups) {
      c.fillStyle = 'rgba(30,10,60,.18)'; c.beginPath(); c.ellipse(it.x, it.y + 9, 8 * (1 - Math.min(0.5, it.z / 200)), 3, 0, 0, TAU); c.fill();
      const y = it.y - it.z - (it.z === 0 ? Math.abs(Math.sin(it.t * 4 + it.ph)) * 3 : 0);
      if (it.type === 'coin') drawCoin(c, it.x, y, 10, t, it.ph);
      else if (it.type === 'gem') drawGem(c, it.x, y, 9, '#4fe3ff', t + it.ph);
      else drawHeart(c, it.x, y, 12);
    }
    for (const r of this.rings) {
      const k = r.t / 0.45, rr2 = r.r + (r.max - r.r) * Math.sqrt(k);
      c.globalAlpha = 1 - k; c.strokeStyle = r.color; c.lineWidth = 9 * (1 - k) + 2; c.beginPath(); c.arc(r.x, r.y, rr2, 0, TAU); c.stroke();
      if (r.fill) { c.fillStyle = r.color; c.globalAlpha = (1 - k) * 0.25; c.fill(); }
      c.globalAlpha = 1;
    }
    // mirino sul bersaglio
    if (this.target && !this.target.dead && this.state === 'playing') {
      const tg = this.target; c.save(); c.translate(tg.x, tg.y); c.rotate(t * 2); c.strokeStyle = 'rgba(255,77,109,.85)'; c.lineWidth = 3;
      for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); c.beginPath(); c.arc(0, 0, tg.r + 10, -0.35, 0.35); c.stroke(); }
      c.restore();
    }
    // eco: percorso futuro
    for (const ec of this.echoes) {
      c.strokeStyle = 'rgba(47,216,255,.5)'; c.lineWidth = 3; c.setLineDash([8, 8]); c.lineDashOffset = -t * 40;
      c.beginPath(); c.moveTo(ec.x, ec.y); for (let i = ec.i + 1; i < ec.path.length; i += 3) c.lineTo(ec.path[i].x, ec.path[i].y); c.stroke(); c.setLineDash([]);
      const end = ec.path[ec.path.length - 1]; c.strokeStyle = 'rgba(47,216,255,.7)'; c.beginPath(); c.arc(end.x, end.y, 18 + Math.sin(t * 10) * 3, 0, TAU); c.stroke();
    }
    // entità in ordine di profondità
    const ents = [...this.enemies.map(e => ({ y: e.y, e })), ...this.corpses.map(cp => ({ y: cp.y, cp })), ...this.echoes.map(ec => ({ y: ec.y, ec })), { y: p.y, me: true }];
    if (this.pet) ents.push({ y: this.pet.y, pet: true });
    ents.sort((a, b) => a.y - b.y);
    for (const o of ents) {
      if (o.me) {
        if (this.state === 'ended' && !this.won) continue;
        const blink = p.inv > 0 && Math.floor(t * 20) % 2 === 0;
        drawHero(c, p.x, p.y, p.r, { ...this.look, look: p.look, moving: p.moving, aim: p.aim, alpha: blink ? 0.45 : 1 }, t);
        if (p.shield > 0 || (this.pet && this.pet.sp.abilita === 'scudo' && this.pet.shieldT <= 0)) { c.save(); c.globalAlpha = 0.5 + Math.sin(t * 5) * 0.15; c.beginPath(); c.arc(p.x, p.y, p.r * 1.55, 0, TAU); c.fillStyle = 'rgba(123,224,255,.2)'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#7be0ff'; c.stroke(); c.restore(); }
      } else if (o.pet) drawPet(c, this.pet.x, this.pet.y, 15 + this.pet.stelle * 1.3, this.pet.sp, t, { look: this.pet.look, moving: this.pet.moving });
      else if (o.ec) drawHero(c, o.ec.x, o.ec.y, p.r, { ...this.look, look: o.ec.look, moving: o.ec.moving, aim: o.ec.aim, ghost: true, alpha: 0.62, aura: null }, t);
      else if (o.cp) {
        const k = o.cp.t / 0.22; c.save(); c.globalAlpha = 1 - k; c.translate(o.cp.x, o.cp.y); c.scale(1 + k * 0.5, 1 - k * 0.3); c.translate(-o.cp.x, -o.cp.y);
        drawEnemy(c, { ...o.cp, flash: 1, hurt: 1, alpha: 1 }, t, p); c.restore();
      } else {
        drawEnemy(c, o.e, t, p);
        if (o.e.slow > 0) { c.save(); c.globalAlpha = 0.35; c.fillStyle = '#9ff0ff'; c.beginPath(); c.arc(o.e.x, o.e.y, o.e.r * 1.05, 0, TAU); c.fill(); c.restore(); }
      }
    }
    // proiettili
    for (const b of this.bullets) {
      if (b.trail && b.trail.length > 1 && b.kind !== 'pozione') {
        c.strokeStyle = b.echo ? 'rgba(126,249,255,.35)' : b.kind === 'fuoco' ? 'rgba(255,123,57,.45)' : b.kind === 'sfera' ? 'rgba(177,140,255,.4)' : 'rgba(255,255,255,.35)';
        c.lineWidth = b.r * 1.1; c.beginPath(); b.trail.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y)); c.lineTo(b.x, b.y); c.stroke();
      }
      c.save(); c.translate(b.x, b.y);
      switch (b.kind) {
        case 'freccia':
          c.rotate(Math.atan2(b.vy, b.vx)); c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(-18, 0); c.lineTo(10, 0); c.stroke();
          c.strokeStyle = b.echo ? '#7ef9ff' : '#b07a45'; c.lineWidth = 3; c.stroke();
          c.beginPath(); c.moveTo(18, 0); c.lineTo(6, -7); c.lineTo(6, 7); c.closePath(); fs(c, b.echo ? '#c8fbff' : '#eef2f8', 2.5);
          c.beginPath(); c.moveTo(-12, 0); c.lineTo(-22, -7); c.lineTo(-18, 0); c.lineTo(-22, 7); c.closePath(); fs(c, b.echo ? '#2fd8ff' : '#ff5fa2', 2); break;
        case 'sfera': {
          const col = b.echo ? '#7ef9ff' : '#b18cff';
          c.fillStyle = rad(c, 0, 0, 2, b.r * 2.2, [rgba(col, 0.6), rgba(col, 0)]); c.beginPath(); c.arc(0, 0, b.r * 2.2, 0, TAU); c.fill();
          c.beginPath(); c.arc(0, 0, b.r, 0, TAU); fs(c, rad(c, -3, -3, 1, b.r, ['#ffffff', col]), 2.5, '#fff');
          sparkle(c, Math.cos(b.rot) * b.r * 1.4, Math.sin(b.rot) * b.r * 1.4, 4, '#fff'); break;
        }
        case 'shuriken':
          c.rotate(b.rot); star(c, 0, 0, b.r * 1.3, b.r * 0.45, 4, 0); fs(c, lin(c, -b.r, -b.r, b.r, b.r, [b.echo ? '#c8fbff' : '#ffffff', b.echo ? '#2fd8ff' : '#9aa5b8']), 2.5);
          c.beginPath(); c.arc(0, 0, b.r * 0.25, 0, TAU); c.fillStyle = INK; c.fill(); break;
        case 'martello':
          c.rotate(b.rot); c.fillStyle = rad(c, 0, 0, 2, b.r * 2, [b.echo ? 'rgba(126,249,255,.5)' : 'rgba(255,216,77,.55)', 'rgba(255,216,77,0)']); c.beginPath(); c.arc(0, 0, b.r * 2, 0, TAU); c.fill();
          c.scale(0.42, 0.42); c.lineWidth = 4; c.strokeStyle = INK; ITEM_SHAPES.martello(c, b.echo ? '#c8fbff' : '#f2f5fa', b.echo ? '#2fd8ff' : '#ffd84d'); break;
        case 'pozione':
          c.restore(); c.save();
          c.fillStyle = 'rgba(30,10,60,.18)'; c.beginPath(); c.ellipse(b.x, b.y + 8, 10, 4, 0, 0, TAU); c.fill();
          c.translate(b.x, b.y - b.z); c.rotate(b.t * 12); c.scale(0.3, 0.3); c.lineWidth = 4; c.strokeStyle = INK; ITEM_SHAPES.pozione(c, b.echo ? '#7ef9ff' : '#4fd18b', '#fff', t); break;
        case 'gelo':
          c.rotate(b.rot); c.fillStyle = rad(c, 0, 0, 1, b.r * 2, ['#ffffff', '#7be0ff', 'rgba(123,224,255,0)']); c.beginPath(); c.arc(0, 0, b.r * 2, 0, TAU); c.fill(); star(c, 0, 0, b.r, b.r * 0.4, 6, 0); fs(c, '#e6fbff', 2, '#3da5ff'); break;
        case 'fuoco':
          c.fillStyle = rad(c, 0, 0, 1, b.r * 2, ['#fff3a0', '#ff7b39', 'rgba(255,77,109,0)']); c.beginPath(); c.arc(0, 0, b.r * 2, 0, TAU); c.fill(); break;
        default:
          c.rotate(b.rot); c.scale(0.42, 0.42); c.lineWidth = 4; c.strokeStyle = INK; ITEM_SHAPES.ascia(c, b.echo ? '#c8fbff' : '#dfe6f0', b.echo ? '#2fd8ff' : '#8a5a2b');
      }
      c.restore();
    }
    for (const b of this.ebullets) {
      c.fillStyle = rad(c, b.x, b.y, 1, b.r * 2, ['rgba(255,77,109,.45)', 'rgba(255,77,109,0)']); c.beginPath(); c.arc(b.x, b.y, b.r * 2, 0, TAU); c.fill();
      c.beginPath(); c.arc(b.x, b.y, b.r * (1 + Math.sin(b.t * 20) * 0.08), 0, TAU); fs(c, rad(c, b.x - 3, b.y - 3, 1, b.r, ['#ffd0d8', '#ff4d6d']), 3);
    }
    // particelle
    for (const q of this.parts) {
      const k = q.t / q.life; c.globalAlpha = q.kind === 'smoke' ? (1 - k) * 0.5 : 1 - k * k;
      if (q.kind === 'trail') drawTrailParticle(c, q.cos, q.x, q.y, q.r * (1 - k * 0.5), q.t * 6, 1 - k);
      else if (q.kind === 'star') sparkle(c, q.x, q.y, q.r * 1.6 * (1 - k * 0.5), q.color);
      else if (q.kind === 'smoke') { c.fillStyle = q.color; c.beginPath(); c.arc(q.x, q.y, q.r * (1 + k * 1.5), 0, TAU); c.fill(); }
      else if (q.kind === 'conf') { c.save(); c.translate(q.x, q.y); c.rotate(q.rot); c.fillStyle = q.color; c.fillRect(-q.r, -q.r * 0.4, q.r * 2, q.r * 0.8); c.restore(); }
      else { c.fillStyle = q.color; c.beginPath(); c.arc(q.x, q.y, q.r, 0, TAU); c.fill(); }
    }
    c.globalAlpha = 1;
    // fulmini a catena dei pet
    for (const bo of this.bolts) {
      c.save(); c.globalAlpha = 1 - bo.t / 0.25; c.lineCap = 'round';
      for (const [w, col] of [[9, 'rgba(92,200,255,.45)'], [4, '#ffffff']]) {
        c.beginPath(); c.moveTo(bo.x1, bo.y1);
        for (let k = 1; k < 6; k++) { const f = k / 6; c.lineTo(bo.x1 + (bo.x2 - bo.x1) * f + rand(-12, 12), bo.y1 + (bo.y2 - bo.y1) * f + rand(-12, 12)); }
        c.lineTo(bo.x2, bo.y2); c.lineWidth = w; c.strokeStyle = col; c.stroke();
      }
      c.restore();
    }
    // particelle ambientali
    for (const a of this.amb) { c.globalAlpha = 0.35 + Math.sin(t * 2 + a.ph) * 0.25; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(a.x, a.y, a.s, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
    // oggetti trovati nei forzieri
    for (const pp of this.pops) {
      const k = pp.t / 1.8, y = pp.y - easeOutBack(Math.min(1, pp.t * 2)) * 60 - k * 20;
      c.save(); c.globalAlpha = k > 0.8 ? (1 - k) * 5 : 1;
      c.fillStyle = rad(c, pp.x, y, 4, 60, [rgba(RARITA[pp.it.rarita], 0.6), rgba(RARITA[pp.it.rarita], 0)]); c.beginPath(); c.arc(pp.x, y, 60, 0, TAU); c.fill();
      drawItem(c, pp.it, pp.x, y, 70 * Math.min(1, pp.t * 3), t); c.restore();
    }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const tx2 of this.texts) {
      if (tx2.t < 0) continue;
      const life = tx2.long ? 1.8 : 0.9, k = tx2.t / life; c.globalAlpha = 1 - k * k;
      const sc = tx2.pop ? 1 + Math.max(0, 0.15 - tx2.t) * 4 : 1;
      c.font = `700 ${(tx2.big ? 28 : 19) * sc}px Fredoka, system-ui, sans-serif`;
      c.strokeStyle = INK; c.lineWidth = 6; c.strokeText(tx2.text, tx2.x, tx2.y - k * 40); c.fillStyle = tx2.color; c.fillText(tx2.text, tx2.x, tx2.y - k * 40);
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
      c.fillStyle = 'rgba(255,255,255,.22)'; c.strokeStyle = 'rgba(43,33,64,.5)'; c.lineWidth = 3;
      c.beginPath(); c.arc(this.joy.sx, this.joy.sy, 56, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath(); c.arc(this.joy.sx + Math.cos(a) * l, this.joy.sy + Math.sin(a) * l, 26, 0, TAU); c.fill(); c.stroke();
    }
    if (this.banner) {
      const k = this.banner.t, s = k > 2.0 ? 1 + (k - 2.0) * 2 : 1, a = Math.min(1, k * 2);
      c.save(); c.globalAlpha = a; c.translate(vw / 2, vh * 0.32); c.scale(s, s);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      const fsz = Math.min(64, vw / 9);
      c.font = `700 ${fsz}px Fredoka, system-ui, sans-serif`; c.lineWidth = 12; c.strokeStyle = INK; c.strokeText(this.banner.text, 0, 0);
      c.fillStyle = lin(c, 0, -fsz / 2, 0, fsz / 2, ['#fff3a0', '#ffd84d', '#ff9f45']); c.fillText(this.banner.text, 0, 0);
      if (this.banner.sub) { c.font = `600 ${fsz * 0.34}px Fredoka, system-ui, sans-serif`; c.lineWidth = 6; c.strokeText(this.banner.sub, 0, fsz * 0.8); c.fillStyle = '#fff'; c.fillText(this.banner.sub, 0, fsz * 0.8); }
      c.restore();
    }
    if (this.state === 'ended') {
      c.fillStyle = 'rgba(43,33,64,.25)'; c.fillRect(0, 0, vw, vh);
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.min(84, vw / 7)}px Fredoka, system-ui, sans-serif`;
      c.lineWidth = 12; c.strokeStyle = INK; const txt = this.won ? 'VITTORIA!' : 'K.O.!';
      c.strokeText(txt, vw / 2, vh / 2); c.fillStyle = this.won ? '#3ddbb0' : '#ff4d6d'; c.fillText(txt, vw / 2, vh / 2);
    }
  }
}
