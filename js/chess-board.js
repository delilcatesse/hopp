// Das volle Schachbrett: verbindet die Regeln (chess.js) mit Bildern und Klicks.
// Innen hat der Spieler immer Weiß und steht unten. Spielt er Schwarz, dreht
// Stage nur die Anzeige (siehe mirror.js).
const NAMES = { p: "Bauer", n: "Springer", b: "Läufer", r: "Turm", q: "Dame", k: "König" };
const toName = (s) => `${"abcdefgh"[s % 8]}${8 - Math.floor(s / 8)}`;
const toSquare = (name) => (8 - Number(name[1])) * 8 + "abcdefgh".indexOf(name[0]);
const YOUR = { p: "deinen Bauern", n: "deinen Springer", b: "deinen Läufer", r: "deinen Turm", q: "deine Dame" };

// Ein Zug in Worten: "Springer nach f3", "Turm schlägt auf e8" oder "Rochade"
const inWords = (move) => (move.isKingsideCastle() || move.isQueensideCastle() ? "Rochade"
  : `${NAMES[move.piece]} ${move.captured ? "schlägt auf" : "nach"} ${move.to}`);

// before = Knurrs Zug vor dieser Stellung [von, nach], falls bekannt.
// both: Zwei Menschen spielen gegeneinander (duel.js), dann gehört jede Figur dem, der am Zug ist.
function createChessBoard(fen, onMove, { both = false, before = null } = {}) {
  const chess = new Chess(fen);
  const mine = (token) => token?.color === (both ? chess.turn() : "w");
  // Jede Figur behält ihre Nummer, damit sie beim Ziehen über das Brett gleitet.
  let tokens = [];
  let counter = 0;
  let selected = null;
  let offered = false; // hat ein Tipp die Figur ausgewählt, nicht der Spieler?
  let marks = {};
  let waiting = false; // wartet gerade auf „Ziehen“ (Einstellung „Züge bestätigen“)
  let sound = null; // was klingt, sobald sich etwas bewegt: ein Zug oder "back" beim Zurücknehmen
  let last = before && { from: before[0], to: before[1] }; // der letzte Zug, wird auf dem Brett leicht eingefärbt

  for (const row of chess.board()) for (const p of row) {
    if (p) tokens.push({ key: `t${counter++}${p.type}`, square: p.square, type: p.type, color: p.color });
  }

  const picture = (color, type) => Pieces.chess(Stage.isFlipped() ? (color === "w" ? "b" : "w") : color, type);
  const tokenAt = (name) => tokens.find((t) => t.square === name);
  const movesFrom = (name) => chess.moves({ square: name, verbose: true });

  // Führt einen Zug aus und merkt sich, wo die Figuren jetzt stehen.
  function move(wanted) {
    const done = chess.move(wanted);
    const taken = done.isEnPassant() ? done.to[0] + done.from[1] : done.to;
    tokens = tokens.filter((t) => t.square !== taken || t.square === done.from).map((t) => {
      if (t.square !== done.from) return t;
      return done.promotion ? { ...t, square: done.to, type: done.promotion, key: `t${counter++}${done.promotion}`, from: done.from } : { ...t, square: done.to };
    });
    if (done.isKingsideCastle() || done.isQueensideCastle()) {
      const rank = done.to[1];
      const [from, to] = done.isKingsideCastle() ? [`h${rank}`, `f${rank}`] : [`a${rank}`, `d${rank}`];
      tokens = tokens.map((t) => (t.square === from ? { ...t, square: to } : t));
    }
    selected = null;
    marks = {};
    last = done;
    sound = done;
    return done;
  }

  const snapshot = () => tokens;
  // Nimmt "count" Züge zurück und stellt die gemerkten Figuren wieder her.
  function takeBack(count, oldTokens) {
    for (let i = 0; i < count; i++) chess.undo();
    tokens = oldTokens;
    sound = "back";
    last = chess.history({ verbose: true }).at(-1) || (before && { from: before[0], to: before[1] });
    selected = null;
    marks = {};
  }

  function draw() {
    // Bei einem Vorschlag lenken die Punkte nur ab.
    const targets = selected && !marks.hint ? movesFrom(selected).map((m) => m.to) : [];
    const inCheck = chess.inCheck() ? tokens.find((t) => t.type === "k" && t.color === chess.turn())?.square : null;
    Stage.squares(8, (s) => {
      const name = toName(s);
      const token = tokenAt(name);
      return {
        classes: [
          (last?.from === name || last?.to === name) && "last",
          marks.cage?.has(s) && "cage",
          marks.lost?.has(s) && "lost",
          marks.reach?.has(s) && "reach",
          marks.aims?.has(name) && "aim",
          marks.danger?.has(name) && "danger",
          marks.was?.has(name) && "was",
          targets.includes(name) && (token ? "capture" : "target"),
          selected === name && "selected",
          marks.hint === name && "hint",
          inCheck === name && "check",
        ],
        label: !token ? "leer" : both ? `${NAMES[token.type]}, ${token.color === "w" ? "weiß" : "schwarz"}` : `${NAMES[token.type]} ${token.color === "w" ? "von dir" : "von Knurr"}`,
      };
    });
    const moved = Stage.pieces(8, new Map(tokens.map((t) => [t.key, [toSquare(t.square), () => picture(t.color, t.type), `chess ${t.color === "b" ? "enemy" : "own"}`, t.from && toSquare(t.from)]])));
    for (const t of tokens) Stage.piece(t.key)?.classList.toggle("up", t.square === selected);
    for (const t of tokens) delete t.from; // nur beim ersten Mal gleitet sie vom alten Feld los
    if (moved) knock();
    sound = null;
    Stage.arrows((marks.arrows || []).map((a) => ({ ...a, from: toSquare(a.from), to: toSquare(a.to) })));
  }

  // Der Klang zum Zug: ziehen, schlagen, rochieren, dazu Schach oder Matt
  function knock() {
    if (!sound) return;
    if (sound === "back") { Sound.play("back"); return; }
    if (chess.isCheckmate()) {
      Sound.play("mate");
      Stage.wave(toSquare(tokens.find((t) => t.type === "k" && t.color === chess.turn()).square));
      return;
    }
    Sound.play(sound.captured ? "hit" : sound.isKingsideCastle() || sound.isQueensideCastle() ? "castle" : "move", sound.piece);
    if (chess.inCheck()) {
      Sound.play("check");
      Stage.flinch(tokens.find((t) => t.type === "k" && t.color === chess.turn()).key);
    }
  }

  function askPromotion() {
    return new Promise((choose) => {
      $("promotion").innerHTML = ["q", "r", "b", "n"].map((type) => `<button data-type="${type}" aria-label="${NAMES[type]}">${picture(both ? chess.turn() : "w", type)}</button>`).join("");
      $("promotion").hidden = false;
      $("promotion").onclick = (e) => {
        const button = e.target.closest("button");
        if (!button) return;
        $("promotion").hidden = true;
        choose(button.dataset.type);
      };
    });
  }

  async function tap(s) {
    if (waiting) return;
    const name = toName(s);
    const token = tokenAt(name);
    if (mine(token)) {
      // Tippt man die Figur aus dem Tipp selbst an, bleibt alles stehen. Sonst wäre sie wieder abgewählt.
      if (offered && selected === name) { offered = false; return; }
      offered = false;
      selected = selected === name ? null : name;
      marks.hint = null;
      marks.arrows = null;
      draw();
      return;
    }
    if (!selected) {
      Stage.say(token && both ? `${chess.turn() === "w" ? "Weiß" : "Schwarz"} ist am Zug.` : token ? "Tippe zuerst eine von deinen Figuren an." : "Tippe eine deiner Figuren an, dann ihr Ziel.");
      return;
    }
    const options = movesFrom(selected).filter((m) => m.to === name);
    if (!options.length) {
      Sound.play("no");
      Stage.shake(tokenAt(selected).key);
      Stage.say(chess.inCheck() ? "Dein König steht im Schach. Rette ihn zuerst!" : `${NAMES[tokenAt(selected).type]} nach ${name}? Das ist kein erlaubter Zug.`);
      return;
    }
    const from = selected;
    const stillHere = Stage.sameRound();
    // Zu zweit gibt es keine Knöpfe zum Bestätigen: Ein zweiter Tipp auf dasselbe Feld gilt.
    if (both && Settings.on("confirm")) {
      if (marks.hint !== name) { marks.hint = name; draw(); return; }
      marks.hint = null;
    }
    const promotion = options[0].promotion ? await askPromotion() : undefined;
    if (!stillHere() || selected !== from) return;
    if (Settings.on("confirm") && !both) {
      waiting = true;
      marks.hint = name;
      draw();
      Stage.say(`${NAMES[tokenAt(from).type]} nach ${name}?`);
      const sure = await Stage.decide("Ziehen", "Doch nicht");
      waiting = false;
      if (!stillHere()) return;
      marks.hint = null;
      if (!sure) { selected = null; Stage.say("Alles klar. Such dir in Ruhe einen anderen Zug aus."); draw(); return; }
    }
    onMove({ from, to: name, promotion });
  }

  // Eine eigene Figur zum Ziehen aufnehmen. Liefert ihren Schlüssel oder null.
  function grab(s) {
    const token = tokenAt(toName(s));
    if (waiting || !mine(token)) return null;
    selected = token.square;
    offered = false;
    marks.hint = null;
    marks.arrows = null;
    draw();
    return token.key;
  }

  return {
    chess, tokenAt, move, snapshot, takeBack, draw, tap, grab,
    keyOf: (type, color) => tokens.find((t) => t.type === type && t.color === color).key,
    select(name) { selected = name; offered = Boolean(name); marks.hint = null; },
    mark(changes) { marks = { ...marks, ...changes }; },
  };
}
