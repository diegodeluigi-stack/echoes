# 🌍 Mettere ECHOES online con Supabase (guida passo passo)

Con questi passaggi il gioco diventa **online**:
- **accessi**: Google, email e password, telefono oppure ospite;
- **salvataggio nel cloud**: i progressi si ritrovano su ogni dispositivo;
- **gilde e classifiche** condivise tra tutti i giocatori.

Senza questa configurazione il gioco continua a funzionare **offline**, come prima.

Tempo necessario: circa 20 minuti. Serve solo un account Google o GitHub.

---

## 1. Crea il progetto Supabase
1. Vai su **https://supabase.com** → **Start your project** → accedi con GitHub.
2. **New project**:
   - Name: `echoes`
   - Database password: inventane una lunga e **salvala**
   - Region: **Europe (Frankfurt)** o la più vicina ai tuoi giocatori
3. Aspetta 1-2 minuti che il progetto sia pronto.

## 2. Crea le tabelle del gioco
1. Nel menu a sinistra apri **SQL Editor** → **New query**.
2. Apri il file **`supabase-setup.sql`** di questo progetto, copia **tutto** il contenuto e incollalo.
3. Premi **Run**. Deve comparire *Success. No rows returned*.
   Il file si può rieseguire senza problemi: crea solo ciò che manca.

## 3. Collega il gioco al progetto
1. Apri **Project Settings → API Keys** (o **Data API**). Copia:
   - il **Project URL** (tipo `https://abcd1234.supabase.co`);
   - la chiave **publishable** o **anon public**.
2. Apri **`config.js`** e incollali tra le virgolette di `supabaseUrl` e `supabaseAnonKey`.

> ⚠️ Non usare **mai** la chiave **secret** / **service_role**: quella dà pieno accesso al database.
> La chiave anon/publishable invece è fatta per stare nel sito: il database è protetto dalle regole di sicurezza create al punto 2.

## 4. Indirizzi del sito
Vai in **Authentication → URL Configuration**:
- **Site URL**: `https://diegodeluigi-stack.github.io/echoes/`
- **Redirect URLs**: aggiungi `https://diegodeluigi-stack.github.io/echoes/`.
  Se vuoi provarlo anche sul tuo computer, aggiungi pure `http://localhost:8000/`.

## 5. Metodi di accesso
Vai in **Authentication → Sign In / Providers**.

### 5a. Email (già attiva)
Lascia attivo **Confirm email**: chi si registra deve cliccare un link nell'email.

### 5b. Ospiti
Attiva **Allow anonymous sign-ins**.

### 5c. Da ospite ad account
Attiva **Allow manual linking**. Serve per trasformare un ospite in account Google senza perdere i progressi.

### 5d. Google
1. Vai su **https://console.cloud.google.com** → crea un progetto → **APIs & Services → OAuth consent screen**:
   - tipo **External**;
   - nome app `ECHOES`, la tua email;
   - link alla privacy: `https://diegodeluigi-stack.github.io/echoes/privacy.html`.
2. **Credentials → Create credentials → OAuth client ID → Web application**:
   - **Authorized JavaScript origins**: `https://diegodeluigi-stack.github.io`
   - **Authorized redirect URIs**: l'indirizzo che Supabase ti mostra nella pagina del provider Google, tipo `https://abcd1234.supabase.co/auth/v1/callback`
3. Copia **Client ID** e **Client secret** in Supabase → **Providers → Google** → **Enable** → **Save**.
4. Nel consent screen di Google premi **Publish app**, così possono entrare tutti e non solo gli utenti di test.

### 5e. Telefono (facoltativo, a pagamento)
Gli SMS costano: serve un fornitore come **Twilio**, MessageBird o Vonage, da configurare in **Providers → Phone**.

Finché non lo configuri lascia `phone: false` in `config.js`: il pulsante "Accedi con il telefono" non comparirà.

## 6. Email: importante per tanti giocatori
Il servizio email incluso in Supabase serve **solo per le prove**: invia pochissime email all'ora.

Prima di pubblicare collega un servizio SMTP in **Project Settings → Authentication → SMTP Settings**. Vanno bene per esempio **Resend** o **Brevo**, che hanno piani gratuiti.

Facoltativo: in **Authentication → Emails** puoi tradurre in italiano i testi delle email.

## 7. Privacy e termini
Apri **`privacy.html`** e **`termini.html`** e sostituisci le parti evidenziate in giallo, come `[email di contatto]`.

Servono per pubblicare il gioco e per l'accesso con Google.

## 8. Carica e prova
1. Carica su GitHub tutti i file, compresi `config.js` aggiornato, `supabase.js`, `cloud.js` e `online.js`.
2. Apri il sito: compare la schermata di accesso.
3. Prova nell'ordine:
   - **Gioca come ospite** → gilde e classifiche devono essere bloccate;
   - **Crea account** dal banner → Collega Google → i progressi restano;
   - crea una gilda, gioca una partita e controlla la classifica;
   - accedi dal telefono con lo stesso account: devi ritrovare tutto.
4. In Supabase → **Table Editor** vedi i dati veri: `profiles`, `saves`, `guilds`, `scores`.

---

## Come funziona la sicurezza
- Ogni giocatore può leggere e modificare **solo il proprio** salvataggio e profilo. Lo garantiscono le regole RLS sul database, non il gioco.
- **Gli ospiti** possono giocare e salvare, ma il database **rifiuta** le loro richieste a gilde e classifiche.
- **I punteggi** si inviano solo tramite la funzione `submit_score`, che:
  - scarta i punteggi impossibili (troppi punti per la durata della partita, stage troppo alti);
  - accetta al massimo un invio ogni 10 secondi.
- **Un giocatore** può stare in una sola gilda; ogni gilda ha al massimo 30 membri.
- **I nomi** sono unici (anche ignorando maiuscole e minuscole) e possono contenere solo lettere, numeri e `_ . -`.
- **Eliminare l'account** da ⚙️ Impostazioni cancella tutti i dati collegati (diritto all'oblio).
- **Più dispositivi**: se giochi su due dispositivi insieme, il salvataggio più recente vince e l'altro si aggiorna da solo.

> Limite onesto: il gioco gira nel browser, quindi un esperto potrebbe comunque inviare punteggi alterati ma "plausibili".
> I controlli sul server bloccano quelli evidenti. Se il gioco cresce molto, puoi cancellare i punteggi sospetti dal Table Editor.

## Limiti del piano gratuito di Supabase
- Fino a **50.000 utenti attivi al mese** e 500 MB di database: per i salvataggi di ECHOES (pochi KB l'uno) bastano per tantissimi giocatori.
- I progetti gratuiti **vanno in pausa dopo 7 giorni senza attività**: basta riattivarli dal pannello. Con il piano Pro (25 $/mese) non succede.

## Se qualcosa non va
| Problema | Soluzione |
|---|---|
| La schermata di accesso non compare | Controlla che `supabaseUrl` e `supabaseAnonKey` in `config.js` siano corretti e caricati su GitHub. Poi ricarica con Ctrl+Shift+R. |
| "Il gioco come ospite non è attivo" | Attiva *Allow anonymous sign-ins* (punto 5b). |
| Google dà errore `redirect_uri_mismatch` | Il redirect URI su Google deve essere esattamente quello mostrato da Supabase (punto 5d). |
| Dopo Google torna alla schermata di accesso | Controlla Site URL e Redirect URLs (punto 4). |
| Le email non arrivano | Guarda nello spam, poi configura un SMTP (punto 6). |
| "Il collegamento dell'account non è attivo" | Attiva *Allow manual linking* (punto 5c). |

## Le email di conferma non arrivano?

Il servizio email incluso in Supabase serve solo per le prove: **manda le email solo agli indirizzi del tuo team Supabase** e al massimo **2 all'ora** per tutto il progetto. Ci sono due soluzioni:

**A · La più veloce: togli la conferma dell'email.** Vai su Supabase → **Authentication → Sign In / Providers → Email** e spegni **Confirm email**, poi salva. Chi si registra entra subito, senza email. Il recupero della password però continua a usare le email.

**B · La più completa: usa un servizio SMTP gratuito (per esempio Brevo, 300 email al giorno).**
1. Crea un account su brevo.com, poi vai su **SMTP & API → SMTP** e genera una chiave SMTP.
2. Su Supabase apri **Authentication → Emails → SMTP Settings** e attiva **Custom SMTP**. Compila così: Host `smtp-relay.brevo.com`, Port `587`, Username = il login SMTP di Brevo, Password = la chiave SMTP, Sender email = un indirizzo che hai verificato su Brevo.
3. Su **Authentication → Rate Limits** alza il limite delle email, per esempio a 30 all'ora.
4. In `config.js` aggiungi `emailPerHour: 30,`, così il contatore del gioco mostra il limite giusto.

Nel gioco la finestra dell'email mostra quante email restano in quest'ora e ha il pulsante **«Non è arrivata? Invia di nuovo»**.

## Email belle e accesso diretto dopo la conferma

I file `email-conferma.html`, `email-password.html` ed `email-cambio.html` sono i modelli grafici delle email. Il loro pulsante porta al gioco con un codice (`token_hash`), che il gioco verifica da solo: chi clicca **entra subito**, anche se apre l'email su un altro telefono o computer.

Su Supabase vai in **Authentication → Emails → Templates**. Per ogni modello qui sotto apri la scheda indicata, scrivi l'oggetto, poi nel riquadro **Body** cancella tutto e incolla l'intero contenuto del file. Infine premi **Save**.

| Scheda su Supabase | Oggetto (Subject) | File da incollare |
|---|---|---|
| **Confirm sign up** | `⚔️ Conferma la tua email ed entra in ECHOES` | `email-conferma.html` |
| **Reset password** | `🔑 Scegli una nuova password per ECHOES` | `email-password.html` |
| **Change email address** | `🛡️ Completa il tuo account ECHOES` | `email-cambio.html` |

In **Authentication → URL Configuration** controlla che in **Redirect URLs** ci sia `https://diegodeluigi-stack.github.io/echoes/`.
