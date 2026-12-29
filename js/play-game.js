// Eine Partie gegen Knurr, von einer beliebigen Stellung aus.
const PlayGame = (() => {
  const { MINE, WHOM, VALUE, inDanger, mateThreat } = Motifs;

  // Begründet einen Tipp. Behauptet nur, was in der Stellung wirklich stimmt.
  function reason(chess, move, mateIn) {
    const after = new Chess(chess.fen());
    const done = after.move(move.san);
    const me = MINE[move.piece];
    const danger = inDanger(chess);
    const dangerAfter = inDanger(after);
    const safe = !dangerAfter.includes(move.to);

    if (mateIn === 1) return Motifs.analyse("mate", chess, after, done);
    const room = cage(after);
    const alone = after.board().flat().filter((p) => p?.color === "b" && p.type !== "p").length <= 2;
    const small = alone && room.size <= 24 && room.size < cage(chess).size;
    const left = small ? ` Knurrs König hat dann nur noch ${room.size} ${room.size === 1 ? "Feld" : "Felder"} (lila).` : "";
    if (mateIn) return { text: `${me} nach ${move.to}: Damit setzt du in spätestens ${mateIn} Zügen matt.${left}`, aims: [], cage: small ? room : null };
    if (chess.inCheck()) return { text: move.captured ? `Du stehst im Schach. ${me} kann ${WHOM[move.captured]} auf ${move.to} einfach schlagen!` : move.piece === "k" ? `Du stehst im Schach. Auf ${move.to} ist dein König am sichersten.` : `Du stehst im Schach. ${me} stellt sich auf ${move.to} dazwischen.`, aims: [] };

    const threat = mateThreat(chess);
    if (threat && !after.inCheck()) return { text: `Vorsicht, Knurr droht Matt mit ${NAMES[threat.piece]} nach ${threat.to}! ${me} nach ${move.to} verhindert das.`, aims: [threat.to] };

    for (const kind of safe ? ["hanging", "fork", "skewer", "pin", "discovered"] : ["hanging"]) {
      const motif = Motifs.analyse(kind, chess, after, done);
      if (motif) return motif;
    }
    if (move.isKingsideCastle() || move.isQueensideCastle()) return { text: "Rochade! Dein König kommt in Sicherheit, und dein Turm spielt mit.", aims: [] };
    if (move.promotion) return { text: "Dein Bauer kann sich verwandeln!", aims: [move.to] };
    if (move.captured) {
      const net = VALUE[move.captured] - Judge.bestCapture(new Chess(after.fen())).gain;
      const how = net > 0 ? "Dabei gewinnst du Material." : net === 0 ? "Ein fairer Tausch, der dir hilft." : "Das sieht teuer aus, bringt dir aber mehr zurück.";
      return { text: `${me} kann ${WHOM[move.captured]} auf ${move.to} schlagen. ${how}`, aims: [move.to] };
    }

    // Rettet der Zug eine bedrohte Figur?
    if (danger.includes(move.from) && safe) return { text: `${me} auf ${move.from} ist bedroht. Auf ${move.to} ist ${move.piece === "q" ? "sie" : "er"} sicher.`, aims: [move.from] };
    const saved = danger.find((s) => s !== move.from && !dangerAfter.includes(s));
    if (saved) return { text: `Knurr will ${YOUR[chess.get(saved).type]} auf ${saved} schlagen. ${me} nach ${move.to} schützt davor.`, aims: [saved] };

    if (small) return { text: `${me} nach ${move.to}.${left}`, aims: [], cage: room };
    if (after.inCheck()) return { text: `${me} gibt auf ${move.to} Schach. Knurr muss reagieren, und du behältst das Tempo.`, aims: [] };
    for (const kind of safe ? ["outpost", "file", "lever", "improve"] : []) {
      if (kind === "improve" && move.from[1] === "1") continue; // dafür gibt es unten "schläft noch"
      const idea = Motifs.analyse(kind, chess, after, done);
      if (idea) return idea;
    }
    return Motifs.plain(chess, after, done);
  }

  // Alle Felder, die Knurrs König nach und nach erreichen könnte
  function cage(chess) {
    const copy = new Chess(chess.fen());
    const start = copy.findPiece({ type: "k", color: "b" })[0];
    copy.remove(start);
    const found = new Set([toSquare(start)]);
    for (const s of found) {
      for (let t = 0; t < 64; t++) {
        const near = Math.abs((s % 8) - (t % 8)) <= 1 && Math.abs((s >> 3) - (t >> 3)) <= 1;
        if (near && !found.has(t) && !copy.get(toName(t)) && !copy.isAttacked(toName(t), "w")) found.add(t);
      }
    }
    return found;
  }

  const slotOf = (level) => (level.measure ? "messen" : level.free ? "free" : level.id);
  const COUNTS_FROM = 3; // ab so vielen eigenen Zügen zählt eine aufgegebene Partie als verloren

  // Schließt eine Partie ab und merkt sie sich für den Rückblick (review.js).
  // saved = { chosen, moves, line, elo, helps, rated }, wie in Progress gespeichert
  function record(level, saved, result) {
    const start = level.play.starts[saved.chosen];
    const before = Progress.rating().elo;
    Journal.done();
    queueMicrotask(() => writeDown(level, saved, result, before)); // erst danach steht die neue Stärke fest
    Progress.gameOver({ result, moves: saved.moves, title: level.free ? `${start.name} (${saved.elo})` : level.name, side: level.side || "w", fen: saved.fen || start.fen, line: saved.line, date: Date.now(), ...(level.measure && { measure: true }) }, slotOf(level));
  }
  // Eintrag fürs Lerntagebuch, mit echten Feldnamen auch bei Schwarz
  function writeDown(level, saved, result, before) {
    const real = (list = []) => list.map((san) => (level.side === "b" ? mirrorText(san) : san)).join(" ") || "-";
    const { hints = 0, undone = [], doubted = [], times = [], gaveUp, guided } = saved.log || {};
    const after = Progress.rating().elo;
    Journal.add("P", level.measure ? "messen" : level.free ? "frei" : level.id, `Knurr ${saved.elo}`, level.side === "b" ? "schwarz" : "weiss",
      gaveUp ? "aufgegeben" : { won: "gewonnen", lost: "verloren", draw: "remis" }[result], `${before} > ${after}`, `Tipps ${hints}`, `Zurück ${real(undone)}`, `Sicher ${real(doubted)}`,
      level.free && !level.measure ? `Auftrag ${Progress.mission().id} ${Progress.mission().done ? "geschafft" : "offen"}` : "-",
      `${level.free ? "" : `[${level.side === "b" ? mirrorFen(saved.fen) : saved.fen}] `}${real(saved.line)}`, times.join(" ") || "-", guided ? `geführt ab Zug ${guided}` : "");
  }
  // Liefert { text, chip, reached }, je nachdem, was zu melden ist.
  // Freie Partien mit höchstens zwei Hilfen zählen für die eigene Stärke, jede nur einmal.
  function rate(saved, result) {
    if (saved.rated) return {};
    if (saved.helps > 2) return { text: " Für deine Stärke zählt sie nicht (mehr als 2 Hilfen).", chip: { text: "Stärke unverändert, mehr als 2 Hilfen" } };
    const { before, after, reached } = Progress.rate(result, saved.elo);
    return { text: ` Deine Stärke: ${before} → ${after}.`, chip: { text: `Stärke ${before} → `, from: before, to: after, kind: after > before ? "up" : "" }, reached };
  }

  // Aufgeben, nach einer Nachfrage. Liefert true, wenn die Partie wirklich beendet ist.
  async function giveUp(level, saved) {
    const counts = saved.moves >= COUNTS_FROM;
    const rated = counts && !saved.rated && saved.helps <= 2;
    const sure = await Stage.ask({
      title: counts ? "Partie aufgeben?" : "Partie beenden?",
      text: !counts ? "Du hast gerade erst angefangen, darum zählt sie noch nicht."
        : rated ? "Sie zählt dann als verloren. Oft ist noch mehr drin, als man denkt!" : "Für deine Stärke zählt sie nicht. Im Rückblick kannst du sie dir ansehen.",
      yes: counts ? "Aufgeben" : "Beenden", no: "Weiterspielen",
    });
    if (!sure) return false;
    if (counts) { record(level, { ...saved, log: { ...saved.log, gaveUp: true } }, "lost"); rate(saved, "lost"); } else Progress.keepGame(slotOf(level), null);
    return true;
  }

  function open(world, level, chosen = 0) {
    const { starts } = level.play;
    const slot = slotOf(level);
    const saved = Progress.running(slot);
    const resumed = saved?.id === level.id && saved.chosen === chosen ? saved : null;
    const start = { ...starts[chosen] };
    if (!/Du hast (Weiß|Schwarz)/.test(start.text)) start.text = `Du hast ${level.side === "b" ? "Schwarz" : "Weiß"}. ${start.text}`;
    // pick = mehrere mögliche Stellungen, jedes Mal eine andere
    if (start.pick) start.fen = resumed?.fen || start.pick[Math.floor(Math.random() * start.pick.length)].fen;
    // Wie stark ist Knurr? "passend" richtet sich nach der eigenen Stärke.
    const strength = start.level || level.play.level; // siehe Engine.LEVELS
    const elo = resumed?.elo || (strength === "messen" ? MEASURE_ELO : Engine.eloFor(strength, Progress.rating().elo, Stage.choice().elo) ?? Engine.LEVELS[strength].elo);
    const adapts = !Engine.LEVELS[strength]; // Knurr spielt genau auf dieser Elo
    const easy = ["leicht", "sanft", "locker"].includes(strength); // bedrohte Figuren werden rot gezeigt
    const warned = strength === "passend" && Progress.warns(); // Hinweis, dass etwas bedroht ist. Finden soll man es selbst.
    const picture = world.guide[2] ? Icons.person(Icons.whoIs(world), "ruht") : Icons.person(Icons.whoIs(world), "freut"); // nach dem Matt zollt er Respekt
    let past = [];
    let helps = resumed?.helps || 0;
    let rated = resumed?.rated || false; // zählt die Partie schon für die eigene Stärke?
    let asked = resumed?.asked || 0; // so oft hat Knurr schon "Sicher?" gefragt
    const settled = new Set();       // Züge, zu denen er schon gefragt hat
    // Fürs Lerntagebuch: Tipps, zurückgenommene Züge, Züge mit "Sicher?"-Frage, Sekunden pro Zug
    const log = { hints: 0, undone: [], doubted: [], times: [], ...structuredClone(resumed?.log || {}) };
    let watch = null;
    const startWatch = () => { watch?.(); watch = Journal.stopwatch(); };
    let over = false;    // ist die Partie zu Ende?
    let busy = false;
    let board = null;
    // Knurrs erste Züge: ein Plan oder einer von mehreren
    const book = start.books ? start.books[Math.floor(Math.random() * start.books.length)] : [];

    // Der Tagesauftrag gilt nur in freien Partien. Meldet sich, wenn er geschafft oder vorbei ist.
    const mission = level.free && !level.measure && !Progress.mission().done ? Progress.mission() : null;
    let missionState = "open";
    function missionNews() {
      if (!mission) return "";
      const before = missionState;
      missionState = Mission.check(mission.id, start.fen, board.chess.history());
      if (missionState === before) return "";
      if (missionState === "done") { Progress.missionDone(); Sound.play("star"); return "Auftrag geschafft! "; }
      return missionState === "failed" ? "Der Auftrag klappt diesmal nicht mehr, aber spiel ruhig weiter. " : "";
    }

    function draw() {
      Worth.prey(board.chess);
      if (easy && !busy) board.mark({ danger: Settings.on("danger") ? new Set(inDanger(board.chess)) : null });
      board.draw();
      Stage.tools({ status: `Zug ${past.length + 1}${mission && missionState !== "failed" ? ` · ${missionState === "done" ? "Auftrag geschafft!" : `Auftrag: ${mission.short}`}` : ""}`, undo: level.measure ? null : !busy && past.length > 0, restart: !busy && past.length > 0, hint: level.measure ? null : !busy, restartLabel: level.free ? "Aufgeben" : "Neu" });
    }

    // Ist die Partie zu Ende? Dann das passende Ende zeigen.
    // Dreimal dieselbe Stellung beendet hier keine Partie: Für Anfänger käme das aus heiterem Himmel.
    // Stattdessen gibt es einen Hinweis. Nach 50 Zügen ohne Schlagen und Bauernzug ist aber Schluss.
    const ended = () => { const { chess } = board; return chess.isCheckmate() || chess.isStalemate() || chess.isInsufficientMaterial() || chess.isDrawByFiftyMoves(); };
    const repeats = () => board.chess.isThreefoldRepetition() ? " Diese Stellung gab es schon dreimal. In einer echten Partie wäre das unentschieden. Probier etwas Neues!" : "";

    function isOver() {
      const { chess } = board;
      if (!ended()) return false;
      over = true;
      if (chess.isCheckmate() && chess.turn() === "b") {
        $("pieces").querySelector(`[data-key$="k"].enemy`).classList.add("hurt");
        Stage.say("Schachmatt! Knurr ist geschlagen.", "staunt");
        const stillHere = Stage.sameRound();
        wait(1300).then(() => { if (stillHere()) finish(); });
        return true;
      }
      Sound.play("oops");
      const result = chess.isCheckmate() ? "lost" : "draw";
      const missed = result === "draw" && isWinning(); // gewonnen gestanden, aber nicht mattgesetzt
      if (missed) Progress.noteMateGap();
      remember(result);
      const news = missionNews();
      Stage.say(news + (chess.isCheckmate() ? "Schachmatt, diesmal hat Knurr gewonnen."
        : chess.isStalemate() ? `Patt! ${chess.turn() === "b" ? "Knurr hat keinen Zug mehr, steht" : "Du hast keinen Zug mehr, stehst"} aber nicht im Schach. Unentschieden!`
          : "Unentschieden! Keiner kommt mehr weiter.") + (missed ? " Dabei lagst du weit vorn. Das Mattsetzen kannst du lernen!" : "") + (rating(result).text || ""), result === "lost" ? "freut" : missed ? "staunt" : "ruhig");
      Stage.proceed(level.practice ? "Zurück zum Rückblick" : "Rückblick ansehen", () => { location.hash = "rueckblick"; }, missed ? { label: "Mattsetzen üben", action: () => { location.hash = "matt-3"; } } : !level.measure && { label: "Letzten Zug zurücknehmen", action: () => { $("proceed").hidden = true; $("second").hidden = true; $("tools").hidden = false; busy = false; undo(); } });
      return true;
    }

    async function play(wanted) {
      const stillHere = Stage.sameRound();
      const saved = board.snapshot();
      const fen = board.chess.fen();
      busy = true;
      const move = board.move(wanted);
      draw();
      // In der ersten Partie und mit Begleitung wird ein Patt gar nicht erst angenommen.
      if (board.chess.isStalemate() && (guiding || strength === "sanft")) {
        await wait(500);
        if (!stillHere()) return;
        board.takeBack(1, saved);
        busy = false;
        Stage.say("Halt, das wäre Patt! Knurr hätte kein Feld mehr, stünde aber nicht im Schach: unentschieden. Lass ihm noch eins.");
        draw();
        return;
      }
      if (await isDoubtful(fen, move)) {
        if (!stillHere()) return;
        const left = Progress.asks() - ++asked;
        Stage.say(`Sicher? Schau noch mal hin, bevor ich antworte. ${left > 0 ? `(Ich frage noch ${left}-mal.)` : "(Das war meine letzte Nachfrage.)"}`, "denkt");
        const change = await Stage.decide("Zug ändern", "Ja, so ziehen");
        if (!stillHere()) return;
        log.doubted.push(`${past.length + 1}.${move.san}${change ? "" : "!"}`); // ! = trotzdem gespielt
        if (change) {
          const wasStalemate = board.chess.isStalemate();
          board.takeBack(1, saved);
          busy = false;
          keep();
          draw();
          Stage.say(wasStalemate ? "Schau auf Knurrs König: Hätte er danach noch ein freies Feld?" : "Geh jede deiner Figuren durch, auch den König: Wer wäre danach angegriffen?");
          return;
        }
      }
      if (!stillHere()) return;
      past.push({ tokens: saved, plies: 1 });
      log.times.push(watch ? watch() : 0);
      watch = null;
      draw();
      if (isOver()) return;
      // Er zeigt nur, was man ohnehin sieht. Ob der Zug gut war, verrät sein Gesicht nicht.
      const hurts = move.captured && VALUE[move.captured] >= 3;
      Stage.say(board.chess.inCheck() ? "Schach! Knurr überlegt ..." : "Knurr überlegt ...", hurts ? "sauer" : board.chess.inCheck() ? "staunt" : "denkt");
      await wait(450);
      if (!stillHere()) return;
      const reply = await answer(stillHere);
      if (!reply) return;
      past.at(-1).plies = 2;
      busy = false;
      startWatch();
      if (ended()) { busy = true; draw(); isOver(); return; }
      keep();
      draw();
      const news = missionNews();
      draw();
      const takes = reply.captured && VALUE[reply.captured] >= 3;
      Stage.say(news + comment(reply, move) + repeats(), takes ? (hurts && reply.to === move.to ? "ruhig" : "freut") : hurts ? "sauer" : "ruhig");
      await offerGuide(stillHere);
      if (guiding && stillHere()) await hint();
    }

    // Fragt Knurr bei diesem Zug nach? Nicht bei Tipps und nicht zweimal zum selben Zug.
    async function isDoubtful(fen, move) {
      const key = `${fen} ${move.san}`;
      const followsHint = hinted?.fen === fen && hinted.move.san === move.san;
      if (level.measure || !Settings.on("doubt") || asked >= Progress.asks() || settled.has(key) || followsHint) return false;
      await wait(20); // erst den Zug zeigen, dann rechnen
      if (!(await Brain.ask("doubt", fen, move.san))) return false;
      settled.add(key);
      return true;
    }

    // Knurr zieht. Am Anfang hält er sich an seine Eröffnung (book), wenn der Zug geht.
    async function answer(stillHere) {
      const planned = book[Math.ceil(board.chess.history().length / 2)];
      const known = board.chess.moves().includes(planned) && planned;
      const move = known || await Brain.ask("reply", board.chess.fen(), adapts ? Engine.forElo(elo) : Engine.LEVELS[strength]);
      if (!stillHere()) return null;
      const reply = board.move(move);
      return reply;
    }

    function comment(reply, mine) {
      const where = `Knurr: ${inWords(reply)}`;
      if (reply.captured && VALUE[reply.captured] >= 3) {
        const even = reply.to === mine.to && mine.captured && VALUE[mine.captured] >= VALUE[reply.captured];
        return even ? `${where}. Ein fairer Tausch!` : `${where} und holt ${YOUR[reply.captured]}. Wenn du das übersehen hast, nimm den Zug zurück.`;
      }
      if (board.chess.inCheck()) return `${where}. Schach! Weglaufen, dazwischenstellen oder schlagen?`;
      const danger = Settings.on("danger") ? inDanger(board.chess) : [];
      if (easy && danger.length) return `${where}. Pass auf: ${danger.length === 1 ? "Eine deiner Figuren ist" : `${danger.length} deiner Figuren sind`} in Gefahr (rot).`;
      if (warned && danger.some((s) => VALUE[board.chess.get(s).type] >= 3)) return `${where}. Achtung, eine deiner Figuren ist in Gefahr. Findest du sie?`;
      return `${where}. Du bist dran!`;
    }

    function undo() {
      if (busy || !past.length) return;
      over = false;
      const { tokens, plies } = past.pop();
      log.undone.push(`${past.length + 1}.${board.chess.history().at(-plies)}`);
      log.times.pop();
      board.takeBack(plies, tokens);
      helps++;
      keep();
      if (mission && missionState !== "done") missionState = Mission.check(mission.id, start.fen, board.chess.history());
      Stage.say("Zurückgenommen. Was wäre besser?");
      startWatch();
      draw();
    }

    // Tipp in zwei Stufen: erst Idee und Plan, dann der Zug mit Pfeilen für die Fortsetzung.
    let hinted = null; // der Tipp zur aktuellen Stellung

    // ---------- Begleitung zum Matt ----------
    // Wer klar auf Gewinn steht, aber das Matt nicht findet, kann sich Zug für Zug führen lassen.
    let guiding = Boolean(resumed?.guiding);
    let offers = resumed?.offers || 0;
    const pieces = (color) => board.chess.board().flat().filter((p) => p?.color === color && p.type !== "k");
    const worth = (color) => pieces(color).reduce((sum, p) => sum + VALUE[p.type], 0);
    const isWinning = () => {
      const lead = worth("w") - worth("b");
      return lead >= 8 || (lead >= 5 && pieces("b").filter((p) => p.type !== "p").length <= 2);
    };
    async function offerGuide(stillHere) {
      if (guiding || level.measure || offers >= 2 || past.length < 8 + offers * 14 || !isWinning()) return;
      offers++;
      busy = true;
      Stage.say(`Du stehst klar auf Gewinn! Soll ich dir zeigen, wie du mattsetzt?${level.free && helps <= 2 ? " Für deine Stärke zählt die Partie dann nicht." : ""}`);
      const yes = await Stage.decide("Zeig es mir", "Allein versuchen");
      if (!stillHere()) return;
      busy = false;
      guiding = yes;
      if (yes) log.guided = past.length + 1;
      if (yes) helps = Math.max(helps, 3);
      else Stage.say("Gut! Denk dran: Knurr braucht immer ein freies Feld, bis es Matt ist.");
      keep();
      draw();
    }

    async function hint() {
      if (busy) return;
      const fen = board.chess.fen();
      if (hinted?.fen !== fen) {
        const stillHere = Stage.sameRound();
        busy = true;
        Stage.pause();
        Stage.say("Moment, ich denke ein paar Züge voraus ...", "denkt");
        await wait(40); // erst den Text zeigen, dann rechnen
        if (!stillHere()) return;
        const { line: sans, mateIn, goal } = await Brain.ask("plan", fen);
        if (!stillHere()) return;
        const line = Planner.replay(fen, sans);
        const plan = { move: line[0].move, mateIn, goal, line };
        busy = false;
        // Läuft der Plan vom letzten Tipp noch?
        const before = hinted?.line;
        const running = before && before[2] && before[2].before.fen() === fen && before[2].move.san === plan.move.san;
        hinted = { fen, ...plan };
        if (!guiding) { helps++; log.hints++; }
        const idea = reason(board.chess, plan.move, plan.mateIn);
        board.select(plan.move.from);
        board.mark({ aims: new Set(idea.aims), cage: idea.cage });
        Stage.say((running ? "Dein Plan läuft! " : "") + Planner.words(idea, plan.move, plan.goal));
      } else {
        board.select(hinted.move.from);
        board.mark({ hint: hinted.move.to, arrows: Planner.arrows(hinted.line) });
        Stage.say(Planner.path(hinted.line));
      }
      draw();
    }

    const state = () => ({ id: level.id, chosen, fen: start.fen, moves: past.length, line: board.chess.history(), elo, helps, rated, asked, log, guiding, offers });
    const remember = (result) => record(level, state(), result);
    function rating(result) {
      const news = level.free ? rate(state(), result) : {};
      rated = rated || helps <= 2;
      return news;
    }
    // Speichert die laufende Partie, damit man sie später fortsetzen kann.
    function keep() {
      Progress.keepGame(slot, past.length ? state() : null);
    }
    function resume(line) {
      for (const san of line) {
        const mine = board.chess.turn() === "w";
        const tokens = board.snapshot();
        board.move(san);
        if (mine) past.push({ tokens, plies: 1 });
        else if (past.length) past.at(-1).plies = 2;
      }
    }

    function finish() {
      remember("won");
      missionNews();
      const next = !world.levels ? null : levelAfter(world, level);
      const before = Progress.profile();
      const { chip, reached } = rating("won");
      const after = Progress.profile();
      const chips = [chip, missionState === "done" && { text: "Auftrag geschafft", kind: "up" }].filter(Boolean);
      const news = {
        id: level.id,
        count: helps <= 2 ? 3 : helps <= 6 ? 2 : 1,
        pictures: [reached ? Pieces.chess("w", reached.piece) : picture],
        title: reached ? `Neuer Rang: ${reached.name}!` : "Gewonnen!",
        result: `Matt in ${past.length} Zügen, ${helps === 0 ? "ganz ohne Hilfe" : `${helps}-mal Hilfe`}`,
        chips,
        lesson: reached ? reached.means.replace("dann", "jetzt") : level.free ? "" : level.lesson,
      };
      // Nach einer freien Partie ist der Rückblick der nächste Schritt.
      if (level.free) Stage.win({ ...news, next: "rueckblick", nextLabel: "Rückblick ansehen", extra: { label: "Fertig", to: "heute" }, again: false, rank: reached && { picture: Pieces.chess("w", before.rank.piece) },
        // Der Balken wächst bis zur neuen Stärke. Bei einem neuen Rang beginnt er von vorn.
        gauge: after.next && { left: after.rank.name, right: `${after.next.name} ab ${after.next.elo}`, from: reached ? 0 : before.share, to: Math.min(1, after.share),
          first: reached && { left: before.rank.name, right: `${reached.name} ab ${reached.elo}`, from: before.share } } });
      else Stage.win({
        ...news,
        next: next ? next.id : world.home || `welt-${world.id}`,
        nextLabel: next ? "Weiter" : level.practice ? "Zurück zum Rückblick" : "Fertig",
        extra: !level.practice && { label: "Rückblick ansehen", to: "rueckblick" },
      });
    }

    Stage.open({
      tap(s) { if (!busy) { board.mark({ aims: null, cage: null, arrows: null }); board.tap(s); } },
      grab(s) {
        if (busy) return null;
        board.mark({ aims: null, cage: null, arrows: null });
        return board.grab(s);
      },
      undo, hint,
      refresh() { if (!busy) draw(); },
      async restart() {
        const again = () => { Progress.keepGame(slot, null); open(world, level, chosen); };
        if (over || !past.length) { again(); return; }
        if (busy) return;
        const stillHere = Stage.sameRound();
        if (level.free) {
          if (!(await giveUp(level, state())) || !stillHere()) return;
          location.hash = past.length >= COUNTS_FROM ? "rueckblick" : world.home;
        } else if (await Stage.ask({ title: "Von vorn anfangen?", text: "Deine Partie in diesem Level ist dann weg.", yes: "Von vorn", no: "Weiterspielen" }) && stillHere()) again();
      },
    }, {
      name: level.free ? `${start.name} · ${elo}` : level.name, world, text: start.text, size: 8, back: world.home || `welt-${world.id}`, side: level.side,
      tabs: starts.length > 1 && !level.free && { names: starts.map((s) => s.name), current: chosen, pick: (i) => open(world, level, i) },
    });
    board = createChessBoard(start.fen, play);
    if (resumed) {
      resume(resumed.line);
      if (mission) missionState = Mission.check(mission.id, start.fen, board.chess.history());
      Stage.say("Weiter geht's, genau wo du aufgehört hast!");
    }
    startWatch();
    draw();
    if (board.chess.turn() === "b") begin();

    // Hat der Spieler Schwarz, fängt Knurr an.
    async function begin() {
      const stillHere = Stage.sameRound();
      busy = true;
      Stage.pause();
      await wait(900);
      if (!stillHere()) return;
      const first = await answer(stillHere);
      if (!first) return;
      busy = false;
      startWatch();
      draw();
      if (!past.length) Stage.say(`${start.text} Knurr beginnt: ${inWords(first)}.`);
    }
  }

  return { open, reason, giveUp };
})();
