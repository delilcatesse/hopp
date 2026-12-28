// Der starke Kopf für die Tipps. Er rechnet so tief, wie es die Zeit erlaubt.
// Knurr selbst spielt mit engine.js, damit er schlagbar bleibt.
const Thinker = (() => {
  // Figuren: 1 Bauer, 2 Springer, 3 Läufer, 4 Turm, 5 Dame, 6 König. Weiß positiv, Schwarz negativ.
  const TYPES = { p: 1, n: 2, b: 3, r: 4, q: 5, k: 6 };
  const VALUE = [0, 100, 320, 335, 500, 950, 0];
  const PHASE = [0, 0, 1, 1, 2, 4, 0];
  const MATE = 30000;
  const toIndex = (name) => (8 - Number(name[1])) * 8 + name.charCodeAt(0) - 97;

  // ---------- Vorbereitung: Zielfelder für jede Figur auf jedem Feld ----------
  const rays = [];
  const knight = [];
  const near = [];
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const at = (x, y) => (x < 0 || y < 0 || x > 7 || y > 7 ? -1 : y * 8 + x);
  for (let s = 0; s < 64; s++) {
    const x = s & 7, y = s >> 3;
    rays.push(DIRS.map(([dx, dy]) => {
      const ray = [];
      for (let i = 1; at(x + dx * i, y + dy * i) >= 0; i++) ray.push(at(x + dx * i, y + dy * i));
      return ray;
    }));
    knight.push([[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]].map(([dx, dy]) => at(x + dx, y + dy)).filter((t) => t >= 0));
    near.push(DIRS.map(([dx, dy]) => at(x + dx, y + dy)).filter((t) => t >= 0));
  }

  // ---------- Feldwerte: [Mittelspiel, Endspiel] aus Sicht von Weiß ----------
  const table = [[], []];
  for (let type = 0; type <= 6; type++) for (const end of [0, 1]) {
    table[end][type] = new Int16Array(64);
    for (let s = 0; s < 64; s++) {
      const x = s & 7, rank = 7 - (s >> 3);
      const center = 7 - Math.abs(x - 3.5) - Math.abs(rank - 3.5); // 0 bis 6
      let v = 0;
      if (type === 1) v = end ? [0, 0, 6, 14, 30, 60, 110, 0][rank]
        : [-6, -4, 4, 14, 16, -4, -2, -6][x] * Math.min(rank - 1, 3) * 0.6 + [0, 0, 2, 6, 14, 28, 50, 0][rank] + (rank === 1 && (x === 3 || x === 4) ? -14 : 0);
      if (type === 2) v = center * 8 - 26 - (rank === 0 ? 10 : 0);
      if (type === 3) v = center * 5 - 14 - (rank === 0 ? 10 : 0);
      if (type === 4) v = (rank === 6 ? 22 : 0) + (end ? 0 : [0, 0, 6, 10, 10, 6, 0, 0][x]);
      if (type === 5) v = end ? center * 7 - 20 : center * 2 - 5 - (rank > 1 && rank < 5 ? 4 : 0);
      if (type === 6) v = end ? center * 11 - 30 : (rank === 0 ? [22, 34, 12, -8, -4, -6, 36, 24][x] : -28 * rank);
      table[end][type][s] = v;
    }
  }

  // ---------- Stellung ----------
  const board = new Int8Array(64);
  const kings = [0, 0]; // [Weiß, Schwarz]
  let hashA = 0, hashB = 0, nodes = 0, deadline = 0, stopped = false;

  let seed = 20261222;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) | 0; return seed ^ (seed >>> 15); };
  const zobristA = Int32Array.from({ length: 13 * 64 }, random);
  const zobristB = Int32Array.from({ length: 13 * 64 }, random);
  const SIDE = random();

  function put(square, piece) {
    const old = board[square];
    if (old) { hashA ^= zobristA[(old + 6) * 64 + square]; hashB ^= zobristB[(old + 6) * 64 + square]; }
    if (piece) { hashA ^= zobristA[(piece + 6) * 64 + square]; hashB ^= zobristB[(piece + 6) * 64 + square]; }
    board[square] = piece;
  }

  function load(chess) {
    hashA = hashB = 0;
    board.fill(0);
    for (const p of chess.board().flat()) {
      if (!p) continue;
      const s = toIndex(p.square);
      put(s, TYPES[p.type] * (p.color === "w" ? 1 : -1));
      if (p.type === "k") kings[p.color === "w" ? 0 : 1] = s;
    }
  }

  // Wird das Feld von der Seite "by" (1 Weiß, -1 Schwarz) angegriffen?
  function attacked(square, by) {
    const x = square & 7;
    const below = square + 8 * by; // von dort schlägt ein Bauer
    if (below >= 0 && below < 64) {
      if (x > 0 && board[below - 1] === by) return true;
      if (x < 7 && board[below + 1] === by) return true;
    }
    for (const t of knight[square]) if (board[t] === 2 * by) return true;
    for (const t of near[square]) if (board[t] === 6 * by) return true;
    for (let d = 0; d < 8; d++) {
      for (const t of rays[square][d]) {
        const p = board[t] * by;
        if (p === 0) continue;
        if (p === 5 || p === (d < 4 ? 4 : 3)) return true;
        break;
      }
    }
    return false;
  }

  // Züge als Zahl: von + nach * 64
  function generate(side, onlyCaptures) {
    const list = [];
    for (let s = 0; s < 64; s++) {
      const type = board[s] * side;
      if (type <= 0) continue;
      if (type === 1) {
        const to = s - 8 * side;
        const x = s & 7;
        const last = to < 8 || to > 55;
        if (!board[to] && (!onlyCaptures || last)) {
          list.push(s + to * 64);
          if (!onlyCaptures && (s >> 3) === (side > 0 ? 6 : 1) && !board[to - 8 * side]) list.push(s + (to - 8 * side) * 64);
        }
        if (x > 0 && board[to - 1] * side < 0) list.push(s + (to - 1) * 64);
        if (x < 7 && board[to + 1] * side < 0) list.push(s + (to + 1) * 64);
      } else if (type === 2 || type === 6) {
        for (const t of type === 2 ? knight[s] : near[s]) {
          const p = board[t] * side;
          if (p < 0 || (p === 0 && !onlyCaptures)) list.push(s + t * 64);
        }
      } else {
        for (let d = type === 3 ? 4 : 0; d < (type === 4 ? 4 : 8); d++) {
          for (const t of rays[s][d]) {
            const p = board[t] * side;
            if (p === 0) { if (!onlyCaptures) list.push(s + t * 64); continue; }
            if (p < 0) list.push(s + t * 64);
            break;
          }
        }
      }
    }
    return list;
  }

  function make(move, side) {
    const from = move & 63, to = move >> 6;
    const piece = board[from], taken = board[to];
    put(from, 0);
    put(to, piece === side && (to < 8 || to > 55) ? 5 * side : piece);
    if (piece === 6 * side) kings[side > 0 ? 0 : 1] = to;
    hashA ^= SIDE;
    return [piece, taken];
  }
  function unmake(move, side, [piece, taken]) {
    const from = move & 63, to = move >> 6;
    put(from, piece);
    put(to, taken);
    if (piece === 6 * side) kings[side > 0 ? 0 : 1] = from;
    hashA ^= SIDE;
  }

  // ---------- Bewertung aus Sicht der Seite am Zug ----------
  const pawnFiles = [new Int8Array(10), new Int8Array(10)];
  const front = [new Int8Array(10), new Int8Array(10)]; // hinterster Bauer je Linie (für Freibauern)
  function evaluate(side) {
    let middle = 0, end = 0, phase = 0;
    const bishops = [0, 0];
    const material = [0, 0];
    pawnFiles[0].fill(0); pawnFiles[1].fill(0);
    front[0].fill(-1); front[1].fill(8);
    for (let s = 0; s < 64; s++) {
      if (board[s] === 1) { const f = (s & 7) + 1; pawnFiles[0][f]++; front[0][f] = Math.max(front[0][f], s >> 3); }
      else if (board[s] === -1) { const f = (s & 7) + 1; pawnFiles[1][f]++; front[1][f] = Math.min(front[1][f], s >> 3); }
    }
    for (let s = 0; s < 64; s++) {
      const piece = board[s];
      if (!piece) continue;
      const color = piece > 0 ? 1 : -1;
      const me = color > 0 ? 0 : 1;
      const type = piece * color;
      const spot = color > 0 ? s : s ^ 56;
      const f = (s & 7) + 1;
      let a = VALUE[type] + table[0][type][spot];
      let b = VALUE[type] + table[1][type][spot];
      phase += PHASE[type];
      if (type !== 6) material[me] += VALUE[type];
      if (type === 1) {
        const y = s >> 3;
        const other = front[1 - me];
        const free = color > 0
          ? !(pawnFiles[1][f] && other[f] < y) && !(pawnFiles[1][f - 1] && other[f - 1] < y) && !(pawnFiles[1][f + 1] && other[f + 1] < y)
          : !(pawnFiles[0][f] && other[f] > y) && !(pawnFiles[0][f - 1] && other[f - 1] > y) && !(pawnFiles[0][f + 1] && other[f + 1] > y);
        if (free) {
          const rank = color > 0 ? 7 - y : y;
          a += rank * 6;
          b += rank * rank * 5;
          // Freibauer: Wer König näher dran hat, ist im Vorteil.
          const goal = (color > 0 ? 0 : 56) + (s & 7);
          const gap = (k) => Math.max(Math.abs((k & 7) - (goal & 7)), Math.abs((k >> 3) - (goal >> 3)));
          b += (gap(kings[1 - me]) - gap(kings[me])) * rank * 2;
        }
        if (pawnFiles[me][f] > 1) { a -= 8; b -= 12; }
        if (!pawnFiles[me][f - 1] && !pawnFiles[me][f + 1]) { a -= 12; b -= 10; }
      } else if (type === 2) {
        let free = 0;
        for (const t of knight[s]) if (board[t] * color <= 0) free++;
        a += free * 4 - 16; b += free * 4 - 16;
      } else if (type < 6) {
        let free = 0;
        let pressure = 0;
        const king = kings[1 - me];
        for (let d = type === 3 ? 4 : 0; d < (type === 4 ? 4 : 8); d++) for (const t of rays[s][d]) {
          if (board[t] * color <= 0) {
            free++;
            if (Math.abs((t & 7) - (king & 7)) <= 1 && Math.abs((t >> 3) - (king >> 3)) <= 1) pressure++;
          }
          if (board[t]) break;
        }
        const w = type === 3 ? 5 : type === 4 ? 3 : 1;
        a += free * w - w * 6 + pressure * 7;
        b += free * (w + 1) - w * 6;
        if (type === 3) bishops[me]++;
        if (type === 4 && !pawnFiles[me][f]) { a += pawnFiles[1 - me][f] ? 12 : 24; b += 10; }
      } else {
        // Schutzschild aus Bauern vor dem König
        let shield = 0;
        for (const t of near[s]) if (board[t] === color) shield++;
        a += Math.min(shield, 3) * 12;
        for (let i = -1; i <= 1; i++) if (f + i > 0 && f + i < 9 && !pawnFiles[me][f + i]) a -= 14;
      }
      middle += a * color;
      end += b * color;
    }
    if (bishops[0] > 1) { middle += 25; end += 40; }
    if (bishops[1] > 1) { middle -= 25; end -= 40; }
    phase = Math.min(phase, 24);
    let score = (middle * phase + end * (24 - phase)) / 24;
    // Klarer Vorsprung: tauschen lohnt sich, und der König muss an den Rand.
    const lead = material[0] - material[1];
    if (Math.abs(lead) >= 300) {
      const loser = kings[lead > 0 ? 1 : 0], winner = kings[lead > 0 ? 0 : 1];
      const sign = Math.sign(lead);
      score += sign * (40 - (material[lead > 0 ? 1 : 0] / 60));
      if (material[lead > 0 ? 1 : 0] <= 700) {
        const edge = Math.abs((loser & 7) - 3.5) + Math.abs((loser >> 3) - 3.5);
        const gap = Math.abs((loser & 7) - (winner & 7)) + Math.abs((loser >> 3) - (winner >> 3));
        score += sign * (edge * 14 + (14 - gap) * 6);
      }
    }
    // Ohne Bauern und fast ohne Figuren ist es unentschieden.
    if (!pawnFiles[0].some(Boolean) && !pawnFiles[1].some(Boolean) && Math.max(...material) < 400) return 0;
    return Math.round(score) * side + 8;
  }

  // ---------- Suche ----------
  const SIZE = 1 << 18;
  const memoKey = new Int32Array(SIZE), memoMove = new Int16Array(SIZE), memoScore = new Int16Array(SIZE), memoInfo = new Int16Array(SIZE);
  const history = new Int32Array(64 * 64 * 2);
  const killers = new Int16Array(128);
  const path = []; // Stellungen auf dem Weg, gegen Wiederholungen

  function sorted(list, first, side, ply) {
    const score = (m) => {
      if (m === first) return 1e9;
      const from = m & 63, to = m >> 6;
      const taken = Math.abs(board[to]);
      if (taken) return 1e8 + VALUE[taken] * 16 - VALUE[Math.abs(board[from])];
      if (m === killers[ply]) return 9e7;
      return history[(side > 0 ? 0 : 4096) + m];
    };
    return list.map((m) => [score(m), m]).sort((a, b) => b[0] - a[0]);
  }

  function quiet(side, alpha, beta, depth) {
    nodes++;
    const stand = evaluate(side);
    if (stand >= beta) return stand;
    if (depth === 0) return stand;
    let best = stand;
    if (stand > alpha) alpha = stand;
    for (const [, move] of sorted(generate(side, true), 0, side, 127)) {
      const taken = Math.abs(board[move >> 6]);
      if (taken === 6) return MATE;
      if (taken && stand + VALUE[taken] + 150 < alpha) continue;
      const undo = make(move, side);
      const legal = !attacked(kings[side > 0 ? 0 : 1], -side);
      const score = legal ? -quiet(-side, -beta, -alpha, depth - 1) : -Infinity;
      unmake(move, side, undo);
      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }
    return best;
  }

  function search(side, depth, alpha, beta, ply, canSkip) {
    if ((++nodes & 1023) === 0 && Date.now() > deadline) stopped = true;
    if (stopped) return 0;
    const check = attacked(kings[side > 0 ? 0 : 1], -side);
    if (check && ply < 40) depth++;
    if (depth <= 0) return quiet(side, alpha, beta, 8);
    const key = hashB ^ (side > 0 ? 0 : SIDE);
    for (let i = path.length - 2; i >= 0; i -= 2) if (path[i] === key) return 0;

    const slot = (hashA >>> 0) % SIZE;
    let first = 0;
    if (memoKey[slot] === key) {
      first = memoMove[slot];
      const info = memoInfo[slot];
      const score = memoScore[slot];
      if ((info >> 2) >= depth && Math.abs(score) < MATE - 200) {
        const kind = info & 3;
        if (kind === 0 || (kind === 1 && score >= beta) || (kind === 2 && score <= alpha)) return score;
      }
    }

    // Nullzug: Ist die Stellung selbst dann gut, wenn wir aussetzen, müssen wir nicht weiterrechnen.
    if (canSkip && !check && depth >= 3 && beta < MATE - 200 && evaluate(side) >= beta && hasPieces(side)) {
      hashA ^= SIDE;
      path.push(key);
      const score = -search(-side, depth - 3, -beta, -beta + 1, ply + 1, false);
      path.pop();
      hashA ^= SIDE;
      if (stopped) return 0;
      if (score >= beta) return beta;
    }

    let best = -Infinity, bestMove = 0, count = 0;
    const start = alpha;
    path.push(key);
    for (const [, move] of sorted(generate(side, false), first, side, Math.min(ply, 126))) {
      const calm = !board[move >> 6];
      const undo = make(move, side);
      if (attacked(kings[side > 0 ? 0 : 1], -side)) { unmake(move, side, undo); continue; }
      count++;
      let score;
      if (count === 1) score = -search(-side, depth - 1, -beta, -alpha, ply + 1, true);
      else {
        const less = calm && count > 4 && depth >= 3 && !check ? (count > 12 ? 2 : 1) : 0; // späte Züge flacher prüfen
        score = -search(-side, depth - 1 - less, -alpha - 1, -alpha, ply + 1, true);
        if (score > alpha && (less || score < beta)) score = -search(-side, depth - 1, -beta, -alpha, ply + 1, true);
      }
      unmake(move, side, undo);
      if (stopped) break;
      if (score > best) { best = score; bestMove = move; }
      if (score > alpha) alpha = score;
      if (alpha >= beta) {
        if (calm) { killers[Math.min(ply, 126)] = move; history[(side > 0 ? 0 : 4096) + move] += depth * depth; }
        break;
      }
    }
    path.pop();
    if (stopped) return 0;
    if (count === 0) return check ? -MATE + ply : 0;
    memoKey[slot] = key;
    memoMove[slot] = bestMove;
    memoScore[slot] = best;
    memoInfo[slot] = (depth << 2) | (best >= beta ? 1 : best <= start ? 2 : 0);
    return best;
  }

  function hasPieces(side) {
    for (let s = 0; s < 64; s++) { const t = board[s] * side; if (t > 1 && t < 6) return true; }
    return false;
  }

  // Bester Zug. Liefert { move, score, mateIn, depth }.
  function best(chess, milliseconds = 500) {
    deadline = Date.now() + milliseconds;
    stopped = false;
    nodes = 0;
    memoKey.fill(0);
    history.fill(0);
    killers.fill(0);
    path.length = 0;
    const side = chess.turn() === "w" ? 1 : -1;
    // Die Züge am Anfang kommen aus den echten Regeln, mit Rochade und en passant.
    let roots = chess.moves({ verbose: true }).filter((m) => !m.promotion || m.promotion === "q" || m.promotion === "n").map((move) => {
      chess.move(move);
      const mate = chess.isCheckmate();
      const draw = !mate && (chess.isDraw() || chess.isThreefoldRepetition());
      const fen = chess.fen();
      chess.undo();
      return { move, mate, draw, fen, score: 0 };
    });
    const now = roots.find((r) => r.mate);
    if (now) return { move: now.move, score: MATE, mateIn: 1, depth: 1 };
    let result = roots[0];
    let reached = 0;
    for (let depth = 1; depth <= 30 && !stopped; depth++) {
      let alpha = -Infinity;
      for (const root of roots) {
        let score = 0;
        if (!root.draw) {
          const after = root.after ||= new Chess(root.fen);
          load(after);
          const full = () => -search(-side, depth - 1, -Infinity, alpha === -Infinity ? Infinity : -alpha, 1, true);
          if (alpha === -Infinity) score = full();
          else {
            score = -search(-side, depth - 1, -alpha - 1, -alpha, 1, true);
            if (score > alpha && !stopped) score = full();
          }
        }
        if (stopped) break;
        root.score = score;
        if (score > alpha) { alpha = score; result = root; reached = depth; roots = [root, ...roots.filter((r) => r !== root)]; }
      }
      if (Math.abs(alpha) > MATE - 200 && depth >= MATE - Math.abs(alpha)) break; // Matt sicher gefunden
      if (roots.length === 1 && depth >= 4) break;
    }
    const mateIn = result.score > MATE - 200 ? Math.ceil((MATE - result.score + 1) / 2) : null;
    return { move: result.move, score: result.score, mateIn, depth: reached, nodes };
  }

  return { best };
})();

if (typeof module !== "undefined") module.exports = Thinker;
