// Beurteilt Züge in den Aufgaben und findet Knurrs Antwort auf einen Fehler.
const Judge = (() => {
  const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const worth = (move) => (move.captured ? VALUE[move.captured] : 0) + (move.promotion ? VALUE[move.promotion] - 1 : 0);

  // Bester Schlagabtausch für die Seite, die am Zug ist. Schlagen ist freiwillig.
  // low und high: Was außerhalb liegt, ändert das Ergebnis nicht mehr und wird übersprungen.
  // Das macht wilde Stellungen viele Male schneller, ohne dass sich das Ergebnis ändert.
  function bestCapture(chess, depth = 5, low = 0, high = Infinity) {
    let best = { gain: 0, move: null };
    if (depth === 0 || high <= 0) return best;
    const captures = chess.moves({ verbose: true }).filter((m) => m.captured)
      .sort((a, b) => VALUE[b.captured] - VALUE[a.captured] || VALUE[a.piece] - VALUE[b.piece]);
    for (const move of captures) {
      const most = worth(move); // mehr kann dieser Zug nicht bringen
      const goal = Math.max(best.gain, low);
      if (most <= goal) continue;
      chess.move(move);
      const gain = most - bestCapture(chess, depth - 1, most - high, most - goal).gain;
      chess.undo();
      if (gain > best.gain) best = { gain, move };
      if (gain >= high) break;
    }
    return best;
  }

  // "chess" steht nach dem Zug von Weiß. Ergebnis:
  //   { verdict: "right" | "stalemate" | "wrong", kind, reply }
  function judge(task, chess, move) {
    if (chess.isCheckmate()) return { verdict: "right" };
    if (chess.isStalemate()) return { verdict: "stalemate" };
    if (task.best && [...task.best, ...(task.ok || [])].includes(move.san)) return { verdict: "right" };

    const replies = chess.moves({ verbose: true });
    const mate = replies.find((m) => m.san.endsWith("#"));
    if (mate) return { verdict: "wrong", kind: "mated", reply: mate };

    const capture = bestCapture(chess);
    if (capture.gain > worth(move)) return { verdict: "wrong", kind: "loses", reply: capture.move };
    if (task.best) return { verdict: "wrong", kind: "meh" };

    // Bei Matt-Aufgaben zeigen, wie der König entkommt.
    if (!chess.inCheck()) return { verdict: "wrong", kind: "no-check" };
    const taken = replies.find((m) => m.captured);
    if (taken) return { verdict: "wrong", kind: "loses", reply: taken };
    const flight = replies.find((m) => m.piece === "k");
    return flight ? { verdict: "wrong", kind: "escapes", reply: flight } : { verdict: "wrong", kind: "blocked", reply: replies[0] };
  }

  return { judge, bestCapture, VALUE };
})();

if (typeof module !== "undefined") module.exports = Judge;
