// Langue de l'interface. Le français sert de clé : tr("Quitter") donne « Quitter » ou « Leave ».
// {0}, {1}… sont remplacés par les valeurs passées ensuite. Lien direct en anglais : ?lang=en
const EN = {
  "L'hôte s'est déconnecté. La partie reprendra dès qu'il revient.": "The host got disconnected. The game will resume when they come back.",
  "Connexion au salon {0}…": "Joining room {0}…",
  "Une partie est en cours dans le salon {0}.<br>Tu joueras à la prochaine !": "A game is already on in room {0}.<br>You'll be in the next one!",
  "Quitter": "Leave",
  "Civil": "Civilian",
  "Civils": "Civilians",
  "Un seul téléphone": "One phone",
  "On se le passe pour découvrir son mot, puis on joue à l'oral.": "Pass it around to see your word, then play out loud.",
  "Chacun son téléphone": "Everyone on their own phone",
  "Un salon, un code, et chacun voit son mot sur son écran.": "One room, one code, and everyone sees their word on their own screen.",
  "Ton prénom": "Your name",
  "Créer un salon": "Create a room",
  "Reprendre mon salon {0}": "Reopen my room {0}",
  "Rejoindre": "Join",
  "Mode en ligne pas encore configuré : renseigne Supabase dans <code>js/config.js</code>.": "Online mode isn't set up yet: add Supabase in <code>js/config.js</code>.",
  "Les règles": "How to play",
  "{0} ont tous le même mot.": "{0} players all share the same word.",
  "{0} ont un mot proche, sans savoir qu'ils sont Undercover.": "{0} players get a similar word, and don't know they're Undercover.",
  "{0} n'a pas de mot. S'il est éliminé, il gagne en devinant le mot des Civils.": "{0} has no word. If voted out, they win by guessing the Civilians' word.",
  "À tour de rôle, chacun donne un indice sur son mot, puis on vote pour éliminer quelqu'un. Les Civils gagnent quand tous les infiltrés sont éliminés ; les infiltrés gagnent s'il ne reste qu'un Civil.": "Take turns giving a clue about your word, then vote someone out. Civilians win once every impostor is out; impostors win if only one Civilian is left.",
  "Salons ouverts": "Open rooms",
  "Tous les jeux": "All games",
  "Rôles": "Roles",
  "Un mot proche": "A similar word",
  "Pas de mot": "No word",
  "Calculé automatiquement": "Worked out for you",
  "Il faut au moins 2 Civils, et jamais moins de Civils que d'infiltrés.": "You need at least 2 Civilians, and never fewer Civilians than impostors.",
  "Choisir nos propres mots (optionnel)": "Pick your own words (optional)",
  "Mot des Civils": "Civilians' word",
  "Mot de l'Undercover": "Undercover's word",
  "Laisse vide pour un mot tiré au hasard. Celui qui les tape connaît les mots 😄": "Leave empty for random words. Whoever types them knows the words 😄",
  "Lancer la partie": "Start the game",
  "Il faut au moins 3 joueurs ({0}/3).": "You need at least 3 players ({0}/3).",
  "Joueurs ({0})": "Players ({0})",
  "Retirer": "Remove",
  "Prénom": "Name",
  "Ajouter": "Add",
  "Code du salon": "Room code",
  "Inviter des joueurs": "Invite players",
  "Joueurs connectés ({0})": "Players here ({0})",
  "(toi)": "(you)",
  "hôte": "host",
  "En attente du lancement par l'hôte…": "Waiting for the host to start…",
  "Tu n'as pas de mot : écoute et bluffe !": "You have no word: listen and bluff!",
  "Ton mot": "Your word",
  "Touche pour voir ton mot": "Tap to see your word",
  "Cache bien l'écran": "Keep your screen hidden",
  "Distribution": "Dealing",
  "Passe le téléphone à": "Pass the phone to",
  "J'ai mémorisé, cacher ✓": "Got it, hide ✓",
  "Tour {0} · Indices": "Round {0} · Clues",
  "Tour {0} · Vote": "Round {0} · Vote",
  "Tour {0} · Résultat": "Round {0} · Result",
  "Ordre de parole": "Speaking order",
  "Chacun donne un indice sur son mot, à l'oral.": "Each player gives one clue about their word, out loud.",
  "Passer au vote": "Go to the vote",
  "L'hôte lancera le vote.": "The host will start the vote.",
  "Qui est éliminé ?": "Who's voted out?",
  "Votez à l'oral, puis touchez le joueur éliminé.": "Vote out loud, then tap the player who's out.",
  "Qui est l'intrus ?": "Who's the impostor?",
  "Vote enregistré, tu peux encore changer.": "Vote saved, you can still change it.",
  "Touche un joueur pour voter.": "Tap a player to vote.",
  "Tu es éliminé, tu regardes les autres voter 👀": "You're out, watch the others vote 👀",
  "{0} / {1} votes": "{0} / {1} votes",
  "Dépouiller maintenant": "Count the votes now",
  "Dernière chance": "Last chance",
  "était {0}": "was {0}",
  "{0}, devine le mot des Civils pour gagner !": "{0}, guess the Civilians' word to win!",
  "Devine le mot des Civils pour gagner !": "Guess the Civilians' word to win!",
  "Le mot des Civils": "The Civilians' word",
  "Valider": "Submit",
  "Il tente de deviner le mot des Civils…": "They're trying to guess the Civilians' word…",
  "Passer (Mr. White ne répond pas)": "Skip (Mr. White isn't answering)",
  "est éliminé, c'était {0}": "is out, they were {0}",
  "Mr. White a proposé « {0} » : bonne réponse !": "Mr. White guessed “{0}”: correct!",
  "Mr. White a proposé « {0} » : raté.": "Mr. White guessed “{0}”: wrong.",
  "Encore en jeu": "Still in the game",
  "Tour suivant": "Next round",
  "L'hôte lancera le tour suivant.": "The host will start the next round.",
  "Les Civils gagnent !": "Civilians win!",
  "Les infiltrés gagnent !": "Impostors win!",
  "Mr. White gagne !": "Mr. White wins!",
  "Les rôles": "Roles this game",
  "Rejouer": "Play again",
  "L'hôte peut relancer une partie.": "The host can start another game.",
  "Ce prénom est déjà pris.": "That name is already taken.",
  "Remplis les deux mots, ou aucun.": "Fill in both words, or neither.",
  "Les deux mots doivent être différents.": "The two words must be different.",
  "Éliminer {0} ?": "Vote out {0}?",
  "Réponse envoyée !": "Answer sent!",
  "Le code fait 4 lettres.": "The code has 4 letters.",
  "Toujours rien… Vérifie le code, ou que l'hôte a bien le salon ouvert.": "Still nothing… Check the code, or that the host has the room open.",
  "Rejoins ma partie d'Undercover !": "Join my Undercover game!",
  "Lien copié !": "Link copied!",
  "Quitter la partie ?": "Leave the game?",
  "Entre ton prénom.": "Enter your name.",
  "L'hôte a fermé le salon.": "The host closed the room.",
  "Connexion impossible au serveur temps réel.": "Can't reach the online server.",
  "Salon supprimé.": "Room deleted.",
  // Messages du moteur (engine.js)
  "Égalité ! Nouveau vote entre : {0}": "It's a tie! Vote again between: {0}",
  "Encore égalité : tirage au sort.": "Another tie: picked at random.",
};

// Textes de la liste des salons (js/common.js).
const EN_ROOMS = {
  none: "No open rooms right now.", you: "(you)", player: "player", players: "players", playing: "game on", waiting: "waiting",
  join: "Join", remove: "Delete", done: "Done", manage: "Manage rooms",
  confirm: "Delete room {0}? Connected players will be disconnected.", removed: "Room deleted.",
};

let lang = "fr";

function tr(text, ...args) {
  const s = (lang === "en" && EN[text]) || text;
  return s.replace(/\{(\d)\}/g, (_, i) => args[i] ?? "");
}

function setLang(l) {
  lang = l === "en" ? "en" : "fr";
  localStorage.setItem("uc-lang", lang);
  document.documentElement.lang = lang;
  Common.setRoomTexts(lang === "en" ? EN_ROOMS : null);
  document.getElementById("lang").textContent = lang === "en" ? "🇫🇷 Français" : "🇬🇧 English";
}

setLang(new URLSearchParams(location.search).get("lang") || localStorage.getItem("uc-lang"));
