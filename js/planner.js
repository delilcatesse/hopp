// Denkt für die Tipps mehrere Züge weiter und macht daraus einen Plan in Worten:
// dein Zug, Knurrs beste Antwort, dein nächster Zug, und was das bringt.
const Planner = (() => {
  const { VALUE, WHOM, inDanger } = Motifs;

  // Material aus Sicht des Spielers
  const material = (chess) => chess.board().flat().reduce((sum, p) => sum + (p && p.type !== "k" ? VALUE[p.type] * (p.color === "w" ? 1 : -1) : 0), 0);
  // Was nach dem Zug sicher übrig bleibt, auch wenn Knurr zurückschlägt
  const secure = (chess) => material(chess) - Judge.bestCapture(new Chess(chess.fen())).gain;

  // Die wahrscheinliche Fortsetzung, wenn beide gut spielen: [{ move, before, after }]
  function continuation(chess, first, plies, ms) {
    const line = [];
    const copy = new Chess(chess.fen());
    let next = copy.moves({ verbose: true }).find((m) => m.san === first.san);
    while (next && line.length < plies) {
      const before = new Chess(copy.fen());
      copy.move(next.san);
      line.push({ move: next, before, after: new Chess(copy.fen()) });
      if (copy.isGameOver() || line.length === plies) break;
      const { san } = Thinker.best(copy, ms).move;
      next = copy.moves({ verbose: true }).find((m) => m.san === san);
    }
    return line;
  }

  // Was bringt dieser spätere Zug? { weight: wie wichtig, goal: Ziel in Worten } oder null
  function payoff({ move, before, after }, start) {
    const crowded = before.board().flat().filter(Boolean).length > 20;
    if (after.isCheckmate()) return { weight: 9, goal: "Matt!" };
    if (move.promotion) return { weight: 8, goal: "eine neue Dame" };
    const gained = secure(after) - material(start);
    if (move.captured && VALUE[move.captured] >= 3 && gained >= 2) return { weight: 7, goal: `${WHOM[move.captured]} auf ${move.to} gewinnen` };
    if (move.captured && gained >= 1) return { weight: 5, goal: `${WHOM[move.captured]} auf ${move.to} gewinnen` };
    const has = (kind) => !inDanger(after).includes(move.to) && Motifs.analyse(kind, before, after, move);
    if (has("fork")) return { weight: 6, goal: `eine Gabel auf ${move.to}` };
    if (has("skewer")) return { weight: 6, goal: `ein Spieß auf ${move.to}` };
    if (has("pin")) return { weight: 4, goal: `eine Fesselung mit ${inWords(move)}` };
    if (move.piece !== "k" && has("discovered")) return { weight: 4, goal: `ein Abzug mit ${inWords(move)}` };
    if (move.isKingsideCastle() || move.isQueensideCastle()) return { weight: 4, goal: "bald rochieren, damit dein König sicher steht" };
    if (has("outpost")) return { weight: 3, goal: `ein Vorposten für deinen Springer auf ${move.to}` };
    if (has("file")) return { weight: 3, goal: `dein Turm auf der freien ${move.to[0]}-Linie` };
    if (has("lever")) return { weight: 3, goal: `die Stellung mit ${inWords(move)} öffnen` };
    if (move.piece === "p" && Number(move.to[1]) >= 5 && !crowded) return { weight: 3, goal: `den ${move.to[0]}-Bauern zur Dame machen` };
    if ("nb".includes(move.piece) && move.from[1] === "1" && crowded) return { weight: 2, goal: "alle Figuren schnell ins Spiel bringen" };
    if (move.piece === "k" && !crowded) return { weight: 1, goal: `dein König soll nach ${move.to} und mitkämpfen` };
    return null;
  }

  // Denkt nach und liefert den besten Zug mit seiner Fortsetzung: { move, mateIn, line, goal }
  function think(chess, ms = 600) {
    const best = Thinker.best(chess, ms);
    return { move: best.move, mateIn: best.mateIn, ...follow(chess, best.move, best.mateIn, ms / 4) };
  }

  // Wohin führt dieser Zug? Ergebnis: { line, goal }
  // goal = lohnendstes Ziel der nächsten eigenen Züge; ein früheres gewinnt bei fast gleichem Wert.
  function follow(chess, move, mateIn, ms) {
    const line = continuation(chess, move, 5, Math.max(30, ms));
    let target = null;
    for (const step of line.filter((_, i) => i > 0 && i % 2 === 0)) {
      const gain = payoff(step, chess);
      if (gain && (!target || gain.weight > target.weight + 1)) target = gain;
    }
    return { line, goal: mateIn ? null : target?.goal || null };
  }

  // Begründung und Ziel in einem Text. Hat der Zug selbst keine besondere Wirkung (vague),
  // zählt nur, dass er das Ziel vorbereitet.
  function words({ text, vague }, move, goal) {
    if (!goal || text.includes("bis zur Dame")) return text;
    return vague ? `Dein Ziel: ${goal}. ${inWords(move)} bereitet das vor.` : `${text} Dein Ziel: ${goal}.`;
  }

  // Der ganze Weg in Worten, für die zweite Tipp-Stufe
  function path(line) {
    const [now, reply, next] = line.map(({ move }) => inWords(move));
    return next ? `Erst: ${now}. Knurr wohl: ${reply}. Dann: ${next}.` : `${now}!`;
  }

  // Pfeile für das Brett: dein Zug, Knurrs Antwort, dein nächster Zug
  const arrows = (line) => line.slice(0, 3).map(({ move }, i) => ({ from: move.from, to: move.to, kind: ["now", "reply", "next"][i] }));

  // Spielt eine Zugfolge nach: aus den Zügen in Kurzform wird wieder [{ move, before, after }]
  function replay(fen, sans) {
    const copy = new Chess(fen);
    return sans.map((san) => {
      const before = new Chess(copy.fen());
      const move = copy.move(san);
      return { move, before, after: new Chess(copy.fen()) };
    });
  }

  return { think, follow, replay, words, path, arrows };
})();
