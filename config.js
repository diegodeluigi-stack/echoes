/* =========================================================
   ECHOES · Configurazione del gioco online
   ---------------------------------------------------------
   1) Crea un progetto su https://supabase.com (gratis).
   2) Supabase → Project Settings → API (o "Data API" / "API Keys"):
      copia "Project URL" e la chiave "anon public" (o "publishable").
   3) Incollale qui sotto tra le virgolette e carica il file su GitHub.
   La chiave "anon"/"publishable" è PUBBLICA per definizione: è protetta dalle
   regole di sicurezza del database (supabase-setup.sql).
   NON incollare MAI qui la chiave "service_role" / "secret".

   Se i due campi restano vuoti il gioco funziona in modalità OFFLINE
   (salvataggio solo sul dispositivo, gilde e classifiche di prova).
   ========================================================= */
window.ECHOES_CONFIG = {
  supabaseUrl: 'https://qhydebjlhearcofrbrif.supabase.co',          // es. 'https://abcdefghijkl.supabase.co'
  supabaseAnonKey: 'sb_publishable_EWjDl1MjocVMvLZwNPe7bA_yq2x3HkH',      // es. 'eyJhbGciOi...' oppure 'sb_publishable_...'
  emailPerHour: 30,

  // metodi di accesso da mostrare (attivali anche su Supabase → Authentication → Providers)
  login: {
    google: true,           // "Continua con Google"
    email: true,            // email e password
    phone: false,           // SMS: richiede un fornitore SMS (es. Twilio) configurato su Supabase
    guest: true,            // "Gioca come ospite" (richiede "Allow anonymous sign-ins")
  },
};
