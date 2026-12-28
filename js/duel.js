// Zu zweit an einem Gerät. Zählt für nichts: keine Stärke, keine Kronen, keine Statistik.
// Das Handy liegt zwischen beiden, das Brett dreht sich nie. Hier steht, anders als sonst, die echte
// Stellung auf dem Brett: Weiß unten, Schwarz sitzt gegenüber, beide ziehen selbst.
const Duel = (() => {
  const { VALUE } = Motifs;
  const KEY = "schach-abenteuer-duell"; // eigener Platz, getrennt vom Fortschritt
  const NAME = { w: "Weiß", b: "Schwarz" };
  const KING = { w: ["k", "night"], b: ["k", "day"] }; // heller König auf dunkler Kachel und umgekehrt
  const other = (color) => (color === "w" ? "b" : "w");
  const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

  let save = { line: [] };
  try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* noch keine Partie */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* Speichern nicht erlaubt */ } };
  // Beim Nachdenken soll das Handy nicht ausgehen. Nicht jeder Browser erlaubt das, dann bleibt es wie immer.
  let awake = null;
  async function stayAwake() {
    if (location.hash !== "#zu-zweit" || document.hidden) { awake?.release().catch(() => {}); awake = null; return; }
    if (awake && !awake.released) return;
    try { awake = await navigator.wakeLock.request("screen"); } catch { awake = null; }
  }
  document.addEventListener("visibilitychange", stayAwake);
  window.addEventListener("hashchange", () => { stayAwake(); if ($("duel-end").open) $("duel-end").close(); });

  const running = () => Math.ceil(save.line.length / 2);

  function open() {
    const past = [];  // Figuren vor jedem Zug, zum Zurücknehmen
    let busy = false;
    let board = null;
    const turn = () => board.chess.turn();

    // Was hat eine Farbe schon geschlagen? Wertvolles zuerst
    const taken = (color) => board.chess.history({ verbose: true }).filter((m) => m.color === color && m.captured).map((m) => m.captured).sort((a, b) => VALUE[b] - VALUE[a]);
    const worth = (color) => board.chess.board().flat().reduce((sum, p) => sum + (p?.color === color ? VALUE[p.type] : 0), 0);

    const back = (color) => (turn() === color ? 2 : 1);

    // Die Leisten an beiden Seiten, ganz ohne Worte: Der König dessen, der dran ist, ist wach, der andere
    // döst. Bei Schach staunt er. ending = Farbe des Gewinners oder "draw"
    function draw(ending) {
      board.draw();
      const look = (color) => ({
        person: KING[color], taken: taken(color), lead: worth(color) - worth(other(color)),
        mood: ending ? (ending === color ? "freut" : "ruht") : turn() !== color ? "ruht" : board.chess.inCheck() ? "staunt" : "ruhig",
        // Jeder nimmt seinen eigenen letzten Zug zurück. Hat der andere schon geantwortet, geht die Antwort mit.
        undo: !busy && past.length >= back(color) && (() => undo(color)),
        flag: !busy && past.length > 0 && (() => finishEarly(color)),
        label: ending ? `${NAME[color]}${ending === color ? " gewinnt" : ""}` : `${NAME[color]}${turn() !== color ? "" : board.chess.inCheck() ? " steht im Schach" : " ist am Zug"}`,
      });
      Stage.seats(ending ? null : turn(), { w: look("w"), b: look("b") });
    }

    function play(wanted) {
      past.push(board.snapshot());
      const move = board.move(wanted);
      save.line = board.chess.history();
      store();
      if (isOver()) return;
      draw();
      Stage.tell(`${NAME[other(turn())]}: ${inWords(move)}. ${board.chess.inCheck() ? "Schach! " : ""}${NAME[turn()]} ist am Zug.`);
    }

    function isOver() {
      const { chess } = board;
      if (!chess.isGameOver()) return false;
      const mate = chess.isCheckmate();
      const winner = other(turn());
      const moves = Math.ceil(chess.history().length / 2);
      const why = chess.isStalemate() ? `Patt: ${NAME[turn()]} kann nicht mehr ziehen.`
        : chess.isThreefoldRepetition() ? "Dreimal dieselbe Stellung."
          : chess.isInsufficientMaterial() ? "Mit diesen Figuren kann keiner mehr mattsetzen." : "50 Züge ohne Schlagen und ohne Bauernzug.";
      end(mate ? winner : null, mate ? `Schachmatt in ${moves} Zügen` : why, mate ? 1300 : 1600);
      if (mate) $("pieces").querySelector(`[data-key="${board.keyOf("k", turn())}"]`)?.classList.add("hurt");
      return true;
    }

    // Schluss, egal wie. winner = Farbe oder null bei Unentschieden
    function end(winner, reason, pause) {
      const stillHere = Stage.sameRound();
      busy = true;
      save.line = []; // Beim nächsten Mal beginnt eine neue Partie
      store();
      draw(winner || "draw");
      Stage.tell(`${winner ? `${NAME[winner]} gewinnt.` : "Unentschieden."} ${reason}`);
      wait(pause).then(() => {
        if (!stillHere()) return;
        Stage.win({
          casual: true,
          pictures: winner ? [Icons.person(KING[winner], "freut")] : [Icons.person(KING.w, "ruht"), Icons.person(KING.b, "ruht")],
          title: winner ? `${NAME[winner]} gewinnt!` : "Unentschieden!",
          result: reason,
          nextLabel: "Revanche", action: open,
          over: winner === "b", // der Gewinner darf es lesen
          extra: { label: "Fertig", to: "spielen" }, again: false,
        });
      });
    }

    // Aufgeben oder sich auf Unentschieden einigen. Das Fenster dreht sich zu dem, der gefragt hat.
    function finishEarly(color) {
      const box = $("duel-end");
      const stillHere = Stage.sameRound();
      box.classList.toggle("over", color === "b");
      box.returnValue = "";
      box.showModal();
      box.addEventListener("close", () => {
        if (!stillHere() || !box.returnValue) return;
        if (box.returnValue === "draw") end(null, "Ihr habt euch geeinigt", 500);
        else end(other(color), `${NAME[color]} gibt auf`, 500);
      }, { once: true });
    }

    function undo(color) {
      const count = back(color);
      if (busy || past.length < count) return;
      let tokens;
      for (let i = 0; i < count; i++) tokens = past.pop();
      board.takeBack(count, tokens);
      save.line = board.chess.history();
      store();
      draw();
      Stage.tell(`${NAME[color]} nimmt den Zug zurück. ${NAME[turn()]} ist am Zug.`);
    }

    Stage.open({
      tap: (s) => { if (!busy) board.tap(s); },
      grab: (s) => (busy ? null : board.grab(s)),
      undo() {}, hint() {}, restart() {},
      refresh() { if (!busy) draw(); },
    }, {
      name: "Zu zweit", size: 8, back: "spielen", text: "",
      world: { id: "duell", guide: ["w", "k"], who: "", tile: ["black", "king"], levels: [] },
    });
    board = createChessBoard(START, play, { both: true });
    for (const san of save.line) { past.push(board.snapshot()); board.move(san); }
    draw();
    stayAwake();
  }

  return { open, running };
})();
