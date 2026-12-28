// Soll Knurr "Sicher?" fragen? Nur wenn ein Zug wirklich ein grober Fehler ist.
// Erst ein schneller Blick (hängt etwas, droht Matt, wird es Patt?), dann rechnet der
// starke Denker nach. So wird ein gutes Opfer nicht angezweifelt.
const Doubt = (() => {
  // Gewinnchance (0 bis 1) aus der Bewertung in Hundertstel-Bauern, wie im Rückblick
  const chance = (score) => 1 / (1 + 10 ** (-score / 350));

  function isBlunder(fen, san, ms = 120) {
    const before = new Chess(fen);
    const after = new Chess(fen);
    const move = after.move(san);
    if (after.isStalemate()) return Thinker.best(before, ms).score >= 200; // Sieg verschenkt
    if (after.isGameOver()) return false;
    const mated = after.moves().some((reply) => reply.endsWith("#"));
    const loss = Judge.bestCapture(after).gain - (move.captured ? Judge.VALUE[move.captured] : 0);
    if (!mated && loss < 2) return false;

    const best = Thinker.best(before, ms);
    if (best.move.san === san) return false;
    const now = Math.min(best.score, -Thinker.best(after, ms).score);
    // Wer führt, verliert mit einer Figur kaum Gewinnchance. Eine Frage ist sie trotzdem wert.
    // In verlorenen Stellungen nicht: Dort ist fast jeder Zug schlecht, und Fragen nerven nur.
    return chance(best.score) - chance(now) >= 0.13 || (best.score >= 300 && best.score - now >= 400 && now < 500);
  }

  return { isBlunder };
})();

if (typeof module !== "undefined") module.exports = Doubt;
