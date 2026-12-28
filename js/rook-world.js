// Die kleinen Bretter der Grundlagen: jede Figur kennenlernen, mit Sternen und Felsen (levels.js).
const RookWorld = (() => {
  // Wie die Figur heißt, und was sie sagt, wenn ein Zug nicht geht
  const HEROES = {
    r: { mine: "dein Turm", no: "Um die Ecke geht nicht! Ich rolle nur geradeaus." },
    b: { mine: "dein Läufer", no: "Ich laufe nur schräg!" },
    q: { mine: "deine Dame", no: "Gerade oder schräg, aber nicht um die Ecke!" },
    n: { mine: "dein Springer", no: "Zwei geradeaus, eins zur Seite. Wie ein L!" },
    k: { mine: "dein König", no: "Ein König hat es nicht eilig: immer nur ein Feld." },
    p: { mine: "dein Bauer", no: "Ich gehe geradeaus nach oben. Schräg nur, wenn ich dort jemanden schlage!" },
  };

  // ---------- Spielbrett ----------
  let index = 0;       // welches Level
  let state = null;    // aktuelle Stellung
  let past = [];       // frühere Stellungen für "Zurück"
  let selected = 0;    // welcher Turm ist gewählt
  let showMoves = false;
  let hintSquare = null;
  let busy = false;    // true, solange eine Animation läuft

  const { say, piece, shake } = Stage;

  function openLevel(level) {
    index = LEVELS.indexOf(level);
    state = Rules.start(level);
    past = [];
    selected = 0;
    showMoves = Boolean(level.showMoves);
    hintSquare = null;
    busy = false;
    Stage.open(game, { name: level.name, world: { guide: ["w", state.piece], who: level.who || "Rumpel", tile: ["blue", "rook"], levels: LEVELS }, text: level.text, size: state.size, back: "turm" });
    draw();
  }

  function describe(square, view) {
    if (view.heroes.includes(square)) return HEROES[view.piece].mine + (view.heroes.length > 1 ? ` ${view.heroes.indexOf(square) + 1}` : "");
    if (view.stars.includes(square)) return "Stern";
    if (view.pawns.includes(square)) return "schlafender Bauer";
    if (view.rocks.includes(square)) return "Fels";
    if (view.guards.includes(square)) return "Gegner-Turm Grimm";
    if (view.king === square) return "König Knurr";
    return "leer";
  }

  // Zeichnet eine Stellung. Vorhandene Figuren gleiten auf ihr neues Feld.
  function draw(view = state) {
    const { size } = view;
    const targets = showMoves && !busy ? Rules.heroMoves(view, selected) : [];
    const danger = Rules.dangerSquares(view);
    const guarded = view.king === null ? new Set() : Rules.guardedSquares(view);
    Stage.squares(size, (s) => ({
      classes: [
        danger.has(s) && "danger",
        guarded.has(s) && !view.rocks.includes(s) && "guarded",
        targets.includes(s) && "target",
        view.heroes.length > 1 && view.heroes[selected] === s && "active",
        hintSquare === s && "hint",
      ],
      label: describe(s, view) + (danger.has(s) ? ", gefährlich" : guarded.has(s) ? ", bewacht" : ""),
    }));

    const wanted = new Map();
    view.rocks.forEach((s) => wanted.set(`rock${s}`, [s, Pieces.rock, "rock"]));
    view.stars.forEach((s) => wanted.set(`star${s}`, [s, Pieces.star, "star"]));
    view.pawns.forEach((s) => wanted.set(`pawn${s}`, [s, Pieces.pawn, "pawn"]));
    view.guards.forEach((s, i) => wanted.set(`guard${i}`, [s, Pieces.guard, "guard"]));
    if (view.king !== null) wanted.set("king", [view.king, Pieces.king, "king"]);
    view.heroes.forEach((s, i) => wanted.set(`hero${i}`, [s, Pieces.hero(view.piece, i), "hero"]));

    Stage.pieces(size, wanted);
    Stage.tools({
      status: `Züge: ${past.length} · Bestwert: ${LEVELS[index].par}`,
      undo: !busy && past.length > 0, restart: !busy && past.length > 0, hint: !busy,
    });
  }

  // Erklärt in Rumpels Worten, warum ein Zug nicht geht.
  function whyNot(to) {
    const { size, heroes } = state;
    const from = heroes[selected];
    if (state.rocks.includes(to)) return "Autsch, der Fels ist zu hart für mich.";
    const sameRow = Math.floor(from / size) === Math.floor(to / size);
    const sameColumn = from % size === to % size;
    const piece = state.piece;
    const slanted = Math.abs(Math.floor(from / size) - Math.floor(to / size)) === Math.abs((from % size) - (to % size));
    if (piece === "p" && sameColumn && state.pawns.includes(to)) return "Geradeaus kann ich nicht schlagen. Da komme ich nicht vorbei!";
    if ("nkp".includes(piece) || !((piece !== "b" && (sameRow || sameColumn)) || (piece !== "r" && slanted))) return HEROES[piece].no;
    if (to === state.king) return "Den König schlägt man nie. Nimm ihm alle Felder weg!";
    return "Da steht was im Weg, und springen kann ich nicht.";
  }

  async function tap(square) {
    if (busy) return;
    const tappedHero = state.heroes.indexOf(square);
    if (tappedHero !== -1) {
      selected = tappedHero;
      showMoves = true;
      hintSquare = null;
      draw();
      return;
    }

    const outcome = Rules.play(state, selected, square);
    if (outcome.result === "illegal") {
      Sound.play("no");
      say(whyNot(square));
      shake(`hero${selected}`);
      return;
    }

    const stillHere = Stage.sameRound();
    const before = state;
    busy = true;
    hintSquare = null;

    if (outcome.result === "caught" || outcome.result === "stalemate") {
      draw(outcome.moved);
      Sound.play("move");
      await wait(450);
      if (!stillHere()) return;
      if (outcome.result === "caught") {
        const isKing = before.king !== null;
        const hero = outcome.moved.heroes.indexOf(outcome.at);
        piece(isKing ? "king" : `guard${outcome.moved.guards.indexOf(outcome.by)}`).style.transform = piece(`hero${hero}`).style.transform;
        piece(`hero${hero}`).classList.add("hurt");
        say(isKing ? "Hey! Knurr schnappt sich Türme, die allein neben ihm stehen." : "Erwischt! Auf diesem Feld sieht mich Grimm.");
      } else {
        shake("king");
        say("Das ist Patt: Knurr kann nicht weg, aber keiner greift ihn an. Zählt nicht!");
      }
      Sound.play("oops");
      await wait(1300);
      if (!stillHere()) return;
      $("pieces").querySelectorAll(".hurt").forEach((e) => e.classList.remove("hurt"));
      busy = false;
      draw();
      return;
    }

    past.push(before);
    state = outcome.state;
    showMoves = Boolean(LEVELS[index].showMoves);
    const starTaken = outcome.moved.stars.length < before.stars.length;
    const pawnTaken = outcome.moved.pawns.length < before.pawns.length;
    draw(outcome.moved);
    Sound.play(state.king !== null && outcome.result === "win" ? "mate" : pawnTaken ? "hit" : "move");
    if (starTaken) Sound.play("star");
    if (starTaken || pawnTaken || outcome.result === "win") Stage.mood("freut");
    if (starTaken || pawnTaken || outcome.result === "win") Stage.praise(square);

    if (outcome.result === "win") {
      if (state.king !== null) {
        piece("king").classList.add("hurt");
        say("Schachmatt!", "freut");
      }
      await wait(state.king !== null ? 1100 : 550);
      if (stillHere()) showWin();
      return;
    }
    await wait(state.king !== null ? 400 : 180);
    if (!stillHere()) return;
    busy = false;
    draw();
  }

  function showWin() {
    const level = LEVELS[index];
    const moves = past.length;
    const count = Rules.crowns(moves, level.par);
    const next = levelAfter(BASICS, level);
    Stage.win({
      id: level.id,
      count,
      pictures: state.heroes.map((_, i) => Pieces.hero(state.piece, i)()),
      title: level.boss && "Knurr ist besiegt!",
      result: count === 3 ? `${moves} Züge, besser geht's nicht.` : `${moves} Züge. Es geht auch in ${level.par}!`,
      lesson: level.lesson,
      next: next ? next.id : "turm",
      nextLabel: next ? "Weiter" : "Zur Übersicht",
    });
  }

  function giveHint() {
    if (busy) return;
    const path = Rules.solve(state);
    if (!path) { say("So kommen wir nicht mehr ans Ziel. Nimm einen Zug zurück!"); return; }
    selected = path[0].hero;
    hintSquare = path[0].to;
    showMoves = false;
    say(state.heroes.length > 1 ? "Roll den markierten Turm auf das leuchtende Feld." : "Probier mal das leuchtende Feld!");
    draw();
  }

  // Einen Turm zum Ziehen aufnehmen
  function grab(square) {
    const hero = state.heroes.indexOf(square);
    if (busy || hero === -1) return null;
    selected = hero;
    showMoves = true;
    hintSquare = null;
    draw();
    return `hero${hero}`;
  }

  const game = {
    tap, grab,
    undo() { state = past.pop(); hintSquare = null; draw(); },
    restart: () => openLevel(LEVELS[index]),
    hint: giveHint,
  };

  return { openLevel };
})();
