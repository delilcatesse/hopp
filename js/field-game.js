// Felder finden: Wie heißt ein Feld? Buchstabe unten, Zahl an der Seite. Teil der Grundlagen.
const FieldGame = (() => {
  // Erst mit Hilfe (Spalte und Reihe leuchten), dann allein
  const TASKS = [
    { field: "e4", help: true, text: "Jedes Feld hat einen Namen: erst der Buchstabe unten, dann die Zahl an der Seite. Tippe auf e4!" },
    { field: "b6", help: true, text: "Spalte b, dann hoch zur 6." },
    { field: "g3", help: true, text: "Und jetzt g3." },
    { field: "a1", text: "Jetzt ohne Hilfe: Wo ist a1?" },
    { field: "f6", text: "Und f6?" }, { field: "c5", text: "Wo ist c5?" }, { field: "h8", text: "Ganz außen: h8." }, { field: "d2", text: "Zum Schluss: d2." },
  ];
  let level, index, misses, busy, strong;

  const task = () => TASKS[index];
  function draw(found) {
    const target = toSquare(task().field);
    Stage.squares(8, (s) => ({
      classes: [
        s === found && "active",
        (task().help || strong) && s !== found && (s % 8 === target % 8 || s >> 3 === target >> 3) && "reach",
      ],
      label: "Feld",
    }));
    Stage.tools({ status: `Feld ${index + 1} von ${TASKS.length}`, undo: null, restart: null, hint: !busy });
  }
  function ask() {
    busy = false;
    strong = false;
    Stage.say(task().text);
    draw();
  }
  async function tap(s) {
    if (busy) return;
    const { field } = task();
    if (s !== toSquare(field)) {
      misses++;
      strong = true;
      Sound.play("no");
      Stage.say(`Das ist ${toName(s)}. Such unten das ${field[0]}, dann geh hoch bis zur ${field[1]}.`);
      draw();
      return;
    }
    const stillHere = Stage.sameRound();
    busy = true;
    Sound.play("star");
    Stage.praise(s);
    Stage.say(`Genau, ${field}!`);
    draw(s);
    await wait(950);
    if (!stillHere()) return;
    if (++index < TASKS.length) { ask(); return; }
    const next = levelAfter(BASICS, level);
    Stage.win({
      id: level.id, count: misses <= 1 ? 3 : misses <= 4 ? 2 : 1, pictures: [Pieces.hero("r", 0)()],
      result: misses ? `${misses}-mal daneben getippt.` : "Alle Felder auf Anhieb gefunden!", lesson: level.lesson,
      next: next ? next.id : "turm", nextLabel: "Weiter",
    });
  }
  function open(which) {
    level = which;
    index = 0;
    misses = 0;
    Stage.open({ tap, grab: () => null, undo() {}, restart: () => open(level), hint() { strong = true; Stage.say("Wo sich die beiden Streifen kreuzen, liegt das Feld."); draw(); } },
      { name: level.name, world: BASICS, text: "", size: 8, back: "turm" });
    $("my-side").hidden = true; // hier hat niemand eine Farbe
    ask();
  }
  return { open };
})();
