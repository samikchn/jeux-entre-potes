// Règles de « T'es chaud ? », sans aucune interface. Les fonctions modifient `g` directement et
// renvoient true si l'action est acceptée, false si elle n'a pas de sens à ce moment-là.
//
// Deux modes :
// - « auction » (enchères) : un sujet tombe, le premier annonce une mise, les suivants montent ou
//   se couchent. Le dernier en course répond seul. Réussi : il gagne sa mise. Raté : il la
//   perd (le score peut passer sous zéro), ou rien si l'option `minus` est coupée. Pas de vol.
// - « classic » : un sujet tombe, chacun mise de 1 à 10 (une mise déjà prise est bloquée), puis
// chacun répond à la question de son niveau. Réussi : on gagne sa mise. Raté : zéro.
// Étapes : bid (mises) → question ⇄ steal (vol) → answer (réponse affichée ;
// missed si personne n'a tenté le vol) → recap → … → end
const CH = (() => {
  const MIN_PLAYERS = 2, MAX_PLAYERS = 10, LEVELS = 10;
  const TARGETS = [30, 50, 80]; // classique : points à atteindre
  const ROUNDS = [10, 15, 25]; // enchères : nombre de manches (les scores redescendent, un objectif serait trop long)
  const MAX_PEOPLE = 20, TEAM_COUNTS = [2, 3, 4, 5]; // en équipes, une équipe joue comme un seul joueur

  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const subjectKey = (themeId, i) => themeId + ":" + i;
  const player = (g, id) => g.players.find((p) => p.id === id);
  const current = (g) => player(g, g.order[g.turn]);
  const theme = (g) => g.themesData.find((t) => t.id === g.subject.theme);
  const subject = (g) => theme(g).subjects[g.subject.index];
  const question = (g) => {
    const [q, a] = subject(g).q[g.bids[current(g).id] - 1];
    return { q, a };
  };
  const stealValue = (bid) => Math.ceil(bid / 2);

  // ---------- Équipes ----------

  function shuffle(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Assez de monde pour que toutes les équipes aient quelqu'un, et qu'au moins une soit à plusieurs.
  const teamsPossible = (people, count) => TEAM_COUNTS.includes(count) && people > count;

  // Tire `count` équipes au hasard, à une personne près de la même taille. ids : les joueurs.
  function drawTeams(ids, count) {
    const teams = Array.from({ length: count }, () => []);
    // L'ordre des équipes est tiré aussi : sinon les premières auraient toujours les joueurs en plus.
    const seats = shuffle(teams);
    shuffle(ids).forEach((id, i) => seats[i % count].push(id));
    return teams;
  }

  const gap = (teams) => Math.max(...teams.map((t) => t.length)) - Math.min(...teams.map((t) => t.length));

  // Garde les équipes quand un joueur arrive (il rejoint une des plus petites) ou part. On ne
  // déplace quelqu'un que pour remplir une équipe vide, ou pour rééquilibrer des équipes qui
  // l'étaient : des tailles inégales choisies à la main sont respectées.
  function fitTeams(teams, ids, count) {
    if (!teamsPossible(ids.length, count)) return [];
    if (teams.length !== count) return drawTeams(ids, count);
    const kept = teams.map((t) => t.filter((id) => ids.includes(id)));
    for (const id of ids.filter((x) => !kept.some((t) => t.includes(x)))) {
      const min = Math.min(...kept.map((t) => t.length));
      pick(kept.filter((t) => t.length === min)).push(id);
    }
    const wasEven = gap(teams) <= 1;
    while (kept.some((t) => !t.length) || (wasEven && gap(kept) > 1)) {
      const bySize = kept.slice().sort((a, b) => b.length - a.length), from = bySize[0];
      bySize[count - 1].push(from.splice(Math.floor(Math.random() * from.length), 1)[0]);
    }
    return kept;
  }

  // Déplace un joueur vers l'équipe numéro `to`. null si c'est impossible (équipe vidée).
  function movePlayer(teams, id, to) {
    const from = teams.findIndex((t) => t.includes(id));
    if (from < 0 || !teams[to] || from === to || teams[from].length === 1) return null;
    return teams.map((t, i) => (i === from ? t.filter((x) => x !== id) : i === to ? [...t, id] : t));
  }

  // Échange deux joueurs d'équipes différentes.
  function swapPlayers(teams, a, b) {
    const ta = teams.findIndex((t) => t.includes(a)), tb = teams.findIndex((t) => t.includes(b));
    if (ta < 0 || tb < 0 || ta === tb) return null;
    return teams.map((t) => t.map((x) => (x === a ? b : x === b ? a : x)));
  }

  const isAuction = (g) => g.settings.mode === "auction";
  // Une réponse ratée fait-elle perdre la mise ? (une partie enregistrée avant l'option : oui)
  const losesStake = (g) => isAuction(g) && g.settings.minus !== false;

  // players : [{ id, name, icon, hue }] (ou des équipes, avec `members` : les prénoms) ; settings : { mode, target, rounds, minus, steal, themes: [ids] }
  // seen : sujets déjà tombés dans les parties précédentes (du plus ancien au plus récent).
  function newGame(players, settings, themesData, seen = []) {
    if (players.length < MIN_PLAYERS || players.length > MAX_PLAYERS) throw new Error("nombre de joueurs invalide");
    const themes = themesData.filter((t) => settings.themes.includes(t.id));
    if (!themes.length) throw new Error("aucun thème choisi");
    const g = {
      players: players.map((p) => ({ ...p, score: 0, bidSum: 0, asked: 0, ok: 0, lost: 0, stolen: 0 })),
      settings: { mode: settings.mode === "auction" ? "auction" : "classic", target: settings.target, rounds: settings.rounds || ROUNDS[1], minus: settings.minus !== false, steal: !!settings.steal && settings.mode !== "auction", themes: themes.map((t) => t.id) },
      seen: seen.slice(),
      round: 0, phase: "bid", subject: null, order: [], turn: 0, bids: {}, folded: [], thief: null, gains: {}, tie: null,
    };
    // Données des questions : jamais enregistrées avec la partie (voir attach).
    attach(g, themesData);
    startRound(g);
    return g;
  }

  // Rebranche les questions sur une partie relue depuis une sauvegarde.
  function attach(g, themesData) {
    Object.defineProperty(g, "themesData", { value: themesData, enumerable: false, configurable: true });
    return g;
  }

  // Tire un sujet pas encore vu, en changeant de thème si possible. Quand tout est vu, on
  // oublie les plus anciens.
  function drawSubject(g) {
    const all = g.themesData.filter((t) => g.settings.themes.includes(t.id))
      .flatMap((t) => t.subjects.map((_, index) => ({ theme: t.id, index })));
    const isSeen = (s) => g.seen.includes(subjectKey(s.theme, s.index));
    let fresh = all.filter((s) => !isSeen(s));
    if (!fresh.length) {
      const last = g.subject && subjectKey(g.subject.theme, g.subject.index);
      const keys = new Set(all.map((s) => subjectKey(s.theme, s.index)));
      g.seen = g.seen.filter((k) => !keys.has(k) || k === last);
      fresh = all.filter((s) => !isSeen(s));
      if (!fresh.length) fresh = all;
    }
    const other = fresh.filter((s) => !g.subject || s.theme !== g.subject.theme);
    const pool = other.length ? other : fresh;
    // On tire d'abord le thème, pour qu'un gros thème ne sorte pas plus souvent.
    const themeId = pick([...new Set(pool.map((s) => s.theme))]);
    g.subject = pick(pool.filter((s) => s.theme === themeId));
    g.seen.push(subjectKey(g.subject.theme, g.subject.index));
  }

  function startRound(g) {
    g.round++;
    // Le premier à miser change à chaque manche. En mort subite, seuls les ex æquo jouent.
    const ids = g.players.map((p) => p.id);
    const shift = (g.round - 1) % ids.length;
    const turned = ids.slice(shift).concat(ids.slice(0, shift));
    g.order = g.tie ? turned.filter((id) => g.tie.includes(id)) : turned;
    g.turn = 0;
    g.bids = {};
    g.folded = [];
    g.gains = {};
    g.thief = null;
    g.phase = "bid";
    drawSubject(g);
  }

  // Mise la plus haute de la manche (0 si personne n'a encore misé).
  const highest = (g) => Math.max(0, ...Object.values(g.bids));
  // Mise impossible : déjà prise (classique) ou pas plus haute que la dernière (enchères).
  const taken = (g, level) => (isAuction(g) ? level <= highest(g) : Object.values(g.bids).includes(level));

  // Change de sujet, tant que personne n'a misé.
  function skipSubject(g) {
    if (g.phase !== "bid" || Object.keys(g.bids).length) return false;
    drawSubject(g);
    return true;
  }

  function bid(g, level) {
    if (g.phase !== "bid" || !Number.isInteger(level) || level < 1 || level > LEVELS || taken(g, level)) return false;
    g.bids[current(g).id] = level;
    if (isAuction(g)) return advanceAuction(g);
    g.turn++;
    if (g.turn >= g.order.length) {
      g.turn = 0;
      g.phase = "question";
    }
    return true;
  }

  // Se coucher : possible dès que quelqu'un a ouvert.
  function fold(g) {
    if (g.phase !== "bid" || !isAuction(g) || !highest(g)) return false;
    g.folded.push(current(g).id);
    return advanceAuction(g);
  }

  // Au suivant encore en course ; s'il n'en reste qu'un, ou si quelqu'un a dit 10, il répond.
  function advanceAuction(g) {
    const active = (id) => !g.folded.includes(id);
    if (highest(g) === LEVELS || g.order.filter(active).length === 1) {
      g.turn = g.order.findIndex((id) => g.bids[id] === highest(g));
      g.phase = "question";
      return true;
    }
    do g.turn = (g.turn + 1) % g.order.length; while (!active(g.order[g.turn]));
    return true;
  }

  function reveal(g) {
    if (g.phase !== "question") return false;
    g.phase = "answer";
    return true;
  }

  // Le joueur sèche : les autres peuvent tenter de voler, avant que la réponse s'affiche.
  function giveUp(g) {
    if (g.phase !== "question" || !g.settings.steal) return false;
    g.phase = "steal";
    return true;
  }

  // id : le voleur, ou null si personne ne tente.
  function steal(g, id) {
    if (g.phase !== "steal") return false;
    if (id !== null && (!player(g, id) || id === current(g).id || !canSteal(g, id))) return false;
    g.thief = id;
    // Personne ne tente : on montre quand même la réponse avant de passer à la suite.
    g.phase = id === null ? "missed" : "answer";
    return true;
  }

  // En mort subite, seuls les joueurs encore en course peuvent voler.
  const canSteal = (g, id) => id !== current(g).id && (!g.tie || g.tie.includes(id));

  // Le groupe dit si la réponse était bonne.
  function judge(g, ok) {
    if (g.phase !== "answer") return false;
    settle(g, ok);
    return true;
  }

  // Après « personne ne tente » : la réponse a été montrée, on enchaîne.
  function acknowledge(g) {
    if (g.phase !== "missed") return false;
    settle(g, false);
    return true;
  }

  function settle(g, ok) {
    const p = current(g), stake = g.bids[p.id];
    p.asked++;
    p.bidSum += stake;
    if (ok && !g.thief) {
      p.ok++;
      p.score += stake;
      g.gains[p.id] = (g.gains[p.id] || 0) + stake;
    } else {
      p.lost += stake;
      if (ok) {
        const t = player(g, g.thief), value = stealValue(stake);
        t.score += value;
        t.stolen++;
        g.gains[t.id] = (g.gains[t.id] || 0) + value;
      } else if (losesStake(g)) {
        p.score -= stake;
        g.gains[p.id] = -stake;
      }
    }
    g.thief = null;
    g.turn++;
    g.phase = isAuction(g) || g.turn >= g.order.length ? "recap" : "question";
  }

  const ranking = (g) => g.players.slice().sort((a, b) => b.score - a.score);

  // La partie peut-elle s'arrêter après cette manche (hors égalité en tête) ?
  const finished = (g) => (isAuction(g) ? g.round >= g.settings.rounds : ranking(g)[0].score >= g.settings.target);

  // Fin de manche. Une égalité en tête relance une
  // manche de mort subite entre les ex æquo.
  function next(g) {
    if (g.phase !== "recap") return false;
    const r = ranking(g), best = r[0].score;
    if (finished(g)) {
      const leaders = r.filter((p) => p.score === best);
      if (leaders.length === 1) {
        g.phase = "end";
        return true;
      }
      g.tie = leaders.map((p) => p.id);
    }
    startRound(g);
    return true;
  }

  // Ce que fera `next` : "end", "tie" ou "round".
  function upcoming(g) {
    const r = ranking(g);
    if (!finished(g)) return "round";
    return r[1] && r[1].score === r[0].score ? "tie" : "end";
  }

  // Les titres du bilan, un par joueur au maximum : { id: { icon, label, detail } }.
  function awards(g) {
    const out = {};
    const give = (list, score, make) => {
      const best = list.filter((p) => !out[p.id] && score(p) > 0).sort((a, b) => score(b) - score(a))[0];
      if (best) out[best.id] = make(best);
    };
    const played = g.players.filter((p) => p.asked > 0);
    const avg = (p) => p.bidSum / p.asked;
    give(played, (p) => p.lost, (p) => ({ icon: "🎈", label: "Gros melon", detail: `${p.lost} pts misés pour rien` }));
    give(g.players, (p) => p.stolen, (p) => ({ icon: "🥷", label: "Pickpocket", detail: `${p.stolen} ${p.stolen > 1 ? "questions volées" : "question volée"}` }));
    give(played.filter((p) => p.ok / p.asked >= 0.5), (p) => p.ok / p.asked, (p) => ({ icon: "🎯", label: "Valeur sûre", detail: `${Math.round((p.ok / p.asked) * 100)} % de réussite` }));
    give(played.filter((p) => avg(p) <= 5), (p) => LEVELS + 1 - avg(p), (p) => ({ icon: "🐢", label: "Petit joueur", detail: `mise moyenne ${avg(p).toFixed(1).replace(".", ",")}` }));
    return out;
  }

  return {
    MIN_PLAYERS, MAX_PLAYERS, MAX_PEOPLE, LEVELS, TARGETS, ROUNDS, TEAM_COUNTS, teamsPossible, drawTeams, fitTeams, movePlayer, swapPlayers, newGame, attach, player, current, theme, subject, question, stealValue, taken, highest, isAuction, losesStake,
    skipSubject, bid, fold, reveal, giveUp, steal, canSteal, judge, acknowledge, next, upcoming, ranking, awards,
  };
})();
