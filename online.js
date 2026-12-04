/* =========================================================
   ECHOES · Interfaccia online
   Schermata di accesso, account, ospiti, gilde e classifiche
   condivise tra tutti i giocatori (Supabase).
   ========================================================= */
'use strict';

const GOOGLE_SVG = '<svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
const loginCfg = () => Object.assign({ google: true, email: true, phone: false, guest: true }, (window.ECHOES_CONFIG || {}).login || {});
const busy = (btn, on) => { if (!btn) return; btn.disabled = on; btn.classList.toggle('loading', on); };
const okEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
// numero in formato internazionale (+39...): fuori dall'Italia si toglie lo 0 iniziale (es. UK 07... → +447...)
const normPhone = (pfx, num) => { let d = String(num).replace(/\D/g, ''); if (pfx !== '+39') d = d.replace(/^0+/, ''); return pfx + d; };

/* ---------------- schermata di accesso ---------------- */
function pageLogin() {
  document.body.classList.add('auth');
  const c = loginCfg();
  view.dataset.page = 'login';
  view.innerHTML = `
  <section class="login card pop">
    <div class="login-art"><canvas id="loginArt"></canvas></div>
    <h1 class="title-big">ECHOES<span>Arena del Tempo</span></h1>
    <p class="lead-login">Combatti insieme al tuo passato, colleziona pet, entra in una gilda e scala la classifica mondiale!</p>
    <div class="login-btns">
      ${c.google ? `<button class="btn big full g-btn" id="lgGoogle">${GOOGLE_SVG}<span>Continua con Google</span></button>` : ''}
      ${c.email ? '<button class="btn big full" id="lgEmail">✉️ <span>Accedi con email</span></button>' : ''}
      ${c.phone ? '<button class="btn big full" id="lgPhone">📱 <span>Accedi con il telefono</span></button>' : ''}
      ${c.guest ? `<div class="or"><span>oppure</span></div>
      <button class="btn big full yellow" id="lgGuest">👤 <span>Gioca come ospite</span></button>
      <p class="small muted">Gli ospiti possono giocare subito, ma <b>non possono entrare nelle gilde né nelle classifiche</b>. Potrai creare un account dopo, senza perdere i progressi.</p>` : ''}
    </div>
    <p class="legal">Continuando accetti i <a href="termini.html" target="_blank">Termini</a> e l'<a href="privacy.html" target="_blank">Informativa privacy</a>.</p>
  </section>`;
  const b = (id, fn) => { const el = $(id); if (el) el.onclick = () => { Sfx.init(); fn(el); }; };
  b('#lgGoogle', async (el) => { busy(el, true); try { await Cloud.google(); } catch (e) { toast(errIt(e), 'err'); busy(el, false); } });
  b('#lgEmail', () => emailModal());
  b('#lgPhone', () => phoneModal(false));
  b('#lgGuest', async (el) => { busy(el, true); try { await Cloud.guest(); } catch (e) { toast(errIt(e), 'err'); busy(el, false); } });
  // piccola animazione: eroe + eco + pet
  const cvs = $('#loginArt'), ctx = cvs.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), W = 300, H = 170;
  cvs.width = W * dpr; cvs.height = H * dpr; cvs.style.width = W + 'px'; cvs.style.height = H + 'px'; ctx.scale(dpr, dpr);
  const t0 = performance.now(), sp = DB.get('specie', 8);
  const loop = (ts) => {
    if (!cvs.isConnected) return; const t = (ts - t0) / 1000; ctx.clearRect(0, 0, W, H);
    const P = (tt) => ({ x: 150 + Math.cos(tt * 1.2) * 90, y: 95 + Math.sin(tt * 2.4) * 25 });
    const e = P(t - 1.2), h = P(t), pp = P(t - 0.4);
    drawHero(ctx, e.x, e.y, 24, { tipo: 'mago', colore: '#8f7bff', ghost: true, alpha: 0.6, moving: true, look: { x: 1, y: 0 } }, t);
    if (sp) drawPet(ctx, pp.x - 8, pp.y + 18, 12, sp, t, { moving: true });
    drawHero(ctx, h.x, h.y, 28, { tipo: 'mago', colore: '#8f7bff', moving: true, look: { x: -Math.sin(t * 1.2), y: 0 } }, t);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function fmtWait(sec) { return sec >= 120 ? Math.ceil(sec / 60) + ' min' : sec + ' s'; }
function mailErr(e) {
  if (e && e.wait) return `Per sicurezza aspetta ${fmtWait(e.wait)} prima di chiedere un'altra email.`;
  if (e && (e.resetIn || /rate limit/i.test(e.message || ''))) return `Email esaurite per ora: riprova tra ${fmtWait(e.resetIn || 3600)}.`;
  return errIt(e);
}
function emailModal(mode = 'login', link = false) {
  const mo = modal(`<h2>${link ? '✉️ Crea il tuo account' : '✉️ Accesso con email'}</h2>
    ${link ? '<p class="muted">I progressi da ospite restano tuoi: arriverà un’email per confermare l’indirizzo.</p>' : `<div class="tabs center"><button class="tab ${mode === 'login' ? 'on' : ''}" data-m="login">Accedi</button><button class="tab ${mode === 'signup' ? 'on' : ''}" data-m="signup">Registrati</button></div>`}
    <label class="fld">Email<input id="em" type="email" autocomplete="email" inputmode="email" placeholder="nome@esempio.it"></label>
    <label class="fld">Password<input id="pw" type="password" autocomplete="${mode === 'login' && !link ? 'current-password' : 'new-password'}" placeholder="${mode === 'login' && !link ? 'la tua password' : 'scegli una password'}"></label>
    ${mode === 'signup' || link ? pwRulesHtml() : ''}
    <button class="btn yellow big full" id="go">${link ? 'Crea account' : mode === 'login' ? 'Accedi' : 'Registrati'}</button>
    ${!link && mode === 'login' ? '<button class="link-btn" id="forgot">Password dimenticata?</button>' : ''}
    <button class="link-btn hidden" id="resend">📨 Non è arrivata? Invia di nuovo l’email di conferma</button>
    <p class="small muted" id="msg"></p>
    <p class="mail-quota hidden" id="quota"></p>`, { cls: 'auth-modal' });
  $$('[data-m]', mo.el).forEach(t => t.onclick = () => { mo.close(); emailModal(t.dataset.m); });
  const go = $('#go', mo.el), msg = $('#msg', mo.el), rs = $('#resend', mo.el), qEl = $('#quota', mo.el);
  let tick = 0;
  const showQuota = () => {
    if (!document.body.contains(qEl)) { clearInterval(tick); return; }
    const q = Cloud.mailQuota();
    // si mostra solo quando le email sono finite
    qEl.classList.toggle('hidden', !!q.left);
    if (q.left) return;
    qEl.className = 'mail-quota out';
    qEl.innerHTML = `⛔ Email esaurite: riprova tra <b>${fmtWait(q.resetIn)}</b>`;
    qEl.title = 'Servono per la conferma della registrazione e il recupero della password. Accedere con email e password non ne consuma.';
  };
  tick = setInterval(showQuota, 1000); showQuota();
  const showResend = () => rs.classList.toggle('hidden', false);
  if (mode === 'signup' || link) bindPwRules($('#pw', mo.el), mo.el);
  go.onclick = async () => {
    const email = $('#em', mo.el).value.trim(), pw = $('#pw', mo.el).value;
    if (!okEmail(email)) return toast('Email non valida', 'err');
    if ((mode === 'signup' || link) && !pwOk(pw)) return toast('La password deve avere almeno 8 caratteri, una lettera e un numero', 'err');
    busy(go, true);
    try {
      if (link) { await Cloud.linkEmail(email, pw); msg.innerHTML = '📬 Controlla la posta (anche lo <b>spam</b>) e clicca il link di conferma: poi il tuo account sarà completo.'; toast('Email di conferma inviata!', 'ok'); }
      else if (mode === 'login') { await Cloud.emailSignIn(email, pw); mo.close(); }
      else {
        const r = await Cloud.emailSignUp(email, pw);
        if (r.needsConfirm) { msg.innerHTML = '📬 Ti abbiamo mandato un’email: controlla anche lo <b>spam</b> e clicca il pulsante <b>«Conferma ed entra»</b>. Entrerai direttamente nel gioco.'; showResend(); }
        else { toast('Account creato!', 'ok'); mo.close(); }
      }
    } catch (e) {
      if (/not confirmed/i.test((e && e.message) || '')) showResend();
      toast(mailErr(e), 'err');
    }
    busy(go, false); showQuota();
  };
  rs.onclick = async () => {
    const email = $('#em', mo.el).value.trim(); if (!okEmail(email)) return toast('Scrivi prima la tua email', 'err');
    busy(rs, true);
    try { await Cloud.resendConfirm(email); msg.innerHTML = '📬 Email di conferma inviata di nuovo: controlla anche lo spam.'; toast('Email inviata!', 'ok'); }
    catch (e) { toast(mailErr(e), 'err'); }
    busy(rs, false); showQuota();
  };
  const fg = $('#forgot', mo.el);
  if (fg) fg.onclick = async () => {
    const email = $('#em', mo.el).value.trim(); if (!okEmail(email)) return toast('Scrivi prima la tua email', 'err');
    busy(fg, true);
    try { await Cloud.resetPassword(email); msg.innerHTML = '📬 Se l’email è registrata riceverai un link per scegliere una nuova password (controlla anche lo spam).'; toast('Email di recupero inviata!', 'ok'); }
    catch (e) { toast(mailErr(e), 'err'); }
    busy(fg, false); showQuota();
  };
}

function phoneModal(link = false) {
  const mo = modal(`<h2>📱 ${link ? 'Collega il telefono' : 'Accesso con il telefono'}</h2>
    <p class="muted">Ti mandiamo un SMS con un codice di 6 cifre.</p>
    <div class="phone-row"><select id="pfx">${['+39', '+41', '+33', '+34', '+49', '+44', '+1', '+40', '+355', '+380'].map(p => `<option>${p}</option>`).join('')}</select><input id="ph" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="333 123 4567"></div>
    <button class="btn yellow big full" id="send">Invia codice</button>
    <div id="codeBox" class="hidden"><label class="fld">Codice ricevuto<input id="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="123456"></label>
    <button class="btn yellow big full" id="verify">Conferma</button></div>`, { cls: 'auth-modal' });
  let phone = '';
  $('#send', mo.el).onclick = async (ev) => {
    phone = normPhone($('#pfx', mo.el).value, $('#ph', mo.el).value);
    if (phone.replace(/\D/g, '').length < 8) return toast('Numero non valido', 'err');
    busy(ev.target, true);
    try { link ? await Cloud.linkPhoneSend(phone) : await Cloud.phoneSend(phone); $('#codeBox', mo.el).classList.remove('hidden'); $('#code', mo.el).focus(); toast('SMS inviato!', 'ok'); }
    catch (e) { toast(errIt(e), 'err'); }
    busy(ev.target, false);
  };
  $('#verify', mo.el).onclick = async (ev) => {
    const code = $('#code', mo.el).value.replace(/\D/g, ''); if (code.length !== 6) return toast('Il codice ha 6 cifre', 'err');
    busy(ev.target, true);
    try { if (link) { await Cloud.linkPhoneVerify(phone, code); toast('Telefono collegato: ora hai un account completo! 🎉', 'ok'); router(); } else await Cloud.phoneVerify(phone, code); mo.close(); }
    catch (e) { toast(errIt(e), 'err'); busy(ev.target, false); }
  };
}

/* da ospite ad account (stesso giocatore, stessi progressi) */
function upgradeModal() {
  const c = loginCfg();
  const mo = modal(`<h2>🚀 Crea il tuo account</h2>
    <p>È gratis e <b>conservi tutti i progressi</b>. In più sblocchi <b>gilde</b> e <b>classifiche</b> e puoi giocare da altri dispositivi.</p>
    <div class="login-btns">
      ${c.google ? `<button class="btn big full g-btn" id="upG">${GOOGLE_SVG}<span>Collega Google</span></button>` : ''}
      ${c.email ? '<button class="btn big full" id="upE">✉️ <span>Usa email e password</span></button>' : ''}
      ${c.phone ? '<button class="btn big full" id="upP">📱 <span>Usa il telefono</span></button>' : ''}
    </div>`, { cls: 'auth-modal' });
  const g = $('#upG', mo.el), e = $('#upE', mo.el), p = $('#upP', mo.el);
  if (g) g.onclick = async () => { busy(g, true); try { await Cloud.linkGoogle(); } catch (err) { toast(errIt(err), 'err'); busy(g, false); } };
  if (e) e.onclick = () => { mo.close(); emailModal('signup', true); };
  if (p) p.onclick = () => { mo.close(); phoneModal(true); };
}

function guestLock(what) {
  const txt = what === 'gilde' ? 'Le <b>gilde</b> sono riservate ai giocatori con un account.' : 'Le <b>classifiche</b> mondiali sono riservate ai giocatori con un account.';
  view.innerHTML = `<div class="page-head"><h2>${what === 'gilde' ? '🛡️ Gilde' : '🏆 Classifica'}</h2></div>
    <div class="card lock-card pop"><div class="lock-ico">🔒</div><h2>Sei un ospite</h2><p>${txt}</p>
    <p class="muted">Crea un account gratuito in pochi secondi: tieni tutti i progressi, le monete, gli eroi e i pet.</p>
    <button class="btn yellow big" id="unlock">🚀 Crea il mio account</button></div>`;
  $('#unlock').onclick = upgradeModal;
}
const guestBanner = () => Cloud.isGuest ? `<div class="card guest-banner"><span>👤</span><div><b>Stai giocando come ospite.</b><small>Crea un account per salvare per sempre i progressi e sbloccare gilde e classifiche.</small></div><button class="btn yellow sm" onclick="upgradeModal()">Crea account</button></div>` : '';

/* ---------------- finestra Account (separata dalle Impostazioni) ---------------- */
function accountHtml() {
  if (!Cloud.enabled) return '<p class="small muted">Modalità offline: i progressi sono salvati solo su questo dispositivo.</p>';
  const u = Cloud.user || {}, st = { saved: '☁️ Salvato nel cloud', saving: '⏳ Salvataggio…', offline: '📴 Offline: salverò appena torna la connessione', error: '⚠️ Salvataggio non riuscito, riprovo', off: '' }[Cloud.status] || '';
  return `<div class="account-box">
    <p><b>${esc(Cloud.profile ? Cloud.profile.username : (DB.me() || {}).username || '')}</b> · accesso con <b>${Cloud.provider()}</b>${u.email ? ` · ${esc(u.email)}` : ''}${u.phone ? ` · +${esc(String(u.phone).replace(/^\+/, ''))}` : ''}</p>
    <p class="small">${st}${Cloud.lastSync ? ` · ${Cloud.lastSync.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}` : ''}</p>
    ${Cloud.isGuest ? '<button class="btn yellow sm" id="acUp">🚀 Crea account (tieni i progressi)</button>' : ''}
    <div class="row center"><button class="btn sm" id="acOut">🚪 Esci</button><button class="btn red sm" id="acDel">🗑️ Elimina account</button></div>
  </div>`;
}
function accountModal() {
  if (!Cloud.enabled || !Cloud.user) return settingsModal();
  const av = Cloud.profile ? Cloud.profile.avatar : (DB.me() || {}).avatar || '👤';
  const mo = modal(`<h2>${esc(av)} Account</h2>${accountHtml()}<p class="small"><a href="privacy.html" target="_blank">Privacy</a> · <a href="termini.html" target="_blank">Termini</a></p>`, { cls: 'auth-modal' });
  bindAccount(mo);
}
function bindAccount(mo) {
  const up = $('#acUp', mo.el); if (up) up.onclick = () => { mo.close(); upgradeModal(); };
  const out = $('#acOut', mo.el);
  if (out) out.onclick = () => {
    const warn = Cloud.isGuest ? '<p><b>Attenzione:</b> sei un ospite. Se esci <b>perdi per sempre</b> i progressi, perché non potrai più rientrare in questo profilo. Crea prima un account!</p>' : '<p>I tuoi progressi restano salvati nel cloud.</p>';
    const m2 = modal(`<h2>🚪 Uscire?</h2>${warn}<div class="row center"><button class="btn ${Cloud.isGuest ? 'red' : 'yellow'}" id="y">Esci</button><button class="btn" id="n">Annulla</button></div>`);
    $('#n', m2.el).onclick = m2.close;
    $('#y', m2.el).onclick = async () => { await Cloud.signOut(); closeModal(); DB.memoryOnly(); location.hash = '#/'; router(); };
  };
  const del = $('#acDel', mo.el);
  if (del) del.onclick = () => {
    const m2 = modal(`<h2>🗑️ Eliminare l'account?</h2><p>Verranno cancellati <b>per sempre</b> profilo, progressi, punteggi e iscrizione alla gilda.</p>
      <label class="fld">Per confermare scrivi <b>ELIMINA</b><input id="cf" autocomplete="off"></label><button class="btn red full" id="y">Elimina definitivamente</button>`);
    $('#y', m2.el).onclick = async (ev) => {
      if ($('#cf', m2.el).value.trim().toUpperCase() !== 'ELIMINA') return toast('Scrivi ELIMINA per confermare', 'err');
      busy(ev.target, true);
      try { await Cloud.deleteAccount(); closeModal(); DB.memoryOnly(); toast('Account eliminato. Ciao! 👋'); location.hash = '#/'; router(); }
      catch (e) { toast(errIt(e), 'err'); busy(ev.target, false); }
    };
  };
}
/* requisiti della password: almeno 8 caratteri, una lettera e un numero */
const PW_RULES = [
  ['len', 'Almeno 8 caratteri', (p) => p.length >= 8],
  ['let', 'Almeno una lettera', (p) => /[a-zàèéìòù]/i.test(p)],
  ['num', 'Almeno un numero', (p) => /\d/.test(p)],
];
const pwOk = (p) => PW_RULES.every(([, , f]) => f(p));
const pwRulesHtml = () => `<ul class="pw-rules">${PW_RULES.map(([k, t]) => `<li data-r="${k}">${t}</li>`).join('')}</ul>`;
function bindPwRules(input, box, extra) {
  const upd = () => { const v = input.value; PW_RULES.forEach(([k, , f]) => { const li = $(`[data-r="${k}"]`, box); if (li) li.classList.toggle('ok', f(v)); }); extra && extra(); };
  input.addEventListener('input', upd); upd(); return upd;
}
function passwordRecoveryModal() {
  const mo = modal(`<h2>🔑 Nuova password</h2>
    <p class="muted">Scegli la nuova password del tuo account e scrivila due volte.</p>
    <label class="fld">Nuova password<input id="np" type="password" autocomplete="new-password" placeholder="nuova password"></label>
    ${pwRulesHtml()}
    <label class="fld">Ripeti la nuova password<input id="np2" type="password" autocomplete="new-password" placeholder="scrivila di nuovo"></label>
    <p class="pw-match small" id="pwm"></p>
    <label class="pw-show small"><input type="checkbox" id="pws"> Mostra le password</label>
    <button class="btn yellow big full" id="ok" disabled>Salva la nuova password</button>`, { closable: false, cls: 'auth-modal' });
  const a = $('#np', mo.el), b2 = $('#np2', mo.el), ok = $('#ok', mo.el), pm = $('#pwm', mo.el);
  const check = () => {
    const same = a.value === b2.value;
    pm.textContent = !b2.value ? '' : same ? '✓ Le due password coincidono' : '✗ Le due password non coincidono';
    pm.className = 'pw-match small ' + (!b2.value ? '' : same ? 'ok' : 'bad');
    ok.disabled = !(pwOk(a.value) && same);
  };
  bindPwRules(a, mo.el, check); b2.addEventListener('input', check);
  $('#pws', mo.el).onchange = (e) => { a.type = b2.type = e.target.checked ? 'text' : 'password'; };
  setTimeout(() => a.focus(), 50);
  const save = async () => {
    if (!pwOk(a.value)) return toast('La password non rispetta i requisiti', 'err');
    if (a.value !== b2.value) return toast('Le due password non coincidono', 'err');
    busy(ok, true);
    try { await Cloud.setPassword(a.value); Cloud.setRecovery(false); mo.close(); toast('🔑 Password aggiornata! La prossima volta accedi con la nuova password.', 'ok'); confetti(40); }
    catch (e) { toast(errIt(e), 'err'); busy(ok, false); }
  };
  ok.onclick = save;
  b2.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !ok.disabled) save(); });
}
function updateCloudPill() {
  const el = $('#cloudPill'); if (!el) return;
  el.classList.toggle('hidden', !Cloud.enabled || !Cloud.user);
  // mostra l'avatar del giocatore + un pallino con lo stato del salvataggio
  el.textContent = Cloud.profile ? Cloud.profile.avatar : ((DB.me() || {}).avatar || '👤');
  el.dataset.status = Cloud.isGuest ? 'guest' : Cloud.status;
  el.title = 'Account · ' + (Cloud.isGuest ? 'ospite: crea un account' : ({ saving: 'salvataggio…', offline: 'offline', error: 'salvataggio non riuscito' }[Cloud.status] || 'salvato nel cloud'));
}

/* ---------------- gilde online ---------------- */
const loadingCard = (t = 'Caricamento…') => `<div class="card loading-card"><span class="spinner"></span> ${t}</div>`;
const errCard = (e, retry) => `<div class="card lock-card"><div class="lock-ico">📡</div><p>${esc(errIt(e))}</p><button class="btn" onclick="${retry}">Riprova</button></div>`;
const stillOn = (hash) => location.hash === hash || (hash === '#/' && !location.hash);

async function pageGildeOnline() {
  if (!Cloud.registered) return guestLock('gilde');
  const here = location.hash, me = DB.me();
  view.innerHTML = `<div class="page-head"><h2>🛡️ Gilde</h2><p>Unisciti a una gilda: i membri ricevono <b>+10% monete</b> a fine partita. Il punteggio della gilda è la somma dei record dei membri. Massimo 30 membri.</p></div>${loadingCard()}`;
  let list;
  try { list = await Cloud.guildList(); } catch (e) { if (stillOn(here)) view.innerHTML = errCard(e, 'pageGildeOnline()'); return; }
  if (!stillOn(here)) return;
  const mine = list.find(g => g.is_mine);
  view.innerHTML = `<div class="page-head"><h2>🛡️ Gilde</h2><p>Unisciti a una gilda: i membri ricevono <b>+10% monete</b> a fine partita. Massimo 30 membri.</p></div>
  <div class="guilds">${list.map((g, i) => `
    <a class="card guild" href="#/gilda/${g.id}" style="--gc:${esc(g.color)}">
      <span class="rank">#${i + 1}</span><span class="emb">${esc(g.emblem)}</span><h3>${esc(g.name)}</h3><p class="muted">“${esc(g.motto || '')}”</p>
      <div class="chips"><span class="chip">👥 ${g.members}/30</span><span class="chip">🏆 ${g.total}</span></div>
      ${g.is_mine ? '<span class="badge">LA TUA GILDA</span>' : ''}
    </a>`).join('')}
    ${!mine ? `<button class="card guild new" id="newGuild"><span class="emb">＋</span><h3>Fonda una gilda</h3><p class="muted">Costa ${coin(200, 'sm')}</p></button>` : ''}
  </div>${!list.length ? '<p class="muted center-txt">Nessuna gilda ancora: fonda la prima!</p>' : ''}`;
  const nb = $('#newGuild');
  if (nb) nb.onclick = () => {
    const ems = ['🦄', '🐙', '🌈', '🍕', '🚀', '🌵', '👑', '🐸', '🐉', '🦉', '🍩', '⏳']; let em = ems[0];
    const mo = modal(`<h2>🛡️ Fonda una gilda</h2><label class="fld">Nome (3-30 caratteri)<input id="gname" maxlength="30"></label><label class="fld">Motto<input id="gmotto" maxlength="80"></label>
      <div class="fld">Emblema<div class="avatars">${ems.map((e, i) => `<button class="av ${i ? '' : 'sel'}" data-em="${e}">${e}</button>`).join('')}</div></div>
      <button class="btn yellow full" id="gok">Fonda · ${coin(200, 'sm')}</button>`);
    $$('[data-em]', mo.el).forEach(b => b.onclick = () => { em = b.dataset.em; $$('[data-em]', mo.el).forEach(x => x.classList.toggle('sel', x === b)); });
    $('#gok', mo.el).onclick = async (ev) => {
      const nome = $('#gname', mo.el).value.trim();
      if (nome.length < 3) return toast('Nome troppo corto', 'err');
      if (me.monete < 200) return toast('Monete insufficienti', 'err');
      busy(ev.target, true);
      try {
        const id = await Cloud.createGuild(nome, $('#gmotto', mo.el).value.trim(), em, COLORI[Math.floor(Math.random() * 8)]);
        me.monete -= 200; DB.save(); refreshTop(); mo.close(); Sfx.play('level'); location.hash = `#/gilda/${id}`;
      } catch (e) { toast(errIt(e), 'err'); busy(ev.target, false); }
    };
  };
}

async function pageGildaOnline(id) {
  if (!Cloud.registered) return guestLock('gilde');
  const here = location.hash; id = +id;
  view.innerHTML = `<div class="page-head"><a class="link" href="#/gilde">← tutte le gilde</a></div>${loadingCard()}`;
  let list, members;
  try { [list, members] = await Promise.all([Cloud.guildList(), Cloud.guildMembers(id)]); } catch (e) { if (stillOn(here)) view.innerHTML = errCard(e, `pageGildaOnline(${id})`); return; }
  if (!stillOn(here)) return;
  const g = list.find(x => x.id === id); if (!g) { toast('Gilda non trovata', 'err'); location.hash = '#/gilde'; return; }
  const inAny = list.some(x => x.is_mine);
  view.innerHTML = `
  <div class="page-head"><a class="link" href="#/gilde">← tutte le gilde</a></div>
  <div class="card guild-head" style="--gc:${esc(g.color)}"><span class="emb">${esc(g.emblem)}</span><div><h2>${esc(g.name)}</h2><p>“${esc(g.motto || '')}”</p>
    <div class="chips"><span class="chip">📅 dal ${fmtDate(g.created_at)}</span><span class="chip">👥 ${g.members}/30</span><span class="chip">🏆 ${g.total}</span></div></div>
    <div>${g.is_mine ? '<button class="btn red" id="leave">Lascia gilda</button>' : (inAny ? '<span class="muted small">Sei già in un\'altra gilda</span>' : (g.members >= 30 ? '<span class="chip">Piena</span>' : '<button class="btn yellow" id="join">Unisciti!</button>'))}</div>
  </div>
  <div class="card"><h3>👥 Membri</h3><div class="member-grid">
    ${members.map((x, i) => `<div class="member ${x.is_me ? 'me' : ''}"><span class="pos">${i + 1}</span><span class="m-av">${esc(x.avatar)}</span><div><b>${esc(x.username)}</b><small>${x.role === 'capo' ? '👑 capo' : 'membro'} · dal ${fmtDate(x.joined_at)}</small></div><em>${x.total}</em></div>`).join('')}
  </div></div>`;
  const j = $('#join'), l = $('#leave');
  if (j) j.onclick = async () => { busy(j, true); try { await Cloud.joinGuild(id); Sfx.play('buy'); toast(`Benvenuto nei ${esc(g.emblem)} ${esc(g.name)}!`, 'ok'); pageGildaOnline(id); } catch (e) { toast(errIt(e), 'err'); busy(j, false); } };
  if (l) l.onclick = () => {
    const m2 = modal(`<h2>Lasciare la gilda?</h2><p>${g.members === 1 ? 'Sei l’ultimo membro: la gilda verrà chiusa.' : 'Perderai il bonus del +10% monete.'}</p><div class="row center"><button class="btn red" id="y">Lascia</button><button class="btn" id="n">Annulla</button></div>`);
    $('#n', m2.el).onclick = m2.close;
    $('#y', m2.el).onclick = async () => { try { await Cloud.leaveGuild(); m2.close(); toast('Hai lasciato la gilda'); location.hash = '#/gilde'; } catch (e) { toast(errIt(e), 'err'); } };
  };
}

/* ---------------- classifiche online ---------------- */
async function pageClassificaOnline(filter) {
  if (!Cloud.registered) return guestLock('classifica');
  const here = location.hash, ms = storyMissions(), mid = +filter || 0, inf = mid === ENDLESS_ID;
  const tabs = `<div class="tabs small"><a class="tab sm ${!mid ? 'on' : ''}" href="#/classifica/0">🌍 Storia</a><a class="tab sm special ${inf ? 'on' : ''}" href="#/classifica/${ENDLESS_ID}">♾️ Infinita</a>${ms.map(m => `<a class="tab sm ${m.id === mid ? 'on' : ''}" href="#/classifica/${m.id}">${m.icona} ${m.id}</a>`).join('')}</div>`;
  view.innerHTML = `<div class="page-head"><h2>🏆 Classifica mondiale</h2><p>I migliori record di tutti i giocatori.</p></div>${loadingCard()}`;
  let rows, top;
  try { [rows, top] = await Promise.all([Cloud.leaderboard(mid || null, 50), Cloud.topPlayers(15)]); } catch (e) { if (stillOn(here)) view.innerHTML = errCard(e, `pageClassificaOnline(${mid})`); return; }
  if (!stillOn(here)) return;
  const medal = (i) => ['🥇', '🥈', '🥉'][i] || `${i + 1}`;
  view.innerHTML = `
  <div class="page-head"><h2>🏆 Classifica mondiale</h2><p>I migliori record di tutti i giocatori. Si aggiorna a ogni partita.</p></div>
  <div class="grid-2">
    <div class="card"><h3>${inf ? '♾️ Modalità Infinita' : mid ? `${DB.get('missioni', mid).icona} ${esc(DB.get('missioni', mid).titolo)}` : 'Migliori partite (Storia)'}</h3>${tabs}
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>#</th><th>Giocatore</th><th>${inf ? 'Stage' : 'Missione'}</th><th>⭐</th><th>Tempo</th><th>Punti</th></tr></thead><tbody>
      ${rows.map((r, i) => `<tr class="${r.is_me ? 'me' : ''}"><td>${medal(i)}</td><td>${esc(r.avatar)} <b>${esc(r.username)}</b><br><small class="muted">${CLASSI[r.hero_class] ? CLASSI[r.hero_class].icona : ''} ${esc(r.hero_name)}</small></td>
        <td>${inf ? `<b class="stage-pill">${r.stage}</b>` : `${(DB.get('missioni', r.mission_id) || {}).icona || ''} ${r.mission_id}`}</td><td>${r.stars}</td><td>${r.duration}s</td><td><b>${r.score}</b></td></tr>`).join('') || '<tr><td colspan="6" class="muted">Nessun record ancora: gioca e conquista il primo posto!</td></tr>'}
      </tbody></table></div>
    </div>
    <div class="card"><h3>Top giocatori</h3>
      <ol class="podium">${top.map((g, i) => `<li class="${g.is_me ? 'me' : ''}"><span class="pos">${medal(i)}</span><span class="av">${esc(g.avatar)}</span><b>${esc(g.username)}</b><span class="muted small">${g.guild_emblem ? esc(g.guild_emblem) : ''} ${g.best_stage ? '♾️' + g.best_stage : ''}</span><em>${g.total}</em></li>`).join('') || '<p class="muted">Ancora nessun giocatore in classifica.</p>'}</ol>
    </div>
  </div>`;
}

/* ---------------- arrivo dal link di un'email ---------------- */
function showCloudNotice() {
  const n = Cloud.notice; Cloud.notice = null; if (!n) return;
  if (n === 'confirmed') { toast('✅ Email confermata! Benvenuto in ECHOES', 'ok'); confetti(70); }
  else if (n === 'changed') { toast('🎉 Email confermata: il tuo account è completo! Ora puoi entrare nelle gilde e nelle classifiche.', 'ok'); confetti(70); }
  else if (n === 'recovery') passwordRecoveryModal();
  else if (n === 'verify_error') {
    if (Cloud.user && !Cloud.isGuest) { toast('✅ Sei già dentro: il link era già stato usato.', 'ok'); return; }
    toast(Cloud.noticeErr + ' Accedi con email e password, oppure chiedi una nuova email.', 'err');
    setTimeout(() => emailModal('login'), 400);
  }
}

/* ---------------- eventi del cloud ---------------- */
function bindCloudEvents() {
  Cloud.on((ev) => {
    if (ev === 'status') { updateCloudPill(); return; }
    if (ev === 'signin') { closeModal(); document.body.classList.remove('auth'); refreshTop(); router(); }
    if (ev === 'signout') { DB.memoryOnly(); refreshTop(); router(); }
    if (ev === 'reloaded') { toast('🔄 Progressi aggiornati da un altro dispositivo'); refreshTop(); if (!game) router(); }
    if (ev === 'recovery' && Cloud.user && !document.querySelector('#np')) passwordRecoveryModal();
    if (ev === 'upgraded') { toast('🎉 Account creato! Ora puoi entrare nelle gilde e nelle classifiche.', 'ok'); confetti(60); refreshTop(); if (!game) router(); }
    if (ev === 'user') { refreshTop(); updateCloudPill(); }
  });
}
