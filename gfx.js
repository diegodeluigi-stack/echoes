/* =========================================================
   ECHOES · Grafica procedurale (tutto disegnato via codice)
   Eroi, armi e armature, cappelli, monete, gemme, cuori,
   forzieri, uova e pet animati.
   ========================================================= */
'use strict';

const TAU = Math.PI * 2;
const INK = '#2b2140';
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function shade(hex, amt) {
  if (!hex || hex[0] !== '#') return hex;
  const n = parseInt(hex.slice(1), 16);
  const t = (c) => amt > 0 ? c + (255 - c) * amt / 100 : c * (1 + amt / 100);
  return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(c => clamp(Math.round(t(c)), 0, 255).toString(16).padStart(2, '0')).join('');
}
function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function lin(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
function rad(c, x, y, r0, r1, stops) { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
function rr(c, x, y, w, h, r) {
  c.beginPath();
  if (c.roundRect) { c.roundRect(x, y, w, h, r); return; }
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function fs(c, fill, lw = 4, stroke = INK) { c.fillStyle = fill; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = stroke; c.stroke(); } }
function star(c, x, y, r1, r2, n = 5, rot = -Math.PI / 2) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) { const r = i % 2 ? r2 : r1, a = rot + i * Math.PI / n; c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
  c.closePath();
}
function sparkle(c, x, y, s, color = '#fff', a = 1) {
  c.save(); c.globalAlpha *= a; c.fillStyle = color; c.beginPath();
  c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s); c.fill(); c.restore();
}
function heartPath(c, x, y, r) {
  c.beginPath(); c.moveTo(x, y + r * 0.9);
  c.bezierCurveTo(x - r * 1.3, y + r * 0.1, x - r * 0.9, y - r * 1.1, x, y - r * 0.35);
  c.bezierCurveTo(x + r * 0.9, y - r * 1.1, x + r * 1.3, y + r * 0.1, x, y + r * 0.9); c.closePath();
}

/* ---------------- monete, gemme, cuori ---------------- */
function drawCoin(c, x, y, r, t = 0, phase = 0) {
  const s = Math.cos(t * 4.5 + phase), w = Math.max(0.14, Math.abs(s));
  c.save(); c.translate(x, y);
  const off = (1 - w) * r * 0.22 * (s >= 0 ? 1 : -1);
  c.beginPath(); c.ellipse(off, 0, r * w, r, 0, 0, TAU); fs(c, '#c98a00', Math.max(1.5, r * 0.16));
  c.beginPath(); c.ellipse(0, 0, r * w, r, 0, 0, TAU); fs(c, lin(c, -r, -r, r, r, ['#fff4a8', '#ffd23f', '#f0a500']), Math.max(1.5, r * 0.16));
  if (w > 0.3) {
    c.scale(w, 1);
    c.beginPath(); c.arc(0, 0, r * 0.68, 0, TAU); c.lineWidth = r * 0.1; c.strokeStyle = '#e09400'; c.stroke();
    star(c, 0, 0, r * 0.42, r * 0.18); c.fillStyle = '#fff0a0'; c.fill(); c.lineWidth = r * 0.08; c.strokeStyle = '#d98a00'; c.stroke();
    c.globalAlpha *= 0.8; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(-r * 0.4, -r * 0.45, r * 0.18, r * 0.09, -0.7, 0, TAU); c.fill();
  }
  c.restore();
}
function drawGem(c, x, y, r, color = '#4fe3ff', t = 0) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 3) * 0.15);
  c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.8, -r * 0.25); c.lineTo(0, r); c.lineTo(-r * 0.8, -r * 0.25); c.closePath();
  fs(c, lin(c, -r, -r, r, r, [shade(color, 60), color, shade(color, -35)]), Math.max(1.5, r * 0.2));
  c.beginPath(); c.moveTo(-r * 0.8, -r * 0.25); c.lineTo(r * 0.8, -r * 0.25); c.moveTo(-r * 0.3, -r * 0.25); c.lineTo(0, r); c.lineTo(r * 0.3, -r * 0.25);
  c.lineWidth = Math.max(1, r * 0.08); c.strokeStyle = rgba('#ffffff', 0.6); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.moveTo(0, -r * 0.85); c.lineTo(-r * 0.45, -r * 0.3); c.lineTo(-r * 0.1, -r * 0.3); c.closePath(); c.fill();
  c.restore();
}
function drawHeart(c, x, y, r, color = '#ff4d6d') {
  heartPath(c, x, y, r); fs(c, lin(c, x, y - r, x, y + r, [shade(color, 35), color, shade(color, -20)]), Math.max(2, r * 0.2));
  c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(x - r * 0.45, y - r * 0.35, r * 0.2, r * 0.12, -0.6, 0, TAU); c.fill();
}

/* ---------------- icone oggetti (spazio 100x100 centrato) ---------------- */
const RAR_COL = { comune: '#9aa5b8', raro: '#3da5ff', epico: '#b05cff', leggendario: '#ffb400' };
const ITEM_SHAPES = {
  spada(c, a, b, t = 0, len = 1) {
    len = (typeof len === 'number' && len > 0.3 && len <= 1.2) ? len : 1;
    c.rotate(-Math.PI / 4);
    c.beginPath(); c.moveTo(0, -46 * len); c.lineTo(9, -36 * len); c.lineTo(9, 12); c.lineTo(-9, 12); c.lineTo(-9, -36 * len); c.closePath();
    fs(c, lin(c, -9, 0, 9, 0, [shade(a, 55), a, shade(a, -30)]));
    c.beginPath(); c.moveTo(0, -34 * len); c.lineTo(0, 8); c.lineWidth = 2.5; c.strokeStyle = shade(a, -35); c.stroke();
    rr(c, -21, 11, 42, 10, 5); fs(c, lin(c, 0, 11, 0, 21, [shade(b, 40), b]));
    rr(c, -5.5, 21, 11, 19, 3); fs(c, shade(b, -40));
    c.beginPath(); c.arc(0, 44, 7, 0, TAU); fs(c, b);
  },
  pugnale(c, a, b, t = 0) { c.translate(0, 8); ITEM_SHAPES.spada(c, a, b, t, 0.62); },
  arco(c, a, b) {
    c.rotate(-Math.PI / 4);
    c.beginPath(); c.moveTo(-8, -44); c.quadraticCurveTo(40, 0, -8, 44); c.lineWidth = 13; c.strokeStyle = INK; c.lineCap = 'round'; c.stroke();
    c.lineWidth = 7; c.strokeStyle = a; c.stroke(); c.lineWidth = 2; c.strokeStyle = shade(a, 40); c.stroke();
    c.beginPath(); c.moveTo(-8, -44); c.lineTo(-8, 44); c.lineWidth = 2.5; c.strokeStyle = '#fff'; c.stroke();
    c.beginPath(); c.moveTo(-42, 0); c.lineTo(30, 0); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3.5; c.strokeStyle = '#a0703c'; c.stroke();
    c.beginPath(); c.moveTo(44, 0); c.lineTo(28, -8); c.lineTo(28, 8); c.closePath(); fs(c, '#e6ecf5', 3);
    c.beginPath(); c.moveTo(-44, 0); c.lineTo(-34, -9); c.lineTo(-30, 0); c.lineTo(-34, 9); c.closePath(); fs(c, b, 3);
    rr(c, 12, -9, 10, 18, 4); fs(c, b, 3);
  },
  ascia(c, a, b) {
    c.rotate(-Math.PI / 4);
    rr(c, -5, -40, 10, 86, 5); fs(c, lin(c, -5, 0, 5, 0, ['#c08850', '#8a5a2b']));
    c.beginPath(); c.moveTo(3, -36); c.lineTo(22, -40); c.quadraticCurveTo(48, -18, 38, 10); c.lineTo(20, 0); c.lineTo(3, -4); c.closePath();
    fs(c, lin(c, 0, -40, 40, 10, [shade(a, 60), a, shade(a, -30)]));
    c.beginPath(); c.moveTo(25, -36); c.quadraticCurveTo(44, -18, 36, 4); c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.8)'; c.stroke();
    rr(c, -8, -34, 16, 30, 4); fs(c, b, 3);
  },
  bastone(c, a, b, t = 0) {
    c.rotate(-Math.PI / 4);
    rr(c, -5, -26, 10, 72, 5); fs(c, lin(c, -5, 0, 5, 0, ['#b98a5a', '#7a4f2b']));
    c.beginPath(); c.moveTo(-5, -24); c.quadraticCurveTo(-20, -40, -6, -54); c.moveTo(5, -24); c.quadraticCurveTo(20, -40, 6, -54); c.lineWidth = 6; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3; c.strokeStyle = b; c.stroke();
    c.beginPath(); c.arc(0, -40, 14, 0, TAU); fs(c, rad(c, -4, -44, 1, 16, ['#ffffff', a, shade(a, -30)]), 3.5);
    sparkle(c, 0, -40, 9 + Math.sin(t * 6) * 3, '#fff');
    rr(c, -7, -16, 14, 6, 3); fs(c, b, 2.5); rr(c, -7, 24, 14, 6, 3); fs(c, b, 2.5);
  },
  martello(c, a, b) {
    c.rotate(-Math.PI / 4);
    rr(c, -5.5, -8, 11, 54, 5); fs(c, lin(c, -5, 0, 5, 0, ['#c08850', '#7a4f2b']));
    rr(c, -32, -40, 64, 32, 9); fs(c, lin(c, 0, -40, 0, -8, [shade(a, 50), a, shade(a, -30)]));
    rr(c, -32, -40, 10, 32, 4); fs(c, b, 3); rr(c, 22, -40, 10, 32, 4); fs(c, b, 3);
    c.beginPath(); c.moveTo(3, -36); c.lineTo(-7, -23); c.lineTo(1, -23); c.lineTo(-3, -11); c.lineTo(9, -27); c.lineTo(1, -27); c.closePath(); fs(c, b, 2);
  },
  pozione(c, a, b, t = 0) {
    c.rotate(-0.25);
    rr(c, -9, -44, 18, 10, 4); fs(c, '#c08850', 3);
    c.beginPath(); c.moveTo(-8, -34); c.lineTo(-8, -18); c.quadraticCurveTo(-34, -6, -30, 18); c.quadraticCurveTo(-24, 42, 0, 42); c.quadraticCurveTo(24, 42, 30, 18); c.quadraticCurveTo(34, -6, 8, -18); c.lineTo(8, -34); c.closePath();
    fs(c, 'rgba(230,248,255,.85)');
    c.save(); c.clip(); c.beginPath(); c.rect(-40, 2 + Math.sin(t * 3) * 2, 80, 50); c.fillStyle = a; c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)'; [[-12, 20, 4], [6, 28, 3], [10, 12, 2.5]].forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y - ((t * 20 + x) % 20), r, 0, TAU); c.fill(); }); c.restore();
    c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.ellipse(-16, 6, 4, 10, 0.3, 0, TAU); c.fill();
  },
  corazza(c, a, b) {
    c.beginPath(); c.moveTo(-36, -28); c.lineTo(-15, -38); c.quadraticCurveTo(0, -26, 15, -38); c.lineTo(36, -28); c.lineTo(32, -4); c.lineTo(25, -6);
    c.lineTo(27, 34); c.quadraticCurveTo(0, 46, -27, 34); c.lineTo(-25, -6); c.lineTo(-32, -4); c.closePath();
    fs(c, lin(c, -30, -40, 30, 40, [shade(a, 50), a, shade(a, -35)]));
    c.beginPath(); c.moveTo(-18, -14); c.quadraticCurveTo(-8, 2, 0, -12); c.quadraticCurveTo(8, 2, 18, -14); c.lineWidth = 3; c.strokeStyle = shade(a, -40); c.stroke();
    rr(c, -26, 16, 52, 9, 4); fs(c, b, 3);
    c.beginPath(); c.arc(0, 20, 6, 0, TAU); fs(c, '#ffd84d', 2.5);
    c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-16, -22, 9, 4, -0.4, 0, TAU); c.fill();
  },
  scudo(c, a, b) {
    c.beginPath(); c.moveTo(-34, -38); c.lineTo(34, -38); c.lineTo(34, 0); c.quadraticCurveTo(32, 30, 0, 46); c.quadraticCurveTo(-32, 30, -34, 0); c.closePath();
    fs(c, lin(c, -34, -38, 34, 40, [shade(a, 50), a, shade(a, -30)]));
    c.beginPath(); c.moveTo(-26, -30); c.lineTo(26, -30); c.lineTo(26, 0); c.quadraticCurveTo(24, 24, 0, 37); c.quadraticCurveTo(-24, 24, -26, 0); c.closePath(); c.lineWidth = 3; c.strokeStyle = shade(a, -35); c.stroke();
    rr(c, -6, -26, 12, 52, 3); fs(c, b, 2.5); rr(c, -21, -8, 42, 12, 3); fs(c, b, 2.5);
  },
  mantello(c, a, b, t = 0) {
    const w = Math.sin(t * 3) * 3;
    c.beginPath(); c.moveTo(-14, -38); c.lineTo(14, -38); c.lineTo(36 + w, 30); c.quadraticCurveTo(24, 42 + w, 12, 34); c.quadraticCurveTo(0, 44 - w, -12, 34); c.quadraticCurveTo(-24, 42 + w, -36 - w, 30); c.closePath();
    fs(c, lin(c, -30, -30, 30, 40, [shade(a, 35), a, shade(a, -35)]));
    c.beginPath(); c.moveTo(-6, -30); c.lineTo(-16, 32); c.moveTo(6, -30); c.lineTo(16, 32); c.lineWidth = 3; c.strokeStyle = shade(a, -45); c.stroke();
    c.beginPath(); c.arc(0, -36, 8, 0, TAU); fs(c, b, 3);
  },
  amuleto(c, a, b) {
    c.beginPath(); c.moveTo(-26, -42); c.quadraticCurveTo(-18, -8, 0, 0); c.quadraticCurveTo(18, -8, 26, -42); c.setLineDash([5, 4]); c.lineWidth = 4; c.strokeStyle = b; c.stroke(); c.setLineDash([]);
    c.beginPath(); c.arc(0, 18, 21, 0, TAU); fs(c, rad(c, -6, 12, 2, 24, [shade(a, 60), a, shade(a, -30)]));
    c.fillStyle = 'rgba(255,255,255,.85)';
    [[0, -8], [8, 0], [0, 8], [-8, 0]].forEach(([dx, dy]) => { c.beginPath(); c.arc(dx * 0.9, 18 + dy * 0.9, 6, 0, TAU); c.fill(); });
    c.beginPath(); c.arc(0, 0, 6, 0, TAU); fs(c, b, 3);
  },
  stivali(c, a, b) {
    c.beginPath(); c.moveTo(-20, -34); c.lineTo(6, -34); c.lineTo(8, 4); c.quadraticCurveTo(38, 6, 38, 26); c.lineTo(38, 34); c.lineTo(-22, 34); c.closePath();
    fs(c, lin(c, -20, -34, 30, 34, [shade(a, 40), a, shade(a, -30)]));
    rr(c, -25, -42, 36, 13, 6); fs(c, b, 3); rr(c, -24, 30, 64, 9, 4); fs(c, shade(a, -50), 3);
    c.beginPath(); c.moveTo(-22, -12); c.quadraticCurveTo(-46, -26, -40, -2); c.quadraticCurveTo(-48, 2, -34, 10); c.lineTo(-22, 6); c.closePath(); fs(c, '#ffffff', 3);
  },
  calamita(c, a, b) {
    c.beginPath(); c.moveTo(-22, -36); c.lineTo(-22, 4); c.arc(0, 4, 22, Math.PI, 0, true); c.lineTo(22, -36);
    c.lineCap = 'butt'; c.lineWidth = 26; c.strokeStyle = INK; c.stroke(); c.lineWidth = 18; c.strokeStyle = a; c.stroke();
    c.lineWidth = 5; c.strokeStyle = shade(a, 40); c.beginPath(); c.arc(0, 4, 18, Math.PI * 0.95, Math.PI * 0.6, true); c.stroke();
    rr(c, -35, -46, 26, 14, 3); fs(c, b, 3); rr(c, 9, -46, 26, 14, 3); fs(c, b, 3);
  },
  anello(c, a, b) {
    c.beginPath(); c.ellipse(0, 12, 28, 23, 0, 0, TAU); c.lineWidth = 15; c.strokeStyle = INK; c.stroke(); c.lineWidth = 9; c.strokeStyle = a; c.stroke();
    c.lineWidth = 3; c.strokeStyle = shade(a, 50); c.beginPath(); c.ellipse(0, 12, 28, 23, 0, Math.PI * 1.1, Math.PI * 1.5); c.stroke();
    c.beginPath(); c.moveTo(0, -38); c.lineTo(16, -20); c.lineTo(0, -4); c.lineTo(-16, -20); c.closePath(); fs(c, lin(c, -16, -38, 16, -4, [shade(b, 60), b, shade(b, -30)]), 3.5);
    c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.moveTo(0, -33); c.lineTo(-8, -21); c.lineTo(-2, -21); c.closePath(); c.fill();
  },
  clessidra(c, a, b, t = 0) {
    c.beginPath(); c.moveTo(-19, -33); c.lineTo(19, -33); c.quadraticCurveTo(19, -6, 3, 0); c.quadraticCurveTo(19, 6, 19, 33); c.lineTo(-19, 33); c.quadraticCurveTo(-19, 6, -3, 0); c.quadraticCurveTo(-19, -6, -19, -33); c.closePath();
    fs(c, 'rgba(225,245,255,.9)', 3.5);
    const k = (t * 0.15) % 1;
    c.save(); c.clip(); c.fillStyle = b;
    c.beginPath(); c.moveTo(-19, -33 + 30 * k); c.lineTo(19, -33 + 30 * k); c.lineTo(0, 0); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-19, 33); c.lineTo(19, 33); c.lineTo(0, 33 - 26 * k); c.closePath(); c.fill();
    c.fillRect(-1.2, 0, 2.4, 33); c.restore();
    rr(c, -27, -43, 54, 11, 5); fs(c, a, 3); rr(c, -27, 32, 54, 11, 5); fs(c, a, 3);
    c.beginPath(); c.moveTo(-23, -32); c.lineTo(-23, 32); c.moveTo(23, -32); c.lineTo(23, 32); c.lineWidth = 4; c.strokeStyle = shade(a, -30); c.stroke();
  },
  piuma(c, a, b) {
    c.rotate(-Math.PI / 4);
    c.beginPath(); c.moveTo(0, -48); c.quadraticCurveTo(26, -18, 7, 30); c.lineTo(0, 34); c.lineTo(-7, 30); c.quadraticCurveTo(-26, -18, 0, -48); c.closePath();
    fs(c, lin(c, 0, -48, 0, 34, [b, a, shade(a, -25)]));
    c.beginPath(); c.moveTo(0, -44); c.lineTo(0, 48); c.lineWidth = 3; c.strokeStyle = shade(a, -45); c.stroke();
    c.lineWidth = 2; c.strokeStyle = rgba('#ffffff', 0.6);
    for (let i = 0; i < 6; i++) { const y = -32 + i * 10; c.beginPath(); c.moveTo(0, y); c.lineTo(12 - i, y - 8); c.moveTo(0, y); c.lineTo(-12 + i, y - 8); c.stroke(); }
  },
};
const HEAD_ITEM = new Set(['cappuccio', 'elmo', 'alato', 'corona']);

function drawItem(c, it, x, y, size, t = 0, glow = true) {
  if (!it) return;
  c.save(); c.translate(x, y); c.scale(size / 100, size / 100);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const rc = RAR_COL[it.rarita];
  if (glow && (it.rarita === 'epico' || it.rarita === 'leggendario')) {
    c.fillStyle = rad(c, 0, 0, 5, 58, [rgba(rc, 0.55), rgba(rc, 0)]); c.beginPath(); c.arc(0, 0, 58, 0, TAU); c.fill();
    if (it.rarita === 'leggendario') for (let i = 0; i < 3; i++) { const a = t * 1.5 + i * TAU / 3; sparkle(c, Math.cos(a) * 40, Math.sin(a) * 40, 7 + Math.sin(t * 5 + i) * 2, '#fff7c2'); }
  }
  if (it.livello >= 6) { const k = 0.5 + Math.sin(t * 4) * 0.15; c.fillStyle = rad(c, 0, 0, 10, 62, [rgba('#ff7b39', k), rgba('#ff7b39', 0)]); c.beginPath(); c.arc(0, 0, 62, 0, TAU); c.fill(); }
  c.lineWidth = 4; c.strokeStyle = INK;
  if (HEAD_ITEM.has(it.forma)) { c.translate(0, 36); drawHeadwear(c, 42, it.forma, it.colore, it.colore2, INK, t); }
  else (ITEM_SHAPES[it.forma] || ITEM_SHAPES.spada)(c, it.colore, it.colore2, t);
  c.restore();
}

/* ---------------- copricapi (classe, elmi, cosmetici) ---------------- */
function drawHeadwear(c, r, forma, a, b, ink = INK, t = 0) {
  c.save(); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = ink; c.lineWidth = r * 0.1;
  switch (forma) {
    case 'wizard':
      c.beginPath(); c.moveTo(-r * 0.9, -r * 0.6); c.quadraticCurveTo(0, -r * 0.36, r * 0.9, -r * 0.6); c.quadraticCurveTo(r * 0.5, -r * 1.1, r * 0.55 + Math.sin(t * 2) * r * 0.08, -r * 1.85); c.quadraticCurveTo(-r * 0.2, -r * 1.2, -r * 0.9, -r * 0.6); c.closePath();
      fs(c, lin(c, 0, -r * 1.8, 0, -r * 0.5, [shade(a, 25), a]), r * 0.1);
      star(c, r * 0.05, -r * 0.95, r * 0.2, r * 0.09); fs(c, b, r * 0.05); break;
    case 'helmet':
      c.beginPath(); c.arc(0, -r * 0.16, r * 1.0, Math.PI * 1.08, Math.PI * 1.92); c.closePath(); fs(c, lin(c, 0, -r, 0, -r * 0.3, [shade(a, 40), a, shade(a, -15)]), r * 0.1);
      c.beginPath(); c.moveTo(0, -r * 1.15); c.lineTo(0, -r * 0.55); c.lineWidth = r * 0.08; c.strokeStyle = shade(a, -30); c.stroke();
      c.beginPath(); c.ellipse(0, -r * 1.3, r * 0.17, r * 0.36, Math.sin(t * 4) * 0.12, 0, TAU); fs(c, b, r * 0.08); break;
    case 'cap':
      c.beginPath(); c.moveTo(-r * 0.98, -r * 0.42); c.quadraticCurveTo(0, -r * 1.6, r * 0.98, -r * 0.42); c.quadraticCurveTo(0, -r * 0.75, -r * 0.98, -r * 0.42); fs(c, a, r * 0.1);
      c.beginPath(); c.ellipse(r * 0.6, -r * 1.05, r * 0.12, r * 0.48, 0.7 + Math.sin(t * 3) * 0.1, 0, TAU); fs(c, b, r * 0.07); break;
    case 'ninja': {
      rr(c, -r * 0.98, -r * 0.72, r * 1.96, r * 0.3, r * 0.1); fs(c, a, r * 0.08);
      const sw = Math.sin(t * 6) * r * 0.15;
      c.beginPath(); c.moveTo(r * 0.85, -r * 0.6); c.quadraticCurveTo(r * 1.3, -r * 0.7 + sw, r * 1.55, -r * 0.35 + sw); c.lineTo(r * 1.4, -r * 0.25 + sw); c.quadraticCurveTo(r * 1.2, -r * 0.45, r * 0.85, -r * 0.45); fs(c, a, r * 0.07);
      c.beginPath(); c.arc(r * 0.9, -r * 0.57, r * 0.1, 0, TAU); fs(c, shade(a, -20), r * 0.06); break;
    }
    case 'paladin':
      c.beginPath(); c.arc(0, 0, r * 0.97, Math.PI * 1.16, Math.PI * 1.84); c.lineWidth = r * 0.34; c.strokeStyle = ink; c.stroke(); c.lineWidth = r * 0.2; c.strokeStyle = a; c.stroke();
      c.beginPath(); c.moveTo(0, -r * 1.25); c.lineTo(r * 0.16, -r * 1.02); c.lineTo(0, -r * 0.8); c.lineTo(-r * 0.16, -r * 1.02); c.closePath(); fs(c, b, r * 0.07);
      c.beginPath(); c.ellipse(-r * 0.25, -r * 1.25, r * 0.12, r * 0.32, -0.5 + Math.sin(t * 4) * 0.1, 0, TAU); fs(c, '#ffffff', r * 0.06); break;
    case 'goggles':
      c.fillStyle = '#6b4f3a';
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(i * r * 0.28, -r * 1.0, r * 0.16, r * 0.3, i * 0.4, 0, TAU); fs(c, '#7a5a40', r * 0.06); }
      rr(c, -r * 0.98, -r * 0.7, r * 1.96, r * 0.16, r * 0.08); fs(c, '#5a4636', r * 0.05);
      for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * 0.32, -r * 0.66, r * 0.24, 0, TAU); fs(c, '#c9a24b', r * 0.07); c.beginPath(); c.arc(s * r * 0.32, -r * 0.66, r * 0.15, 0, TAU); fs(c, rad(c, s * r * 0.36, -r * 0.7, 1, r * 0.16, ['#e0fbff', a]), r * 0.04); }
      break;
    case 'cappuccio':
      c.beginPath(); c.moveTo(-r * 1.08, r * 0.1); c.quadraticCurveTo(-r * 1.15, -r * 1.2, r * 0.1, -r * 1.42); c.quadraticCurveTo(r * 1.15, -r * 1.1, r * 1.08, r * 0.1);
      c.quadraticCurveTo(r * 0.9, -r * 0.55, 0, -r * 0.6); c.quadraticCurveTo(-r * 0.9, -r * 0.55, -r * 1.08, r * 0.1); c.closePath(); fs(c, lin(c, 0, -r * 1.4, 0, 0, [shade(a, 25), a, shade(a, -25)]), r * 0.1);
      c.beginPath(); c.moveTo(-r * 0.3, -r * 1.2); c.quadraticCurveTo(-r * 0.1, -r * 0.9, -r * 0.4, -r * 0.65); c.lineWidth = r * 0.05; c.strokeStyle = shade(a, -40); c.stroke(); break;
    case 'elmo':
      c.beginPath(); c.ellipse(0, -r * 1.35, r * 0.2, r * 0.42, Math.sin(t * 4) * 0.15, 0, TAU); fs(c, b, r * 0.08);
      c.beginPath(); c.arc(0, -r * 0.05, r * 1.06, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); fs(c, lin(c, -r, -r, r, 0, [shade(a, 55), a, shade(a, -30)]), r * 0.1);
      rr(c, -r * 0.9, -r * 0.45, r * 1.8, r * 0.14, r * 0.07); fs(c, shade(a, -40), r * 0.05);
      c.fillStyle = shade(a, -30); [-0.6, 0, 0.6].forEach(k => { c.beginPath(); c.arc(k * r, -r * 0.75, r * 0.06, 0, TAU); c.fill(); }); break;
    case 'alato':
      for (const s of [-1, 1]) {
        c.save(); c.translate(s * r * 0.95, -r * 0.6); c.rotate(s * (-0.3 + Math.sin(t * 5) * 0.12)); c.scale(s, 1);
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * 0.5, -r * 0.9, r * 0.9, -r * 0.8); c.quadraticCurveTo(r * 0.6, -r * 0.5, r * 0.75, -r * 0.35); c.quadraticCurveTo(r * 0.45, -r * 0.25, r * 0.55, -r * 0.05); c.quadraticCurveTo(r * 0.3, 0, 0, 0.1); fs(c, '#ffffff', r * 0.07); c.restore();
      }
      c.beginPath(); c.arc(0, -r * 0.05, r * 1.04, Math.PI * 1.03, Math.PI * 1.97); c.closePath(); fs(c, lin(c, -r, -r, r, 0, [shade(a, 50), a, shade(a, -25)]), r * 0.1);
      c.beginPath(); c.moveTo(0, -r * 1.05); c.lineTo(r * 0.15, -r * 0.8); c.lineTo(0, -r * 0.55); c.lineTo(-r * 0.15, -r * 0.8); c.closePath(); fs(c, b, r * 0.05); break;
    case 'corona':
      c.beginPath(); c.moveTo(-r * 0.72, -r * 0.55); c.lineTo(-r * 0.8, -r * 1.3); c.lineTo(-r * 0.4, -r * 0.95); c.lineTo(0, -r * 1.48); c.lineTo(r * 0.4, -r * 0.95); c.lineTo(r * 0.8, -r * 1.3); c.lineTo(r * 0.72, -r * 0.55); c.quadraticCurveTo(0, -r * 0.4, -r * 0.72, -r * 0.55); c.closePath();
      fs(c, lin(c, 0, -r * 1.5, 0, -r * 0.5, ['#fff3a0', a, shade(a, -25)]), r * 0.09);
      [[-0.8, -1.3], [0, -1.48], [0.8, -1.3]].forEach(([x, y]) => { c.beginPath(); c.arc(x * r, y * r, r * 0.1, 0, TAU); fs(c, b, r * 0.04); });
      c.beginPath(); c.arc(0, -r * 0.72, r * 0.12, 0, TAU); fs(c, b, r * 0.05);
      sparkle(c, r * 0.45, -r * 1.15, r * 0.12 * (1 + Math.sin(t * 6)), '#fff'); break;
    case 'fiocco':
      c.save(); c.translate(r * 0.45, -r * 0.9); c.rotate(0.3 + Math.sin(t * 3) * 0.08);
      for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * 0.32, 0, r * 0.32, r * 0.2, s * 0.3, 0, TAU); fs(c, a, r * 0.07); }
      c.beginPath(); c.arc(0, 0, r * 0.13, 0, TAU); fs(c, shade(a, -15), r * 0.06); c.restore(); break;
    case 'gatto':
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(s * r * 0.2, -r * 0.9); c.lineTo(s * r * 0.62, -r * 1.55 + Math.sin(t * 5 + s) * r * 0.05); c.lineTo(s * r * 0.88, -r * 0.6); c.closePath(); fs(c, a, r * 0.09);
        c.beginPath(); c.moveTo(s * r * 0.38, -r * 0.88); c.lineTo(s * r * 0.6, -r * 1.3); c.lineTo(s * r * 0.75, -r * 0.75); c.closePath(); c.fillStyle = '#ffb3c8'; c.fill();
      } break;
    case 'pirata':
      c.beginPath(); c.moveTo(-r * 1.25, -r * 0.55); c.quadraticCurveTo(-r * 0.9, -r * 1.65, 0, -r * 1.35); c.quadraticCurveTo(r * 0.9, -r * 1.65, r * 1.25, -r * 0.55); c.quadraticCurveTo(0, -r * 0.9, -r * 1.25, -r * 0.55); c.closePath(); fs(c, lin(c, 0, -r * 1.6, 0, -r * 0.5, ['#4a3d66', a]), r * 0.1);
      c.beginPath(); c.arc(0, -r * 1.02, r * 0.15, 0, TAU); c.fillStyle = '#fff'; c.fill();
      c.lineWidth = r * 0.05; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(-r * 0.2, -r * 0.8); c.lineTo(r * 0.2, -r * 0.7); c.moveTo(r * 0.2, -r * 0.8); c.lineTo(-r * 0.2, -r * 0.7); c.stroke();
      c.beginPath(); c.moveTo(-r * 1.1, -r * 0.62); c.quadraticCurveTo(0, -r * 0.95, r * 1.1, -r * 0.62); c.lineWidth = r * 0.06; c.strokeStyle = '#ffd84d'; c.stroke(); break;
    case 'cilindro':
      c.beginPath(); c.ellipse(0, -r * 0.78, r * 0.95, r * 0.2, 0, 0, TAU); fs(c, a, r * 0.09);
      rr(c, -r * 0.58, -r * 1.75, r * 1.16, r * 1.0, r * 0.1); fs(c, lin(c, -r * 0.6, 0, r * 0.6, 0, ['#4a3d66', a, '#1a1428']), r * 0.09);
      rr(c, -r * 0.58, -r * 1.05, r * 1.16, r * 0.2, r * 0.04); fs(c, b, r * 0.06); break;
    case 'chef':
      rr(c, -r * 0.62, -r * 1.05, r * 1.24, r * 0.42, r * 0.1); fs(c, '#ffffff', r * 0.08);
      [[-0.45, -1.35, 0.38], [0.45, -1.35, 0.38], [0, -1.55, 0.45]].forEach(([x, y, s]) => { c.beginPath(); c.arc(x * r, y * r, s * r, 0, TAU); fs(c, '#ffffff', r * 0.08); });
      rr(c, -r * 0.62, -r * 1.05, r * 1.24, r * 0.42, r * 0.1); c.fillStyle = '#ffffff'; c.fill(); break;
    case 'fiori':
      for (let i = 0; i < 7; i++) {
        const ang = Math.PI * (1.12 + i * 0.76 / 6), x = Math.cos(ang) * r * 0.98, y = Math.sin(ang) * r * 0.98 - r * 0.05;
        const col = ['#ff7eb6', '#ffd84d', '#ffffff', '#b18cff'][i % 4];
        for (let k = 0; k < 5; k++) { const pa = k / 5 * TAU + t; c.beginPath(); c.arc(x + Math.cos(pa) * r * 0.11, y + Math.sin(pa) * r * 0.11, r * 0.1, 0, TAU); c.fillStyle = col; c.fill(); }
        c.beginPath(); c.arc(x, y, r * 0.07, 0, TAU); c.fillStyle = '#ff9f45'; c.fill();
      } break;
    case 'aureola': {
      const y = -r * 1.4 + Math.sin(t * 3) * r * 0.08;
      c.beginPath(); c.ellipse(0, y, r * 0.65, r * 0.18, 0, 0, TAU); c.lineWidth = r * 0.22; c.strokeStyle = rgba('#ffd84d', 0.35); c.stroke();
      c.lineWidth = r * 0.12; c.strokeStyle = a; c.stroke(); break;
    }
    case 'corna':
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * r * 0.3, -r * 0.88); c.quadraticCurveTo(s * r * 0.5, -r * 1.45, s * r * 0.92, -r * 1.5); c.quadraticCurveTo(s * r * 0.62, -r * 1.1, s * r * 0.72, -r * 0.7); c.closePath(); fs(c, lin(c, 0, -r * 1.5, 0, -r * 0.7, [shade(a, 30), a]), r * 0.08); } break;
    case 'cosmico':
      c.beginPath(); c.moveTo(-r * 0.95, -r * 0.6); c.quadraticCurveTo(0, -r * 0.3, r * 0.95, -r * 0.6); c.quadraticCurveTo(r * 0.3, -r * 1.3, -r * 0.2 + Math.sin(t * 2) * r * 0.1, -r * 2.0); c.quadraticCurveTo(-r * 0.3, -r * 1.2, -r * 0.95, -r * 0.6); c.closePath();
      fs(c, lin(c, 0, -r * 2, 0, -r * 0.5, ['#7c5cff', a]), r * 0.1);
      for (let i = 0; i < 4; i++) sparkle(c, -r * 0.4 + i * r * 0.25, -r * 0.75 - (i % 2) * r * 0.35, r * 0.09 * (1.2 + Math.sin(t * 5 + i)), '#ffd84d');
      c.beginPath(); c.arc(r * 0.25, -r * 1.05, r * 0.14, 0, TAU); c.fillStyle = '#fff3a0'; c.fill(); c.beginPath(); c.arc(r * 0.3, -r * 1.08, r * 0.12, 0, TAU); c.fillStyle = a; c.fill(); break;
    case 'antenne':
      for (const s of [-1, 1]) {
        const tx = s * r * 0.55 + Math.sin(t * 6 + s) * r * 0.1, ty = -r * 1.55;
        c.beginPath(); c.moveTo(s * r * 0.25, -r * 0.92); c.quadraticCurveTo(s * r * 0.3, -r * 1.3, tx, ty); c.lineWidth = r * 0.08; c.stroke();
        c.beginPath(); c.arc(tx, ty, r * 0.15, 0, TAU); fs(c, rad(c, tx - r * 0.05, ty - r * 0.05, 1, r * 0.16, ['#ffffff', a]), r * 0.06);
      } break;
  }
  c.restore();
}
const CLASS_HAT = { guerriero: ['helmet', '#c3cde0', '#ff4d6d'], mago: ['wizard', '#5b3cc4', '#ffd84d'], arciere: ['cap', '#2f9e5b', '#ffd84d'],
  ninja: ['ninja', '#ff4d6d', '#ff4d6d'], paladino: ['paladin', '#ffd84d', '#5cc8ff'], alchimista: ['goggles', '#7be0ff', '#7be0ff'] };
const CLASS_WEAPON = {
  guerriero: { forma: 'ascia', colore: '#d0d6e0', colore2: '#8a5a2b', rarita: 'comune' }, mago: { forma: 'bastone', colore: '#b18cff', colore2: '#ffd84d', rarita: 'comune' },
  arciere: { forma: 'arco', colore: '#a0703c', colore2: '#4fd18b', rarita: 'comune' }, ninja: { forma: 'pugnale', colore: '#e6ecf5', colore2: '#3d405b', rarita: 'comune' },
  paladino: { forma: 'martello', colore: '#e6ecf5', colore2: '#ffd84d', rarita: 'comune' }, alchimista: { forma: 'pozione', colore: '#4fd18b', colore2: '#fff', rarita: 'comune' },
};

/* ---------------- aura (cosmetico) ---------------- */
function drawAura(c, r, cos, t) {
  const col = cos.colore === 'cosmica' ? `hsl(${(t * 80) % 360},90%,65%)` : cos.colore;
  c.save();
  const p = 1 + Math.sin(t * 4) * 0.08;
  c.globalAlpha *= 0.55; c.fillStyle = col; c.beginPath(); c.ellipse(0, r * 0.95, r * 1.35 * p, r * 0.45 * p, 0, 0, TAU); c.fill();
  c.globalAlpha = 0.25; c.beginPath(); c.arc(0, 0, r * 1.5 * p, 0, TAU); c.fill();
  c.globalAlpha = 0.9;
  for (let i = 0; i < 4; i++) { const a = t * 2 + i * TAU / 4; sparkle(c, Math.cos(a) * r * 1.35, r * 0.8 + Math.sin(a) * r * 0.4 - ((t * 30 + i * 20) % 40), r * 0.12, cos.colore === 'cosmica' ? `hsl(${(t * 80 + i * 90) % 360},90%,75%)` : '#fff'); }
  c.restore();
}

/* ---------------- EROE ----------------
   o: { tipo, colore, look, alpha, ghost, moving, aim, arma, armatura, elmo, cappello, aura, seed } */
function drawHero(c, x, y, r, o, t = 0) {
  const ink = o.ghost ? '#1d6f95' : INK;
  const col = o.ghost ? '#a8f7ff' : o.colore;
  const look = o.look || { x: 0.3, y: 0.3 };
  c.save(); c.globalAlpha = o.alpha ?? 1; c.translate(x, y); c.lineJoin = 'round'; c.lineCap = 'round';
  if (o.aura && !o.ghost) drawAura(c, r, o.aura, t);
  if (!o.ghost) { c.fillStyle = 'rgba(30,10,60,.18)'; c.beginPath(); c.ellipse(0, r * 1.02, r * 0.9, r * 0.26, 0, 0, TAU); c.fill(); }
  else { c.fillStyle = rgba('#2fd8ff', 0.25); c.beginPath(); c.arc(0, 0, r * 1.35, 0, TAU); c.fill(); }
  const ph = t * 13, step = o.moving ? Math.sin(ph) : 0;
  // piedini
  for (const s of [-1, 1]) {
    c.beginPath(); c.ellipse(s * r * 0.42, r * 0.88 - (o.moving ? Math.max(0, s * step) * r * 0.22 : 0), r * 0.27, r * 0.17, 0, 0, TAU);
    fs(c, shade(col, -30), r * 0.1, ink);
  }
  const bob = o.moving ? -Math.abs(Math.sin(ph)) * r * 0.1 : Math.sin(t * 3) * r * 0.035;
  const sq = o.moving ? 1 + Math.sin(ph * 2) * 0.03 : 1 + Math.sin(t * 3) * 0.02;
  c.translate(0, bob); c.scale(1 / sq, sq);
  const arm = o.armatura;
  // mantello dietro
  if (arm && arm.forma === 'mantello') {
    const w = Math.sin(t * 5) * r * 0.12 + (o.moving ? r * 0.15 : 0);
    c.beginPath(); c.moveTo(-r * 0.7, -r * 0.25); c.quadraticCurveTo(-r * 1.25 - w, r * 0.6, -r * 0.95 - w, r * 1.05); c.lineTo(r * 0.95 + w, r * 1.05); c.quadraticCurveTo(r * 1.25 + w, r * 0.6, r * 0.7, -r * 0.25); c.closePath();
    fs(c, lin(c, 0, -r * 0.3, 0, r, [arm.colore, shade(arm.colore, -30)]), r * 0.1, ink);
  }
  // corpo
  c.beginPath(); c.arc(0, 0, r, 0, TAU);
  fs(c, rad(c, -r * 0.35, -r * 0.4, r * 0.1, r * 1.1, [shade(col, 45), col, shade(col, -18)]), r * 0.13, ink);
  // armatura sul corpo
  if (arm && (arm.forma === 'corazza' || arm.forma === 'scudo')) {
    c.save(); c.beginPath(); c.arc(0, 0, r * 0.94, 0, TAU); c.clip();
    c.beginPath(); c.moveTo(-r, r * 0.28); c.quadraticCurveTo(0, r * 0.05, r, r * 0.28); c.lineTo(r, r); c.lineTo(-r, r); c.closePath();
    fs(c, lin(c, -r, 0, r, r, [shade(arm.colore, 45), arm.colore, shade(arm.colore, -30)]), r * 0.08, ink);
    c.beginPath(); c.moveTo(-r, r * 0.62); c.quadraticCurveTo(0, r * 0.45, r, r * 0.62); c.lineWidth = r * 0.12; c.strokeStyle = arm.colore2; c.stroke();
    c.fillStyle = arm.colore2; [-0.5, 0, 0.5].forEach(k => { c.beginPath(); c.arc(k * r, r * 0.38 - Math.abs(k) * r * 0.05, r * 0.06, 0, TAU); c.fill(); });
    c.restore();
  }
  c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(-r * 0.42, -r * 0.45, r * 0.24, r * 0.13, -0.6, 0, TAU); c.fill();
  // viso
  const lx = look.x * r * 0.16, ly = look.y * r * 0.12;
  const blink = ((t + (o.seed || 0)) % 3.7) < 0.12;
  for (const s of [-1, 1]) {
    const ex = s * r * 0.33 + lx * 0.5, ey = -r * 0.06 + ly * 0.5;
    if (blink) { c.beginPath(); c.moveTo(ex - r * 0.17, ey); c.quadraticCurveTo(ex, ey + r * 0.1, ex + r * 0.17, ey); c.lineWidth = r * 0.08; c.strokeStyle = ink; c.stroke(); continue; }
    c.beginPath(); c.ellipse(ex, ey, r * 0.22, r * 0.27, 0, 0, TAU); fs(c, '#fff', r * 0.07, ink);
    c.beginPath(); c.arc(ex + lx * 0.5, ey + 0.02 * r + ly * 0.5, r * 0.12, 0, TAU); c.fillStyle = ink; c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + lx * 0.5 + r * 0.05, ey - r * 0.04 + ly * 0.5, r * 0.045, 0, TAU); c.fill();
  }
  if (o.tipo === 'ninja') {
    c.save(); c.beginPath(); c.arc(0, 0, r * 0.94, 0, TAU); c.clip();
    c.beginPath(); c.moveTo(-r, r * 0.2); c.quadraticCurveTo(0, r * 0.12, r, r * 0.2); c.lineTo(r, r); c.lineTo(-r, r); c.closePath(); fs(c, '#3d405b', r * 0.07, ink);
    c.restore();
  } else {
    c.fillStyle = 'rgba(255,90,140,.45)';
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * 0.6, r * 0.32, r * 0.14, r * 0.08, 0, 0, TAU); c.fill(); }
    c.strokeStyle = ink; c.lineWidth = r * 0.08; c.beginPath(); c.arc(lx * 0.3, r * 0.3, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    if (o.tipo === 'alchimista') { c.fillStyle = 'rgba(160,90,50,.55)'; [[-0.55, 0.15], [-0.45, 0.22], [0.5, 0.15], [0.6, 0.2]].forEach(([a, b]) => { c.beginPath(); c.arc(a * r, b * r, r * 0.035, 0, TAU); c.fill(); }); }
  }
  // scudo (armatura) davanti
  if (arm && arm.forma === 'scudo') { c.save(); c.translate(-r * 0.85, r * 0.3); c.rotate(-0.15); c.scale(r / 110, r / 110); c.lineWidth = 4; c.strokeStyle = ink; ITEM_SHAPES.scudo(c, arm.colore, arm.colore2); c.restore(); }
  // copricapo
  let hat;
  if (o.cappello) hat = [o.cappello.forma, o.cappello.colore, o.cappello.colore2 || '#ff4d6d'];
  else if (o.elmo) hat = [o.elmo.forma, o.elmo.colore, o.elmo.colore2];
  else hat = CLASS_HAT[o.tipo] || CLASS_HAT.guerriero;
  drawHeadwear(c, r, hat[0], o.ghost ? '#c8fbff' : hat[1], hat[2], ink, t);
  c.restore();
  // arma in mano
  const weapon = o.arma || CLASS_WEAPON[o.tipo];
  if (weapon) {
    const ang = o.aim != null ? o.aim : Math.atan2(look.y, look.x || 0.001);
    c.save(); c.globalAlpha = o.alpha ?? 1; c.translate(x + Math.cos(ang) * r * 0.95, y + Math.sin(ang) * r * 0.75 + r * 0.25 + bob);
    c.rotate(ang + Math.PI / 4 + (o.aim != null ? 0 : Math.sin(t * 3) * 0.1));
    drawItem(c, weapon, 0, 0, r * 1.25, t, false);
    c.restore();
  }
}

/* ---------------- PET ---------------- */
const FLYERS = new Set(['gufo', 'drago', 'fenice', 'ape', 'fantasmino']);
function drawPet(c, x, y, r, sp, t = 0, o = {}) {
  const a = sp.colore, b = sp.colore2, look = o.look || { x: 0.3, y: 0.2 }, seed = o.seed || 0;
  const fly = FLYERS.has(sp.forma);
  c.save(); c.globalAlpha = o.alpha ?? 1; c.translate(x, y); c.lineJoin = 'round'; c.lineCap = 'round';
  // ombra
  c.fillStyle = 'rgba(30,10,60,.16)'; c.beginPath(); c.ellipse(0, r * 0.95, r * (fly ? 0.55 : 0.85), r * 0.22, 0, 0, TAU); c.fill();
  let oy = 0, sq = 1;
  if (fly) oy = -r * 0.75 + Math.sin(t * 4 + seed) * r * 0.15;
  else if (o.moving || sp.forma === 'coniglio') { const h = Math.abs(Math.sin(t * (o.moving ? 10 : 3.5) + seed)); oy = -h * r * 0.4; sq = 1 + (1 - h) * 0.12 * (h < 0.25 ? 1 : 0); }
  else { oy = Math.sin(t * 3 + seed) * r * 0.04; sq = 1 + Math.sin(t * 3 + seed) * 0.03; }
  c.translate(0, oy); c.scale(1 * (2 - sq), sq);
  if (sp.rarita === 'epico' || sp.rarita === 'leggendario') {
    c.fillStyle = rad(c, 0, 0, r * 0.4, r * 1.7, [rgba(RAR_COL[sp.rarita], 0.4), rgba(RAR_COL[sp.rarita], 0)]); c.beginPath(); c.arc(0, 0, r * 1.7, 0, TAU); c.fill();
  }
  const lw = r * 0.12;
  const body = () => { c.beginPath(); c.ellipse(0, 0, r, r * 0.9, 0, 0, TAU); fs(c, rad(c, -r * 0.3, -r * 0.35, r * 0.1, r * 1.1, [shade(a, 40), a, shade(a, -15)]), lw); };
  const wag = Math.sin(t * 9 + seed);
  const flap = Math.sin(t * 14 + seed);
  // --- dietro
  switch (sp.forma) {
    case 'gatto': c.beginPath(); c.moveTo(r * 0.7, r * 0.3); c.quadraticCurveTo(r * 1.6, r * 0.2 + wag * r * 0.2, r * 1.35, -r * 0.6 + wag * r * 0.3); c.lineWidth = r * 0.34; c.strokeStyle = INK; c.stroke(); c.lineWidth = r * 0.2; c.strokeStyle = a; c.stroke(); break;
    case 'cane': c.save(); c.translate(r * 0.85, r * 0.1); c.rotate(-0.6 + wag * 0.5); c.beginPath(); c.ellipse(r * 0.25, 0, r * 0.32, r * 0.13, 0, 0, TAU); fs(c, b, lw * 0.7); c.restore(); break;
    case 'volpe': c.save(); c.translate(r * 0.8, r * 0.3); c.rotate(-0.5 + wag * 0.25); c.beginPath(); c.ellipse(r * 0.45, 0, r * 0.6, r * 0.32, 0, 0, TAU); fs(c, a, lw * 0.8);
      c.beginPath(); c.ellipse(r * 0.85, 0, r * 0.22, r * 0.2, 0, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.restore(); break;
    case 'drago': case 'fenice': case 'gufo':
      for (const s of [-1, 1]) {
        c.save(); c.translate(s * r * 0.75, -r * 0.1); c.rotate(s * (0.3 + flap * 0.45)); c.scale(s, 1);
        c.beginPath();
        if (sp.forma === 'drago') { c.moveTo(0, 0); c.lineTo(r * 0.9, -r * 0.7); c.lineTo(r * 0.8, -r * 0.1); c.lineTo(r * 1.0, r * 0.1); c.lineTo(r * 0.5, r * 0.2); c.closePath(); fs(c, b, lw * 0.7); }
        else { c.moveTo(0, -r * 0.1); c.quadraticCurveTo(r * 0.8, -r * 0.6, r * 1.05, r * 0.05); c.quadraticCurveTo(r * 0.6, r * 0.45, 0, r * 0.35); c.closePath(); fs(c, sp.forma === 'fenice' ? b : shade(a, -20), lw * 0.7); }
        c.restore();
      }
      if (sp.forma === 'fenice') for (let i = 0; i < 3; i++) { const k = ((t * 1.5 + i / 3) % 1); c.globalAlpha = (1 - k) * (o.alpha ?? 1); c.fillStyle = ['#ffd84d', '#ff7b39', '#ff4d6d'][i]; c.beginPath(); c.arc(Math.sin(i * 2 + t * 3) * r * 0.3, r * 0.9 + k * r, r * 0.18 * (1 - k), 0, TAU); c.fill(); }
      c.globalAlpha = o.alpha ?? 1; break;
    case 'drago-tail': break;
    case 'polpo':
      for (let i = 0; i < 6; i++) {
        const x0 = (-0.7 + i * 0.28) * r, w1 = Math.sin(t * 6 + i * 1.3 + seed) * r * 0.25;
        c.beginPath(); c.moveTo(x0, r * 0.3); c.quadraticCurveTo(x0 + w1, r * 0.9, x0 - w1 * 0.6, r * 1.25);
        c.lineWidth = r * 0.3; c.strokeStyle = INK; c.stroke(); c.lineWidth = r * 0.18; c.strokeStyle = a; c.stroke();
      } break;
    case 'ape':
      for (const s2 of [-1, 1]) { c.save(); c.translate(s2 * r * 0.35, -r * 0.7); c.rotate(s2 * (0.5 + flap * 0.5)); c.beginPath(); c.ellipse(0, -r * 0.4, r * 0.32, r * 0.55, 0, 0, TAU); fs(c, 'rgba(225,245,255,.85)', lw * 0.6); c.restore(); }
      break;
    case 'pulcino': case 'pinguino':
      for (const s2 of [-1, 1]) { c.save(); c.translate(s2 * r * 0.85, r * 0.05); c.rotate(s2 * (0.5 + Math.sin(t * (o.moving ? 16 : 5) + seed) * 0.35)); c.beginPath(); c.ellipse(0, r * 0.25, r * 0.2, r * 0.42, 0, 0, TAU); fs(c, sp.forma === 'pinguino' ? a : shade(a, -10), lw * 0.7); c.restore(); }
      if (sp.forma === 'pinguino') for (const s2 of [-1, 1]) { c.beginPath(); c.ellipse(s2 * r * 0.35, r * 0.88, r * 0.25, r * 0.12, 0, 0, TAU); fs(c, '#ff9f45', lw * 0.6); }
      break;
    case 'riccio':
      for (let i = 0; i < 9; i++) { const ang = Math.PI * (0.95 + i * 0.137), x = Math.cos(ang) * r * 0.95, y = Math.sin(ang) * r * 0.85, x2 = Math.cos(ang) * r * 1.45, y2 = Math.sin(ang) * r * 1.35 + Math.sin(t * 4 + i) * r * 0.03;
        c.beginPath(); c.moveTo(x - Math.sin(ang) * r * 0.18, y + Math.cos(ang) * r * 0.18); c.lineTo(x2, y2); c.lineTo(x + Math.sin(ang) * r * 0.18, y - Math.cos(ang) * r * 0.18); c.closePath(); fs(c, shade(a, -25), lw * 0.6); }
      break;
    case 'leone':
      for (let i = 0; i < 12; i++) { const ang = i / 12 * TAU + Math.sin(t * 2) * 0.05; c.beginPath(); c.ellipse(Math.cos(ang) * r * 0.95, Math.sin(ang) * r * 0.85, r * 0.36, r * 0.3, ang, 0, TAU); fs(c, b, lw * 0.6); }
      break;
    case 'axolotl':
      for (const s2 of [-1, 1]) for (let k = 0; k < 3; k++) { c.save(); c.translate(s2 * r * 0.85, -r * 0.35 + k * r * 0.25); c.rotate(s2 * (-0.6 + k * 0.45) + Math.sin(t * 5 + k) * 0.12); c.beginPath(); c.ellipse(s2 * r * 0.25, 0, r * 0.3, r * 0.1, 0, 0, TAU); fs(c, b, lw * 0.5); c.restore(); }
      break;
    case 'lupo': c.save(); c.translate(r * 0.8, r * 0.3); c.rotate(-0.7 + wag * 0.3); c.beginPath(); c.ellipse(r * 0.4, 0, r * 0.55, r * 0.26, 0, 0, TAU); fs(c, a, lw * 0.8);
      c.beginPath(); c.ellipse(r * 0.78, 0, r * 0.18, r * 0.16, 0, 0, TAU); c.fillStyle = b; c.fill(); c.restore(); break;
    case 'tartaruga':
      for (const [xx, yy] of [[-0.75, 0.6], [0.75, 0.6], [-0.85, -0.1], [0.85, -0.1]]) { c.beginPath(); c.ellipse(xx * r, yy * r + (o.moving ? Math.sin(t * 12 + xx * 3) * r * 0.06 : 0), r * 0.22, r * 0.16, 0, 0, TAU); fs(c, a, lw * 0.6); }
      break;
  }
  if (sp.forma === 'drago') { c.beginPath(); c.moveTo(-r * 0.6, r * 0.5); c.quadraticCurveTo(-r * 1.4, r * 0.7 + wag * r * 0.15, -r * 1.3, r * 0.1); c.lineWidth = r * 0.28; c.strokeStyle = INK; c.stroke(); c.lineWidth = r * 0.16; c.strokeStyle = a; c.stroke(); }
  // --- orecchie dietro
  if (sp.forma === 'coniglio') for (const s of [-1, 1]) {
    c.save(); c.translate(s * r * 0.35, -r * 0.7); c.rotate(s * (0.15 + Math.sin(t * 2 + s) * 0.08));
    c.beginPath(); c.ellipse(0, -r * 0.55, r * 0.22, r * 0.62, 0, 0, TAU); fs(c, a, lw * 0.8);
    c.beginPath(); c.ellipse(0, -r * 0.5, r * 0.1, r * 0.42, 0, 0, TAU); c.fillStyle = b; c.fill(); c.restore();
  }
  // --- corpo
  if (sp.forma === 'slime') {
    const w = Math.sin(t * 5 + seed) * r * 0.08;
    c.beginPath(); c.moveTo(-r * 1.05, r * 0.75); c.quadraticCurveTo(-r * 1.1 - w, -r * 1.0, 0, -r * 0.95 + w); c.quadraticCurveTo(r * 1.1 + w, -r * 1.0, r * 1.05, r * 0.75); c.quadraticCurveTo(0, r * 1.0, -r * 1.05, r * 0.75);
    fs(c, rad(c, -r * 0.3, -r * 0.4, r * 0.1, r * 1.2, [rgba('#ffffff', 0.95), rgba(a, 0.9), rgba(b, 0.95)]), lw);
    c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.ellipse(-r * 0.45, -r * 0.45, r * 0.18, r * 0.1, -0.6, 0, TAU); c.fill();
  } else if (sp.forma === 'fantasmino') {
    c.beginPath(); c.moveTo(-r, r * 0.6); c.lineTo(-r, -r * 0.1); c.arc(0, -r * 0.1, r, Math.PI, 0); c.lineTo(r, r * 0.6);
    for (let i = 0; i < 4; i++) { const x0 = r - (i + 0.5) * r * 0.5; c.quadraticCurveTo(x0, r * (i % 2 ? 1.15 : 0.45) + Math.sin(t * 8 + i) * r * 0.1, r - (i + 1) * r * 0.5, r * 0.6); }
    fs(c, rad(c, -r * 0.3, -r * 0.4, r * 0.1, r * 1.2, ['#ffffff', a, shade(b, 30)]), lw);
  } else if (sp.forma === 'robot') {
    c.beginPath(); c.moveTo(0, -r * 0.9); c.lineTo(0, -r * 1.35); c.lineWidth = r * 0.1; c.strokeStyle = INK; c.stroke();
    c.beginPath(); c.arc(0, -r * 1.4, r * 0.14, 0, TAU); fs(c, Math.floor(t * 3) % 2 ? '#ff4d6d' : b, lw * 0.5);
    rr(c, -r, -r * 0.9, r * 2, r * 1.8, r * 0.45); fs(c, lin(c, -r, -r, r, r, [shade(a, 40), a, shade(a, -20)]), lw);
    for (const s2 of [-1, 1]) { c.beginPath(); c.arc(s2 * r * 1.02, 0, r * 0.16, 0, TAU); fs(c, b, lw * 0.5); }
  } else body();
  // --- dettagli corpo
  switch (sp.forma) {
    case 'gatto': case 'volpe':
      for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * r * 0.25, -r * 0.75); c.lineTo(s * r * 0.75, -r * 1.3 + (sp.forma === 'gatto' ? Math.sin(t * 7 + s) * r * 0.05 : 0)); c.lineTo(s * r * 0.85, -r * 0.4); c.closePath(); fs(c, a, lw * 0.8);
        c.beginPath(); c.moveTo(s * r * 0.42, -r * 0.7); c.lineTo(s * r * 0.72, -r * 1.08); c.lineTo(s * r * 0.75, -r * 0.55); c.closePath(); c.fillStyle = sp.forma === 'volpe' ? '#2b2140' : '#ffb3c8'; c.fill(); }
      if (sp.forma === 'volpe') { c.beginPath(); c.ellipse(0, r * 0.38, r * 0.6, r * 0.42, 0, 0, TAU); c.fillStyle = b; c.fill(); }
      break;
    case 'cane': for (const s of [-1, 1]) { c.save(); c.translate(s * r * 0.75, -r * 0.35); c.rotate(s * (0.25 + Math.sin(t * 4) * 0.1)); c.beginPath(); c.ellipse(0, r * 0.3, r * 0.25, r * 0.5, 0, 0, TAU); fs(c, b, lw * 0.7); c.restore(); }
      c.beginPath(); c.ellipse(r * 0.3, -r * 0.4, r * 0.22, r * 0.18, 0, 0, TAU); c.fillStyle = shade(b, 20); c.fill(); break;
    case 'panda': for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * 0.65, -r * 0.65, r * 0.28, 0, TAU); fs(c, b, lw * 0.7); c.beginPath(); c.ellipse(s * r * 0.33, -r * 0.05, r * 0.22, r * 0.28, s * -0.4, 0, TAU); c.fillStyle = b; c.fill(); } break;
    case 'gufo': for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * r * 0.4, -r * 0.75); c.lineTo(s * r * 0.75, -r * 1.2); c.lineTo(s * r * 0.85, -r * 0.55); c.closePath(); fs(c, a, lw * 0.7); }
      c.beginPath(); c.ellipse(0, r * 0.4, r * 0.55, r * 0.42, 0, 0, TAU); c.fillStyle = shade(a, 40); c.fill();
      for (const s of [-1, 1]) { c.beginPath(); c.arc(s * r * 0.36, -r * 0.1, r * 0.33, 0, TAU); fs(c, b, lw * 0.5); } break;
    case 'drago': for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * r * 0.3, -r * 0.75); c.lineTo(s * r * 0.5, -r * 1.25); c.lineTo(s * r * 0.62, -r * 0.65); c.closePath(); fs(c, b, lw * 0.6); }
      c.beginPath(); c.ellipse(0, r * 0.42, r * 0.5, r * 0.36, 0, 0, TAU); c.fillStyle = b; c.fill(); break;
    case 'unicorno':
      c.save(); c.beginPath(); c.moveTo(-r * 0.15, -r * 0.75); c.lineTo(0, -r * 1.65); c.lineTo(r * 0.15, -r * 0.75); c.closePath();
      fs(c, lin(c, 0, -r * 1.6, 0, -r * 0.7, ['#ffd84d', '#ff7eb6', '#7cc8ff']), lw * 0.6); c.restore();
      ['#ff7eb6', '#b18cff', '#7cc8ff'].forEach((cc, i) => { c.beginPath(); c.arc(-r * 0.55 - i * r * 0.15, -r * 0.55 + i * r * 0.3, r * 0.25, 0, TAU); fs(c, cc, lw * 0.5); }); break;
    case 'pinguino':
      c.beginPath(); c.ellipse(0, r * 0.22, r * 0.7, r * 0.62, 0, 0, TAU); c.fillStyle = b; c.fill();
      c.beginPath(); c.ellipse(-r * 0.3, -r * 0.12, r * 0.3, r * 0.3, 0, 0, TAU); c.ellipse(r * 0.3, -r * 0.12, r * 0.3, r * 0.3, 0, 0, TAU); c.fillStyle = b; c.fill();
      c.beginPath(); c.moveTo(-r * 0.15, -r * 0.92); c.quadraticCurveTo(0, -r * 1.35, r * 0.2, -r * 0.95); c.lineWidth = r * 0.12; c.strokeStyle = INK; c.stroke(); break;
    case 'rana':
      for (const s2 of [-1, 1]) { c.beginPath(); c.arc(s2 * r * 0.4, -r * 0.62, r * 0.32, 0, TAU); fs(c, rad(c, s2 * r * 0.35, -r * 0.7, 1, r * 0.35, [shade(a, 40), a]), lw * 0.8); }
      c.beginPath(); c.ellipse(0, r * 0.35, r * 0.65, r * 0.45, 0, 0, TAU); c.fillStyle = b; c.fill(); break;
    case 'criceto':
      for (const s2 of [-1, 1]) { c.beginPath(); c.arc(s2 * r * 0.62, -r * 0.72, r * 0.22, 0, TAU); fs(c, a, lw * 0.6); c.beginPath(); c.arc(s2 * r * 0.62, -r * 0.72, r * 0.11, 0, TAU); c.fillStyle = '#ffb3c8'; c.fill(); }
      for (const s2 of [-1, 1]) { c.beginPath(); c.ellipse(s2 * r * 0.55, r * 0.3, r * 0.38, r * 0.3 * (1 + Math.sin(t * 3) * 0.05), 0, 0, TAU); c.fillStyle = b; c.fill(); } break;
    case 'pulcino':
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(i * r * 0.1, -r * 0.85); c.quadraticCurveTo(i * r * 0.3, -r * 1.25, i * r * 0.15 + r * 0.05, -r * 1.3); c.lineWidth = r * 0.09; c.strokeStyle = INK; c.stroke(); }
      for (const s2 of [-1, 1]) { c.beginPath(); c.moveTo(s2 * r * 0.35, r * 0.85); c.lineTo(s2 * r * 0.25, r * 1.05); c.moveTo(s2 * r * 0.35, r * 0.85); c.lineTo(s2 * r * 0.45, r * 1.05); c.lineWidth = r * 0.08; c.strokeStyle = b; c.stroke(); } break;
    case 'orso': case 'leone':
      for (const s2 of [-1, 1]) { c.beginPath(); c.arc(s2 * r * 0.62, -r * 0.68, r * 0.26, 0, TAU); fs(c, a, lw * 0.7); c.beginPath(); c.arc(s2 * r * 0.62, -r * 0.68, r * 0.13, 0, TAU); c.fillStyle = sp.forma === 'orso' ? b : '#ffd6a8'; c.fill(); }
      c.beginPath(); c.ellipse(0, r * 0.25, r * 0.42, r * 0.3, 0, 0, TAU); c.fillStyle = sp.forma === 'orso' ? b : '#fff3d6'; c.fill(); break;
    case 'riccio': case 'capibara': case 'lupo':
      if (sp.forma === 'lupo') for (const s2 of [-1, 1]) { c.beginPath(); c.moveTo(s2 * r * 0.25, -r * 0.75); c.lineTo(s2 * r * 0.7, -r * 1.35); c.lineTo(s2 * r * 0.85, -r * 0.4); c.closePath(); fs(c, a, lw * 0.8); c.beginPath(); c.moveTo(s2 * r * 0.42, -r * 0.7); c.lineTo(s2 * r * 0.67, -r * 1.12); c.lineTo(s2 * r * 0.75, -r * 0.55); c.closePath(); c.fillStyle = '#ffc8d8'; c.fill(); }
      if (sp.forma === 'capibara') { for (const s2 of [-1, 1]) { c.beginPath(); c.arc(s2 * r * 0.6, -r * 0.75, r * 0.14, 0, TAU); fs(c, shade(a, -15), lw * 0.5); }
        c.beginPath(); c.arc(r * 0.05, -r * 1.02, r * 0.26, 0, TAU); fs(c, rad(c, -r * 0.03, -r * 1.1, 1, r * 0.28, ['#ffd08a', '#ff9f45']), lw * 0.6);
        c.beginPath(); c.ellipse(r * 0.18, -r * 1.3, r * 0.14, r * 0.07, -0.5, 0, TAU); c.fillStyle = '#4fd18b'; c.fill(); }
      c.beginPath(); c.ellipse(0, r * 0.3, r * (sp.forma === 'capibara' ? 0.55 : 0.45), r * 0.33, 0, 0, TAU); c.fillStyle = sp.forma === 'capibara' ? shade(a, -18) : b; c.fill(); break;
    case 'ape':
      c.save(); c.beginPath(); c.ellipse(0, 0, r * 0.96, r * 0.86, 0, 0, TAU); c.clip(); c.fillStyle = b; c.fillRect(-r, r * 0.12, r * 2, r * 0.22); c.fillRect(-r, r * 0.55, r * 2, r * 0.2); c.restore();
      for (const s2 of [-1, 1]) { c.beginPath(); c.moveTo(s2 * r * 0.2, -r * 0.8); c.quadraticCurveTo(s2 * r * 0.35, -r * 1.3, s2 * r * 0.55, -r * 1.3); c.lineWidth = r * 0.07; c.strokeStyle = INK; c.stroke(); c.beginPath(); c.arc(s2 * r * 0.58, -r * 1.3, r * 0.1, 0, TAU); c.fillStyle = INK; c.fill(); } break;
    case 'polpo': c.fillStyle = rgba('#ffffff', 0.45); [[-0.45, -0.5, 0.12], [0.5, -0.4, 0.09], [0.1, -0.7, 0.07]].forEach(([x, y, q]) => { c.beginPath(); c.arc(x * r, y * r, q * r, 0, TAU); c.fill(); }); break;
    case 'tartaruga':
      c.beginPath(); c.ellipse(0, -r * 0.25, r * 1.15, r * 0.95, 0, Math.PI, 0); c.closePath(); fs(c, lin(c, 0, -r * 1.2, 0, 0, [shade(b, 30), b]), lw);
      c.save(); c.beginPath(); c.ellipse(0, -r * 0.25, r * 1.1, r * 0.9, 0, Math.PI, 0); c.clip(); c.strokeStyle = shade(b, -30); c.lineWidth = r * 0.07;
      for (const [xx, yy] of [[0, -0.85], [-0.55, -0.55], [0.55, -0.55]]) { c.beginPath(); for (let k = 0; k < 6; k++) { const ang = k / 6 * TAU; c.lineTo(xx * r + Math.cos(ang) * r * 0.28, yy * r + Math.sin(ang) * r * 0.28); } c.closePath(); c.stroke(); }
      c.restore(); break;
    case 'koala':
      for (const s2 of [-1, 1]) { c.beginPath(); c.arc(s2 * r * 0.8, -r * 0.5, r * 0.42, 0, TAU); fs(c, a, lw * 0.7); c.beginPath(); c.arc(s2 * r * 0.8, -r * 0.5, r * 0.24, 0, TAU); c.fillStyle = b; c.fill(); }
      c.beginPath(); c.ellipse(0, r * 0.14, r * 0.17, r * 0.24, 0, 0, TAU); c.fillStyle = INK; c.fill(); break;
    case 'fenice': c.save(); for (let i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(i * r * 0.2, -r * 1.0 - Math.abs(i) * -r * 0.1, r * 0.1, r * 0.32, i * 0.4 + Math.sin(t * 8 + i) * 0.15, 0, TAU); fs(c, '#ffd84d', lw * 0.5); } c.restore();
      c.beginPath(); c.ellipse(0, r * 0.4, r * 0.5, r * 0.35, 0, 0, TAU); c.fillStyle = b; c.fill(); break;
  }
  // --- occhi
  const lx = look.x * r * 0.1, ly = look.y * r * 0.08;
  const blink = ((t + seed * 1.7) % 4) < 0.13;
  const eyeR = sp.forma === 'gufo' ? r * 0.2 : r * 0.17;
  for (const s of [-1, 1]) {
    const ex = s * r * (sp.forma === 'rana' ? 0.4 : 0.36) + lx, ey = (sp.forma === 'rana' ? -r * 0.62 : -r * 0.1) + ly;
    if (blink) { c.beginPath(); c.moveTo(ex - eyeR, ey); c.quadraticCurveTo(ex, ey + eyeR * 0.6, ex + eyeR, ey); c.lineWidth = r * 0.08; c.strokeStyle = INK; c.stroke(); continue; }
    c.beginPath(); c.arc(ex, ey, eyeR, 0, TAU); c.fillStyle = INK; c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + eyeR * 0.35, ey - eyeR * 0.35, eyeR * 0.38, 0, TAU); c.fill();
    c.beginPath(); c.arc(ex - eyeR * 0.3, ey + eyeR * 0.35, eyeR * 0.15, 0, TAU); c.fill();
  }
  // bocca / naso / guance
  c.fillStyle = 'rgba(255,100,150,.45)';
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * r * 0.62, r * 0.2, r * 0.13, r * 0.07, 0, 0, TAU); c.fill(); }
  c.strokeStyle = INK; c.lineWidth = r * 0.07;
  if (sp.forma === 'robot') { c.beginPath(); c.moveTo(-r * 0.25, r * 0.3); for (let i = 1; i <= 4; i++) c.lineTo(-r * 0.25 + i * r * 0.125, r * 0.3 + (i % 2 ? r * 0.08 : 0)); c.stroke(); }
  else if (sp.forma === 'rana') { c.beginPath(); c.moveTo(-r * 0.45, r * 0.15); c.quadraticCurveTo(0, r * 0.45, r * 0.45, r * 0.15); c.stroke(); }
  else if (sp.forma === 'gufo' || sp.forma === 'fenice' || sp.forma === 'pulcino' || sp.forma === 'pinguino') { c.beginPath(); c.moveTo(-r * 0.1, r * 0.12); c.lineTo(r * 0.1, r * 0.12); c.lineTo(0, r * 0.3); c.closePath(); fs(c, '#ffb000', r * 0.05); }
  else {
    if (!['slime', 'koala', 'fantasmino', 'polpo', 'axolotl', 'ape'].includes(sp.forma)) { c.beginPath(); c.ellipse(0, r * 0.12, r * 0.08, r * 0.055, 0, 0, TAU); c.fillStyle = INK; c.fill(); }
    c.beginPath(); c.moveTo(-r * 0.15, r * 0.2); c.quadraticCurveTo(-r * 0.07, r * 0.32, 0, r * 0.22); c.quadraticCurveTo(r * 0.07, r * 0.32, r * 0.15, r * 0.2); c.stroke();
    if (sp.forma === 'cane') { c.beginPath(); c.ellipse(0, r * 0.36 + Math.abs(Math.sin(t * 6)) * r * 0.04, r * 0.08, r * 0.12, 0, 0, TAU); fs(c, '#ff7eb6', r * 0.04); }
    if (sp.forma === 'gatto') { c.lineWidth = r * 0.04; for (const s of [-1, 1]) for (const k of [-1, 1]) { c.beginPath(); c.moveTo(s * r * 0.45, r * 0.15 + k * r * 0.05); c.lineTo(s * r * 0.95, r * 0.1 + k * r * 0.13); c.stroke(); } }
  }
  c.restore();
  // scintille rari
  if (sp.rarita === 'leggendario' || sp.rarita === 'epico') for (let i = 0; i < 2; i++) { const k = (t * 0.7 + i * 0.5) % 1; sparkle(c, x + Math.sin(i * 3 + t) * r * 1.1, y + oy - k * r * 1.5, r * 0.18 * Math.sin(k * Math.PI), '#fff7c2'); }
}

/* ---------------- UOVA ---------------- */
function eggPath(c, r) { c.beginPath(); c.moveTo(0, -r * 1.25); c.bezierCurveTo(r * 0.95, -r * 1.2, r * 1.05, r * 0.75, 0, r * 0.95); c.bezierCurveTo(-r * 1.05, r * 0.75, -r * 0.95, -r * 1.2, 0, -r * 1.25); c.closePath(); }
function drawEgg(c, x, y, r, egg, t = 0, crack = 0, wob = 0) {
  c.save(); c.translate(x, y + r * 0.1);
  c.fillStyle = 'rgba(30,10,60,.18)'; c.beginPath(); c.ellipse(0, r * 0.95, r * 0.8, r * 0.2, 0, 0, TAU); c.fill();
  c.translate(0, r * 0.95); c.rotate(wob); c.translate(0, -r * 0.95);
  c.lineJoin = 'round'; c.lineCap = 'round';
  if (crack > 0) { c.fillStyle = rad(c, 0, 0, r * 0.3, r * 2, [rgba('#fff7c2', 0.6 * crack), rgba('#fff7c2', 0)]); c.beginPath(); c.arc(0, 0, r * 2, 0, TAU); c.fill(); }
  eggPath(c, r); fs(c, rad(c, -r * 0.35, -r * 0.5, r * 0.1, r * 1.4, ['#ffffff', egg.colore, shade(egg.colore, -15)]), r * 0.1);
  c.save(); eggPath(c, r); c.clip();
  if (egg.motivo === 'macchie') { c.fillStyle = egg.colore2; [[-0.4, -0.3, 0.22], [0.35, 0.1, 0.28], [-0.2, 0.55, 0.18], [0.4, -0.75, 0.15]].forEach(([a, b, s]) => { c.beginPath(); c.arc(a * r, b * r, s * r, 0, TAU); c.fill(); }); }
  else if (egg.motivo === 'onde') { c.lineWidth = r * 0.1; c.strokeStyle = egg.colore2; for (let row = -3; row <= 3; row++) { c.beginPath(); for (let x = -r; x <= r; x += r * 0.1) c.lineTo(x, row * r * 0.36 + Math.sin(x / r * 6 + t * 2 + row) * r * 0.07); c.stroke(); } }
  else if (egg.motivo === 'arcobaleno') { ['#ff5f5f', '#ff9f45', '#ffd84d', '#4fd18b', '#5cc8ff', '#7c5cff'].forEach((col, i) => { c.fillStyle = col; c.globalAlpha = 0.75; c.beginPath(); for (let x = -r; x <= r; x += r * 0.1) c.lineTo(x, -r * 1.25 + i * r * 0.38 + Math.sin(x / r * 4 + i) * r * 0.06); c.lineTo(r, -r * 1.25 + i * r * 0.38 + r * 0.24); c.lineTo(-r, -r * 1.25 + i * r * 0.38 + r * 0.24); c.closePath(); c.fill(); }); c.globalAlpha = 1;
    sparkle(c, r * 0.3, -r * 0.4, r * 0.15 * (1 + Math.sin(t * 5)), '#fff'); }
  else if (egg.motivo === 'stelle') { [[-0.4, -0.4], [0.35, 0], [-0.15, 0.5], [0.3, -0.75], [-0.5, 0.2]].forEach(([a, b], i) => { star(c, a * r, b * r, r * 0.16, r * 0.07, 5, t + i); c.fillStyle = egg.colore2; c.fill(); }); }
  else { c.strokeStyle = egg.colore2; c.lineWidth = r * 0.08; for (let row = -3; row < 3; row++) for (let col = -3; col < 3; col++) { c.beginPath(); c.arc(col * r * 0.38 + (row % 2) * r * 0.19, row * r * 0.32, r * 0.2, 0.1 * Math.PI, 0.9 * Math.PI); c.stroke(); } }
  c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.ellipse(-r * 0.4, -r * 0.6, r * 0.15, r * 0.28, 0.4, 0, TAU); c.fill();
  c.restore();
  if (crack > 0) {
    c.strokeStyle = INK; c.lineWidth = r * 0.07;
    const pts = [[-0.9, -0.05], [-0.6, -0.25], [-0.35, 0.05], [-0.1, -0.3], [0.15, 0], [0.4, -0.28], [0.65, -0.02], [0.92, -0.2]];
    const n = Math.max(2, Math.ceil(pts.length * Math.min(1, crack * 1.3)));
    c.beginPath(); pts.slice(0, n).forEach(([a, b], i) => i ? c.lineTo(a * r, b * r) : c.moveTo(a * r, b * r)); c.stroke();
    if (crack > 0.5) { c.beginPath(); c.moveTo(-0.1 * r, -0.3 * r); c.lineTo(-0.05 * r, -0.65 * r); c.lineTo(0.12 * r, -0.8 * r); c.stroke(); }
  }
  c.restore();
}

/* ---------------- FORZIERE ---------------- */
const CHEST_COL = [['#c07a3f', '#ffd84d'], ['#8ea3c2', '#e6f0ff'], ['#7c5cff', '#ffd84d']];
function drawChest(c, x, y, s, tier = 0, t = 0, open = 0) {
  const [a, b] = CHEST_COL[tier] || CHEST_COL[0];
  c.save(); c.translate(x, y); c.lineJoin = 'round';
  c.fillStyle = 'rgba(30,10,60,.2)'; c.beginPath(); c.ellipse(0, s * 0.95, s * 1.15, s * 0.25, 0, 0, TAU); c.fill();
  if (open > 0) {
    c.save(); c.globalAlpha = Math.min(1, open * 1.5) * 0.85;
    for (let i = 0; i < 7; i++) { const ang = -Math.PI / 2 + (i - 3) * 0.28 + Math.sin(t * 2 + i) * 0.05; c.fillStyle = rgba(b, 0.35); c.beginPath(); c.moveTo(0, -s * 0.2); c.lineTo(Math.cos(ang - 0.08) * s * 3, Math.sin(ang - 0.08) * s * 3); c.lineTo(Math.cos(ang + 0.08) * s * 3, Math.sin(ang + 0.08) * s * 3); c.closePath(); c.fill(); }
    c.restore();
  }
  // corpo
  rr(c, -s, -s * 0.2, s * 2, s * 1.1, s * 0.18); fs(c, lin(c, 0, -s * 0.2, 0, s * 0.9, [shade(a, 20), a, shade(a, -30)]), s * 0.12);
  c.strokeStyle = shade(a, -35); c.lineWidth = s * 0.05; for (const yy of [0.15, 0.5]) { c.beginPath(); c.moveTo(-s * 0.9, s * yy); c.lineTo(s * 0.9, s * yy); c.stroke(); }
  for (const xx of [-0.62, 0.62]) { rr(c, xx * s - s * 0.12, -s * 0.2, s * 0.24, s * 1.1, s * 0.05); fs(c, b, s * 0.06); }
  // coperchio
  c.save(); c.translate(0, -s * 0.2);
  if (open > 0) { c.translate(0, -s * 0.05); c.rotate(-open * 0.9); c.translate(s * 0.0, 0); }
  c.beginPath(); c.moveTo(-s, 0); c.lineTo(-s, -s * 0.35); c.quadraticCurveTo(-s, -s * 0.85, 0, -s * 0.85); c.quadraticCurveTo(s, -s * 0.85, s, -s * 0.35); c.lineTo(s, 0); c.closePath();
  fs(c, lin(c, 0, -s * 0.85, 0, 0, [shade(a, 40), a, shade(a, -15)]), s * 0.12);
  for (const xx of [-0.62, 0.62]) { c.beginPath(); c.moveTo(xx * s - s * 0.12, 0); c.lineTo(xx * s - s * 0.12, -s * 0.72); c.lineTo(xx * s + s * 0.12, -s * 0.72); c.lineTo(xx * s + s * 0.12, 0); c.closePath(); fs(c, b, s * 0.06); }
  c.restore();
  // serratura
  if (open <= 0) { rr(c, -s * 0.2, -s * 0.35, s * 0.4, s * 0.45, s * 0.08); fs(c, b, s * 0.07); c.beginPath(); c.arc(0, -s * 0.15, s * 0.06, 0, TAU); c.fillStyle = INK; c.fill(); }
  // luccichio
  if (open <= 0) { const k = (t * 0.6) % 2; if (k < 1) sparkle(c, -s + k * s * 2, -s * 0.5 + Math.sin(k * 3) * s * 0.2, s * 0.22 * Math.sin(k * Math.PI), '#fff'); }
  c.restore();
}

/* ---------------- icona cosmetico ---------------- */
function drawCosm(c, cos, x, y, size, t = 0) {
  c.save(); c.translate(x, y); const r = size * 0.3;
  if (cos.tipo === 'cappello') {
    c.translate(0, size * 0.15);
    c.beginPath(); c.arc(0, 0, r, 0, TAU); fs(c, rad(c, -r * 0.3, -r * 0.3, 1, r * 1.1, ['#fff', '#e6dcf5']), r * 0.1);
    drawHeadwear(c, r, cos.forma, cos.colore, cos.colore2 || '#ff4d6d', INK, t);
  } else if (cos.tipo === 'aura') {
    c.translate(0, -size * 0.05); drawAura(c, r, cos, t);
    c.beginPath(); c.arc(0, 0, r * 0.7, 0, TAU); fs(c, rgba('#ffffff', 0.7), r * 0.08);
  } else {
    for (let i = 0; i < 6; i++) { const k = ((t * 0.8 + i / 6) % 1); const px = -size * 0.35 + k * size * 0.7, py = Math.sin(k * 6 + i) * size * 0.12; drawTrailParticle(c, cos, px, py, size * 0.09 * (0.5 + k), t + i, 1 - Math.abs(k - 0.5)); }
  }
  c.restore();
}
function drawTrailParticle(c, cos, x, y, s, t, a = 1) {
  c.save(); c.globalAlpha *= clamp(a, 0, 1);
  switch (cos.forma) {
    case 'stelle': star(c, x, y, s, s * 0.45, 5, t); fs(c, cos.colore, s * 0.2); break;
    case 'bolle': c.beginPath(); c.arc(x, y, s, 0, TAU); c.lineWidth = s * 0.25; c.strokeStyle = cos.colore; c.stroke(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(x - s * 0.35, y - s * 0.35, s * 0.25, 0, TAU); c.fill(); break;
    case 'cuori': drawHeart(c, x, y, s, cos.colore); break;
    case 'fiamme': c.fillStyle = rad(c, x, y, 0, s * 1.2, ['#fff3a0', cos.colore, rgba('#ff4d6d', 0)]); c.beginPath(); c.arc(x, y, s * 1.2, 0, TAU); c.fill(); break;
    case 'arcobaleno': c.fillStyle = `hsl(${(t * 120) % 360},90%,65%)`; c.beginPath(); c.arc(x, y, s, 0, TAU); c.fill(); break;
    case 'fulmini': c.beginPath(); c.moveTo(x - s * 0.3, y - s); c.lineTo(x + s * 0.3, y - s * 0.1); c.lineTo(x - s * 0.1, y); c.lineTo(x + s * 0.3, y + s); c.lineWidth = s * 0.35; c.strokeStyle = cos.colore; c.stroke(); break;
  }
  c.restore();
}

/* SVG moneta per l'interfaccia */
const COIN_SVG = '<svg class="ic-coin" viewBox="0 0 32 32" aria-hidden="true"><circle cx="17" cy="17" r="13.5" fill="#c98a00" stroke="#2b2140" stroke-width="2.5"/><circle cx="15.5" cy="15.5" r="13" fill="#ffd23f" stroke="#2b2140" stroke-width="2.5"/><circle cx="15.5" cy="15.5" r="8.8" fill="none" stroke="#e09400" stroke-width="1.8"/><path d="M15.5 9.5l1.8 3.7 4 .5-2.9 2.8.7 4-3.6-1.9-3.6 1.9.7-4-2.9-2.8 4-.5z" fill="#fff0a0" stroke="#d98a00" stroke-width="1.2" stroke-linejoin="round"/><ellipse cx="10" cy="9.5" rx="3" ry="1.4" fill="#fff" opacity=".8" transform="rotate(-40 10 9.5)"/></svg>';
