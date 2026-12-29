// Die Begrüßung für neue Spieler: kurz vorstellen, nach dem Wissensstand fragen, einstufen.
// Danach erklärt sich jeder Bereich beim ersten Besuch einmal selbst (explain).
const Intro = (() => {
  const KINDS = [
    { id: "neu", elo: 400, name: "Ich fange bei null an", text: "Du lernst zuerst alle Figuren und Regeln.", tile: ["green", "spark"] },
    { id: "regeln", elo: 500, name: "Ich kenne die Regeln", text: "Aber gewinnen ist noch schwer.", tile: ["blue", "rook"] },
    { id: "manchmal", elo: 650, name: "Ich spiele ab und zu", text: "Zum Beispiel mit Freunden.", tile: ["purple", "grid"] },
    { id: "oft", elo: 850, name: "Ich spiele regelmäßig", text: "Auch online oder im Verein.", tile: ["orange", "trophy"] },
  ];
  let kind = null;

  const list = (rows) => `<ul class="group">${rows.map(({ tile, name, text, id }) => {
    const inside = `${Icons.tile(...tile)}<span><b>${name}</b><small>${text}</small></span>`;
    return `<li>${id ? `<button data-kind="${id}">${inside}${Icons.chev}</button>` : `<div>${inside}</div>`}</li>`;
  }).join("")}</ul>`;
  const page = (picture, title, text, body, buttons) => {
    $("intro").innerHTML = `<div class="hero">${picture}</div><h1>${title}</h1><p>${text}</p>${body}<div class="buttons">${buttons}</div>`;
    $("intro-screen").scrollTop = 0;
  };
  const go = (action, label, plain = false) => `<button class="${plain ? "more" : "go"}" data-go="${action}">${label}</button>`;

  const PAGES = {
    welcome: () => page(Faces.face(["n", "orange"], "freut"), "Willkommen bei Hopp", "Lerne Schach Stück für Stück, etwa 15 Minuten am Tag.", list([
      { tile: ["green", "spark"], name: "Erst zeigen, dann selbst machen", text: "Jedes Level erklärt eine Sache und lässt sie dich üben." },
      { tile: ["knurr", "ruhig"], name: "Knurr, dein Gegner", text: "Er spielt so stark wie du und wird mit dir besser." },
      { tile: ["purple", "again"], name: "Fehler sind gut", text: "Nach jeder Partie siehst du, was besser ging." },
    ]), go("ask", "Weiter")),
    ask: () => page(Pieces.chess("w", "p"), "Wie gut kennst du Schach?", "Dann fängst du an der richtigen Stelle an.", list(KINDS), ""),
    offer: () => page(Pieces.chess("w", "q"), "Kurzer Test?", `${Placement.QUESTIONS} Stellungen, etwa vier Minuten. Danach passen Aufgaben und Gegner gleich zu dir.`, list([
      { tile: ["blue", "arrow"], name: "Ein Zug pro Stellung", text: "Mal hast du Weiß, mal Schwarz. Deine Figuren stehen immer unten." },
      { tile: ["gray", "ask"], name: "Es darf schwer sein", text: "Die Fragen passen sich dir an. Fast niemand löst alle." },
    ]), go("test", "Test starten") + go("skip", "Ohne Test anfangen", true)),
    result: (elo, right) => page(Pieces.chess("w", elo < 650 ? "p" : elo < 750 ? "n" : elo < 900 ? "b" : "r"), `Deine Stärke: etwa ${elo}`, `${right} von ${Placement.QUESTIONS} richtig. Das ist ein Startwert, nach ein paar Partien wird er genauer.`, plan(), go("done", "Los geht's")),
    ready: () => page(Pieces.chess("w", kind.id === "neu" ? "r" : "n"), "Alles bereit!", kind.id === "neu" ? "Du lernst jetzt eine Figur nach der anderen. Danach geht es so weiter:" : "So sieht ein guter Tag aus. Du kannst jederzeit aufhören und später weitermachen.", plan(), go("done", "Los geht's")),
  };
  const plan = () => list([
    { tile: ["orange", "puzzle"], name: "Tagesrunde", text: "Sechs kurze Aufgaben. Was schwer war, kommt wieder." },
    { tile: ["green", "spark"], name: "Lernen", text: "Ein neues Level aus deiner Reise." },
    { tile: ["blue", "rook"], name: "Partie gegen Knurr", text: "Hier probierst du das Gelernte aus." },
    { tile: ["purple", "again"], name: "Rückblick", text: "Deine wichtigsten Fehler, kurz erklärt." },
  ]);

  function show(name, ...args) {
    for (const id of ["home-screen", "level-screen"]) $(id).hidden = true;
    $("intro-screen").hidden = false;
    document.body.className = "intro-screen";
    PAGES[name](...args);
  }
  function finish(elo) {
    Progress.begin(kind.id, elo);
    Journal.add("E", kind.id, "ohne Test", `Stärke ${elo}`);
    if (location.hash === "#heute") window.dispatchEvent(new HashChangeEvent("hashchange"));
    else location.hash = "heute";
  }

  // Der Test: Nach jeder Antwort sucht Placement die Stellung aus, die am meisten verrät.
  function test() {
    if (!kind) { location.hash = "heute"; return; }
    const guess = Placement.start(kind.elo);
    const tasks = new Map(Progress.everything().map((t) => [t.key, t]));
    const alone = [];
    let right = 0;
    const add = () => { const { line, ...task } = tasks.get(guess.next()); alone.push({ ...task, best: [line[0]] }); };
    add();
    const level = {
      id: "einstufung", name: "Kurzer Test", text: "", total: Placement.QUESTIONS, alone,
      test(solved) {
        guess.answer(solved);
        right += solved;
        if (alone.length < Placement.QUESTIONS) add();
      },
      onFinish() {
        Stage.close();
        Progress.begin(kind.id, guess.elo());
        Journal.add("E", kind.id, `Test ${right} von ${Placement.QUESTIONS}`, `Stärke ${guess.elo()}`);
        show("result", guess.elo(), right);
      },
    };
    PuzzleGame.open({ id: "einstufung", home: "heute", guide: ["w", "k"], who: "Kurzer Test", tile: ["orange", "ask"], levels: [level] }, level);
  }

  $("intro-screen").addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    const { kind: id, go: action } = button.dataset;
    if (id) { kind = KINDS.find((k) => k.id === id); show(id === "neu" ? "ready" : Progress.rating().games ? "ready" : "offer"); }
    if (action === "ask") show("ask");
    if (action === "test") location.hash = "einstufung";
    if (action === "skip") show("ready");
    if (action === "done") finish(Progress.start() ? Progress.rating().elo : kind.elo);
  });

  // ---------- Erklärungen beim ersten Besuch ----------
  const TIPS = {
    reise: { tile: ["blue", "compass"], title: "Deine Reise", text: "Jeder Ort ist ein Thema, jede Zahl ein Level. Tippe eine Zahl an und dann auf „Los!“. Wische zur Seite für den nächsten Ort." },
    spielen: { tile: ["knurr", "freut"], title: "Das ist Knurr", text: "Stell ein, wie stark er sein soll, und los geht's. „Passend“ heißt: genau so stark wie du. Der Auftrag gibt dir ein Ziel für die Partie, verlieren kannst du dabei nichts." },
    profil: { tile: ["purple", "chart"], title: "Dein Fortschritt", text: "Die Stärke steigt, wenn du gewinnst. Darunter siehst du, was schon sitzt und was du üben solltest." },
    level: { tile: ["green", "spark"], title: "So geht ein Level", text: "Erst zeigen, dann üben, dann allein. Zieh eine Figur mit dem Finger, oder tippe erst die Figur und dann das Feld an. Hängst du fest, hilft „Tipp“." },
    partie: { tile: ["blue", "rook"], title: "Deine Partie", text: "Du darfst Züge zurücknehmen und Tipps holen. Mit höchstens zwei Hilfen zählt die Partie für deine Stärke." },
  };
  function explain(place) {
    const tip = TIPS[place];
    if (!tip || $("ask").open || $("worth").open || !Progress.firstTime(place)) return; // nie zwei Fenster übereinander
    $("coach-tile").innerHTML = Icons.tile(...tip.tile);
    $("coach-title").textContent = tip.title;
    $("coach-text").textContent = tip.text;
    $("coach").showModal();
  }
  window.addEventListener("hashchange", () => { if ($("coach").open) $("coach").close(); }, true);
  $("intro-again").addEventListener("click", () => { $("settings").close(); Progress.restartIntro(); show("welcome"); });

  return { open: () => show("welcome"), test, explain };
})();
