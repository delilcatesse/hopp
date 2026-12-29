// Der gemeinsame Spielbildschirm: Spielstand, Brett, Sprechblase, Knöpfe und Siegerfenster.
// Jedes Spiel meldet sich mit Stage.open(...) an und bekommt dann die Klicks.
const $ = (id) => document.getElementById(id);
// Pausen im Spiel. Bei schnellem Tempo kürzer; ganz kurze sind technisch nötig und bleiben.
const wait = (ms) => new Promise((done) => setTimeout(done, ms >= 100 && Settings.on("fast") ? ms * 0.55 : ms));

const Stage = (() => {
  // ---------- Spielstand (bleibt auf dem Gerät gespeichert) ----------
  const SAVE_KEY = "schach-abenteuer";
  let save = { crowns: {}, side: "w", power: "passend", elo: 800 }; // elo = Regler bei "Frei"
  try { save = { ...save, ...JSON.parse(localStorage.getItem(SAVE_KEY)) }; } catch { /* neuer Spielstand */ }
  // Früher gab es feste Stufen. Daraus wird "Frei" mit derselben Stärke.
  const FIXED = { leicht: 500, mittel: 750, schwer: 900, profi: 1900 };
  if (FIXED[save.power]) { save.elo = FIXED[save.power]; save.power = "frei"; }
  function store() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* Speichern nicht erlaubt */ }
  }
  const crownsOf = (id) => save.crowns[id] || 0;

  // ---------- Bildschirm ----------
  let game = null;  // das laufende Spiel mit tap, grab, undo, restart und hint
  let round = 0;    // zählt hoch, damit alte Animationen sich beenden
  let boardSize = 8;
  let flipped = false; // Spielt der Spieler Schwarz? (siehe mirror.js)
  const real = (text) => (flipped ? mirrorText(String(text)) : text);

  // ---------- Seitenwechsel ----------
  // Kommt eine neue Stellung, schiebt sich das alte Brett samt Figuren hinaus und das neue herein,
  // wie eine Seite in iOS. Beim Neustart derselben Stellung blendet es nur weich über.
  let backward = false; // zurück zu einer früheren Runde: andersherum schieben
  let replay = false;   // "Neu" oder "Noch mal": dieselbe Stellung
  let entrance = null;  // läuft gerade ein Wechsel?
  const TURN = 720;     // so lange dauert er. Kürzer oder mit schnellem Start wirkte er hektisch.
  const CALM = "cubic-bezier(.5, .05, .15, 1)"; // sanft an, sanft aus
  function turnPage() {
    const frame = $("frame");
    const soft = replay || innerWidth > innerHeight; // quer steht der Text daneben, da wäre Schieben im Weg
    const back = backward;
    if (!$("pieces").children.length || !frame.getClientRects().length || !Effects.on()) return;
    replay = backward = false;
    entrance?.cancel();
    frame.querySelector(".old-page")?.remove();
    const old = document.createElement("div");
    old.className = "old-page";
    old.inert = true;
    old.setAttribute("aria-hidden", "true");
    old.append(...[...frame.children].map((part) => part.cloneNode(true)));
    for (const extra of old.querySelectorAll(".gone, .praise, .burst, .wave, #promotion")) extra.remove();
    // Das alte Brett ist nur noch ein Bild: keine Felder zum Antippen, keine doppelten Namen
    for (const button of old.querySelectorAll("button")) { button.removeAttribute("data-square"); button.removeAttribute("aria-label"); }
    for (const part of old.querySelectorAll("div[id], svg[id]")) { part.classList.add(`old-${part.id}`); part.removeAttribute("id"); }
    frame.append(old);
    // Die alte Seite hängt am Rahmen und fährt mit ihm mit.
    const away = ((innerWidth + frame.offsetWidth) / 2 + 14) * (back ? -1 : 1);
    const pace = Settings.on("fast") ? 0.7 : 1;
    if (soft) entrance = Effects.animate(old, [{ opacity: 1 }, { opacity: 0 }], { duration: 320 * pace, easing: "ease-in-out", fill: "forwards" });
    else {
      old.style.left = `${-away}px`;
      old.style.right = `${away}px`; // gleich breit wie der Rahmen
      entrance = Effects.animate(frame, [{ transform: `translateX(${away}px)` }, { transform: "none" }], { duration: TURN * pace, easing: CALM });
      for (const words of [$("text"), $("moves")]) Effects.animate(words, [{ opacity: 0, transform: `translateX(${back ? -16 : 16}px)` }, { opacity: 1, transform: "none" }], { duration: 480 * pace, delay: 200 * pace, easing: "ease-out", fill: "backwards" });
    }
    const mine = entrance;
    const done = () => { old.remove(); if (entrance === mine) entrance = null; };
    entrance.onfinish = entrance.oncancel = done;
  }

  // ---------- Zu zweit (duel.js) ----------
  // Das Handy liegt zwischen beiden. Nichts dreht sich: Die schwarzen Figuren und die obere Leiste
  // stehen von Anfang an für das Gegenüber richtig herum. Eine Sprechblase gibt es nicht.
  let lying = false;
  // looks[Farbe] = { person, mood, label, taken, lead, undo, flag }. undo und flag sind Aktionen oder null (ausgegraut).
  function seats(turn, looks) {
    lying = true;
    $("board").classList.add("lying");
    $("board").classList.toggle("black-moves", turn === "b");
    $("level-screen").classList.add("duel");
    for (const color of ["w", "b"]) {
      const { person, mood, label, taken, lead, undo, flag } = looks[color];
      const seat = $(`seat-${color}`);
      if (!seat.children.length) {
        seat.innerHTML = `<span></span><em></em><button class="round" aria-label="Meinen Zug zurücknehmen">${Icons.line("undo")}</button><button class="round" aria-label="Partie beenden">${Icons.fill("flag")}</button>`;
      }
      const [face, prey, back, end] = seat.children;
      seat.hidden = false;
      seat.classList.toggle("on", turn === color);
      seat.setAttribute("aria-label", label); // zu sehen ist kein Text, nur vorlesen lassen kann man es
      Faces.show(face, person, mood);
      // Zwei Reihen: oben die Figuren, unten die Bauern
      const row = (list) => (list.length ? `<span>${list.map((type) => `<i>${Pieces.shape(type)}</i>`).join("")}</span>` : "");
      prey.innerHTML = `<span>${row(taken.filter((t) => t !== "p"))}${row(taken.filter((t) => t === "p"))}</span>` + (lead > 0 ? `<b>+${lead}</b>` : "");
      for (const [button, action] of [[back, undo], [end, flag]]) { button.disabled = !action; button.onclick = action; }
    }
  }
  // Nur für Vorleser: was gerade gezogen wurde
  const tell = (text) => { $("duel-news").textContent = text; };

  // Baut das Brett für eine Seite auf: Felder, Buchstaben und Zahlen.
  function setSide(side = "w") {
    turnPage();
    flipped = side === "b";
    const size = boardSize;
    // Auf den kleinen Brettern der Grundlagen gibt es keine Seiten.
    $("my-side").hidden = size !== 8;
    $("my-side").className = side;
    $("my-side").innerHTML = `<span>Du:</span> ${flipped ? "Schwarz" : "Weiß"}`;
    const files = [..."abcdefgh"].slice(0, size);
    const ranks = Array.from({ length: size }, (_, y) => size - y);
    if (flipped) { files.reverse(); ranks.reverse(); }
    $("files").innerHTML = files.map((name) => `<span>${name}</span>`).join("");
    $("ranks").innerHTML = ranks.map((name) => `<span>${name}</span>`).join("");
    lying = false;
    $("board").classList.remove("lying", "black-moves");
    $("level-screen").classList.remove("duel");
    $("seat-w").hidden = $("seat-b").hidden = true;
    $("squares").innerHTML = Array.from({ length: size ** 2 }, (_, place) => {
      const s = flipped ? place - (place % size) + (size - 1 - (place % size)) : place;
      return `<button data-square="${s}" tabindex="${place === size * (size - 1) ? 0 : -1}"></button>`;
    }).join("");
    $("pieces").innerHTML = "";
    $("arrows").innerHTML = "";
    $("board").querySelector(".praise")?.remove();
  }

  function open(newGame, { name, world, text, size, back, tabs, side }) {
    game = newGame;
    round++;
    Journal.enter(location.hash.slice(1) || world.id || "");
    $("win").hidden = true;
    $("win-hero").classList.remove("shine");
    lastLanding = null;
    $("promotion").hidden = true;
    $("proceed").hidden = true;
    $("second").hidden = true;
    $("tools").hidden = false;
    $("level-name").textContent = name;
    $("level-name").hidden = Boolean(tabs);
    $("rounds").hidden = !tabs;
    if (tabs) {
      const thumbs = $("rounds").querySelectorAll("button");
      const was = [...thumbs].findIndex((b) => b.getAttribute("aria-pressed") === "true");
      const same = $("rounds").getClientRects().length && thumbs.length === tabs.names.length && shownWorld === `${world.id} ${name}`;
      backward = same && was > tabs.current;
      $("rounds").innerHTML = tabs.names.map((tab, i) => `<button data-round="${i}" aria-pressed="${i === tabs.current}">${i === tabs.current ? '<i class="thumb"></i>' : ""}<span>${tab}</span></button>`).join("");
      $("rounds").onclick = (e) => {
        const button = e.target.closest("button");
        if (button) tabs.pick(Number(button.dataset.round));
      };
      // Die Markierung gleitet zur neuen Runde.
      if (same && was !== tabs.current) {
        const all = $("rounds").children;
        const thumb = all[tabs.current].querySelector(".thumb");
        Effects.animate(thumb, [{ transform: `translateX(${all[was].offsetLeft - all[tabs.current].offsetLeft}px)` }, { transform: "none" }], { duration: TURN * 0.8 * (Settings.on("fast") ? 0.7 : 1), easing: CALM });
      }
    }
    shownWorld = `${world.id} ${name}`;
    $("speaker").innerHTML = Icons.speaker(world);
    who = Icons.whoIs(world);
    $("speaker-name").textContent = world.who || "Knurr";
    $("ledger").hidden = true;
    $("lesson-name").textContent = tabs ? ` · ${name}` : ""; // oben stehen dann die Runden, darum der Name hier
    $("back").onclick = () => { location.hash = back; };
    $("board").style.setProperty("--n", size);
    $("board").classList.toggle("full", size === 8);
    boardSize = size;
    setSide(side);
    say(text);
  }
  let shownWorld = ""; // Welt und Level, für die Bewegung im Umschalter
  function close() { Journal.leave(); game = null; round++; $("win").hidden = true; }

  // Liefert eine Prüfung: Läuft noch dasselbe Level wie jetzt?
  function sameRound() {
    const now = round;
    return () => now === round;
  }

  // Die Sprechblase bleibt immer gleich hoch, damit das Brett nicht springt.
  // Zu jedem Satz gehört eine Stimmung (faces.js). Sie wechselt erst, wenn die Figur auf dem Brett steht.
  let who = null; // wer gerade spricht: [Figur, Farbe]
  let moodTimer = null;
  function mood(name) {
    clearTimeout(moodTimer);
    const box = $("speaker").querySelector(".face-tile");
    if (who && box) moodTimer = setTimeout(() => { if (box.isConnected) Faces.show(box, who, name); }, landing());
  }
  function say(text, feeling = "ruhig") {
    mood(feeling);
    // Der Name steht schon über der Mitteilung
    $("text").textContent = real($("speaker-name").textContent === "Knurr" ? String(text).replace(/^Knurr: /, "") : text);
    $("text").classList.remove("long", "longer", "longest");
    for (const size of ["long", "longer", "longest"]) if ($("text").scrollHeight > $("text").clientHeight + 1) $("text").classList.add(size);
  }

  // look(feld) liefert { classes: [...], label: "..." }
  function squares(size, look) {
    [...$("squares").children].forEach((button, place) => {
      const s = Number(button.dataset.square);
      const x = s % size;
      const y = Math.floor(s / size);
      const isDark = ((place % size) + (size - 1 - y)) % 2 === 0; // unten links ist immer dunkel
      const { classes, label } = look(s);
      button.className = [isDark ? "dark" : "light", ...classes.filter(Boolean)].join(" ");
      button.setAttribute("aria-label", real(`${"abcdefgh"[x]}${size - y}: ${label}`));
    });
  }

  const place = (s) => [flipped ? boardSize - 1 - (s % boardSize) : s % boardSize, Math.floor(s / boardSize)]; // Spalte, Zeile auf dem Bildschirm
  const shift = (s) => { const [x, y] = place(s); return `translate(${x * 100}%, ${y * 100}%)`; };
  const middle = (s) => place(s).map((n) => ((n + 0.5) / boardSize) * 100);
  let lastLanding = null; // die letzte Bewegung: Von dort geht der Jubel aus
  const EASY = "cubic-bezier(.3, 0, .2, 1)";
  let landsAt = 0; // Uhrzeit, zu der die letzte Figur aufsetzt
  const landing = () => Math.max(0, landsAt - performance.now()); // so viele Millisekunden noch

  // Zeichnet Figuren. wanted: Map von Schlüssel zu [Feld, Bild-Funktion, Klasse, Herkunft].
  // Vorhandene Figuren gleiten auf ihr neues Feld, geschlagene fallen erst, wenn der Angreifer da ist.
  // Herkunft (nur bei Umwandlung): Von diesem Feld aus gleitet die neue Figur los.
  // Liefert true, wenn sich eine Figur bewegt hat.
  function pieces(size, wanted) {
    const present = new Map([...$("pieces").children].filter((e) => !e.classList.contains("gone")).map((e) => [e.dataset.key, e]));
    const isFresh = !$("pieces").children.length; // neue Stellung: Die Figuren werden aufgestellt
    const travels = []; // { to, time, way }
    const go = (element, from, s, { kind, picked }) => {
      const [ax, ay] = place(from), [bx, by] = place(s);
      const fields = Math.hypot(bx - ax, by - ay);
      const time = picked ? (Effects.on() ? 70 : 0) : Effects.glide(fields);
      element.style.transitionDuration = `${time}ms`;
      element.style.zIndex = 6;
      setTimeout(() => { if (element.dataset.at === String(s)) element.style.zIndex = ""; }, time + 60);
      Effects.fly(element.firstElementChild, time, { dropped: picked, jumps: /n$|hero-n/.test(kind) });
      travels.push({ to: s, time, way: [(bx - ax) / (fields || 1), (by - ay) / (fields || 1)] });
    };
    const origins = new Set();
    for (const [key, [s, picture, kind, from]] of wanted) {
      let element = present.get(key);
      if (!element) {
        element = document.createElement("div");
        element.dataset.key = key;
        element.className = kind;
        element.innerHTML = `<div>${picture()}</div>`;
        $("pieces").append(element);
        if (from !== undefined && !isFresh) {
          origins.add(String(from));
          element.style.transform = shift(from);
          void element.offsetWidth; // erst dort hinstellen, dann losgleiten
          go(element, from, s, { kind: key });
          Effects.animate(element, [{ filter: "none" }, { filter: "drop-shadow(0 0 10px #ffd34d) brightness(1.25)" }, { filter: "none" }], { duration: 900 });
        } else if (!isFresh) Effects.appear(element.firstElementChild, 60); // Zurückgenommen: Die geschlagene Figur ist wieder da
      } else if (element.dataset.at !== String(s)) {
        go(element, Number(element.dataset.at), s, { kind: key, picked: element.dataset.picked });
      }
      delete element.dataset.picked;
      element.dataset.at = s;
      element.style.transform = shift(s);
    }
    const time = Math.max(0, ...travels.map((t) => t.time));
    if (travels.length) {
      landsAt = performance.now() + time;
      lastLanding = travels[0];
      $("board").style.setProperty("--lands", `${time}ms`);
    }
    for (const [key, element] of present) {
      if (wanted.has(key)) continue;
      element.classList.add("gone");
      const s = Number(element.dataset.at);
      const hit = travels.find((t) => t.to === s) || (travels.length && !origins.has(String(s)) && travels[0]); // en passant steht daneben
      if (origins.has(String(s))) element.remove(); // der Bauer wird zur neuen Figur
      else if (hit) {
        const star = element.classList.contains("star");
        const dark = element.innerHTML.includes("m-night");
        const upsideDown = lying && element.classList.contains("enemy");
        Effects.topple(element.firstElementChild, hit.time, star ? [0, -1] : upsideDown ? hit.way.map((n) => -n) : hit.way);
        Effects.burst($("board"), middle(s), star ? ["#ffc53d", "#ffe08a", "#fff6d0"] : dark ? ["#2b2e34", "#575d68", "#14161a"] : ["#ffffff", "#d9dde3", "#b9c0ca"], hit.time, 0.9 / boardSize);
        setTimeout(() => element.remove(), Effects.on() ? hit.time + 300 : 0);
      } else {
        Effects.vanish(element.firstElementChild);
        setTimeout(() => element.remove(), Effects.on() ? 160 : 0);
      }
    }
    return travels.length > 0;
  }
  // Schachmatt: eine Welle vom König aus
  // Alle eigenen Figuren heben sich kurz: Eine davon darf man antippen.
  const offerOwn = () => { for (const own of $("pieces").querySelectorAll(".own")) Effects.offer(own.firstElementChild); };
  const flinch = (key) => Effects.flinch(piece(key)?.firstElementChild, landing());
  const wave = (s) => Effects.wave($("board"), middle(s), landing());

  // Pfeile über dem Brett: [{ from, to, kind }], Felder als Nummern.
  // kind: "threat" (Knurrs Drohung), "now" (dein Zug), "reply" (Knurrs Antwort) oder "next" (dein nächster Zug)
  function arrows(list) {
    const center = (s) => [((flipped ? boardSize - 1 - (s % boardSize) : s % boardSize) + 0.5) * 10, (Math.floor(s / boardSize) + 0.5) * 10];
    $("arrows").setAttribute("viewBox", `0 0 ${boardSize * 10} ${boardSize * 10}`);
    $("arrows").innerHTML = list.map(({ from, to, kind }) => {
      const [ax, ay] = center(from), [bx, by] = center(to);
      const length = Math.hypot(bx - ax, by - ay);
      const [ux, uy] = [(bx - ax) / length, (by - ay) / length];
      const [ex, ey] = [bx - ux * 3.4, by - uy * 3.4]; // Ansatz der Spitze
      return `<g class="${kind}"><path d="M${ax + ux * 2.6} ${ay + uy * 2.6}L${ex} ${ey}"/><path class="tip" d="M${bx} ${by}L${ex - uy * 2.1} ${ey + ux * 2.1}L${ex + uy * 2.1} ${ey - ux * 2.1}z"/>
        <circle cx="${ax + ux * 3}" cy="${ay + uy * 3}" r="2"/><text x="${ax + ux * 3}" y="${ay + uy * 3 + 1.05}">${{ now: 1, reply: 2, next: 3, threat: "!" }[kind]}</text></g>`;
    }).join("");
  }

  const piece = (key) => $("pieces").querySelector(`[data-key="${key}"]:not(.gone)`);

  // Richtig! Das Feld leuchtet kurz grün und bekommt ein Häkchen, die Mitteilung leuchtet mit.
  function praise(s) {
    $("board").querySelector(".praise")?.remove();
    const mark = document.createElement("div");
    mark.className = "praise";
    mark.innerHTML = Icons.line("check");
    mark.style.transform = shift(s);
    mark.style.setProperty("--lands", `${landing()}ms`); // erst, wenn die Figur steht
    $("board").append(mark);
    $("speech").classList.remove("right");
    void $("speech").offsetWidth; // startet die Animation neu
    $("speech").classList.add("right");
    setTimeout(() => mark.remove(), 1300 + landing());
  }

  function shake(key) {
    const element = piece(key)?.firstElementChild;
    if (!element) return;
    element.classList.remove("shake");
    void element.offsetWidth; // startet die Animation neu
    element.classList.add("shake");
  }

  // true = an, false = ausgegraut, null = versteckt
  function tools({ status, undo, restart, hint, answer = false, undoLabel = "Zug zurück", restartLabel = "Neu" }) {
    $("moves").textContent = status;
    Journal.at(status);
    label("undo", undoLabel);
    label("restart", restartLabel);
    $("tools").classList.toggle("answer", answer);
    $("undo").classList.remove("pointed");
    for (const [id, value] of Object.entries({ undo, restart, hint })) {
      $(id).hidden = value === null;
      $(id).disabled = value === false;
    }
    $("undo").parentElement.hidden = undo === null && restart === null;
  }
  const pointAt = (id) => $(id).classList.add("pointed"); // bis zur nächsten Aufgabe
  const SYMBOLS = { "Nein, alles sicher": Icons.fill("shield"), "Zug zurück": Icons.line("undo"), "Neu": Icons.line("redo"), "Aufgeben": Icons.fill("flag") };
  function label(id, text) {
    $(id).innerHTML = `${SYMBOLS[text] || Icons.line("check")}<span>${text}</span>`;
  }

  // Graut alle Knöpfe aus, solange Knurr zieht.
  function pause() {
    for (const id of ["undo", "restart", "hint"]) $(id).disabled = true;
  }

  // Ersetzt die Knöpfe durch einen großen "Weiter"-Knopf.
  // second = { label, action } zeigt darunter einen zweiten, kleineren Knopf.
  function proceed(label, action, second) {
    $("tools").hidden = true;
    $("go-on").classList.remove("row");
    $("second").hidden = !second;
    if (second) {
      $("second").textContent = second.label;
      $("second").onclick = second.action;
    }
    $("proceed").hidden = false;
    $("proceed").textContent = label;
    $("proceed").onclick = () => {
      Journal.touch();
      $("proceed").hidden = true;
      $("second").hidden = true;
      $("tools").hidden = false;
      action();
    };
    $("proceed").focus({ preventScroll: true });
  }

  // Zwei Antworten unter dem Brett, damit man die Stellung dabei sieht. Liefert true für die erste.
  // Sie stehen nebeneinander, damit das Brett nicht verrutscht.
  function decide(first, second) {
    return new Promise((answer) => {
      proceed(first, () => answer(true), { label: second, action() {
        $("proceed").hidden = true;
        $("second").hidden = true;
        $("tools").hidden = false;
        answer(false);
      } });
      $("go-on").classList.add("row");
    });
  }

  // Fragt nach, bevor etwas verloren geht. Antwort: true oder false (auch bei Zurück).
  function ask({ title, text, yes, no }) {
    const box = $("ask");
    $("ask-title").textContent = title;
    $("ask-text").textContent = text;
    $("ask-yes").textContent = yes;
    $("ask-no").textContent = no;
    box.returnValue = "";
    box.showModal();
    return new Promise((answer) => box.addEventListener("close", () => answer(box.returnValue === "yes"), { once: true }));
  }
  window.addEventListener("hashchange", () => { if ($("ask").open) $("ask").close(); });

  // Der Weg durch die Welt: Die Figur steht auf dem geschafften Level und hüpft zum nächsten.
  // Bei einer freien Partie steht hier stattdessen der Weg zum nächsten Rang (gauge).
  // Liefert die Bewegung, die nach den Kronen abläuft.
  function showWay(id, next, gauge) {
    const way = $("win-way");
    const world = [BASICS, ...WORLDS].find((w) => w.levels.some((l) => l.id === id));
    way.hidden = !world && !gauge;
    if (gauge) {
      way.innerHTML = `<p><span>${gauge.left}</span><span>${gauge.right}</span></p><span class="bar"><span style="width:${gauge.from * 100}%"></span></span>`;
      const bar = way.querySelector(".bar span");
      if (gauge.first && Effects.on()) { // Neuer Rang: Erst wird der alte Balken voll, dann beginnt der nächste.
        const names = way.querySelector("p"), after = names.innerHTML;
        names.innerHTML = `<span>${gauge.first.left}</span><span>${gauge.first.right}</span>`;
        bar.style.width = `${gauge.first.from * 100}%`;
        return (stillHere) => {
          bar.style.width = "100%";
          setTimeout(() => {
            if (!stillHere()) return;
            names.innerHTML = after;
            bar.style.transition = "none";
            bar.style.width = "0%";
            bar.getBoundingClientRect(); // erst leeren, dann wieder wachsen lassen
            bar.style.transition = "";
            bar.style.width = `${gauge.to * 100}%`;
          }, 1100);
        };
      }
      return () => { bar.style.width = `${gauge.to * 100}%`; };
    }
    if (!world) return () => {};
    const { levels } = world;
    const here = levels.findIndex((l) => l.id === id);
    const SHOWN = Math.min(5, levels.length);
    const first = Math.max(0, Math.min(here - 1, levels.length - SHOWN));
    const seen = levels.slice(first, first + SHOWN);
    const to = seen.findIndex((l) => l.id === next);
    const at = here - first;
    const spot = (i) => ((i + 0.5) / SHOWN) * 100;
    const finished = levels.filter((l) => crownsOf(l.id)).length;
    way.innerHTML = `<div class="path"><span class="rail" style="left:${first ? 0 : spot(0)}%;right:${first + SHOWN < levels.length ? 0 : 100 - spot(SHOWN - 1)}%"></span>
      ${seen.map((l, i) => `<i style="left:${spot(i)}%" class="${i !== at && crownsOf(l.id) ? "done" : ""}">${Icons.line("check")}<b>${first + i + 1}</b></i>`).join("")}
      <span class="me" style="left:${spot(at)}%"><svg class="face day" viewBox="4 4 92 92">${Faces.walker(Icons.whoIs(world), "freut")}</svg></span></div>
      <p>${finished === levels.length ? `${world.title}: alles geschafft!` : `${world.title}: ${finished} von ${levels.length} geschafft`}</p>`;
    return (stillHere) => {
      const stops = way.querySelectorAll("i");
      stops[at].classList.add("done", "fresh");
      if (to < 0) return;
      const me = way.querySelector(".me");
      const pause = Effects.on() ? 380 : 0;
      setTimeout(() => {
        if (!stillHere()) return;
        me.style.left = `${spot(to)}%`;
        Effects.hop(me, ((spot(to) - spot(at)) / 100) * way.querySelector(".path").clientWidth, 0);
        setTimeout(() => { if (stillHere()) { stops[to].classList.add("next"); Sound.play("move", "n"); } }, Effects.on() ? Effects.HOP_LANDS : 0);
      }, pause);
    };
  }

  // Wartet in diesem Ort noch ein Fest? Es kommt nur einmal.
  function feastOf(id) {
    if (save.feast !== id) return false;
    delete save.feast;
    store();
    return true;
  }

  function keepResult(id, count) {
    const known = crownsOf(id) > 0;
    Progress.levelDone(id, count, known); // vor dem Speichern: Er schaut noch auf die alten Kronen
    save.crowns[id] = Math.max(crownsOf(id), count);
    store();
    if (/-\d+$/.test(id)) Journal.add("L", id, `${count} Kronen`);
    Progress.played();
  }

  // chips = kurze Meldungen [{ text, kind: "up" | "down" | "" }]. Ohne lesson bleibt der Kasten weg.
  function win({ id, count, pictures, title, result, chips = [], lesson, next, nextLabel, extra, again = true, gauge, rank = false, casual = false, action, over = false }) {
    // casual: eine Partie zu zweit. Sie wird nirgends gespeichert und gibt keine Kronen.
    if (casual) count = 0;
    else {
      const world = WORLDS.find((w) => w.levels.some((l) => l.id === id));
      const isLast = world && !crownsOf(id) && world.levels.every((l) => l.id === id || crownsOf(l.id));
      keepResult(id, count);
      Journal.done();
      // Das war das letzte offene Level: Jetzt wird auf der Reise gefeiert (home.js).
      if (isLast) { save.feast = world.id; store(); next = `welt-${world.id}`; nextLabel = "Feiern!"; }
    }
    // Spricht ein Gesicht, schließt sich um seine Kachel mit jeder Krone ein Stück Ring.
    const hasFace = !casual && pictures.length === 1 && pictures[0].includes("face-tile");
    $("win-hero").innerHTML = pictures.join("") + (hasFace ? Faces.ring() : "");
    $("win-hero").classList.toggle("ringed", hasFace);
    $("win-title").textContent = title || ["Geschafft!", "Super!", "Perfekt!"][count - 1];
    $("win-crowns").innerHTML = [0, 1, 2].map((n) => `<span>${Pieces.crown(false)}${n < count ? `<span>${Pieces.crown(true)}</span>` : ""}</span>`).join("");
    $("win-crowns").hidden = casual;
    $("win").classList.toggle("over", over); // für das Gegenüber umgedreht
    $("win-crowns").setAttribute("aria-label", `${count} von 3 Kronen`);
    $("win-moves").textContent = real(result);
    $("win-chips").innerHTML = chips.map(({ text, kind = "", from, to }) => `<li class="${kind}">${text}${from === undefined ? "" : `<b data-from="${from}">${to}</b>`}</li>`).join("");
    $("win-chips").hidden = !chips.length;
    $("win-lesson").textContent = real(lesson || "");
    $("win-lesson").hidden = !lesson;
    $("next").textContent = nextLabel;
    $("next").onclick = action || (() => { location.hash = next; });
    $("again").hidden = !again;
    $("extra").hidden = !extra;
    if (extra) {
      $("extra").textContent = extra.label;
      $("extra").onclick = extra.action || (() => { location.hash = extra.to; });
    }
    const walkOn = showWay(id, next, gauge);
    // Erst jubeln die Figuren auf dem Brett, dann kommt das Fenster.
    const board = $("board").getBoundingClientRect();
    const [x, y] = lastLanding ? middle(lastLanding.to).map((n) => n / 100) : [0.5, 0.5];
    const party = Effects.cheer([...$("pieces").children], [board.x + board.width * x, board.y + board.height * y]);
    const here = sameRound();
    pause();
    setTimeout(() => { if (here()) celebrate({ count, rank, hasFace, walkOn }); }, party * (Settings.on("fast") ? 0.6 : 1));
  }

  function celebrate({ count, rank, hasFace, walkOn }) {
    $("win").hidden = false;
    $("next").focus({ preventScroll: true });
    const parts = [...$("win").querySelector("section").children].filter((e) => !e.hidden);
    Effects.cascade(parts.filter((e) => e.tagName !== "BUTTON"), 60);
    Effects.cascade(parts.filter((e) => e.tagName === "BUTTON"), 60); // „Weiter“ ist sofort da
    // Die Zahl zählt mit dem Balken hoch. Bei einem neuen Rang steht erst noch die alte Figur da.
    const number = $("win-chips").querySelector("[data-from]");
    const [from, to] = number ? [Number(number.dataset.from), Number(number.textContent)] : [];
    if (number && Effects.on()) number.textContent = from;
    const fresh = $("win-hero").firstElementChild;
    const title = $("win-title").textContent;
    let old = null;
    if (rank && Effects.on()) {
      old = Object.assign(document.createElement("span"), { className: "old-rank", innerHTML: rank.picture });
      $("win-hero").append(old);
      fresh.style.visibility = "hidden";
      $("win-title").textContent = "Gewonnen!";
    }
    const hero = $("win-hero").querySelector(".tile");
    const ring = $("win-hero").querySelector(".ring-fill");

    // Erst fliegen die Kronen einzeln ein, dann das Konfetti, dann geht es auf dem Weg weiter.
    // Die Knöpfe gehen sofort: Wer es eilig hat, wartet nicht.
    const stillHere = sameRound();
    const later = (ms, action) => setTimeout(() => { if (stillHere() && !$("win").hidden) action(); }, ms);
    const pace = Effects.on() ? (Settings.on("fast") ? 0.65 : 1) : 0;
    const filled = [...$("win-crowns").querySelectorAll("span > span")];
    const starts = (n) => (340 + n * 330) * pace;
    const lands = (n) => starts(n) + (pace ? Effects.CROWN_LANDS : n * 90);
    filled.forEach((crown, n) => {
      Effects.crown(crown, starts(n));
      later(lands(n), () => {
        Sound.play("crown", n);
        if (ring) { ring.style.opacity = 1; ring.style.strokeDashoffset = 3 - (n + 1); }
        if (hero) Effects.animate(hero, [{ transform: "none" }, { transform: "scale(1.05)", offset: 0.35 }, { transform: "none" }], { duration: 260, easing: "ease-out" });
      });
    });
    later(lands(count - 1), () => {
      const box = $(count ? "win-crowns" : "win-title").getBoundingClientRect();
      if (!count) Sound.play("rank");
      Effects.confetti($("confetti"), box.left + box.width / 2, box.top + box.height / 2, [90, 36, 64, 110][count]);
      if (hero && count === 3) $("win-hero").classList.add("shine");
      if (hasFace) Effects.animate(hero.querySelector(".k-body"), [{ transform: "none" }, { transform: "scale(1.07, .88)", offset: 0.18 }, { transform: "translateY(-13%) scale(.96, 1.06)", offset: 0.46 }, { transform: "scale(1.05, .93)", offset: 0.74 }, { transform: "none" }], { duration: 620, easing: EASY });
    });
    later(lands(count - 1) + 330 * pace, () => {
      walkOn(stillHere);
      if (number) Effects.grow(900, (u) => { if (!stillHere()) return false; number.textContent = Math.round(from + (to - from) * u); });
      if (rank && !old) Sound.play("rank");
      if (old) later(820, () => {
        fresh.style.visibility = "";
        Effects.morph(old, fresh);
        later(400, () => {
          old.remove();
          $("win-title").textContent = title;
          Effects.animate($("win-title"), [{ transform: "scale(.8)", opacity: 0 }, { transform: "scale(1.06)", opacity: 1, offset: 0.6 }, { transform: "none" }], { duration: 420, easing: "ease-out" });
          Sound.play("rank");
          const box = $("win-hero").getBoundingClientRect();
          Effects.confetti($("confetti"), box.left + box.width / 2, box.top + box.height / 2, 90);
        });
      });
    });
  }


  // ---------- Figuren ziehen ----------
  // game.grab(feld) wählt die Figur aus und liefert ihren Schlüssel, oder null.
  // Losgelassen wird sie wie ein Tipp auf das Zielfeld. Einfaches Antippen geht weiter.
  let drag = null;          // { from, x, y, element, home }, solange der Finger unten ist
  let ignoreClick = false;  // nach dem Ziehen kommt noch ein Klick, der nicht zählt

  // Welches Feld liegt unter diesem Punkt?
  function squareAt(x, y) {
    const box = $("squares").getBoundingClientRect();
    const column = Math.floor(((x - box.left) / box.width) * boardSize);
    const row = Math.floor(((y - box.top) / box.height) * boardSize);
    if (column < 0 || row < 0 || column >= boardSize || row >= boardSize) return null;
    return row * boardSize + (flipped ? boardSize - 1 - column : column);
  }
  function markOver(square) {
    $("squares").querySelector(".over")?.classList.remove("over");
    if (square !== null) $("squares").querySelector(`[data-square="${square}"]`).classList.add("over");
  }

  // Mit der Tastatur: Pfeiltasten wandern über das Brett, Enter tippt das Feld an.
  $("squares").addEventListener("keydown", (e) => {
    const step = { ArrowUp: -boardSize, ArrowDown: boardSize, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    const all = [...$("squares").children];
    const from = all.indexOf(document.activeElement);
    if (!step || from < 0) return;
    e.preventDefault();
    const to = from + step;
    if (!all[to] || (Math.abs(step) === 1 && Math.floor(to / boardSize) !== Math.floor(from / boardSize))) return;
    all[from].tabIndex = -1;
    all[to].tabIndex = 0;
    all[to].focus();
  });

  $("squares").addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button > 0) return;
    ignoreClick = false;
    const square = e.target.closest("button");
    Journal.touch();
    drag = square && game && $("win").hidden ? { from: Number(square.dataset.square), x: e.clientX, y: e.clientY, touch: e.pointerType === "touch" } : null;
  });
  window.addEventListener("pointermove", (e) => {
    if (!drag || !e.isPrimary) return;
    if (!drag.element) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return; // nur gewackelt
      const key = game?.grab(drag.from);
      if (!key) { drag = null; return; }
      drag.element = piece(key);
      drag.home = drag.element.style.transform;
      drag.element.classList.add("drag");
      drag.element.classList.toggle("touch", drag.touch);
    }
    const box = $("squares").getBoundingClientRect();
    const half = box.width / boardSize / 2;
    drag.moved = `translate(${e.clientX - box.left - half}px, ${e.clientY - box.top - half}px)`;
    drag.element.style.transform = drag.moved;
    markOver(squareAt(e.clientX, e.clientY));
  });
  function drop(e, cancelled) {
    if (!drag || !e.isPrimary) return;
    const { from, element, home } = drag;
    drag = null;
    if (!element) return; // war nur ein Tipp
    ignoreClick = true;
    setTimeout(() => { ignoreClick = false; }, 50);
    markOver(null);
    element.classList.remove("drag", "touch");
    const dragged = element.style.transform;
    const target = cancelled ? null : squareAt(e.clientX, e.clientY);
    element.dataset.picked = "1"; // sie ist schon fast da und muss nur noch einrasten
    if (target !== null && target !== from && element.isConnected) game?.tap(target);
    delete element.dataset.picked;
    if (element.style.transform === dragged) { element.style.transitionDuration = ""; element.style.transform = home; } // kein Zug: zurück aufs alte Feld
  }
  window.addEventListener("pointerup", (e) => drop(e, false));
  window.addEventListener("pointercancel", (e) => drop(e, true));

  $("squares").addEventListener("click", (e) => {
    if (ignoreClick) { ignoreClick = false; return; }
    const square = e.target.closest("button");
    if (square && game && $("win").hidden) game.tap(Number(square.dataset.square));
  });
  $("undo").addEventListener("click", () => game?.undo());
  // "Neu": dieselbe Stellung noch einmal, darum ohne Schieben
  const again = () => { replay = true; game?.restart(); setTimeout(() => { replay = false; }, 60); };
  $("restart").addEventListener("click", again);
  $("again").addEventListener("click", again);
  $("hint").addEventListener("click", () => game?.hint());
  Settings.onChange(() => game?.refresh?.());

  // Gewählte Farbe und Stärke für freie Partien
  const choice = () => ({ side: save.side, power: save.power, elo: save.elo });
  function choose(changes) { Object.assign(save, changes); store(); }

  return { mood, seats, tell, allCrowns: () => save.crowns, crownsOf, choice, choose, setSide, isFlipped: () => flipped, open, close, sameRound, say, squares, pieces, landing, wave, flinch, offerOwn, pointAt, feastOf, arrows, piece, shake, praise, tools, pause, ask, decide, proceed, win };
})();
