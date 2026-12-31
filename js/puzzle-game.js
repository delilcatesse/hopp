// Level mit Aufgaben in bis zu drei Runden: Zeigen, Üben (mit Fragen) und Allein.
// Nach einem Fehler zeigt Knurr seine Antwort, danach steht alles wieder wie vorher.
const PuzzleGame = (() => {
  const SAFE = "Nein, alles sicher"; // Antwort auf „Ist eine deiner Figuren in Gefahr?“
  const ROUNDS = { show: "Zeigen", ask: "Üben", alone: "Allein" };
  const { MINE, WHOM } = Motifs;

  const QUESTIONS = {
    hanging: "Welche Figur von Knurr hat keinen Beschützer?",
    fork: "Welcher Zug greift alle umrandeten Figuren auf einmal an?",
    pin: "Zwei umrandete Figuren auf einer Linie, die wertvollere hinten. Wer nutzt das?",
    skewer: "Zwei umrandete Figuren auf einer Linie, die wertvollere vorn. Wer spießt sie auf?",
    discovered: "Hinter einer deiner Figuren lauert eine andere. Wer geht mit Schwung aus dem Weg?",
    defend: "Knurr droht etwas! Finde es heraus und verhindere es.",
    trade: "Welcher Tausch lohnt sich, auch wenn Knurr zurückschlägt?",
    improve: "Kein Trick in Sicht. Welche deiner Figuren hat am wenigsten zu tun?",
    file: "Dein Turm sucht freie Bahn. Welche Linie passt?",
    outpost: "Wo kann ein Springer stehen, ohne dass ihn je ein Bauer vertreibt?",
    lever: "Mit welchem Bauern greifst du die umrandete Kette an?",
    mate: "Lila sind Knurrs freie Felder. Setz ihn in einem Zug matt!",
    mate2: "Matt in zwei Zügen! Welches Schach lässt Knurr kaum eine Wahl?",
  };
  const TIPS = {
    hanging: "Zähl bei jeder Figur von Knurr: Wer würde zurückschlagen, wenn du sie nimmst?",
    fork: "Such ein Feld, von dem aus eine deiner Figuren alle Ziele sieht. Ein Schach ist besonders stark.",
    pin: "Turm, Läufer oder Dame: Wer kann sich auf dieselbe Linie wie die beiden stellen?",
    skewer: "Greif die vordere Figur an. Wenn sie flieht, ist die hintere dran.",
    discovered: "Such deine Figur, die einer Dame, einem Turm oder Läufer im Weg steht.",
    defend: "Stell dir vor, Knurr wäre am Zug. Was würde er schlagen, oder wo würde er mattsetzen?",
    trade: "Was gibst du, was bekommst du? Bauer 1, Springer und Läufer 3, Turm 5, Dame 9.",
    improve: "Zähl bei Springern und Läufern die Felder, die sie sehen. Wer sieht fast nichts?",
    file: "Such eine Linie ohne eigenen Bauern, oder schau auf die siebte Reihe.",
    outpost: "Das Feld sollte ein eigener Bauer beschützen, und daneben darf kein gegnerischer Bauer mehr kommen.",
    lever: "Ein Bauer geht einen Schritt vor und bedroht einen anderen. Danach öffnen sich Linien.",
    mate: "Prüf jedes Schach: Bleibt danach noch ein lila Feld frei?",
    mate2: "Probier im Kopf alle Schachs durch. Auf welches hat Knurr nur eine Antwort?",
  };

  // Erklärt einen richtigen Zug.
  function describe(task, step, before, after, move) {
    if (task.says?.[step]) return task.says[step];
    if (step === 0 && task.why) return task.why;
    if (task.threat) return rescue(task, before, after, move);
    const motif = step === 0 && Motifs.analyse(task.motif, before, after, move);
    if (motif) return motif.text;
    if (after.isCheckmate()) return Motifs.analyse("mate", before, after, move).text;
    if (move.promotion) return `Geschafft: Dein Bauer wird ${move.promotion === "q" ? "zur Dame" : `zu einem ${NAMES[move.promotion]}`}!`;
    if (after.inCheck()) {
      const answers = after.moves().length;
      return `${move.captured ? `${MINE[move.piece]} schlägt ${WHOM[move.captured]} mit Schach!` : "Schach!"} ${answers === 1 ? "Knurr hat nur eine Antwort." : answers <= 3 ? `Knurr hat nur ${answers} Antworten.` : "Knurr muss reagieren."}`;
    }
    if (move.captured) return `${MINE[move.piece]} holt ${WHOM[move.captured]} auf ${move.to}.`;
    return Motifs.plain(before, after, move).text;
  }

  // Erklärt, wie der Zug eine Drohung abwehrt: schlagen, weglaufen, dazwischenstellen, beschützen.
  function rescue(task, before, after, move) {
    const [attacker, target] = [task.by[0], task.threat];
    const type = before.get(target).type;
    if (after.isCheckmate()) return "Noch besser: Du setzt Knurr selbst matt!";
    if (move.captured && move.to === attacker) return `${MINE[move.piece]} schlägt den Angreifer einfach selbst. Gefahr vorbei!`;
    if (type === "k") return `${inWords(move)}: Damit ist das Matt verhindert.`;
    if (move.from === target) return `${MINE[type]} geht aus der Gefahr. Auf ${move.to} ist ${type === "q" ? "sie" : "er"} sicher.${after.inCheck() ? " Und es ist sogar Schach!" : ""}`;
    if (after.inCheck()) return `Schach! Knurr muss erst seinen König retten, und du behältst ${YOUR[type]}.`;
    if (!after.attackers(target, "b").includes(attacker)) return `${MINE[move.piece]} stellt sich dazwischen. Jetzt kommt Knurr nicht mehr an ${YOUR[type]} heran.`;
    if (after.attackers(target, "w").length > before.attackers(target, "w").length) return `${MINE[move.piece]} hilft: Jetzt ist ${target} besser beschützt, und Schlagen lohnt sich für Knurr nicht mehr.`;
    return `Gegenangriff! ${PlayGame.reason(before, move, null).text}`;
  }

  // Lila: Felder, auf die Knurrs König gerade noch fliehen könnte
  function flights(chess) {
    const king = chess.findPiece({ type: "k", color: "b" })[0];
    const copy = new Chess(chess.fen());
    copy.remove(king);
    return new Set(Array.from({ length: 64 }, (_, s) => s).filter((s) => {
      const k = toSquare(king);
      const near = Math.max(Math.abs((s % 8) - (k % 8)), Math.abs((s >> 3) - (k >> 3))) === 1;
      return near && copy.get(toName(s))?.color !== "b" && !copy.isAttacked(toName(s), "w");
    }));
  }

  // done(misses) wird statt des Siegerfensters gerufen (für die Tagesrunde).
  // from = gemerkte Stelle aus Progress.lessonAt, sonst beginnt die Runde vorn.
  function open(world, level, wanted, from) {
    const rounds = Object.keys(ROUNDS).filter((name) => level[name]);
    const round = wanted || rounds[0];
    const tasks = level[round];
    const who = Icons.whoIs(world);
    const picture = who ? Icons.person(who, "freut") : Pieces.chess(...world.guide);
    let index = 0;
    let step = 0;        // wie viele eigene Züge in dieser Aufgabe schon gespielt sind
    let misses = 0;      // Fehler in der ganzen Runde
    let taskMisses = 0;  // Fehler in dieser Aufgabe
    let tried = []; // falsche Versuche in dieser Aufgabe, fürs Lerntagebuch
    let hintStep = 0;
    let shown = false;   // wurde der Zug dieser Aufgabe schon verraten?
    let carried = 0;     // Fehler aus der Zeit vor dem Unterbrechen oder "Neu"
    if (level.resume) ({ index, misses, taskMisses: carried } = level.resume);
    if (from?.round === round && from.index < tasks.length) ({ index, misses, taskMisses: carried } = from);
    // Die Tagesrunde merkt sich selbst, wo man war. Bei Lektionen macht es der Lernstand.
    const isLesson = !level.onStep && !level.test && !level.whole;
    const keep = (state) => { if (level.onStep) level.onStep(state); else if (isLesson) Progress.keepLesson(level.id, { round, ...state }); };
    const remember = () => keep({ index, misses, taskMisses });
    let busy = false;
    let board = null;
    let solution = null; // der erwartete Zug
    let watch = null;    // Stoppuhr für das Lerntagebuch
    let looking = false; // wird gerade erst nach der Gefahr gefragt? (Aufgaben mit threat)

    const task = () => tasks[index];
    const keyOf = () => task().key || `${level.id}/${round}/${index}`;
    const steps = () => (task().line ? Math.ceil(task().line.length / 2) : 1);

    function findSolution() {
      const moves = board.chess.moves({ verbose: true });
      const san = task().line?.[step * 2] || task().best?.[0];
      solution = moves.find((m) => (san ? m.san === san : m.san.endsWith("#")));
    }

    // Ziele und lila Felder für den nächsten Zug
    function helpMarks() {
      const t = task();
      if (t.threat !== undefined) return {};
      if (t.zones?.[step]) return { cage: new Set(t.zones[step].map(toSquare)) };
      if (t.aims?.[step]) return { aims: new Set(t.aims[step]) };
      const mating = t.motif === "mate" || t.motif === "mate2" || (!t.line && !t.best);
      if (mating) return { cage: flights(board.chess) };
      if (step === 0 && t.motif && t.motif !== "hanging") {
        const after = new Chess(board.chess.fen());
        const motif = Motifs.analyse(t.motif, board.chess, after, after.move(solution.san));
        if (motif?.aims.length) return { aims: new Set([...motif.aims, ...(motif.helper ? [motif.helper] : [])]) };
      }
      return {};
    }

    // Was der letzte Zug angreift
    function resultMarks(before, move) {
      const motif = step === 0 && Motifs.analyse(task().motif, before, board.chess, move);
      if (!motif || motif.kind === "hanging") return {};
      const zone = motif.zone || (motif.kind === "fork" ? Motifs.reach(board.chess, move.to) : []);
      return { aims: new Set(motif.aims), reach: new Set(zone.map(toSquare)) };
    }

    function status() {
      const asking = looking && round !== "show"; // Hier wird geantwortet, nicht gezogen: Links steht dann nur die zweite Antwort, groß
      Stage.tools({ status: `${round === "show" ? "Beispiel" : "Aufgabe"} ${index + 1} von ${level.total || tasks.length}${asking ? " · Erst schauen" : ""}`, undo: asking ? !busy : null, undoLabel: SAFE, answer: asking, restart: level.test || asking ? null : !busy, hint: round === "show" || level.test ? null : !busy });
    }

    // Bei Tausch-Aufgaben steht unter dem Brett, was der Zug kostet und was er bringt.
    const bill = (moves, chess) => { if (level.count || task().motif === "trade") Worth.bill(moves, chess); };

    function load() {
      Worth.hide();
      step = 0;
      watch?.();
      watch = Journal.stopwatch();
      taskMisses = carried;
      tried = [];
      carried = 0;
      remember();
      shown = false;
      hintStep = 0;
      busy = false;
      Stage.setSide(task().side || level.side);
      board = createChessBoard(task().fen, play, { before: task().threat === undefined ? task().last : null });
      findSolution();
      looking = task().threat !== undefined;
      if (looking && task().last) board.mark({ was: new Set(task().last) });
      if (round === "show") {
        busy = true;
        if (index === 0) {
          Stage.say(yourColor() + level.text);
          board.draw();
          status();
          Stage.proceed("Zeig's mir", present);
        } else present();
        return;
      }
      question();
    }

    // Runde "Zeigen": erklärt den nächsten Zug und führt ihn auf Knopfdruck aus.
    function present() {
      if (looking) { presentThreat(); return; }
      const after = new Chess(board.chess.fen());
      const text = describe(task(), step, board.chess, after, after.move(solution.san));
      board.mark(helpMarks());
      const idea = step === 0 && Motifs.analyse(task().motif, board.chess, after, solution);
      bill([...board.chess.history({ verbose: true }), solution], after);
      if (idea?.zone) board.mark({ reach: new Set(idea.zone.map(toSquare)) });
      board.select(solution.from);
      board.mark({ hint: solution.to });
      Stage.say(text);
      board.draw();
      status();
      Stage.proceed("Zug ausführen", () => play(solution));
    }

    // ---------- Was droht? ----------
    const lastMove = () => !task().last ? "Knurr hat gerade gezogen." : `Knurr zog ${NAMES[board.chess.get(task().last[1]).type]} nach ${task().last[1]}.`;
    // Knurrs Drohung als Pfeil
    const showThreat = () => board.mark({ was: null, danger: new Set([task().threat]), arrows: [{ from: task().by[0], to: task().by[1], kind: "threat" }] });

    function threatText() {
      const { chess } = board;
      const { threat, by } = task();
      if (threat === null) {
        const attacked = chess.board().flat().find((p) => p?.color === "w" && !"pk".includes(p.type) && chess.attackers(p.square, "b").length);
        return `Hier droht nichts. ${MINE[attacked.type]} auf ${attacked.square} wird zwar angegriffen, ist aber gut beschützt.`;
      }
      const target = chess.get(threat).type;
      const attacker = chess.get(by[0]).type;
      if (target === "k") return `Matt droht! ${NAMES[attacker]} nach ${by[1]}, und dein König kann nicht mehr weg.`;
      const reason = !chess.attackers(threat, "w").length ? "Keiner beschützt" + (target === "q" ? " sie." : " ihn.")
        : Motifs.VALUE[attacker] < Motifs.VALUE[target] ? `Beschützen reicht nicht: ${NAMES[attacker]} ist weniger wert als ${NAMES[target]}.`
          : "Knurr hat mehr Angreifer als du Beschützer.";
      return `${NAMES[attacker]} von ${by[0]} will ${YOUR[target]} auf ${threat} schlagen. ${reason}`;
    }

    function presentThreat() {
      Stage.say(`${lastMove()} Schau erst selbst: Droht er etwas?`);
      board.draw();
      status();
      Stage.proceed("Auflösen", () => {
        looking = false;
        if (task().threat !== null) showThreat();
        Stage.say(threatText());
        board.draw();
        if (task().threat === null) solved();
        else Stage.proceed("Und was hilft?", present);
      });
    }

    // Wer daneben tippt oder schon ziehen will, bekommt eine Erklärung. Ein Fehler ist das nicht.
    function notYet() {
      Stage.say(`Noch nicht ziehen! Tipp die Figur an, die in Gefahr ist. Ist alles gut, tipp unten auf „${SAFE}“.`);
      Stage.offerOwn();
    }
    // Nichts in Gefahr: Dann zeigt die Hilfe auf den Knopf, sonst sucht man auf dem Brett ewig weiter.
    function showSafe() {
      Stage.say(`Deine Figuren sind alle gut genug beschützt. Tipp unten auf „${SAFE}“!`);
      Stage.pointAt("undo");
    }

    // Die Antwort auf "Was droht?": eine eigene Figur oder null für "Nichts droht"
    function answerThreat(square) {
      const { threat } = task();
      if (square === threat) {
        looking = false;
        hintStep = 0;
        Sound.play("star");
        if (threat !== null) { showThreat(); Stage.praise(toSquare(threat)); }
        Stage.say(threat === null ? `Richtig! ${threatText()}` : `Gut gesehen! ${threatText()} Was tust du?`, "freut");
        board.draw();
        status();
        if (threat === null) { busy = true; status(); solved(); }
        return;
      }
      misses++;
      taskMisses++;
      tried.push(square ? `?${square}` : "?nichts"); // Antwort auf „Was droht?“
      remember();
      Sound.play("oops");
      if (square === null) Stage.say("Doch, etwas droht! Geh Knurrs Figuren einzeln durch: Wen sehen sie?", "denkt");
      else {
        const piece = board.chess.get(square);
        const attacked = board.chess.attackers(square, "b").length;
        Stage.say(!attacked ? `${MINE[piece.type]} auf ${square} wird gerade gar nicht angegriffen. Schau weiter!`
          : piece.type === "k" ? "Dein König steht gerade nicht vor dem Matt. Schau weiter!" : `${MINE[piece.type]} auf ${square} wird angegriffen, aber der Tausch lohnt sich für Knurr nicht. Schau weiter!`, "denkt");
      }
      // Hilfe wächst mit den Fehlern
      if (taskMisses >= 2 && threat !== null) { showThreat(); board.draw(); }
      if (taskMisses >= 2 && threat === null) showSafe();
    }

    // Vor jeder Aufgabe: Welche Farbe hat man? Die eigenen Figuren stehen immer unten.
    const yourColor = () => `Du hast ${(task().side || level.side) === "b" ? "Schwarz" : "Weiß"}. `;

    function question(reply) {
      const t = task();
      if (looking) {
        Stage.say(`Erst nur schauen! ${lastMove()} Ist eine deiner Figuren in Gefahr? Tipp sie an.`);
        board.draw();
        status();
        Stage.offerOwn();
        return;
      }
      if (round === "ask") board.mark(helpMarks());
      if (step === 0 && t.was) board.mark({ was: new Set(t.was), arrows: t.story }); // dein Zug aus der echten Partie
      const own = t.asks?.[step] || (step === 0 && t.ask);
      const first = round === "ask" ? QUESTIONS[t.motif] && level.question !== undefined ? level.question : QUESTIONS[t.motif] || level.question : null;
      const answer = reply ? `Knurr: ${inWords(reply)}. ` : "";
      const text = own || (step === 0 && (first || (round === "alone" ? level.goal || (world.basics && level.question) || "Du bist am Zug. Was ist der beste Zug?" : ""))) || "Und jetzt?";
      const greeting = index === 0 && step === 0 && !own && rounds[0] === round && level.text ? `${level.text} ` : "";
      const color = step === 0 ? yourColor() : "";
      Stage.say(color + greeting + answer + text);
      board.draw();
      status();
    }

    function explain({ verdict, kind, reply }) {
      if (verdict === "stalemate") return "Patt! Knurr hat keinen Zug mehr, steht aber nicht im Schach. Das wäre nur unentschieden.";
      if (kind === "mated") return "Oh nein, damit setzt Knurr dich matt!";
      if (kind === "loses") return `Dann schlägt Knurr ${YOUR[reply.captured]}.`;
      if (kind === "escapes") return "Knapp! Aber Knurr entwischt noch.";
      if (kind === "blocked") return `Fast! Knurr stellt etwas dazwischen: ${NAMES[reply.piece]} nach ${reply.to}.`;
      if (kind === "no-check") return "Das ist kein Schach. Matt heißt: angegriffen und kein Ausweg.";
      return level.meh || "Nicht schlecht, aber hier geht etwas Stärkeres!";
    }

    // Beurteilt den Zug. Bei mehrzügigen Aufgaben gelten ok und best nur für den ersten.
    function check(move) {
      const t = task();
      const trap = step === 0 && t.traps?.[move.san];
      if (trap) return { verdict: "wrong", text: trap.text, reply: board.chess.moves({ verbose: true }).find((m) => m.san === trap.reply) };
      const accepted = t.line ? [t.line[step * 2], ...(step === 0 ? [...(t.best || []), ...(t.ok || [])] : [])] : t.best && [...t.best, ...(t.ok || [])];
      return Judge.judge({ best: t.motif === "mate" ? undefined : accepted }, board.chess, move);
    }

    async function play(wantedMove) {
      const stillHere = Stage.sameRound();
      const tokens = board.snapshot();
      const before = new Chess(board.chess.fen());
      busy = true;
      const move = board.move({ from: wantedMove.from, to: wantedMove.to, promotion: wantedMove.promotion });
      const outcome = check(move);
      if (outcome.verdict !== "right") { await mistake(outcome, tokens, stillHere); return; }

      board.mark(resultMarks(before, move));
      const strongest = move.san === task().best?.[0];
      if (task().then && strongest) board.mark({ arrows: task().then }); // so geht es wohl weiter
      board.draw();
      status();
      const mate = board.chess.isCheckmate();
      if (mate) $("pieces").querySelector(`[data-key$="k"].enemy`)?.classList.add("hurt");
      if (!mate) Sound.play("star");
      const alsoGood = task().then && !strongest ? `Auch gut! Am stärksten war ${inWords(before.moves({ verbose: true }).find((m) => m.san === task().best[0]))}. ` : "";
      const text = alsoGood || describe(task(), step, before, board.chess, move);
      if (round !== "show") { Stage.say(text, mate ? "staunt" : "freut"); Stage.praise(toSquare(move.to)); }
      step++;
      const followsLine = !task().line || move.san === task().line[(step - 1) * 2];
      if (mate || step >= steps() || !followsLine) { solved(); return; }

      await wait(round === "show" ? 900 : 1500);
      if (!stillHere()) return;
      const reply = board.move(task().line[step * 2 - 1]);
      findSolution();
      hintStep = 0;
      if (round === "show") {
        board.draw();
        await wait(500);
        if (stillHere()) present();
        return;
      }
      busy = false;
      question(reply);
    }

    async function mistake(outcome, tokens, stillHere) {
      tried.push(board.chess.history().at(-1));
      misses++;
      taskMisses++;
      remember();
      board.draw();
      status();
      let played = 1;
      if (outcome.reply) {
        await wait(600);
        if (!stillHere()) return;
        board.move(outcome.reply);
        board.draw();
        played = 2;
      }
      Sound.play("oops");
      Stage.say(outcome.text || explain(outcome), "denkt"); // nachdenklich, nie böse
      if (level.test) { solved(); return; } // hier zählt nur der erste Versuch
      await wait(outcome.reply || outcome.verdict === "stalemate" ? 2200 : 1100);
      if (!stillHere()) return;
      board.takeBack(played, tokens);
      busy = false;
      if (round === "ask") board.mark(helpMarks());
      board.draw();
      status();
    }

    function solved() {
      if (!level.test) bill(board.chess.history({ verbose: true }), board.chess);
      const seconds = watch();
      if (round !== "show") {
        const topic = task().topic || world.id;
        Journal.add("A", level.id === "runde" || level.id === "rueckblick" ? level.id : `${level.id}/${round}`, topic, keyOf(), Progress.ratingOf(keyOf(), task().rating), `${taskMisses} Fehler`, `Tipp ${hintStep}`, `${seconds} s`, tried.length ? `versucht ${tried.map((x) => ((task().side || level.side) === "b" ? mirrorText(x) : x)).join(" ")}` : "");
        if (level.test) level.test(taskMisses === 0); // Einstufung: sucht die nächste Aufgabe aus
        else if (world.basics) Progress.played(); // zu leicht, um etwas über das Können zu sagen
        else Progress.note(keyOf(), topic, taskMisses, task().rating, round !== "ask");
      }
      const last = index + 1 === tasks.length;
      const next = rounds[rounds.indexOf(round) + 1];
      if (!last) keep({ index: index + 1, misses, taskMisses: 0 });
      else if (next && isLesson) keep({ round: next, index: 0, misses: 0, taskMisses: 0 });
      const label = !last ? (round === "show" ? "Nächstes Beispiel" : "Nächste Aufgabe") : next ? `Weiter zu „${ROUNDS[next]}“` : "Fertig!";
      Stage.proceed(label, () => {
        if (!last) { index++; load(); }
        else if (next) open(world, level, next);
        else finish();
      }, level.replay && task().after && { label: "Ab hier gegen Knurr weiterspielen", action: () => { const t = task(); if (last) level.onFinish?.(); level.replay(t); } });
    }

    // Tipp in drei Stufen: Denkanstoß, richtige Figur, richtiges Feld.
    function hint() {
      if (busy) return;
      if (looking) {
        hintStep++;
        taskMisses = Math.max(taskMisses, hintStep > 1 ? 1 : 0);
        if (hintStep === 1) Stage.say(task().last ? "Fang mit Knurrs letztem Zug an: Wen greift die Figur jetzt an? Zähl dann deine Beschützer."
          : "Prüf zuerst deinen König: Hätte Knurr ein Schach, auf das du keine Antwort hast? Dann deine Figuren.");
        else if (task().threat === null) showSafe();
        else { showThreat(); Stage.say("Folge dem Pfeil: Dort will Knurr hin."); board.draw(); }
        return;
      }
      hintStep = Math.min(hintStep + 1, 3);
      const t = task();
      const thought = t.tips?.[step] || (step === 0 && t.tip) || (step === 0 && TIPS[t.motif]) || level.tip
        || (solution.san.endsWith("#") ? TIPS.mate : solution.captured ? "Jetzt kannst du etwas schlagen. Was ist frei?" : "Welche deiner Figuren hat gerade eine Aufgabe?");
      if (hintStep === 1) Stage.say(thought);
      else {
        taskMisses = Math.max(taskMisses, 1); // gilt für die Tagesrunde als "noch üben"
        remember();
        board.select(solution.from);
        if (hintStep === 3) {
          if (!shown) misses++; // der ganze Zug wurde verraten
          shown = true;
          board.mark({ hint: solution.to });
        }
        Stage.say(hintStep === 2 ? `Schau dir diese Figur an: ${NAMES[solution.piece]} auf ${solution.from}.`
          : `${NAMES[solution.piece]} nach ${solution.to}!${solution.promotion === "r" ? " Und dann ein Turm." : ""}`);
      }
      board.draw();
    }

    function finish() {
      if (isLesson) Progress.keepLesson(level.id, null);
      Journal.done();
      if (level.test) { level.onFinish(); return; }
      // Der Beweis ist nicht gelungen: das ganze Level, ohne Vorwurf
      if (level.whole && misses) {
        Stage.say("Fast! Schau dir das Level lieber einmal ganz an, dann sitzt es.");
        Stage.proceed("Level ansehen", () => open(world, level.whole));
        return;
      }
      const next = levelAfter(world, level.whole || level);
      Stage.win({
        id: level.id,
        count: misses <= 1 ? 3 : misses <= 4 ? 2 : 1,
        pictures: [picture],
        title: level.doneTitle,
        result: level.result || (misses === 0 ? "Alles auf Anhieb richtig!" : `${tasks.length} ${tasks.length === 1 ? "Aufgabe" : "Aufgaben"} gelöst, ${misses}-mal mit Fehlversuch oder Lösungstipp.`),
        chips: level.chips,
        again: Boolean(world.levels.length > 1), // Tagesrunde und Rückblick wiederholt man nicht
        lesson: level.lesson,
        next: next ? next.id : world.home || `welt-${world.id}`,
        nextLabel: next ? "Weiter" : "Fertig",
        extra: level.extra,
      });
      level.onFinish?.();
    }

    Stage.open({
      tap: (s) => {
        if (busy) return;
        if (!looking) board.tap(s);
        else if (board.tokenAt(toName(s))?.color === "w") answerThreat(toName(s));
        else notYet();
      },
      grab(s) {
        if (busy) return null;
        if (looking) { notYet(); return null; }
        return board.grab(s);
      },
      undo() { if (!busy && looking) answerThreat(null); },
      // In der Tagesrunde beginnt nur die Aufgabe neu, nicht die ganze Runde.
      restart() { if (level.onStep && $("win").hidden) { carried = taskMisses; load(); } else open(world, level.onStep ? { ...level, resume: null } : level, round); },
      hint,
    }, {
      name: level.name, world, text: level.text, size: 8, back: world.home || `welt-${world.id}`, side: level.side,
      tabs: rounds.length > 1 && { names: rounds.map((r) => ROUNDS[r]), current: rounds.indexOf(round), pick: (i) => open(world, level, rounds[i]) },
    });
    load();
  }

  return { open, describe };
})();
