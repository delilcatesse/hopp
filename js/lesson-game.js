// Die Matt-Schule: ein festes Rezept in drei Runden.
// Zeigen: das Spiel macht es vor. Üben: das Spiel fragt, man findet den Zug selbst.
// Allein: freies Spiel ohne Fragen.
const Lesson = (() => {
  const ROUNDS = ["Zeigen", "Üben", "Allein"];
  const WAYS = { "0,-1": "nach oben", "0,1": "nach unten", "-1,0": "nach links", "1,0": "nach rechts",
    "-1,-1": "schräg nach links oben", "1,-1": "schräg nach rechts oben", "-1,1": "schräg nach links unten", "1,1": "schräg nach rechts unten" };
  const wayOf = ({ from, to }) => WAYS[[(to % 8) - (from % 8), (to >> 3) - (from >> 3)].join()];

  // Erklärt einen Rezeptzug in einem Satz oder zwei. previous = Schritt des Zuges davor.
  const explain = {
    queen(pos, plan, last, previous) {
      const to = toName(plan.to);
      const near = (a, b) => Math.max(Math.abs((a % 8) - (b % 8)), Math.abs((a >> 3) - (b >> 3)));
      if (plan.step === 3) return near(plan.to, pos.b) === 1 ? `Dame nach ${to}: Matt! Dein König beschützt sie, Knurr darf sie nicht schlagen.` : `${plan.from === pos.k ? "König" : "Dame"} nach ${to}: Matt! Dein König versperrt Knurr die Flucht.`;
      if (plan.from === pos.k) {
        const cell = Recipes.cage(pos).size === 2;
        if (previous === 2) return `Die Dame wartet, dein König läuft weiter: ${to}.`;
        return cell ? `Stopp! Knurr hat nur noch zwei Felder. Die Dame bleibt stehen, sonst droht Patt! Hol deinen König: ${to}.` : `Dein König hilft mit: nach ${to}.`;
      }
      if (plan.copy) return `Knurr ging ${wayOf(last)}. Die Dame macht genau dasselbe: nach ${to}.`;
      if (plan.step === 1) return `Dame nach ${to}: Jetzt hat Knurr nur noch zwei Felder am Rand.`;
      const jump = Math.abs((plan.to % 8) - (pos.b % 8)) * Math.abs((plan.to >> 3) - (pos.b >> 3)) === 2;
      return plan.step === 0 && jump ? `Dame nach ${to}: einen Springersprung von Knurr entfernt. Da kann er sie nicht schlagen.`
        : `Dame nach ${to}: So bleiben Knurr weniger Felder.`;
    },
    rook(pos, plan, last, previous) {
      const to = toName(plan.to);
      const after = Recipes.apply(pos, plan);
      const size = Recipes.cage(after).size;
      const check = Recipes.inCheck(after);
      if (plan.step === 3) return `Turm nach ${to}: Matt! Dein König nimmt Knurr die Felder vorne weg, der Turm den Rand.`;
      if (plan.step === 0 && !check && previous === 0) return `Turm nach ${to}: Gleich noch enger, nur noch ${size} Felder!`;
      if (plan.step === 0) return check ? `Turm nach ${to}: Schach! Dein König steht gut, also muss Knurr zurück Richtung Rand.` : `Turm nach ${to}: Der Käfig schrumpft auf ${size} Felder, und der Turm steht sicher.`;
      if (plan.step === 1) {
        const facing = (plan.to % 8 === pos.b % 8 && Math.abs((plan.to >> 3) - (pos.b >> 3)) === 2) || (plan.to >> 3 === pos.b >> 3 && Math.abs((plan.to % 8) - (pos.b % 8)) === 2);
        if (!facing && previous === 1) return `König nach ${to}: noch näher heran. Der Turm wartet.`;
        return facing ? `König nach ${to}: Er stellt sich Knurr genau gegenüber. So kommt Knurr nicht an ihm vorbei.` : `König nach ${to}: Der Turm allein schafft es nicht, dein König rückt nach.`;
      }
      if (Recipes.kingMoves(pos).includes(plan.from)) return `Knurr will den Turm schlagen! Zieh ihn weg nach ${to}.`;
      return size <= Recipes.cage(pos).size ? `Turm nach ${to}: Ein Wartezug. Der Käfig bleibt zu, aber Knurr muss sich bewegen.` : `Turm nach ${to}: Er holt Schwung für die nächste Wand. Knurr hat nur kurz mehr Platz.`;
    },
    rooks(pos, plan) {
      const to = toName(plan.to);
      const upDown = plan.way < 2;
      const line = (s) => (upDown ? `Reihe ${toName(s)[1]}` : `die ${toName(s)[0]}-Linie`);
      const other = pos.men.find((m) => m.s !== plan.from).s;
      if (plan.step === 3) return `Turm nach ${to}: Matt! Ein Turm greift an, der andere versperrt den Fluchtweg.`;
      if (plan.step === 1) return `Turm nach ${to}: Schach! Der andere Turm versperrt ${line(other)}, also muss Knurr zurück.`;
      if (plan.step === 0) return `Turm nach ${to}: Er versperrt ${line(plan.to)} wie eine Wand. Da kommt Knurr nicht durch.`;
      if (plan.aside) return `Turm nach ${to}: Er geht zur Seite, damit er gleich freie Bahn hat.`;
      return `Knurr will den Turm auf ${toName(plan.from)} schlagen! Zieh ihn auf derselben Linie weit weg: nach ${to}.`;
    },
  };

  const far = (a, b) => Math.max(Math.abs((a % 8) - (b % 8)), Math.abs((a >> 3) - (b >> 3)));
  const isKnightJump = (a, b) => Math.abs((a % 8) - (b % 8)) * Math.abs((a >> 3) - (b >> 3)) === 2;

  // Runde "Üben": die Frage zum nächsten Schritt. Sie verrät den Zug nicht.
  const ask = {
    queen(pos, plan, last, previous) {
      if (plan.step === 3) return "Jetzt geht Matt! Siehst du den Zug?";
      if (plan.copy) return `Knurr ging ${wayOf(last)}. Und deine Dame?`;
      if (plan.from === pos.k) return previous === 2 ? "Wer läuft weiter, und wer wartet?" : "Zähl Knurrs lila Felder. Welche Figur ist jetzt dran?";
      return plan.step === 0 ? "Sperr Knurr ein! Wie weit weg von ihm steht die Dame am besten?" : "Wie lässt du Knurr so wenig Felder wie möglich, ohne Patt?";
    },
    rook(pos, plan, last, previous) {
      if (plan.step === 3) return "Jetzt geht Matt! Siehst du den Zug?";
      if (plan.step === 0) return "Kann der Turm den Käfig kleiner machen, ohne dass Knurr ihn schlägt?";
      if (plan.step === 1) return previous === 1 ? "Und weiter? Wer hilft dem Turm?" : "Der Turm steht gut. Wer muss jetzt helfen?";
      return Recipes.kingMoves(pos).includes(plan.from) ? "Achtung, Knurr greift deinen Turm an!" : "Alles steht richtig, aber Knurr soll ziehen. Welcher Zug ändert fast nichts?";
    },
    rooks(pos, plan) {
      if (plan.step === 3) return "Jetzt geht Matt! Welcher Turm macht es?";
      if (plan.step === 0) return "Bau eine Wand direkt neben Knurr. Welcher Turm, und wohin?";
      if (plan.step === 1) return "Die Wand steht. Welcher Turm gibt jetzt Schach?";
      return plan.aside ? "Schach geht gerade nicht gut. Welcher Turm macht sich bereit?" : "Achtung, Knurr greift etwas an! Was tust du?";
    },
  };

  // Erste Hilfe beim Üben, ein Eintrag pro Rezeptschritt.
  const tips = {
    queen: ["Denk an den Springersprung: von Knurr aus zwei Felder geradeaus und eins zur Seite.",
      "Die Dame macht Knurrs letzten Schritt nach: gleiche Richtung, ein Feld.",
      "Hat Knurr nur noch zwei Felder, wartet die Dame, und dein König läuft zu ihm.",
      "Die Dame darf direkt vor Knurr, wenn dein König sie dort beschützt."],
    rook: ["Der Turm sperrt eine ganze Reihe oder Linie. Welche liegt direkt neben Knurr?",
      "Dein König läuft auf Knurr zu, am besten so, dass sich beide gegenüberstehen.",
      "Zieh den Turm auf seiner Linie weiter, weit weg von Knurr. Der Käfig soll zu bleiben.",
      "Dein König steht Knurr gegenüber, und Knurr steht am Rand. Jetzt gibt der Turm dort Schach."],
    rooks: ["Die Wand kommt auf die Reihe direkt neben Knurr. Dann kann er nicht mehr zurück.",
      "Der Turm, der die Wand ist, bleibt stehen. Der andere geht auf Knurrs Reihe.",
      "Bleib auf derselben Reihe und geh weit weg von Knurr, aber nicht in den Weg des anderen Turms.",
      "Ein Turm versperrt die Reihe neben dem Rand, der andere gibt auf dem Rand Schach."],
  };

  // Was am Versuch noch nicht stimmt. Auch das verrät den Zug nicht.
  const correct = {
    queen(pos, plan, last, move) {
      if (plan.step === 3) return "Das ist noch kein Matt. Suche ein Feld direkt vor Knurr, das dein König beschützt.";
      if (plan.copy) return move.from === pos.k ? "Noch nicht der König, Knurr hat zu viel Platz. Erst die Dame!" : `Nicht ganz. Geh mit der Dame genau denselben Schritt wie Knurr: ein Feld ${wayOf(last)}.`;
      if (plan.from === pos.k) return move.from === pos.k ? "Der König soll näher zu Knurr, ohne der Dame im Weg zu stehen." : "Stopp, die Dame steht schon perfekt! Zieht sie weiter, droht Patt oder Knurr kommt frei.";
      if (move.from === pos.k) return "Erst einsperren, dann kommt der König.";
      if (!isKnightJump(move.to, pos.b)) return "Such den Springersprung: von Knurr aus zwei Felder geradeaus und eins zur Seite.";
      return `Der Springersprung stimmt! Aber so hätte Knurr noch ${Recipes.cage(Recipes.apply(pos, move)).size} Felder. Es gibt eine engere Seite.`;
    },
    rook(pos, plan, last, move) {
      const after = Recipes.apply(pos, move);
      if (plan.step === 3) return "Das ist noch kein Matt. Der Turm soll auf Knurrs Randreihe Schach geben.";
      if (Recipes.losesMan(after)) return "Vorsicht, dann schlägt Knurr deinen Turm!";
      if (Recipes.isStalemate(after)) return "Halt, das wäre Patt!";
      const size = Recipes.cage(after).size;
      if (plan.step === 0) return move.from === pos.k ? "Erst der Turm: Er kann den Käfig sofort kleiner machen." : `So hätte Knurr ${size} Felder. Es geht mit ${Recipes.cage(Recipes.apply(pos, plan)).size}!`;
      if (plan.step === 1) return move.from === pos.k ? "Der König soll näher zu Knurr, ohne dem Turm im Weg zu stehen." : "Lass den Turm stehen, er hält den Käfig zu. Wer kann nachrücken?";
      return "Zieh den Turm so, dass er sicher ist und der Käfig möglichst zu bleibt.";
    },
    rooks(pos, plan, last, move) {
      const loses = Recipes.losesMan(Recipes.apply(pos, move));
      if (plan.step === 3) return "Das ist noch kein Matt. Ein Turm bleibt als Wand stehen, der andere gibt am Rand Schach.";
      if (loses) return "Vorsicht, dann schlägt Knurr einen Turm!";
      if (plan.step === 0) return "Die Wand gehört auf die Reihe direkt neben Knurr, mit Abstand zu ihm.";
      if (plan.step === 1) return move.from === plan.from ? "Richtiger Turm! Er soll auf Knurrs Reihe, mit Abstand zu ihm." : "Dieser Turm ist die Wand, der muss stehen bleiben. Nimm den anderen!";
      return plan.aside ? "Ein Turm soll zur Seite gehen, damit er nächstes Mal freie Bahn hat." : "Der angegriffene Turm soll auf seiner Reihe bleiben und weit weg von Knurr.";
    },
  };

  // Gilt der Zug beim Üben? Oft sind mehrere Felder gleich gut.
  function fits(kind, pos, plan, move) {
    if (move.from === plan.from && move.to === plan.to) return true;
    const after = Recipes.apply(pos, move);
    if (plan.step === 3) return Recipes.isMate(after);
    if (Recipes.isStalemate(after) || Recipes.losesMan(after) || move.from !== plan.from) return false;
    if (kind === "queen") {
      if (plan.copy) return false;
      const planned = Recipes.apply(pos, plan);
      if (plan.from === pos.k) return QueenTable.blackToMove(after.k, after.men[0].s, after.b) <= QueenTable.blackToMove(planned.k, planned.men[0].s, planned.b);
      return isKnightJump(move.to, pos.b) && Recipes.cage(after).size <= Recipes.cage(planned).size;
    }
    if (kind === "rook") {
      const planned = Recipes.apply(pos, plan);
      const time = (p) => RookTable.blackToMove(p.k, p.men[0].s, p.b);
      if (plan.step === 0) return Recipes.cage(after).size <= Recipes.cage(planned).size;
      return time(after) <= time(planned);
    }
    const line = (s) => (plan.way < 2 ? s >> 3 : s % 8);
    return line(move.to) === line(plan.to) && far(move.to, pos.b) > (plan.step === 2 ? 2 : 1);
  }

  function open(world, level, round = 0) {
    Progress.keepLesson(level.id, { round, index: 0 });
    const kind = level.recipe;
    let past = [];      // Stellungen vor jedem Zug, für "Zug zurück"
    let last = null;    // Knurrs letzter Zug
    let previous = -1;  // Rezeptschritt des letzten Zuges
    let final = false;  // läuft schon der Schluss? (siehe recipes.js)
    let misses = 0;     // Fehlversuche beim aktuellen Zug (Runde "Üben")
    let found = 0;      // Züge, die auf Anhieb richtig waren
    let busy = false;
    let preview = null; // vorgeschlagener Zug, dessen Käfig gerade gezeigt wird
    const board = createChessBoard(level.starts[round], play);

    function position() {
      const pos = { k: 0, men: [], b: 0 };
      for (const p of board.chess.board().flat()) {
        if (!p) continue;
        const s = toSquare(p.square);
        if (p.type !== "k") pos.men.push({ type: p.type, s });
        else if (p.color === "w") pos.k = s;
        else pos.b = s;
      }
      return pos;
    }
    const nextStep = () => Recipes.next[kind](position(), last, final);
    const toMove = ({ from, to }) => ({ from: toName(from), to: toName(to) });
    const par = Recipes.countMoves(kind, position());

    function draw() {
      const pos = position();
      const cage = Recipes.cage(pos);
      const after = preview && Recipes.cage(Recipes.apply(pos, preview));
      board.mark({
        cage: after || cage,
        lost: after && new Set([...cage].filter((s) => !after.has(s))),
      });
      board.draw();
      const over = board.chess.isGameOver();
      const step = over ? "Matt" : level.steps[(preview || nextStep()).step];
      const size = after && after.size !== cage.size ? `${cage.size} → ${after.size}` : cage.size;
      const solo = round === 2;
      const shown = round === 1 && !preview && !over ? "" : `${step} · `; // beim Üben nicht vorsagen
      Stage.tools({
        status: `${round ? `Zug ${past.length + (over ? 0 : 1)} · ` : ""}${shown}Käfig: ${size} Felder`,
        undo: solo ? !busy && past.length > 0 : null,
        restart: !busy && past.length > 0,
        hint: round ? !busy : null,
      });
    }

    // Zeigt den nächsten Rezeptzug mit Begründung und dem Käfig danach.
    function suggest() {
      const plan = nextStep();
      preview = plan;
      board.select(toName(plan.from));
      board.mark({ hint: toName(plan.to) });
      Stage.say(explain[kind](position(), plan, last, previous));
      draw();
      return plan;
    }

    // Macht weiter, wenn Weiß wieder am Zug ist.
    function nextTurn() {
      busy = round === 0;
      if (round === 0) {
        const plan = suggest();
        Stage.proceed("Zug ausführen", () => play(toMove(plan)));
      } else {
        if (round === 1) {
          Stage.say((past.length === 0 ? "" : misses === 0 ? "Genau! " : "Gut. ") + ask[kind](position(), nextStep(), last, previous));
          misses = 0;
        }
        draw();
      }
    }

    // Hilfe beim Üben, von Mal zu Mal deutlicher: Hinweis, richtige Figur, ganzer Zug.
    function help(text) {
      misses++;
      preview = null;
      if (misses >= 3) { suggest(); return; }
      board.select(misses === 2 ? toName(nextStep().from) : null);
      Stage.say(misses === 2 ? `${text} Zieh mit der markierten Figur.` : text);
      draw();
    }

    // Rückmeldung in der Runde "Allein": vergleicht mit dem Rezept und wird dabei konkret.
    function feedback(before, plan, wanted) {
      const pos = position();
      const size = Recipes.cage(pos).size;
      const best = Recipes.cage(Recipes.apply(before, plan)).size;
      const name = NAMES[plan.from === before.k ? "k" : kind === "queen" ? "q" : "r"];
      const same = wanted.from === toName(plan.from) && wanted.to === toName(plan.to);
      const recipeMove = `${name} nach ${toName(plan.to)}`;
      if (same) return {
        queen: ["Genau, so sperrst du ihn ein!", "Super nachgemacht!", "Ja, dein König kommt!"],
        rook: ["Genau, der Käfig schrumpft!", "Ja, dein König hilft mit!", "Gut, der Käfig bleibt zu!"],
        rooks: ["Genau, so sperrst du ihn ein!", "Schach! Eine Stufe weiter.", "Gut ausgewichen!"],
      }[kind][plan.step];
      if (plan.step === 3) return `Da war schon Matt drin: ${recipeMove}. Mit „Zug zurück“ kannst du es dir ansehen.`;
      if (kind !== "rooks" && plan.from === before.k && wanted.from !== toName(before.k)) return `${kind === "queen" ? "Die Dame" : "Der Turm"} stand schon richtig. Besser holst du jetzt den König: ${toName(plan.to)}.`;
      if (size > best + 1) return `Knurr hat jetzt ${size} Felder. Mit ${recipeMove} wären es nur ${best}. Zug zurück?`;
      return "Das geht auch! Der Käfig bleibt klein.";
    }

    async function play(wanted) {
      const stillHere = Stage.sameRound();
      const before = position();
      const plan = nextStep();
      const planned = toMove(plan);
      if (kind === "rooks" && wanted.from === toName(before.k)) {
        Sound.play("no");
        Stage.say("Der König bleibt hier zu Hause. Das schaffen die zwei Türme allein!");
        board.select(null);
        draw();
        return;
      }
      const move = { from: toSquare(wanted.from), to: toSquare(wanted.to) };
      if (round === 1 && !fits(kind, before, plan, move)) {
        Sound.play("no");
        help(correct[kind](before, plan, last, move));
        return;
      }
      if (round === 1 && misses === 0) found++;

      const saved = { tokens: board.snapshot(), last, final, previous };
      busy = true;
      preview = null;
      const good = round > 0 && fits(kind, before, plan, move);
      board.move(wanted);
      Stage.pause();

      if (board.chess.isCheckmate()) {
        past.push(saved);
        draw();
        $("pieces").querySelector(`[data-key$="k"].enemy`).classList.add("hurt");
        if (round > 0) Stage.praise(move.to);
        if (round < 2) {
          Stage.say(round === 0 ? "Schachmatt! Jetzt frage ich, und du findest die Züge." : `Schachmatt! ${found} von ${past.length} Zügen hast du sofort gefunden. ${found / past.length > 0.7 ? "Du bist bereit für „Allein“!" : "Üb es ruhig noch mal, oder versuch es allein."}`, "freut");
          Stage.proceed(round === 0 ? "Jetzt üben" : "Jetzt allein", () => open(world, level, round + 1));
          return;
        }
        Stage.say("Schachmatt! Knurr ist gefangen.", "freut");
        await wait(1200);
        if (stillHere()) finish();
        return;
      }

      const stalemate = board.chess.isStalemate();
      const capture = board.chess.moves({ verbose: true }).find((m) => m.captured);
      if (stalemate || capture) {
        draw();
        await wait(500);
        if (!stillHere()) return;
        if (capture) { board.move(capture); board.draw(); }
        Sound.play("oops");
        Stage.say(stalemate ? "Patt! Knurr hat kein Feld mehr, steht aber nicht im Schach. Er braucht immer noch ein Feld, bis du mattsetzt."
          : `Hier steht ${kind === "queen" ? "die Dame" : "der Turm"} ungeschützt neben Knurr, und er schlägt zu. Halte ein Feld Abstand!`, "denkt");
        await wait(2600);
        if (!stillHere()) return;
        board.takeBack(capture ? 2 : 1, saved.tokens);
        busy = false;
        draw();
        return;
      }

      if (round === 2) Stage.say(feedback(before, plan, wanted), good ? "freut" : "ruhig");
      if (good) { Stage.praise(move.to); Stage.mood("freut"); }
      past.push(saved);
      final = Boolean(plan.final);
      previous = plan.step;
      board.draw();
      await wait(550);
      if (!stillHere()) return;
      const pos = position();
      const to = Recipes.reply(pos);
      last = { from: pos.b, to };
      board.move(toMove(last));
      if (round < 2) {
        board.draw();
        await wait(450);
        if (!stillHere()) return;
      }
      busy = false;
      nextTurn();
    }

    function finish() {
      Progress.keepLesson(level.id, null);
      const moves = past.length;
      const next = levelAfter(world, level);
      Stage.win({
        id: level.id,
        count: moves <= par + 2 ? 3 : moves <= par + 8 ? 2 : 1,
        pictures: kind !== "rooks" ? [Pieces.chess("w", kind === "queen" ? "q" : "r"), Pieces.chess("w", "k")] : [Pieces.chess("w", "r"), Pieces.chess("w", "r")],
        title: "Knurr ist matt!",
        result: moves <= par ? `${moves} Züge, genau nach Rezept!` : `${moves} Züge. Mit dem Rezept geht es in ${par}.`,
        lesson: level.lesson,
        next: next ? next.id : world.home || `welt-${world.id}`,
        nextLabel: next ? "Weiter" : "Fertig",
      });
    }

    Stage.open({
      tap(s) {
        if (busy) return;
        preview = null;
        board.tap(s);
        if (!busy) draw();
      },
      grab(s) {
        if (busy) return null;
        preview = null;
        const key = board.grab(s);
        draw();
        return key;
      },
      undo() {
        if (busy || !past.length) return;
        const saved = past.pop();
        board.takeBack(2, saved.tokens);
        ({ last, final, previous } = saved);
        preview = null;
        Stage.say("Zurückgenommen. Probier es anders!");
        draw();
      },
      restart: () => open(world, level, round),
      hint() {
        if (busy) return;
        if (round === 2) { suggest(); return; }
        const plan = nextStep();
        help(misses === 0 ? tips[kind][plan.step] : "Das ist die richtige Figur.");
      },
    }, {
      name: level.name, world, text: `Du hast Weiß. ${level.text[round]}`, size: 8, back: world.home || `welt-${world.id}`,
      tabs: { names: ROUNDS, current: round, pick: (i) => open(world, level, i) },
    });

    if (round === 0) {
      busy = true;
      draw();
      Stage.proceed("Zeig's mir", nextTurn);
    } else if (round === 1) nextTurn();
    else draw();
  }

  return { open, explain, ask, fits };
})();
