// Rechnet alles Schwere im Hintergrund, damit die Anzeige beim Nachdenken nicht einfriert.
// Diese Datei läuft zweimal: in der Seite (Brain.ask) und als Arbeiter ohne Anzeige.
// Geht das auf einem Gerät nicht, zum Beispiel beim Öffnen als Datei, wird direkt gerechnet.
const BrainWork = {
  // Tipp: bester Zug, wahrscheinliche Fortsetzung und Ziel
  plan(fen) {
    const { mateIn, goal, line } = Planner.think(new Chess(fen), 600);
    return { mateIn, goal, line: line.map(({ move }) => move.san) };
  },
  // Wäre das ein grober Fehler?
  doubt: (fen, san) => Doubt.isBlunder(fen, san),
  // Knurrs Zug
  reply: (fen, power) => Engine.choose(new Chess(fen), power).san,
  // Rückblick: einen Zug bewerten, eine Aufgabe daraus machen
  judge: (item, ms) => Review.judgeMove(item, ms),
  task: (item, game) => Review.makeTask(item, game),
};

const Brain = (() => {
  if (typeof document === "undefined") return null; // hier ist der Arbeiter selbst
  let worker = null;
  let ready = false;
  let count = 0;
  const waiting = new Map(); // Nummer: { name, args, done }

  const here = ({ name, args, done, fail }) => { try { done(BrainWork[name](...args)); } catch (error) { fail(error); } };
  // Fällt der Arbeiter aus, werden offene Fragen hier beantwortet.
  function giveUp() {
    ready = false;
    worker?.terminate();
    worker = null;
    for (const question of waiting.values()) here(question);
    waiting.clear();
  }
  function start() {
    try {
      worker = new Worker("js/brain.js");
      worker.onerror = (event) => { event.preventDefault?.(); giveUp(); };
      worker.onmessage = ({ data: { id, answer, failed } }) => {
        if (id === "ready") { ready = true; return; }
        const question = waiting.get(id);
        waiting.delete(id);
        if (question) failed ? here(question) : question.done(answer);
      };
    } catch { worker = null; }
  }
  setTimeout(start, 400); // erst soll die App dastehen

  function ask(name, ...args) {
    return new Promise((done, fail) => {
      const question = { name, args, done, fail };
      if (!ready) { here(question); return; }
      waiting.set(++count, question);
      worker.postMessage({ id: count, name, args });
    });
  }
  return { ask, inBackground: () => ready };
})();

if (typeof document === "undefined" && typeof importScripts === "function") {
  importScripts("mirror.js", "lib/chess.js", "chess-board.js", "judge.js", "motifs.js", "engine.js", "thinker.js", "planner.js", "doubt.js", "play-game.js", "review.js");
  onmessage = ({ data: { id, name, args } }) => {
    try { postMessage({ id, answer: BrainWork[name](...args) }); } catch { postMessage({ id, failed: true }); }
  };
  postMessage({ id: "ready" });
}
