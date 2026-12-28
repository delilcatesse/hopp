// Knurrs Kopf: ein kleiner Schachcomputer. Er rechnet ein paar Züge voraus und
// zählt Material und gute Felder. Rochade und en passant kennt er nur am Anfang der Suche.
const Engine = (() => {
  const VALUE = { p: 100, n: 310, b: 325, r: 500, q: 900, k: 0 };
  const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const WAYS = { n: KNIGHT, b: DIAGONAL, r: STRAIGHT, q: [...DIAGONAL, ...STRAIGHT], k: [...DIAGONAL, ...STRAIGHT] };
  const MATE = 100000;
  const toIndex = (name) => (8 - Number(name[1])) * 8 + name.charCodeAt(0) - 97;

  // Brett: 64 Felder, null oder { t: Typ, w: ist weiß }
  function readBoard(chess) {
    return chess.board().flat().map((p) => (p ? { t: p.type, w: p.color === "w" } : null));
  }

  function movesOf(board, white, onlyCaptures) {
    const list = [];
    for (let s = 0; s < 64; s++) {
      const piece = board[s];
      if (!piece || piece.w !== white) continue;
      const x = s & 7, y = s >> 3;
      if (piece.t === "p") {
        const dy = white ? -1 : 1;
        const to = s + 8 * dy;
        if (to < 0 || to > 63) continue;
        const last = y + dy === 0 || y + dy === 7;
        if (!board[to] && (!onlyCaptures || last)) {
          list.push([s, to]);
          if (!onlyCaptures && y === (white ? 6 : 1) && !board[to + 8 * dy]) list.push([s, to + 8 * dy]);
        }
        if (x > 0 && board[to - 1] && board[to - 1].w !== white) list.push([s, to - 1]);
        if (x < 7 && board[to + 1] && board[to + 1].w !== white) list.push([s, to + 1]);
        continue;
      }
      const slides = piece.t === "b" || piece.t === "r" || piece.t === "q";
      for (const [dx, dy] of WAYS[piece.t]) {
        for (let cx = x + dx, cy = y + dy; cx >= 0 && cx < 8 && cy >= 0 && cy < 8; cx += dx, cy += dy) {
          const to = cy * 8 + cx;
          const target = board[to];
          if (target ? target.w !== white : !onlyCaptures) list.push([s, to]);
          if (target || !slides) break;
        }
      }
    }
    return list;
  }

  function make(board, [from, to]) {
    const taken = board[to];
    const piece = board[from];
    board[to] = piece.t === "p" && (to < 8 || to > 55) ? { t: "q", w: piece.w } : piece;
    board[from] = null;
    return [piece, taken];
  }
  function unmake(board, [from, to], [piece, taken]) {
    board[from] = piece;
    board[to] = taken;
  }

  // Wert der Stellung aus Sicht von Weiß
  function evaluate(board) {
    let score = 0;
    let heavy = 0;
    for (const p of board) if (p && p.t !== "p" && p.t !== "k") heavy += VALUE[p.t];
    const endgame = heavy < 2600;
    const kings = {};
    for (let s = 0; s < 64; s++) {
      const p = board[s];
      if (!p) continue;
      const x = s & 7;
      const y = p.w ? 7 - (s >> 3) : s >> 3; // 0 = eigene Grundreihe
      const center = 6 - (Math.abs(x - 3.5) + Math.abs(y - 3.5));
      let value = VALUE[p.t];
      if (p.t === "p") value += endgame ? y * 12 : [-3, -3, 4, 12, 12, -5, -4, -4][x] * Math.min(y, 3) + (x > 1 && x < 5 ? center * 4 : 0);
      else if (p.t === "n" || p.t === "b") value += center * 7 - (y === 0 ? 12 : 0);
      else if (p.t === "q") value += center;
      else if (p.t === "k") { value += endgame ? center * 8 : (y === 0 ? 20 : -20 * y) + (x === 6 || x === 2 ? 25 : 0); kings[p.w] = s; }
      score += p.w ? value : -value;
    }
    // Bei klarem Vorteil den gegnerischen König an den Rand und in die Enge treiben.
    if (endgame && Math.abs(score) > 400 && kings[true] !== undefined && kings[false] !== undefined) {
      const loser = kings[score < 0];
      const winner = kings[score > 0];
      const edge = Math.abs((loser & 7) - 3.5) + Math.abs((loser >> 3) - 3.5);
      const gap = Math.abs((loser & 7) - (winner & 7)) + Math.abs((loser >> 3) - (winner >> 3));
      score += Math.sign(score) * (edge * 12 - gap * 5);
    }
    return score;
  }

  const order = (board, list) => list.sort((a, b) => gain(board, b) - gain(board, a));
  const gain = (board, [from, to]) => (board[to] ? VALUE[board[to].t] * 10 - VALUE[board[from].t] + 10000 : 0);

  function isAttacked(board, square, byWhite) {
    return movesOf(board, byWhite, true).some(([, to]) => to === square);
  }

  function search(board, white, depth, alpha, beta, ply) {
    const quiet = depth <= 0;
    let best = -Infinity;
    if (quiet) {
      best = evaluate(board) * (white ? 1 : -1);
      if (best >= beta || depth < -4) return best;
      alpha = Math.max(alpha, best);
    }
    let legal = false;
    for (const move of order(board, movesOf(board, white, quiet))) {
      if (board[move[1]]?.t === "k") return MATE - ply; // König könnte geschlagen werden: Zug davor war verboten
      const undo = make(board, move);
      const score = -search(board, !white, depth - 1, -beta, -alpha, ply + 1);
      unmake(board, move, undo);
      if (score > -MATE + ply + 2) legal = true;
      best = Math.max(best, score);
      alpha = Math.max(alpha, score);
      if (alpha >= beta) break;
    }
    if (!quiet && !legal) {
      const king = board.findIndex((p) => p?.t === "k" && p.w === white);
      if (best <= -MATE + ply + 2 || best === -Infinity) return isAttacked(board, king, !white) ? -MATE + ply + 1 : 0;
    }
    return best;
  }

  // Bewertet alle erlaubten Züge, bester zuerst. score gilt für die Seite am Zug.
  function rank(chess, depth) {
    const white = chess.turn() === "w";
    const moves = chess.moves({ verbose: true });
    return moves.map((move) => {
      chess.move(move);
      let score;
      if (chess.isCheckmate()) score = MATE;
      else if (chess.isDraw() || chess.isThreefoldRepetition()) score = 0;
      else score = -search(readBoard(chess), !white, depth - 1, -Infinity, Infinity, 1);
      if (move.isKingsideCastle() || move.isQueensideCastle()) score += 30;
      if (move.promotion && move.promotion !== "q") score -= 5;
      chess.undo();
      return { move, score };
    }).sort((a, b) => b.score - a.score);
  }

  // Wie ein Anfänger, der nicht hinschaut: Er sieht nur den eigenen Zug und was er
  // dabei schlägt, aber nicht, was danach passiert.
  function rankBlind(chess) {
    const white = chess.turn() === "w";
    return chess.moves({ verbose: true }).map((move) => {
      chess.move(move);
      let score = evaluate(readBoard(chess)) * (white ? 1 : -1);
      if (chess.inCheck()) score += 25; // Schach geben macht Spaß
      if (move.isKingsideCastle() || move.isQueensideCastle()) score += 40;
      chess.undo();
      return { move, score };
    });
  }

  // Knurrs Zug.
  //   blind = Anteil der Züge, bei denen er nicht aufpasst (0 bis 1)
  //   slip  = wie ungenau er sonst spielt, in Hundertstel-Bauern
  //   depth = wie viele Züge er vorausrechnet
  // Direkt nach einem Schlagzug passt er etwas besser auf, wie echte Spieler auch.
  function choose(chess, { depth = 2, slip = 0, blind = 0 } = {}) {
    const recapture = chess.history({ verbose: true }).at(-1)?.captured;
    const careless = Math.random() < blind * (recapture ? 0.5 : 1);
    const ranked = careless ? rankBlind(chess) : rank(chess, depth);
    if (!careless && (ranked[0].score >= MATE - 10 || !slip)) return ranked[0].move;
    const fuzz = careless ? Math.max(slip, 90) : slip;
    return ranked.map(({ move, score }) => ({ move, score: score + Math.random() * fuzz })).sort((a, b) => b.score - a.score)[0].move;
  }

  // Die Stärken von Knurr. elo ist gemessen, nicht geschätzt (siehe tools/strength).
  const LEVELS = {
    sanft: { elo: 350, depth: 2, slip: 250, blind: 0.9 }, // für die allererste Partie, nicht gemessen
    leicht: { elo: 500, depth: 2, slip: 200, blind: 0.75 },
    mittel: { elo: 750, depth: 2, slip: 90, blind: 0.25 },
    schwer: { elo: 900, depth: 2, slip: 70, blind: 0.12 },
    profi: { elo: 1900, depth: 3 },
  };

  // Gemessene Punkte [Elo, blind, slip, depth], leicht geglättet. Dazwischen wird gemischt.
  const SCALE = [
    [500, 0.75, 200, 2], [625, 0.58, 150, 2], [710, 0.4, 120, 2], [760, 0.25, 90, 2],
    [840, 0.15, 80, 2], [900, 0.12, 70, 2], [1250, 0.1, 50, 3], [1610, 0.04, 30, 3], [1900, 0, 0, 3],
  ];
  // Einstellungen für einen Gegner mit ungefähr dieser Elo
  function forElo(wanted) {
    const elo = Math.max(SCALE[0][0] - 150, Math.min(SCALE.at(-1)[0], wanted));
    const i = Math.max(1, SCALE.findIndex(([e]) => e >= elo));
    const [a, b] = [SCALE[i - 1], SCALE[i]];
    const share = (elo - a[0]) / (b[0] - a[0]); // unter 500 wird über den ersten Punkt hinaus verlängert
    const mix = (n) => a[n] + (b[n] - a[n]) * share;
    return { elo, blind: Math.min(0.9, mix(1)), slip: mix(2), depth: Math.random() < share ? b[3] : a[3] };
  }

  // Freie Partien richten sich nach der eigenen Stärke. Bei 200 Punkten Unterschied gewinnt
  // der Stärkere etwa drei von vier Partien. chosen = der Regler bei "Frei"
  const LOWEST = SCALE[0][0] - 150, HIGHEST = SCALE.at(-1)[0];
  const GAP = 200;
  function eloFor(power, own, chosen = 800) {
    const elo = { locker: own - GAP, passend: own, fordernd: own + GAP, frei: chosen }[power];
    return elo === undefined ? null : Math.max(LOWEST, Math.min(HIGHEST, elo));
  }

  return { rank, choose, forElo, eloFor, LEVELS, LOWEST, HIGHEST };
})();

if (typeof module !== "undefined") module.exports = Engine;
