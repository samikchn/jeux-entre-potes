// Interface de « T'es chaud ? » : un seul téléphone posé au milieu ou qu'on se passe.
// La partie est enregistrée sur le téléphone à chaque action : on peut fermer la page et reprendre.
const { esc, toast } = Common;

const FACES = ["🦊", "🐸", "🐼", "🦁", "🐙", "🦄", "🐝", "🐧", "🦖", "🐨", "🦩", "🐢", "🐯", "🦈", "🐔", "🦋"];
const HUES = [18, 145, 265, 45, 330, 200, 90, 230, 355, 170];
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
  settings: { target: 50, steal: true, clock: true, themes: ALL_THEMES, ...store.get("settings", {}) },
  game: null,
  before: null, // copie de la partie avant la dernière action, pour « Annuler »
  choice: null, // mise touchée mais pas encore validée
};
S.settings.themes = S.settings.themes.filter((id) => ALL_THEMES.includes(id));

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
const pts = (n) => `${n} pt${n > 1 ? "s" : ""}`;

function setupView() {
  const n = S.players.length, chosen = S.settings.themes.length, saved = savedGame();
  const subjects = THEMES.filter((t) => S.settings.themes.includes(t.id)).reduce((s, t) => s + t.subjects.length, 0);
  const ready = n >= CH.MIN_PLAYERS && chosen > 0;
  return `
    <p class="center muted">Mise de 1 à 10 sur ce que tu crois savoir. Plus tu mises, plus la question pique.</p>
    ${saved ? card(`
      <h2>Partie en cours</h2>
      <p class="muted">Manche ${saved.round} · ${CH.ranking(saved).map((p) => `${esc(p.name)} ${p.score}`).join(", ")}</p>
      <button onclick="A.resume()">Reprendre la partie</button>`) : ""}
    ${card(`
      <h2>Joueurs (${n})</h2>
      <ul class="players">${S.players.map((p, i) => `
        <li><button class="face-btn" style="--h:${p.hue}" onclick="A.face(${i})" aria-label="Changer l'avatar de ${esc(p.name)}">${p.icon}</button>
          <span class="name">${esc(p.name)}</span>
          <button class="icon ghost" onclick="A.remove(${i})" aria-label="Retirer ${esc(p.name)}">✕</button></li>`).join("")}
      </ul>
      ${n < CH.MAX_PLAYERS ? `
      <div class="row">
        <input id="newname" placeholder="Prénom" aria-label="Prénom du joueur" maxlength="14" autocomplete="off" enterkeyhint="done" onkeydown="if(event.key==='Enter')A.add()">
        <button onclick="A.add()">Ajouter</button>
      </div>` : `<p class="muted">La table est pleine (10 joueurs).</p>`}
      ${n ? `<p class="muted" style="margin:8px 0 0">Touche un avatar pour le changer.</p>` : ""}`)}
    ${card(`
      <div class="head"><h2>Thèmes (${chosen})</h2>
        <button class="link" onclick="A.allThemes()">${chosen === THEMES.length ? "Tout retirer" : "Tout choisir"}</button></div>
      <div class="chips">${THEMES.map((t) => {
        const on = S.settings.themes.includes(t.id);
        return `<button class="chip ${on ? "on" : ""}" aria-pressed="${on}" onclick="A.theme('${t.id}')">${t.icon} ${esc(t.name)}</button>`;
      }).join("")}</div>
      <p class="muted" style="margin:12px 0 0">${subjects * CH.LEVELS} questions dans cette sélection.</p>`)}
    ${card(`
      <h2>Réglages</h2>
      <div class="setting"><div class="label">Objectif<small>Points pour gagner</small></div>
        <div class="seg">${CH.TARGETS.map((t) => `<button class="chip ${S.settings.target === t ? "on" : ""}" aria-pressed="${S.settings.target === t}" onclick="A.target(${t})">${t}</button>`).join("")}</div></div>
      ${toggle("steal", "Vol", "Si tu sèches, un autre peut répondre pour la moitié des points")}
      ${toggle("clock", "Chrono", `${CLOCK_SECONDS} secondes par question`)}`)}
    <button onclick="A.start()" ${ready ? "" : "disabled"}>Lancer la partie</button>
    ${ready ? "" : `<p class="muted center">${n < CH.MIN_PLAYERS ? "Il faut au moins 2 joueurs." : "Choisis au moins un thème."}</p>`}
    ${card(`<details id="rules"><summary><b>Les règles</b></summary>
      <p style="margin-top:8px">Un sujet tombe : « T'es chaud à combien en… Fromages ? ». Chacun mise de 1 à 10. Une mise déjà prise est bloquée pour les autres.</p>
      <p>Chacun reçoit ensuite une question de son niveau. Un pote la lit à voix haute, puis le groupe juge la réponse : réussi, tu gagnes ta mise ; raté, zéro.</p>
      <p>Si tu sèches, un autre joueur peut voler la question pour la moitié des points (arrondie au-dessus).</p>
      <p style="margin:0">Quand quelqu'un atteint l'objectif, on finit la manche et le meilleur score gagne. En cas d'égalité, les premiers se départagent en mort subite.</p></details>`)}
    <p class="center"><a href="../">Tous les jeux</a></p>`;
}

const toggle = (key, label, help) => `
  <div class="setting"><div class="label">${label}<small>${help}</small></div>
    <button class="chip ${S.settings[key] ? "on" : ""}" aria-pressed="${!!S.settings[key]}" aria-label="${label}" onclick="A.toggle('${key}')">${S.settings[key] ? "Oui" : "Non"}</button></div>`;

function boardView(g) {
  const cur = g.phase === "recap" ? null : CH.current(g).id;
  return `<ul class="board ${g.players.length > 5 ? "many" : ""}">${g.players.map((p) => {
    const bid = g.bids[p.id], out = !g.order.includes(p.id);
    const done = g.phase !== "bid" && (g.phase === "recap" || g.order.indexOf(p.id) < g.turn);
    return `<li class="${p.id === cur ? "now" : ""} ${out ? "out" : ""}">${face(p)}
      <span class="who"><b>${esc(p.name)}</b><small>${pts(p.score)}</small></span>
      ${bid ? `<span class="stake ${done ? "done" : ""}" style="--lv:${levelColor(bid)}" aria-label="Mise : ${bid}">${bid}</span>` : ""}
      <span class="fill" style="width:${Math.min(100, (p.score / g.settings.target) * 100)}%"></span></li>`;
  }).join("")}</ul>`;
}

function gameView() {
  const g = S.game;
  if (g.phase === "end") return endView(g);
  const views = { bid: bidView, question: questionView, steal: stealView, answer: answerView, missed: answerView, recap: recapView };
  return `
    <div class="bar"><b>${g.tie ? "Mort subite" : `Manche ${g.round}`}</b>
      <button class="secondary" onclick="A.undo()" ${S.before ? "" : "disabled"}>Annuler</button>
      <button class="secondary" onclick="A.quit()">Quitter</button></div>
    ${boardView(g)}
    ${card(views[g.phase](g), "play")}`;
}

const topic = (g, small = false) => `
  <p class="theme">${CH.theme(g).icon} ${esc(CH.theme(g).name)}</p>
  ${small ? "" : `<p class="ask">T'es chaud à combien en…</p>`}
  <p class="topic ${small ? "small" : ""}">${esc(CH.subject(g).name)}${small ? "" : " ?"}</p>`;

function bidView(g) {
  const p = CH.current(g), c = S.choice;
  return `${topic(g)}
    <p class="turn">${face(p)} ${esc(p.name)}, tu mises combien ?</p>
    <div class="levels">${Array.from({ length: CH.LEVELS }, (_, i) => i + 1).map((n) => `
      <button style="--lv:${levelColor(n)}" class="${c === n ? "sel" : ""}" aria-pressed="${c === n}" ${CH.taken(g, n) ? `disabled aria-label="${n}, déjà pris"` : ""} onclick="A.choose(${n})">${n}</button>`).join("")}</div>
    <div class="scale"><span>Tranquille</span><span>Brûlant</span></div>
    <button onclick="A.bid()" ${c ? "" : "disabled"}>${c ? `Miser ${c}` : "Choisis ta mise"}</button>
    ${Object.keys(g.bids).length ? "" : `<button class="ghost" onclick="A.skip()">Changer de sujet</button>`}`;
}

const askLine = (g) => {
  const p = CH.current(g);
  return `<p class="turn">${face(p)} <span>Question à ${pts(g.bids[p.id])} pour ${esc(p.name)}</span></p>
    <p class="q">${esc(CH.question(g).q)}</p>`;
};

function questionView(g) {
  return `${topic(g, true)}${askLine(g)}
    ${S.settings.clock ? `<div class="clock" id="clock" role="timer"><div class="progress"><div style="width:${(clockLeft() / CLOCK_SECONDS) * 100}%"></div></div><span>${clockLeft()} s</span></div>` : ""}
    <button onclick="A.reveal()">Voir la réponse</button>
    ${g.settings.steal ? `<button class="secondary" onclick="A.giveUp()">Je sèche</button>` : ""}`;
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
    ${g.phase === "missed" ? `<button onclick="A.acknowledge()">Continuer</button>` : `
      ${thief ? `<p class="turn" style="margin:12px 0 0">${face(thief)} ${esc(thief.name)} tente le vol</p>` : ""}
      <div class="two"><button class="bad" onclick="A.judge(false)">Raté</button><button class="good" onclick="A.judge(true)">Réussi</button></div>`}`;
}

function recapView(g) {
  const label = { round: "Manche suivante", tie: "Égalité : mort subite !", end: "Voir le résultat" }[CH.upcoming(g)];
  return `<h2>Fin de la manche</h2>
    ${g.players.filter((p) => g.order.includes(p.id) || g.gains[p.id]).map((p) => {
      const won = g.gains[p.id] || 0;
      return `<div class="rank">${face(p)}<span class="who"><b>${esc(p.name)}</b></span><span class="gain ${won ? "" : "zero"}">${won ? "+" : ""}${won}</span></div>`;
    }).join("")}
    <button onclick="A.next()">${label}</button>`;
}

function endView(g) {
  const r = CH.ranking(g), titles = CH.awards(g);
  return `
    ${card(`${face(r[0], true)}<h2>${esc(r[0].name)} gagne !</h2><p>${pts(r[0].score)} en ${g.round} manche${g.round > 1 ? "s" : ""}</p>`, "winner")}
    ${card(`<h2>Classement</h2>${r.map((p) => `
      <div class="rank"><span class="pos">${1 + r.findIndex((x) => x.score === p.score)}</span>${face(p)}
        <span class="who"><b>${esc(p.name)}</b>${titles[p.id] ? `<small>${titles[p.id].icon} ${titles[p.id].label} : ${titles[p.id].detail}</small>` : ""}</span>
        <b>${pts(p.score)}</b></div>`).join("")}`)}
    <button onclick="A.start()">Rejouer</button>
    <button class="secondary" onclick="A.toSetup()">Changer les joueurs ou les thèmes</button>
    <button class="ghost" onclick="A.undo()" ${S.before ? "" : "disabled"}>Annuler la dernière action</button>`;
}

function render() {
  const g = S.game, playing = S.screen === "game";
  const key = playing ? [g.round, g.phase, g.turn, g.subject.theme, g.subject.index].join("|") : "setup";
  const changed = document.getElementById("app").dataset.screen !== key;
  document.body.classList.toggle("playing", playing);
  Common.render(document.getElementById("app"), playing ? gameView() : setupView(), key);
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
  store.set("players", S.players);
  store.set("settings", S.settings);
  render();
};

// Premier élément de `list` que personne n'utilise encore.
const free = (list, key) => list.find((x) => !S.players.some((p) => p[key] === x)) ?? list[0];

const A = {
  add() {
    const input = document.getElementById("newname"), name = input.value.trim();
    if (!name || S.players.length >= CH.MAX_PLAYERS) return;
    if (S.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) return toast("Ce prénom est déjà pris.");
    S.players.push({ id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name, icon: free(FACES, "icon"), hue: free(HUES, "hue") });
    input.value = "";
    saveSetup();
    document.getElementById("newname")?.focus();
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
  target(t) { S.settings.target = t; saveSetup(); },
  toggle(key) { S.settings[key] = !S.settings[key]; saveSetup(); },

  start() {
    if (S.screen === "setup" && savedGame() && !confirm("Une partie est en cours. L'abandonner et en lancer une nouvelle ?")) return;
    S.game = CH.newGame(S.players, S.settings, THEMES, store.get("seen", []));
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

render();
