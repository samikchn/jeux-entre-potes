// Parties automatiques sur les quatre moteurs de jeu : cherche les plantages et les blocages.
// Usage : node fuzz.js <dossier du projet> [nombre de parties]
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = process.argv[2], N = +(process.argv[3] || 300);
const load = (...files) => {
  const ctx = vm.createContext({ console, Math, Date, JSON, Object, Array, Number, String, Set, Map });
  // `const X = ...` au niveau du script n'est pas visible hors du script : on les expose à la fin
  const code = files.map((f) => fs.readFileSync(path.join(root, f), "utf8")).join("\n;\n");
  const names = [...code.matchAll(/^const (\w+) =/gm)].map((m) => m[1]);
  vm.runInContext(code + `\n;this.__x = {${names.join(",")}};`, ctx);
  return ctx.__x;
};
const rnd = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[rnd(a.length)];
const errors = {};
const note = (game, e) => { const k = game + " : " + String(e && e.stack ? e.stack.split("\n").slice(0, 3).join(" | ") : e); errors[k] = (errors[k] || 0) + 1; };

// ---------- Empire ----------
{
  const { EM, SPACES } = load("empire/board.js", "empire/engine.js");
  let ended = 0, stuck = 0;
  for (let n = 0; n < N; n++) {
    const np = 2 + rnd(5);
    const players = Array.from({ length: np }, (_, i) => ({ id: "p" + i, name: "J" + i, bot: true }));
    const g = EM.newGame(players, { mode: n % 2 ? "tours" : "faillite", maxRounds: 10 + rnd(30), events: n % 3 === 0 });
    let now = 1e6, steps = 0;
    try {
      while (g.stage !== "end" && steps++ < 60000) {
        now += 900;
        // Un joueur au hasard fait parfois n'importe quoi (abandon, offres bizarres, actions hors tour)
        if (Math.random() < 0.004) EM.act(g, pick(g.players).id, "bankrupt", {}, now);
        if (Math.random() < 0.02) EM.act(g, pick(g.players).id, "bid", { amount: pick([NaN, -5, 1e9, "abc", undefined, 30, 55.5]) }, now);
        if (Math.random() < 0.02) EM.act(g, pick(g.players).id, "propose", pick([{}, { to: "p0" }, { to: "p1", give: { props: [1], cash: -3 }, get: { props: "x", cash: NaN } }, { to: "zz", give: { props: [], cash: 10 }, get: { props: [], cash: 0 } }]), now);
        if (Math.random() < 0.02) EM.act(g, pick(g.players).id, pick(["sellProp", "sellLevel", "build"]), { space: pick([rnd(SPACES.length), -1, 999, "a", undefined]) }, now);
        if (Math.random() < 0.01) EM.act(g, pick(g.players).id, pick(["payDebt", "endTurn", "buy", "auction", "roll", "jailPay", "jailCard", "respond", "cancelTrade"]), {}, now);
        const a = EM.tick(g, now), b = EM.botStep(g, now);
        // invariants
        for (const p of g.players) if (!Number.isFinite(p.cash) || p.cash < 0) throw new Error("argent invalide : " + p.cash);
        if (!Number.isFinite(g.pot) || g.pot < 0) throw new Error("cagnotte invalide : " + g.pot);
        if (g.stage === "debt" && !g.debt) throw new Error("étape dette sans dette");
        if (g.stage !== "auction" && g.auction) throw new Error("enchère fantôme (étape " + g.stage + ")");
        if (g.auction && !Number.isFinite(g.auction.bid)) throw new Error("enchère invalide : " + g.auction.bid);
        if (EM.current(g).bankrupt && g.stage !== "end") throw new Error("le joueur du tour est en faillite");
        if (!a && !b && g.stage !== "auction" && g.stage !== "end") { stuck++; note("Empire", "partie bloquée à l'étape " + g.stage); break; }
      }
      if (g.stage === "end") ended++; else if (steps >= 60000) note("Empire", "partie sans fin");
    } catch (e) { note("Empire", e); }
  }
  console.log(`Empire : ${ended}/${N} parties terminées`);
}

// ---------- Loup-Garou ----------
{
  const { LG, ROLES } = load("loup-garou/roles.js", "loup-garou/engine.js");
  const special = Object.keys(ROLES).filter((r) => r !== "villageois");
  let ended = 0, tried = 0;
  for (let n = 0; n < N * 3; n++) {
    const np = 4 + rnd(12);
    const comp = { loup: 1 + rnd(2) };
    for (const r of special) if (r !== "loup" && Math.random() < 0.45) comp[r] = 1;
    if (LG.compositionError(np, comp)) continue;
    tried++;
    const players = Array.from({ length: np }, (_, i) => ({ id: "p" + i, name: "J" + i }));
    try {
      const g = LG.newGame(players, comp);
      let steps = 0;
      while (g.phase !== "end" && steps++ < 3000) {
        const alive = LG.alive(g);
        if (g.phase === "night") {
          const todo = LG.pending(g);
          if (!todo.length) { LG.advance(g); continue; }
          const t = pick(todo), others = alive.filter((p) => p.id !== t.pid);
          const tg = () => pick(alive).id;
          let data = { target: tg() };
          if (t.kind === "cupidon") data = { targets: [tg(), tg()] };
          if (t.kind === "flute") data = { targets: [pick(others)?.id, pick(others)?.id].filter(Boolean) };
          if (t.kind === "infect") data = { yes: Math.random() < 0.5 };
          if (t.kind === "pyromane") data = pick([{}, { target: tg() }, { ignite: true }]);
          if (t.kind === "sorciere") data = pick([{}, { heal: LG.wolfVictims(g)[0] }, { kill: tg() }]);
          if (Math.random() < 0.1) data = {};
          const before = LG.pending(g).length;
          LG.act(g, t.pid, t.kind, data);
          // choix refusé plusieurs fois : l'hôte passe (bouton « ne plus attendre »)
          if (g.phase === "night" && LG.pending(g).length === before && Math.random() < 0.3) LG.advance(g);
        } else if (g.phase === "hunter") {
          LG.hunterShoot(g, g.hunters[0], Math.random() < 0.8 ? pick(alive)?.id : null);
        } else if (g.phase === "day") {
          LG.dayVote(g, pick([null, pick(alive).id, pick(g.players).id, "inconnu"]));
        } else throw new Error("phase inconnue : " + g.phase);
        if (g.lovers && new Set(g.lovers.map((id) => LG.P(g, id).alive)).size > 1 && g.phase !== "hunter") throw new Error("un seul amoureux est mort");
      }
      if (g.phase === "end") ended++; else note("Loup-Garou", "partie sans fin (" + g.phase + ")");
    } catch (e) { note("Loup-Garou", e); }
  }
  console.log(`Loup-Garou : ${ended}/${tried} parties terminées`);
}

// ---------- Undercover ----------
{
  const { UC, WORD_PAIRS, WORD_PAIRS_EN } = load("undercover/words.js", "undercover/words-en.js", "undercover/engine.js");
  const check = (ok, msg) => { if (!ok) note("Undercover", msg); };
  const group = (n) => Array.from({ length: n }, (_, i) => ({ id: "p" + i, name: "J" + i }));

  // Mots : paires complètes, sans doublon, mots bien différents
  for (const list of [WORD_PAIRS, WORD_PAIRS_EN]) {
  const keys = list.map((p) => UC.pairKey(p.map(UC.normalize)));
  check(new Set(keys).size === keys.length, "paire de mots en double : " + keys.filter((k, i) => keys.indexOf(k) !== i));
  for (const p of list) {
    check(p.length === 2 && p.every((w) => w && w.trim() === w && w.length <= 30), "paire invalide : " + p);
    for (const [a, b] of [p, [p[1], p[0]]]) {
      check(UC.isRightGuess({ civilWord: a, underWord: b }, a), "bonne réponse refusée : " + a);
      check(!UC.isRightGuess({ civilWord: a, underWord: b }, b), "mot de l'Undercover accepté : " + a + " / " + b);
    }
  }
  }
  check(UC.isRightGuess({ civilWord: "Eclipse", underWord: "Northern lights" }, "the eclipse"), "article anglais refusé");
  const english = UC.newGame(group(4), { undercover: 1, white: 0 }, [], WORD_PAIRS_EN).civilWord;
  check(WORD_PAIRS_EN.some((p) => p.includes(english)), "mots anglais non utilisés");

  // Traduction : chaque texte de l'interface existe en anglais, avec les mêmes {0}, {1}…
  {
    const read = (f) => fs.readFileSync(path.join(root, "undercover", f), "utf8");
    const EN = vm.runInNewContext("(" + read("lang.js").match(/const EN = (\{[\s\S]*?\n\});|const EN = (\{[\s\S]*?\r?\n\});/).slice(1).find(Boolean) + ")");
    const used = [...read("app.js").matchAll(/\btr\("([^"]+)"/g), ...read("app.js").matchAll(/"([^"]*(?:gagne(?:nt)? !|bonne réponse !|raté\.))"/g), ...read("engine.js").matchAll(/text: "([^"]+)"/g)].map((m) => m[1]);
    const marks = (s) => (s.match(/\{\d\}/g) || []).sort().join();
    for (const k of new Set(used)) check(EN[k] && marks(EN[k]) === marks(k), "texte sans traduction : " + k);
    for (const k of Object.keys(EN)) check(used.includes(k) || k === "Civil", "traduction inutilisée : " + k);
    console.log(`Undercover : ${new Set(used).size} textes traduits, ${WORD_PAIRS_EN.length} paires anglaises`);
  }

  // Réponse de Mr. White : articles, accents, pluriel et petite faute acceptés
  const guess = (g, civilWord = "Éclipse", underWord = "Aurore boréale") => UC.isRightGuess({ civilWord, underWord }, g);
  for (const g of ["eclipse", "L'éclipse", "une eclipse", "Eclipses", "eclipce"]) check(guess(g), "réponse refusée : " + g);
  for (const g of ["", "  ", "le", "aurore boréale", "ellipsoide"]) check(!guess(g), "réponse acceptée à tort : « " + g + " »");

  // Mr. White : jamais 1er, et pas plus souvent 2e que les autres, à tous les tours
  for (const np of [5, 6, 8, 10]) {
    let first = 0, second = 0, same = 0, total = 0;
    for (let i = 0; i < 3000; i++) {
      const s = UC.newGame(group(np), { undercover: 1, white: 1 });
      for (let r = 0; r < 2; r++) {
        const at = s.order.findIndex((id) => UC.player(s, id).role === "white");
        total++; first += at === 0; second += at === 1;
        const before = s.order[0];
        UC.nextRound(s);
        same += s.order[0] === before;
        check(new Set(s.order).size === np, "ordre de parole incomplet");
      }
    }
    check(!first, "Mr. White parle en premier");
    check(!same, "le même joueur ouvre deux tours de suite");
    check(second / total < 0.7 / (np - 1), `Mr. White trop souvent 2e à ${np} joueurs`);
    console.log(`Undercover : Mr. White 2e dans ${((second / total) * 100).toFixed(0)} % des tours à ${np} joueurs`);
  }

  // Pas deux fois les mêmes mots tant qu'il en reste
  const seen = [];
  for (let i = 0; i < WORD_PAIRS.length; i++) {
    const s = UC.newGame(group(4), { undercover: 1, white: 0 }, seen);
    seen.push(UC.pairKey([s.civilWord, s.underWord]));
  }
  check(new Set(seen).size === WORD_PAIRS.length, "mots répétés trop tôt");
  check(UC.newGame(group(4), { undercover: 1, white: 0 }, seen).civilWord, "plus de mots quand tout est déjà sorti");

  let ended = 0, tried = 0;
  for (let n = 0; n < N * 3; n++) {
    const np = 3 + rnd(10), c = Math.random() < 0.5 ? UC.defaultCounts(np) : { undercover: rnd(4), white: rnd(2) };
    if (!UC.countsValid(np, c.undercover, c.white)) continue;
    tried++;
    try {
      const s = UC.newGame(Array.from({ length: np }, (_, i) => ({ id: "p" + i, name: "J" + i })), c);
      if (UC.player(s, s.order[0]).role === "white") throw new Error("Mr. White parle en premier");
      let steps = 0;
      while (s.phase !== "end" && steps++ < 2000) {
        const alive = UC.alivePlayers(s);
        if (s.phase === "play") UC.startVote(s);
        else if (s.phase === "vote") {
          for (const p of alive) UC.castVote(s, p.id, pick(s.candidates || alive.map((x) => x.id)));
          if (UC.allVoted(s) || Math.random() < 0.3) UC.resolveVote(s);
        } else if (s.phase === "guess") UC.submitWhiteGuess(s, Math.random() < 0.3 ? s.civilWord.toUpperCase() + " " : "nimporte");
        else if (s.phase === "result") UC.nextRound(s);
        else throw new Error("phase inconnue : " + s.phase);
      }
      if (s.phase === "end" && s.winner) ended++; else note("Undercover", "partie sans fin (" + s.phase + ")");
    } catch (e) { note("Undercover", e); }
  }
  console.log(`Undercover : ${ended}/${tried} parties terminées`);
}

// ---------- T'es chaud ? ----------
{
  const { CH, THEMES } = load("chaud/questions.js", "chaud/engine.js");
  const check = (ok, msg) => { if (!ok) note("T'es chaud", msg); };
  const asked = new Set();
  let total = 0;
  for (const t of THEMES) for (const s of t.subjects) {
    check(!/[?!…]|^(le|la|les) |^l'/i.test(s.name), `« ${s.name} » se lit mal après « T'es chaud à combien en… »`);
    check(s.q.length === CH.LEVELS, `« ${s.name} » n'a pas ${CH.LEVELS} questions`);
    for (const [q, a] of s.q) {
      total++;
      check(q && a && q.trim() === q && a.trim() === a, `question ou réponse vide dans « ${s.name} »`);
      check(!asked.has(s.name + q), `question en double : ${q}`);
      asked.add(s.name + q);
    }
  }
  check(new Set(THEMES.map((t) => t.id)).size === THEMES.length, "deux thèmes ont le même id");

  const group = (n) => Array.from({ length: n }, (_, i) => ({ id: "p" + i, name: "J" + i }));
  const all = THEMES.map((t) => t.id);

  // Aucun sujet ne revient tant qu'il en reste
  const nb = THEMES.reduce((s, t) => s + t.subjects.length, 0);
  let seen = [];
  for (let i = 0; i < nb; i++) seen = CH.newGame(group(2), { target: 50, steal: true, themes: all }, THEMES, seen).seen;
  check(new Set(seen).size === nb, "sujets répétés trop tôt");

  // Vol : la moitié des points, arrondie au-dessus
  const v = CH.newGame(group(2), { target: 50, steal: true, themes: all }, THEMES);
  CH.bid(v, 7); check(!CH.bid(v, 7), "deux joueurs ont la même mise"); CH.bid(v, 2);
  check(!CH.judge(v, true), "jugement accepté avant la réponse");
  CH.giveUp(v); check(!CH.steal(v, "p0"), "on peut se voler soi-même");
  CH.steal(v, "p1"); CH.judge(v, true);
  check(v.players[0].score === 0 && v.players[1].score === 4, "points du vol faux");

  // Enchères : monter ou se coucher, un seul répond, raté = mise perdue
  const auction = { mode: "auction", target: 50, steal: true, themes: all };
  const e = CH.newGame(group(3), auction, THEMES);
  check(!CH.fold(e), "on peut se coucher avant l'ouverture");
  CH.bid(e, 4); check(!CH.bid(e, 4) && !CH.bid(e, 3), "enchère acceptée sans monter");
  CH.fold(e); CH.bid(e, 6); check(CH.current(e).id === "p0", "le joueur couché reparle");
  CH.fold(e); check(e.phase === "question" && CH.current(e).id === "p2", "le mauvais joueur répond");
  check(!CH.giveUp(e), "vol possible aux enchères");
  CH.reveal(e); CH.judge(e, false);
  check(e.phase === "recap" && e.players.map((p) => p.score).join() === "0,0,-6", "points faux après un raté aux enchères");
  const soft = CH.newGame(group(2), { ...auction, minus: false }, THEMES);
  CH.bid(soft, 5); CH.fold(soft); CH.reveal(soft); CH.judge(soft, false);
  check(soft.phase === "recap" && soft.players.every((p) => p.score === 0), "points perdus alors que l'option est coupée");
  const d = CH.newGame(group(4), auction, THEMES);
  CH.bid(d, 2); CH.bid(d, 10); check(d.phase === "question" && CH.current(d).id === "p1", "10 ne termine pas l'enchère");
  CH.reveal(d); CH.judge(d, true); check(d.players.map((p) => p.score).join() === "0,10,0,0", "points faux après un réussi aux enchères");

  // Équipes : tout le monde placé une seule fois, tailles équilibrées, tirage vraiment varié
  const balanced = (teams, ids) => {
    const sizes = teams.map((t) => t.length);
    return teams.flat().sort().join() === ids.slice().sort().join() && Math.min(...sizes) > 0 && Math.max(...sizes) - Math.min(...sizes) <= 1;
  };
  for (const k of CH.TEAM_COUNTS) for (let n = 0; n <= CH.MAX_PEOPLE; n++) {
    let ids = group(n).map((p) => p.id), teams = CH.fitTeams([], ids, k);
    if (n <= k) { check(teams.length === 0, `${k} équipes à ${n} joueurs`); continue; }
    check(teams.length === k && balanced(teams, ids), `équipes mal réparties (${n} joueurs, ${k} équipes)`);
    const before = JSON.stringify(teams);
    check(JSON.stringify(CH.fitTeams(teams, ids, k)) === before, "équipes changées sans raison");
    const more = CH.fitTeams(teams, [...ids, "new"], k);
    check(balanced(more, [...ids, "new"]) && teams.every((t, i) => t.every((id) => more[i].includes(id))), "l'arrivée d'un joueur casse les équipes");
    ids = ids.filter((_, i) => i !== rnd(n));
    if (ids.length > k) check(balanced(CH.fitTeams(teams, ids, k), ids), "équipes bancales après un départ");
  }
  // À la main : déplacer, échanger, et garder ce choix quand quelqu'un arrive ou part
  const hand = [["a", "b"], ["c", "d"], ["e"]];
  check(JSON.stringify(CH.movePlayer(hand, "a", 1)) === '[["b"],["c","d","a"],["e"]]', "déplacement à la main faux");
  check(CH.movePlayer(hand, "e", 0) === null && CH.movePlayer(hand, "a", 9) === null && CH.movePlayer(hand, "a", 0) === null, "déplacement impossible accepté");
  check(JSON.stringify(CH.swapPlayers(hand, "a", "e")) === '[["e","b"],["c","d"],["a"]]', "échange à la main faux");
  check(CH.swapPlayers(hand, "a", "b") === null, "échange entre coéquipiers");
  const uneven = [["a", "b", "c", "d"], ["e"]];
  check(JSON.stringify(CH.fitTeams(uneven, ["a", "b", "c", "d", "e"], 2)) === JSON.stringify(uneven), "équipes inégales choisies à la main défaites");
  check(JSON.stringify(CH.fitTeams(uneven, ["a", "b", "c", "e"], 2)) === '[["a","b","c"],["e"]]', "un départ défait le choix à la main");
  check(CH.fitTeams(uneven, ["a", "b", "c", "d"], 2).every((t) => t.length), "équipe laissée vide après un départ");

  // À 5 joueurs et 2 équipes, chaque paire doit se retrouver ensemble dans 40 % des tirages
  const draws = 20000, pairs = {}, big = [0, 0];
  for (let i = 0; i < draws; i++) CH.drawTeams(["a", "b", "c", "d", "e"], 2).forEach((t, k) => {
    if (t.length === 3) big[k]++;
    t.sort().forEach((x, a) => t.slice(a + 1).forEach((y) => (pairs[x + y] = (pairs[x + y] || 0) + 1)));
  });
  check(Object.keys(pairs).length === 10 && Object.values(pairs).every((c) => Math.abs(c / draws - 0.4) < 0.03), "tirage des équipes déséquilibré");
  check(Math.abs(big[0] / draws - 0.5) < 0.03, "la première équipe est favorisée");

  let ended = 0, ties = 0;
  const rounds = { auction: [0, 0], classic: [0, 0] };
  for (let n = 0; n < N * 3; n++) {
    try {
      const np = 2 + rnd(9), mode = n % 2 ? "auction" : "classic", steal = mode === "classic" && Math.random() < 0.7, minus = Math.random() < 0.5;
      let g = CH.newGame(group(np), { mode, target: pick(CH.TARGETS), rounds: pick(CH.ROUNDS), minus, steal, themes: all.filter(() => Math.random() < 0.4).concat(pick(all)) }, THEMES);
      let steps = 0, tied = false;
      while (g.phase !== "end" && steps++ < 20000) {
        // Actions sans rapport avec l'étape : elles doivent être refusées ou sans danger
        if (Math.random() < 0.05) CH.bid(g, pick([0, 11, 2.5, "3", NaN, undefined]));
        if (Math.random() < 0.05) CH.steal(g, pick(["zz", undefined]));
        // Fermer et rouvrir la page en pleine partie
        if (Math.random() < 0.05) g = CH.attach(JSON.parse(JSON.stringify(g)), THEMES);
        let ok = true;
        if (g.phase === "bid") {
          if (Math.random() < 0.05) CH.skipSubject(g);
          ok = mode === "auction" && CH.highest(g) && Math.random() < 0.6 ? CH.fold(g) : CH.bid(g, pick([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((l) => !CH.taken(g, l))));
        } else if (g.phase === "question") {
          const { q, a } = CH.question(g);
          if (!q || !a) throw new Error("question introuvable");
          ok = steal && Math.random() < 0.4 ? CH.giveUp(g) : CH.reveal(g);
        } else if (g.phase === "steal") ok = CH.steal(g, pick([null, ...g.players.filter((p) => CH.canSteal(g, p.id)).map((p) => p.id)]));
        else if (g.phase === "answer") ok = CH.judge(g, Math.random() < 0.5);
        else if (g.phase === "missed") ok = CH.acknowledge(g);
        else if (g.phase === "recap") {
          const will = CH.upcoming(g);
          ok = CH.next(g);
          if ((will === "end") !== (g.phase === "end")) throw new Error("fin mal annoncée");
          if (g.tie) tied = true;
        } else throw new Error("étape inconnue : " + g.phase);
        if (!ok) throw new Error("action refusée à l'étape " + g.phase);
        for (const p of g.players) if (!Number.isInteger(p.score) || ((mode === "classic" || !minus) && p.score < 0)) throw new Error("score invalide : " + p.score);
      }
      if (g.phase !== "end") { note("T'es chaud", "partie sans fin (" + g.phase + ")"); continue; }
      const r = CH.ranking(g);
      if ((mode === "classic" ? r[0].score < g.settings.target : g.round < g.settings.rounds || (!tied && g.round > g.settings.rounds)) || r[0].score === r[1].score) throw new Error("vainqueur invalide");
      CH.awards(g);
      ended++; rounds[mode][0] += g.round; rounds[mode][1]++; if (tied) ties++;
    } catch (e) { note("T'es chaud", e); }
  }
  console.log(`T'es chaud : ${ended}/${N * 3} parties terminées, ${Object.entries(rounds).map(([m, [s, c]]) => `${(s / c).toFixed(1)} manches en ${m}`).join(", ")}, ${ties} morts subites, ${total} questions`);
}

const list = Object.entries(errors).sort((a, b) => b[1] - a[1]);
console.log(list.length ? "\nPROBLÈMES :\n" + list.map(([k, v]) => `  ${v}×  ${k}`).join("\n") : "\nAucun problème trouvé.");
