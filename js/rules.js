// Die Spielregeln, ganz ohne Bild und Ton. Felder sind durchnummeriert:
// 0 ist oben links, danach Zeile für Zeile.
const Rules = (() => {
  const LINES = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const SLANTS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const AROUND = [...LINES, ...SLANTS];
  const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];

  function start(level) {
    const state = { size: level.map.length, heroes: [], stars: [], pawns: [], rocks: [], guards: [], king: null, piece: level.piece || "r" };
    const lists = { R: "heroes", "*": "stars", p: "pawns", "#": "rocks", r: "guards" };
    level.map.join("").split("").forEach((sign, square) => {
      if (sign === "k") state.king = square;
      else if (lists[sign]) state[lists[sign]].push(square);
    });
    return state;
  }

  function step(state, square, [dx, dy]) {
    const x = (square % state.size) + dx;
    const y = Math.floor(square / state.size) + dy;
    return x < 0 || y < 0 || x >= state.size || y >= state.size ? null : y * state.size + x;
  }

  // Alle Felder, die ein Turm (oder mit anderen Linien Läufer und Dame) von "from" aus sieht, samt dem ersten Hindernis.
  function rookSees(state, from, ignoreKing = false, lines = LINES) {
    const blocked = new Set([...state.heroes, ...state.pawns, ...state.rocks, ...state.guards]);
    if (state.king !== null && !ignoreKing) blocked.add(state.king);
    const seen = [];
    for (const line of lines) {
      let square = step(state, from, line);
      while (square !== null) {
        seen.push(square);
        if (blocked.has(square)) break;
        square = step(state, square, line);
      }
    }
    return seen;
  }

  function heroMoves(state, hero) {
    const notAllowed = [...state.heroes, ...state.rocks, state.king];
    const from = state.heroes[hero];
    const near = (steps) => steps.map((d) => step(state, from, d)).filter((s) => s !== null);
    const sees = {
      r: () => rookSees(state, from),
      b: () => rookSees(state, from, false, SLANTS),
      q: () => rookSees(state, from, false, AROUND),
      n: () => near(JUMPS),
      k: () => near(AROUND),
      p: () => pawnMoves(state, from, near),
    }[state.piece]();
    return sees.filter((s) => !notAllowed.includes(s));
  }

  // Der Bauer geht nach oben, vom Start aus auch zwei Felder, und schlägt nur schräg.
  function pawnMoves(state, from, near) {
    const free = (s) => s !== undefined && ![...state.pawns, ...state.rocks, ...state.guards].includes(s);
    const [ahead] = near([[0, -1]]);
    const [twice] = near([[0, -2]]);
    const isStart = Math.floor(from / state.size) === state.size - 2;
    return [
      ...(free(ahead) ? [ahead] : []),
      ...(isStart && free(ahead) && free(twice) ? [twice] : []),
      ...near([[-1, -1], [1, -1]]).filter((s) => state.pawns.includes(s) || state.guards.includes(s)),
    ];
  }

  // Felder, auf denen ein Gegner-Turm uns erwischt.
  function dangerSquares(state) {
    return new Set(state.guards.flatMap((g) => rookSees(state, g)).filter((s) => !state.rocks.includes(s)));
  }

  // Felder, die unsere Türme bewachen. Dorthin darf der König nicht.
  function guardedSquares(state) {
    return new Set(state.heroes.flatMap((h) => rookSees(state, h, true)));
  }

  function kingMoves(state) {
    return AROUND.map((d) => step(state, state.king, d)).filter((target) => {
      if (target === null || state.rocks.includes(target)) return false;
      const after = { ...state, king: target, heroes: state.heroes.filter((h) => h !== target) };
      return !guardedSquares(after).has(target);
    });
  }

  // Der König schlägt einen Turm, wenn er kann. Sonst läuft er auf den nächsten Turm zu.
  function chooseKingMove(state, moves) {
    const distance = (a, b) => Math.max(
      Math.abs((a % state.size) - (b % state.size)),
      Math.abs(Math.floor(a / state.size) - Math.floor(b / state.size)));
    const nearest = (square) => Math.min(...state.heroes.map((h) => distance(square, h)));
    return [...moves].sort((a, b) => nearest(a) - nearest(b) || a - b)[0];
  }

  // Führt einen Zug aus. "result" ist:
  //   illegal | caught (geschlagen) | stalemate (Patt) | ok | win
  function play(state, hero, to) {
    if (!heroMoves(state, hero).includes(to)) return { result: "illegal" };
    const moved = {
      ...state,
      heroes: state.heroes.map((h, i) => (i === hero ? to : h)),
      stars: state.stars.filter((s) => s !== to),
      pawns: state.pawns.filter((s) => s !== to),
      guards: state.guards.filter((s) => s !== to),
    };

    if (moved.king !== null) {
      const moves = kingMoves(moved);
      if (moves.length === 0) {
        const attacked = guardedSquares(moved).has(moved.king);
        return { result: attacked ? "win" : "stalemate", moved, state: moved };
      }
      const target = chooseKingMove(moved, moves);
      if (moved.heroes.includes(target)) return { result: "caught", moved, by: moved.king, at: target };
      return { result: "ok", moved, state: { ...moved, king: target } };
    }

    const by = moved.guards.find((g) => rookSees(moved, g).includes(to));
    if (by !== undefined) return { result: "caught", moved, by, at: to };
    const done = moved.stars.length === 0 && moved.pawns.length === 0;
    return { result: done ? "win" : "ok", moved, state: moved };
  }

  // Sucht den kürzesten Weg zum Ziel. Liefert die Liste der Züge oder null.
  function solve(startState) {
    const key = (s) => [s.heroes, s.stars, s.pawns, s.guards, s.king].join("|");
    const seen = new Set([key(startState)]);
    let level = [{ state: startState, path: [] }];
    while (level.length) {
      const next = [];
      for (const { state, path } of level) {
        for (let hero = 0; hero < state.heroes.length; hero++) {
          for (const to of heroMoves(state, hero)) {
            const outcome = play(state, hero, to);
            const newPath = [...path, { hero, to }];
            if (outcome.result === "win") return newPath;
            if (outcome.result !== "ok" || seen.has(key(outcome.state))) continue;
            seen.add(key(outcome.state));
            next.push({ state: outcome.state, path: newPath });
          }
        }
      }
      level = next;
    }
    return null;
  }

  // 3 Kronen für den kürzesten Weg, 2 für fast perfekt, sonst 1.
  function crowns(moves, par) {
    return moves <= par ? 3 : moves <= par + 2 ? 2 : 1;
  }

  return { start, heroMoves, dangerSquares, guardedSquares, kingMoves, play, solve, crowns };
})();

if (typeof module !== "undefined") module.exports = Rules;
