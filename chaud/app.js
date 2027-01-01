// Interface de « T'es chaud ? » : un seul téléphone posé au milieu ou qu'on se passe, ou un ordinateur en plein écran.
// La partie est enregistrée sur le téléphone à chaque action : on peut fermer la page et reprendre.
const { esc, toast } = Common;

const FACES = ["🦊", "🐸", "🐼", "🦁", "🐙", "🦄", "🐝", "🐧", "🦖", "🐨", "🦩", "🐢", "🐯", "🦈", "🐔", "🦋", "🐻", "🐰", "🦉", "🐳"];
const HUES = [18, 145, 265, 45, 330, 200, 90, 230, 355, 170];
const TEAMS = [
  { name: "Les Piments", icon: "🌶️", hue: 355 },
  { name: "Les Glaçons", icon: "🧊", hue: 205 },
  { name: "Les Cactus", icon: "🌵", hue: 140 },
  { name: "Les Éclairs", icon: "⚡", hue: 45 },
  { name: "Les Fantômes", icon: "👻", hue: 270 },
];
const CLOCK_SECONDS = 30;
// Couleur d'un niveau : du bleu froid (1) au rouge brûlant (10).
const LEVEL_COLORS = ["#1d6fd1", "#0e7fae", "#0f8578", "#2f8132", "#6b7a12", "#96690a", "#b45309", "#c2410c", "#cf2a1d", "#b3123f"];
const levelColor = (n) => LEVEL_COLORS[n - 1];

const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem("chaud-" + key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem("chaud-" + key, JSON.stringify(value)); } catch { /* stockage plein ou bloqué : tant pis */ }
  },
};

const ALL_THEMES = THEMES.map((t) => t.id);
const S = {
  screen: "setup", // setup | game
  players: store.get("players", []),
  settings: { mode: "auction", target: 50, rounds: 15, minus: true, steal: true, clock: true, teams: 0, themes: ALL_THEMES, ...store.get("settings", {}) },
  teams: store.get("teams", []), // tirage des équipes : une liste d'identifiants de joueurs par équipe
  people: store.get("people", []), // joueurs déjà venus : [{ name, icon, hue }], du plus récent au plus ancien
  forgetting: false, // mode « Gérer » de la liste des joueurs déjà venus
  moving: null, // joueur touché dans les équipes, qu'on est en train de déplacer
  game: null,
  before: null, // copie de la partie avant la dernière action, pour « Annuler »
  choice: null, // mise touchée mais pas encore validée
};
// Un nouveau thème arrive coché chez ceux qui jouaient avec tous les thèmes ; un choix plus précis ne bouge pas.
const FIRST_THEMES = ["culture", "geo", "histoire", "sciences", "nature", "sport", "cine", "musique", "food", "internet", "francais", "soiree"];
if ((S.settings.known || FIRST_THEMES).every((id) => S.settings.themes.includes(id))) S.settings.themes = ALL_THEMES.slice();
S.settings.known = ALL_THEMES;
S.settings.themes = S.settings.themes.filter((id) => ALL_THEMES.includes(id));
fitTeams();

// Accorde les équipes aux joueurs présents (voir CH.fitTeams).
function fitTeams() {
  S.teams = S.settings.teams ? CH.fitTeams(S.teams, S.players.map((p) => p.id), S.settings.teams) : [];
}

const MAX_REMEMBERED = 60;
const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

// Retient sur ce téléphone ceux qui lancent une partie, pour les rajouter d'un geste plus tard.
function rememberPlayers() {
  const now = S.players.map(({ name, icon, hue }) => ({ name, icon, hue }));
  S.people = [...now, ...S.people.filter((p) => !now.some((x) => sameName(x.name, p.name)))].slice(0, MAX_REMEMBERED);
  store.set("people", S.people);
}

// Ceux qui ont joué avant que cette liste existe.
if (!S.people.length && store.get("seen", []).length) rememberPlayers();

// Ceux qui misent : les joueurs, ou les équipes avec les prénoms de leurs membres.
function sides() {
  if (!S.settings.teams) return S.players;
  return S.teams.map((ids, i) => ({ id: "t" + i, ...TEAMS[i], members: ids.map((id) => S.players.find((p) => p.id === id).name) }));
}

// Ce qui empêche de lancer la partie, ou "" si tout est bon.
function blocker() {
  const n = S.players.length, k = S.settings.teams;
  if (n < CH.MIN_PLAYERS) return "Il faut au moins 2 joueurs.";
  if (k && !CH.teamsPossible(n, k)) return `Il faut au moins ${k + 1} joueurs pour faire ${k} équipes.`;
  if (!k && n > CH.MAX_PLAYERS) return `À plus de ${CH.MAX_PLAYERS}, il faut jouer en équipes.`;
  return S.settings.themes.length ? "" : "Choisis au moins un thème.";
}

// ---------- Enregistrement ----------

function savedGame() {
  const g = store.get("game", null);
  return g && g.phase !== "end" && Array.isArray(g.players) && g.subject && THEMES.some((t) => t.id === g.subject.theme && t.subjects[g.subject.index]) ? g : null;
}

// Toute action de jeu passe ici : on garde l'état d'avant, on agit, on enregistre, on redessine.
function play(action) {
  const before = JSON.stringify(S.game);
  if (!action(S.game)) return;
  S.before = before;
  S.choice = null;
  store.set("game", S.game);
  store.set("seen", S.game.seen);
  syncClock(true);
  render();
}

// ---------- Chrono ----------

let clockEnd = 0, clockTimer = null, rang = false;

// Le chrono tourne pendant la question. Au bout, il prévient : c'est le groupe qui tranche.
function syncClock(restart) {
  const running = S.screen === "game" && S.settings.clock && S.game.phase === "question";
  if (!running) {
    clearInterval(clockTimer);
    clockTimer = null;
    return;
  }
  if (!restart && clockTimer) return;
  clearInterval(clockTimer);
  clockEnd = Date.now() + CLOCK_SECONDS * 1000;
  rang = false;
  clockTimer = setInterval(paintClock, 250);
}

const clockLeft = () => Math.max(0, Math.ceil((clockEnd - Date.now()) / 1000));

function paintClock() {
  const el = document.getElementById("clock");
  if (!el) return;
  const left = clockLeft();
  el.classList.toggle("over", left === 0);
  el.querySelector("span").textContent = left ? left + " s" : "Temps écoulé !";
  el.querySelector(".progress div").style.width = (left / CLOCK_SECONDS) * 100 + "%";
  if (!left && !rang) {
    rang = true;
    if (navigator.vibrate) navigator.vibrate([120, 80, 120]);
  }
}

// ---------- Vues ----------

const card = (html, cls = "") => `<div class="card ${cls}">${html}</div>`;
const face = (p, big = false) => `<span class="face-ic ${big ? "big" : ""}" style="--h:${p.hue}">${p.icon}</span>`;
const names = (p) => esc(p.members.join(", "));
const signed = (n) => (n < 0 ? `−${-n}` : `${n}`);
const pts = (n) => `${signed(n)} pt${Math.abs(n) > 1 ? "s" : ""}`;

function setupView() {
  const n = S.players.length, chosen = S.settings.themes.length, saved = savedGame();
  const subjects = THEMES.filter((t) => S.settings.themes.includes(t.id)).reduce((s, t) => s + t.subjects.length, 0);
  const problem = blocker(), auction = S.settings.mode === "auction";
  return `
    ${fullscreenButton()}
    <p class="center muted">Mise de 1 à 10 sur ce que tu crois savoir. Plus tu mises, plus la question pique.</p>
    ${saved ? card(`
      <h2>Partie en cours</h2>
      <p class="muted">Manche ${saved.round} · ${CH.ranking(saved).map((p) => `${esc(p.name)} ${signed(p.score)}`).join(", ")}</p>
      <button onclick="A.resume()">Reprendre la partie</button>`, "saved") : ""}
    <div class="setup"><div class="col-people">
    ${card(`
      <h2>Joueurs (${n})</h2>
      <ul class="players">${S.players.map((p, i) => `
        <li><button class="face-btn" style="--h:${p.hue}" onclick="A.face(${i})" aria-label="Changer l'avatar de ${esc(p.name)}">${p.icon}</button>
          <span class="name">${esc(p.name)}</span>
          <button class="icon ghost" onclick="A.remove(${i})" aria-label="Retirer ${esc(p.name)}">✕</button></li>`).join("")}
      </ul>
      ${n < CH.MAX_PEOPLE ? `
      <div class="row">
        <input id="newname" placeholder="Prénom" aria-label="Prénom du joueur" maxlength="14" autocomplete="off" enterkeyhint="done" onkeydown="if(event.key==='Enter')A.add()">
        <button onclick="A.add()">Ajouter</button>
      </div>` : `<p class="muted">La table est pleine (${CH.MAX_PEOPLE} joueurs).</p>`}
      ${n ? `<p class="muted" style="margin:8px 0 0">Touche un avatar pour le changer.</p>` : ""}
      ${peopleView()}`)}
    ${card(teamsCard())}
    </div><div class="col-themes">
    ${card(`
      <div class="head"><h2>Thèmes (${chosen})</h2>
        <button class="link" onclick="A.allThemes()">${chosen === THEMES.length ? "Tout retirer" : "Tout choisir"}</button></div>
      <div class="chips">${THEMES.map((t) => {
        const on = S.settings.themes.includes(t.id);
        return `<button class="chip ${on ? "on" : ""}" aria-pressed="${on}" onclick="A.theme('${t.id}')">${t.icon} ${esc(t.name)}</button>`;
      }).join("")}</div>
      <p class="muted" style="margin:12px 0 0">${subjects * CH.LEVELS} questions dans cette sélection.</p>`)}
    </div><div class="col-start">
    ${card(`
      <h2>Mode de jeu</h2>
      <div class="seg" role="group" aria-label="Mode de jeu">${[["auction", "Enchères"], ["classic", "Classique"]].map(([id, label]) => `
        <button class="chip ${S.settings.mode === id ? "on" : ""}" aria-pressed="${S.settings.mode === id}" onclick="A.mode('${id}')">${label}</button>`).join("")}</div>
      <p class="muted" style="margin:12px 0 0">${auction ? "On monte ou on se couche. Le dernier en course répond à la question." : "Chacun choisit sa mise et répond à sa propre question."}</p>`)}
    ${card(`
      <h2>Réglages</h2>
      ${auction ? `<div class="setting"><div class="label">Durée<small>Nombre de manches</small></div>
        <div class="seg">${CH.ROUNDS.map((t) => `<button class="chip ${S.settings.rounds === t ? "on" : ""}" aria-pressed="${S.settings.rounds === t}" onclick="A.rounds(${t})">${t}</button>`).join("")}</div></div>` : `
      <div class="setting"><div class="label">Objectif<small>Points pour gagner</small></div>
        <div class="seg">${CH.TARGETS.map((t) => `<button class="chip ${S.settings.target === t ? "on" : ""}" aria-pressed="${S.settings.target === t}" onclick="A.target(${t})">${t}</button>`).join("")}</div></div>`}
      ${auction ? toggle("minus", "Points négatifs", S.settings.minus ? "Raté, on perd sa mise" : "Raté, on ne perd rien") : toggle("steal", "Vol", "Si tu sèches, un autre peut répondre pour la moitié des points")}
      ${toggle("clock", "Chrono", `${CLOCK_SECONDS} secondes par question`)}`)}
    <button onclick="A.start()" ${problem ? "disabled" : ""}>Lancer la partie</button>
    ${problem ? `<p class="muted center">${problem}</p>` : ""}
    </div><div class="col-rules">
    ${card(`<details id="rules"><summary><b>Les règles</b></summary>
      <p style="margin-top:8px">Un sujet tombe : « T'es chaud à combien en… Fromages ? ». Plus la mise est haute, plus la question est dure. Un pote la lit à voix haute et le groupe juge la réponse.</p>
      <p><b>Enchères :</b> le premier annonce de 1 à 10, les suivants montent ou se couchent. Le dernier en course, ou celui qui dit 10, répond seul. Réussi, il gagne sa mise ; raté, il la perd, et son score peut passer sous zéro. Sans les points négatifs (dans les réglages), il ne perd rien.</p>
      <p><b>Classique :</b> chacun choisit sa mise (pas deux fois la même) et répond à sa propre question. Réussi, il gagne sa mise ; raté, zéro. S'il sèche, un autre peut voler la question pour la moitié des points.</p>
      <p>En équipes, le tirage est fait au hasard. On peut ensuite déplacer ou échanger des joueurs à la main. Chaque équipe mise et répond ensemble, comme un seul joueur.</p>
      <p style="margin:0">Aux enchères, le meilleur score après la dernière manche gagne. En classique, la partie s'arrête à la fin de la manche où quelqu'un atteint l'objectif. En cas d'égalité, les premiers se départagent en mort subite.</p></details>`)}
    </div></div>
    <p class="center"><a href="../">Tous les jeux</a></p>`;
}

// Les joueurs déjà venus qui ne sont pas à la table : un appui pour les ajouter.
function peopleView() {
  const away = S.people.map((p, i) => ({ ...p, i })).filter((p) => !S.players.some((x) => sameName(x.name, p.name)));
  if (!away.length) return "";
  return `<div class="past"><div class="head"><h3>Déjà venus</h3>
      <button class="link" onclick="A.manage()">${S.forgetting ? "Terminé" : "Gérer"}</button></div>
    ${S.forgetting ? `<p class="muted">Touche un prénom pour l'effacer de la liste.</p>` : ""}
    <div class="chips">${away.map((p) => S.forgetting
      ? `<button class="chip forget" onclick="A.forget(${p.i})" aria-label="Oublier ${esc(p.name)}">✕ ${esc(p.name)}</button>`
      : `<button class="chip" onclick="A.recall(${p.i})" aria-label="Ajouter ${esc(p.name)}">${p.icon} ${esc(p.name)}</button>`).join("")}</div></div>`;
}

function teamsCard() {
  const k = S.settings.teams, mover = S.players.find((p) => p.id === S.moving);
  return `
    <div class="head"><h2>Équipes</h2>${S.teams.length ? `<button class="link" onclick="A.shuffleTeams()">Mélanger</button>` : ""}</div>
    <div class="seg" role="group" aria-label="Nombre d'équipes">${[0, ...CH.TEAM_COUNTS].map((c) => `
      <button class="chip ${k === c ? "on" : ""}" aria-pressed="${k === c}" aria-label="${c ? c + " équipes" : "Sans équipes"}" onclick="A.teams(${c})">${c || "Sans"}</button>`).join("")}</div>
    ${!k ? `<p class="muted" style="margin:12px 0 0">Chacun pour soi, ou des équipes tirées au hasard, que tu peux modifier.</p>` : ""}
    ${k && !S.teams.length ? `<p class="muted" style="margin:12px 0 0">${CH.teamsPossible(S.players.length, k) ? "" : `Ajoute des joueurs : il en faut au moins ${k + 1}.`}</p>` : ""}
    ${S.teams.length ? `
      <p class="muted" style="margin:12px 0 0" aria-live="polite">${mover ? `Où va <b>${esc(mover.name)}</b> ? Choisis une équipe, ou un autre prénom pour échanger.` : "Touche un prénom pour le changer d'équipe."}</p>
      <div class="teams">${S.teams.map((ids, i) => `
        <div class="team"><div class="team-top">${face(TEAMS[i])}<b>${TEAMS[i].name}</b>
          ${mover && !ids.includes(mover.id) ? `<button class="chip on" onclick="A.moveTo(${i})" aria-label="Mettre ${esc(mover.name)} chez ${TEAMS[i].name}">Mettre ici</button>` : ""}</div>
          <div class="chips">${ids.map((id) => S.players.find((p) => p.id === id)).map((p) => `
            <button class="chip ${p === mover ? "picked" : ""}" aria-pressed="${p === mover}" onclick="A.pickMember('${p.id}')">${p.icon} ${esc(p.name)}</button>`).join("")}</div></div>`).join("")}</div>` : ""}`;
}

const toggle = (key, label, help) => `
  <div class="setting"><div class="label">${label}<small>${help}</small></div>
    <button class="chip ${S.settings[key] ? "on" : ""}" aria-pressed="${!!S.settings[key]}" aria-label="${label}" onclick="A.toggle('${key}')">${S.settings[key] ? "Oui" : "Non"}</button></div>`;

function boardView(g) {
  const cur = g.phase === "recap" ? null : CH.current(g).id;
  return `<ul class="board ${g.players.length > 5 ? "many" : ""}">${g.players.map((p) => {
    const bid = g.bids[p.id], out = !g.order.includes(p.id);
    const folded = g.folded?.includes(p.id);
    const done = folded || g.phase !== "bid" && (g.phase === "recap" || (CH.isAuction(g) ? p.id !== cur : g.order.indexOf(p.id) < g.turn));
    return `<li class="${p.id === cur ? "now" : ""} ${out || folded ? "out" : ""}">${face(p)}
      <span class="who"><b>${esc(p.name)}</b><small>${pts(p.score)}${p.members ? ` · ${names(p)}` : ""}</small></span>
      ${folded ? `<span class="fold">Couché</span>` : bid ? `<span class="stake ${done ? "done" : ""}" style="--lv:${levelColor(bid)}" aria-label="Mise : ${bid}">${bid}</span>` : ""}
      ${CH.isAuction(g) ? "" : `<span class="fill" style="width:${Math.min(100, (p.score / g.settings.target) * 100)}%"></span>`}</li>`;
  }).join("")}</ul>`;
}

function gameView() {
  const g = S.game;
  if (g.phase === "end") return endView(g);
  const views = { bid: bidView, question: questionView, steal: stealView, answer: answerView, missed: answerView, recap: recapView };
  return `<div class="table">
    <div class="bar"><b>${g.tie ? "Mort subite" : `Manche ${g.round}${CH.isAuction(g) ? ` sur ${g.settings.rounds}` : ""}`}</b>
      ${fullscreenButton()}
      <button class="secondary" onclick="A.undo()" ${S.before ? "" : "disabled"}>Annuler</button>
      <button class="secondary" onclick="A.quit()">Quitter</button></div>
    ${boardView(g)}
    ${card(views[g.phase](g), "play")}</div>`;
}

// Touche du clavier qui actionne un bouton (voir l'écouteur tout en bas). Affichée seulement sur ordinateur.
const KEYS = { Enter: "Entrée", ArrowLeft: "←", ArrowRight: "→", ArrowDown: "↓" };
const key = (name) => `data-key="${name}" aria-keyshortcuts="${name}"`;
const hint = (name) => `<kbd aria-hidden="true">${KEYS[name]}</kbd>`;

const fullscreenButton = () => document.fullscreenEnabled
  ? `<button class="secondary fullscreen" onclick="A.fullscreen()" ${key("f")}>${document.fullscreenElement ? "Réduire" : "Plein écran"}<kbd aria-hidden="true">F</kbd></button>` : "";

const inTeams = (g) => !!g.players[0].members;
const topic = (g, small = false) => `
  <p class="theme">${CH.theme(g).icon} ${esc(CH.theme(g).name)}</p>
  ${small ? "" : `<p class="ask">${inTeams(g) ? "Vous êtes chauds" : "T'es chaud"} à combien en…</p>`}
  <p class="topic ${small ? "small" : ""}">${esc(CH.subject(g).name)}${small ? "" : " ?"}</p>`;

function bidView(g) {
  const p = CH.current(g), c = S.choice, high = CH.highest(g), auction = CH.isAuction(g);
  const many = !!p.members, leader = auction && high ? g.players.find((x) => g.bids[x.id] === high) : null;
  const ask = leader ? (many ? "vous montez ou vous vous couchez" : "tu montes ou tu te couches")
    : auction ? (many ? "vous ouvrez à combien" : "tu ouvres à combien") : many ? "vous misez combien" : "tu mises combien";
  return `${topic(g)}
    ${leader ? `<p class="high">À battre : <span class="stake" style="--lv:${levelColor(high)}">${high}</span> par ${esc(leader.name)}</p>` : ""}
    <p class="turn">${face(p)} <span>${esc(p.name)}, ${ask}&nbsp;?</span></p>
    <div class="levels">${Array.from({ length: CH.LEVELS }, (_, i) => i + 1).map((n) => `
      <button ${key(n % 10)} style="--lv:${levelColor(n)}" class="${c === n ? "sel" : ""}" aria-pressed="${c === n}" ${CH.taken(g, n) ? `disabled aria-label="${n}, ${auction ? "trop bas" : "déjà pris"}"` : ""} onclick="A.choose(${n})">${n}</button>`).join("")}</div>
    <div class="scale"><span>Tranquille</span><span>Brûlant</span></div>
    <div class="actions"><button ${key("Enter")} onclick="A.bid()" ${c ? "" : "disabled"}>${c ? `${leader ? "Monter à" : "Miser"} ${c}${hint("Enter")}` : leader ? "Choisis plus haut" : "Choisis ta mise"}</button>
    ${leader ? `<button class="secondary" ${key("ArrowDown")} onclick="A.fold()">Se coucher${hint("ArrowDown")}</button>` : ""}
    ${Object.keys(g.bids).length ? "" : `<button class="ghost" onclick="A.skip()">Changer de sujet</button>`}</div>`;
}

// Espaces insécables du français : pas de « ? » ni de « » » tout seul en début de ligne.
const glue = (text) => text.replace(/ ([?!:;»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");

const askLine = (g) => {
  const p = CH.current(g);
  return `<p class="turn">${face(p)} <span>Question à ${pts(g.bids[p.id])} pour ${esc(p.name)}</span></p>
    ${CH.isAuction(g) ? `<p class="muted">Réussi : +${g.bids[p.id]}. Raté : ${CH.losesStake(g) ? `−${g.bids[p.id]}` : 0}.</p>` : ""}
    <p class="q">${glue(esc(CH.question(g).q))}</p>`;
};

function questionView(g) {
  return `${topic(g, true)}${askLine(g)}
    ${S.settings.clock ? `<div class="clock" id="clock" role="timer"><div class="progress"><div style="width:${(clockLeft() / CLOCK_SECONDS) * 100}%"></div></div><span>${clockLeft()} s</span></div>` : ""}
    <div class="actions"><button ${key("Enter")} onclick="A.reveal()">Voir la réponse${hint("Enter")}</button>
    ${g.settings.steal ? `<button class="secondary" ${key("ArrowDown")} onclick="A.giveUp()">${inTeams(g) ? "On sèche" : "Je sèche"}${hint("ArrowDown")}</button>` : ""}</div>`;
}

function stealView(g) {
  const value = CH.stealValue(g.bids[CH.current(g).id]);
  return `${topic(g, true)}${askLine(g)}
    <p><b>Qui tente le vol pour ${pts(value)} ?</b></p>
    <div class="chips">${g.players.filter((p) => CH.canSteal(g, p.id)).map((p) => `
      <button class="chip" onclick="A.steal('${p.id}')">${p.icon} ${esc(p.name)}</button>`).join("")}</div>
    <button class="secondary" style="margin-top:14px" onclick="A.steal(null)">Personne</button>`;
}

function answerView(g) {
  const thief = g.thief && CH.player(g, g.thief);
  return `${topic(g, true)}${askLine(g)}
    <div class="answer"><small>Réponse</small><b>${esc(CH.question(g).a)}</b></div>
    ${g.phase === "missed" ? `<div class="actions"><button ${key("Enter")} onclick="A.acknowledge()">Continuer${hint("Enter")}</button></div>` : `
      ${thief ? `<p class="turn" style="margin:12px 0 0">${face(thief)} ${esc(thief.name)} ${thief.members ? "tentent" : "tente"} le vol</p>` : ""}
      <div class="two"><button class="bad" ${key("ArrowLeft")} onclick="A.judge(false)">${hint("ArrowLeft")}Raté</button><button class="good" ${key("ArrowRight")} onclick="A.judge(true)">Réussi${hint("ArrowRight")}</button></div>`}`;
}

function recapView(g) {
  const label = { round: "Manche suivante", tie: "Égalité : mort subite !", end: "Voir le résultat" }[CH.upcoming(g)];
  return `<h2>Fin de la manche</h2>
    <div class="ranks ${g.players.length > 5 ? "many" : ""}">${g.players.filter((p) => g.order.includes(p.id) || g.gains[p.id]).map((p) => {
      const won = g.gains[p.id] || 0;
      return `<div class="rank">${face(p)}<span class="who"><b>${esc(p.name)}</b></span><span class="gain ${won < 0 ? "minus" : won ? "" : "zero"}">${won > 0 ? "+" : ""}${signed(won)}</span></div>`;
    }).join("")}</div>
    <div class="actions"><button ${key("Enter")} onclick="A.next()">${label}${hint("Enter")}</button></div>`;
}

function endView(g) {
  const r = CH.ranking(g), titles = CH.awards(g);
  return `<div class="end">
    ${card(`${face(r[0], true)}<h2>${esc(r[0].name)} ${r[0].members ? "gagnent" : "gagne"} !</h2>${r[0].members ? `<p>${names(r[0])}</p>` : ""}<p>${pts(r[0].score)} en ${g.round} manche${g.round > 1 ? "s" : ""}</p>`, "winner")}
    ${card(`<h2>Classement</h2>${r.map((p) => `
      <div class="rank"><span class="pos">${1 + r.findIndex((x) => x.score === p.score)}</span>${face(p)}
        <span class="who"><b>${esc(p.name)}</b>${p.members ? `<small class="members">${names(p)}</small>` : ""}${titles[p.id] ? `<small>${titles[p.id].icon} ${titles[p.id].label} : ${titles[p.id].detail}</small>` : ""}</span>
        <b>${pts(p.score)}</b></div>`).join("")}`, "ranking")}
    <div class="end-actions"><button onclick="A.start()">${inTeams(g) ? "Rejouer avec les mêmes équipes" : "Rejouer"}</button>
    ${inTeams(g) ? `<button class="secondary" onclick="A.restartMixed()">Nouvelles équipes et on rejoue</button>` : ""}
    <button class="secondary" onclick="A.toSetup()">${inTeams(g) ? "Changer les équipes ou les joueurs" : "Changer les joueurs ou les thèmes"}</button>
    <button class="ghost" onclick="A.undo()" ${S.before ? "" : "disabled"}>Annuler la dernière action</button></div></div>`;
}

function render() {
  const g = S.game, playing = S.screen === "game";
  const screenKey = playing ? [g.round, g.phase, g.turn, g.subject.theme, g.subject.index].join("|") : "setup";
  const changed = document.getElementById("app").dataset.screen !== screenKey;
  document.documentElement.classList.toggle("playing", playing);
  document.body.classList.toggle("playing", playing);
  Common.render(document.getElementById("app"), playing ? gameView() : setupView(), screenKey);
  if (changed) window.scrollTo(0, 0);
  if (playing) paintClock();
}

function confetti() {
  const box = document.createElement("div");
  box.className = "confetti";
  box.innerHTML = Array.from({ length: 60 }, () => {
    const r = Math.random;
    return `<i style="left:${r() * 100}%;background:hsl(${r() * 360} 85% 60%);animation-duration:${2 + r() * 2}s;animation-delay:${r() * 0.8}s"></i>`;
  }).join("");
  document.body.appendChild(box);
  setTimeout(() => box.remove(), 5000);
}

// ---------- Actions ----------

const saveSetup = () => {
  fitTeams();
  S.moving = null;
  store.set("teams", S.teams);
  store.set("players", S.players);
  store.set("settings", S.settings);
  render();
};

// Premier élément de `list` que personne n'utilise encore.
const free = (list, key) => list.find((x) => !S.players.some((p) => p[key] === x)) ?? list[S.players.length % list.length];

// Installe quelqu'un à la table, avec son avatar habituel s'il est libre.
function seat({ name, icon, hue }) {
  const open = (key, value) => value !== undefined && !S.players.some((p) => p[key] === value);
  S.players.push({
    id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name,
    icon: open("icon", icon) ? icon : free(FACES, "icon"), hue: open("hue", hue) ? hue : free(HUES, "hue"),
  });
}

const A = {
  add() {
    const input = document.getElementById("newname"), name = input.value.trim();
    if (!name || S.players.length >= CH.MAX_PEOPLE) return;
    if (S.players.some((p) => sameName(p.name, name))) return toast("Ce prénom est déjà pris.");
    // Un prénom déjà connu retrouve son avatar.
    seat(S.people.find((p) => sameName(p.name, name)) || { name });
    input.value = "";
    saveSetup();
    document.getElementById("newname")?.focus();
  },
  recall(i) {
    if (S.players.length >= CH.MAX_PEOPLE) return toast("La table est pleine.");
    seat(S.people[i]);
    saveSetup();
  },
  manage() { S.forgetting = !S.forgetting; render(); },
  forget(i) {
    S.people.splice(i, 1);
    store.set("people", S.people);
    render();
  },
  remove(i) { S.players.splice(i, 1); saveSetup(); },
  face(i) {
    const p = S.players[i], used = S.players.map((x) => x.icon), at = FACES.indexOf(p.icon);
    for (let k = 1; k <= FACES.length; k++) {
      const next = FACES[(at + k) % FACES.length];
      if (!used.includes(next)) { p.icon = next; break; }
    }
    saveSetup();
  },
  theme(id) {
    const t = S.settings.themes;
    S.settings.themes = t.includes(id) ? t.filter((x) => x !== id) : [...t, id];
    saveSetup();
  },
  allThemes() { S.settings.themes = S.settings.themes.length === THEMES.length ? [] : ALL_THEMES.slice(); saveSetup(); },
  mode(id) { S.settings.mode = id; saveSetup(); },
  teams(k) { S.settings.teams = k; saveSetup(); },
  // Premier appui : on choisit quelqu'un. Deuxième appui sur un autre : on échange leurs équipes
  // (ou on change d'avis, si c'est un coéquipier).
  pickMember(id) {
    const swapped = S.moving && CH.swapPlayers(S.teams, S.moving, id);
    if (swapped) {
      S.teams = swapped;
      return saveSetup();
    }
    S.moving = S.moving === id ? null : id;
    render();
  },
  moveTo(i) {
    const moved = S.moving && CH.movePlayer(S.teams, S.moving, i);
    if (!moved) return toast("Garde au moins une personne par équipe.");
    S.teams = moved;
    saveSetup();
  },
  shuffleTeams() { S.teams = []; saveSetup(); },
  restartMixed() { S.teams = []; saveSetup(); A.start(); },
  rounds(n) { S.settings.rounds = n; saveSetup(); },
  target(t) { S.settings.target = t; saveSetup(); },
  toggle(key) { S.settings[key] = !S.settings[key]; saveSetup(); },

  start() {
    if (blocker()) return A.toSetup();
    if (S.screen === "setup" && savedGame() && !confirm("Une partie est en cours. L'abandonner et en lancer une nouvelle ?")) return;
    rememberPlayers();
    S.game = CH.newGame(sides(), S.settings, THEMES, store.get("seen", []));
    S.before = null;
    S.choice = null;
    S.screen = "game";
    store.set("game", S.game);
    store.set("seen", S.game.seen);
    syncClock(true);
    render();
  },
  resume() {
    const g = savedGame();
    if (!g) return render();
    S.game = CH.attach(g, THEMES);
    S.before = null;
    S.choice = null;
    S.screen = "game";
    syncClock(true);
    render();
  },
  fullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => toast("Le navigateur a refusé le plein écran."));
  },
  quit() { A.toSetup(); }, // la partie reste enregistrée : « Reprendre » l'attend à l'accueil
  toSetup() {
    S.screen = "setup";
    syncClock();
    render();
  },
  undo() {
    if (!S.before) return;
    S.game = CH.attach(JSON.parse(S.before), THEMES);
    S.before = null;
    S.choice = null;
    store.set("game", S.game);
    syncClock(true);
    render();
  },

  choose(n) { S.choice = n; render(); },
  bid() { const n = S.choice; if (n) play((g) => CH.bid(g, n)); },
  fold() { play(CH.fold); },
  skip() { play(CH.skipSubject); },
  reveal() { play(CH.reveal); },
  giveUp() { play(CH.giveUp); },
  steal(id) { play((g) => CH.steal(g, id)); },
  judge(ok) { play((g) => CH.judge(g, ok)); },
  acknowledge() { play(CH.acknowledge); },
  next() {
    play(CH.next);
    if (S.game.phase === "end") confetti();
  },
};

// Clavier : chaque touche actionne le bouton qui la porte. Une touche gardée enfoncée ne compte qu'une fois,
// et Entrée sur un bouton déjà sélectionné garde son effet normal.
document.addEventListener("keydown", (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest("input")) return;
  if (e.key === "Enter" && e.target.closest("button, a, summary")) return;
  // Chiffres du haut d'un clavier français : e.key donne « & », e.code donne « Digit1 ».
  const name = /^(Digit|Numpad)\d$/.test(e.code) ? e.code.slice(-1) : e.key.length === 1 ? e.key.toLowerCase() : e.key;
  const button = [...document.querySelectorAll("#app [data-key]")].find((b) => b.dataset.key === name);
  if (!button || button.disabled || !button.offsetParent) return;
  e.preventDefault();
  button.click();
});
document.addEventListener("fullscreenchange", render);

render();
