# 🎲 Jeux entre potes

Application web de jeux à jouer en groupe. Jeux disponibles : **Undercover**, **Loup-Garou**, **Empire IDF** et **T'es chaud ?**.

Aucune installation, aucun build : que du HTML, CSS et JavaScript.

## Jouer

Le site est publié avec GitHub Pages : https://samikchn.github.io/jeux-entre-potes/

### Undercover

- **Civils** : ils ont tous le même mot.
- **Undercover** : ils ont un mot proche, sans savoir qu'ils sont Undercover.
- **Mr. White** : il n'a pas de mot. S'il est éliminé, il peut gagner en devinant le mot des Civils.

Mr. White ne parle jamais en premier, et rarement en deuxième. Une petite faute de frappe dans sa réponse est acceptée. Les mots des dernières parties ne ressortent pas.

Chacun donne un indice à l'oral à son tour, puis on vote pour éliminer quelqu'un.
Les Civils gagnent quand tous les infiltrés sont éliminés ; les infiltrés gagnent s'il ne reste qu'un Civil.

Le jeu existe en français et en **anglais** (bouton 🇬🇧 en haut de la page, ou lien direct `undercover/?lang=en`), avec une liste de mots pour chaque langue.

Deux modes :

- **Un seul téléphone** : on se le passe pour découvrir son mot, les votes se font à l'oral.
- **Chacun son téléphone** : un joueur crée un salon (code à 4 lettres), les autres le rejoignent. L'app gère les mots, l'ordre de parole et les votes. Les indices restent à l'oral.

### Loup-Garou

L'app fait le narrateur : chacun joue sur son téléphone. La nuit, chaque rôle agit en secret sur son écran ; le matin, l'app annonce les morts et leur rôle. Le jour, le village débat et vote à main levée, puis l'hôte indique le joueur éliminé.

L'hôte choisit la composition avant la partie (ou prend la composition conseillée) parmi 19 rôles :

- **Loups** : Loup-garou, Grand méchant loup, Infect père des loups
- **Village** : Villageois, Voyante, Sorcière, Chasseur, Cupidon, Garde, Renard, Montreur d'ours, Ancien, Idiot du village, Corbeau, Chevalier à l'épée rouillée, Enfant sauvage
- **Solitaires** : Loup blanc, Pyromane, Joueur de flûte

La description de chaque rôle est dans le jeu (« Les règles et les rôles ») et dans [`loup-garou/roles.js`](loup-garou/roles.js). Mode « un seul téléphone » : on se passe le téléphone pour découvrir son rôle (caché ensuite), puis au choix :

- **Narrateur : l'app** — une voix (synthèse vocale du navigateur, gratuite) appelle chaque rôle la nuit ; la personne appelée prend le téléphone, agit, puis le repose. Les rôles absents ou morts sont appelés quand même pour ne rien trahir. Le matin, la voix annonce les morts ; le jour, on vote à main levée et on touche le joueur éliminé. Chacun peut revoir discrètement son rôle pendant le débat.
- **Narrateur : une IA** — même déroulé, mais une IA (Gemini, gratuit avec une clé Google AI Studio, ou Claude, payant) improvise toute la narration, se souvient de la partie, anime le débat et répond quand on lui parle (bouton 🎤, reconnaissance vocale du téléphone). Elle ne reçoit que les informations publiques : jamais les rôles secrets des vivants. La clé reste sur le téléphone (`loup-garou/narrator.js`), jamais dans le repo.
- **Nuit discrète** (par défaut) : au lieu d'appeler chaque rôle, le téléphone fait le tour de la table et tout le monde le tient ; ceux qui n'ont rien à faire désignent un suspect « pour brouiller les pistes ». Personne ne peut deviner qui a un pouvoir.
- Avant le débat, un **tour des messages secrets** : chacun prend le téléphone et lit son message (amoureux, infection…), « rien de nouveau » pour les autres.

**Mode obscur** (tous les modes) : les rôles des joueurs morts ne sont pas révélés. Les morts peuvent voir tous les rôles (onglet « Rôles (réservé aux morts) » sur un seul téléphone, automatiquement en ligne).
- **Narrateur : un joueur** — il ne joue pas ; après la distribution, il ouvre l'espace narrateur (avec confirmation) pour voir les rôles et le script de la nuit.

### Empire IDF

Jeu de plateau original (dans le genre des jeux de propriétés) sur les villes d'Île-de-France, en ligne dans un salon privé, avec des robots pour compléter la table. 32 cases : 21 villes en 7 départements (chacune avec son icône), 4 grandes gares parisiennes, événements, taxe, cagnotte, garde à vue et prison de Fleury-Mérogis. Enchères quand on refuse d'acheter, échanges entre joueurs, constructions (Résidence, Immeuble, Tour) sur un département complet, faillite. Mode événements (optionnel) : manif, émeutes, prix de l'essence, tweet de Trump… qui font varier loyers, prix et argent. Chaque joueur choisit son personnage (DiceBear, CC BY 4.0) ; en s'arrêtant sur une ville, on voit sa photo (Wikipédia) et son code postal. Les loyers augmentent de 20 % tous les 10 tours. Fin au nombre de tours choisi ou à la faillite (80 tours maximum).

### T'es chaud ?

Quiz de soirée où l'on parie sur soi-même, sur un seul téléphone, de 2 à 10 joueurs (ou jusqu'à 20 en équipes). Un sujet tombe, on mise de 1 à 10, et plus la mise est haute, plus la question est dure. Le groupe juge la réponse. En cas d'égalité à la fin, mort subite.

- **Mode Enchères** (par défaut) : le premier annonce une mise, les suivants montent ou se couchent. Le dernier en course, ou celui qui dit 10, répond seul : réussi, il gagne sa mise ; raté, il la perd (le score peut passer sous zéro ; l'option « Points négatifs » se coupe, et alors raté ne coûte rien). Le meilleur score après 10, 15 ou 25 manches gagne.
- **Mode Classique** : chacun choisit sa mise (une mise déjà prise est bloquée) et répond à sa propre question : réussi, il gagne sa mise ; raté, zéro. Le premier à l'objectif (30, 50 ou 80 points) gagne, une fois la manche finie.
- **Équipes** (facultatif) : de 2 à 5 équipes tirées au hasard, jusqu'à 20 joueurs ; chaque équipe mise et répond ensemble. Un joueur qui arrive rejoint une des plus petites équipes, et on peut déplacer ou échanger des joueurs à la main.
- **Déjà venus** : ceux qui ont joué restent proposés, avec leur avatar, sur le téléphone utilisé (rien n'est envoyé en ligne).
- **Vol** (mode Classique, réglable) : si un joueur sèche, un autre peut répondre pour la moitié des points.
- **Chrono** (réglable) : 30 secondes par question ; il prévient, mais c'est le groupe qui tranche.
- **Sur ordinateur** (à partir de 960 px de large) : même adresse, affichage en grand avec les scores à gauche, bouton « Plein écran » et clavier : chiffres pour miser (0 = 10), Entrée pour valider, ↓ pour se coucher ou sécher, ← raté, → réussi, F pour le plein écran.
- « Annuler » revient sur la dernière action ; la partie est enregistrée sur le téléphone et peut être reprise.
- 14 thèmes, 109 sujets, 1 090 questions, dans [`chaud/questions.js`](chaud/questions.js) (ajoutez-en : 10 questions par sujet, de la plus facile à la plus dure). Un sujet déjà tombé ne revient pas tant qu'il en reste.

## Configurer le mode en ligne (Supabase)

Le mode en ligne utilise uniquement le temps réel de Supabase (pas de base de données, pas de table à créer).

1. Créer un compte et un projet gratuit sur [supabase.com](https://supabase.com).
2. Dans *Project Settings > API*, copier l'**URL du projet** et la **clé anon / publishable**.
3. Les coller dans [`js/config.js`](js/config.js), puis commit.

La clé anon est faite pour être publique : pas de souci à la mettre dans le repo.

## Lancer en local

Les pages fonctionnent en ouvrant `index.html` dans un navigateur. Pour un vrai serveur local, n'importe lequel fait l'affaire, par exemple avec l'extension VS Code « Live Server ».

## Tester

Avec Node.js, sans rien installer, depuis la racine du projet :

```
node tests/parties-automatiques.js . 300
node tests/liste-salons.js .
```

Le premier joue des centaines de parties au hasard sur les quatre jeux (robots, abandons, actions invalides) et signale tout plantage ou blocage ; le second vérifie l'affichage de la liste des salons.

## Organisation du code

```
index.html            Accueil, liste des jeux
css/style.css         Style commun à tous les jeux
js/config.js          Clés Supabase
js/common.js          Outils partagés : affichage, salon en ligne (utilisé par Loup-Garou)
undercover/
  index.html          Page du jeu
  words.js            Paires de mots (ajoutez-en !)
  words-en.js         Paires de mots en anglais
  lang.js             Choix de la langue et textes anglais
  engine.js           Règles du jeu, sans interface
  app.js              Interface + réseau
empire/
  board.js            Plateau, départements et cartes événements
  engine.js           Règles et robots, sans interface (tourne chez l'hôte)
  app.js              Interface + réseau
chaud/
  index.html          Page du jeu
  questions.js        Thèmes, sujets et questions (ajoutez-en !)
  engine.js           Règles du jeu, sans interface
  app.js              Interface, sauvegarde de la partie
  chaud.css           Style propre au jeu
loup-garou/
  index.html          Page du jeu
  roles.js            Liste des rôles et composition conseillée
  engine.js           Règles du jeu (nuit, aube, vote, victoire), sans interface
  narrator.js         Voix du narrateur + narration IA optionnelle
  local.js            Partie sur un seul téléphone menée par la voix
  app.js              Interface + réseau
```

En mode en ligne, le téléphone de l'**hôte** garde l'état de la partie et l'envoie aux autres. Si l'hôte recharge la page, il peut reprendre son salon depuis l'accueil.

## Ajouter un jeu

1. Créer un dossier `mon-jeu/` avec son `index.html` (reprendre `css/style.css`).
2. Ajouter une carte vers `mon-jeu/` dans `index.html` à la racine.
3. Pour du multijoueur, utiliser `Common.joinRoom` de `js/common.js` (voir `loup-garou/app.js`).

## Publier sur GitHub Pages

*Settings > Pages > Source : Deploy from a branch*, branche `main`, dossier `/ (root)`.
