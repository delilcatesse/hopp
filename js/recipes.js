// Feste Rezepte zum Mattsetzen. Sie sind nicht immer der schnellste Weg,
// aber leicht zu merken und funktionieren in jeder Stellung (siehe tests).
//
// Eine Stellung: { k: weißer König, men: [{ type: "q" | "r", s: Feld }], b: Knurr }
// Felder sind nummeriert: 0 = a8 (oben links), 63 = h1 (unten rechts).
const Recipes = (() => {
  const STRAIGHT = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const ALL = [...STRAIGHT, [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const col = (s) => s & 7;
  const row = (s) => s >> 3;
  const step = (s, [dx, dy]) => {
    const x = col(s) + dx;
    const y = row(s) + dy;
    return x < 0 || y < 0 || x > 7 || y > 7 ? -1 : y * 8 + x;
  };
  const NEAR = Array.from({ length: 64 }, (_, s) => ALL.map((d) => step(s, d)).filter((t) => t >= 0));
  const distance = (a, b) => Math.max(Math.abs(col(a) - col(b)), Math.abs(row(a) - row(b)));
  const isKnightJump = (a, b) => Math.abs(col(a) - col(b)) * Math.abs(row(a) - row(b)) === 2;

  // Alle Felder, die eine Figur sieht, bis zum ersten Hindernis (das zählt mit).
  function sees(man, blockers) {
    const seen = [];
    for (const d of man.type === "q" ? ALL : STRAIGHT) {
      for (let t = step(man.s, d); t >= 0; t = step(t, d)) {
        seen.push(t);
        if (blockers.includes(t)) break;
      }
    }
    return seen;
  }

  // Felder, auf die Knurr nicht darf. Er selbst zählt dabei nicht als Hindernis.
  function covered({ k, men }) {
    const blockers = [k, ...men.map((m) => m.s)];
    return new Set([...NEAR[k], ...men.flatMap((m) => sees(m, blockers))]);
  }

  function kingMoves(pos) {
    const closed = covered(pos);
    return NEAR[pos.b].filter((t) => t !== pos.k && !closed.has(t));
  }
  const inCheck = (pos) => covered(pos).has(pos.b);
  const isMate = (pos) => inCheck(pos) && kingMoves(pos).length === 0;
  const isStalemate = (pos) => !inCheck(pos) && kingMoves(pos).length === 0;
  const losesMan = (pos) => kingMoves(pos).some((t) => pos.men.some((m) => m.s === t));

  // Alle Felder, die Knurr nach und nach erreichen könnte.
  function cage(pos) {
    const closed = covered(pos);
    const taken = [pos.k, ...pos.men.map((m) => m.s)];
    const found = new Set([pos.b]);
    for (const s of found) for (const t of NEAR[s]) if (!closed.has(t) && !taken.includes(t)) found.add(t);
    return found;
  }

  const apply = (pos, { from, to }) => (from === pos.k
    ? { ...pos, k: to }
    : { ...pos, men: pos.men.map((m) => (m.s === from ? { ...m, s: to } : m)) });

  function menMoves(pos) {
    const blockers = [pos.k, pos.b, ...pos.men.map((m) => m.s)];
    return pos.men.flatMap((m) => sees(m, blockers).filter((t) => !blockers.includes(t)).map((to) => ({ from: m.s, to })));
  }
  function ownKingMoves(pos) {
    return NEAR[pos.k].filter((t) => distance(t, pos.b) > 1 && !pos.men.some((m) => m.s === t)).map((to) => ({ from: pos.k, to }));
  }

  // Bewertet einen Zug: sicher heißt, keine Figur geht verloren und es ist kein Patt.
  function look(pos, move) {
    const after = apply(pos, move);
    return { move, after, safe: !losesMan(after) && !isStalemate(after), size: cage(after).size };
  }
  const smallest = (list) => [...list].sort((a, b) => a.size - b.size || distance(a.move.from, a.move.to) - distance(b.move.from, b.move.to))[0];
  const findMate = (pos) => [...menMoves(pos), ...ownKingMoves(pos)].find((m) => isMate(apply(pos, m)));

  // Die Zelle: Knurr hat nur noch zwei Felder nebeneinander am Rand.
  function isCell(pos) {
    const squares = [...cage(pos)];
    return squares.length === 2 && [col, row].some((line) => [0, 7].some((edge) => squares.every((s) => line(s) === edge)));
  }

  // ---------- König und Dame ----------
  // last = Knurrs letzter Zug { from, to }, falls es einen gab.
  // final = true, sobald der Schluss läuft. Ab dann führt die Tabelle sicher zum Matt.
  function queen(pos, last, final) {
    const mate = findMate(pos);
    if (mate) return { ...mate, step: 3, final };
    const close = final || distance(pos.k, pos.b) <= 2;
    if (isCell(pos) && !close) {
      const best = ownKingMoves(pos).filter((m) => !isStalemate(apply(pos, m)))
        .map((move) => ({ move, left: QueenTable.blackToMove(move.to, pos.men[0].s, pos.b), open: !isCell(apply(pos, move)) }))
        .sort((a, b) => a.left - b.left || a.open - b.open)[0];
      if (best) return { ...best.move, step: 2 };
    }
    const from = pos.men[0].s;
    const options = menMoves(pos).map((m) => look(pos, m)).filter((o) => o.safe);
    if (!close && last && isKnightJump(from, last.from)) {
      const to = step(from, [col(last.to) - col(last.from), row(last.to) - row(last.from)]);
      const copy = options.find((o) => o.move.to === to);
      if (copy && copy.size <= cage(pos).size) return { ...copy.move, step: 1, copy: true };
    }
    const jump = options.filter((o) => isKnightJump(o.move.to, pos.b));
    const tight = options.filter((o) => isCell(o.after));
    const choice = smallest(tight.length ? tight : jump.length ? jump : options);
    if (!close && choice && (tight.length || choice.size < cage(pos).size)) return { ...choice.move, step: tight.length ? 1 : 0 };
    // Hier passt keine Regel mehr, oder unser König ist schon da. Dann hilft die Tabelle.
    const best = [...options.map((o) => o.move), ...ownKingMoves(pos)].map((move) => {
      const after = apply(pos, move);
      return { move, left: QueenTable.blackToMove(after.k, after.men[0].s, after.b) };
    }).sort((a, b) => a.left - b.left)[0].move;
    return { ...best, step: close ? 2 : 0, final: true };
  }

  // ---------- Zwei Türme ----------
  // Gerechnet wird immer so, als würde Knurr nach oben getrieben. Für die anderen
  // Richtungen wird das Brett vorher gedreht.
  const TURNS = [(s) => s, (s) => 63 - s, (s) => col(s) * 8 + row(s), (s) => 63 - (col(s) * 8 + row(s))];
  const UP = 0, DOWN = 1, LEFT = 2, RIGHT = 3;
  const turn = (pos, f) => ({ k: f(pos.k), b: f(pos.b), men: pos.men.map((m) => ({ ...m, s: f(m.s) })) });
  // Wie viele Reihen hat Knurr oberhalb der nächsten Wand noch? 8 heißt: keine Wand.
  const roomAbove = (pos) => Math.min(8, ...pos.men.map((m) => row(m.s)).filter((y) => y > row(pos.b)));

  function rooks(pos) {
    const mate = findMate(pos);
    if (mate) return { ...mate, step: 3, way: UP };
    // Jede Richtung planen. Gewinnen soll die, in der Knurr am wenigsten Platz behält.
    const plans = [UP, DOWN, LEFT, RIGHT].map((way) => {
      const f = TURNS[way]; // jede Drehung macht sich selbst rückgängig
      const turned = turn(pos, f);
      const plan = driveUp(turned);
      return { ...plan, from: f(plan.from), to: f(plan.to), way, value: roomAbove(turned) + (plan.stuck ? 10 : plan.aside ? 0.5 : 0) };
    });
    return plans.sort((a, b) => a.value - b.value)[0];
  }

  function driveUp(pos) {
    const y = row(pos.b);
    const room = roomAbove(pos);
    // Am liebsten mit Abstand zu Knurr. Nur wenn das nicht geht, direkt neben ihn (beschützt).
    const allSafe = menMoves(pos).map((m) => look(pos, m)).filter((o) => o.safe);
    const apart = allSafe.filter((o) => distance(o.move.to, pos.b) > 1);
    const safe = apart.length ? apart : allSafe;
    // Weit weg von Knurr, aber nicht in derselben Spalte wie der andere Turm.
    const farthest = (list) => [...list].sort((a, b) => {
      const value = ({ move, after }) => {
        const other = after.men.find((m) => m.s !== move.to);
        return Math.abs(col(move.to) - col(pos.b)) - (col(other.s) === col(move.to) ? 3 : 0);
      };
      return value(b) - value(a);
    })[0];

    const attacked = pos.men.find((m) => kingMoves(pos).includes(m.s));
    if (attacked) {
      const flight = farthest(safe.filter((o) => o.move.from === attacked.s && row(o.move.to) === row(attacked.s)));
      if (flight) return { ...flight.move, step: 2 };
    }
    const walls = pos.men.filter((m) => row(m.s) === room);
    if (walls.length) {
      const others = walls.length === 2 ? walls.map((m) => m.s) : pos.men.filter((m) => m !== walls[0]).map((m) => m.s);
      // Steht die Wand direkt unter Knurr, gibt der andere Turm Schach. Sonst rückt die Wand nach.
      for (let target = y; target < room; target++) {
        if (target === y && room !== y + 1) continue;
        const climb = farthest(safe.filter((o) => others.includes(o.move.from) && row(o.move.to) === target));
        if (climb) return { ...climb.move, step: target === y ? 1 : 0 };
      }
      // Sonst rückt ein Turm auf seiner Linie zur Seite, am liebsten der, der zu nah an Knurr steht.
      const slides = safe.filter((o) => others.includes(o.move.from) && row(o.move.to) === row(o.move.from));
      const near = slides.filter((o) => distance(o.move.from, pos.b) === 1 && distance(o.move.to, pos.b) > 2);
      const aside = farthest(near.length ? near : slides);
      if (aside) return { ...aside.move, step: 2, aside: true };
    }
    for (let target = y + 1; target < 8; target++) {
      const build = farthest(safe.filter((o) => row(o.move.to) === target));
      if (build) return { ...build.move, step: 0 };
    }
    return { ...(smallest(safe)?.move || ownKingMoves(pos)[0]), step: 0, stuck: true };
  }

  // ---------- König und ein Turm ----------
  // Der Turm macht den Käfig kleiner, wenn er kann. Sonst rückt der König nach.
  // Schritte: 0 Käfig bauen oder verkleinern, 1 König holen, 2 Turm retten oder warten, 3 Matt
  function rook(pos, last, final) {
    const mate = findMate(pos);
    if (mate) return { ...mate, step: 3, final };
    const from = pos.men[0].s;
    const size = cage(pos).size;
    const time = (o) => RookTable.blackToMove(o.after.k, o.after.men[0].s, o.after.b);
    const all = [...menMoves(pos), ...ownKingMoves(pos)].map((m) => look(pos, m)).filter((o) => o.safe);
    const label = (o) => ({ ...o.move, step: o.move.from === pos.k ? 1 : o.size < size ? 0 : 2 });
    const byTime = (list) => [...list].sort((a, b) => time(a) - time(b) || a.size - b.size)[0];
    // Kommt das Rezept nicht weiter, führt die Tabelle sicher zum Matt.
    if (final) return { ...label(byTime(all)), final: true };

    const threatened = kingMoves(pos).includes(from);
    const tighter = all.filter((o) => o.move.from === from && o.size < size);
    if (tighter.length) return label([...tighter].sort((a, b) => a.size - b.size || time(a) - time(b))[0]);
    if (!threatened) {
      const steps = all.filter((o) => o.move.from === pos.k && o.size <= size && time(o) < RookTable.whiteToMove(pos.k, from, pos.b));
      if (steps.length) return label(byTime(steps));
    }
    return { ...label(byTime(all)), final: true };
  }

  // ---------- Knurrs Antworten ----------
  const middle = (s) => Math.abs(col(s) - 3.5) + Math.abs(row(s) - 3.5);
  function reply(pos) {
    const moves = kingMoves(pos);
    if (pos.men.length === 1) {
      const table = pos.men[0].type === "q" ? QueenTable : RookTable;
      const time = (t) => table.whiteToMove(pos.k, pos.men[0].s, t);
      return moves.sort((a, b) => time(b) - time(a) || middle(a) - middle(b))[0];
    }
    const nearest = (t) => Math.min(...pos.men.map((m) => distance(t, m.s)));
    return moves.sort((a, b) => nearest(a) - nearest(b) || middle(a) - middle(b))[0];
  }

  // Spielt das Rezept zu Ende und zählt die Züge.
  function countMoves(kind, start) {
    let pos = start;
    let last = null;
    let final = false;
    for (let moves = 1; moves < 60; moves++) {
      const plan = next[kind](pos, last, final);
      final = plan.final;
      pos = apply(pos, plan);
      if (isMate(pos)) return moves;
      const to = reply(pos);
      last = { from: pos.b, to };
      pos = { ...pos, b: to };
    }
    return Infinity;
  }

  const next = { queen, rooks, rook };
  return { next, apply, cage, covered, kingMoves, inCheck, isMate, isStalemate, losesMan, reply, countMoves };
})();

if (typeof module !== "undefined") module.exports = Recipes;
