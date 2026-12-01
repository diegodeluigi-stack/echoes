/* =========================================================
   ECHOES · Arena del Tempo — Interfaccia (SPA + router)
   Pagine: Home, Missioni, Partita, Eroi (elenco + dettaglio),
   Negozio, Gilde (elenco + dettaglio), Classifica, Cerca, Database
   ========================================================= */
'use strict';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const view = $('#view');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (s) => { if (!s) return '—'; const d = new Date(s); return isNaN(d) ? s : d.toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' }); };
const stars = (n, max = 3) => '<span class="stars">' + Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}">★</i>`).join('') + '</span>';
const COLORI = ['#ff8a5c', '#8f7bff', '#4fd18b', '#ff5fa2', '#ffd84d', '#5cc8ff', '#ff4d6d', '#3ddbb0'];
const AVATAR = ['🦊', '🐸', '🐼', '🐙', '🦄', '🐯', '🐧', '🦖', '🐝', '🐨', '🦉', '🐲'];

let game = null;

/* ---------------- utilità UI ---------------- */
function toast(msg, type = '') {
  const t = document.createElement('div'); t.className = `toast ${type}`; t.innerHTML = msg;
  $('#toasts').appendChild(t); setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3000);
}
function modal(html, { onClose, closable = true } = {}) {
  const m = $('#modal');
  m.innerHTML = `<div class="modal-card pop">${closable ? '<button class="modal-x" aria-label="Chiudi">✕</button>' : ''}${html}</div>`;
  m.classList.remove('hidden');
  const close = () => { m.classList.add('hidden'); m.innerHTML = ''; onClose && onClose(); };
  if (closable) { $('.modal-x', m).onclick = close; m.onclick = (e) => { if (e.target === m) close(); }; } else m.onclick = null;
  return { el: m, close };
}
function portrait(canvas, p, size = 120, ghost = false) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = size * dpr; canvas.height = size * dpr; canvas.style.width = size + 'px'; canvas.style.height = size + 'px';
  const c = canvas.getContext('2d'); c.scale(dpr, dpr);
  drawHero(c, size / 2, size * 0.58, size * 0.3, p.tipo, ghost ? '#9ff6ff' : p.colore, { x: 0.3, y: 0.3 }, 0, 1, ghost);
}
function paintPortraits() { $$('canvas[data-hero]').forEach(cv => { const p = DB.get('personaggi', +cv.dataset.hero); if (p) portrait(cv, p, +cv.dataset.size || 110); }); }
function refreshTop() {
  const me = DB.me();
  $('#coinPill').innerHTML = me ? `🪙 <b>${me.monete}</b>` : '🪙 0';
  $('#soundBtn').textContent = DB.data.meta.sound ? '🔊' : '🔇';
  Sfx.on = DB.data.meta.sound;
}
function expBar(p) {
  const need = expNeeded(p.livello), pct = Math.min(100, p.esperienza / need * 100);
  return `<div class="bar exp"><span style="width:${pct}%"></span><em>EXP ${p.esperienza}/${need}</em></div>`;
}
function charCardMini(p, extra = '') {
  const cls = CLASSI[p.tipo];
  return `<div class="hero-mini"><canvas data-hero="${p.id}" data-size="64"></canvas><div><b>${esc(p.nome)}</b><small>${cls.icona} ${cls.nome} · Lv ${p.livello}</small>${extra}</div></div>`;
}
function missionUnlocked(m) {
  if (m.id === 1) return true;
  const chars = DB.myChars().map(p => p.id);
  return DB.all('partite').some(pa => pa.id_missione === m.id - 1 && pa.esito === 'vittoria' && chars.includes(pa.id_personaggio));
}
function bestOf(m) {
  const chars = DB.myChars().map(p => p.id);
  const mine = DB.where('partite', pa => pa.id_missione === m.id && chars.includes(pa.id_personaggio));
  return { stelle: Math.max(0, ...mine.map(x => x.stelle)), punti: Math.max(0, ...mine.map(x => x.punteggio)), giocate: mine.length };
}

/* ================= PAGINE ================= */

function pageHome() {
  const me = DB.me(), p = DB.activeChar(), g = me.id_gilda ? DB.get('gilde', me.id_gilda) : null;
  const st = charStats(p);
  const totStelle = DB.all('missioni').reduce((s, m) => s + bestOf(m).stelle, 0);
  const next = DB.all('missioni').filter(missionUnlocked).pop();
  view.innerHTML = `
  <section class="hero-banner card pop">
    <div class="hero-text">
      <span class="tag">🎮 Nuovo gioco originale</span>
      <h1 class="title-big">ECHOES<span>Arena del Tempo</span></h1>
      <p class="lead">Combatti orde di mostri buffi… insieme al <b>tuo passato</b>! Premi <kbd>SPAZIO</kbd> e la tua <b class="echo-word">Eco</b> ripeterà gli ultimi secondi dei tuoi movimenti, sparando con te e poi esplodendo. 💥</p>
      <div class="row">
        <a class="btn big yellow wobble" href="#/partita/${next.id}">▶ GIOCA ORA</a>
        <a class="btn" href="#/gioca">🗺️ Missioni</a>
      </div>
    </div>
    <div class="hero-art"><canvas id="heroArt" width="320" height="260"></canvas></div>
  </section>

  <section class="grid-3">
    <div class="card player-card">
      <div class="avatar">${me.avatar}</div>
      <div><h3>${esc(me.username)}</h3>
      <p class="muted">${g ? `${g.emblema} ${esc(g.nome)} · ${me.ruolo_gilda}` : 'Nessuna gilda — <a href="#/gilde">unisciti!</a>'}</p>
      <div class="chips"><span class="chip">🪙 ${me.monete}</span><span class="chip">⭐ ${totStelle}/18</span><span class="chip">🏆 ${playerTotalScore(me.id)}</span></div></div>
    </div>
    <a class="card char-card" href="#/personaggio/${p.id}">
      ${charCardMini(p)}
      ${expBar(p)}
      <div class="chips"><span class="chip">❤️ ${st.hp}</span><span class="chip">⚔️ ${st.atk}</span><span class="chip">👟 ${st.vel}</span></div>
    </a>
    <div class="card howto">
      <h3>Come si gioca</h3>
      <ul>
        <li><kbd>WASD</kbd>/<kbd>frecce</kbd> o trascina il dito per muoverti</li>
        <li>Spari <b>da solo</b> al nemico più vicino</li>
        <li><kbd>SPAZIO</kbd> / pulsante 🌀 = crea l'<b class="echo-word">Eco</b></li>
        <li>Tra le ondate scegli un potenziamento</li>
      </ul>
    </div>
  </section>

  <section class="tiles">
    ${[['#/gioca', '🗺️', 'Missioni', 'mint'], ['#/personaggi', '🧙', 'Eroi', 'purple'], ['#/negozio', '🛒', 'Negozio', 'yellow'], ['#/gilde', '🛡️', 'Gilde', 'pink'],
       ['#/classifica', '🏆', 'Classifica', 'sky'], ['#/cerca', '🔍', 'Cerca', 'orange'], ['#/database', '🗄️', 'Database E/R', 'ink']]
      .map(([h, i, n, c]) => `<a class="tile ${c}" href="${h}"><span>${i}</span><b>${n}</b></a>`).join('')}
  </section>`;
  paintPortraits();
  // animazione: eroe + eco
  const cv = $('#heroArt'), c = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = 320 * dpr; cv.height = 260 * dpr; c.scale(dpr, dpr);
  const t0 = performance.now();
  const loop = (ts) => {
    if (!document.body.contains(cv)) return;
    const t = (ts - t0) / 1000; c.clearRect(0, 0, 320, 260);
    const px = 160 + Math.cos(t * 1.2) * 70, py = 140 + Math.sin(t * 2.4) * 35;
    const ex = 160 + Math.cos((t - 1.2) * 1.2) * 70, ey = 140 + Math.sin((t - 1.2) * 2.4) * 35;
    c.strokeStyle = 'rgba(47,216,255,.6)'; c.lineWidth = 4; c.setLineDash([2, 10]); c.lineCap = 'round'; c.beginPath();
    for (let k = 0; k <= 30; k++) { const tt = t - 1.2 + k / 30 * 1.2; const x = 160 + Math.cos(tt * 1.2) * 70, y = 140 + Math.sin(tt * 2.4) * 35; k ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.stroke(); c.setLineDash([]);
    drawHero(c, ex, ey, 30, p.tipo, '#9ff6ff', { x: -Math.sin((t - 1.2) * 1.2), y: Math.cos((t - 1.2) * 2.4) }, t, 0.6, true);
    drawHero(c, px, py, 34, p.tipo, p.colore, { x: -Math.sin(t * 1.2), y: Math.cos(t * 2.4) }, t);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function pageMissioni() {
  const p = DB.activeChar();
  view.innerHTML = `
  <div class="page-head"><h2>🗺️ Missioni</h2><p>Completa una missione per sbloccare la successiva. Ogni obiettivo raggiunto vale una ⭐.</p></div>
  <div class="card active-bar">${charCardMini(p, `<a class="link" href="#/personaggi">cambia eroe →</a>`)}</div>
  <div class="missions">
  ${DB.all('missioni').map(m => {
    const ok = missionUnlocked(m), b = bestOf(m);
    const obj = DB.where('obiettivi', o => o.id_missione === m.id).sort((a, c) => a.numero - c.numero);
    const nem = [...new Set(DB.where('comparse', c => c.id_missione === m.id).map(c => c.id_nemico))].map(id => DB.get('nemici', id));
    return `<article class="card mission ${ok ? '' : 'locked'}" style="--amb:${m.ambientazione}">
      <div class="m-top"><span class="m-icon">${m.icona}</span><div><h3>${m.id}. ${esc(m.titolo)}</h3>
      <div class="diff">${'🔥'.repeat(m.difficolta)}<span>${'·'.repeat(5 - m.difficolta)}</span></div></div>${stars(b.stelle)}</div>
      <p>${esc(m.descrizione)}</p>
      <ul class="obj">${obj.map(o => `<li>${o.numero}. ${esc(o.descrizione)}</li>`).join('')}</ul>
      <div class="chips"><span class="chip">🌊 ${m.ondate} ondate</span><span class="chip">🪙 +${m.ricompensa_monete}</span><span class="chip">✨ +${m.ricompensa_exp} exp</span>${b.punti ? `<span class="chip">🏆 ${b.punti}</span>` : ''}</div>
      <div class="foes">${nem.map(n => `<span title="${esc(n.nome)}" style="background:${n.colore}"></span>`).join('')}<small>${nem.map(n => esc(n.nome)).join(', ')}</small></div>
      ${ok ? `<a class="btn yellow" href="#/partita/${m.id}">▶ Gioca</a>` : `<button class="btn" disabled>🔒 Completa la missione ${m.id - 1}</button>`}
    </article>`;
  }).join('')}
  </div>`;
  paintPortraits();
}

function pagePartita(id) {
  const m = DB.get('missioni', +id);
  if (!m || !missionUnlocked(m)) { location.hash = '#/gioca'; return; }
  const p = DB.activeChar(), st = charStats(p);
  document.body.classList.add('playing');
  view.innerHTML = `
  <div class="game-wrap">
    <canvas id="gameCanvas"></canvas>
    <div class="hud">
      <div class="hud-left">
        <div class="hud-hero">${charCardMini(p)}</div>
        <div class="bar hp"><span id="hpBar"></span><em id="hpTxt"></em></div>
      </div>
      <div class="hud-mid"><b id="waveTxt"></b><div class="bar boss hidden" id="bossWrap"><span id="bossBar"></span><em>RE CLESSIDRA</em></div></div>
      <div class="hud-right"><span class="chip">🏆 <b id="scoreTxt">0</b></span><span class="chip">🪙 <b id="coinTxt">0</b></span><button class="icon-btn" id="pauseBtn" title="Pausa (P)">⏸</button></div>
    </div>
    <div class="hud-obj card" id="objBox"></div>
    <button class="echo-btn" id="echoBtn" aria-label="Crea Eco"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" class="track"/><circle cx="50" cy="50" r="44" class="fill" id="echoRing"/></svg><span>🌀</span><small>ECO</small></button>
    <div class="mobile-hint">Trascina per muoverti · 🌀 per l'Eco</div>
  </div>`;
  paintPortraits();
  const nemici = {}; DB.all('nemici').forEach(n => nemici[n.id] = n);
  const hpBar = $('#hpBar'), hpTxt = $('#hpTxt'), waveTxt = $('#waveTxt'), scoreTxt = $('#scoreTxt'), coinTxt = $('#coinTxt'), ring = $('#echoRing'), echoBtn = $('#echoBtn'), objBox = $('#objBox');
  const CIRC = 2 * Math.PI * 44; ring.style.strokeDasharray = CIRC;
  const pauseMenu = () => {
    if (!game || game.state !== 'playing') return;
    game.pause();
    modal(`<h2>⏸ Pausa</h2><p class="muted">${esc(m.titolo)}</p>
      <div class="col"><button class="btn yellow big" id="resume">▶ Riprendi</button><button class="btn" id="restart">🔁 Ricomincia</button><a class="btn" href="#/gioca">🚪 Esci dalla missione</a></div>`,
      { onClose: () => game && game.resume() });
    $('#resume').onclick = () => { $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; game.resume(); };
    $('#restart').onclick = () => { $('#modal').classList.add('hidden'); router(true); };
    $$('#modal a').forEach(a => a.onclick = () => { $('#modal').classList.add('hidden'); });
  };
  game = new Game($('#gameCanvas'), {
    char: p, stats: st, mission: m, nemici,
    comparse: DB.where('comparse', c => c.id_missione === m.id),
    obiettivi: DB.where('obiettivi', o => o.id_missione === m.id).sort((a, b) => a.numero - b.numero),
    onPause: pauseMenu,
    onHud: (h) => {
      hpBar.style.width = (h.hp / h.maxHp * 100) + '%'; hpTxt.textContent = `${Math.ceil(h.hp)} / ${Math.round(h.maxHp)}`;
      waveTxt.textContent = `Ondata ${h.wave}/${h.ondate} · ${Math.floor(h.time)}s`;
      scoreTxt.textContent = h.score; coinTxt.textContent = h.coins;
      ring.style.strokeDashoffset = CIRC * (1 - h.echo); echoBtn.classList.toggle('ready', h.echo >= 1);
      $('#bossWrap').classList.toggle('hidden', h.boss == null); if (h.boss != null) $('#bossBar').style.width = (h.boss * 100) + '%';
      objBox.innerHTML = h.obj.map(o => `<div class="${o.done ? 'done' : ''}"><i>${o.done ? '⭐' : '☆'}</i><span>${esc(o.d)}</span><b>${o.label}</b></div>`).join('');
    },
    onPerk: (perks) => {
      const mo = modal(`<h2>✨ Ondata superata!</h2><p class="muted">Scegli un potenziamento</p>
        <div class="perks">${perks.map(k => `<button class="perk" data-id="${k.id}"><span>${k.icona}</span><b>${k.nome}</b><small>${k.desc}</small></button>`).join('')}</div>`, { closable: false });
      $$('.perk', mo.el).forEach(b => b.onclick = () => { Sfx.play('click'); mo.close(); game.applyPerk(b.dataset.id); });
    },
    onEnd: (res) => endMatch(m, p, res),
  });
  echoBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); game.triggerEcho(); });
  $('#pauseBtn').onclick = pauseMenu;
}

function endMatch(m, p, res) {
  const me = DB.me();
  const win = res.esito === 'vittoria';
  const bonusGilda = me.id_gilda ? 1.1 : 1;
  const monete = Math.round((res.monete + (win ? m.ricompensa_monete : 0)) * bonusGilda);
  const exp = res.xp + (win ? m.ricompensa_exp : Math.round(m.ricompensa_exp * 0.2));
  const part = DB.insert('partite', { data_inizio: new Date().toISOString().slice(0, 19), durata: res.durata, punteggio: res.punteggio, esito: res.esito,
    stelle: res.stelle, monete_raccolte: monete, id_personaggio: p.id, id_missione: m.id });
  Object.entries(res.kills).forEach(([idn, q]) => DB.data.abbattimenti.push({ id_partita: part.id, id_nemico: +idn, quantita: q }));
  me.monete += monete;
  p.esperienza += exp; let lv = 0;
  const spec = CLASSI[p.tipo].spec;
  while (p.esperienza >= expNeeded(p.livello)) { p.esperienza -= expNeeded(p.livello); p.livello++; p.hp_max += 8; p.attacco += 2; p[spec] += 1; lv++; }
  DB.save(); refreshTop();
  const nextM = DB.get('missioni', m.id + 1);
  const mo = modal(`
    <div class="result ${win ? 'win' : 'lose'}">
      <h2>${win ? '🎉 Vittoria!' : '💫 Sconfitta…'}</h2>
      <div class="big-stars">${stars(res.stelle)}</div>
      <div class="res-grid">
        <div><small>Punteggio</small><b>${res.punteggio}</b></div><div><small>Tempo</small><b>${res.durata}s</b></div>
        <div><small>Nemici</small><b>${res.totalKills}</b></div><div><small>Con l'Eco</small><b>${res.echoKills}</b></div>
        <div><small>Monete</small><b>+${monete} 🪙</b></div><div><small>Esperienza</small><b>+${exp} ✨</b></div>
      </div>
      ${bonusGilda > 1 ? '<p class="muted">Bonus gilda +10% monete applicato 🛡️</p>' : ''}
      ${lv ? `<div class="levelup">⬆️ ${esc(p.nome)} sale al livello <b>${p.livello}</b>!</div>` : ''}
      <ul class="obj res-obj">${res.obiettivi.map(o => `<li class="${o.done ? 'done' : ''}">${o.done ? '⭐' : '☆'} ${esc(o.descrizione)}</li>`).join('')}</ul>
      <div class="row center">
        <button class="btn" id="again">🔁 Riprova</button>
        ${win && nextM ? `<a class="btn yellow" href="#/partita/${nextM.id}" id="nextBtn">Prossima ▶</a>` : ''}
        <a class="btn" href="#/gioca" id="toMissions">🗺️ Missioni</a>
      </div>
    </div>`, { closable: false });
  if (lv) setTimeout(() => Sfx.play('level'), 900);
  $('#again', mo.el).onclick = () => { mo.close(); router(true); };
  $$('a', mo.el).forEach(a => a.addEventListener('click', () => mo.close()));
}

function pagePersonaggi() {
  const mine = DB.myChars(), active = DB.activeChar();
  view.innerHTML = `
  <div class="page-head"><h2>🧙 I tuoi Eroi</h2><p>Ogni <b>Personaggio</b> è un Guerriero, un Mago o un Arciere (generalizzazione totale ed esclusiva).</p></div>
  <div class="heroes">
    ${mine.map(p => { const st = charStats(p), cls = CLASSI[p.tipo]; return `
    <article class="card hero-card ${p.id === active.id ? 'active' : ''}" style="--hc:${p.colore}">
      ${p.id === active.id ? '<span class="badge">ATTIVO</span>' : ''}
      <canvas data-hero="${p.id}" data-size="120"></canvas>
      <h3>${esc(p.nome)}</h3><p class="muted">${cls.icona} ${cls.nome} · Livello ${p.livello}</p>
      ${expBar(p)}
      <div class="chips"><span class="chip">❤️ ${st.hp}</span><span class="chip">⚔️ ${st.atk}</span><span class="chip">👟 ${st.vel}</span><span class="chip">${cls.spec} ${st.specVal}</span></div>
      <div class="row center">${p.id !== active.id ? `<button class="btn yellow sm" data-act="${p.id}">Usa</button>` : ''}<a class="btn sm" href="#/personaggio/${p.id}">Dettagli</a></div>
    </article>`; }).join('')}
    ${mine.length < 4 ? `<button class="card hero-card new" id="newHero"><span>＋</span><b>Nuovo eroe</b><small>${mine.length}/4</small></button>` : ''}
  </div>`;
  paintPortraits();
  $$('[data-act]').forEach(b => b.onclick = () => { DB.data.meta.activeChar = +b.dataset.act; DB.save(); Sfx.play('click'); toast('Eroe attivo cambiato!'); pagePersonaggi(); });
  const nb = $('#newHero'); if (nb) nb.onclick = () => heroCreator(false);
}

function heroCreator(first, onDone) {
  let tipo = 'guerriero', colore = CLASSI.guerriero.colore, avatar = AVATAR[0];
  const mo = modal(`
    <h2>${first ? '👋 Benvenuto in ECHOES!' : '✨ Crea un nuovo eroe'}</h2>
    ${first ? `<label class="fld">Il tuo nome da giocatore<input id="uname" maxlength="20" placeholder="es. SuperGiulia" autocomplete="off"></label>
      <div class="fld">Avatar<div class="avatars">${AVATAR.map((a, i) => `<button class="av ${i ? '' : 'sel'}" data-av="${a}">${a}</button>`).join('')}</div></div>` : ''}
    <div class="fld">Classe<div class="classes">${Object.entries(CLASSI).map(([k, c]) => `
      <button class="cls ${k === tipo ? 'sel' : ''}" data-cls="${k}"><canvas data-prev="${k}"></canvas><b>${c.icona} ${c.nome}</b><small>${c.desc}</small>
      <span class="chips"><span class="chip">❤️ ${c.hp}</span><span class="chip">⚔️ ${c.atk}</span><span class="chip">${c.spec}</span></span></button>`).join('')}</div></div>
    <label class="fld">Nome dell'eroe<input id="hname" maxlength="18" placeholder="es. Biscottone" autocomplete="off"></label>
    <div class="fld">Colore<div class="colors">${COLORI.map(c => `<button class="col-dot" data-col="${c}" style="background:${c}"></button>`).join('')}</div></div>
    <button class="btn yellow big full" id="createHero">${first ? '🚀 Inizia l\'avventura' : 'Crea eroe'}</button>`, { closable: !first });
  const draw = () => $$('[data-prev]', mo.el).forEach(cv => portrait(cv, { tipo: cv.dataset.prev, colore: cv.dataset.prev === tipo ? colore : CLASSI[cv.dataset.prev].colore }, 72));
  draw();
  $$('.cls', mo.el).forEach(b => b.onclick = () => { tipo = b.dataset.cls; colore = CLASSI[tipo].colore; $$('.cls', mo.el).forEach(x => x.classList.toggle('sel', x === b)); draw(); Sfx.play('click'); });
  $$('.col-dot', mo.el).forEach(b => b.onclick = () => { colore = b.dataset.col; draw(); Sfx.play('click'); });
  $$('.av', mo.el).forEach(b => b.onclick = () => { avatar = b.dataset.av; $$('.av', mo.el).forEach(x => x.classList.toggle('sel', x === b)); });
  $('#createHero', mo.el).onclick = () => {
    Sfx.init();
    const hname = $('#hname', mo.el).value.trim() || ({ guerriero: 'Brontolo', mago: 'Zuccherino', arciere: 'Saetta' })[tipo];
    if (first) {
      const u = $('#uname', mo.el).value.trim();
      if (u.length < 3) { toast('Il nome deve avere almeno 3 caratteri', 'err'); return; }
      if (DB.all('giocatori').some(g => g.username.toLowerCase() === u.toLowerCase())) { toast('Nome già usato da un altro giocatore', 'err'); return; }
      const g = DB.insert('giocatori', { username: u, email: null, avatar, data_iscrizione: new Date().toISOString().slice(0, 10), monete: 150, id_gilda: null, ruolo_gilda: null });
      DB.data.meta.currentPlayer = g.id;
    }
    const c = CLASSI[tipo];
    const p = DB.insert('personaggi', { nome: hname, tipo, livello: 1, esperienza: 0, hp_max: c.hp, attacco: c.atk, velocita: c.vel, colore,
      data_creazione: new Date().toISOString().slice(0, 10), id_giocatore: DB.me().id, forza: null, mana: null, precisione: null, [c.spec]: c.specVal });
    if (first) DB.insert('inventario', { id_personaggio: p.id, id_oggetto: 10, quantita: 1, equipaggiato: true });
    DB.data.meta.activeChar = p.id; DB.save();
    mo.close(); Sfx.play('level'); refreshTop();
    toast(first ? `Benvenuto, <b>${esc(DB.me().username)}</b>! Ti abbiamo regalato un 🍀 Amuleto Fortunato` : `${esc(p.nome)} è pronto!`);
    onDone ? onDone() : router(true);
  };
}

function pagePersonaggio(id) {
  const p = DB.get('personaggi', +id); if (!p) { location.hash = '#/personaggi'; return; }
  const owner = DB.get('giocatori', p.id_giocatore), mine = owner.id === DB.me().id, st = charStats(p), cls = CLASSI[p.tipo];
  const inv = DB.where('inventario', i => i.id_personaggio === p.id);
  const parts = DB.where('partite', pa => pa.id_personaggio === p.id).sort((a, b) => b.data_inizio.localeCompare(a.data_inizio));
  const row = (k, base, tot) => `<tr><td>${k}</td><td>${base}</td><td>${tot !== base ? `<b class="up">${tot}</b>` : tot}</td></tr>`;
  view.innerHTML = `
  <div class="page-head"><a class="link" href="${mine ? '#/personaggi' : 'javascript:history.back()'}">← indietro</a></div>
  <section class="detail">
    <div class="card detail-main" style="--hc:${p.colore}">
      <canvas data-hero="${p.id}" data-size="170"></canvas>
      <h2>${esc(p.nome)}</h2>
      <p class="muted">${cls.icona} ${cls.nome} · Livello ${p.livello} · di ${owner.avatar} ${esc(owner.username)}</p>
      ${expBar(p)}
      <p class="small">${cls.desc}</p>
      <table class="tbl"><thead><tr><th>Statistica</th><th>Base</th><th>Con oggetti</th></tr></thead><tbody>
        ${row('❤️ Vita', p.hp_max, st.hp)}${row('⚔️ Attacco', p.attacco, st.atk)}${row('👟 Velocità', p.velocita, st.vel)}
        ${row('⚡ Cadenza', '—', st.cad ? `+${Math.round(st.cad * 100)}%` : '—')}${row(`✦ ${cls.spec} <small>(attr. specifico ${cls.nome})</small>`, p[cls.spec], p[cls.spec])}
      </tbody></table>
      <p class="muted small">Creato il ${fmtDate(p.data_creazione)}</p>
      ${mine && DB.myChars().length > 1 ? '<button class="btn red sm" id="delHero">🗑️ Elimina eroe</button>' : ''}
    </div>
    <div class="col">
      <div class="card"><h3>🎒 Inventario <small class="muted">(max 3 equipaggiati)</small></h3>
        ${inv.length ? `<div class="inv">${inv.map(i => { const o = DB.get('oggetti', i.id_oggetto); return `
          <div class="item ${i.equipaggiato ? 'eq' : ''}" style="--rc:${RARITA[o.rarita]}"><span class="ico">${o.icona}</span><div><b>${esc(o.nome)}</b><small>${o.rarita} · ${o.tipo}${i.quantita > 1 ? ` · x${i.quantita}` : ''}</small><small>${bonusTxt(o)}</small></div>
          ${mine ? `<button class="btn sm ${i.equipaggiato ? '' : 'yellow'}" data-eq="${o.id}">${i.equipaggiato ? 'Togli' : 'Equipaggia'}</button>` : (i.equipaggiato ? '<span class="chip">equip.</span>' : '')}</div>`; }).join('')}</div>`
          : `<p class="muted">Inventario vuoto. ${mine ? '<a href="#/negozio">Vai al negozio →</a>' : ''}</p>`}
      </div>
      <div class="card"><h3>📜 Storico partite</h3>
        ${parts.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Data</th><th>Missione</th><th>Esito</th><th>⭐</th><th>Punti</th></tr></thead><tbody>
          ${parts.map(pa => `<tr><td>${fmtDate(pa.data_inizio)}</td><td>${DB.get('missioni', pa.id_missione).icona} ${esc(DB.get('missioni', pa.id_missione).titolo)}</td><td>${pa.esito === 'vittoria' ? '🏆' : '💫'} ${pa.esito}</td><td>${pa.stelle}</td><td><b>${pa.punteggio}</b></td></tr>`).join('')}
        </tbody></table></div>` : '<p class="muted">Nessuna partita ancora. <a href="#/gioca">Gioca!</a></p>'}
      </div>
    </div>
  </section>`;
  paintPortraits();
  $$('[data-eq]').forEach(b => b.onclick = () => {
    const rec = inv.find(i => i.id_oggetto === +b.dataset.eq);
    if (!rec.equipaggiato && inv.filter(i => i.equipaggiato).length >= 3) { toast('Puoi equipaggiare al massimo 3 oggetti', 'err'); return; }
    rec.equipaggiato = !rec.equipaggiato; DB.save(); Sfx.play('click'); pagePersonaggio(id);
  });
  const del = $('#delHero');
  if (del) del.onclick = () => {
    const mo = modal(`<h2>Eliminare ${esc(p.nome)}?</h2><p>Verranno eliminati anche inventario e partite (vincolo di integrità referenziale ON DELETE CASCADE).</p><div class="row center"><button class="btn red" id="yes">Elimina</button><button class="btn" id="no">Annulla</button></div>`);
    $('#no', mo.el).onclick = mo.close;
    $('#yes', mo.el).onclick = () => {
      const pids = DB.where('partite', pa => pa.id_personaggio === p.id).map(pa => pa.id);
      DB.remove('abbattimenti', a => pids.includes(a.id_partita)); DB.remove('partite', pa => pa.id_personaggio === p.id);
      DB.remove('inventario', i => i.id_personaggio === p.id); DB.remove('personaggi', x => x.id === p.id);
      if (DB.data.meta.activeChar === p.id) { DB.data.meta.activeChar = DB.myChars()[0].id; DB.save(); }
      mo.close(); toast('Eroe eliminato'); location.hash = '#/personaggi';
    };
  };
}
function bonusTxt(o) {
  const b = [];
  if (o.bonus_attacco) b.push(`⚔️+${o.bonus_attacco}`); if (o.bonus_hp) b.push(`❤️+${o.bonus_hp}`);
  if (o.bonus_velocita) b.push(`👟${o.bonus_velocita > 0 ? '+' : ''}${o.bonus_velocita}`); if (o.bonus_cadenza) b.push(`⚡+${Math.round(o.bonus_cadenza * 100)}%`);
  return b.join(' ');
}

function pageNegozio(sel) {
  const shops = DB.all('negozi'), cur = DB.get('negozi', +sel) || shops[0], me = DB.me(), p = DB.activeChar();
  const cat = DB.where('catalogo', c => c.id_negozio === cur.id);
  const myBuys = DB.where('acquisti', a => a.id_giocatore === me.id).sort((a, b) => b.data.localeCompare(a.data));
  view.innerHTML = `
  <div class="page-head"><h2>🛒 Negozio</h2><p>Gli oggetti comprati finiscono nell'inventario di <b>${esc(p.nome)}</b>. Hai <b>🪙 ${me.monete}</b>.</p></div>
  <div class="tabs">${shops.map(s => `<a class="tab ${s.id === cur.id ? 'on' : ''}" href="#/negozio/${s.id}">${s.icona} ${esc(s.nome)}</a>`).join('')}</div>
  <div class="card shop-head"><span class="shop-ico">${cur.icona}</span><div><h3>${esc(cur.nome)}</h3><p class="muted">Gestito da ${esc(cur.gestore)} — “${esc(cur.descrizione)}”</p></div></div>
  <div class="shop">
    ${cat.map(c => { const o = DB.get('oggetti', c.id_oggetto); const owned = DB.where('inventario', i => i.id_personaggio === p.id && i.id_oggetto === o.id)[0];
      const out = c.scorta === 0, poor = me.monete < c.prezzo;
      return `<article class="card item-card" style="--rc:${RARITA[o.rarita]}">
        <span class="rar">${o.rarita}</span><div class="big-ico">${o.icona}</div><h3>${esc(o.nome)}</h3>
        <p class="muted small">${esc(o.descrizione || '')}</p><p class="bonus">${bonusTxt(o)}</p>
        <p class="small muted">${o.tipo}${c.scorta != null ? ` · scorta: ${c.scorta}` : ' · scorta illimitata'}${owned ? ` · ne hai ${owned.quantita}` : ''}</p>
        <button class="btn ${poor || out ? '' : 'yellow'} full" data-buy="${o.id}" ${out ? 'disabled' : ''}>${out ? 'Esaurito' : `🪙 ${c.prezzo}`}</button>
      </article>`; }).join('')}
  </div>
  <div class="card"><h3>🧾 I miei acquisti</h3>
    ${myBuys.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Data</th><th>Oggetto</th><th>Negozio</th><th>Prezzo</th></tr></thead><tbody>
    ${myBuys.map(a => { const o = DB.get('oggetti', a.id_oggetto), s = DB.get('negozi', a.id_negozio); return `<tr><td>${fmtDate(a.data)}</td><td>${o.icona} ${esc(o.nome)}</td><td>${s.icona} ${esc(s.nome)}</td><td>🪙 ${a.prezzo_pagato}</td></tr>`; }).join('')}
    </tbody></table></div>` : '<p class="muted">Nessun acquisto ancora.</p>'}
  </div>`;
  $$('[data-buy]').forEach(b => b.onclick = () => {
    const c = cat.find(x => x.id_oggetto === +b.dataset.buy), o = DB.get('oggetti', c.id_oggetto);
    if (me.monete < c.prezzo) { toast(`Ti servono ancora 🪙 ${c.prezzo - me.monete}. Gioca qualche missione!`, 'err'); Sfx.play('hurt'); return; }
    me.monete -= c.prezzo; if (c.scorta != null) c.scorta--;
    DB.data.acquisti.push({ id: DB.nextId('acquisti'), data: new Date().toISOString().slice(0, 19), prezzo_pagato: c.prezzo, id_giocatore: me.id, id_oggetto: o.id, id_negozio: cur.id });
    const inv = DB.where('inventario', i => i.id_personaggio === p.id && i.id_oggetto === o.id)[0];
    if (inv) inv.quantita++; else {
      const eqCount = DB.where('inventario', i => i.id_personaggio === p.id && i.equipaggiato).length;
      DB.data.inventario.push({ id_personaggio: p.id, id_oggetto: o.id, quantita: 1, equipaggiato: eqCount < 3 });
    }
    DB.save(); Sfx.play('buy'); refreshTop(); toast(`Hai comprato ${o.icona} <b>${esc(o.nome)}</b>!`, 'ok'); pageNegozio(cur.id);
  });
}

function guildScore(gid) { return DB.where('giocatori', g => g.id_gilda === gid).reduce((s, g) => s + playerTotalScore(g.id), 0); }
function pageGilde() {
  const me = DB.me();
  const list = DB.all('gilde').map(g => ({ g, n: DB.where('giocatori', x => x.id_gilda === g.id).length, s: guildScore(g.id) })).sort((a, b) => b.s - a.s);
  view.innerHTML = `
  <div class="page-head"><h2>🛡️ Gilde</h2><p>Unisciti a una gilda: i membri ricevono <b>+10% monete</b> a fine partita. Il punteggio della gilda è la somma di quelli dei membri.</p></div>
  <div class="guilds">${list.map(({ g, n, s }, i) => `
    <a class="card guild" href="#/gilda/${g.id}" style="--gc:${g.colore}">
      <span class="rank">#${i + 1}</span><span class="emb">${g.emblema}</span><h3>${esc(g.nome)}</h3><p class="muted">“${esc(g.motto || '')}”</p>
      <div class="chips"><span class="chip">👥 ${n}</span><span class="chip">🏆 ${s}</span><span class="chip">Lv ${g.livello}</span></div>
      ${me.id_gilda === g.id ? '<span class="badge">LA TUA GILDA</span>' : ''}
    </a>`).join('')}
    ${!me.id_gilda ? `<button class="card guild new" id="newGuild"><span class="emb">＋</span><h3>Fonda una gilda</h3><p class="muted">Costa 🪙 200</p></button>` : ''}
  </div>`;
  const nb = $('#newGuild');
  if (nb) nb.onclick = () => {
    const ems = ['🦄', '🐙', '🌈', '🍕', '🚀', '🌵', '👑', '🐸'];
    let em = ems[0];
    const mo = modal(`<h2>🛡️ Fonda una gilda</h2>
      <label class="fld">Nome<input id="gname" maxlength="30"></label><label class="fld">Motto<input id="gmotto" maxlength="80"></label>
      <div class="fld">Emblema<div class="avatars">${ems.map((e, i) => `<button class="av ${i ? '' : 'sel'}" data-em="${e}">${e}</button>`).join('')}</div></div>
      <button class="btn yellow full" id="gok">Fonda (🪙 200)</button>`);
    $$('[data-em]', mo.el).forEach(b => b.onclick = () => { em = b.dataset.em; $$('[data-em]', mo.el).forEach(x => x.classList.toggle('sel', x === b)); });
    $('#gok', mo.el).onclick = () => {
      const nome = $('#gname', mo.el).value.trim();
      if (nome.length < 3) return toast('Nome troppo corto', 'err');
      if (DB.all('gilde').some(g => g.nome.toLowerCase() === nome.toLowerCase())) return toast('Esiste già una gilda con questo nome', 'err');
      if (me.monete < 200) return toast('Monete insufficienti', 'err');
      const g = DB.insert('gilde', { nome, motto: $('#gmotto', mo.el).value.trim() || null, emblema: em, colore: COLORI[Math.floor(Math.random() * COLORI.length)], data_fondazione: new Date().toISOString().slice(0, 10), livello: 1 });
      me.monete -= 200; me.id_gilda = g.id; me.ruolo_gilda = 'capo'; DB.save(); refreshTop(); mo.close(); Sfx.play('level'); location.hash = `#/gilda/${g.id}`;
    };
  };
}
function pageGilda(id) {
  const g = DB.get('gilde', +id); if (!g) { location.hash = '#/gilde'; return; }
  const me = DB.me();
  const membri = DB.where('giocatori', x => x.id_gilda === g.id).map(x => ({ x, s: playerTotalScore(x.id), chars: DB.where('personaggi', p => p.id_giocatore === x.id) })).sort((a, b) => b.s - a.s);
  view.innerHTML = `
  <div class="page-head"><a class="link" href="#/gilde">← tutte le gilde</a></div>
  <div class="card guild-head" style="--gc:${g.colore}"><span class="emb">${g.emblema}</span><div><h2>${esc(g.nome)}</h2><p>“${esc(g.motto || '')}”</p>
    <div class="chips"><span class="chip">📅 dal ${fmtDate(g.data_fondazione)}</span><span class="chip">Lv ${g.livello}</span><span class="chip">👥 ${membri.length}</span><span class="chip">🏆 ${guildScore(g.id)}</span></div></div>
    <div>${me.id_gilda === g.id ? '<button class="btn red" id="leave">Lascia gilda</button>' : (me.id_gilda ? '<span class="muted small">Sei già in un\'altra gilda</span>' : '<button class="btn yellow" id="join">Unisciti!</button>')}</div>
  </div>
  <div class="card"><h3>👥 Membri</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Giocatore</th><th>Ruolo</th><th>Eroi</th><th>Punti totali</th></tr></thead><tbody>
    ${membri.map(({ x, s, chars }, i) => `<tr class="${x.id === me.id ? 'me' : ''}"><td>${i + 1}</td><td>${x.avatar} <b>${esc(x.username)}</b></td><td>${x.ruolo_gilda === 'capo' ? '👑 capo' : 'membro'}</td>
      <td>${chars.map(c => `<a href="#/personaggio/${c.id}">${CLASSI[c.tipo].icona} ${esc(c.nome)}</a>`).join(', ')}</td><td><b>${s}</b></td></tr>`).join('') || '<tr><td colspan="5" class="muted">Nessun membro</td></tr>'}
  </tbody></table></div></div>`;
  const j = $('#join'), l = $('#leave');
  if (j) j.onclick = () => { me.id_gilda = g.id; me.ruolo_gilda = 'membro'; DB.save(); Sfx.play('buy'); toast(`Benvenuto nei ${g.emblema} ${esc(g.nome)}!`, 'ok'); pageGilda(id); };
  if (l) l.onclick = () => { me.id_gilda = null; me.ruolo_gilda = null; DB.save(); toast('Hai lasciato la gilda'); pageGilda(id); };
}

function pageClassifica(filter) {
  const ms = DB.all('missioni'), mid = +filter || 0;
  const parts = DB.where('partite', pa => !mid || pa.id_missione === mid).sort((a, b) => b.punteggio - a.punteggio).slice(0, 25);
  const me = DB.me();
  const players = DB.all('giocatori').map(g => ({ g, s: playerTotalScore(g.id) })).sort((a, b) => b.s - a.s).slice(0, 10);
  const medal = (i) => ['🥇', '🥈', '🥉'][i] || `${i + 1}`;
  view.innerHTML = `
  <div class="page-head"><h2>🏆 Classifica</h2><p>I migliori punteggi di tutti i giocatori.</p></div>
  <div class="grid-2">
    <div class="card"><h3>Migliori partite</h3>
      <div class="tabs small">${[{ id: 0, icona: '🌍', titolo: 'Tutte' }, ...ms].map(m => `<a class="tab ${m.id === mid ? 'on' : ''}" href="#/classifica/${m.id}">${m.icona}${m.id ? ' ' + m.id : ' Tutte'}</a>`).join('')}</div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Eroe</th><th>Missione</th><th>⭐</th><th>Tempo</th><th>Punti</th></tr></thead><tbody>
      ${parts.map((pa, i) => { const p = DB.get('personaggi', pa.id_personaggio), g = p && DB.get('giocatori', p.id_giocatore), m = DB.get('missioni', pa.id_missione);
        if (!p) return ''; return `<tr class="${g.id === me.id ? 'me' : ''}"><td>${medal(i)}</td><td><a href="#/personaggio/${p.id}">${CLASSI[p.tipo].icona} ${esc(p.nome)}</a><br><small class="muted">${g.avatar} ${esc(g.username)}</small></td>
        <td>${m.icona} ${m.id}</td><td>${pa.stelle}</td><td>${pa.durata}s</td><td><b>${pa.punteggio}</b></td></tr>`; }).join('') || '<tr><td colspan="6" class="muted">Nessuna partita</td></tr>'}
      </tbody></table></div>
    </div>
    <div class="card"><h3>Top giocatori</h3>
      <ol class="podium">${players.map(({ g, s }, i) => `<li class="${g.id === me.id ? 'me' : ''}"><span class="pos">${medal(i)}</span><span class="av">${g.avatar}</span><b>${esc(g.username)}</b><span class="muted small">${g.id_gilda ? DB.get('gilde', g.id_gilda).emblema : ''}</span><em>${s}</em></li>`).join('')}</ol>
    </div>
  </div>`;
}

function pageCerca(q0 = '') {
  view.innerHTML = `
  <div class="page-head"><h2>🔍 Cerca</h2><p>Cerca tra eroi, giocatori, oggetti, missioni, gilde e nemici.</p></div>
  <div class="search card"><span>🔍</span><input id="q" placeholder="Prova: drago, slime, mago, Luna…" value="${esc(decodeURIComponent(q0))}" autocomplete="off"></div>
  <div class="filters" id="flt">${['tutto', 'eroi', 'giocatori', 'oggetti', 'missioni', 'gilde', 'nemici'].map((f, i) => `<button class="tab ${i ? '' : 'on'}" data-f="${f}">${f}</button>`).join('')}</div>
  <div id="results"></div>`;
  let filt = 'tutto';
  const run = () => {
    const q = $('#q').value.trim().toLowerCase();
    const has = (...s) => !q || s.some(x => String(x ?? '').toLowerCase().includes(q));
    const groups = {
      eroi: DB.all('personaggi').filter(p => has(p.nome, p.tipo, CLASSI[p.tipo].nome)).map(p => `<a class="res" href="#/personaggio/${p.id}"><canvas data-hero="${p.id}" data-size="44"></canvas><div><b>${esc(p.nome)}</b><small>${CLASSI[p.tipo].nome} · Lv ${p.livello} · ${esc(DB.get('giocatori', p.id_giocatore).username)}</small></div></a>`),
      giocatori: DB.all('giocatori').filter(g => has(g.username)).map(g => `<div class="res"><span class="r-ico">${g.avatar}</span><div><b>${esc(g.username)}</b><small>🪙 ${g.monete} · ${g.id_gilda ? esc(DB.get('gilde', g.id_gilda).nome) : 'senza gilda'}</small></div></div>`),
      oggetti: DB.all('oggetti').filter(o => has(o.nome, o.tipo, o.rarita, o.descrizione)).map(o => `<a class="res" href="#/negozio/${(DB.where('catalogo', c => c.id_oggetto === o.id)[0] || {}).id_negozio || 1}" style="--rc:${RARITA[o.rarita]}"><span class="r-ico">${o.icona}</span><div><b>${esc(o.nome)}</b><small>${o.rarita} · ${o.tipo} · ${bonusTxt(o)}</small></div></a>`),
      missioni: DB.all('missioni').filter(m => has(m.titolo, m.descrizione)).map(m => `<a class="res" href="#/gioca"><span class="r-ico">${m.icona}</span><div><b>${esc(m.titolo)}</b><small>${'🔥'.repeat(m.difficolta)} · ${m.ondate} ondate</small></div></a>`),
      gilde: DB.all('gilde').filter(g => has(g.nome, g.motto)).map(g => `<a class="res" href="#/gilda/${g.id}"><span class="r-ico">${g.emblema}</span><div><b>${esc(g.nome)}</b><small>${esc(g.motto || '')}</small></div></a>`),
      nemici: DB.all('nemici').filter(n => has(n.nome, n.comportamento)).map(n => `<div class="res"><span class="r-ico dot" style="background:${n.colore}"></span><div><b>${esc(n.nome)}</b><small>❤️ ${n.hp} · 💢 ${n.danno} · ${n.comportamento} · ${n.punti} pt</small></div></div>`),
    };
    const out = Object.entries(groups).filter(([k]) => filt === 'tutto' || filt === k).filter(([, v]) => v.length)
      .map(([k, v]) => `<section class="card"><h3>${k} <small class="muted">(${v.length})</small></h3><div class="res-list">${v.join('')}</div></section>`).join('');
    $('#results').innerHTML = out || '<div class="card empty">😶 Nessun risultato per “' + esc(q) + '”</div>';
    paintPortraits();
  };
  $('#q').addEventListener('input', run);
  $$('#flt .tab').forEach(b => b.onclick = () => { filt = b.dataset.f; $$('#flt .tab').forEach(x => x.classList.toggle('on', x === b)); run(); });
  run(); $('#q').focus();
}

function pageDatabase(sel) {
  const ent = SCHEMA.find(s => s.tabella === sel) || SCHEMA[0];
  const rows = ent.virtual ? DB.subTable(ent.virtual) : DB.all(ent.tabella);
  const cols = ent.attr.map(a => a[0]);
  view.innerHTML = `
  <div class="page-head"><h2>🗄️ Database</h2><p>I dati del gioco organizzati secondo le entità del diagramma E/R. Tutto ciò che fai nel gioco viene salvato in queste tabelle.</p></div>
  <div class="card er"><h3>Diagramma E/R</h3><a href="docs/er-diagram.svg" target="_blank"><img src="docs/er-diagram.svg" alt="Diagramma E/R"></a>
    <div class="legend"><span><i class="lg ent"></i>Entità</span><span><i class="lg weak"></i>Entità debole</span><span><i class="lg rel"></i>Relazione</span><span><i class="lg isa"></i>Generalizzazione</span></div></div>
  <div class="tabs wrap">${SCHEMA.map(s => `<a class="tab ${s === ent ? 'on' : ''} ${s.tipo.startsWith('Relazione') ? 'rel' : ''}" href="#/database/${s.tabella}">${s.nome} <small>${s.virtual ? DB.subTable(s.virtual).length : DB.all(s.tabella).length}</small></a>`).join('')}</div>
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
  <div class="card row"><button class="btn" id="exp">⬇️ Esporta JSON</button><a class="btn" href="database/schema.sql" target="_blank">📄 schema.sql</a><button class="btn red" id="rst">♻️ Reset dati</button></div>`;
  $('#exp').onclick = () => { const b = new Blob([JSON.stringify(DB.data, null, 2)], { type: 'application/json' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'echoes-database.json'; a.click(); };
  $('#rst').onclick = () => {
    const mo = modal('<h2>♻️ Reset</h2><p>Cancello tutti i tuoi progressi e ripristino i dati iniziali?</p><div class="row center"><button class="btn red" id="y">Sì, resetta</button><button class="btn" id="n">Annulla</button></div>');
    $('#n', mo.el).onclick = mo.close; $('#y', mo.el).onclick = () => { DB.reset(); mo.close(); location.hash = '#/'; boot(); };
  };
}

/* ================= ROUTER ================= */
const ROUTES = [
  [/^#?\/?$/, 'home', pageHome], [/^#\/gioca$/, 'gioca', pageMissioni], [/^#\/partita\/(\d+)$/, 'gioca', pagePartita],
  [/^#\/personaggi$/, 'personaggi', pagePersonaggi], [/^#\/personaggio\/(\d+)$/, 'personaggi', pagePersonaggio],
  [/^#\/negozio(?:\/(\d+))?$/, 'negozio', pageNegozio], [/^#\/gilde$/, 'gilde', pageGilde], [/^#\/gilda\/(\d+)$/, 'gilde', pageGilda],
  [/^#\/classifica(?:\/(\d+))?$/, 'classifica', pageClassifica], [/^#\/cerca(?:\/(.*))?$/, 'cerca', pageCerca], [/^#\/database(?:\/(\w+))?$/, 'database', pageDatabase],
];
function router() {
  if (game) { game.destroy(); game = null; }
  document.body.classList.remove('playing');
  const m = $('#modal'); if (!m.classList.contains('hidden') && !m.dataset.keep) { m.classList.add('hidden'); m.innerHTML = ''; }
  if (!DB.me()) { view.innerHTML = '<div class="splash"><h1 class="title-big">ECHOES<span>Arena del Tempo</span></h1></div>'; heroCreator(true, () => router()); return; }
  const h = location.hash || '#/';
  for (const [re, key, fn] of ROUTES) {
    const mm = h.match(re);
    if (mm) {
      $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.r === key));
      view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
      fn(mm[1]); refreshTop(); if (key !== 'gioca' || !mm[1]) window.scrollTo(0, 0);
      return;
    }
  }
  location.hash = '#/';
}

function boot() {
  DB.load(); refreshTop();
  router();
}

window.addEventListener('hashchange', router);
document.addEventListener('pointerdown', () => Sfx.init(), { once: true });
document.addEventListener('keydown', () => Sfx.init(), { once: true });
$('#soundBtn').onclick = () => { DB.data.meta.sound = !DB.data.meta.sound; DB.save(); refreshTop(); Sfx.init(); Sfx.play('click'); };
document.addEventListener('click', (e) => { if (e.target.closest('.btn, .tile, .tab')) Sfx.play('click'); });

/* ---- PWA: service worker + installazione ---- */
let deferredPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredPrompt = e; $('#installBtn').classList.remove('hidden'); });
$('#installBtn').onclick = async () => { if (!deferredPrompt) return; deferredPrompt.prompt(); await deferredPrompt.userChoice; deferredPrompt = null; $('#installBtn').classList.add('hidden'); };
if ('serviceWorker' in navigator && location.protocol !== 'file:') window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

boot();
