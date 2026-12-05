/* ECHOES · traduzione inglese (i18n)
   Il gioco è scritto in italiano. Se la lingua è l'inglese, questo file traduce al volo tutto
   quello che compare sullo schermo: testi della pagina, finestre, avvisi e scritte disegnate nel canvas.
   - Lingua: scelta nelle Impostazioni (salvata in localStorage 'echoes-lang'),
     altrimenti quella del browser (italiano → italiano, tutto il resto → inglese). ?lang=en / ?lang=it nell'indirizzo la forza.
   - I numeri vengono sostituiti da {n}, così "Ondata 3/5" e "Ondata 4/5" usano la stessa voce.
   - {s} nelle voci è un pezzo di testo qualsiasi (es. un nome), tradotto a sua volta.
   - La pagina tecnica #/database resta in italiano (è la parte del progetto scolastico). */
(function () {
  'use strict';
  const qs = new URLSearchParams(location.search).get('lang');
  let saved = null;
  try { if (qs === 'it' || qs === 'en') localStorage.setItem('echoes-lang', qs); saved = localStorage.getItem('echoes-lang'); } catch (e) { /* niente */ }
  const browser = ((navigator.languages && navigator.languages[0]) || navigator.language || 'it').toLowerCase();
  const def = (window.ECHOES_CONFIG || {}).defaultLang;
  const LANG = saved === 'it' || saved === 'en' ? saved : (def === 'it' || def === 'en') ? def : (browser.startsWith('it') ? 'it' : 'en');
  window.LANG = LANG;
  window.setLang = (l) => { try { localStorage.setItem('echoes-lang', l); } catch (e) { /* niente */ } location.reload(); };
  window.T = (s) => s;
  if (LANG !== 'en') return;
  document.documentElement.lang = 'en';

  /* ------------------------------------------------------------------ dizionario */
  const D = {
    // ---------- generale / navigazione
    'Home': 'Home', 'Missioni': 'Missions', 'Missione': 'Mission', 'Eroi': 'Heroes', 'Eroe': 'Hero', 'Negozio': 'Shop', 'Pet': 'Pets', 'Pass': 'Pass',
    'Gilde': 'Guilds', 'Gilda': 'Guild', 'Classifica': 'Leaderboard', 'Cerca': 'Search', 'Menu': 'Menu', 'Gioca': 'Play', 'Gioca!': 'Play!', 'Gioca ora': 'Play now',
    '▶ GIOCA ORA': '▶ PLAY NOW', 'Navigazione': 'Navigation', 'Chiudi': 'Close', 'Chiudi menu': 'Close menu', 'Impostazioni': 'Settings', 'Pass battaglia': 'Battle Pass',
    'Installa l\'app': 'Install the app', 'Audio on/off': 'Sound on/off', 'Account': 'Account', 'Caricamento…': 'Loading…', 'Annulla': 'Cancel', 'Conferma': 'Confirm',
    'Salva': 'Save', 'Esci': 'Log out', 'Riprova': 'Try again', '🔁 Riprova': '🔁 Try again', '🔁 Ricomincia': '🔁 Restart', 'Prossima ▶': 'Next ▶', '← indietro': '← back',
    'Arena del Tempo': 'Arena of Time', 'ECHOES · Arena del Tempo': 'ECHOES · Arena of Time', 'ECHOES · versione {n}': 'ECHOES · version {n}', 'ECHOES · versione': 'ECHOES · version',
    'Per giocare serve JavaScript attivo.': 'JavaScript is required to play.', 'Privacy': 'Privacy', 'Termini': 'Terms', 'Informativa privacy': 'Privacy policy',
    'oppure': 'or', 'e': 'and', 'o': 'or', 'Nessuno': 'None', 'nessuno': 'none', 'Tutto': 'All', 'tutto': 'all', 'Totale': 'Total', 'NUOVO': 'NEW', 'ATTIVO': 'ACTIVE',
    'Monete': 'Coins', 'monete': 'coins', 'Punti': 'Points', 'Punteggio': 'Score', 'Record': 'Record', 'record': 'best', 'Tempo': 'Time', 'Data': 'Date', 'Esito': 'Result',
    'Progresso': 'Progress', 'Prezzo': 'Price', 'Costa': 'Cost', 'Tipo': 'Type', 'Classe': 'Class', 'Colore': 'Color', 'Livello': 'Level', 'livello': 'level', 'Lv': 'Lv', 'LIVELLO': 'LEVEL',
    'Esperienza': 'Experience', 'exp': 'exp', 'Statistica': 'Stat', 'Base': 'Base', 'stile': 'style', 'Catalogo': 'Catalog', 'Giornaliere': 'Daily', 'Obiettivo': 'Goal',
    'Sfida': 'Challenge', 'Partita': 'Match', 'Partite': 'Matches', '📜 Partite': '📜 Matches', 'Nemici': 'Enemies', 'Nemico': 'Enemy', 'nemici': 'enemies', 'eroi': 'heroes',
    'giocatori': 'players', 'oggetti': 'items', 'pet': 'pets', 'gilde': 'guilds', 'missioni': 'missions', 'cosmetici': 'cosmetics', 'classifiche': 'leaderboards',
    'Giocatore': 'Player', 'Personaggio': 'Character', 'Oggetto': 'Item', 'Uovo': 'Egg', 'Uova': 'Eggs', 'Specie': 'Species', 'Compagno': 'Companion', 'Cosmetico': 'Cosmetic',
    'Guardaroba': 'Wardrobe', 'Inventario': 'Inventory', 'Aspetto': 'Look', 'Cappelli': 'Hats', 'Cappello': 'Hat', 'Scia': 'Trail', 'Scie': 'Trails', 'Aura': 'Aura', 'Aure': 'Auras',
    'Emblema': 'Emblem', 'Motto': 'Motto', 'Membri': 'Members', 'capo': 'leader', 'membro': 'member', 'Avatar': 'Avatar', 'avatar': 'avatar', 'Email': 'Email', 'email': 'email',
    'Password': 'Password', 'telefono': 'phone', 'ospite': 'guest', 'Google': 'Google', 'Stage': 'Stage', 'Storia': 'Story', 'Infinita': 'Endless', '🌍 Storia': '🌍 Story',
    '♾️ Infinita': '♾️ Endless', '♾️ Modalità Infinita': '♾️ Endless Mode', 'Modalità Infinita': 'Endless Mode', '♾️ Gioca': '♾️ Play', '▶ Gioca': '▶ Play',
    'per sempre': 'forever', 'copie': 'copies', 'copia': 'copy', 'ne hai {n}': 'you have {n}', 'ne hai': 'you have', 'opz.': 'opt.', 'Obbl.': 'Req.',
    'gen': 'Jan', 'feb': 'Feb', 'mar': 'Mar', 'apr': 'Apr', 'mag': 'May', 'giu': 'Jun', 'lug': 'Jul', 'ago': 'Aug', 'set': 'Sep', 'ott': 'Oct', 'nov': 'Nov', 'dic': 'Dec',
    'dal {s}': 'since {s}', 'di {s}': 'by {s}',

    // ---------- home
    'Combatti orde di mostri buffi insieme al': 'Fight hordes of silly monsters alongside', 'tuo passato': 'your past', 'Fermati per sparare': 'Stop to shoot',
    ', poi muoviti: premi': ', then move: press', 'SPAZIO': 'SPACE', 'e la tua': 'and your', 'Eco': 'Echo', 'ECO': 'ECHO', 'ECO!': 'ECHO!', 'ECO ×{n}': 'ECHO ×{n}',
    'ripeterà i tuoi passi sparando al posto tuo. 💥': 'will replay your steps, shooting for you. 💥', 'Fermati per sparare ·': 'Stop to shoot ·',
    'o 🌀 per l\'': 'or 🌀 for the ', 'o 🌀 crea l\'': 'or 🌀 creates the ', 'Fermati per sparare · SPAZIO per l\'Eco': 'Stop to shoot · SPACE for the Echo',
    '👋 Benvenuto in ECHOES!': '👋 Welcome to ECHOES!', 'Benvenuto! 🎉': 'Welcome! 🎉', 'Benvenuto,': 'Welcome,', '! Ti abbiamo regalato equipaggiamento e': '! We gave you some gear and',
    '{s} è pronto!': '{s} is ready!', 'è pronto!': 'is ready!', 'Continua: {s}': 'Continue: {s}', '🎁 Hai': '🎁 You have', 'ricompense da riscattare!': 'rewards to claim!',
    'Gioca per guadagnare XP e sbloccare ricompense.': 'Play to earn XP and unlock rewards.', 'Combatti insieme al tuo passato, colleziona pet, entra in una gilda e scala la classifica mondiale!': 'Fight alongside your past, collect pets, join a guild and climb the world leaderboard!',
    '🎮 Gioco originale': '🎮 Original game', '🚀 Inizia l\'avventura': '🚀 Start the adventure', 'Nome dell\'eroe': 'Hero name', 'Il tuo nome da giocatore': 'Your player name',
    '(visibile a tutti: {n}-{n} lettere, numeri, _ . -)': '(visible to everyone: {n}-{n} letters, numbers, _ . -)', 'es. SuperGiulia': 'e.g. SuperJulia', 'es. Biscottone': 'e.g. BigCookie',
    'Dagli un nome': 'Give it a name', 'Nome ({n}-{n} caratteri)': 'Name ({n}-{n} characters)',

    // ---------- scelta modalità / missioni
    '🎮 Scegli la modalità': '🎮 Choose a mode', 'Scegli la modalità: la': 'Choose a mode:', 'con {n} missioni in {n} mondi, oppure la modalità': 'with {n} missions in {n} worlds, or',
    'missioni in {n} mondi, oppure la modalità': 'missions in {n} worlds, or', 'Stage senza fine: quanto resisti?': 'Endless stages: how long can you last?',
    'Stage senza fine: ogni stage superato i nemici diventano più forti, ogni {n} stage arriva un boss. Gioca finché non vieni sconfitto!': 'Endless stages: enemies get stronger after every stage, and a boss shows up every {n} stages. Play until you are defeated!',
    'Stage senza fine: ogni stage superato i nemici diventano più forti. Quanto resisti?': 'Endless stages: enemies get stronger after every stage. How long can you last?',
    'Resisti il più a lungo possibile!': 'Survive as long as you can!', 'Mondo {n}': 'World {n}', 'Le Terre Gentili': 'The Gentle Lands', 'I Confini Selvaggi': 'The Wild Frontier', 'Il Regno Oscuro': 'The Dark Realm',
    'Prati, caverne e dolci minacciosi.': 'Meadows, caves and menacing sweets.', 'Spiagge, vulcani e ghiacciai pieni di sorprese.': 'Beaches, volcanoes and glaciers full of surprises.',
    'La sfida più dura, fino all\'Abisso del Tempo.': 'The toughest challenge, all the way to the Abyss of Time.', '🔒 Completa la missione {n}': '🔒 Complete mission {n}',
    '{n}/{n} missioni sbloccate · ⭐ {n}/{n}': '{n}/{n} missions unlocked · ⭐ {n}/{n}', 'missioni sbloccate · ⭐': 'missions unlocked · ⭐', 'Nuovo nemico: {s}': 'New enemy: {s}', 'Nuovo nemico:': 'New enemy:',
    '🌊 {n} ondate': '🌊 {n} waves', 'ondate': 'waves', 'Stage raggiunto': 'Stage reached', 'Stage {n}': 'Stage {n}', 'Migliori partite': 'Best matches', 'Migliori partite (Storia)': 'Best matches (Story)',
    'Nessuna partita ancora.': 'No matches yet.', 'Nessuna partita': 'No matches',

    // ---------- battaglia
    'Ondata {n}/{n}': 'Wave {n}/{n}', 'Ondata': 'Wave', 'ARRIVA IL BOSS!': 'THE BOSS IS COMING!', 'Usa la tua Eco!': 'Use your Echo!', 'STAGE {n} SUPERATO!': 'STAGE {n} CLEARED!', 'SUPERATO!': 'CLEARED!',
    'STAGE {n} · BOSS!': 'STAGE {n} · BOSS!', '· BOSS!': '· BOSS!', '👑 BOSS': '👑 BOSS', '👑 RE CLESSIDRA': '👑 HOURGLASS KING', 'VITTORIA!': 'VICTORY!', '🎉 Vittoria!': '🎉 Victory!',
    '💫 Sconfitta…': '💫 Defeat…', 'PARATO!': 'BLOCKED!', 'RINASCITA!': 'REBORN!', '✨ Ondata superata!': '✨ Wave cleared!', '♾️ Fine corsa!': '♾️ Run over!', '⏸ Pausa': '⏸ Paused',
    '▶ Riprendi': '▶ Resume', 'Pausa (P)': 'Pause (P)', 'pausa': 'pause', 'muoviti ·': 'move ·', 'muoviti': 'move', 'fermo': 'still', '= spari ·': '= you shoot ·', 'Crea Eco': 'Create Echo',
    'Trascina per muoverti · lascia per sparare · 🌀 Eco': 'Drag to move · let go to shoot · 🌀 Echo', '🎯 Fermo: spari': '🎯 Still: shooting', '🏃 In movimento': '🏃 Moving',
    'Scegli un potenziamento': 'Pick an upgrade', '🎲 Cambia carte ·': '🎲 Reroll cards ·', '(tasti {n} · {n} · {n})': '(keys {n} · {n} · {n})', 'Bottino': 'Loot', '🎁 Bottino dai forzieri': '🎁 Loot from chests',
    '👆 Trascina il dito per muoverti': '👆 Drag your finger to move', '⌨️ Muoviti con WASD o le frecce': '⌨️ Move with WASD or the arrow keys',
    '🎯 Fermati per sparare! Spari da solo al nemico più vicino': '🎯 Stop to shoot! You fire automatically at the nearest enemy',
    '🌀 Tocca il pulsante 🌀 per creare la tua Eco': '🌀 Tap the 🌀 button to create your Echo', '🌀 Premi SPAZIO per creare la tua Eco': '🌀 Press SPACE to create your Echo',
    '✨ La tua Eco ripete i tuoi passi e spara per te. Sconfiggi tutti i nemici!': '✨ Your Echo replays your steps and shoots for you. Defeat all the enemies!',
    '🏅 Nuovo record!': '🏅 New record!', '📤 Sfida un amico': '📤 Challenge a friend', '📋 Copiato! Incollalo in chat o sui social': '📋 Copied! Paste it in a chat or on social media', '🏅 Record:': '🏅 Record:', 'primo record!': 'first record!', 'record precedente: {n}': 'previous record: {n}', 'record precedente:': 'previous record:',
    '⬆️ {s} sale al livello': '⬆️ {s} reaches level', '{s} sale al livello': '{s} reaches level', 'sale al livello': 'reaches level', '! +{n} punti abilità': '! +{n} skill points',
    'Livello {n}!': 'Level {n}!', 'Evviva! 🎉': 'Hooray! 🎉', '⭐ Pass +{n} XP': '⭐ Pass +{n} XP', 'Punteggio non inviato:': 'Score not sent:',
    // potenziamenti
    'Pugno Pepato': 'Spicy Punch', 'Grilletto Facile': 'Itchy Trigger', 'Scarpe Frizzanti': 'Fizzy Shoes', 'Merenda Magica': 'Magic Snack', 'Eco Rapida': 'Quick Echo', 'Eco Lunga': 'Long Echo',
    'Colpo Multiplo': 'Multi Shot', 'Perforazione': 'Piercing', 'Big Bang': 'Big Bang', 'Morso Vampiro': 'Vampire Bite', 'Occhio di Falco': 'Hawk Eye', 'Super Calamita': 'Super Magnet',
    'Bolla Protettiva': 'Protective Bubble', 'Amico Fedele': 'Loyal Friend', 'danno': 'damage', 'velocità': 'speed', 'forza': 'strength', 'colpo critico': 'critical hit', 'critico': 'crit',
    'Spari il {n}% più spesso': 'You shoot {n}% more often', 'Cura {n}% e +{n} vita max': 'Heal {n}% and +{n} max health', 'L\'Eco si ricarica {n}s prima': 'The Echo recharges {n}s sooner',
    'L\'Eco ricorda {n}s in più': 'The Echo remembers {n}s more', 'proiettile per colpo': 'projectile per shot', 'proiettili per colpo': 'projectiles per shot',
    'I colpi trapassano +{n} nemici': 'Shots pierce +{n} enemies', 'I colpi trapassano +{n} nemico': 'Shots pierce +{n} enemy', 'Esplosione dell\'Eco +{n}%': 'Echo blast +{n}%',
    'HP per ogni nemico sconfitto': 'HP for every enemy defeated', 'raggio di raccolta': 'pickup range', 'Para {n} colpi a ogni ondata': 'Blocks {n} hits every wave',
    'Para {n} colpo a ogni ondata': 'Blocks {n} hit every wave', 'Il tuo pet è +{n}% più forte': 'Your pet is +{n}% stronger', 'Nemici +{n}% più forti': 'Enemies +{n}% stronger',
    'comune': 'common', 'raro': 'rare', 'epico': 'epic', 'leggendario': 'legendary',
    'cadenza': 'fire rate', 'cura': 'heal', 'magnete': 'magnet', 'vampiro': 'vampire', 'pierce': 'pierce',

    // ---------- impostazioni / aiuto
    '⚙️ Impostazioni': '⚙️ Settings', '🔊 Suoni ed effetti': '🔊 Sounds and effects', '📳 Tremolio dello schermo': '📳 Screen shake', 'Come si gioca': 'How to play',
    '/frecce o trascina il dito per muoverti.': '/arrows or drag your finger to move.', 'Spari solo quando sei fermo': 'You only shoot when standing still', ', al nemico più vicino.': ', at the nearest enemy.',
    ': ripete i tuoi ultimi passi e spara anche mentre ti muovi. Tocca i': ': it replays your last steps and shoots even while you move. Tap the', 'forzieri': 'chests', 'per aprirli!': 'to open them!',
    '👤 Gestisci account': '👤 Manage account', 'Modalità offline: i progressi sono salvati solo su questo dispositivo.': 'Offline mode: progress is saved on this device only.',
    '♻️ Cancella tutti i progressi': '♻️ Delete all progress', '♻️ Sicuro?': '♻️ Are you sure?', 'Cancello tutti i tuoi progressi e ricomincio da capo?': 'Delete all your progress and start over?',
    'Sì, cancella': 'Yes, delete', '🔊 Audio on': '🔊 Sound on', '🔇 Audio off': '🔇 Sound off', '🌐 Lingua': '🌐 Language',

    // ---------- eroi
    '🧙 I tuoi Eroi': '🧙 Your Heroes', '{n} classi diverse: ogni': '{n} different classes: every', 'è un Guerriero, Mago, Arciere, Ninja, Paladino o Alchimista.': 'is a Warrior, Mage, Archer, Ninja, Paladin or Alchemist.',
    'Nuovo eroe': 'New hero', 'Equipaggia': 'Equip', 'Indossa': 'Wear', '✔ Indossato': '✔ Worn', 'Togli': 'Remove', 'cambia eroe →': 'change hero →', '✏️ Rinomina': '✏️ Rename', '✏️ Nuovo nome': '✏️ New name',
    'Eroe attivo cambiato!': 'Active hero changed!', 'Eroe eliminato': 'Hero deleted', 'Il nome deve avere almeno {n} caratteri': 'The name must be at least {n} characters long', 'Nome troppo corto': 'Name too short',
    '🌟 Punti abilità:': '🌟 Skill points:', 'Ottieni {n} punti a ogni livello.': 'You get {n} points every level.', 'Usa i punti': 'Spend points', 'Attacco': 'Attack', 'Vita': 'Health', 'Velocità': 'Speed', 'Cadenza': 'Fire rate',
    'EXP {n}/{n}': 'EXP {n}/{n}', 'Arma': 'Weapon', 'Armatura': 'Armor', 'Elmo': 'Helmet', 'Accessorio': 'Accessory', 'scorta {n}': 'stock {n}', 'scorta': 'stock', 'Nessun oggetto qui.': 'No items here.',
    'Nessun oggetto di questo tipo qui.': 'No items of this type here.', 'Confronto con:': 'Compared with:', '(equipaggiato)': '(equipped)', 'Nessun potenziamento ancora': 'No upgrades yet',
    '⬆️ Potenzia → ★{n} ·': '⬆️ Upgrade → ★{n} ·', 'Potenzia': 'Upgrade', '🔥 Fondi una copia → ★{n} ·': '🔥 Merge a copy → ★{n} ·', 'Fondi una copia': 'Merge a copy',
    'Ogni livello aumenta i bonus del {n}%. Con le monete arrivi a ★{n}; per andare oltre (fino a ★{n})': 'Each level raises the bonuses by {n}%. With coins you can reach ★{n}; to go further (up to ★{n})',
    'fondi le copie doppie': 'merge duplicate copies', ': comprale nel negozio o trovale nei forzieri.': ': buy them in the shop or find them in chests.', 'Ti serve un\'altra copia di questo oggetto.': 'You need another copy of this item.',
    '{s} potenziato a ★{n}!': '{s} upgraded to ★{n}!', 'potenziato a ★': 'upgraded to ★', '🔥 Fusione riuscita! {s} ora è ★{n}': '🔥 Merge complete! {s} is now ★{n}', '🔥 Fusione riuscita!': '🔥 Merge complete!', 'ora è ★': 'is now ★',
    'Livello massimo ★{n}!': 'Max level ★{n}!', 'Livello massimo!': 'Max level!', '×{n} copia': '×{n} copy', '×{n} copie': '×{n} copies', '+{n} copia': '+{n} copy',
    '✦ Forza: +{n}% danno per punto. 🍀 +{n}% monete': '✦ Strength: +{n}% damage per point. 🍀 +{n}% coins', '✦ Mana: +{n}% danno per punto. 🎯 +{n}% critico · 🍀 +{n}% monete': '✦ Mana: +{n}% damage per point. 🎯 +{n}% crit · 🍀 +{n}% coins',
    '✦ Precisione: +{n}% critico per punto. 🌀 Eco -{n}s': '✦ Precision: +{n}% crit per point. 🌀 Echo -{n}s', 'Eco -{n}s': 'Echo -{n}s', 'Eco -': 'Echo -',
    '🧲 raccogli da lontano': '🧲 pick up from afar', 'raccogli da lontano': 'pick up from afar', 'HP/s': 'HP/s',
    // classi
    'Guerriero': 'Warrior', 'Mago': 'Mage', 'Arciere': 'Archer', 'Ninja': 'Ninja', 'Paladino': 'Paladin', 'Alchimista': 'Alchemist',
    'Forza': 'Strength', 'Mana': 'Mana', 'Precisione': 'Precision', 'Agilità': 'Agility', 'Fede': 'Faith', 'Alchimia': 'Alchemy',
    'mana': 'mana', 'precisione': 'precision', 'agilita': 'agility', 'fede': 'faith', 'alchimia': 'alchemy',
    'Tanta vita. Asce rotanti che trapassano i nemici.': 'Lots of health. Spinning axes that pierce enemies.', 'Sfere magiche che inseguono i nemici.': 'Magic orbs that chase enemies.',
    'Frecce a raffica e colpi critici.': 'Rapid-fire arrows and critical hits.', 'Velocissimo. Shuriken che rimbalzano tra i nemici.': 'Super fast. Shuriken that bounce between enemies.',
    'Martello sacro che respinge. Si cura da solo.': 'Holy hammer that knocks back. Heals himself.', 'Lancia pozioni che esplodono ad area.': 'Throws potions that explode in an area.',
    '+{n}% danno per punto': '+{n}% damage per point', '+{n}% critico per punto': '+{n}% crit per point', '+{n} rimbalzo ogni {n} punti': '+{n} bounce every {n} points',
    '+{n} HP/s per punto': '+{n} HP/s per point', '+area e danno delle esplosioni': '+explosion area and damage', 'Asce che perforano.': 'Piercing axes.', 'Sfere a ricerca.': 'Homing orbs.',
    'Frecce e critici.': 'Arrows and crits.', 'Shuriken che rimbalzano.': 'Bouncing shuriken.', 'Martello sacro e rigenerazione.': 'Holy hammer and regeneration.', 'Pozioni esplosive ad area.': 'Explosive area potions.',

    // ---------- negozio
    '🛒 Negozio': '🛒 Shop', 'Gli oggetti vanno nell\'inventario di': 'Items go into the inventory of', '. Hai': '. You have', 'Hai comprato': 'You bought', '! Equipaggiato ✔': '! Equipped ✔',
    '! Indossato da {s} ✨': '! Worn by {s} ✨', '! Indossato da': '! Worn by', 'Monete insufficienti': 'Not enough coins', 'Ti mancano': 'You still need', '. Gioca qualche missione!': '. Play a few missions!',
    'Gestito da {s} — “{s}”': 'Run by {s} — “{s}”', 'Gestito da': 'Run by', '🎩 Guardaroba': '🎩 Wardrobe', 'Guardaroba di Madame Glitter': 'Madame Glitter\'s Wardrobe',
    'Cappelli, scie e aure: puro stile, zero statistiche! Gli oggetti più rari si sbloccano col': 'Hats, trails and auras: pure style, zero stats! The rarest items unlock with the',
    'cappello · {n} monete': 'hat · {n} coins', 'scia · {n} monete': 'trail · {n} coins', 'aura · {n} monete': 'aura · {n} coins', 'cappello · solo Pass': 'hat · Pass only',
    'scia · solo Pass': 'trail · Pass only', 'aura · solo Pass': 'aura · Pass only', 'cappello': 'hat', 'scia': 'trail', 'aura': 'aura', 'solo Pass': 'Pass only',
    '🧾 I miei acquisti': '🧾 My purchases', 'Nessun acquisto ancora.': 'No purchases yet.', 'Vai al negozio →': 'Go to the shop →',
    'Ne trovi nel': 'Find them in the', 'o cerca i forzieri in battaglia!': 'or look for chests in battle!', 'Con l\'Eco': 'With the Echo', 'e nel': 'and in the', '🎁 Bottino': '🎁 Loot',

    // ---------- pet
    '🐾 Pet': '🐾 Pets', '🏠 I tuoi pet ({n})': '🏠 Your pets ({n})', 'Nessun pet': 'No pets', 'Nessun compagno': 'No companion', '🥚 Uova': '🥚 Eggs',
    'Compra un uovo e fai nascere un amico!': 'Buy an egg and hatch a friend!', 'Compra il tuo primo uovo qui accanto!': 'Buy your first egg right here!',
    'Compra un uovo, fallo schiudere e porta in battaglia un amico che ti aiuta! I pet salgono di livello giocando.': 'Buy an egg, hatch it and take a friend into battle to help you! Pets level up as you play.',
    'Più l\'uovo è raro, più è facile trovare pet epici e leggendari.': 'The rarer the egg, the easier it is to get epic and legendary pets.', 'Tocca l\'uovo per farlo schiudere!': 'Tap the egg to hatch it!',
    'È nato un nuovo amico!': 'A new friend is born!', 'Doppione! Ottieni una copia per farlo evolvere': 'Duplicate! You get a copy to evolve it', 'riceve': 'gets',
    '(ora ne ha {n}) e +{n} exp. Vai nella pagina Pet per farlo': '(now has {n}) and +{n} exp. Go to the Pets page to make it', 'evolvere': 'evolve',
    'Compagno scelto per la battaglia! 🐾': 'Companion chosen for battle! 🐾', '📖 Collezione {n}/{n}': '📖 Collection {n}/{n}', '📖 Collezione': '📖 Collection',
    'Evoluzione:': 'Evolution:', 'Evoluzione massima! 👑': 'Max evolution! 👑', '🌟 Evolvi → ★{n}': '🌟 Evolve → ★{n}', 'Evolvi': 'Evolve', '{n} copia +': '{n} copy +',
    'per stella · copie:': 'per star · copies:', 'Le copie arrivano quando da un uovo nasce un pet che hai già.': 'Copies come when an egg hatches a pet you already have.',
    '🌟 {s} si è evoluto: ★{n}! Ora è più forte.': '🌟 {s} evolved: ★{n}! Now it\'s stronger.', 'si è evoluto: ★': 'evolved: ★', '! Ora è più forte.': '! Now it\'s stronger.',
    'Graffio: {n}% del tuo attacco': 'Scratch: {n}% of your attack', 'Gelo: rallenta i nemici ({n}% attacco)': 'Frost: slows enemies ({n}% attack)', 'Gelo: rallenta i nemici (': 'Frost: slows enemies (',
    '% attacco)': '% attack)', '% del tuo attacco': '% of your attack', 'Palle di fuoco a ricerca': 'Homing fireballs', 'Raccoglie monete e gemme per te': 'Collects coins and gems for you',
    'Bolla ogni {n}s': 'Bubble every {n}s', 'Bolla ogni': 'Bubble every', 'Fulmine a catena su {n} nemici ({n}% attacco)': 'Chain lightning on {n} enemies ({n}% attack)', 'Fulmine a catena su {n} nemici (': 'Chain lightning on {n} enemies (',
    'Rinasci una volta + fuoco': 'Revive once + fire', 'HP/s e +{n}% danno': 'HP/s and +{n}% damage', 'esperienza': 'experience', 'più forte': 'stronger', 'più forti': 'stronger', 'più spesso': 'more often', 'di vita': 'health',
    'Specie': 'Species', 'Cucciolo': 'Puppy', 'Gatto': 'Cat', 'Coniglietto': 'Bunny', 'Slime': 'Slime', 'Volpe': 'Fox', 'Gufo': 'Owl', 'Panda': 'Panda', 'Draghetto': 'Dragonling', 'Unicorno': 'Unicorn',
    'Fenice': 'Phoenix', 'Pinguino': 'Penguin', 'Ranocchio': 'Frog', 'Criceto': 'Hamster', 'Pulcino': 'Chick', 'Orsetto': 'Bear Cub', 'Riccio': 'Hedgehog', 'Ape': 'Bee', 'Polpo': 'Octopus',
    'Koala': 'Koala', 'Lupetto': 'Wolf Pup', 'Axolotl': 'Axolotl', 'Capibara': 'Capybara', 'Tartaruga': 'Turtle', 'Fantasmino': 'Ghostie', 'Leoncino': 'Lion Cub', 'Robottino': 'Robot',
    'Drago': 'Dragon', 'Draghi': 'Dragons',

    // ---------- pass / sfide
    '⭐ Pass battaglia': '⭐ Battle Pass', 'Pass XP {n}/{n}': 'Pass XP {n}/{n}', 'XP {n}/{n}': 'XP {n}/{n}', '{n}/{n} fatte': '{n}/{n} done', '/{n} fatte': '/{n} done',
    '{n} livelli di ricompense: monete, oggetti, uova e cosmetici esclusivi. Guadagni XP giocando e completando le missioni giornaliere.': '{n} reward levels: coins, items, eggs and exclusive cosmetics. Earn XP by playing and completing daily missions.',
    'XP totale: {n}': 'Total XP: {n}', 'XP totale:': 'Total XP:', '{n} XP al livello {n}': '{n} XP to level {n}', '🎁 Riscatta tutto ({n})': '🎁 Claim all ({n})', '🎁 Riscatta tutto (': '🎁 Claim all (',
    'Riscattate {n} ricompense! 🎁': 'Claimed {n} rewards! 🎁', 'ricompense! 🎁': 'rewards! 🎁', 'Ricompensa livello {n} riscattata! 🎁': 'Level {n} reward claimed! 🎁', 'Ricompensa livello': 'Reward for level', 'riscattata! 🎁': 'claimed! 🎁',
    '⭐ Pass livello': '⭐ Pass level', '! Riscatta le ricompense': '! Claim your rewards', 'Ricompense del pass già riscattate.': 'Pass rewards already claimed.', 'Prendi': 'Claim',
    '📅 Missioni giornaliere': '📅 Daily missions', '⏱ nuove tra {n}h {n}m': '⏱ new ones in {n}h {n}m', 'nuove tra {n}h {n}m': 'new ones in {n}h {n}m', 'nuove tra': 'new ones in',
    'Sfida completata!': 'Challenge complete!', '{n}/{n} missioni': '{n}/{n} missions',
    'Sconfiggi {n} nemici con l\'Eco': 'Defeat {n} enemies with the Echo', 'Usa l\'Eco {n} volte': 'Use the Echo {n} times', 'Raccogli {n} monete in battaglia': 'Collect {n} coins in battle',
    'Apri {n} forzieri': 'Open {n} chests', 'Vinci {n} missioni': 'Win {n} missions', 'Gioca {n} partite': 'Play {n} matches', 'Ottieni {n} stelle': 'Earn {n} stars',
    'Raggiungi lo stage {n} in modalità Infinita': 'Reach stage {n} in Endless mode', 'Sconfiggi {n} nemici élite': 'Defeat {n} elite enemies',

    // ---------- obiettivi delle missioni
    'Completa tutte le ondate': 'Clear all waves', 'Raccogli {n} monete': 'Collect {n} coins', 'Sconfiggi {n} nemici': 'Defeat {n} enemies', 'Finisci con almeno il {n}% di vita': 'Finish with at least {n}% health',
    'Finisci con almeno il': 'Finish with at least', 'Sconfiggi {n} nemici con la tua Eco': 'Defeat {n} enemies with your Echo', 'nemici con la tua Eco': 'enemies with your Echo', 'Vinci in meno di {n} secondi': 'Win in under {n} seconds',
    'Raggiungi lo stage {n}': 'Reach stage {n}', 'Sconfiggi il {s}': 'Defeat the {s}', 'Sconfiggi il': 'Defeat the', 'Sconfiggi {n} {s}': 'Defeat {n} {s}',
    'Sconfiggi {n} Golem di Marzapane': 'Defeat {n} Marzipan Golems', 'Sconfiggi {n} Golem di Cioccolato': 'Defeat {n} Chocolate Golems',

    // ---------- gilde / classifica
    '🛡️ Gilde': '🛡️ Guilds', 'I membri di una gilda ricevono': 'Guild members get', 'a fine partita.': 'at the end of each match.', 'Unisciti a una gilda: i membri ricevono': 'Join a guild: members get',
    'a fine partita. Il punteggio della gilda è la somma dei record dei membri. Massimo {n} membri.': 'at the end of each match. The guild score is the sum of its members\' records. Max {n} members.',
    'a fine partita. Massimo {n} membri.': 'at the end of each match. Max {n} members.', 'Bonus gilda +{n}% monete 🛡️': 'Guild bonus +{n}% coins 🛡️', '🛡️ Fonda una gilda': '🛡️ Found a guild', 'Fonda una gilda': 'Found a guild',
    'Fonda ·': 'Found ·', 'Unisciti!': 'Join!', 'unisciti!': 'join!', 'unisciti': 'join', 'Lascia gilda': 'Leave guild', 'Lasciare la gilda?': 'Leave the guild?', 'Hai lasciato la gilda': 'You left the guild',
    'Nessuna gilda ancora: fonda la prima!': 'No guilds yet: found the first one!', 'Nessuna gilda —': 'No guild —', 'Senza gilda': 'No guild', 'senza gilda': 'no guild', 'Gilda non trovata': 'Guild not found',
    'Gilda non trovata.': 'Guild not found.', '← tutte le gilde': '← all guilds', 'LA TUA GILDA': 'YOUR GUILD', '👥 Membri': '👥 Members', 'Nessun membro': 'No members', '👑 capo': '👑 leader', '👑 capo ·': '👑 leader ·',
    'membro ·': 'member ·', 'Benvenuto nei {s}!': 'Welcome to the {s}!', 'Benvenuto nei': 'Welcome to the', 'Esiste già una gilda con questo nome': 'A guild with this name already exists',
    'Esiste già una gilda con questo nome.': 'A guild with this name already exists.', 'Sei già in una gilda.': 'You are already in a guild.', 'Questa gilda è piena ({n} membri).': 'This guild is full ({n} members).',
    '🏆 Classifica': '🏆 Leaderboard', '🏆 Classifica mondiale': '🏆 World leaderboard', 'Top giocatori': 'Top players', 'Top {n}': 'Top {n}', 'I migliori punteggi di tutti i giocatori.': 'The best scores of all players.',
    'I migliori record di tutti i giocatori.': 'The best records of all players.', 'I migliori record di tutti i giocatori. Si aggiorna a ogni partita.': 'The best records of all players. Updated after every match.',
    'Ancora nessun giocatore in classifica.': 'No players on the leaderboard yet.', 'Nessun record ancora: gioca e conquista il primo posto!': 'No records yet: play and grab first place!', 'mondiale': 'world',
    '♾️ Stage {n} · record {n} · {n}s': '♾️ Stage {n} · best {n} · {n}s', '♾️ Stage': '♾️ Stage',
    'Le': 'The', 'mondiali sono riservate ai giocatori con un account.': 'are only for players with an account.', 'sono riservate ai giocatori con un account.': 'are only for players with an account.',

    // ---------- cerca
    '🔍 Cerca': '🔍 Search', 'Prova: drago, slime, ninja, corona…': 'Try: dragon, slime, ninja, crown…', '😶 Nessun risultato per “': '😶 No results for “', '😶 Nessun risultato per “”': '😶 No results for “”',
    'Eroi, giocatori, oggetti, pet, cosmetici, missioni, gilde e nemici.': 'Heroes, players, items, pets, cosmetics, missions, guilds and enemies.',

    // ---------- accesso / account
    'Accedi': 'Log in', 'Registrati': 'Sign up', 'Accedi con email': 'Log in with email', '✉️ Accesso con email': '✉️ Email login', 'Accedi con il telefono': 'Log in with your phone',
    '📱 Accesso con il telefono': '📱 Phone login', 'Continua con Google': 'Continue with Google', 'Collega Google': 'Link Google', 'Gioca come ospite': 'Play as guest', 'Usa email e password': 'Use email and password',
    'Usa il telefono': 'Use your phone', 'Crea account': 'Create account', '🚀 Crea il mio account': '🚀 Create my account', '🚀 Crea il tuo account': '🚀 Create your account', 'Password dimenticata?': 'Forgot your password?',
    'nome@esempio.it': 'name@example.com', 'la tua password': 'your password', 'scegli una password': 'choose a password', 'nuova password': 'new password', 'scrivila di nuovo': 'type it again',
    'Continuando accetti i': 'By continuing you accept the', 'e l\'': 'and the ', 'È gratis e': 'It\'s free and', 'conservi tutti i progressi': 'you keep all your progress', '. In più sblocchi': '. Plus you unlock',
    'e puoi giocare da altri dispositivi.': 'and you can play on other devices.', 'Gli ospiti possono giocare subito, ma': 'Guests can play right away, but',
    'non possono entrare nelle gilde né nelle classifiche': 'can\'t join guilds or leaderboards', '. Potrai creare un account dopo, senza perdere i progressi.': '. You can create an account later without losing your progress.',
    'Crea un account gratuito in pochi secondi: tieni tutti i progressi, le monete, gli eroi e i pet.': 'Create a free account in seconds: keep all your progress, coins, heroes and pets.',
    'Crea un account per salvare per sempre i progressi e sbloccare gilde e classifiche.': 'Create an account to save your progress forever and unlock guilds and leaderboards.',
    'Sei un ospite': 'You are a guest', 'Stai giocando come ospite.': 'You are playing as a guest.', '🔒 account': '🔒 account', 'Account · ospite: crea un account': 'Account · guest: create an account',
    'ospite: crea un account': 'guest: create an account', 'Account · salvataggio…': 'Account · saving…', 'Account · salvato nel cloud': 'Account · saved to the cloud', 'Account ·': 'Account ·',
    '☁️ Salvato nel cloud': '☁️ Saved to the cloud', 'salvato nel cloud': 'saved to the cloud', 'salvataggio…': 'saving…', '⏳ Salvataggio…': '⏳ Saving…', 'salvataggio non riuscito': 'save failed',
    '⚠️ Salvataggio non riuscito, riprovo': '⚠️ Save failed, retrying', 'Salvataggio cloud non riuscito': 'Cloud save failed', 'Salvataggio fallito': 'Save failed', 'Cloud non disponibile': 'Cloud unavailable', 'Cloud offline': 'Cloud offline',
    '📴 Offline: salverò appena torna la connessione': '📴 Offline: I\'ll save as soon as the connection is back', '🔄 Progressi aggiornati da un altro dispositivo': '🔄 Progress updated from another device',
    '🔄 Nuova versione pronta: si aggiornerà alla fine della partita': '🔄 New version ready: it will update at the end of the match',
    '· accesso con': '· signed in with', 'I tuoi progressi restano salvati nel cloud.': 'Your progress stays saved in the cloud.', '🚪 Esci': '🚪 Log out', '🚪 Uscire?': '🚪 Log out?',
    'Attenzione:': 'Warning:', 'sei un ospite. Se esci': 'you are a guest. If you log out you', 'perdi per sempre': 'lose forever',
    'i progressi, perché non potrai più rientrare in questo profilo. Crea prima un account!': 'your progress, because you won\'t be able to get back into this profile. Create an account first!',
    '🗑️ Elimina account': '🗑️ Delete account', '🗑️ Eliminare l\'account?': '🗑️ Delete the account?', 'Verranno cancellati': 'This will delete,',
    'profilo, progressi, punteggi e iscrizione alla gilda.': 'your profile, progress, scores and guild membership.', 'Per confermare scrivi': 'To confirm, type', 'Elimina definitivamente': 'Delete permanently',
    'Scrivi ELIMINA per confermare': 'Type ELIMINA to confirm', 'Account eliminato. Ciao! 👋': 'Account deleted. Bye! 👋', 'Account creato!': 'Account created!',
    '🎉 Account creato! Ora puoi entrare nelle gilde e nelle classifiche.': '🎉 Account created! You can now join guilds and leaderboards.',
    'Ti mandiamo un SMS con un codice di {n} cifre.': 'We\'ll text you a {n}-digit code.', 'Invia codice': 'Send code', 'Codice ricevuto': 'Code received', 'SMS inviato!': 'Text sent!',
    'Il codice ha {n} cifre': 'The code has {n} digits', 'Numero non valido': 'Invalid number', 'Telefono collegato: ora hai un account completo! 🎉': 'Phone linked: you now have a full account! 🎉',
    'Email non valida': 'Invalid email', 'Scrivi prima la tua email': 'Type your email first', 'Email inviata!': 'Email sent!', 'Email di conferma inviata!': 'Confirmation email sent!', 'Email di recupero inviata!': 'Recovery email sent!',
    '📬 Ti abbiamo mandato un’email: controlla anche lo': '📬 We sent you an email: check the', 'spam': 'spam', 'e clicca il pulsante': 'folder too and click the button', '«Conferma ed entra»': '«Confirm & play»',
    '. Entrerai direttamente nel gioco.': '. You\'ll go straight into the game.', '📬 Controlla la posta (anche lo': '📬 Check your inbox (and', ') e clicca il link di conferma: poi il tuo account sarà completo.': ') and click the confirmation link: then your account will be complete.',
    '📬 Email di conferma inviata di nuovo: controlla anche lo spam.': '📬 Confirmation email sent again: check your spam folder too.', '📨 Non è arrivata? Invia di nuovo l’email di conferma': '📨 Didn\'t get it? Send the confirmation email again',
    '📬 Se l’email è registrata riceverai un link per scegliere una nuova password (controlla anche lo spam).': '📬 If the email is registered you\'ll get a link to choose a new password (check your spam folder too).',
    '⛔ Email esaurite: riprova tra': '⛔ No emails left: try again in', 'Email esaurite per ora: riprova tra': 'No emails left for now: try again in', 'Per sicurezza aspetta': 'For security, wait', 'prima di chiedere un\'altra email.': 'before asking for another email.',
    'Servono per la conferma della registrazione e il recupero della password. Accedere con email e password non ne consuma.': 'They are used to confirm sign-ups and recover passwords. Logging in with email and password doesn\'t use any.',
    '✅ Email confermata! Benvenuto in ECHOES': '✅ Email confirmed! Welcome to ECHOES', '✅ Sei già dentro: il link era già stato usato.': '✅ You\'re already in: the link had already been used.',
    '🎉 Email confermata: il tuo account è completo! Ora puoi entrare nelle gilde e nelle classifiche.': '🎉 Email confirmed: your account is complete! You can now join guilds and leaderboards.',
    'Il link è scaduto o è già stato usato.': 'The link has expired or has already been used.', 'Link non valido.': 'Invalid link.', 'Accedi con email e password, oppure chiedi una nuova email.': 'Log in with email and password, or ask for a new email.',
    '{s} Accedi con email e password, oppure chiedi una nuova email.': '{s} Log in with email and password, or ask for a new email.',
    'Questo nome è già usato da un altro giocatore.': 'This name is already used by another player.', 'Nome già usato da un altro giocatore': 'Name already used by another player',
    'Nome non valido: {n}-{n} caratteri, solo lettere, numeri, _ . -': 'Invalid name: {n}-{n} characters, only letters, numbers, _ . -', 'username': 'username',
    // password
    '🔑 Nuova password': '🔑 New password', 'Nuova password': 'New password', 'Scegli la nuova password del tuo account e scrivila due volte.': 'Choose your account\'s new password and type it twice.',
    'Ripeti la nuova password': 'Repeat the new password', 'Mostra le password': 'Show passwords', 'Salva la nuova password': 'Save the new password', 'Almeno {n} caratteri': 'At least {n} characters',
    'Almeno una lettera': 'At least one letter', 'Almeno un numero': 'At least one number', '✓ Le due password coincidono': '✓ The passwords match', '✗ Le due password non coincidono': '✗ The passwords don\'t match',
    'Le due password non coincidono': 'The passwords don\'t match', 'La password non rispetta i requisiti': 'The password doesn\'t meet the requirements',
    'La password deve avere almeno {n} caratteri, una lettera e un numero': 'The password needs at least {n} characters, a letter and a number', 'La password deve avere almeno {n} caratteri.': 'The password must be at least {n} characters long.',
    '🔑 Password aggiornata! La prossima volta accedi con la nuova password.': '🔑 Password updated! Next time log in with the new password.',
    // errori del server
    'Email o password sbagliate.': 'Wrong email or password.', 'Devi prima confermare l\'email: controlla la posta (anche lo spam).': 'You need to confirm your email first: check your inbox (and spam).',
    'Esiste già un account con questa email: prova ad accedere.': 'An account with this email already exists: try logging in.', 'Registrazione con telefono non attiva.': 'Phone sign-up is not enabled.',
    'Il gioco come ospite non è attivo su questo server.': 'Guest play is not enabled on this server.', 'Codice sbagliato o scaduto.': 'Wrong or expired code.',
    'Il server non è riuscito a inviare l\'email di conferma (problema nelle impostazioni SMTP). Riprova più tardi o accedi con Google.': 'The server couldn\'t send the confirmation email (SMTP settings problem). Try again later or log in with Google.',
    'Il server non è riuscito a inviare l\'email di recupero. Riprova più tardi.': 'The server couldn\'t send the recovery email. Try again later.', 'Troppe email inviate: riprova tra qualche minuto.': 'Too many emails sent: try again in a few minutes.',
    'Per sicurezza aspetta qualche secondo prima di riprovare.': 'For security, wait a few seconds before trying again.', 'L\'accesso con telefono non è configurato sul server.': 'Phone login is not set up on the server.',
    'Questo account Google è già collegato a un altro giocatore.': 'This Google account is already linked to another player.', 'Il collegamento dell\'account non è attivo sul server (Enable manual linking).': 'Account linking is not enabled on the server (Enable manual linking).',
    'Gli ospiti non possono usare questa funzione: crea un account gratuito!': 'Guests can\'t use this feature: create a free account!', 'Aspetta qualche secondo.': 'Wait a few seconds.', 'Nessuna connessione a internet.': 'No internet connection.',
    'Per sicurezza aspetta {s} prima di chiedere un\'altra email.': 'For security, wait {s} before asking for another email.', '{n} minuti': '{n} minutes', '{n} minuto': '{n} minute', '{n} secondi': '{n} seconds', '{n} min': '{n} min',

    // ---------- negozi
    '👵 Bottega di Nonna Clessidra': '👵 Granny Hourglass\'s Shop', 'Bottega di Nonna Clessidra': 'Granny Hourglass\'s Shop', 'Nonna Clessidra': 'Granny Hourglass', 'Prezzi onesti e biscotti gratis.': 'Honest prices and free cookies.',
    'Forgia del Drago': 'Dragon Forge', 'Mastro Fumo': 'Master Smoke', 'Armi e armature forgiate nel fuoco di drago.': 'Weapons and armor forged in dragon fire.', 'Mercato di Mezzanotte': 'Midnight Market',
    'Il Mercante Velato': 'The Veiled Merchant', 'Rarità che spuntano solo al buio.': 'Rarities that only show up in the dark.',
    // ---------- oggetti
    'Spada di Legno': 'Wooden Sword', 'Sa di pino. Fa male lo stesso.': 'Smells like pine. Still hurts.', 'Pugnale Rapido': 'Swift Dagger', 'Piccolo, leggero, velocissimo.': 'Small, light, super fast.',
    'Arco Elfico': 'Elven Bow', 'Leggero come una piuma.': 'Light as a feather.', 'Ascia Vichinga': 'Viking Axe', 'Pesante, rumorosa, efficace.': 'Heavy, loud, effective.', 'Bacchetta Stellare': 'Star Wand',
    'Lascia glitter ovunque.': 'Leaves glitter everywhere.', 'Katana Lunare': 'Moon Katana', 'Taglia anche la luce della luna.': 'It even cuts moonlight.', 'Martello del Tuono': 'Thunder Hammer', 'BOOM. Solo BOOM.': 'BOOM. Just BOOM.',
    'Arco della Fenice': 'Phoenix Bow', 'Le frecce sanno di fuoco.': 'The arrows smell of fire.', 'Corazza di Cuoio': 'Leather Armor', 'Comoda e profumata di cuoio.': 'Comfy and smells of leather.', 'Scudo di Latta': 'Tin Shield',
    'Ex coperchio di pentola.': 'Formerly a pot lid.', 'Cotta di Maglia': 'Chainmail', 'Tintinna quando corri.': 'Jingles when you run.', 'Mantello d\'Ombra': 'Shadow Cloak', 'Ti rende un po\' più sfuggente.': 'Makes you a bit harder to catch.',
    'Corazza di Drago': 'Dragon Armor', 'Squame vere. Si ripara da sola.': 'Real scales. Repairs itself.', 'Armatura Celeste': 'Celestial Armor', 'Forgiata tra le nuvole.': 'Forged among the clouds.',
    'Cappuccio da Ladro': 'Thief\'s Hood', 'Nessuno ti nota. Quasi.': 'Nobody notices you. Almost.', 'Elmo di Ferro': 'Iron Helmet', 'Con pennacchio d\'ordinanza.': 'With a regulation plume.', 'Elmo Alato': 'Winged Helmet',
    'Le ali sbattono quando sei felice.': 'The wings flap when you\'re happy.', 'Corona del Re': 'King\'s Crown', 'Rubata al Re Clessidra in persona.': 'Stolen from the Hourglass King himself.', 'Amuleto Fortunato': 'Lucky Amulet',
    'Quadrifoglio garantito.': 'Four-leaf clover guaranteed.', 'Stivali Razzo': 'Rocket Boots', 'Attenzione agli spigoli.': 'Mind the corners.', 'Calamita d\'Oro': 'Golden Magnet', 'Le monete ti adorano.': 'Coins adore you.',
    'Anello di Rubino': 'Ruby Ring', 'Brilla quando colpisci forte.': 'Shines when you hit hard.', 'Clessidra Tascabile': 'Pocket Hourglass', 'Sabbia che scende all\'insù.': 'Sand that falls upward.', 'Anello del Tempo': 'Ring of Time',
    'Il tempo scorre più lento... per gli altri.': 'Time runs slower... for everyone else.', 'Piuma della Fenice': 'Phoenix Feather', 'Calda al tatto.': 'Warm to the touch.',
    // ---------- missioni
    'Il Prato dei Primi Passi': 'First Steps Meadow', 'Gli slime hanno invaso il prato. Impara: fermati per sparare, muoviti e lascia combattere la tua Eco!': 'Slimes have invaded the meadow. Learn: stop to shoot, move, and let your Echo fight!',
    'La Caverna dei Pipistrelli': 'Bat Cave', 'Svolazzi impazziti ovunque. Non farti accerchiare.': 'Crazy flapping everywhere. Don\'t get surrounded.', 'Il Forno del Golem': 'Golem\'s Oven',
    'I golem di marzapane sono lenti... ma picchiano duro.': 'Marzipan golems are slow... but they hit hard.', 'Il Cimitero Smemorato': 'Forgetful Graveyard', 'Spettri che appaiono e scompaiono. Fidati della tua Eco.': 'Specters that appear and vanish. Trust your Echo.',
    'La Foresta dei Funghi': 'Mushroom Forest', 'I funghi sparano spore. Muoviti sempre!': 'Mushrooms shoot spores. Keep moving!', 'La Torre del Re Clessidra': 'Hourglass King\'s Tower',
    'Il boss finale controlla il tempo. Usa il passato contro di lui!': 'The final boss controls time. Use the past against him!', 'La Spiaggia dei Granchi': 'Crab Beach', 'Sabbia, sole e funghi che sparano dalle dune.': 'Sand, sun and mushrooms shooting from the dunes.',
    'Il Vulcano Pepato': 'Peppery Volcano', 'Gli slime qui sono fatti di lava. Scotta!': 'The slimes here are made of lava. Hot!', 'Il Ghiacciaio Brrr': 'Brrr Glacier', 'Pipistrelli glaciali velocissimi tra il ghiaccio.': 'Super-fast frost bats among the ice.',
    'La Palude Gommosa': 'Gummy Swamp', 'Funghi velenosi nascosti tra le canne.': 'Poison mushrooms hiding in the reeds.', 'La Biblioteca Infestata': 'Haunted Library', 'Spettri reali che leggono... e mordono.': 'Royal specters that read... and bite.',
    'Il Ritorno del Re': 'The King Returns', 'Il Re Clessidra è tornato, più arrabbiato di prima!': 'The Hourglass King is back, angrier than ever!', 'Il Luna Park Stregato': 'Haunted Fun Fair', 'Giostre infestate e zucchero filato maledetto.': 'Haunted rides and cursed cotton candy.',
    'Il Deserto delle Clessidre': 'Hourglass Desert', 'Golem di cioccolato che non si sciolgono mai.': 'Chocolate golems that never melt.', 'Le Nuvole di Zucchero': 'Sugar Clouds', 'Combatti tra le nuvole, attento a non cadere!': 'Fight among the clouds, careful not to fall!',
    'Il Laboratorio Pazzo': 'Crazy Lab', 'Esperimenti scappati dalle provette.': 'Experiments that escaped from the test tubes.', 'Il Castello di Cioccolato': 'Chocolate Castle', 'L\'ultima difesa prima dell\'Abisso.': 'The last defense before the Abyss.',
    'L\'Abisso del Tempo': 'Abyss of Time', 'Il Re Clessidra Oscuro ti aspetta. Finale epico!': 'The Dark Hourglass King awaits. Epic finale!',
    // ---------- nemici
    'Slime Gommoso': 'Gummy Slime', 'Pipistrello Pazzo': 'Crazy Bat', 'Golem di Marzapane': 'Marzipan Golem', 'Spettro Sbadato': 'Clumsy Specter', 'Fungo Cannoniere': 'Cannon Mushroom', 'Re Clessidra': 'Hourglass King',
    'Slime di Lava': 'Lava Slime', 'Pipistrello Glaciale': 'Frost Bat', 'Golem di Cioccolato': 'Chocolate Golem', 'Spettro Reale': 'Royal Specter', 'Fungo Velenoso': 'Poison Mushroom', 'Re Clessidra Oscuro': 'Dark Hourglass King',
    'Slime Gommosi': 'Gummy Slimes', 'Pipistrelli Pazzi': 'Crazy Bats', 'Pipistrelli Glaciali': 'Frost Bats', 'Spettri Sbadati': 'Clumsy Specters', 'Spettri Reali': 'Royal Specters', 'Funghi Cannonieri': 'Cannon Mushrooms', 'Funghi Velenosi': 'Poison Mushrooms',
    'boss': 'boss', 'fantasma': 'ghost', 'insegui': 'chaser', 'sparatore': 'shooter', 'tank': 'tank', 'zigzag': 'zigzag',
    // ---------- cosmetici
    'Fiocco Rosa': 'Pink Bow', 'Orecchie da Gatto': 'Cat Ears', 'Cappello da Pirata': 'Pirate Hat', 'Cilindro Elegante': 'Fancy Top Hat', 'Cappello da Chef': 'Chef Hat', 'Corona di Fiori': 'Flower Crown', 'Aureola': 'Halo',
    'Corna da Diavoletto': 'Little Devil Horns', 'Cappello Cosmico': 'Cosmic Hat', 'Antenne Aliene': 'Alien Antennae', 'Scia di Stelline': 'Star Trail', 'Scia di Bolle': 'Bubble Trail', 'Scia di Cuoricini': 'Heart Trail',
    'Scia di Fiamme': 'Flame Trail', 'Scia Arcobaleno': 'Rainbow Trail', 'Scia di Fulmini': 'Lightning Trail', 'Aura Dorata': 'Golden Aura', 'Aura Glaciale': 'Frost Aura', 'Aura Ombra': 'Shadow Aura', 'Aura Cosmica': 'Cosmic Aura',
    // ---------- pet
    'Micio Biscotto': 'Cookie Kitty', 'Graffia i nemici vicini.': 'Scratches nearby enemies.', 'Cucciolo Pallino': 'Dotty Puppy', 'Riporta monete e gemme da lontano.': 'Fetches coins and gems from afar.',
    'Coniglietto Sprint': 'Sprint Bunny', '+{n}% velocità di movimento.': '+{n}% movement speed.', 'Slimy': 'Slimy', 'Una bolla para un colpo ogni {n}s.': 'A bubble blocks a hit every {n}s.',
    'Volpe Furbetta': 'Sly Fox', '+{n}% monete a fine partita.': '+{n}% coins at the end of the match.', '+{n}% monete a fine partita!': '+{n}% coins at the end of the match!', 'Gufo Saggio': 'Wise Owl', 'L\'Eco si ricarica {n}s prima.': 'The Echo recharges {n}s sooner.',
    'Panda Coccolone': 'Cuddly Panda', 'Ti cura di {n} HP al secondo.': 'Heals you {n} HP per second.', 'Draghetto Brace': 'Ember Dragonling', 'Sputa palle di fuoco sui nemici.': 'Spits fireballs at enemies.',
    'Unicorno Glitter': 'Glitter Unicorn', 'Cura {n} HP/s e +{n}% danno.': 'Heals {n} HP/s and +{n}% damage.', 'Fenice Solare': 'Solar Phoenix', 'Ti fa rinascere una volta e lancia fuoco.': 'Revives you once and throws fire.',
    'Pinguino Ciuffo': 'Tufty Penguin', 'Ranocchio Salterino': 'Hoppy Frog', 'Criceto Guanciotto': 'Chubby Hamster', 'Infila monete nelle guance e te le porta.': 'Stuffs coins in its cheeks and brings them to you.',
    'Pulcino Pio': 'Peep Chick', 'Orsetto Miele': 'Honey Bear', 'Riccio Spillo': 'Pin Hedgehog', 'Punge forte i nemici vicini.': 'Stings nearby enemies hard.', 'Ape Ronzina': 'Buzzy Bee',
    'Scarica fulmini a catena su {n} nemici.': 'Unleashes chain lightning on {n} enemies.', 'Polpo Inchiostro': 'Inky Octopus', 'Spruzza inchiostro che rallenta i nemici.': 'Squirts ink that slows enemies.',
    'Koala Dormiglione': 'Sleepy Koala', 'Lupetto Ululà': 'Howly Wolf Pup', 'Morde i nemici con grinta.': 'Bites enemies fiercely.', 'Axolotl Rosa': 'Pink Axolotl', 'Capibara Zen': 'Zen Capybara',
    '+{n}% esperienza a fine partita.': '+{n}% experience at the end of the match.', 'Tartaruga Saggia': 'Wise Turtle', 'Guscio magico: para un colpo ogni {n}s.': 'Magic shell: blocks a hit every {n}s.',
    'Fantasmino Bu': 'Boo Ghostie', 'Soffio gelido che rallenta e ferisce.': 'Icy breath that slows and hurts.', 'Leoncino Re': 'King Lion Cub', '+{n}% probabilità di colpo critico.': '+{n}% critical hit chance.',
    'Robottino Bip': 'Beep Robot', 'Laser elettrico a catena.': 'Chain electric laser.', 'Draghetto Glaciale': 'Frost Dragonling', 'Palle di ghiaccio che congelano.': 'Freezing ice balls.', 'Gatto Spaziale': 'Space Cat',
    'Graffi cosmici fortissimi.': 'Super strong cosmic scratches.', 'Slime Dorato': 'Golden Slime', 'Unicorno Notturno': 'Night Unicorn', 'Fenice di Ghiaccio': 'Ice Phoenix', 'Rinasci una volta e congeli i nemici.': 'Revive once and freeze enemies.',
    'Drago Cosmico': 'Cosmic Dragon', 'Fuoco stellare potentissimo.': 'Super powerful star fire.',
    'Uovo del Prato': 'Meadow Egg', 'Uovo Stellato': 'Starry Egg', 'Uovo del Drago': 'Dragon Egg', 'Uovo dell\'Oceano': 'Ocean Egg', 'Uovo Arcobaleno': 'Rainbow Egg',
    // ---------- gilde demo
    'Draghi di Biscotto': 'Cookie Dragons', 'Croccanti fuori, feroci dentro': 'Crunchy outside, fierce inside', 'Gufi della Mezzanotte': 'Midnight Owls', 'Vediamo il futuro... e anche il passato': 'We see the future... and the past too',
    'Clessidre Ribelli': 'Rebel Hourglasses', 'Il tempo è dalla nostra parte': 'Time is on our side', 'Ciambelle Cosmiche': 'Cosmic Donuts', 'Rotolando tra le stelle': 'Rolling among the stars',
  };

  /* ------------------------------------------------------------------ motore */
  const NUM = /\d+(?:[.,]\d+)?/g, PH = '';
  const toKey = (s) => s.replace(/\{n\}/g, PH);
  const exact = new Map(), pats = [];
  for (const k in D) {
    const kk = toKey(k), v = toKey(D[k]);
    if (k.includes('{s}')) {
      const re = new RegExp('^' + kk.split('{s}').map(p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('(.+?)') + '$');
      pats.push([re, v]);
    } else exact.set(kk, v);
  }
  pats.sort((a, b) => b[0].source.length - a[0].source.length);
  // nomi propri (per testi composti come "Slime Gommoso, Pipistrello Pazzo"): i più lunghi per primi
  const names = [...exact.keys()].filter(k => /^[A-ZÀ-Ý][\p{L}' ]+$/u.test(k) && k.includes(' ') && !/[.!?:]$/.test(k)).sort((a, b) => b.length - a.length)
    .map(k => [new RegExp('(?<![\\p{L}])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}])', 'gu'), exact.get(k)]);
  const AFF = /^((?:[^\p{L}]|)*?)([\p{L}][\s\S]*?[\p{L}.!?…]|[\p{L}])((?:[^\p{L}]|)*)$/u;

  function tk(s, depth) {          // s: testo con i numeri già sostituiti da PH
    if (!s || depth > 4) return s;
    const e = exact.get(s); if (e !== undefined) return e;
    for (const [re, v] of pats) {
      const m = s.match(re); if (!m) continue;
      let i = 1; return v.replace(/\{s\}/g, () => tk(m[i++], depth + 1));
    }
    if (s.includes(' · ')) { const parts = s.split(' · '); const out = parts.map(p => tk(p, depth + 1)); if (out.some((o, i) => o !== parts[i])) return out.join(' · '); }
    const m = s.match(AFF);
    if (m && m[1]) { const c = tk(m[2] + m[3], depth + 1); if (c !== m[2] + m[3]) return m[1] + c; }
    if (m && (m[1] || m[3])) { const c = tk(m[2], depth + 1); if (c !== m[2]) return m[1] + c + m[3]; }
    // frasi con dentro nomi propri
    let r = s; for (const [re, v] of names) r = r.replace(re, v);
    return r;
  }
  const cache = new Map();
  function tr(text) {
    if (typeof text !== 'string' || !/[A-Za-zÀ-ÿ]/.test(text)) return text;
    const c = cache.get(text); if (c !== undefined) return c;
    const lead = text.match(/^\s*/)[0], trail = text.slice(lead.length).match(/\s*$/)[0];
    const core = text.slice(lead.length, text.length - trail.length).replace(/\s+/g, ' ');
    const nums = core.match(NUM) || [];
    let out = tk(core.replace(NUM, PH), 0);
    let i = 0; out = out.replace(//g, () => (nums[i++] ?? ''));
    out = lead + out + trail;
    if (out.replace(/\s+/g, ' ') === text.replace(/\s+/g, ' ')) out = text;
    if (cache.size > 5000) cache.clear();
    cache.set(text, out); return out;
  }
  window.T = tr;

  /* ------------------------------------------------------------------ pagina */
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'INPUT', 'SELECT']);
  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const done = new WeakMap();
  const skipPage = () => /^#\/database/.test(location.hash);
  const skipEl = (el) => !el || SKIP.has(el.nodeName) || (el.closest && el.closest('[data-noi18n]'));
  function doText(n) {
    if (done.get(n) === n.nodeValue) return;
    const v = n.nodeValue; if (!v || !v.trim() || skipEl(n.parentElement)) return;
    const o = tr(v); if (o !== v) n.nodeValue = o;
    done.set(n, n.nodeValue);
  }
  function doAttrs(el) {
    for (const a of ATTRS) { const v = el.getAttribute(a); if (v) { const o = tr(v); if (o !== v) el.setAttribute(a, o); } }
  }
  function walk(root) {
    if (skipPage()) return;
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1) return;
    if (!/SCRIPT|STYLE/.test(root.nodeName) && !(root.closest && root.closest('[data-noi18n]'))) doAttrs(root);
    if (skipEl(root)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) doText(n); else if (!/SCRIPT|STYLE/.test(n.nodeName)) doAttrs(n); }
  }
  const mo = new MutationObserver((list) => {
    if (skipPage()) return;
    for (const m of list) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') { if (!(m.target.closest && m.target.closest('[data-noi18n]'))) { const v = m.target.getAttribute(m.attributeName); if (v) { const o = tr(v); if (o !== v) m.target.setAttribute(m.attributeName, o); } } }
      else m.addedNodes.forEach(walk);
    }
  });
  const start = () => {
    walk(document.documentElement);
    mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.addEventListener('hashchange', () => setTimeout(() => walk(document.body), 0));
  // titolo della scheda
  const fixTitle = () => { const t = tr(document.title); if (t !== document.title) document.title = t; };
  document.addEventListener('DOMContentLoaded', fixTitle);

  /* ------------------------------------------------------------------ canvas */
  const P = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (P) {
    for (const f of ['fillText', 'strokeText', 'measureText']) {
      const orig = P[f];
      P[f] = function (t, ...rest) { return orig.call(this, typeof t === 'string' ? tr(t) : t, ...rest); };
    }
  }
})();
