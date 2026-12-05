/* =========================================================
   ECHOES · Cloud (Supabase)
   - Accesso: Google, email+password, telefono (SMS), ospite
   - Salvataggio automatico dei progressi nel cloud
   - Gilde e classifiche condivise tra tutti i giocatori
   Se config.js è vuoto il gioco resta in modalità offline.
   ========================================================= */
'use strict';

const ERR_IT = {
  'Invalid login credentials': 'Email o password sbagliate.',
  'Email not confirmed': "Devi prima confermare l'email: controlla la posta (anche lo spam).",
  'User already registered': 'Esiste già un account con questa email: prova ad accedere.',
  'Password should be at least 6 characters': 'La password deve avere almeno 6 caratteri.',
  'Signups not allowed for otp': 'Registrazione con telefono non attiva.',
  'Anonymous sign-ins are disabled': 'Il gioco come ospite non è attivo su questo server.',
  'Token has expired or is invalid': 'Codice sbagliato o scaduto.',
  'Error sending confirmation email': "Il server non è riuscito a inviare l'email di conferma (problema nelle impostazioni SMTP). Riprova più tardi o accedi con Google.",
  'Error sending recovery email': "Il server non è riuscito a inviare l'email di recupero. Riprova più tardi.",
  'Email rate limit exceeded': 'Troppe email inviate: riprova tra qualche minuto.',
  'For security purposes, you can only request this after': 'Per sicurezza aspetta qualche secondo prima di riprovare.',
  'Unsupported phone provider': "L'accesso con telefono non è configurato sul server.",
  'Identity is already linked to another user': 'Questo account Google è già collegato a un altro giocatore.',
  'Manual linking is disabled': "Il collegamento dell'account non è attivo sul server (Enable manual linking).",
  'guest_not_allowed': 'Gli ospiti non possono usare questa funzione: crea un account gratuito!',
  'already_in_guild': 'Sei già in una gilda.',
  'name_taken': 'Esiste già una gilda con questo nome.',
  'guild_full': 'Questa gilda è piena (30 membri).',
  'guild_not_found': 'Gilda non trovata.',
  'too_fast': 'Aspetta qualche secondo.',
  'Failed to fetch': 'Nessuna connessione a internet.',
  'NetworkError': 'Nessuna connessione a internet.',
};
function errIt(e) {
  const msg = (e && (e.message || e.error_description || e.msg)) || String(e || 'Errore');
  for (const k in ERR_IT) if (msg.includes(k)) return ERR_IT[k];
  if (/profiles_username_unique|duplicate key/.test(msg)) return 'Questo nome è già usato da un altro giocatore.';
  if (/profiles_username_check/.test(msg)) return 'Nome non valido: 3-20 caratteri, solo lettere, numeri, _ . -';
  return msg;
}


const Cloud = {
  enabled: false, sb: null, user: null, profile: null,
  status: 'off',          // off | saving | saved | offline | error
  lastSync: null, _timer: null, _pushing: false, _again: false, _listeners: [],

  cfg() { return window.ECHOES_CONFIG || {}; },
  get registered() { return !!this.user && !this.user.is_anonymous; },
  get isGuest() { return !!this.user && !!this.user.is_anonymous; },
  provider() {
    if (!this.user) return null;
    if (this.user.is_anonymous) return 'ospite';
    const p = (this.user.app_metadata && this.user.app_metadata.provider) || '';
    return p === 'google' ? 'Google' : p === 'phone' ? 'telefono' : 'email';
  },
  on(fn) { this._listeners.push(fn); },
  emit(ev) { this._listeners.forEach(f => { try { f(ev); } catch (e) { console.error(e); } }); },
  setStatus(s) { this.status = s; this.emit('status'); },
  redirectUrl() { return location.origin + location.pathname; },

  /* Link delle email (conferma, nuova password, collegamento account).
     I modelli email puntano a  <sito>?token_hash=...&type=...  : qui il gioco verifica il codice e
     fa entrare subito il giocatore, anche se apre il link su un altro telefono o browser. */
  notice: null, noticeErr: '', recoveryPending: false,
  setRecovery(on) {
    this.recoveryPending = !!on;
    try { if (on) sessionStorage.setItem('echoes-recovery', '1'); else sessionStorage.removeItem('echoes-recovery'); } catch (e) { /* niente */ }
  },
  async handleEmailLink() {
    const qp = new URLSearchParams(location.search);
    const th = qp.get('token_hash'), tp = qp.get('type');
    const hashErr = /^#error=|[#&]error_code=/.test(location.hash) ? new URLSearchParams(location.hash.slice(1)) : null;
    if (hashErr) {
      history.replaceState(null, '', location.pathname + location.search.replace(/([?&])(code|error[^=]*)=[^&]*/g, '') + '#/');
      this.notice = 'verify_error';
      this.noticeErr = /expired|invalid/i.test(hashErr.get('error_description') || hashErr.get('error_code') || '') ? 'Il link è scaduto o è già stato usato.' : (hashErr.get('error_description') || 'Link non valido.').replace(/\+/g, ' ');
      return;
    }
    if (!th || !tp) return;
    history.replaceState(null, '', location.pathname + (location.hash && location.hash !== '#' ? location.hash : '#/'));
    const TYPES = { signup: 'email', email: 'email', recovery: 'recovery', email_change: 'email_change', invite: 'invite', magiclink: 'magiclink' };
    if (!TYPES[tp]) return;
    try {
      const { error } = await this.sb.auth.verifyOtp({ token_hash: th, type: TYPES[tp] });
      if (error) throw error;
      this.notice = tp === 'recovery' ? 'recovery' : tp === 'email_change' ? 'changed' : 'confirmed';
      if (tp === 'recovery') this.setRecovery(true);
    } catch (e) {
      this.notice = 'verify_error';
      this.noticeErr = /expired|invalid/i.test((e && e.message) || '') ? 'Il link è scaduto o è già stato usato.' : errIt(e);
    }
  },

  async init() {
    const c = this.cfg();
    if (c.portal) return false;   // versione per i portali: gioco sul dispositivo, senza account
    if (!c.supabaseUrl || !c.supabaseAnonKey || !window.supabase || !window.supabase.createClient) return false;
    // Recupero password: va capito PRIMA che la libreria legga l'indirizzo, altrimenti il segnale si perde.
    // (a) link col codice ?code=... nello stesso browser: la libreria ha salvato il "verifier" con /PASSWORD_RECOVERY
    try {
      const v = JSON.parse(localStorage.getItem('echoes-auth-code-verifier') || 'null');
      if (/[?&]code=/.test(location.search) && typeof v === 'string' && v.endsWith('/PASSWORD_RECOVERY')) this.setRecovery(true);
    } catch (e) { /* niente */ }
    // (b) link col token_hash di tipo recovery (modelli email di ECHOES)
    if (/[?&]type=recovery\b/.test(location.search) || /[#&]type=recovery\b/.test(location.hash)) this.setRecovery(true);
    // (c) pagina ricaricata a metà del cambio password
    try { if (sessionStorage.getItem('echoes-recovery')) this.recoveryPending = true; } catch (e) { /* niente */ }
    this.sb = window.supabase.createClient(c.supabaseUrl, c.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce', storageKey: 'echoes-auth' },
    });
    this.enabled = true;
    // ascolta SUBITO il segnale di recupero password (arriva mentre la libreria si avvia)
    this.sb.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY') { this.setRecovery(true); this.emit('recovery'); } });
    await this.handleEmailLink();
    let session = null;
    try { session = (await this.sb.auth.getSession()).data.session; } catch (e) { console.warn(e); }
    // pulisce ?code=... dall'indirizzo dopo l'accesso con Google
    if (/[?&](code|error)=/.test(location.search)) history.replaceState(null, '', location.pathname + location.hash);
    if (session) await this.onSignedIn(session.user);
    else if (this.recoveryPending) this.setRecovery(false);   // link non valido: niente sessione, niente cambio password
    // NB: niente chiamate al database direttamente dentro questo callback (consiglio di Supabase): si rimanda con setTimeout
    this.sb.auth.onAuthStateChange((ev, s) => {
      if (ev === 'SIGNED_IN' && s && (!this.user || this.user.id !== s.user.id)) setTimeout(() => this.onSignedIn(s.user).then(() => this.emit('signin')), 0);
      else if ((ev === 'USER_UPDATED' || (ev === 'SIGNED_IN' && s && this.user && this.user.id === s.user.id)) && s) {
        const wasGuest = this.isGuest; this.user = s.user;
        if (wasGuest && this.registered) setTimeout(() => this.refreshMyGuild().catch(() => {}).then(() => this.emit('upgraded')), 0);
        else this.emit('user');
      }
      else if (ev === 'TOKEN_REFRESHED' && s) this.user = s.user;
      else if (ev === 'SIGNED_OUT') { this.setRecovery(false); this.user = null; this.profile = null; this.setStatus('off'); this.emit('signout'); }
    });
    window.addEventListener('online', () => { if (this.user && DB.data && DB.data.meta.dirty) this.queueSave(0); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.flush(); });
    window.addEventListener('pagehide', () => this.flush());
    return true;
  },

  /* ---------- accesso ---------- */
  async guest() { const { error } = await this.sb.auth.signInAnonymously(); if (error) throw error; },
  async google() { const { error } = await this.sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: this.redirectUrl(), queryParams: { prompt: 'select_account' } } }); if (error) throw error; },
  async emailSignIn(email, password) { const { error } = await this.sb.auth.signInWithPassword({ email, password }); if (error) throw error; },
  async emailSignUp(email, password) {
    const { data } = await this._mail(() => this.sb.auth.signUp({ email, password, options: { emailRedirectTo: this.redirectUrl() } }), (d) => !d.session);
    return { needsConfirm: !data.session };
  },
  async resendConfirm(email) { await this._mail(() => this.sb.auth.resend({ type: 'signup', email, options: { emailRedirectTo: this.redirectUrl() } })); },
  async resetPassword(email) { await this._mail(() => this.sb.auth.resetPasswordForEmail(email, { redirectTo: this.redirectUrl() })); },
  async setPassword(password) { const { error } = await this.sb.auth.updateUser({ password }); if (error) throw error; },
  async phoneSend(phone) { const { error } = await this.sb.auth.signInWithOtp({ phone }); if (error) throw error; },
  async phoneVerify(phone, token) { const { error } = await this.sb.auth.verifyOtp({ phone, token, type: 'sms' }); if (error) throw error; },

  /* ---------- da ospite ad account vero (stesso utente, progressi conservati) ---------- */
  async linkEmail(email, password) { await this._mail(() => this.sb.auth.updateUser({ email, password }, { emailRedirectTo: this.redirectUrl() })); },

  /* ---------- contatore delle email (Supabase ne permette poche all'ora) ----------
     Il limite vero e' del server e vale per tutto il progetto: qui lo stimiamo per questo dispositivo
     e, se il server risponde "rate limit", segniamo il contatore come esaurito.
     Il limite si cambia in config.js con  emailPerHour: 30  (dopo aver collegato un SMTP tuo). */
  MAIL_KEY: 'echoes-mail-log',
  mailLimit() { const n = Number((window.ECHOES_CONFIG || {}).emailPerHour); return n > 0 ? n : 2; },
  _mailLog() {
    const now = Date.now(); let a = [];
    try { a = JSON.parse(localStorage.getItem(this.MAIL_KEY) || '[]'); } catch (e) { a = []; }
    return (Array.isArray(a) ? a : []).filter(t => typeof t === 'number' && now - t < 3600e3 && t <= now + 1000);
  },
  _mailSave(a) { try { localStorage.setItem(this.MAIL_KEY, JSON.stringify(a.slice(-50))); } catch (e) { /* pieno */ } },
  mailQuota() {
    const a = this._mailLog().sort((x, y) => x - y), lim = this.mailLimit(), left = Math.max(0, lim - a.length);
    const wait = this._cool && this._cool > Date.now() ? Math.ceil((this._cool - Date.now()) / 1000) : 0;
    const resetIn = left > 0 ? 0 : Math.max(1, Math.ceil((a[a.length - lim] + 3600e3 - Date.now()) / 1000));
    return { left, limit: lim, resetIn, wait };
  },
  async _mail(fn, sent = () => true) {
    const qq = this.mailQuota();
    if (qq.wait) { const e = new Error('cooldown'); e.wait = qq.wait; throw e; }
    // il contatore è solo una stima: si prova SEMPRE col server, che è l'unico a sapere il limite vero
    const { data, error } = await fn();
    if (error) {
      const m = String(error.message || '');
      const sec = m.match(/after (\d+) seconds?/);
      if (sec) { this._cool = Date.now() + Number(sec[1]) * 1000; error.wait = Number(sec[1]); }
      else if (/rate limit/i.test(m) || error.status === 429) {
        const now = Date.now(), a = this._mailLog();
        while (a.length < this.mailLimit()) a.push(now);
        this._mailSave(a); error.resetIn = this.mailQuota().resetIn;
      }
      throw error;
    }
    if (sent(data || {})) {
      // se il contatore diceva "esaurite" ma il server ha accettato, il limite era più alto: si riparte da qui
      const a = qq.left ? this._mailLog() : [];
      a.push(Date.now()); this._mailSave(a); this._cool = Date.now() + 60e3;
    }
    return { data: data || {} };
  },
  async linkGoogle() { const { error } = await this.sb.auth.linkIdentity({ provider: 'google', options: { redirectTo: this.redirectUrl(), queryParams: { prompt: 'select_account' } } }); if (error) throw error; },
  async linkPhoneSend(phone) { const { error } = await this.sb.auth.updateUser({ phone }); if (error) throw error; },
  async linkPhoneVerify(phone, token) {
    const { error } = await this.sb.auth.verifyOtp({ phone, token, type: 'phone_change' }); if (error) throw error;
    await this.sb.auth.refreshSession(); const { data } = await this.sb.auth.getUser(); if (data && data.user) this.user = data.user;
  },

  async signOut() {
    await this.flush();
    try { await this.sb.auth.signOut(); } catch (e) { console.warn(e); }
    this.user = null; this.profile = null;
  },
  async deleteAccount() {
    const uid = this.user && this.user.id;
    const { error } = await this.sb.rpc('delete_my_account'); if (error) throw error;
    try { localStorage.removeItem('echoes-cloud-v1:' + uid); } catch (e) { /* niente */ }
    try { await this.sb.auth.signOut({ scope: 'local' }); } catch (e) { /* già eliminato */ }
    this.user = null; this.profile = null;
  },

  /* ---------- dopo l'accesso: profilo + salvataggio ---------- */
  async onSignedIn(user) {
    this.user = user;
    DB.useCloudUser(user.id);
    try {
      const { data: prof } = await this.sb.from('profiles').select('username, avatar').eq('id', user.id).maybeSingle();
      this.profile = prof || null;
      const { data: save, error } = await this.sb.from('saves').select('data, rev, updated_at').eq('user_id', user.id).maybeSingle();
      if (error) throw error;
      const localRev = DB.data.meta.cloudRev || 0;
      if (save && (save.rev > localRev || !DB.me())) {
        DB.adopt(save.data, save.rev);                      // il cloud è più aggiornato
      } else if (!save && !DB.me()) {
        const legacy = DB.legacyOffline();                  // progressi offline di prima: li porto nell'account
        if (legacy) { DB.adopt(legacy, 0); DB.data.meta.dirty = true; DB.save(); }
      } else if (save && DB.data.meta.dirty && save.rev === localRev) {
        this.queueSave(0);                                  // modifiche locali non ancora inviate
      }
      if (this.profile && DB.me()) { DB.me().username = this.profile.username; DB.me().avatar = this.profile.avatar; DB.save(true); }
      if (this.registered) await this.refreshMyGuild();
      this.lastSync = new Date(); this.setStatus(DB.data.meta.dirty ? 'saving' : 'saved');
    } catch (e) {
      console.warn('Cloud offline', e); this.setStatus('offline');
    }
  },
  async saveProfile(username, avatar) {
    const { data, error } = await this.sb.from('profiles').upsert({ id: this.user.id, username, avatar }).select('username, avatar').single();
    if (error) throw error;
    this.profile = data; return data;
  },

  /* ---------- salvataggio automatico ---------- */
  queueSave(delay = 2500) {
    if (!this.user) return;
    clearTimeout(this._timer); this.setStatus('saving');
    this._timer = setTimeout(() => this.push(), delay);
  },
  async flush() { if (this.user && DB.data && DB.data.meta.dirty) { clearTimeout(this._timer); await this.push(); } },
  async push() {
    if (!this.user) return;
    if (this._pushing) { this._again = true; return; }
    this._pushing = true;
    try {
      const blob = DB.exportSave();
      const { data: rev, error } = await this.sb.rpc('save_game', { p_data: blob, p_rev: DB.data.meta.cloudRev || null });
      if (error) {
        if (/conflict/.test(error.message || '')) {
          // un altro dispositivo ha salvato prima: vince il cloud (più recente)
          const { data: save } = await this.sb.from('saves').select('data, rev').eq('user_id', this.user.id).maybeSingle();
          if (save) { DB.adopt(save.data, save.rev); this.emit('reloaded'); }
        } else throw error;
      } else { DB.data.meta.cloudRev = rev; DB.data.meta.dirty = false; DB.save(true); }
      this.lastSync = new Date(); this.setStatus('saved');
    } catch (e) {
      console.warn('Salvataggio cloud non riuscito', e); this.setStatus(navigator.onLine === false ? 'offline' : 'error');
    } finally {
      this._pushing = false;
      if (this._again) { this._again = false; this.queueSave(1000); }
    }
  },

  /* ---------- punteggi e classifiche ---------- */
  async submitScore(m, p, res) {
    if (!this.registered) return;
    const { error } = await this.sb.rpc('submit_score', {
      p_mission: m.id, p_score: res.punteggio, p_stars: res.stelle, p_duration: Math.max(3, res.durata),
      p_stage: res.endless ? res.stage : null, p_victory: res.esito === 'vittoria', p_hero_name: p.nome, p_hero_class: p.tipo,
    });
    if (error) console.warn('Punteggio non inviato:', error.message);
  },
  async rpc(name, args) { const { data, error } = await this.sb.rpc(name, args); if (error) throw error; return data; },
  leaderboard(mission, limit = 25) { return this.rpc('leaderboard', { p_mission: mission, p_limit: limit }); },
  topPlayers(limit = 10) { return this.rpc('top_players', { p_limit: limit }); },

  /* ---------- gilde ---------- */
  guildList() { return this.rpc('guild_list'); },
  guildMembers(id) { return this.rpc('guild_members_of', { p_guild: id }); },
  async createGuild(name, motto, emblem, color) { const id = await this.rpc('create_guild', { p_name: name, p_motto: motto, p_emblem: emblem, p_color: color }); await this.refreshMyGuild(); return id; },
  async joinGuild(id) { await this.rpc('join_guild', { p_guild: id }); await this.refreshMyGuild(); },
  async leaveGuild() { await this.rpc('leave_guild'); await this.refreshMyGuild(); },
  async refreshMyGuild() {
    // la mia gilda viene copiata nella tabella locale "gilde" così il resto del gioco (bonus +10%, home, menu) funziona uguale
    const rows = await this.rpc('my_guild'); const g = rows && rows[0]; const me = DB.me();
    DB.data.gilde = g ? [{ id: g.id, nome: g.name, motto: null, emblema: g.emblem, colore: '#7c5cff', data_fondazione: null, livello: 1 }] : [];
    if (me) { me.id_gilda = g ? g.id : null; me.ruolo_gilda = g ? g.role : null; }
    DB.save(true);
    return g || null;
  },
};
