// Der Partie-Rückblick: sucht nach einer Partie die wichtigsten Fehler und macht
// daraus Aufgaben. Man sieht die eigene Stellung noch mal und findet den besseren Zug.
const Review = (() => {
  const { VALUE } = Motifs;
  const MOST = 3;         // so viele Fehler höchstens zeigen
  const MISTAKE = 0.12;   // ab so viel verlorener Gewinnchance zählt ein Zug als Fehler

  // Gewinnchance (0 bis 1) aus der Bewertung in Hundertstel-Bauern
  const chance = (score) => 1 / (1 + 10 ** (-score / 350));

  // Wie viel Gewinnchance hat dieser Zug gekostet? Füllt best, before, after, lost ...
  function judgeMove(item, ms) {
    const chess = new Chess(item.fen);
    const best = Thinker.best(chess, ms);
    Object.assign(item, { best: best.move.san, mateIn: best.mateIn, before: best.score, after: best.score, reply: null, replyMate: null });
    chess.move(item.san);
    if (item.san !== item.best && !chess.isCheckmate()) {
      if (chess.isGameOver()) item.after = 0;
      else {
        const answer = Thinker.best(chess, ms);
        item.after = Math.min(best.score, -answer.score);
        item.reply = answer.move.san;
        item.replyMate = answer.mateIn;
      }
    }
    item.lost = chance(item.before) - chance(item.after);
    // Ein verpasstes schnelles Matt zählt immer, auch wenn man noch gewinnt.
    if (item.mateIn && item.mateIn <= 2 && !chess.isCheckmate() && item.after < 29000) item.lost = Math.max(item.lost, 0.3);
    return item;
  }

  // In der App rechnet das der Hintergrund (brain.js), in den Werkzeugen direkt.
  const ask = async (name, item, extra) => (typeof Brain === "undefined" ? { judge: judgeMove, task: makeTask }[name](item, extra) : Brain.ask(name, item, extra));

  // Bewertet jeden eigenen Zug. onMove(n, san) kommt vor jedem Halbzug, onCheck(n, von) in der
  // zweiten Runde: Verdächtige Züge werden gründlicher nachgeprüft, damit keine falsche Kritik kommt.
  // Liefert einer der beiden false, wird abgebrochen (Ergebnis: null).
  async function analyse(game, { ms = 100, onMove = async () => {}, onCheck = async () => {} } = {}) {
    const chess = new Chess(game.fen);
    const list = [];
    for (const [i, san] of game.line.entries()) {
      if ((await onMove(i, san)) === false) return null;
      if (chess.turn() === "b") { chess.move(san); continue; }
      const fen = chess.fen();
      const { from, to } = new Chess(fen).move(san);
      list.push(await ask("judge", { number: list.length + 1, fen, san, from, to }, ms));
      chess.move(san);
    }
    const suspects = list.filter((m) => m.lost >= MISTAKE * 0.6).sort((a, b) => b.lost - a.lost).slice(0, 7);
    for (const [i, item] of suspects.entries()) {
      if ((await onCheck(i, suspects.length)) === false) return null;
      Object.assign(item, await ask("judge", { ...item }, ms * 5));
    }
    for (const item of list) if (!suspects.includes(item)) item.lost = 0;
    return list;
  }

  // Die wichtigsten Fehler, höchstens einer pro Gedanke, in der Reihenfolge der Partie
  function pickMistakes(list) {
    const chosen = [];
    for (const item of list.filter((m) => m.lost >= MISTAKE).sort((a, b) => b.lost - a.lost)) {
      const same = chosen.some((c) => Math.abs(c.number - item.number) <= 2 && (c.best === item.best || c.reply === item.reply));
      if (!same) chosen.push(item);
      if (chosen.length === MOST) break;
    }
    return chosen.sort((a, b) => a.number - b.number);
  }

  // Der schönste eigene Zug: der beste Zug, in dem auch ein Trick steckt
  function pickHighlight(list) {
    for (const kind of ["mate", "fork", "skewer", "discovered", "hanging", "pin"]) {
      for (const item of list) {
        if (item.san !== item.best || chance(item.before) < 0.4) continue;
        const before = new Chess(item.fen);
        const after = new Chess(item.fen);
        const motif = Motifs.analyse(kind, before, after, after.move(item.san));
        if (motif) return { ...item, text: motif.text };
      }
    }
    return null;
  }

  // Was an dem Zug falsch war, in einem Satz. kind bestimmt den Merksatz am Ende.
  function explain(item) {
    if (item.mateIn && item.mateIn <= 3) return { kind: "mate", text: item.mateIn === 1 ? "Dabei war Matt in einem Zug drin!" : `Dabei war Matt in ${item.mateIn} Zügen drin!` };
    if (item.replyMate) return { kind: "danger", text: item.replyMate === 1 ? "Danach hätte Knurr dich sofort mattsetzen können." : `Danach hätte Knurr dich in ${item.replyMate} Zügen mattsetzen können.` };
    const chess = new Chess(item.fen);
    const mine = chess.move(item.san);
    if (chess.isStalemate()) return { kind: "stalemate", text: "Das war Patt, also nur unentschieden!" };
    const reply = item.reply && chess.moves({ verbose: true }).find((m) => m.san === item.reply);
    if (reply?.captured && VALUE[reply.captured] >= 3 && VALUE[reply.captured] > (mine.captured ? VALUE[mine.captured] : 0)) {
      return { kind: "loose", piece: reply.captured, text: `Danach konnte Knurr ${YOUR[reply.captured]} auf ${reply.to} schlagen.` };
    }
    const better = new Chess(item.fen).move(item.best);
    if (better.captured && VALUE[better.captured] >= 3) return { kind: "missed", text: "Dabei hättest du etwas gewinnen können." };
    if (reply) {
      // Steckt in Knurrs Antwort ein Trick? Dafür die Stellung aus seiner Sicht ansehen.
      const before = new Chess(mirrorFen(chess.fen()));
      const after = new Chess(before.fen());
      const answer = after.move(mirrorText(reply.san));
      const name = `${NAMES[reply.piece]} nach ${reply.to}`;
      if (Motifs.analyse("fork", before, after, answer)) return { kind: "danger", text: `Danach konnte Knurr mit ${name} mehrere Figuren gleichzeitig angreifen.` };
      if (Motifs.analyse("skewer", before, after, answer) || Motifs.analyse("pin", before, after, answer)) return { kind: "danger", text: `Danach konnte Knurr mit ${name} eine deiner Figuren festnageln.` };
      if (reply.captured) return { kind: "loose", piece: reply.captured, text: `Danach konnte Knurr ${YOUR[reply.captured]} auf ${reply.to} schlagen.` };
      const target = Motifs.inDanger(new Chess(mirrorFen(after.fen()).replace(/ [wb] /, " w ")))[0];
      const piece = target && new Chess(chess.fen()).get(target);
      if (piece && VALUE[piece.type] >= 3) return { kind: "loose", piece: piece.type, text: `Danach griff ${name} ${YOUR[piece.type]} auf ${target} an.` };
      return { kind: "plan", text: `Danach stand Knurr mit ${name} besser.` };
    }
    return { kind: "plan", text: "Danach stand Knurr besser." };
  }

  const TIPS = {
    mate: "Prüf jedes Schach: Welche Felder hätte Knurr danach noch?",
    danger: "Schau zuerst, womit Knurr dich mattsetzen will. Welcher Zug verhindert es?",
    stalemate: "Knurr braucht noch ein freies Feld, oder es muss Schach sein.",
    loose: "Was steht ungeschützt? Rette es, oder schlag selbst zuerst!",
    missed: "Such alle Schläge und Schachs. Einer davon lohnt sich.",
    plan: "Such den Zug, der am meisten bedroht oder am besten schützt.",
  };
  const LESSONS = {
    mate: "Dein Merksatz: Vor jedem Zug erst alle Schachs prüfen. Vielleicht ist es schon matt!",
    danger: "Dein Merksatz: Frag nach jedem Zug von Knurr, ob dein König in Gefahr ist.",
    stalemate: "Dein Merksatz: Kein Schach? Dann prüf, ob Knurr noch ziehen kann.",
    loose: "Dein Merksatz: Bevor du loslässt, schau, ob danach etwas ungeschützt steht.",
    missed: "Dein Merksatz: Such zuerst nach Schlägen. Oft liegt etwas umsonst herum.",
    plan: "Dein Merksatz: Kein Trick da? Dann verbessere deine schlechteste Figur.",
  };

  // Alle Züge, die fast so gut sind wie der beste
  function goodMoves(item) {
    const chess = new Chess(item.fen);
    return chess.moves().filter((san) => {
      if (san === item.best || san === item.san) return false;
      chess.move(san);
      let score = 0;
      if (chess.isCheckmate()) score = 30000;
      else if (!chess.isGameOver()) score = -Thinker.best(chess, 30).score;
      chess.undo();
      return item.mateIn ? score > 29000 && score >= item.before - 1 : chance(item.before) - chance(score) < 0.05;
    });
  }

  // Kurzfassung einer Partie für die Muster im Profil (patterns.js)
  const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR";
  function summarise(list, game) {
    const phase = (item) => (item.fen.split(" ")[0].replace(/[^nbrq]/gi, "").length <= 6 ? "end" : item.number <= 10 && game.fen.startsWith(START) ? "start" : "middle");
    return {
      mistakes: list.filter((m) => m.lost >= MISTAKE).map((m) => { const { kind, piece } = explain(m); return { n: m.number, kind, phase: phase(m), ...(piece ? { piece } : {}) }; }),
      lead: list.some((m) => m.before >= WINNING),
    };
  }

  // Wertet noch nicht angesehene Partien im Hintergrund aus. goOn() liefert false, wenn man
  // weitergeblättert hat, step(offen) kommt nach jeder Partie.
  async function catchUp(goOn, step) {
    const open = () => Progress.games().filter((g) => !g.summary && g.moves >= 5).slice(-20);
    for (let game; (game = open().at(-1));) {
      step(open().length);
      const rest = async () => { await wait(15); return goOn(); };
      try {
        const list = await analyse(game, { ms: 40, onMove: rest, onCheck: rest });
        if (!list) return;
        game.summary = summarise(list, game);
      } catch { game.summary = { mistakes: [], lead: false, broken: true }; } // eine kaputte Partie soll die anderen nicht aufhalten
      Progress.storeGames();
    }
    step(0);
  }

  // Ein verschenkter Sieg: die letzte Stellung, in der man klar auf Gewinn stand, ohne gewonnen
  // zu haben. Lieber eine, in der das Matt noch nicht direkt auf dem Brett steht.
  const WINNING = 450;
  function pickLead(list, game) {
    if (game.result === "won") return null;
    const winning = list.filter((m) => m.before >= WINNING);
    const item = winning.filter((m) => !m.mateIn || m.mateIn > 2).at(-1) || winning.at(-1);
    return item ? { fen: item.fen, number: item.number } : null;
  }

  // Spielt von einer Stellung aus gegen Knurr weiter. Die eigentliche Partie bleibt im Rückblick.
  function playFrom(game, fen, text) {
    Progress.setReplay({ fen, text, side: game.side, back: game === Progress.lastGame() ? "rueckblick" : `rueckblick-${game.date}` });
    location.hash = "ab-hier";
  }
  function openReplay() {
    const replay = Progress.replay();
    if (!replay) { location.hash = "spielen"; return; }
    const { fen, text, side, back } = replay;
    PlayGame.open({ id: "ab-hier", home: back, guide: [side === "b" ? "w" : "b", "k", true] }, {
      id: "ab-hier", name: "Noch mal ab hier", side, practice: true,
      lesson: "Dieselbe Stellung, ein besseres Ende. Genau so werden Fehler zu Können.",
      play: { level: "passend", starts: [{ name: "", fen, text }] },
    });
  }

  function makeTask(item, game) {
    const { kind, text } = explain(item);
    const chess = new Chess(item.fen);
    const played = chess.moves({ verbose: true }).find((m) => m.san === item.san);
    const best = chess.moves({ verbose: true }).find((m) => m.san === item.best);
    // Knurrs Antwort auf den Fehler als Pfeil (falls die Erklärung davon spricht)
    const wrong = new Chess(item.fen);
    wrong.move(item.san);
    const reply = !["mate", "missed", "stalemate"].includes(kind) && item.reply && wrong.moves({ verbose: true }).find((m) => m.san === item.reply);
    const story = reply ? [{ from: played.from, to: played.to, kind: "now" }, { from: reply.from, to: reply.to, kind: "reply" }] : null;
    // Und wie es nach dem besseren Zug weitergeht
    const { line, goal } = Planner.follow(chess, best, item.mateIn, 150);
    return {
      key: `eigen-${game.date}-${item.number}`, topic: "eigen", kind, side: game.side, fen: item.fen,
      best: [item.best], ok: goodMoves(item), was: [item.from, item.to],
      ask: `Zug ${item.number}: ${inWords(played)}. ${text} Was war besser?`,
      tip: TIPS[kind], why: Planner.words(PlayGame.reason(chess, best, item.mateIn), best, goal),
      after: line[0].after.fen(), story, then: Planner.arrows(line).slice(1),
    };
  }

  // ---------- Anzeige ----------
  const leadButton = (game) => game.lead && { label: `Sieg nachholen (ab Zug ${game.lead.number})`, action: () => playFrom(game, game.lead.fen, "Hier standest du klar auf Gewinn. Bring es diesmal zu Ende!") };

  function showTasks(game, tasks, back) {
    const { highlight } = game;
    const kinds = tasks.map((t) => t.kind);
    const main = [...kinds].sort((a, b) => kinds.filter((k) => k === b).length - kinds.filter((k) => k === a).length)[0];
    const level = {
      id: "rueckblick", name: "Rückblick", doneTitle: "Gut nachgedacht!", side: game.side,
      text: "", ask: tasks, extra: leadButton(game),
      replay: (task) => task.after && playFrom(game, task.after, "Dein besserer Zug steht schon auf dem Brett. Mach was draus!"),
      meh: "Besser als vorher, aber es gibt noch einen stärkeren Zug.",
      result: highlight && `Dein schönster Zug war Zug ${highlight.number}: ${highlight.text}`,
      lesson: LESSONS[main],
    };
    PuzzleGame.open({ id: "rueckblick", home: back, guide: ["w", "q"], who: "Rückblick", tile: ["purple", "again"], levels: [level] }, level);
  }

  // Ohne Datum geht es um die letzte Partie.
  async function open(date) {
    const game = date ? Progress.findGame(date) : Progress.lastGame();
    if (!game?.line) { location.hash = date ? "partien" : "spielen"; return; }
    const back = date ? "partien" : "heute";
    if (game.review?.length) {
      const known = Progress.own().filter((t) => game.review.includes(t.key));
      if (known.length) { showTasks(game, known.sort((a, b) => a.key.localeCompare(b.key, "de", { numeric: true })), back); return; }
    }

    // Die Partie läuft auf dem Brett noch einmal ab, während gerechnet wird.
    Stage.open({ tap() {}, grab: () => null, undo() {}, restart() {}, hint() {} }, {
      name: "Rückblick", world: { guide: ["w", "q"], who: "Rückblick", tile: ["purple", "again"], levels: [] }, text: "Ich schaue mir deine Partie noch einmal an ...", size: 8, back, side: game.side,
    });
    const stillHere = Stage.sameRound();
    const board = createChessBoard(game.fen, () => {});
    const show = (i) => {
      board.draw();
      Stage.tools({ status: `Zug ${Math.floor(i / 2) + 1} von ${Math.ceil(game.line.length / 2)}`, undo: null, restart: null, hint: null });
    };
    show(0);
    const list = await analyse(game, {
      async onMove(i, san) {
        if (!stillHere()) return false;
        board.move(san);
        show(i);
        await wait(30); // Bild zeigen, dann weiterrechnen
        return stillHere();
      },
      async onCheck(i, count) {
        if (!stillHere()) return false;
        Stage.say("Moment, ein paar Züge schaue ich mir noch genauer an ...");
        Stage.tools({ status: `Prüfung ${i + 1} von ${count}`, undo: null, restart: null, hint: null });
        await wait(30);
        return stillHere();
      },
    });
    if (!list || !stillHere()) return;
    const highlight = pickHighlight(list);
    game.summary = summarise(list, game);
    game.lead = pickLead(list, game);
    game.highlight = highlight && { number: highlight.number, text: highlight.text };
    const tasks = [];
    for (const item of pickMistakes(list)) tasks.push(await ask("task", item, game));
    if (!stillHere()) return;
    Progress.addOwn(tasks, game);
    Journal.add("R", new Date(game.date).toLocaleString("sv").slice(0, 16), game.summary.mistakes.map((m) => `${m.n}:${m.kind}`).join(" ") || "keine");
    if (tasks.length) { showTasks(game, tasks, back); return; }
    Stage.win({
      id: "rueckblick", count: 3, pictures: [Pieces.chess("w", "q")], title: "Saubere Partie!",
      result: "Ich habe keinen großen Fehler gefunden.",
      lesson: highlight ? `Dein schönster Zug war Zug ${highlight.number}: ${highlight.text}` : "Weiter so! Trau dich ruhig an einen stärkeren Knurr.",
      next: back, nextLabel: "Fertig", extra: leadButton(game), again: false,
    });
  }

  return { judgeMove, open, openReplay, analyse, summarise, catchUp, pickLead, pickMistakes, pickHighlight, explain, makeTask };
})();

if (typeof module !== "undefined") module.exports = Review;
