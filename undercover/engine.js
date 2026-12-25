// Règles d'Undercover, sans aucune interface : utilisées en mode 1 téléphone
// et par l'hôte en mode en ligne. Les fonctions modifient `state` directement.
const UC = (() => {
  const ROLE_LABEL = { civil: "Civil", undercover: "Undercover", white: "Mr. White" };

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function normalize(s) {
    return (s || "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/œ/g, "oe");
  }

  // Forme comparable d'une réponse : sans article, ponctuation, espaces ni pluriel.
  function simplify(s) {
    return normalize(s)
      .replace(/[’']/g, " ")
      .replace(/^(les?|la|l|une?|des|du|d)\s+/, "")
      .split(/[^a-z0-9]+/)
      .map((w) => (w.length > 3 ? w.replace(/[sx]$/, "") : w))
      .join("");
  }

  // Nombre de lettres à changer pour passer de a à b.
  function distance(a, b) {
    let row = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) {
        next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      row = next;
    }
    return row[b.length];
  }

  // Accepte une petite faute de frappe, mais jamais le mot de l'Undercover.
  function isRightGuess(state, guess) {
    const g = simplify(guess);
    const word = simplify(state.civilWord);
    if (!g) return false;
    if (g === word) return true;
    const typos = word.length >= 9 ? 2 : word.length >= 5 ? 1 : 0;
    const d = distance(g, word);
    return d <= typos && d < distance(g, simplify(state.underWord));
  }

  const pairKey = (pair) => pair.slice().sort().join("|");

  // Tire une paire qui n'est pas dans `recent` (clés des dernières parties).
  function pickPair(recent) {
    const fresh = WORD_PAIRS.filter((p) => !recent.includes(pairKey(p)));
    const list = fresh.length ? fresh : WORD_PAIRS;
    return shuffle(list[Math.floor(Math.random() * list.length)]);
  }

  function defaultCounts(n) {
    if (n <= 4) return { undercover: 1, white: 0 };
    if (n <= 6) return { undercover: 1, white: 1 };
    if (n <= 9) return { undercover: 2, white: 1 };
    return { undercover: 3, white: 1 };
  }

  // Au moins 1 infiltré, au moins 2 civils, et jamais moins de civils que d'infiltrés.
  function countsValid(n, undercover, white) {
    const civils = n - undercover - white;
    return n >= 3 && undercover >= 0 && white >= 0 && undercover + white >= 1 && civils >= 2 && civils >= undercover + white;
  }

  function newGame(players, settings, recent = []) {
    let civilWord, underWord;
    if (settings.civil && settings.under) {
      civilWord = settings.civil.trim();
      underWord = settings.under.trim();
    } else {
      [civilWord, underWord] = pickPair(recent);
    }

    const roles = shuffle([
      ...Array(settings.undercover).fill("undercover"),
      ...Array(settings.white).fill("white"),
      ...Array(players.length - settings.undercover - settings.white).fill("civil"),
    ]);

    const state = {
      phase: "play",
      round: 1,
      civilWord,
      underWord,
      players: players.map((p, i) => ({
        id: p.id,
        name: p.name,
        role: roles[i],
        word: roles[i] === "civil" ? civilWord : roles[i] === "undercover" ? underWord : null,
        alive: true,
      })),
      order: [],
      votes: {},
      candidates: null,
      tieCount: 0,
      eliminated: null,
      whiteGuess: null,
      winner: null,
      message: "",
    };
    state.order = speakingOrder(state);
    return state;
  }

  // Ordre de parole aléatoire. Mr. White ne commence jamais, et parle rarement en 2e :
  // il n'aurait qu'un seul indice pour bluffer. « Rarement » et pas « jamais », sinon
  // le 2e joueur serait innocenté d'office. Le même joueur n'ouvre pas deux tours de suite.
  function speakingOrder(state) {
    const alive = shuffle(alivePlayers(state));
    const previous = state.order[0];
    const starters = alive.filter((p) => p.role !== "white");
    const first = starters.find((p) => p.id !== previous) || starters[0] || alive[0];
    const rest = shuffle(alive.filter((p) => p !== first));
    if (rest.length > 2 && rest[0].role === "white" && Math.random() < 0.5) {
      const others = rest.map((_, i) => i).filter((i) => rest[i].role !== "white");
      if (others.length) {
        const j = others[Math.floor(Math.random() * others.length)];
        [rest[0], rest[j]] = [rest[j], rest[0]];
      }
    }
    return [first, ...rest].map((p) => p.id);
  }

  const player = (state, id) => state.players.find((p) => p.id === id);
  const alivePlayers = (state) => state.players.filter((p) => p.alive);

  function startVote(state) {
    state.phase = "vote";
    state.votes = {};
    state.candidates = null;
    state.tieCount = 0;
    state.message = "";
  }

  function castVote(state, voterId, targetId) {
    const voter = player(state, voterId);
    const target = player(state, targetId);
    if (state.phase !== "vote" || !voter || !voter.alive || !target || !target.alive) return;
    if (voterId === targetId) return;
    if (state.candidates && !state.candidates.includes(targetId)) return;
    state.votes[voterId] = targetId;
  }

  function allVoted(state) {
    return alivePlayers(state).every((p) => state.votes[p.id]);
  }

  // Dépouillement. Égalité : on revote entre les ex-aequo, puis tirage au sort.
  function resolveVote(state) {
    const count = {};
    Object.values(state.votes).forEach((id) => (count[id] = (count[id] || 0) + 1));
    const max = Math.max(0, ...Object.values(count));
    if (max === 0) return;
    state.message = "";
    const top = Object.keys(count).filter((id) => count[id] === max);
    if (top.length > 1 && state.tieCount === 0) {
      state.tieCount = 1;
      state.candidates = top;
      state.votes = {};
      state.message = "Égalité ! Nouveau vote entre : " + top.map((id) => player(state, id).name).join(", ");
      return;
    }
    const chosen = top[Math.floor(Math.random() * top.length)];
    if (top.length > 1) state.message = "Encore égalité : tirage au sort.";
    eliminate(state, chosen);
  }

  function eliminate(state, id) {
    const p = player(state, id);
    p.alive = false;
    state.eliminated = id;
    state.votes = {};
    state.candidates = null;
    if (p.role === "white") {
      state.phase = "guess";
    } else {
      afterElimination(state);
    }
  }

  function submitWhiteGuess(state, guess) {
    if (state.phase !== "guess") return;
    state.whiteGuess = guess;
    if (isRightGuess(state, guess)) {
      state.winner = "white";
      state.phase = "end";
    } else {
      afterElimination(state);
    }
  }

  function afterElimination(state) {
    const alive = alivePlayers(state);
    const civils = alive.filter((p) => p.role === "civil").length;
    const infiltres = alive.length - civils;
    if (infiltres === 0) state.winner = "civils";
    else if (civils <= 1) state.winner = "infiltres";
    state.phase = state.winner ? "end" : "result";
  }

  function nextRound(state) {
    state.round++;
    state.order = speakingOrder(state);
    state.eliminated = null;
    state.whiteGuess = null;
    state.message = "";
    state.phase = "play";
  }

  const WINNER_LABEL = {
    civils: "🎉 Les Civils gagnent !",
    infiltres: "🕵️ Les infiltrés gagnent !",
    white: "👻 Mr. White a deviné le mot et gagne !",
  };

  return {
    ROLE_LABEL, WINNER_LABEL, shuffle, normalize, pairKey, isRightGuess, defaultCounts, countsValid, newGame, player, alivePlayers,
    startVote, castVote, allVoted, resolveVote, eliminate, submitWhiteGuess, nextRound,
  };
})();
