/* =========================================================
   ECHOES · Arena del Tempo — Interfaccia (SPA + router) v2
   ========================================================= */
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const view = $('#view');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (s) => { if (!s) return '—'; const d = new Date(s); return isNaN(d) ? s : d.toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' }); };
const stars = (n, max = 3) => '<span class="stars">' + Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('') + '</span>';
const coin = (n, cls = '') => `<span class="cn ${cls}">${COIN_SVG}<b>${n}</b></span>`;
const lvlStars = (l = 1) => `<span class="lvls">${'★'.repeat(Math.min(l, 5))}${l > 5 ? `<b>+${l - 5}</b>` : '☆'.repeat(5 - l)}</span>`;
const petStars = (n = 0) => n ? `<span class="pstars">${'★'.repeat(n)}</span>` : '';
const rarTag = (r) => `<span class="rar-tag" style="--rc:${RARITA[r]}">${r}</span>`;
const COLORI = ['#ff8a5c', '#8f7bff', '#4fd18b', '#ff5fa2', '#ffd84d', '#5cc8ff', '#ff4d6d', '#3ddbb0', '#7b8cff', '#ffcf5c', '#c8a2ff', '#ffffff'];
const AVATAR = ['🦊', '🐸', '🐼', '🐙', '🦄', '🐯', '🐧', '🦖', '🐝', '🐨', '🦉', '🐲'];
let game = null;
let perkKd = null; // tasti 1-2-3 della scelta potenziamenti

/* ---------------- canvas animati nell'interfaccia ---------------- */
const Live = { set: new Set(), raf: 0, t0: performance.now() };
function cv(kind, id, size, anim = true, extra = '') { return `<canvas class="cv-${kind}" data-k="${kind}" data-id="${id}" data-size="${size}" ${anim ? 'data-anim="1"' : ''} ${extra}></canvas>`; }
function drawCanvas(el, t) {
  const s = el._s, c = el._c; c.setTransform(el._dpr, 0, 0, el._dpr, 0, 0); c.clearRect(0, 0, s, s);
  const id = +el.dataset.id;
  switch (el.dataset.k) {
    case 'hero': { const p = DB.get('personaggi', id); if (p) drawHero(c, s * 0.48, s * 0.6, s * 0.26, { ...heroLook(p), look: { x: 0.35, y: 0.25 } }, t); break; }
    case 'class': drawHero(c, s * 0.48, s * 0.6, s * 0.26, { tipo: el.dataset.id, colore: el.dataset.col || CLASSI[el.dataset.id].colore, look: { x: 0.35, y: 0.25 }, seed: 1 }, t); break;
    case 'item': drawItem(c, DB.get('oggetti', id), s / 2, s / 2, s * 0.78, t); break;
    case 'pet': { const sp = DB.get('specie', id); if (!sp) break; const sil = el.dataset.sil === '1'; drawPet(c, s / 2, s * 0.6, s * 0.24, sil ? { ...sp, colore: '#cfc3e6', colore2: '#b9acd6', rarita: 'comune' } : sp, t, { seed: id, alpha: sil ? 0.5 : 1 }); break; }
    case 'egg': drawEgg(c, s / 2, s * 0.52, s * 0.28, DB.get('uova', id), t, 0, Math.sin(t * 2.5 + id) * 0.07); break;
    case 'cosm': drawCosm(c, DB.get('cosmetici', id), s / 2, s / 2, s, t); break;
    case 'chest': drawChest(c, s / 2, s * 0.6, s * 0.3, id, t, 0); break;
  }
}
function paint(root = document) {
  const dpr = Math.min(2, devicePixelRatio || 1);
  $$('canvas[data-k]', root).forEach(el => {
    if (el._c) return;
    const s = +el.dataset.size || 64; el._s = s; el._dpr = dpr;
    el.width = s * dpr; el.height = s * dpr; el.style.width = s + 'px'; el.style.height = s + 'px';
    el._c = el.getContext('2d');
    drawCanvas(el, (performance.now() - Live.t0) / 1000);
    if (el.dataset.anim) Live.set.add(el);
  });
  if (!Live.raf && Live.set.size) Live.raf = requestAnimationFrame(liveLoop);
}
function liveLoop(ts) {
  const t = (ts - Live.t0) / 1000;
  for (const el of Live.set) { if (!el.isConnected) { Live.set.delete(el); continue; } drawCanvas(el, t); }
  Live.raf = Live.set.size ? requestAnimationFrame(liveLoop) : 0;
}

/* ---------------- utilità UI ---------------- */
function toast(msg, type = '') {
  const t = document.createElement('div'); t.className = `toast ${type}`; t.innerHTML = msg;
  $('#toasts').appendChild(t); setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3000);
}
function modal(html, { onClose, closable = true, cls = '' } = {}) {
  const m = $('#modal');
  m.innerHTML = `<div class="modal-card pop ${cls}">${closable ? '<button class="modal-x" aria-label="Chiudi">✕</button>' : ''}${html}</div>`;
  m.classList.remove('hidden');
  const close = () => { m.classList.add('hidden'); m.innerHTML = ''; m.onkeydown = null; onClose && onClose(); };
  // si chiude cliccando lo sfondo, ma NON se il clic è iniziato dentro la finestra
  // (es. selezionare il testo di un campo trascinando il mouse fuori)
  m.onpointerdown = (e) => { m._downOnBg = e.target === m; };
  if (closable) { $('.modal-x', m).onclick = close; m.onclick = (e) => { if (e.target === m && m._downOnBg) close(); m._downOnBg = false; }; } else m.onclick = null;
  paint(m);
  return { el: m, close };
}
function closeModal() { const m = $('#modal'); m.classList.add('hidden'); m.innerHTML = ''; }
function countUp(el, to, ms = 900) {
  const from = 0, t0 = performance.now();
  const step = (ts) => { const k = Math.min(1, (ts - t0) / ms); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function confetti(n = 60) {
  const box = document.createElement('div'); box.className = 'confetti';
  for (let i = 0; i < n; i++) { const s = document.createElement('i'); s.style.left = Math.random() * 100 + '%'; s.style.background = COLORI[i % COLORI.length]; s.style.animationDelay = Math.random() * 0.6 + 's'; s.style.animationDuration = 1.8 + Math.random() * 1.4 + 's'; s.style.transform = `rotate(${Math.random() * 360}deg)`; box.appendChild(s); }
  document.body.appendChild(box); setTimeout(() => box.remove(), 3600);
}
function refreshTop() {
  const me = DB.me();
  $('#coinPill').innerHTML = coin(me ? me.monete : 0);
  $('#passPill').innerHTML = `⭐ <b>${me ? passLevel(me.pass_xp) : 1}</b>`;
  $('#soundBtn').textContent = DB.data.meta.sound ? '🔊' : '🔇';
  Sfx.on = DB.data.meta.sound;
  const n = me ? claimableCount() : 0;
  $$('#nav a[data-r="pass"]').forEach(a => a.classList.toggle('badge-dot', n > 0));
  $('#hubBtn').classList.toggle('badge-dot', n > 0);
  if (typeof updateCloudPill === 'function') updateCloudPill();

}
function expBar(cur, need, label = 'EXP', cls = 'exp') {
  const pct = Math.min(100, cur / need * 100);
  return `<div class="bar ${cls}"><span style="width:${pct}%"></span><em>${label} ${cur}/${need}</em></div>`;
}
function charCardMini(p, extra = '', size = 64) {
  const cls = CLASSI[p.tipo];
  return `<div class="hero-mini">${cv('hero', p.id, size, false)}<div><b>${esc(p.nome)}</b><small>${cls.icona} ${cls.nome} · Lv ${p.livello}</small>${extra}</div></div>`;
}
const MONDI = { 1: ['🌱', 'Le Terre Gentili', 'Prati, caverne e dolci minacciosi.'], 2: ['🌋', 'I Confini Selvaggi', 'Spiagge, vulcani e ghiacciai pieni di sorprese.'], 3: ['🌀', 'Il Regno Oscuro', 'La sfida più dura, fino all\'Abisso del Tempo.'] };
function missionUnlocked(m) {
  if (m.id === 1 || m.modalita === 'infinita') return true;
  const chars = DB.myChars().map(p => p.id);
  return DB.all('partite').some(pa => pa.id_missione === m.id - 1 && pa.esito === 'vittoria' && chars.includes(pa.id_personaggio));
}
function bestOf(m) {
  const chars = DB.myChars().map(p => p.id);
  const mine = DB.where('partite', pa => pa.id_missione === m.id && chars.includes(pa.id_personaggio));
  return { stelle: Math.max(0, ...mine.map(x => x.stelle)), punti: Math.max(0, ...mine.map(x => x.punteggio)) };
}
function bonusList(o, lvl = 1) {
  const m = itemMul(lvl), b = [];
  if (o.bonus_attacco) b.push(`⚔️ +${Math.round(o.bonus_attacco * m)}`); if (o.bonus_hp) b.push(`❤️ +${Math.round(o.bonus_hp * m)}`);
  if (o.bonus_velocita) b.push(`👟 ${o.bonus_velocita > 0 ? '+' : ''}${(o.bonus_velocita * m).toFixed(1)}`); if (o.bonus_cadenza) b.push(`⚡ +${Math.round(o.bonus_cadenza * m * 100)}%`);
  if (o.effetto) b.push(EFFETTI[o.effetto]);
  return b;
}
const bonusTxt = (o, l) => bonusList(o, l).join(' · ');
function giveItem(p, idO, q = 1) {
  const ex = DB.data.inventario.find(i => i.id_personaggio === p.id && i.id_oggetto === idO);
  if (ex) { ex.quantita += q; return ex; }
  const o = DB.get('oggetti', idO), eq = !equipped(p)[o.tipo];
  const rec = { id_personaggio: p.id, id_oggetto: idO, quantita: q, livello: 1, equipaggiato: eq };
  DB.data.inventario.push(rec); return rec;
}
function equipRec(p, rec, on) {
  const o = DB.get('oggetti', rec.id_oggetto);
  if (on) DB.data.inventario.forEach(i => { if (i.id_personaggio === p.id && DB.get('oggetti', i.id_oggetto).tipo === o.tipo) i.equipaggiato = false; });
  rec.equipaggiato = on; DB.save();
}
function claimableCount() {
  const me = DB.me(), lv = passLevel(me.pass_xp);
  const claimed = new Set(DB.where('riscatti_pass', r => r.id_giocatore === me.id).map(r => r.numero));
  let n = 0; for (let i = 1; i <= lv; i++) if (!claimed.has(i)) n++;
  return n + dailyQuests().filter(q => q.progresso >= q.sfida.target && !q.riscattata).length;
}
function bumpQuests(st) {
  dailyQuests().forEach(q => {
    if (q.ref.riscattata) return; const s = q.sfida; let inc = 0;
    switch (s.tipo) {
      case 'uccisioni': inc = st.totalKills; break; case 'eco': inc = st.echoKills; break; case 'eco_usi': inc = st.echoUses; break;
      case 'monete': inc = st.moneteBase; break; case 'forzieri': inc = st.forzieri; break; case 'vittorie': inc = st.esito === 'vittoria' ? 1 : 0; break;
      case 'partite': inc = 1; break; case 'stelle': inc = st.stelle; break; case 'nemico': inc = st.kills[s.id_nemico] || 0; break;
    }
    if (s.tipo === 'stage') { q.ref.progresso = Math.min(s.target, Math.max(q.ref.progresso, st.stageDone || 0)); return; }
    if (s.tipo === 'elite') inc = st.eliteKills || 0;
    q.ref.progresso = Math.min(s.target, q.ref.progresso + inc);
  });
}
function questsHtml(compact = false) {
  const qs = dailyQuests();
  const now = new Date(), mid = new Date(now); mid.setHours(24, 0, 0, 0); const ms = mid - now;
  return `<div class="quests ${compact ? 'compact' : ''}">
    <div class="q-head"><h3>📅 Missioni giornaliere</h3><span class="chip">⏱ nuove tra ${Math.floor(ms / 3600000)}h ${Math.floor(ms / 60000) % 60}m</span></div>
    ${qs.map(q => { const done = q.progresso >= q.sfida.target; return `
      <div class="quest ${q.riscattata ? 'claimed' : done ? 'ready' : ''}">
        <div class="q-body"><b>${esc(q.sfida.descrizione)}</b>${expBar(q.progresso, q.sfida.target, '', 'quest')}</div>
        <div class="q-rew">${coin(q.sfida.ricompensa_monete, 'sm')}<span class="xp">+${q.sfida.ricompensa_xp} ⭐</span></div>
        ${q.riscattata ? '<span class="q-done">✔</span>' : `<button class="btn sm ${done ? 'yellow pulse' : ''}" data-quest="${q.id_sfida}" ${done ? '' : 'disabled'}>${done ? 'Riscatta' : '…'}</button>`}
      </div>`; }).join('')}
  </div>`;
}
function bindQuests(root, after) {
  $$('[data-quest]', root).forEach(b => b.onclick = () => {
    const q = dailyQuests().find(x => x.id_sfida === +b.dataset.quest); if (!q || q.riscattata) return;
    const me = DB.me(), lvBefore = passLevel(me.pass_xp);
    q.ref.riscattata = true; me.monete += q.sfida.ricompensa_monete; me.pass_xp += q.sfida.ricompensa_xp; DB.save();
    Sfx.play('buy'); toast(`Sfida completata! ${coin(q.sfida.ricompensa_monete, 'sm')} +${q.sfida.ricompensa_xp} ⭐`, 'ok');
    if (passLevel(me.pass_xp) > lvBefore) { setTimeout(() => toast(`⭐ Pass livello <b>${passLevel(me.pass_xp)}</b>! Riscatta le ricompense`, 'ok'), 600); Sfx.play('level'); }
    refreshTop(); after && after();
  });
}

/* ================= SCELTA MODALITÀ ================= */
function nextMission() { return storyMissions().filter(missionUnlocked).pop(); }
function modeChooser() {
  const me = DB.me(), next = nextMission(), best = bestStage(me.id), sm = storyMissions();
  const done = sm.filter(m => DB.where('partite', pa => pa.id_missione === m.id && pa.esito === 'vittoria' && DB.myChars().some(c => c.id === pa.id_personaggio)).length).length;
  const mo = modal(`<h2>🎮 Scegli la modalità</h2>
    <div class="modes">
      <a class="mode-card story" href="#/partita/${next.id}"><span class="mode-ico">📖</span><b>Storia</b><small>Continua: ${next.icona} ${esc(next.titolo)}</small>
        <div class="bar exp"><span style="width:${done / sm.length * 100}%"></span><em>${done}/${sm.length} missioni</em></div></a>
      <a class="mode-card endless" href="#/partita/${ENDLESS_ID}"><span class="mode-ico">♾️</span><b>Infinita</b><small>Stage senza fine: quanto resisti?</small>
        <span class="mode-best">🏅 Record: <b>${best ? 'stage ' + best : '—'}</b></span></a>
    </div>`, { cls: 'mode-modal' });
  $$('a', mo.el).forEach(a => a.addEventListener('click', () => Sfx.play('click')));
}
$('#tbPlay').addEventListener('click', (e) => { e.preventDefault(); if (DB.me()) { closeHub(); modeChooser(); } });

/* ================= PAGINE ================= */
function pageHome() {
  const me = DB.me(), p = DB.activeChar(), g = me.id_gilda ? DB.get('gilde', me.id_gilda) : null, st = charStats(p);
  const pet = DB.activePet(), sp = pet && DB.get('specie', pet.id_specie);
  const totStelle = storyMissions().reduce((s, m) => s + bestOf(m).stelle, 0), maxStelle = storyMissions().length * 3;
  const lv = passLevel(me.pass_xp), into = me.pass_xp - (lv - 1) * PASS_XP_LVL;
  view.innerHTML = `
  <section class="hero-banner card">
    <div class="hero-text">
      <span class="tag">🎮 Gioco originale</span>
      <h1 class="title-big">ECHOES<span>Arena del Tempo</span></h1>
      <p class="lead-short">Fermati per sparare · <kbd>SPAZIO</kbd> o 🌀 per l'<b class="echo-word">Eco</b></p>
      <p class="lead">Combatti orde di mostri buffi insieme al <b>tuo passato</b>! <b>Fermati per sparare</b>, poi muoviti: premi <kbd>SPAZIO</kbd> e la tua <b class="echo-word">Eco</b> ripeterà i tuoi passi sparando al posto tuo. 💥</p>
      <div class="row"><button class="btn big yellow wobble" id="playNow">▶ GIOCA ORA</button><a class="btn" href="#/partita/${ENDLESS_ID}">♾️ Infinita</a><a class="btn" href="#/gioca">🗺️ Missioni</a></div>
    </div>
    <div class="hero-art"><canvas id="heroArt"></canvas></div>
  </section>
  ${guestBanner()}
  <section class="grid-3">
    <div class="card player-card">
      <div class="avatar">${me.avatar}</div>
      <div><h3>${esc(me.username)}</h3>
      <p class="muted small">${g ? `${g.emblema} ${esc(g.nome)}` : 'Nessuna gilda — <a href="#/gilde">unisciti!</a>'}</p>
      <div class="chips">${coin(me.monete)}<span class="chip">⭐ ${totStelle}/${maxStelle}</span><span class="chip">♾️ ${bestStage(me.id) || '—'}</span><span class="chip">🏆 ${playerTotalScore(me.id)}</span></div></div>
    </div>
    <a class="card char-card" href="#/personaggio/${p.id}">
      ${charCardMini(p, '', 72)}${expBar(p.esperienza, expNeeded(p.livello))}
      <div class="chips"><span class="chip">❤️ ${st.hp}</span><span class="chip">⚔️ ${st.atk}</span><span class="chip">👟 ${st.vel}</span>${p.punti_abilita ? `<span class="chip hot">+${p.punti_abilita} punti!</span>` : ''}</div>
    </a>
    <a class="card pet-card" href="#/pet">
      ${sp ? `<div class="hero-mini">${cv('pet', sp.id, 72)}<div><b>${esc(pet.nome)}</b><small>${rarTag(sp.rarita)} Lv ${pet.livello}</small><small>${esc(sp.descrizione)}</small></div></div>`
        : `<div class="hero-mini">${cv('egg', 1, 72)}<div><b>Nessun pet</b><small>Compra un uovo e fai nascere un amico!</small></div></div>`}
    </a>
  </section>
  <section class="grid-2">
    <div class="card">${questsHtml(true)}</div>
    <a class="card pass-mini" href="#/pass"><h3>⭐ Pass battaglia</h3><div class="pass-lv"><span>${lv}</span><small>/ ${PASS_MAX}</small></div>
      ${expBar(lv >= PASS_MAX ? PASS_XP_LVL : into, PASS_XP_LVL, 'XP', 'pass')}<p class="muted small">${claimableCount() ? `🎁 Hai <b>${claimableCount()}</b> ricompense da riscattare!` : 'Gioca per guadagnare XP e sbloccare ricompense.'}</p></a>
  </section>
  <section class="tiles">
    ${[['#/gioca', '🗺️', 'Missioni', 'mint'], ['#/personaggi', '🧙', 'Eroi', 'purple'], ['#/negozio', '🛒', 'Negozio', 'yellow'], ['#/pet', '🐾', 'Pet', 'pink'],
       ['#/pass', '⭐', 'Pass', 'sky'], ['#/gilde', '🛡️', 'Gilde', 'orange'], ['#/classifica', '🏆', 'Classifica', 'ink'], ['#/cerca', '🔍', 'Cerca', 'cream']]
      .map(([h, i, n, c]) => `<a class="tile ${c}" href="${h}"><span>${i}</span><b>${n}</b></a>`).join('')}
  </section>`;
  paint(view); bindQuests(view, pageHome);
  $('#playNow').onclick = modeChooser;
  const el = $('#heroArt'), c = el.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), W = 340, H = 270;
  el.width = W * dpr; el.height = H * dpr; el.style.width = W + 'px'; el.style.height = H + 'px'; c.scale(dpr, dpr);
  const look = heroLook(p), t0 = performance.now();
  const loop = (ts) => {
    if (!el.isConnected) return;
    const t = (ts - t0) / 1000; c.clearRect(0, 0, W, H);
    const P = (tt) => ({ x: 170 + Math.cos(tt * 1.1) * 80, y: 150 + Math.sin(tt * 2.2) * 38 });
    c.strokeStyle = 'rgba(47,216,255,.6)'; c.lineWidth = 4; c.setLineDash([2, 10]); c.lineCap = 'round'; c.beginPath();
    for (let k = 0; k <= 30; k++) { const q = P(t - 1.3 + k / 30 * 1.3); k ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y); } c.stroke(); c.setLineDash([]);
    const e = P(t - 1.3), h = P(t), hp = P(t - 0.02);
    drawHero(c, e.x, e.y, 30, { ...look, ghost: true, alpha: 0.6, moving: true, look: { x: 0.5, y: 0 }, aura: null }, t);
    if (sp) { const q = P(t - 0.45); drawPet(c, q.x - 10, q.y + 22, 15, sp, t, { moving: true }); }
    drawHero(c, h.x, h.y, 34, { ...look, moving: true, look: { x: Math.sign(h.x - hp.x) || 1, y: 0 } }, t);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function pageMissioni() {
  const p = DB.activeChar(), me = DB.me(), sm = storyMissions(), best = bestStage(me.id);
  const myIds = DB.myChars().map(c => c.id);
  const lastRuns = DB.where('partite', pa => pa.id_missione === ENDLESS_ID && myIds.includes(pa.id_personaggio)).sort((a, b) => b.data_inizio.localeCompare(a.data_inizio)).slice(0, 3);
  const missionCard = (m) => {
    const ok = missionUnlocked(m), b = bestOf(m);
    const obj = DB.where('obiettivi', o => o.id_missione === m.id).sort((a, c) => a.numero - c.numero);
    const nem = [...new Set(DB.where('comparse', c => c.id_missione === m.id).map(c => c.id_nemico))].map(id => DB.get('nemici', id));
    return `<article class="card mission ${ok ? '' : 'locked'}" style="--amb:${m.ambientazione}">
      <div class="m-top"><span class="m-icon">${m.icona}</span><div><h3>${m.id}. ${esc(m.titolo)}</h3><div class="diff">${'🔥'.repeat(Math.min(5, m.difficolta))}${m.difficolta > 5 ? `<b class="hot">+${m.difficolta - 5}</b>` : `<span>${'·'.repeat(5 - m.difficolta)}</span>`}</div></div>${stars(b.stelle)}</div>
      <p>${esc(m.descrizione)}</p>
      <ul class="obj">${obj.map(o => `<li>${o.numero}. ${esc(o.descrizione)}</li>`).join('')}</ul>
      <div class="chips"><span class="chip">🌊 ${m.ondate} ondate</span>${coin('+' + m.ricompensa_monete, 'sm')}<span class="chip">✨ +${m.ricompensa_exp}</span>${b.punti ? `<span class="chip">🏆 ${b.punti}</span>` : ''}</div>
      <div class="foes">${nem.map(n => `<span title="${esc(n.nome)}" style="background:${n.colore}"></span>`).join('')}<small>${nem.map(n => esc(n.nome)).join(', ')}</small></div>
      ${ok ? `<a class="btn yellow" href="#/partita/${m.id}">▶ Gioca</a>` : `<button class="btn" disabled>🔒 Completa la missione ${m.id - 1}</button>`}
    </article>`;
  };
  const worlds = [1, 2, 3].map(w => {
    const list = sm.filter(m => m.mondo === w), st = list.reduce((a, m) => a + bestOf(m).stelle, 0), open = list.some(missionUnlocked);
    const [ic, nome, desc] = MONDI[w];
    return `<section class="world ${open ? '' : 'locked'}"><div class="world-head"><span class="world-ico">${ic}</span><div><h2>Mondo ${w} · ${nome}</h2><p>${desc}</p></div><span class="chip">⭐ ${st}/${list.length * 3}</span></div>
      <div class="missions">${list.map(missionCard).join('')}</div></section>`;
  }).join('');
  view.innerHTML = `
  <div class="page-head"><h2>🎮 Gioca</h2><p>Scegli la modalità: la <b>Storia</b> con ${sm.length} missioni in 3 mondi, oppure la modalità <b>Infinita</b>.</p></div>
  <div class="mode-row">
    <a class="card mode-big story" href="#world-1"><span class="mode-ico">📖</span><div><h3>Storia</h3><p>${sm.filter(missionUnlocked).length}/${sm.length} missioni sbloccate · ⭐ ${sm.reduce((a, m) => a + bestOf(m).stelle, 0)}/${sm.length * 3}</p></div>
      <span class="btn yellow sm">Continua: ${nextMission().icona} ${nextMission().id}</span></a>
    <div class="card mode-big endless"><span class="mode-ico spin">♾️</span><div><h3>Modalità Infinita</h3><p>Stage senza fine: ogni stage superato i nemici diventano più forti, ogni 5 stage arriva un boss. Gioca finché non vieni sconfitto!</p>
      <div class="chips"><span class="chip">🏅 Record: <b>${best ? 'stage ' + best : 'nessuno'}</b></span>${lastRuns.map(r => `<span class="chip">stage ${r.stage}</span>`).join('')}</div></div>
      <a class="btn big yellow" href="#/partita/${ENDLESS_ID}">♾️ Gioca</a></div>
  </div>
  <div class="card active-bar">${charCardMini(p, `<a class="link" href="#/personaggi">cambia eroe →</a>`)}<div class="row">${cv('chest', 0, 54)}${cv('chest', 1, 54)}${cv('chest', 2, 54)}</div></div>
  <div id="world-1"></div>${worlds}`;
  $('.mode-big.story').onclick = (e) => { e.preventDefault(); location.hash = `#/partita/${nextMission().id}`; };
  paint(view);
}

function clearPerkKeys() { if (perkKd) { document.removeEventListener('keydown', perkKd); perkKd = null; } }
function perkModal(perks) {
  const show = (list) => {
    const cost = game.rerollCost();
    const mo = modal(`<div class="perk-wrap"><h2 class="shine-title">✨ Ondata superata!</h2><p class="muted">Scegli un potenziamento <span class="kbd-hint">(tasti 1 · 2 · 3)</span></p>
      <div class="perks">${list.map((k, i) => `<button class="perk r-${k.rar}" data-i="${i}" style="--rc:${RARITA[k.rar]};--d:${i * 0.09}s">
        <span class="perk-rar">${k.rar}</span><span class="perk-ico">${k.icona}</span><b>${k.nome}</b><small>${k.text}</small>
        <span class="perk-lv">${k.lv ? `Lv ${k.lv} → ${k.lv + 1}` : 'NUOVO'}</span><span class="perk-key">${i + 1}</span></button>`).join('')}</div>
      <div class="perk-foot"><div class="perk-owned">${game.perkList.map(x => `<span class="pk" style="--rc:${RARITA[x.rar]}" title="${x.id}">${x.icona}<i>${x.lv}</i></span>`).join('') || '<span class="muted small">Nessun potenziamento ancora</span>'}</div>
      <button class="btn sm" id="reroll" ${game.coins < cost ? 'disabled' : ''}>🎲 Cambia carte · ${coin(cost, 'sm')}</button></div></div>`, { closable: false, cls: 'perk-modal' });
    const pick = (i) => { if (!game || !list[i]) return; Sfx.play('click'); clearPerkKeys(); mo.close(); game.applyPerk(list[i]); };
    $$('.perk', mo.el).forEach(b => b.onclick = () => pick(+b.dataset.i));
    clearPerkKeys();
    perkKd = (e) => { if (['1', '2', '3'].includes(e.key)) pick(+e.key - 1); };
    document.addEventListener('keydown', perkKd);
    $('#reroll', mo.el).onclick = () => { const nl = game && game.reroll(); if (nl) show(nl); };
  };
  show(perks);
}

function pagePartita(id) {
  const m = DB.get('missioni', +id);
  if (!m || !missionUnlocked(m)) { location.hash = '#/gioca'; return; }
  const p = DB.activeChar(), st = charStats(p), pet = DB.activePet(), endless = m.modalita === 'infinita', best = bestStage(DB.me().id);
  document.body.classList.add('playing');
  view.innerHTML = `
  <div class="game-wrap">
    <canvas id="gameCanvas"></canvas>
    <div class="hud">
      <div class="hud-left"><div class="hud-hero">${charCardMini(p, '', 44)}</div><div class="bar hp"><span id="hpBar"></span><em id="hpTxt"></em></div><div class="hud-perks" id="hudPerks"></div></div>
      <div class="hud-mid"><b id="waveTxt"></b><div class="bar boss hidden" id="bossWrap"><span id="bossBar"></span><em id="bossName">👑 BOSS</em></div></div>
      <div class="hud-right"><span class="chip" id="stance">🎯 Fermo: spari</span><span class="chip">🏆 <b id="scoreTxt">0</b></span><span class="chip">${COIN_SVG}<b id="coinTxt">0</b></span><span class="chip" id="lootChip">🎁 <b id="lootTxt">0</b></span><button class="icon-btn" id="pauseBtn" title="Pausa (P)">⏸</button></div>
    </div>
    <div class="hud-obj card" id="objBox"></div>
    <button class="echo-btn" id="echoBtn" aria-label="Crea Eco"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" class="track"/><circle cx="50" cy="50" r="44" class="fill" id="echoRing"/></svg><span>🌀</span><small>ECO</small></button>
    <div class="mobile-hint">Trascina per muoverti · lascia per sparare · 🌀 Eco</div>
  </div>`;
  paint(view);
  const nemici = {}; DB.all('nemici').forEach(n => nemici[n.id] = n);
  const E = (i) => document.getElementById(i);
  const hpBar = E('hpBar'), hpTxt = E('hpTxt'), waveTxt = E('waveTxt'), scoreTxt = E('scoreTxt'), coinTxt = E('coinTxt'), ring = E('echoRing'), echoBtn = E('echoBtn'), objBox = E('objBox'), stance = E('stance'), lootTxt = E('lootTxt'), hudPerks = E('hudPerks');
  const CIRC = 2 * Math.PI * 44; ring.style.strokeDasharray = CIRC;
  let lastLoot = 0, lastPerks = '';
  const pauseMenu = () => {
    if (!game || game.state !== 'playing') return;
    game.pause();
    const mo = modal(`<h2>⏸ Pausa</h2><p class="muted">${esc(m.titolo)}</p>
      <div class="col"><button class="btn yellow big" id="resume">▶ Riprendi</button><button class="btn" id="restart">🔁 Ricomincia</button><a class="btn" href="#/gioca">🚪 ${endless ? 'Termina la corsa' : 'Esci dalla missione'}</a></div>
      <div class="help-mini"><p><kbd>WASD</kbd> muoviti · <b>fermo</b> = spari · <kbd>SPAZIO</kbd> Eco · <kbd>P</kbd> pausa</p></div>`, { onClose: () => game && game.resume() });
    $('#resume', mo.el).onclick = () => { closeModal(); game.resume(); };
    $('#restart', mo.el).onclick = () => { closeModal(); router(); };
  };
  game = new Game(E('gameCanvas'), {
    char: p, stats: st, look: heroLook(p), mission: m, nemici, oggetti: DB.all('oggetti'), endless,
    pet: pet ? { specie: DB.get('specie', pet.id_specie), livello: pet.livello, nome: pet.nome, stelle: pet.stelle || 0, power: petPower(pet) } : null,
    comparse: DB.where('comparse', c => c.id_missione === m.id),
    obiettivi: DB.where('obiettivi', o => o.id_missione === m.id).sort((a, b) => a.numero - b.numero),
    onPause: pauseMenu,
    onHud: (h) => {
      hpBar.style.width = (h.hp / h.maxHp * 100) + '%'; hpTxt.textContent = `${Math.ceil(h.hp)} / ${Math.round(h.maxHp)}${h.shield ? ` · 🫧${h.shield}` : ''}`;
      waveTxt.textContent = h.endless ? `♾️ Stage ${h.wave}${best ? ` · record ${best}` : ''} · ${Math.floor(h.time)}s` : `Ondata ${h.wave}/${h.ondate} · ${Math.floor(h.time)}s`;
      waveTxt.classList.toggle('record', h.endless && best > 0 && h.wave > best);
      scoreTxt.textContent = h.score; coinTxt.textContent = h.coins; lootTxt.textContent = h.loot;
      if (h.loot !== lastLoot) { lastLoot = h.loot; E('lootChip').classList.remove('bump'); void E('lootChip').offsetWidth; E('lootChip').classList.add('bump'); }
      stance.textContent = h.moving ? '🏃 In movimento' : '🎯 Fermo: spari'; stance.classList.toggle('moving', h.moving);
      ring.style.strokeDashoffset = CIRC * (1 - h.echo); echoBtn.classList.toggle('ready', h.echo >= 1);
      E('bossWrap').classList.toggle('hidden', h.boss == null); if (h.bossName) E('bossName').textContent = '👑 ' + h.bossName.toUpperCase(); if (h.boss != null) E('bossBar').style.width = (h.boss * 100) + '%';
      const pk = h.perks.map(x => x.id + x.lv).join(); if (pk !== lastPerks) { lastPerks = pk; hudPerks.innerHTML = h.perks.map(x => `<span class="pk" style="--rc:${RARITA[x.rar]}">${x.icona}<i>${x.lv}</i></span>`).join(''); }
      objBox.innerHTML = h.obj.map(o => `<div class="${o.done ? 'done' : ''}"><i>${o.done ? '⭐' : '☆'}</i><span>${esc(o.d)}</span><b>${o.label}</b></div>`).join('');
    },
    onPerk: perkModal,
    onEnd: (res) => endMatch(m, p, res),
  });
  echoBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); game.triggerEcho(); });
  E('pauseBtn').onclick = pauseMenu;
  if (m.id === 1 && !DB.data.meta.tutDone) startTutorial(game);
}

/* Tutorial della prima missione: un consiglio alla volta, avanza quando il giocatore lo fa davvero */
function startTutorial(g) {
  const touch = matchMedia('(pointer: coarse)').matches;
  const box = document.createElement('div'); box.className = 'tut'; document.querySelector('.game-wrap').appendChild(box);
  const steps = [
    { t: touch ? '👆 Trascina il dito per muoverti' : '⌨️ Muoviti con WASD o le frecce', done: () => g.p.moving },
    { t: '🎯 Fermati per sparare! Spari da solo al nemico più vicino', done: () => g.totalKills >= 2 },
    { t: touch ? '🌀 Tocca il pulsante 🌀 per creare la tua Eco' : '🌀 Premi SPAZIO per creare la tua Eco', done: () => g.echoUses > 0 },
    { t: '✨ La tua Eco ripete i tuoi passi e spara per te. Sconfiggi tutti i nemici!', done: (k) => k > 22 },
  ];
  let i = -1, k = 0;
  const show = () => { i++; k = 0; if (i >= steps.length) { box.remove(); DB.data.meta.tutDone = true; DB.save(); return false; } box.textContent = steps[i].t; box.classList.remove('pop'); void box.offsetWidth; box.classList.add('pop'); return true; };
  show();
  const iv = setInterval(() => {
    if (game !== g || g.dead || !document.body.contains(box)) { clearInterval(iv); box.remove(); return; }
    if (g.state !== 'playing') return;
    k++; if (steps[i].done(k) && k > 4 && !show()) clearInterval(iv);
  }, 200);
}

function endMatch(m, p, res) {
  const me = DB.me(), win = res.esito === 'vittoria', endless = !!res.endless, oldBest = bestStage(me.id);
  const bonusGilda = me.id_gilda ? 1.1 : 1;
  const monete = Math.round((res.monete + (win ? m.ricompensa_monete : 0) + (endless ? res.stageDone * 12 : 0)) * bonusGilda);
  const exp = res.xp + (win ? m.ricompensa_exp : endless ? res.stageDone * 18 : Math.round(m.ricompensa_exp * 0.2));
  const passXp = Math.round(res.punteggio / 8) + (win ? 60 : 15) + (endless ? res.stageDone * 6 : 0);
  const part = DB.insert('partite', { data_inizio: new Date().toISOString().slice(0, 19), durata: res.durata, punteggio: res.punteggio, esito: res.esito,
    stelle: res.stelle, monete_raccolte: monete, forzieri_aperti: res.forzieri, stage: endless ? res.stage : null, id_personaggio: p.id, id_missione: m.id });
  Object.entries(res.kills).forEach(([idn, q]) => DB.data.abbattimenti.push({ id_partita: part.id, id_nemico: +idn, quantita: q }));
  const lootCount = {}; res.loot.forEach(id => lootCount[id] = (lootCount[id] || 0) + 1);
  Object.entries(lootCount).forEach(([id, q]) => { DB.data.bottini.push({ id_partita: part.id, id_oggetto: +id, quantita: q }); giveItem(p, +id, q); });
  me.monete += monete;
  const passBefore = passLevel(me.pass_xp); me.pass_xp += passXp; const passAfter = passLevel(me.pass_xp);
  p.esperienza += exp; let lv = 0;
  while (p.esperienza >= expNeeded(p.livello)) { p.esperienza -= expNeeded(p.livello); p.livello++; p.hp_max += 5; p.attacco += 1; p.punti_abilita += 2; lv++; }
  const pet = DB.activePet(); let petLv = 0;
  if (pet && pet.livello < MAX_PET_LVL) { pet.esperienza += Math.round(exp / 2) + 10; while (pet.livello < MAX_PET_LVL && pet.esperienza >= petExpNeeded(pet.livello)) { pet.esperienza -= petExpNeeded(pet.livello); pet.livello++; petLv++; } }
  bumpQuests(res);
  DB.save(); refreshTop();
  if (Cloud.enabled && Cloud.user) { Cloud.submitScore(m, p, res); Cloud.flush(); }
  const nextM = DB.get('missioni', m.id + 1);
  const mo = modal(`
    <div class="result ${win || (endless && res.stage > oldBest) ? 'win' : 'lose'}">
      <h2>${endless ? (res.stage > oldBest ? '🏅 Nuovo record!' : '♾️ Fine corsa!') : win ? '🎉 Vittoria!' : '💫 Sconfitta…'}</h2>
      ${endless ? `<div class="stage-big"><small>Stage raggiunto</small><b>${res.stage}</b><span>${oldBest ? `record precedente: ${oldBest}` : 'primo record!'}</span></div>` : ''}
      <div class="big-stars">${stars(res.stelle)}</div>
      <div class="res-grid">
        <div><small>Punteggio</small><b data-count="${res.punteggio}">0</b></div><div><small>Tempo</small><b>${res.durata}s</b></div>
        <div><small>Nemici</small><b data-count="${res.totalKills}">0</b></div><div><small>Con l'Eco</small><b data-count="${res.echoKills}">0</b></div>
        <div><small>Monete</small><b>${coin('+' + monete)}</b></div><div><small>Esperienza</small><b>+${exp} ✨</b></div>
      </div>
      ${res.loot.length ? `<div class="loot"><h3>🎁 Bottino dai forzieri</h3><div class="loot-row">${Object.entries(lootCount).map(([id, q], i) => { const o = DB.get('oggetti', +id); return `<div class="loot-it" style="--rc:${RARITA[o.rarita]};--d:${0.3 + i * 0.15}s">${cv('item', o.id, 64)}<small>${esc(o.nome)}${q > 1 ? ` ×${q}` : ''}</small></div>`; }).join('')}</div></div>` : ''}
      <div class="pass-gain"><span>⭐ Pass +${passXp} XP</span>${passAfter > passBefore ? `<b class="hot">Livello ${passAfter}!</b>` : ''}</div>
      ${bonusGilda > 1 ? '<p class="muted small">Bonus gilda +10% monete 🛡️</p>' : ''}
      ${lv ? `<div class="levelup">⬆️ ${esc(p.nome)} sale al livello <b>${p.livello}</b>! +${lv * 2} punti abilità</div>` : ''}
      ${petLv ? `<div class="levelup pet">🐾 ${esc(pet.nome)} sale al livello <b>${pet.livello}</b>!</div>` : ''}
      <ul class="obj res-obj">${res.obiettivi.map(o => `<li class="${o.done ? 'done' : ''}">${o.done ? '⭐' : '☆'} ${esc(o.descrizione)}</li>`).join('')}</ul>
      <div class="row center">
        <button class="btn" id="again">🔁 Riprova</button>
        ${!endless && win && nextM && nextM.modalita !== 'infinita' ? `<a class="btn yellow" href="#/partita/${nextM.id}">Prossima ▶</a>` : ''}
        ${lv ? `<a class="btn mint" href="#/personaggio/${p.id}">Usa i punti</a>` : ''}
        <a class="btn" href="#/gioca">🗺️ Missioni</a>
      </div>
      ${(window.ECHOES_CONFIG || {}).portal ? '' : '<button class="btn sm share-btn" id="share">📤 Sfida un amico</button>'}
    </div>`, { closable: false });
  if ($('#share', mo.el)) $('#share', mo.el).onclick = () => shareScore(endless ? { stage: res.stage } : { mission: m.nome, punti: res.punteggio, stelle: res.stelle });
  $$('[data-count]', mo.el).forEach(el => countUp(el, +el.dataset.count));
  if (win || (endless && res.stage > oldBest)) confetti(70);
  if (lv || petLv) setTimeout(() => Sfx.play('level'), 900);
  $('#again', mo.el).onclick = () => { closeModal(); router(); };
}

/* Condividi il risultato: menu "Condividi" del telefono, altrimenti copia il testo con il link */
async function shareScore(r) {
  const url = location.origin + location.pathname;
  const en = window.LANG === 'en', T2 = window.T || (x => x);
  const text = r.stage
    ? (en ? `I reached stage ${r.stage} in ECHOES Endless mode! ♾️ Can you beat me?` : `Ho raggiunto lo stage ${r.stage} nella modalità Infinita di ECHOES! ♾️ Riesci a battermi?`)
    : (en ? `I scored ${r.punti} points ${'⭐'.repeat(r.stelle)} in "${T2(r.mission)}" on ECHOES! Can you beat me?` : `Ho fatto ${r.punti} punti ${'⭐'.repeat(r.stelle)} in "${r.mission}" su ECHOES! Riesci a battermi?`);
  try {
    if (navigator.share) { await navigator.share({ title: 'ECHOES', text, url }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try { await navigator.clipboard.writeText(text + ' ' + url); toast('📋 Copiato! Incollalo in chat o sui social', 'ok'); }
  catch (e) { toast(text + ' ' + url); }
}

/* ---------- Eroi ---------- */
function pagePersonaggi() {
  const mine = DB.myChars(), active = DB.activeChar();
  view.innerHTML = `
  <div class="page-head"><h2>🧙 I tuoi Eroi</h2><p>6 classi diverse: ogni <b>Personaggio</b> è un Guerriero, Mago, Arciere, Ninja, Paladino o Alchimista.</p></div>
  <div class="heroes">
    ${mine.map(p => { const st = charStats(p), cls = CLASSI[p.tipo]; return `
    <article class="card hero-card ${p.id === active.id ? 'active' : ''}" style="--hc:${p.colore}">
      ${p.id === active.id ? '<span class="badge">ATTIVO</span>' : ''}${p.punti_abilita ? `<span class="badge hot left">+${p.punti_abilita}</span>` : ''}
      <div class="pedestal">${cv('hero', p.id, 140, p.id === active.id)}</div>
      <h3>${esc(p.nome)}</h3><p class="muted">${cls.icona} ${cls.nome} · Livello ${p.livello}</p>
      ${expBar(p.esperienza, expNeeded(p.livello))}
      <div class="chips"><span class="chip">❤️ ${st.hp}</span><span class="chip">⚔️ ${st.atk}</span><span class="chip">👟 ${st.vel}</span></div>
      <div class="row center">${p.id !== active.id ? `<button class="btn yellow sm" data-act="${p.id}">Usa</button>` : ''}<a class="btn sm" href="#/personaggio/${p.id}">Equipaggia</a></div>
    </article>`; }).join('')}
    ${mine.length < MAX_HEROES ? `<button class="card hero-card new" id="newHero"><span>＋</span><b>Nuovo eroe</b><small>${mine.length}/${MAX_HEROES}</small></button>` : ''}
  </div>`;
  paint(view);
  $$('[data-act]').forEach(b => b.onclick = () => { DB.data.meta.activeChar = +b.dataset.act; DB.save(); toast('Eroe attivo cambiato!'); pagePersonaggi(); });
  const nb = $('#newHero'); if (nb) nb.onclick = () => heroCreator(false);
}

function heroCreator(first, onDone) {
  let tipo = 'guerriero', colore = CLASSI.guerriero.colore, avatar = AVATAR[0];
  const mo = modal(`
    <h2>${first ? '👋 Benvenuto in ECHOES!' : '✨ Crea un nuovo eroe'}</h2>
    ${first ? `<label class="fld">Il tuo nome da giocatore${Cloud.enabled ? ' <small class="muted">(visibile a tutti: 3-20 lettere, numeri, _ . -)</small>' : ''}<input id="uname" maxlength="20" placeholder="es. SuperGiulia" autocomplete="off" value="${esc(Cloud.profile ? Cloud.profile.username : ((window.ECHOES_CONFIG || {}).portal ? (window.LANG === 'en' ? 'Player' : 'Giocatore') + Math.floor(1000 + Math.random() * 9000) : ''))}"></label>
      <div class="fld">Avatar<div class="avatars">${AVATAR.map((a, i) => `<button class="av ${i ? '' : 'sel'}" data-av="${a}">${a}</button>`).join('')}</div></div>` : ''}
    <div class="fld">Classe<div class="classes">${Object.entries(CLASSI).map(([k, c]) => `
      <button class="cls ${k === tipo ? 'sel' : ''}" data-cls="${k}">${cv('class', k, 76, true, `data-col="${c.colore}"`)}<b>${c.icona} ${c.nome}</b><small>${c.desc}</small>
      <span class="chips"><span class="chip">❤️ ${c.hp}</span><span class="chip">⚔️ ${c.atk}</span><span class="chip">👟 ${c.vel}</span></span></button>`).join('')}</div></div>
    <label class="fld">Nome dell'eroe<input id="hname" maxlength="18" placeholder="es. Biscottone" autocomplete="off"></label>
    <div class="fld">Colore<div class="colors">${COLORI.map(c => `<button class="col-dot" data-col="${c}" style="background:${c}"></button>`).join('')}</div></div>
    <button class="btn yellow big full" id="createHero">${first ? '🚀 Inizia l\'avventura' : 'Crea eroe'}</button>`, { closable: !first, cls: 'wide' });
  const setPrev = () => $$('canvas[data-k="class"]', mo.el).forEach(el => { el.dataset.col = el.dataset.id === tipo ? colore : CLASSI[el.dataset.id].colore; });
  $$('.cls', mo.el).forEach(b => b.onclick = () => { tipo = b.dataset.cls; colore = CLASSI[tipo].colore; $$('.cls', mo.el).forEach(x => x.classList.toggle('sel', x === b)); setPrev(); Sfx.play('click'); });
  $$('.col-dot', mo.el).forEach(b => b.onclick = () => { colore = b.dataset.col; $$('.col-dot', mo.el).forEach(x => x.classList.toggle('sel', x === b)); setPrev(); Sfx.play('click'); });
  $$('.av', mo.el).forEach(b => b.onclick = () => { avatar = b.dataset.av; $$('.av', mo.el).forEach(x => x.classList.toggle('sel', x === b)); });
  if (Cloud.profile) { avatar = Cloud.profile.avatar; $$('.av', mo.el).forEach(x => x.classList.toggle('sel', x.dataset.av === avatar)); }
  $('#createHero', mo.el).onclick = async (ev) => {
    Sfx.init();
    const hname = $('#hname', mo.el).value.trim() || (window.LANG === 'en' ? { guerriero: 'Grumbles', mago: 'Sugarplum', arciere: 'Bolt', ninja: 'Shadow', paladino: 'Sir Cookie', alchimista: 'Bubbles' } : { guerriero: 'Brontolo', mago: 'Zuccherino', arciere: 'Saetta', ninja: 'Ombretta', paladino: 'Sir Biscotto', alchimista: 'Bollicina' })[tipo];
    if (first) {
      const u = $('#uname', mo.el).value.trim();
      if (u.length < 3) { toast('Il nome deve avere almeno 3 caratteri', 'err'); return; }
      if (Cloud.enabled) {
        if (!/^[A-Za-z0-9_.\-]{3,20}$/.test(u)) { toast('Nome non valido: 3-20 caratteri, solo lettere, numeri, _ . -', 'err'); return; }
        ev.target.disabled = true;
        try { await Cloud.saveProfile(u, avatar); } catch (e) { toast(errIt(e), 'err'); ev.target.disabled = false; return; }
      } else if (DB.all('giocatori').some(g => g.username.toLowerCase() === u.toLowerCase())) { toast('Nome già usato da un altro giocatore', 'err'); return; }
      const g = DB.insert('giocatori', { username: u, email: null, avatar, data_iscrizione: today(), monete: 300, pass_xp: 0, id_gilda: null, ruolo_gilda: null, id_compagno_attivo: null });
      DB.data.meta.currentPlayer = g.id;
      DB.data.guardaroba.push({ id_giocatore: g.id, id_cosmetico: 1, data: today() });
    }
    const c = CLASSI[tipo];
    const p = { nome: hname, tipo, livello: 1, esperienza: 0, punti_abilita: 0, hp_max: c.hp, attacco: c.atk, velocita: c.vel, colore,
      data_creazione: today(), id_giocatore: DB.me().id, cosm_cappello: null, cosm_scia: null, cosm_aura: null };
    SPEC_KEYS.forEach(k => p[k] = null); p[c.spec] = c.specVal;
    DB.insert('personaggi', p);
    if (first) { giveItem(p, 19); giveItem(p, 9); }
    DB.data.meta.activeChar = p.id; DB.save();
    mo.close(); Sfx.play('level'); refreshTop();
    toast(first ? `Benvenuto, <b>${esc(DB.me().username)}</b>! Ti abbiamo regalato equipaggiamento e ${coin(300, 'sm')}` : `${esc(p.nome)} è pronto!`, 'ok');
    if (first && (window.ECHOES_CONFIG || {}).quickStart) { location.hash = '#/partita/1'; if (location.hash === '#/partita/1') router(); return; }
    onDone ? onDone() : router();
  };
  if (first && (window.ECHOES_CONFIG || {}).quickStart) setTimeout(() => $('#createHero', mo.el).click(), 0);
}

function pagePersonaggio(id, tab = 'inv') {
  const p = DB.get('personaggi', +id); if (!p) { location.hash = '#/personaggi'; return; }
  const owner = DB.get('giocatori', p.id_giocatore), mine = owner.id === DB.me().id, st = charStats(p), cls = CLASSI[p.tipo];
  const inv = DB.where('inventario', i => i.id_personaggio === p.id);
  const eq = st.eq;
  const slotBtn = (k) => { const o = eq[k]; return `<button class="slot ${o ? 'full' : ''}" data-slot="${k}" style="--rc:${o ? RARITA[o.rarita] : '#d9cfe6'}">${o ? cv('item', o.id, 56) + `<i class="lvl">${o.livello > 1 ? '★' + o.livello : ''}</i>` : `<span class="slot-ico">${SLOTS[k].icona}</span>`}<small>${SLOTS[k].nome}</small></button>`; };
  const row = (k, base, tot) => `<tr><td>${k}</td><td>${base}</td><td>${tot !== base ? `<b class="up">${tot}</b>` : tot}</td></tr>`;
  view.innerHTML = `
  <div class="page-head"><a class="link" href="${mine ? '#/personaggi' : 'javascript:history.back()'}">← indietro</a></div>
  <section class="detail">
    <div class="card detail-main" style="--hc:${p.colore}">
      <h2>${esc(p.nome)}</h2><p class="muted">${cls.icona} ${cls.nome} · Livello ${p.livello} · di ${owner.avatar} ${esc(owner.username)}</p>
      <div class="paperdoll">
        <div class="pd-col">${slotBtn('elmo')}${slotBtn('arma')}</div>
        <div class="pedestal big">${cv('hero', p.id, 190)}</div>
        <div class="pd-col">${slotBtn('armatura')}${slotBtn('accessorio')}</div>
      </div>
      ${expBar(p.esperienza, expNeeded(p.livello))}
      <table class="tbl"><thead><tr><th>Statistica</th><th>Base</th><th>Totale</th></tr></thead><tbody>
        ${row('❤️ Vita', p.hp_max, st.hp)}${row('⚔️ Attacco', p.attacco, st.atk)}${row('👟 Velocità', p.velocita.toFixed(1), st.vel.toFixed(1))}
        ${row('⚡ Cadenza', '—', st.cad ? `+${Math.round(st.cad * 100)}%` : '—')}${row(`✦ ${cls.specNome}`, p[cls.spec], p[cls.spec])}
      </tbody></table>
      <p class="small muted">✦ ${cls.specNome}: ${cls.specDesc}. ${Object.entries(st.fx).filter(([, v]) => v).map(([k]) => EFFETTI[k]).join(' · ')}</p>
      ${mine ? `<div class="skills ${p.punti_abilita ? 'has' : ''}"><h3>🌟 Punti abilità: <b>${p.punti_abilita}</b></h3><p class="muted small">Ottieni 2 punti a ogni livello.</p>
        <div class="skill-row">${[['hp', '❤️ +12 Vita'], ['atk', '⚔️ +2 Attacco'], ['vel', '👟 +0.1 Velocità'], ['spec', `✦ +1 ${cls.specNome}`]].map(([k, l]) => `<button class="btn sm" data-sk="${k}" ${p.punti_abilita ? '' : 'disabled'}>${l}</button>`).join('')}</div></div>` : ''}
      ${mine && DB.myChars().length > 1 ? '<button class="btn red sm" id="delHero">🗑️ Elimina eroe</button>' : ''}
    </div>
    <div class="card">
      <div class="tabs">${[['inv', '🎒 Inventario'], ['look', '🎩 Aspetto'], ['hist', '📜 Partite']].filter(([k]) => mine || k !== 'look').map(([k, l]) => `<button class="tab ${tab === k ? 'on' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>
      <div id="tabBody"></div>
    </div>
  </section>`;
  paint(view);
  const body = $('#tabBody');
  const renderTab = (tb, slotFilter = null) => {
    $$('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tb));
    if (tb === 'inv') {
      const list = inv.filter(i => !slotFilter || DB.get('oggetti', i.id_oggetto).tipo === slotFilter)
        .sort((a, b) => (b.equipaggiato - a.equipaggiato) || RARITA_ORD.indexOf(DB.get('oggetti', b.id_oggetto).rarita) - RARITA_ORD.indexOf(DB.get('oggetti', a.id_oggetto).rarita));
      body.innerHTML = `<div class="filters">${[['', 'Tutto'], ...Object.entries(SLOTS).map(([k, s]) => [k, s.icona + ' ' + s.nome])].map(([k, l]) => `<button class="tab sm ${(slotFilter || '') === k ? 'on' : ''}" data-sf="${k}">${l}</button>`).join('')}</div>
        ${list.length ? `<div class="inv-grid">${list.map(i => { const o = DB.get('oggetti', i.id_oggetto); return `
          <button class="inv-tile ${i.equipaggiato ? 'eq' : ''}" data-inv="${o.id}" style="--rc:${RARITA[o.rarita]}">${cv('item', o.id, 62, o.rarita === 'leggendario')}
          <b>${esc(o.nome)}</b><small>${lvlStars(i.livello || 1)}</small>${i.quantita > 1 ? `<i class="qty" title="copie">×${i.quantita}</i>` : ''}${i.quantita > 1 && (i.livello || 1) < MAX_ITEM_LVL ? '<i class="fuse-dot">⬆</i>' : ''}${i.equipaggiato ? '<i class="eq-badge">E</i>' : ''}</button>`; }).join('')}</div>`
          : `<p class="muted">Nessun oggetto qui. ${mine ? '<a href="#/negozio">Vai al negozio →</a> o cerca i forzieri in battaglia!' : ''}</p>`}`;
      $$('[data-sf]', body).forEach(b => b.onclick = () => renderTab('inv', b.dataset.sf || null));
      $$('[data-inv]', body).forEach(b => b.onclick = () => itemModal(p, inv.find(i => i.id_oggetto === +b.dataset.inv), mine));
    } else if (tb === 'look') {
      const me = DB.me(), owned = DB.where('guardaroba', g => g.id_giocatore === me.id).map(g => DB.get('cosmetici', g.id_cosmetico));
      body.innerHTML = ['cappello', 'scia', 'aura'].map(tp => { const key = 'cosm_' + tp, list = owned.filter(c => c.tipo === tp); return `
        <h3 class="sub">${{ cappello: '🎩 Cappelli', scia: '✨ Scie', aura: '🌟 Aure' }[tp]}</h3>
        <div class="cos-grid"><button class="cos-tile ${!p[key] ? 'sel' : ''}" data-cos="0" data-ty="${tp}"><span class="none">∅</span><small>Nessuno</small></button>
        ${list.map(c => `<button class="cos-tile ${p[key] === c.id ? 'sel' : ''}" data-cos="${c.id}" data-ty="${tp}" style="--rc:${RARITA[c.rarita]}">${cv('cosm', c.id, 64)}<small>${esc(c.nome)}</small></button>`).join('')}
        ${!list.length ? '<p class="muted small">Ne trovi nel <a href="#/negozio/guardaroba">Guardaroba</a> e nel <a href="#/pass">Pass</a>.</p>' : ''}</div>`; }).join('');
      $$('[data-cos]', body).forEach(b => b.onclick = () => { p['cosm_' + b.dataset.ty] = +b.dataset.cos || null; DB.save(); Sfx.play('equip'); renderTab('look'); });
    } else {
      const parts = DB.where('partite', pa => pa.id_personaggio === p.id).sort((a, b) => b.data_inizio.localeCompare(a.data_inizio));
      body.innerHTML = parts.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Data</th><th>Missione</th><th>Esito</th><th>⭐</th><th>🎁</th><th>Punti</th></tr></thead><tbody>
        ${parts.map(pa => { const mm = DB.get('missioni', pa.id_missione); return `<tr><td>${fmtDate(pa.data_inizio)}</td><td>${mm.icona} ${esc(mm.titolo)}</td><td>${pa.esito === 'vittoria' ? '🏆' : '💫'}</td><td>${pa.stelle}</td><td>${pa.forzieri_aperti || 0}</td><td><b>${pa.punteggio}</b></td></tr>`; }).join('')}
        </tbody></table></div>` : '<p class="muted">Nessuna partita ancora. <a href="#/gioca">Gioca!</a></p>';
    }
    paint(body);
  };
  $$('[data-tab]').forEach(b => b.onclick = () => renderTab(b.dataset.tab));
  $$('[data-slot]').forEach(b => b.onclick = () => renderTab('inv', b.dataset.slot));
  renderTab(tab);
  $$('[data-sk]').forEach(b => b.onclick = () => {
    if (!p.punti_abilita) return; p.punti_abilita--;
    ({ hp: () => p.hp_max += 12, atk: () => p.attacco += 2, vel: () => p.velocita = Math.round((p.velocita + 0.1) * 10) / 10, spec: () => p[cls.spec] += 1 })[b.dataset.sk]();
    DB.save(); Sfx.play('equip'); pagePersonaggio(id, $('.tab.on[data-tab]')?.dataset.tab || 'inv');
  });
  const del = $('#delHero');
  if (del) del.onclick = () => {
    const mo = modal(`<h2>Eliminare ${esc(p.nome)}?</h2><p>Verranno eliminati anche inventario e partite (ON DELETE CASCADE).</p><div class="row center"><button class="btn red" id="yes">Elimina</button><button class="btn" id="no">Annulla</button></div>`);
    $('#no', mo.el).onclick = mo.close;
    $('#yes', mo.el).onclick = () => {
      const pids = DB.where('partite', pa => pa.id_personaggio === p.id).map(pa => pa.id);
      DB.remove('abbattimenti', a => pids.includes(a.id_partita)); DB.remove('bottini', a => pids.includes(a.id_partita)); DB.remove('partite', pa => pa.id_personaggio === p.id);
      DB.remove('inventario', i => i.id_personaggio === p.id); DB.remove('personaggi', x => x.id === p.id);
      if (DB.data.meta.activeChar === p.id) { DB.data.meta.activeChar = DB.myChars()[0].id; DB.save(); }
      mo.close(); toast('Eroe eliminato'); location.hash = '#/personaggi';
    };
  };
}
function itemModal(p, rec, mine) {
  const o = DB.get('oggetti', rec.id_oggetto), lvl = rec.livello || 1, cur = equipped(p)[o.tipo], me = DB.me();
  const cost = upgradeCost(o, lvl), fcost = fuseCost(o, lvl), copies = rec.quantita || 1;
  const cmp = (key, mul = 1) => { if (!cur || cur.id === o.id) return ''; const d = (o[key] * itemMul(lvl) - cur[key] * itemMul(cur.livello)) * mul; return Math.abs(d) < 0.05 ? '' : `<em class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'}${Math.abs(key === 'bonus_velocita' ? d : Math.round(d)).toString().slice(0, 4)}</em>`; };
  const mo = modal(`
    <div class="item-detail" style="--rc:${RARITA[o.rarita]}">
      <div class="id-art">${cv('item', o.id, 150)}</div>
      <h2>${esc(o.nome)}</h2><p>${rarTag(o.rarita)} <span class="chip">${SLOTS[o.tipo].icona} ${SLOTS[o.tipo].nome}</span> <span class="lvl-stars">${lvlStars(lvl)}</span> <span class="chip">×${copies} ${copies > 1 ? 'copie' : 'copia'}</span></p>
      <p class="muted">${esc(o.descrizione || '')}</p>
      <div class="id-stats">
        ${o.bonus_attacco ? `<div>⚔️ Attacco <b>+${Math.round(o.bonus_attacco * itemMul(lvl))}</b>${cmp('bonus_attacco')}</div>` : ''}
        ${o.bonus_hp ? `<div>❤️ Vita <b>+${Math.round(o.bonus_hp * itemMul(lvl))}</b>${cmp('bonus_hp')}</div>` : ''}
        ${o.bonus_velocita ? `<div>👟 Velocità <b>${o.bonus_velocita > 0 ? '+' : ''}${(o.bonus_velocita * itemMul(lvl)).toFixed(1)}</b></div>` : ''}
        ${o.bonus_cadenza ? `<div>⚡ Cadenza <b>+${Math.round(o.bonus_cadenza * itemMul(lvl) * 100)}%</b></div>` : ''}
        ${o.effetto ? `<div class="fx">${EFFETTI[o.effetto]}</div>` : ''}
      </div>
      ${cur && cur.id !== o.id ? `<p class="small muted">Confronto con: <b>${esc(cur.nome)}</b> (equipaggiato)</p>` : ''}
      ${mine ? `<div class="row center">
        <button class="btn ${rec.equipaggiato ? '' : 'yellow'}" id="eqBtn">${rec.equipaggiato ? 'Togli' : 'Equipaggia'}</button>
        ${lvl < COIN_ITEM_LVL ? `<button class="btn mint" id="upBtn" ${me.monete < cost ? 'disabled' : ''}>⬆️ Potenzia → ★${lvl + 1} · ${coin(cost, 'sm')}</button>` : ''}
        ${lvl < MAX_ITEM_LVL ? `<button class="btn ${copies > 1 && me.monete >= fcost ? 'yellow pulse' : ''}" id="fuseBtn" ${copies > 1 && me.monete >= fcost ? '' : 'disabled'}>🔥 Fondi una copia → ★${lvl + 1} · ${coin(fcost, 'sm')}</button>` : '<span class="chip hot">Livello massimo ★10!</span>'}
      </div><p class="small muted">Ogni livello aumenta i bonus del 25%. Con le monete arrivi a ★5; per andare oltre (fino a ★10) <b>fondi le copie doppie</b>: comprale nel negozio o trovale nei forzieri.${copies < 2 && lvl < MAX_ITEM_LVL ? ' <b>Ti serve un\'altra copia di questo oggetto.</b>' : ''}</p>` : ''}
    </div>`, { cls: 'item-modal' });
  if (!mine) return;
  $('#eqBtn', mo.el).onclick = () => { equipRec(p, rec, !rec.equipaggiato); Sfx.play('equip'); mo.close(); pagePersonaggio(p.id); };
  const up = $('#upBtn', mo.el);
  if (up) up.onclick = () => {
    if (me.monete < cost) return; me.monete -= cost; rec.livello = lvl + 1; DB.save(); refreshTop();
    Sfx.play('level'); toast(`${esc(o.nome)} potenziato a ★${rec.livello}!`, 'ok'); mo.close(); pagePersonaggio(p.id); itemModal(p, rec, mine);
  };
  const fu = $('#fuseBtn', mo.el);
  if (fu) fu.onclick = () => {
    if ((rec.quantita || 1) < 2 || me.monete < fcost || lvl >= MAX_ITEM_LVL) return;
    me.monete -= fcost; rec.quantita -= 1; rec.livello = lvl + 1; DB.save(); refreshTop();
    Sfx.play('legend'); confetti(40); toast(`🔥 Fusione riuscita! ${esc(o.nome)} ora è ★${rec.livello}`, 'ok'); mo.close(); pagePersonaggio(p.id); itemModal(p, rec, mine);
  };
}

/* ---------- Negozio ---------- */
function pageNegozio(sel, slotF) {
  const shops = DB.all('negozi'), me = DB.me(), p = DB.activeChar();
  const wardrobe = sel === 'guardaroba';
  const cur = wardrobe ? null : (DB.get('negozi', +sel) || shops[0]);
  view.innerHTML = `
  <div class="page-head"><h2>🛒 Negozio</h2><p>Gli oggetti vanno nell'inventario di <b>${esc(p.nome)}</b>. Hai ${coin(me.monete)}</p></div>
  <div class="tabs">${shops.map(s => `<a class="tab ${cur && s.id === cur.id ? 'on' : ''}" href="#/negozio/${s.id}">${s.icona} ${esc(s.nome)}</a>`).join('')}<a class="tab special ${wardrobe ? 'on' : ''}" href="#/negozio/guardaroba">🎩 Guardaroba</a></div>
  <div id="shopBody"></div>`;
  const body = $('#shopBody');
  if (wardrobe) {
    const list = DB.where('cosmetici', c => !c.solo_pass);
    body.innerHTML = `<div class="card shop-head"><span class="shop-ico">🎩</span><div><h3>Guardaroba di Madame Glitter</h3><p class="muted">Cappelli, scie e aure: puro stile, zero statistiche! Gli oggetti più rari si sbloccano col <a href="#/pass">Pass</a>.</p></div></div>
      <div class="shop">${list.map(c => { const own = DB.owns(c.id); return `<article class="card item-card" style="--rc:${RARITA[c.rarita]}">
        <span class="rar">${c.rarita}</span><div class="big-cv">${cv('cosm', c.id, 110)}</div><h3>${esc(c.nome)}</h3><p class="muted small">${{ cappello: '🎩 Cappello', scia: '✨ Scia', aura: '🌟 Aura' }[c.tipo]}</p>
        ${own ? `<button class="btn mint full" data-wear="${c.id}">${p['cosm_' + c.tipo] === c.id ? '✔ Indossato' : 'Indossa'}</button>` : `<button class="btn ${me.monete < c.prezzo ? '' : 'yellow'} full" data-buyc="${c.id}">${coin(c.prezzo)}</button>`}
      </article>`; }).join('')}</div>`;
    $$('[data-buyc]', body).forEach(b => b.onclick = () => {
      const c = DB.get('cosmetici', +b.dataset.buyc);
      if (me.monete < c.prezzo) { toast(`Ti mancano ${coin(c.prezzo - me.monete, 'sm')}`, 'err'); Sfx.play('hurt'); return; }
      me.monete -= c.prezzo; DB.data.guardaroba.push({ id_giocatore: me.id, id_cosmetico: c.id, data: today() }); p['cosm_' + c.tipo] = c.id;
      DB.save(); Sfx.play('buy'); refreshTop(); toast(`Hai comprato <b>${esc(c.nome)}</b>! Indossato da ${esc(p.nome)} ✨`, 'ok'); pageNegozio('guardaroba');
    });
    $$('[data-wear]', body).forEach(b => b.onclick = () => { const c = DB.get('cosmetici', +b.dataset.wear); p['cosm_' + c.tipo] = p['cosm_' + c.tipo] === c.id ? null : c.id; DB.save(); Sfx.play('equip'); pageNegozio('guardaroba'); });
  } else {
    const cat = DB.where('catalogo', c => c.id_negozio === cur.id).filter(c => !slotF || DB.get('oggetti', c.id_oggetto).tipo === slotF);
    const myBuys = DB.where('acquisti', a => a.id_giocatore === me.id).sort((a, b) => b.data.localeCompare(a.data));
    body.innerHTML = `
    <div class="card shop-head"><span class="shop-ico">${cur.icona}</span><div><h3>${esc(cur.nome)}</h3><p class="muted">Gestito da ${esc(cur.gestore)} — “${esc(cur.descrizione)}”</p></div></div>
    <div class="filters">${[['', 'Tutto'], ...Object.entries(SLOTS).map(([k, s]) => [k, s.icona + ' ' + s.nome])].map(([k, l]) => `<a class="tab sm ${(slotF || '') === k ? 'on' : ''}" href="#/negozio/${cur.id}${k ? '/' + k : ''}">${l}</a>`).join('')}</div>
    <div class="shop">
      ${cat.map(c => { const o = DB.get('oggetti', c.id_oggetto); const owned = DB.where('inventario', i => i.id_personaggio === p.id && i.id_oggetto === o.id)[0];
        const out = c.scorta === 0, poor = me.monete < c.prezzo;
        return `<article class="card item-card" style="--rc:${RARITA[o.rarita]}">
          <span class="rar">${o.rarita}</span><div class="big-cv">${cv('item', o.id, 110)}</div><h3>${esc(o.nome)}</h3>
          <p class="small muted">${SLOTS[o.tipo].icona} ${SLOTS[o.tipo].nome}${c.scorta != null ? ` · scorta ${c.scorta}` : ''}${owned ? ` · <b>ne hai ${owned.quantita}</b>` : ''}</p>
          <div class="bonus-chips">${bonusList(o).map(b => `<span>${b}</span>`).join('')}</div>
          <button class="btn ${poor || out ? '' : 'yellow'} full" data-buy="${o.id}" ${out ? 'disabled' : ''}>${out ? 'Esaurito' : coin(c.prezzo)}</button>
        </article>`; }).join('') || '<p class="muted">Nessun oggetto di questo tipo qui.</p>'}
    </div>
    <div class="card"><h3>🧾 I miei acquisti</h3>
      ${myBuys.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Data</th><th>Oggetto</th><th>Negozio</th><th>Prezzo</th></tr></thead><tbody>
      ${myBuys.map(a => { const o = DB.get('oggetti', a.id_oggetto), s = DB.get('negozi', a.id_negozio); return `<tr><td>${fmtDate(a.data)}</td><td>${esc(o.nome)}</td><td>${s.icona} ${esc(s.nome)}</td><td>${coin(a.prezzo_pagato, 'sm')}</td></tr>`; }).join('')}
      </tbody></table></div>` : '<p class="muted">Nessun acquisto ancora.</p>'}
    </div>`;
    $$('[data-buy]', body).forEach(b => b.onclick = () => {
      const c = DB.where('catalogo', x => x.id_negozio === cur.id && x.id_oggetto === +b.dataset.buy)[0], o = DB.get('oggetti', c.id_oggetto);
      if (me.monete < c.prezzo) { toast(`Ti mancano ${coin(c.prezzo - me.monete, 'sm')}. Gioca qualche missione!`, 'err'); Sfx.play('hurt'); return; }
      me.monete -= c.prezzo; if (c.scorta != null) c.scorta--;
      DB.data.acquisti.push({ id: DB.nextId('acquisti'), data: new Date().toISOString().slice(0, 19), prezzo_pagato: c.prezzo, id_giocatore: me.id, id_oggetto: o.id, id_negozio: cur.id });
      const rec = giveItem(p, o.id);
      DB.save(); Sfx.play('buy'); refreshTop();
      toast(`Hai comprato <b>${esc(o.nome)}</b>!${rec.equipaggiato ? ' Equipaggiato ✔' : ''}`, 'ok'); pageNegozio(cur.id, slotF);
    });
  }
  paint(view);
}

/* ---------- Pet ---------- */
function hatch(eggId, onDone) {
  const egg = DB.get('uova', eggId), me = DB.me();
  let r = Math.random() * 100, rar = 'comune';
  for (const k of RARITA_ORD) { r -= egg['prob_' + k]; if (r <= 0) { rar = k; break; } }
  const pool = DB.where('specie', s => s.rarita === rar), sp = pool[Math.floor(Math.random() * pool.length)];
  const dup = DB.myPets().find(c => c.id_specie === sp.id);
  // il pet viene salvato SUBITO: se la pagina cambia durante l'animazione non si perde nulla
  let born = null;
  if (dup) { dup.copie = (dup.copie || 0) + 1; dup.esperienza += 60; while (dup.livello < MAX_PET_LVL && dup.esperienza >= petExpNeeded(dup.livello)) { dup.esperienza -= petExpNeeded(dup.livello); dup.livello++; } }
  else { born = DB.insert('compagni', { nome: sp.nome.split(' ')[0], livello: 1, esperienza: 0, stelle: 0, copie: 0, data_schiusa: new Date().toISOString().slice(0, 19), id_giocatore: me.id, id_specie: sp.id, id_uovo: egg.id }); if (!me.id_compagno_attivo) me.id_compagno_attivo = born.id; }
  DB.save();
  const mo = modal(`<div class="hatch"><h2 id="hTitle">🥚 ${esc(egg.nome)}</h2><p class="muted" id="hSub">Tocca l'uovo per farlo schiudere!</p>
    <canvas id="hatchCv"></canvas><div id="hInfo" class="hatch-info hidden"></div></div>`, { closable: false, cls: 'hatch-modal' });
  const el = $('#hatchCv', mo.el), c = el.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), S = 300;
  el.width = S * dpr; el.height = S * dpr; el.style.width = S + 'px'; el.style.height = S + 'px'; c.scale(dpr, dpr);
  let crack = 0, wob = 0, phase = 'egg', tBurst = 0, lastTap = performance.now(), shells = [], parts = [];
  const rc = RARITA[sp.rarita];
  const tap = () => {
    if (phase !== 'egg') return; lastTap = performance.now();
    crack = Math.min(1, crack + 0.34); wob = 0.35; Sfx.play('crack'); vibrate(20);
    for (let i = 0; i < 8; i++) parts.push({ x: S / 2, y: S * 0.5, vx: rand(-150, 150), vy: rand(-200, -50), t: 0, col: egg.colore2 });
    if (crack >= 1) {
      phase = 'burst'; tBurst = 0; Sfx.play('hatch');
      for (let i = 0; i < 10; i++) shells.push({ x: S / 2 + rand(-30, 30), y: S * 0.5 + rand(-40, 20), vx: rand(-260, 260), vy: rand(-380, -120), rot: rand(0, TAU), vr: rand(-10, 10), t: 0 });
      for (let i = 0; i < 60; i++) parts.push({ x: S / 2, y: S * 0.5, vx: rand(-320, 320), vy: rand(-380, 120), t: 0, col: [rc, '#ffd84d', '#ff5fa2', '#5cc8ff', '#ffffff'][i % 5] });
    }
  };
  el.addEventListener('pointerdown', tap);
  const t0 = performance.now(); let last = t0;
  const loop = (ts) => {
    if (!el.isConnected) return;
    const t = (ts - t0) / 1000, dt = Math.min(0.033, (ts - last) / 1000); last = ts;
    c.clearRect(0, 0, S, S);
    if (phase === 'egg' && ts - lastTap > 2600) tap();
    wob *= 0.9;
    // raggi
    const reveal = phase === 'pet' ? Math.min(1, (t - tBurst) * 1.5) : phase === 'burst' ? 1 : crack * 0.6;
    if (reveal > 0) {
      c.save(); c.translate(S / 2, S * 0.5); c.rotate(t * 0.6); c.globalAlpha = reveal * 0.85;
      for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.beginPath(); c.moveTo(0, 0); c.lineTo(-20, -S * 0.5); c.lineTo(20, -S * 0.5); c.closePath();
        c.fillStyle = rad(c, 0, 0, 10, S * 0.5, [i % 2 ? rgba(rc, 0.5) : 'rgba(255,240,170,.55)', 'rgba(255,255,255,0)']); c.fill(); }
      c.restore();
    }
    if (phase === 'egg') drawEgg(c, S / 2, S * 0.52, 60, egg, t, crack, Math.sin(t * 30) * wob + Math.sin(t * 3) * 0.05 * (1 + crack * 3));
    else if (phase === 'burst') {
      tBurst += dt; c.fillStyle = `rgba(255,255,255,${Math.max(0, 1 - tBurst * 2.5)})`; c.fillRect(0, 0, S, S);
      if (tBurst > 0.45) { phase = 'pet'; tBurst = t; showInfo(); }
    } else {
      const k = Math.min(1, (t - tBurst) * 2.2), s = easeOutBack(k);
      drawPet(c, S / 2, S * 0.58, 52 * Math.max(0.01, s), sp, t, { seed: 2 });
    }
    for (const sh of shells) { sh.t += dt; sh.vy += 900 * dt; sh.x += sh.vx * dt; sh.y += sh.vy * dt; sh.rot += sh.vr * dt;
      c.save(); c.translate(sh.x, sh.y); c.rotate(sh.rot); c.beginPath(); c.moveTo(-14, 0); c.lineTo(-6, -10); c.lineTo(4, -4); c.lineTo(14, -12); c.lineTo(12, 6); c.quadraticCurveTo(0, 12, -14, 0); fs(c, egg.colore, 3); c.restore(); }
    shells = shells.filter(s => s.t < 2);
    for (const q of parts) { q.t += dt; q.vy += 500 * dt; q.x += q.vx * dt; q.y += q.vy * dt; c.globalAlpha = Math.max(0, 1 - q.t); sparkle(c, q.x, q.y, 6, q.col); c.globalAlpha = 1; }
    parts = parts.filter(q => q.t < 1);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  function showInfo() {
    el.removeEventListener('pointerdown', tap);
    $('#hTitle', mo.el).innerHTML = `${rarTag(sp.rarita)} ${esc(sp.nome)}!`;
    $('#hSub', mo.el).textContent = dup ? 'Doppione! Ottieni una copia per farlo evolvere' : 'È nato un nuovo amico!';
    const info = $('#hInfo', mo.el); info.classList.remove('hidden');
    if (sp.rarita !== 'comune') { Sfx.play('legend'); confetti(sp.rarita === 'leggendario' ? 120 : 60); }
    if (dup) {
      info.innerHTML = `<p><b>${esc(dup.nome)}</b> riceve <b>+1 copia</b> (ora ne ha ${dup.copie}) e +60 exp. ${dup.stelle < MAX_PET_STARS ? 'Vai nella pagina Pet per farlo <b>evolvere</b>! ⭐' : ''}</p><p class="muted">${esc(sp.descrizione)}</p><button class="btn yellow big" id="hOk">Evviva! 🎉</button>`;
    } else {
      info.innerHTML = `<p class="muted">${esc(sp.descrizione)}</p><label class="fld">Dagli un nome<input id="petName" maxlength="16" value="${esc(sp.nome.split(' ')[0])}"></label><button class="btn yellow big" id="hOk">Benvenuto! 🎉</button>`;
    }
    $('#hOk', mo.el).onclick = () => {
      if (born) { born.nome = ($('#petName', mo.el).value.trim() || born.nome).slice(0, 16); DB.save(); }
      mo.close(); refreshTop(); onDone ? onDone() : router();
    };
  }
}
function pagePet() {
  const me = DB.me(), pets = DB.myPets(), act = DB.activePet(), asp = act && DB.get('specie', act.id_specie);
  const ownedSp = new Set(pets.map(x => x.id_specie));
  const abil = (sp, c) => { const m = petPower(c); return { attacca: `Graffio: ${Math.round(sp.valore * m * 100)}% del tuo attacco`, raccoglie: 'Raccoglie monete e gemme per te', velocita: `+${Math.round(sp.valore * m * 100)}% velocità`, scudo: `Bolla ogni ${(sp.valore / m).toFixed(1)}s`, fortuna: `+${Math.round(sp.valore * m * 100)}% monete`, eco: `Eco -${(sp.valore * m).toFixed(1)}s`, cura: `+${(sp.valore * m).toFixed(1)} HP/s`, fuoco: 'Palle di fuoco a ricerca', arcobaleno: `+${(sp.valore * m).toFixed(1)} HP/s e +15% danno`, rinascita: 'Rinasci una volta + fuoco', gelo: `Gelo: rallenta i nemici (${Math.round(sp.valore * m * 55)}% attacco)`, fulmine: `Fulmine a catena su 3 nemici (${Math.round(sp.valore * m * 80)}% attacco)`, critico: `+${Math.round(sp.valore * m * 100)}% colpo critico`, esperienza: `+${Math.round(sp.valore * m * 100)}% esperienza` }[sp.abilita]; };
  view.innerHTML = `
  <div class="page-head"><h2>🐾 Pet</h2><p>Compra un uovo, fallo schiudere e porta in battaglia un amico che ti aiuta! I pet salgono di livello giocando.</p></div>
  <section class="pet-top">
    <div class="card pet-show" style="--rc:${asp ? RARITA[asp.rarita] : '#d9cfe6'}">
      ${asp ? `<div class="pedestal big glow">${cv('pet', asp.id, 210)}</div><h2>${esc(act.nome)}</h2><p>${rarTag(asp.rarita)} <span class="chip">${esc(asp.nome)}</span> <span class="chip">Lv ${act.livello}/${MAX_PET_LVL}</span> ${petStars(act.stelle)}</p>
        ${act.livello < MAX_PET_LVL ? expBar(act.esperienza, petExpNeeded(act.livello)) : '<span class="chip hot">Livello massimo!</span>'}
        <p class="ability">✨ ${abil(asp, act)}</p>
        <div class="evolve"><div class="ev-stars">${Array.from({ length: MAX_PET_STARS }, (_, i) => `<i class="${i < (act.stelle || 0) ? 'on' : ''}">★</i>`).join('')}</div>
        ${(act.stelle || 0) < MAX_PET_STARS ? `<p class="small">Evoluzione: <b>+25% forza</b> per stella · copie: <b>${act.copie || 0}</b></p>
          <button class="btn ${(act.copie || 0) >= 1 && me.monete >= evolveCost(asp, act.stelle || 0) ? 'yellow pulse' : ''}" id="evolve" ${(act.copie || 0) >= 1 && me.monete >= evolveCost(asp, act.stelle || 0) ? '' : 'disabled'}>🌟 Evolvi → ★${(act.stelle || 0) + 1} · 1 copia + ${coin(evolveCost(asp, act.stelle || 0), 'sm')}</button>
          ${(act.copie || 0) < 1 ? '<p class="small muted">Le copie arrivano quando da un uovo nasce un pet che hai già.</p>' : ''}` : '<span class="chip hot">Evoluzione massima! 👑</span>'}</div>
        <button class="btn sm" id="rename">✏️ Rinomina</button>`
        : `<div class="pedestal big">${cv('egg', 1, 200)}</div><h2>Nessun compagno</h2><p class="muted">Compra il tuo primo uovo qui accanto!</p>`}
    </div>
    <div class="card eggs"><h3>🥚 Uova</h3><p class="muted small">Più l'uovo è raro, più è facile trovare pet epici e leggendari.</p>
      ${DB.all('uova').map(u => `<div class="egg-row">${cv('egg', u.id, 96)}<div class="egg-info"><b>${esc(u.nome)}</b>
        <div class="odds">${RARITA_ORD.filter(k => u['prob_' + k]).map(k => `<span style="--rc:${RARITA[k]};flex:${u['prob_' + k]}" title="${k} ${u['prob_' + k]}%">${u['prob_' + k]}%</span>`).join('')}</div></div>
        <button class="btn ${me.monete < u.prezzo ? '' : 'yellow'}" data-egg="${u.id}">${coin(u.prezzo)}</button></div>`).join('')}
    </div>
  </section>
  ${pets.length ? `<div class="card"><h3>🏠 I tuoi pet (${pets.length})</h3><div class="pet-grid">${pets.map(x => { const sp = DB.get('specie', x.id_specie); return `
    <button class="pet-tile ${act && act.id === x.id ? 'sel' : ''}" data-pet="${x.id}" style="--rc:${RARITA[sp.rarita]}">${cv('pet', sp.id, 90)}<b>${esc(x.nome)}</b><small>Lv ${x.livello} · ${sp.rarita}</small>${petStars(x.stelle)}${x.copie ? `<i class="qty" title="copie">×${x.copie}</i>` : ''}${act && act.id === x.id ? '<i class="eq-badge">✔</i>' : ''}</button>`; }).join('')}</div></div>` : ''}
  <div class="card"><h3>📖 Collezione ${ownedSp.size}/${DB.all('specie').length}</h3><div class="pet-grid">${DB.all('specie').map(sp => { const own = ownedSp.has(sp.id); return `
    <div class="pet-tile dex ${own ? '' : 'unknown'}" style="--rc:${RARITA[sp.rarita]}">${cv('pet', sp.id, 76, own, own ? '' : 'data-sil="1"')}<b>${own ? esc(sp.nome) : '???'}</b><small>${sp.rarita}</small></div>`; }).join('')}</div></div>`;
  paint(view);
  $$('[data-egg]').forEach(b => b.onclick = () => {
    const u = DB.get('uova', +b.dataset.egg);
    if (me.monete < u.prezzo) { toast(`Ti mancano ${coin(u.prezzo - me.monete, 'sm')}`, 'err'); Sfx.play('hurt'); return; }
    me.monete -= u.prezzo; DB.save(); refreshTop(); hatch(u.id, pagePet);
  });
  $$('[data-pet]').forEach(b => b.onclick = () => { me.id_compagno_attivo = +b.dataset.pet; DB.save(); Sfx.play('pet'); toast('Compagno scelto per la battaglia! 🐾', 'ok'); pagePet(); });
  const ev = $('#evolve');
  if (ev) ev.onclick = () => {
    const cost = evolveCost(asp, act.stelle || 0);
    if ((act.copie || 0) < 1 || me.monete < cost || (act.stelle || 0) >= MAX_PET_STARS) return;
    me.monete -= cost; act.copie -= 1; act.stelle = (act.stelle || 0) + 1; DB.save(); refreshTop();
    Sfx.play('hatch'); confetti(act.stelle >= MAX_PET_STARS ? 120 : 60); toast(`🌟 ${esc(act.nome)} si è evoluto: ★${act.stelle}! Ora è più forte.`, 'ok'); pagePet();
  };
  const rn = $('#rename');
  if (rn) rn.onclick = () => {
    const mo = modal(`<h2>✏️ Nuovo nome</h2><label class="fld"><input id="nn" maxlength="16" value="${esc(act.nome)}"></label><button class="btn yellow full" id="ok">Salva</button>`);
    $('#ok', mo.el).onclick = () => { const v = $('#nn', mo.el).value.trim(); if (v) { act.nome = v.slice(0, 16); DB.save(); } mo.close(); pagePet(); };
  };
}

/* ---------- Pass battaglia ---------- */
function rewardHtml(L, size = 56) {
  switch (L.ricompensa_tipo) {
    case 'monete': return `<div class="rw-coin">${COIN_SVG}</div><small>${L.quantita}</small>`;
    case 'oggetto': return `${cv('item', L.id_ricompensa, size, false)}<small>${esc(DB.get('oggetti', L.id_ricompensa).nome)}</small>`;
    case 'cosmetico': return `${cv('cosm', L.id_ricompensa, size, false)}<small>${esc(DB.get('cosmetici', L.id_ricompensa).nome)}</small>`;
    case 'uovo': return `${cv('egg', L.id_ricompensa, size, false)}<small>${esc(DB.get('uova', L.id_ricompensa).nome)}</small>`;
  }
  return '';
}
function claimPass(n, chain) {
  const me = DB.me(), L = DB.all('livelli_pass').find(x => x.numero === n);
  DB.data.riscatti_pass.push({ id_giocatore: me.id, numero: n, data: today() });
  switch (L.ricompensa_tipo) {
    case 'monete': me.monete += L.quantita; break;
    case 'oggetto': giveItem(DB.activeChar(), L.id_ricompensa); break;
    case 'cosmetico': if (!DB.owns(L.id_ricompensa)) DB.data.guardaroba.push({ id_giocatore: me.id, id_cosmetico: L.id_ricompensa, data: today() }); break;
  }
  DB.save();
  if (L.ricompensa_tipo === 'uovo') { hatch(L.id_ricompensa, chain); return true; }
  return false;
}
function pagePass() {
  const me = DB.me(), lv = passLevel(me.pass_xp), into = me.pass_xp - (lv - 1) * PASS_XP_LVL;
  const claimed = new Set(DB.where('riscatti_pass', r => r.id_giocatore === me.id).map(r => r.numero));
  const levels = DB.all('livelli_pass');
  const pending = levels.filter(L => L.numero <= lv && !claimed.has(L.numero)).length;
  view.innerHTML = `
  <div class="page-head"><h2>⭐ Pass battaglia</h2><p>100 livelli di ricompense: monete, oggetti, uova e cosmetici esclusivi. Guadagni XP giocando e completando le missioni giornaliere.</p></div>
  <section class="grid-2">
    <div class="card pass-head">
      <div class="pass-badge"><small>LIVELLO</small><b>${lv}</b></div>
      <div class="grow">${expBar(lv >= PASS_MAX ? PASS_XP_LVL : into, PASS_XP_LVL, 'XP', 'pass')}<p class="muted small">XP totale: ${me.pass_xp} · ${lv >= PASS_MAX ? 'Pass completato! 🏆' : `${PASS_XP_LVL - into} XP al livello ${lv + 1}`}</p>
      <button class="btn yellow ${pending ? 'pulse' : ''}" id="claimAll" ${pending ? '' : 'disabled'}>🎁 Riscatta tutto (${pending})</button></div>
    </div>
    <div class="card" id="questBox">${questsHtml()}</div>
  </section>
  <div class="card pass-track-card"><div class="pass-track" id="track">
    ${levels.map(L => { const st = claimed.has(L.numero) ? 'claimed' : L.numero <= lv ? 'ready' : 'locked'; const special = L.ricompensa_tipo === 'cosmetico' || L.numero === 90; return `
      <div class="pnode ${st} ${special ? 'special' : ''} ${L.numero === lv ? 'current' : ''}" data-n="${L.numero}">
        <span class="pn">${L.numero}</span><div class="prw">${rewardHtml(L)}</div>
        ${st === 'ready' ? `<button class="btn sm yellow" data-claim="${L.numero}">Prendi</button>` : st === 'claimed' ? '<span class="pchk">✔</span>' : '<span class="plock">🔒</span>'}
      </div>`; }).join('')}
  </div></div>`;
  paint(view);
  bindQuests($('#questBox'), pagePass);
  const tr = $('#track'), curEl = $('.pnode.current', tr); if (curEl) tr.scrollLeft = curEl.offsetLeft - tr.clientWidth / 2 + curEl.clientWidth / 2;
  $$('[data-claim]').forEach(b => b.onclick = () => { const n = +b.dataset.claim; Sfx.play('buy'); const egg = claimPass(n, pagePass); toast(`Ricompensa livello ${n} riscattata! 🎁`, 'ok'); refreshTop(); if (!egg) pagePass(); });
  $('#claimAll').onclick = () => {
    const list = levels.filter(L => L.numero <= lv && !claimed.has(L.numero)).map(L => L.numero);
    const eggs = [];
    list.forEach(n => { const L = levels.find(x => x.numero === n); if (L.ricompensa_tipo === 'uovo') eggs.push(n); else claimPass(n); });
    Sfx.play('chest'); confetti(50); toast(`Riscattate ${list.length - eggs.length} ricompense! 🎁`, 'ok'); refreshTop();
    const next = () => { const n = eggs.shift(); if (n == null) { pagePass(); return; } claimPass(n, next); };
    next();
  };
}

/* ---------- Gilde, classifica, cerca ---------- */
function guildScore(gid) { return DB.where('giocatori', g => g.id_gilda === gid).reduce((s, g) => s + playerTotalScore(g.id), 0); }
function pageGilde() {
  if (Cloud.enabled) return pageGildeOnline();
  const me = DB.me();
  const list = DB.all('gilde').map(g => ({ g, n: DB.where('giocatori', x => x.id_gilda === g.id).length, s: guildScore(g.id) })).sort((a, b) => b.s - a.s);
  view.innerHTML = `
  <div class="page-head"><h2>🛡️ Gilde</h2><p>I membri di una gilda ricevono <b>+10% monete</b> a fine partita.</p></div>
  <div class="guilds">${list.map(({ g, n, s }, i) => `
    <a class="card guild" href="#/gilda/${g.id}" style="--gc:${g.colore}">
      <span class="rank">#${i + 1}</span><span class="emb">${g.emblema}</span><h3>${esc(g.nome)}</h3><p class="muted">“${esc(g.motto || '')}”</p>
      <div class="chips"><span class="chip">👥 ${n}</span><span class="chip">🏆 ${s}</span><span class="chip">Lv ${g.livello}</span></div>
      ${me.id_gilda === g.id ? '<span class="badge">LA TUA GILDA</span>' : ''}
    </a>`).join('')}
    ${!me.id_gilda ? `<button class="card guild new" id="newGuild"><span class="emb">＋</span><h3>Fonda una gilda</h3><p class="muted">Costa ${coin(200, 'sm')}</p></button>` : ''}
  </div>`;
  const nb = $('#newGuild');
  if (nb) nb.onclick = () => {
    const ems = ['🦄', '🐙', '🌈', '🍕', '🚀', '🌵', '👑', '🐸']; let em = ems[0];
    const mo = modal(`<h2>🛡️ Fonda una gilda</h2><label class="fld">Nome<input id="gname" maxlength="30"></label><label class="fld">Motto<input id="gmotto" maxlength="80"></label>
      <div class="fld">Emblema<div class="avatars">${ems.map((e, i) => `<button class="av ${i ? '' : 'sel'}" data-em="${e}">${e}</button>`).join('')}</div></div>
      <button class="btn yellow full" id="gok">Fonda · ${coin(200, 'sm')}</button>`);
    $$('[data-em]', mo.el).forEach(b => b.onclick = () => { em = b.dataset.em; $$('[data-em]', mo.el).forEach(x => x.classList.toggle('sel', x === b)); });
    $('#gok', mo.el).onclick = () => {
      const nome = $('#gname', mo.el).value.trim();
      if (nome.length < 3) return toast('Nome troppo corto', 'err');
      if (DB.all('gilde').some(g => g.nome.toLowerCase() === nome.toLowerCase())) return toast('Esiste già una gilda con questo nome', 'err');
      if (me.monete < 200) return toast('Monete insufficienti', 'err');
      const g = DB.insert('gilde', { nome, motto: $('#gmotto', mo.el).value.trim() || null, emblema: em, colore: COLORI[Math.floor(Math.random() * 8)], data_fondazione: today(), livello: 1 });
      me.monete -= 200; me.id_gilda = g.id; me.ruolo_gilda = 'capo'; DB.save(); refreshTop(); mo.close(); Sfx.play('level'); location.hash = `#/gilda/${g.id}`;
    };
  };
}
function pageGilda(id) {
  if (Cloud.enabled) return pageGildaOnline(id);
  const g = DB.get('gilde', +id); if (!g) { location.hash = '#/gilde'; return; }
  const me = DB.me();
  const membri = DB.where('giocatori', x => x.id_gilda === g.id).map(x => ({ x, s: playerTotalScore(x.id), chars: DB.where('personaggi', p => p.id_giocatore === x.id) })).sort((a, b) => b.s - a.s);
  view.innerHTML = `
  <div class="page-head"><a class="link" href="#/gilde">← tutte le gilde</a></div>
  <div class="card guild-head" style="--gc:${g.colore}"><span class="emb">${g.emblema}</span><div><h2>${esc(g.nome)}</h2><p>“${esc(g.motto || '')}”</p>
    <div class="chips"><span class="chip">📅 dal ${fmtDate(g.data_fondazione)}</span><span class="chip">Lv ${g.livello}</span><span class="chip">👥 ${membri.length}</span><span class="chip">🏆 ${guildScore(g.id)}</span></div></div>
    <div>${me.id_gilda === g.id ? '<button class="btn red" id="leave">Lascia gilda</button>' : (me.id_gilda ? '<span class="muted small">Sei già in un\'altra gilda</span>' : '<button class="btn yellow" id="join">Unisciti!</button>')}</div>
  </div>
  <div class="card"><h3>👥 Membri</h3><div class="member-grid">
    ${membri.map(({ x, s, chars }, i) => `<div class="member ${x.id === me.id ? 'me' : ''}"><span class="pos">${i + 1}</span>${chars[0] ? cv('hero', chars[0].id, 64, false) : ''}<div><b>${x.avatar} ${esc(x.username)}</b><small>${x.ruolo_gilda === 'capo' ? '👑 capo' : 'membro'} · ${chars.map(c => `<a href="#/personaggio/${c.id}">${CLASSI[c.tipo].icona} ${esc(c.nome)}</a>`).join(', ')}</small></div><em>${s}</em></div>`).join('') || '<p class="muted">Nessun membro</p>'}
  </div></div>`;
  paint(view);
  const j = $('#join'), l = $('#leave');
  if (j) j.onclick = () => { me.id_gilda = g.id; me.ruolo_gilda = 'membro'; DB.save(); Sfx.play('buy'); toast(`Benvenuto nei ${g.emblema} ${esc(g.nome)}!`, 'ok'); pageGilda(id); };
  if (l) l.onclick = () => { me.id_gilda = null; me.ruolo_gilda = null; DB.save(); toast('Hai lasciato la gilda'); pageGilda(id); };
}
function pageClassifica(filter) {
  if (Cloud.enabled) return pageClassificaOnline(filter);
  const ms = storyMissions(), mid = +filter || 0, me = DB.me(), inf = mid === ENDLESS_ID;
  const parts = DB.where('partite', pa => inf ? pa.id_missione === ENDLESS_ID : (!mid ? pa.id_missione !== ENDLESS_ID : pa.id_missione === mid))
    .sort((a, b) => inf ? (b.stage - a.stage) || (b.punteggio - a.punteggio) : b.punteggio - a.punteggio).slice(0, 25);
  const players = DB.all('giocatori').map(g => ({ g, s: playerTotalScore(g.id) })).sort((a, b) => b.s - a.s).slice(0, 10);
  const medal = (i) => ['🥇', '🥈', '🥉'][i] || `${i + 1}`;
  view.innerHTML = `
  <div class="page-head"><h2>🏆 Classifica</h2><p>I migliori punteggi di tutti i giocatori.</p></div>
  <div class="grid-2">
    <div class="card"><h3>Migliori partite</h3>
      <div class="tabs small"><a class="tab sm ${!mid ? 'on' : ''}" href="#/classifica/0">🌍 Storia</a><a class="tab sm special ${inf ? 'on' : ''}" href="#/classifica/${ENDLESS_ID}">♾️ Infinita</a>${ms.map(m => `<a class="tab sm ${m.id === mid ? 'on' : ''}" href="#/classifica/${m.id}">${m.icona} ${m.id}</a>`).join('')}</div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Eroe</th><th>${inf ? 'Stage' : 'Missione'}</th><th>⭐</th><th>Tempo</th><th>Punti</th></tr></thead><tbody>
      ${parts.map((pa, i) => { const p = DB.get('personaggi', pa.id_personaggio), g = p && DB.get('giocatori', p.id_giocatore), m = DB.get('missioni', pa.id_missione);
        if (!p) return ''; return `<tr class="${g.id === me.id ? 'me' : ''}"><td>${medal(i)}</td><td><a href="#/personaggio/${p.id}">${CLASSI[p.tipo].icona} ${esc(p.nome)}</a><br><small class="muted">${g.avatar} ${esc(g.username)}</small></td>
        <td>${inf ? `<b class="stage-pill">${pa.stage}</b>` : `${m.icona} ${m.id}`}</td><td>${pa.stelle}</td><td>${pa.durata}s</td><td><b>${pa.punteggio}</b></td></tr>`; }).join('') || '<tr><td colspan="6" class="muted">Nessuna partita</td></tr>'}
      </tbody></table></div>
    </div>
    <div class="card"><h3>Top giocatori</h3>
      <ol class="podium">${players.map(({ g, s }, i) => `<li class="${g.id === me.id ? 'me' : ''}"><span class="pos">${medal(i)}</span><span class="av">${g.avatar}</span><b>${esc(g.username)}</b><span class="muted small">⭐${passLevel(g.pass_xp)} ${g.id_gilda ? DB.get('gilde', g.id_gilda).emblema : ''}</span><em>${s}</em></li>`).join('')}</ol>
    </div>
  </div>`;
}
function pageCerca(q0 = '') {
  view.innerHTML = `
  <div class="page-head"><h2>🔍 Cerca</h2><p>Eroi, giocatori, oggetti, pet, cosmetici, missioni, gilde e nemici.</p></div>
  <div class="search card"><span>🔍</span><input id="q" placeholder="Prova: drago, slime, ninja, corona…" value="${esc(decodeURIComponent(q0))}" autocomplete="off"></div>
  <div class="filters" id="flt">${['tutto', 'eroi', 'giocatori', 'oggetti', 'pet', 'cosmetici', 'missioni', 'gilde', 'nemici'].map((f, i) => `<button class="tab sm ${i ? '' : 'on'}" data-f="${f}">${f}</button>`).join('')}</div>
  <div id="results"></div>`;
  let filt = 'tutto';
  const run = () => {
    const q = $('#q').value.trim().toLowerCase();
    const has = (...s) => !q || s.some(x => String(x ?? '').toLowerCase().includes(q));
    const groups = {
      eroi: DB.all('personaggi').filter(p => has(p.nome, p.tipo, CLASSI[p.tipo].nome)).map(p => `<a class="res" href="#/personaggio/${p.id}">${cv('hero', p.id, 48, false)}<div><b>${esc(p.nome)}</b><small>${CLASSI[p.tipo].nome} · Lv ${p.livello} · ${esc(DB.get('giocatori', p.id_giocatore).username)}</small></div></a>`),
      giocatori: DB.all('giocatori').filter(g => has(g.username)).map(g => `<div class="res"><span class="r-ico">${g.avatar}</span><div><b>${esc(g.username)}</b><small>⭐ pass ${passLevel(g.pass_xp)} · ${g.id_gilda ? esc(DB.get('gilde', g.id_gilda).nome) : 'senza gilda'}</small></div></div>`),
      oggetti: DB.all('oggetti').filter(o => has(o.nome, o.tipo, o.rarita, o.descrizione)).map(o => `<a class="res" href="#/negozio/${(DB.where('catalogo', c => c.id_oggetto === o.id)[0] || {}).id_negozio || 1}" style="--rc:${RARITA[o.rarita]}">${cv('item', o.id, 48, false)}<div><b>${esc(o.nome)}</b><small>${o.rarita} · ${SLOTS[o.tipo].nome} · ${bonusTxt(o)}</small></div></a>`),
      pet: DB.all('specie').filter(s => has(s.nome, s.forma, s.rarita, s.descrizione)).map(s => `<a class="res" href="#/pet" style="--rc:${RARITA[s.rarita]}">${cv('pet', s.id, 48, false)}<div><b>${esc(s.nome)}</b><small>${s.rarita} · ${esc(s.descrizione)}</small></div></a>`),
      cosmetici: DB.all('cosmetici').filter(c => has(c.nome, c.tipo)).map(c => `<a class="res" href="#/negozio/guardaroba" style="--rc:${RARITA[c.rarita]}">${cv('cosm', c.id, 48, false)}<div><b>${esc(c.nome)}</b><small>${c.tipo} · ${c.solo_pass ? 'solo Pass' : c.prezzo + ' monete'}</small></div></a>`),
      missioni: DB.all('missioni').filter(m => has(m.titolo, m.descrizione)).map(m => `<a class="res" href="#/gioca"><span class="r-ico">${m.icona}</span><div><b>${esc(m.titolo)}</b><small>${'🔥'.repeat(m.difficolta)} · ${m.ondate} ondate</small></div></a>`),
      gilde: DB.all('gilde').filter(g => has(g.nome, g.motto)).map(g => `<a class="res" href="#/gilda/${g.id}"><span class="r-ico">${g.emblema}</span><div><b>${esc(g.nome)}</b><small>${esc(g.motto || '')}</small></div></a>`),
      nemici: DB.all('nemici').filter(n => has(n.nome, n.comportamento)).map(n => `<div class="res"><span class="r-ico dot" style="background:${n.colore}"></span><div><b>${esc(n.nome)}</b><small>❤️ ${n.hp} · 💢 ${n.danno} · ${n.comportamento}</small></div></div>`),
    };
    const out = Object.entries(groups).filter(([k]) => filt === 'tutto' || filt === k).filter(([, v]) => v.length)
      .map(([k, v]) => `<section class="card"><h3>${k} <small class="muted">(${v.length})</small></h3><div class="res-list">${v.join('')}</div></section>`).join('');
    $('#results').innerHTML = out || '<div class="card empty">😶 Nessun risultato per “' + esc(q) + '”</div>';
    paint($('#results'));
  };
  $('#q').addEventListener('input', run);
  $$('#flt .tab').forEach(b => b.onclick = () => { filt = b.dataset.f; $$('#flt .tab').forEach(x => x.classList.toggle('on', x === b)); run(); });
  run(); $('#q').focus();
}

/* Pagina tecnica NASCOSTA ai giocatori (nessun link): utile per la presentazione del progetto. URL: #/database */
function pageDatabase(sel) {
  const ent = SCHEMA.find(s => s.tabella === sel) || SCHEMA[0];
  const rows = ent.virtual ? DB.subTable(ent.virtual) : DB.all(ent.tabella);
  const cols = ent.attr.map(a => a[0]);
  view.innerHTML = `
  <div class="page-head"><h2>🗄️ Database (area tecnica)</h2><p>Pagina nascosta ai giocatori: mostra i dati organizzati secondo le entità dell'E/R.</p></div>
  <div class="card er"><h3>Diagramma E/R</h3><a href="er-diagram.svg" target="_blank"><img src="er-diagram.svg" alt="Diagramma E/R"></a>
    <h3 style="margin-top:14px">Estensioni v2 (pet, pass, cosmetici, sfide)</h3><a href="er-estensioni.svg" target="_blank"><img src="er-estensioni.svg" alt="Diagramma E/R estensioni"></a></div>
  <div class="tabs wrap">${SCHEMA.map(s => `<a class="tab sm ${s === ent ? 'on' : ''} ${s.tipo.startsWith('Relazione') ? 'rel' : ''}" href="#/database/${s.tabella}">${s.nome} <small>${s.virtual ? DB.subTable(s.virtual).length : DB.all(s.tabella).length}</small></a>`).join('')}</div>
  <div class="grid-db">
    <div class="card"><h3>${ent.nome}</h3><p><span class="tag">${ent.tipo}</span></p><p class="muted">${ent.desc}</p>
      <table class="tbl"><thead><tr><th>Attributo</th><th>Tipo</th><th>Chiave</th><th>Obbl.</th></tr></thead><tbody>
      ${ent.attr.map(([n, t, k, r]) => `<tr><td><b class="${k.includes('PK') ? 'pk' : ''}">${n}</b></td><td><code>${t}</code></td><td>${k}</td><td>${r ? '✔' : '<span class="muted">opz.</span>'}</td></tr>`).join('')}
      </tbody></table></div>
    <div class="card"><h3>Record <small class="muted">(${rows.length})</small></h3>
      <div class="tbl-wrap tall"><table class="tbl data"><thead><tr>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead><tbody>
      ${rows.slice(0, 200).map(r => `<tr>${cols.map(c => `<td>${r[c] == null ? '<span class="null">NULL</span>' : esc(typeof r[c] === 'boolean' ? (r[c] ? 'TRUE' : 'FALSE') : r[c])}</td>`).join('')}</tr>`).join('')}
      </tbody></table></div></div>
  </div>
  <div class="card"><h3>Relazioni e cardinalità</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Relazione</th><th>Lato A</th><th>Lato B</th><th>Tipo</th></tr></thead><tbody>
    ${RELAZIONI.map(r => `<tr><td><b>${r[0]}</b></td><td>${r[1]}</td><td>${r[2]}</td><td><span class="tag ${r[3] === 'N:M' ? 'nm' : ''}">${r[3]}</span></td></tr>`).join('')}
  </tbody></table></div></div>
  <div class="card row"><button class="btn" id="exp">⬇️ Esporta JSON</button><a class="btn" href="schema.sql" target="_blank">📄 schema.sql</a></div>`;
  $('#exp').onclick = () => { const b = new Blob([JSON.stringify(DB.data, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'echoes-database.json'; a.click(); };
}

function settingsModal() {
  const m = DB.data.meta;
  const mo = modal(`<h2>⚙️ Impostazioni</h2>
    <div class="settings">
      <label class="switch"><input type="checkbox" id="sSound" ${m.sound ? 'checked' : ''}><span></span>🔊 Suoni ed effetti</label>
      <label class="switch"><input type="checkbox" id="sShake" ${m.shake !== false ? 'checked' : ''}><span></span>📳 Tremolio dello schermo</label>
    </div>
    <div class="lang-row" data-noi18n><span>🌐 Lingua · Language</span>
      <button class="btn sm ${window.LANG === 'it' ? 'yellow' : ''}" id="lgIt">🇮🇹 Italiano</button><button class="btn sm ${window.LANG === 'en' ? 'yellow' : ''}" id="lgEn">🇬🇧 English</button></div>
    <div class="help-mini"><h3>Come si gioca</h3><p><kbd>WASD</kbd>/frecce o trascina il dito per muoverti. <b>Spari solo quando sei fermo</b>, al nemico più vicino.
    <kbd>SPAZIO</kbd> o 🌀 crea l'<b class="echo-word">Eco</b>: ripete i tuoi ultimi passi e spara anche mentre ti muovi. Tocca i <b>forzieri</b> per aprirli!</p></div>
    ${Cloud.enabled ? (Cloud.user ? '<button class="btn sm" id="sAcc">👤 Gestisci account</button>' : '') : '<p class="small muted">Modalità offline: i progressi sono salvati solo su questo dispositivo.</p><button class="btn red sm" id="sReset">♻️ Cancella tutti i progressi</button>'}
    ${(window.ECHOES_CONFIG || {}).portal ? '' : '<p class="small"><a href="privacy.html" target="_blank">Privacy</a> · <a href="termini.html" target="_blank">Termini</a></p>'}
    <p class="small muted" style="margin-top:12px">ECHOES · versione ${APP_VERSION}</p>`);
  $('#sSound', mo.el).onchange = (e) => { m.sound = e.target.checked; DB.save(); refreshTop(); };
  $('#sShake', mo.el).onchange = (e) => { m.shake = e.target.checked; DB.save(); };
  $('#lgIt', mo.el).onclick = () => window.LANG !== 'it' && window.setLang('it');
  $('#lgEn', mo.el).onclick = () => window.LANG !== 'en' && window.setLang('en');
  if ($('#sAcc', mo.el)) $('#sAcc', mo.el).onclick = () => { mo.close(); accountModal(); };
  if ($('#sReset', mo.el)) $('#sReset', mo.el).onclick = () => {
    const m2 = modal('<h2>♻️ Sicuro?</h2><p>Cancello tutti i tuoi progressi e ricomincio da capo?</p><div class="row center"><button class="btn red" id="y">Sì, cancella</button><button class="btn" id="n">Annulla</button></div>');
    $('#n', m2.el).onclick = m2.close; $('#y', m2.el).onclick = () => { DB.reset(); m2.close(); location.hash = '#/'; boot(); };
  };
}


/* ================= MENU HUB (telefono e tablet) ================= */
function hubOpen() { return !$('#hub').classList.contains('hidden'); }
function closeHub() {
  const h = $('#hub'); if (!hubOpen()) return;
  h.classList.add('closing'); $('#hubBtn').classList.remove('open'); $('#hubBtn i').textContent = '☰'; h.setAttribute('aria-hidden', 'true');
  setTimeout(() => { h.classList.add('hidden'); h.classList.remove('closing'); h.innerHTML = ''; }, 220);
}
function openHub() {
  const me = DB.me(); if (!me) return;
  const lv = passLevel(me.pass_xp), into = me.pass_xp - (lv - 1) * PASS_XP_LVL, claim = claimableCount();
  const p = DB.activeChar(), pet = DB.activePet(), sp = pet && DB.get('specie', pet.id_specie), g = me.id_gilda && DB.get('gilde', me.id_gilda);
  const q = dailyQuests(), qDone = q.filter(x => x.riscattata).length;
  const tiles = [
    ['#/negozio', '🛒', 'Negozio', 'yellow', `${DB.all('oggetti').length} oggetti`],
    ['#/negozio/guardaroba', '🎩', 'Guardaroba', 'pink', 'stile'],
    ['#/pet', '🐾', 'Pet', 'mint', sp ? esc(pet.nome) : 'nessuno'],
    ['#/pass', '⭐', 'Pass', 'sky', `livello ${lv}`, claim],
    ['#/pass', '📅', 'Giornaliere', 'orange', `${qDone}/3 fatte`],
    ['#/gilde', '🛡️', 'Gilde', 'purple', Cloud.isGuest ? '🔒 account' : g ? esc(g.nome.split(' ')[0]) : 'unisciti'],
    ['#/classifica', '🏆', 'Classifica', 'gold', Cloud.isGuest ? '🔒 account' : Cloud.enabled ? 'mondiale' : 'top 25'],
    ['#/cerca', '🔍', 'Cerca', 'ink', 'tutto'],
  ];
  const h = $('#hub');
  h.innerHTML = `<div class="hub-sheet" role="dialog" aria-label="Menu">
    <button class="hub-grab" aria-label="Chiudi menu"></button>
    <div class="hub-head">
      <div class="hub-av">${me.avatar}</div>
      <div class="hub-who"><b>${esc(me.username)}</b><small>${g ? `${g.emblema} ${esc(g.nome)}` : 'Senza gilda'}</small>
        <div class="hub-pills">${coin(me.monete)}<span class="chip">⭐ Lv ${lv}</span></div></div>
      <div class="hub-team">${cv('hero', p.id, 64)}${sp ? cv('pet', sp.id, 52) : ''}</div>
    </div>
    ${expBar(lv >= PASS_MAX ? PASS_XP_LVL : into, PASS_XP_LVL, 'Pass XP', 'pass')}
    <div class="hub-grid">${tiles.map(([href, ic, name, col, sub, badge], i) => `<a class="hub-tile ${col}" href="${href}" style="--d:${i * 0.035}s"><span>${ic}</span><b>${name}</b><small>${sub}</small>${badge ? `<em class="hub-badge">${badge}</em>` : ''}</a>`).join('')}</div>
    <div class="hub-row">
      <button class="btn sm" id="hubSound">${DB.data.meta.sound ? '🔊 Audio on' : '🔇 Audio off'}</button>
      ${Cloud.enabled && Cloud.user ? '<button class="btn sm" id="hubAcc">👤 Account</button>' : ''}
      <button class="btn sm" id="hubSet">⚙️ Impostazioni</button>
      ${deferredPrompt ? '<button class="btn sm yellow" id="hubInstall">📲 Installa app</button>' : ''}
    </div>
  </div>`;
  h.classList.remove('hidden', 'closing'); h.setAttribute('aria-hidden', 'false'); $('#hubBtn').classList.add('open'); $('#hubBtn i').textContent = '✕';
  paint(h);
  h.onclick = (e) => {
    if (e.target === h || e.target.closest('.hub-grab')) { closeHub(); return; }
    const t = e.target.closest('.hub-tile');
    if (t && t.getAttribute('href') === location.hash) { e.preventDefault(); closeHub(); }
  };
  $('#hubSound', h).onclick = () => { DB.data.meta.sound = !DB.data.meta.sound; DB.save(); refreshTop(); Sfx.init(); Sfx.play('click'); $('#hubSound', h).textContent = DB.data.meta.sound ? '🔊 Audio on' : '🔇 Audio off'; };
  $('#hubSet', h).onclick = () => { closeHub(); settingsModal(); };
  if ($('#hubAcc', h)) $('#hubAcc', h).onclick = () => { closeHub(); accountModal(); };
  const inst = $('#hubInstall', h); if (inst) inst.onclick = () => { closeHub(); $('#installBtn').click(); };
}
const HUB_ROUTES = new Set(['negozio', 'pet', 'pass', 'gilde', 'classifica', 'cerca']);
$('#hubBtn').onclick = () => { Sfx.play('click'); hubOpen() ? closeHub() : openHub(); };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && hubOpen()) closeHub(); });

/* ================= ROUTER ================= */
const ROUTES = [
  [/^#?\/?$/, 'home', pageHome], [/^#\/gioca$/, 'gioca', pageMissioni], [/^#\/partita\/(\d+)$/, 'gioca', pagePartita],
  [/^#\/personaggi$/, 'personaggi', pagePersonaggi], [/^#\/personaggio\/(\d+)$/, 'personaggi', pagePersonaggio],
  [/^#\/negozio(?:\/(\w+))?(?:\/(\w+))?$/, 'negozio', pageNegozio], [/^#\/pet$/, 'pet', pagePet], [/^#\/pass$/, 'pass', pagePass],
  [/^#\/gilde$/, 'gilde', pageGilde], [/^#\/gilda\/(\d+)$/, 'gilde', pageGilda],
  [/^#\/classifica(?:\/(\d+))?$/, 'classifica', pageClassifica], [/^#\/cerca(?:\/(.*))?$/, 'cerca', pageCerca], [/^#\/database(?:\/(\w+))?$/, 'database', pageDatabase],
];
function router() {
  if (game) { game.destroy(); game = null; }
  document.body.classList.remove('playing');
  closeModal(); clearPerkKeys(); closeHub();
  if (Cloud.enabled && !Cloud.user) { pageLogin(); refreshTop(); return; }
  // arrivati dal link "nuova password": la finestra resta aperta finché la password non è salvata
  if (Cloud.enabled && Cloud.recoveryPending) setTimeout(() => { if (Cloud.recoveryPending && !document.querySelector('#np')) passwordRecoveryModal(); }, 0);
  document.body.classList.remove('auth');
  if (!DB.me()) { view.innerHTML = '<div class="splash"><h1 class="title-big">ECHOES<span>Arena del Tempo</span></h1></div>'; heroCreator(true, () => router()); return; }
  const h = location.hash || '#/';
  for (const [re, key, fn] of ROUTES) {
    const mm = h.match(re);
    if (mm) {
      $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.r === key));
      $$('#tabbar [data-r]').forEach(a => a.classList.toggle('on', a.dataset.r === key || (a.dataset.r === 'hub' && HUB_ROUTES.has(key))));
      view.dataset.page = key;
      view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
      fn(mm[1], mm[2]); refreshTop(); window.scrollTo(0, 0);
      return;
    }
  }
  location.hash = '#/';
}
async function boot() {
  view.innerHTML = '<div class="splash"><h1 class="title-big">ECHOES<span>Arena del Tempo</span></h1><p class="splash-load"><span class="spinner"></span> Caricamento…</p></div>';
  let online = false;
  try { online = await Cloud.init(); } catch (e) { console.warn('Cloud non disponibile', e); }
  if (!online) DB.useOffline(); else if (!Cloud.user) DB.memoryOnly();
  if (online) bindCloudEvents();
  refreshTop(); updateCloudPill(); router();
  if (online && Cloud.notice) setTimeout(showCloudNotice, 300);
}

window.addEventListener('hashchange', router);
document.addEventListener('pointerdown', () => Sfx.init(), { once: true });
document.addEventListener('keydown', () => Sfx.init(), { once: true });
$('#soundBtn').onclick = () => { DB.data.meta.sound = !DB.data.meta.sound; DB.save(); refreshTop(); Sfx.init(); Sfx.play('click'); };
$('#setBtn').onclick = settingsModal;
document.addEventListener('click', (e) => { if (e.target.closest('.btn, .tile, .tab, .slot, .inv-tile, .cos-tile, .pet-tile')) Sfx.play('click'); });

// pausa automatica se l'app va in secondo piano (telefono bloccato, cambio app o scheda)
document.addEventListener('visibilitychange', () => { if (document.hidden && game && game.state === 'playing' && game.o.onPause) game.o.onPause(); });
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); if ((window.ECHOES_CONFIG || {}).portal) return; deferredPrompt = e; $('#installBtn').classList.remove('hidden'); });
$('#installBtn').onclick = async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; $('#installBtn').classList.add('hidden'); };
const APP_VERSION = '18';
// Versione per i portali di giochi (CrazyGames, Poki, ...): config.js con  portal: true
// → niente login (i portali non lo permettono), salvataggio sul dispositivo, niente installazione come app.
const PORTAL = !!(window.ECHOES_CONFIG || {}).portal;
if (PORTAL && 'serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
if (!PORTAL && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(reg => { reg.update(); setInterval(() => reg.update(), 30 * 60 * 1000); }).catch(() => {}));
  // quando arriva una versione nuova del gioco la pagina si ricarica da sola (mai durante una partita)
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return; reloading = true;
    if (game) { toast('🔄 Nuova versione pronta: si aggiornerà alla fine della partita'); window.addEventListener('hashchange', () => location.reload(), { once: true }); }
    else location.reload();
  });
}

// versione per i portali: aspetta che il kit del portale sia pronto (es. salvataggi CrazyGames)
(window.ECHOES_READY || Promise.resolve()).then(boot, boot);
