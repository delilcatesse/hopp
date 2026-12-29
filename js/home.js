// Die drei Bereiche Heute, Reise und Spielen und der Wechsel zwischen allen Ansichten.
// Die Adresse merkt sich die Ansicht, so funktioniert die Zurück-Taste am Handy.
{
  const AREAS = ["heute", "reise", "spielen", "profil"];
  const PROFILE = ["profil", "muster", "partien"]; // die drei Teile des Profils
  const allLevels = WORLDS.flatMap((w) => w.levels);
  const crowns = (level) => Stage.crownsOf(level.id);
  const sum = (levels) => levels.reduce((total, level) => total + crowns(level), 0);
  const nextLevel = () => allLevels.find((level) => !crowns(level));
  const worldOf = (level) => [...WORLDS, BASICS].find((w) => w.levels.includes(level));
  // Eine Zeile in einer Liste. picture: Kachel links, right: Text oder Zeichen rechts
  const row = ({ picture, name, text, right = "", href, kind = "", label = "" }) => {
    const inside = `${picture}<span><b>${name}</b>${text ? `<small>${text}</small>` : ""}</span><em>${right}</em>${href ? Icons.chev : ""}`;
    return `<li class="${kind}">${href ? `<a href="${href}" ${label && `aria-label="${label}"`}>${inside}</a>` : `<div>${inside}</div>`}</li>`;
  };

  // ---------- Heute ----------
  function todaysSteps() {
    const solved = Progress.roundDone();
    const weak = Math.min(Progress.weakCount(), 3);
    const last = Progress.lastGame();
    const running = Progress.running();
    const mission = Progress.mission();
    const played = Boolean(last && Progress.isToday(last.date));
    const waiting = Boolean(last?.line && !last.review);
    const learn = Progress.lesson();
    // Wer die Regeln erst lernt, bekommt nur das. Alles andere wartet, bis es Sinn ergibt.
    if (learn?.basic) {
      const step = BASICS.levels.indexOf(learn.level);
      const later = { share: 0, closed: true, text: "Kommt nach den Grundlagen" };
      return [
        { name: "Grundlagen", picture: Icons.tile("green", "spark"), share: Math.max(0.05, step / BASICS.levels.length), href: `#${learn.level.id}`, title: learn.level.name, go: step ? "Weiter" : "Los geht's", text: `Schritt ${step + 1} von ${BASICS.levels.length}` },
        { ...later, name: "Tagesrunde", picture: Icons.tile("orange", "puzzle") },
        { ...later, name: "Partie gegen Knurr", picture: Icons.tile("blue", "rook") },
      ];
    }
    const learned = Progress.learnedToday();
    const at = learn && !learned && Progress.lessonAt(learn.level.id);
    const lessonWorld = learn && worldOf(learn.level);
    const measuring = Progress.running("messen");
    const measure = !running && (measuring || (Journal.measuring() && Progress.measureLeft() > 0));
    return [
      { name: "Tagesrunde", picture: Icons.tile("orange", "puzzle"), share: solved / 6, href: "#runde", done: Progress.doneToday() && !solved, go: solved ? "Tagesrunde weitermachen" : "Tagesrunde starten",
        text: solved ? `${solved} von 6 geschafft` : Progress.doneToday() ? "6 Aufgaben geschafft" : weak ? `6 Aufgaben, ${weak} zum Wiederholen` : "6 gemischte Aufgaben" },
      ...(learn || learned ? [{ name: learn?.kind === "refresh" && !learned ? "Auffrischen" : "Lernen", picture: Icons.tile("green", "spark"), share: at ? 0.4 : 0, done: learned, href: learn ? `#${learn.level.id}` : "#reise",
        title: at && learn.level.name, go: at ? "Level weitermachen" : learn?.kind === "refresh" ? "Auffrischen" : "Level starten",
        text: learned ? "Heute etwas gelernt" : at ? `Weiter bei „${whereAt(at)}“` : `${learn.level.name} · ${lessonWorld.title}` }] : []),
      measure ? { name: "Messpartie", picture: Icons.tile("blue", "chart"), share: measuring ? Math.min(0.9, 0.1 + measuring.moves / 40) : 0, done: played && !measuring, href: "#messen",
        title: measuring && "Deine Messpartie läuft", go: measuring ? "Messpartie weiterspielen" : "Messpartie spielen",
        text: measuring ? `Weiter bei Zug ${measuring.moves + 1}` : `Ohne Hilfe, noch ${Progress.measureLeft()} diese Woche` }
      : { name: "Partie gegen Knurr", picture: Icons.tile("blue", "rook"), share: running ? Math.min(0.9, 0.1 + running.moves / 40) : 0, href: running ? `#${running.id}` : "#spielen", done: played && !running, title: running && "Deine Partie läuft", go: running ? "Partie weiterspielen" : "Partie spielen",
        text: running ? `Weiter bei Zug ${running.moves + 1}` : mission.done ? "Auftrag geschafft" : `Auftrag: ${mission.short}` },
      { name: "Rückblick", picture: Icons.tile("purple", "again"), share: 0, badge: waiting, href: "#rueckblick", done: played && !waiting, closed: !waiting && !played, go: "Rückblick ansehen",
        text: waiting ? "Deine letzte Partie wartet" : played ? "Aus Fehlern gelernt" : "Kommt nach deiner Partie" },
    ];
  }
  const whereAt = ({ round }) => ({ show: "Zeigen", ask: "Üben", alone: "Allein" })[round] || ["Zeigen", "Üben", "Allein"][round];
  // Ein Ring mit einem Abschnitt pro Schritt. Was seit dem letzten Blick dazugekommen ist, läuft sichtbar hinein.
  let ringBefore = null; // { day, parts: { Name des Schritts: Anteil } }
  function drawRing(steps) {
    const part = 100 / steps.length;
    const length = part - 6; // der ganze Ring ist 100 lang
    const arcs = steps.map(({ done, share }, i) => {
      const arc = (kind, long) => `<circle class="${kind}" cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="${long} 100" transform="rotate(${-90 + (i * part + 3) * 3.6} 60 60)"/>`;
      return arc("track", length) + (done || share ? arc(`part-${i + 1}`, length * (done ? 1 : share)) : "");
    }).join("");
    const day = new Date().toDateString();
    const parts = Object.fromEntries(steps.map((s) => [s.name, s.done ? 1 : s.share]));
    const old = ringBefore?.day === day ? ringBefore.parts : null;
    ringBefore = { day, parts };
    $("ring").innerHTML = `<svg viewBox="0 0 120 120" role="img" aria-label="${steps.filter((s) => s.done).length} von ${steps.length} Schritten geschafft">${arcs}</svg>
      <span class="on-light">${Pieces.chess("b", "n")}</span><span class="on-dark">${Pieces.chess("w", "n")}</span>`;
    if (old) fillRing(steps, old, length);
  }
  function fillRing(steps, old, length) {
    const grown = steps.map((s, i) => ({ s, i, from: old[s.name] || 0, to: s.done ? 1 : s.share })).filter((g) => g.to > g.from + 0.01);
    if (!grown.length || !Effects.on()) return;
    grown.forEach(({ s, i, from, to }, n) => {
      const arc = $("ring").querySelector(`.part-${i + 1}`);
      const put = (u) => { arc.setAttribute("stroke-dasharray", `${length * (from + (to - from) * u)} 100`); arc.style.opacity = from + u > 0.02 ? 1 : 0; };
      put(0);
      let rung = false;
      Effects.grow(850, (u) => {
        if (!arc.isConnected) return false;
        put(u);
        if (u < 0.97 || rung) return true;
        rung = true;
        if (s.done && !$("heute").hidden) Sound.play("crown", Math.min(2, steps.filter((x) => x.done).length - 1));
        if (n === grown.length - 1 && steps.every((x) => x.done)) dayDone();
        return true;
      }, 420 + n * 500);
    });
  }
  // Alle Schritte für heute geschafft: Der Springer hüpft, der Tag in der Woche leuchtet auf.
  function dayDone() {
    if ($("heute").hidden) return;
    for (const horse of $("ring").querySelectorAll("span svg")) Effects.gesture(horse, "n", 1.3);
    $("ring").classList.add("full");
    $("week").querySelector(".is-today")?.classList.add("full");
    setTimeout(() => { if (!$("heute").hidden) Sound.play("rank"); }, 260);
  }
  function showToday() {
    const next = nextLevel();
    // Der Weg für heute: wiederholen, lernen, spielen, zurückschauen. Der große Knopf führt zum nächsten Schritt.
    const steps = todaysSteps();
    const first = Progress.lesson();
    const isNew = !first?.basic && !sum(allLevels) && !Progress.lastGame() && !Progress.running() && !(first && Progress.lessonAt(first.level.id));
    const open = steps.filter((s) => !s.done && !s.closed);
    const now = isNew ? null : open.find((s) => s.share) || open[0]; // Angefangenes geht vor
    $("ring").classList.remove("full");
    drawRing(steps);
    $("now-label").textContent = new Date().toLocaleDateString("de", { weekday: "long", day: "numeric", month: "long" });
    $("now-name").textContent = now ? now.title || now.name : isNew ? "Schön, dass du da bist" : "Für heute geschafft!";
    $("now-text").textContent = now ? now.text : next ? `${isNew ? "Erstes Level" : "Wenn du magst"}: ${next.name}` : "Zeig Knurr, was du kannst";
    $("home-next").textContent = now ? now.go : isNew ? "Loslegen" : next ? "Weiterlernen" : "Partie spielen";
    $("home-next").href = now ? now.href : next ? `#${next.id}` : "#spielen";
    $("steps").innerHTML = steps.map((s) => row({
      ...s, href: s.closed ? "" : s.href, kind: s.done ? "done" : s.closed ? "closed" : s === now ? "now" : "",
      right: s.done ? Icons.line("check").replace("aria-hidden=\"true\"", 'role="img" aria-label="Geschafft"') : s.badge ? '<strong aria-label="1 neu">1</strong>' : "",
    })).join("");
    $("week").querySelector("ol").innerHTML = Progress.week().map(({ done: played, isToday }, i) =>
      `<li class="${played ? "on" : ""} ${isToday ? "is-today" : ""}" aria-label="${["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"][i]}: ${played ? "gespielt" : "noch nicht gespielt"}">${"MDMDFSS"[i]}</li>`).join("");
  }

  // ---------- Profil ----------
  function showProfile() {
    const list = Progress.areas();
    const ready = list.filter((a) => !a.missing);
    const weakest = ready.filter((a) => a.world).sort((a, b) => a.skill - b.skill)[0];
    $("stand-text").innerHTML = ready.length < 2 ? "Nach ein paar Aufgaben siehst du hier, was schon sitzt."
      : `Übe am besten: <b>${weakest.name}</b>`;
    const { elo, games, history, rank, next, share, won, solved } = Progress.profile();
    $("rank").innerHTML = `<div class="avatar">${Pieces.chess("w", rank.piece)}</div><div><h2>${rank.name}</h2><p>Dein Rang</p></div>
      <div id="elo"><b>${elo}</b><p>${games ? "Stärke" : "geschätzt"}</p></div>
      <span class="bar"><span style="width:${share * 100}%"></span></span>
      <p id="next-rank">${next ? `<b>${next.name} ab ${next.elo}.</b> ${next.means}` : "Höchster Rang erreicht. Stark!"}</p>`;
    const line = sparkline(history.slice(-20));
    $("numbers").innerHTML = (line ? row({ picture: Icons.tile("purple", "chart"), name: "Verlauf", right: line }) : "")
      + row({ picture: Icons.tile("blue", "rook"), name: "Partien", right: Math.max(games, Progress.games().length), href: "#partien" })
      + row({ picture: Icons.tile("green", "trophy"), name: "Siege", right: won })
      + row({ picture: Icons.tile("orange", "puzzle"), name: "Aufgaben", right: solved });
    $("areas").innerHTML = list.map((area) => {
      const word = area.missing ? "" : area.skill < 650 ? "wackelt noch" : area.skill < 850 ? "wird besser" : area.skill < 1050 ? "sitzt gut" : "richtig stark";
      const change = area.missing || Math.abs(area.change) < 10 ? "" : `<i class="${area.change > 0 ? "up" : "down"}">${area.change > 0 ? "+" : "−"}${Math.abs(area.change)}</i>`;
      const info = area.count === 0 ? "noch offen" : area.missing ? `noch ${area.missing} üben` : `${word}${change}`;
      const fill = area.missing ? 0 : Math.max(6, Math.min(100, (area.skill - 300) / 10));
      const inside = `<span><b>${area.name}</b><small>${info}</small></span><span class="bar"><span style="width:${fill}%"></span></span>${area.world ? Icons.chev : ""}`;
      return `<li class="${area === weakest && ready.length > 1 ? "weakest" : ""}">${area.world ? `<button data-world="${area.world}">${inside}</button>` : `<div>${inside}</div>`}</li>`;
    }).join("");
  }
  // ---------- Muster und Partien ----------
  function showPatterns() {
    const { missing, games, cards } = Patterns.find(Progress.games());
    $("patterns-text").textContent = missing ? `Noch ${missing} ${missing === 1 ? "Partie" : "Partien"} gegen Knurr, dann siehst du hier, welche Fehler dir oft passieren.` : `Aus deinen letzten ${games} Partien`;
    if (missing) { $("patterns").innerHTML = '<li class="empty"><a href="#spielen">Partie spielen</a></li>'; return; }
    $("patterns").innerHTML = cards.map(({ title, text, bars, to, help }) => `<li><b>${title}</b><p>${text}</p>
      ${bars ? `<div class="bars">${bars.map((b) => `<span>${b.name}</span><span class="bar"><span style="width:${Math.max(b.count ? 3 : 0, b.share * 100)}%"></span></span><span>${b.count}</span>`).join("")}</div>` : ""}
      ${to ? `<a href="#${to}">Üben: ${help}</a>` : ""}</li>`).join("");
  }
  const RESULTS = { won: "Gewonnen", lost: "Verloren", draw: "Unentschieden" };
  const gameRow = (g) => {
    const errors = g.summary?.mistakes.length;
    const day = new Date(g.date).toLocaleDateString("de", { day: "numeric", month: "short" });
    return row({
      picture: `<i class="result ${g.result}"></i>`, name: RESULTS[g.result], href: `#rueckblick-${g.date}`,
      text: `${g.title} · ${g.side === "b" ? "Schwarz" : "Weiß"} · ${g.moves} Züge`,
      right: `${day}${g.summary && !g.summary.broken ? `<small>${errors} Fehler</small>` : ""}`,
    });
  };
  const newestFirst = () => [...Progress.games()].reverse();
  function showGames() {
    const all = newestFirst();
    $("game-count").textContent = all.length ? "Tippe eine Partie an, um sie dir noch mal anzusehen." : "Noch keine Partie gespielt.";
    $("game-list").innerHTML = all.map(gameRow).join("");
    $("copy-games").hidden = !all.length;
  }
  // Wertet neue Partien aus, solange das Profil offen ist.
  let catching = false;
  async function catchUp() {
    if (catching) return;
    catching = true;
    const here = () => !$("home-screen").hidden && !$("profil").hidden;
    await Review.catchUp(here, (open) => {
      if (!here()) return;
      showPatterns();
      showGames();
      if (open) $("patterns-text").textContent = `Ich sehe mir gerade ${open === 1 ? "eine Partie" : `${open} Partien`} von dir an ...`;
    });
    catching = false;
  }
  // Alle Partien als PGN, das jedes Schachprogramm versteht. Innen ist der Spieler immer Weiß.
  function allAsPgn() {
    return Progress.games().map((g) => {
      const black = g.side === "b";
      const fen = black ? mirrorFen(g.fen) : g.fen;
      const line = black ? g.line.map(mirrorText) : g.line;
      const result = g.result === "draw" ? "1/2-1/2" : (g.result === "won") !== black ? "1-0" : "0-1";
      const first = fen.split(" ")[1] === "b" ? 1 : 0;
      const text = line.map((san, i) => ((i + first) % 2 ? (i ? san : `1... ${san}`) : `${(i + first) / 2 + 1}. ${san}`)).join(" ");
      const start = fen.startsWith("rnbqkbnr/pppppppp/8/8/8/8") ? "" : `[SetUp "1"]\n[FEN "${fen}"]\n`;
      return `[Event "${g.title}"]\n[Date "${new Date(g.date).toISOString().slice(0, 10).replaceAll("-", ".")}"]\n[White "${black ? "Knurr" : "Ich"}"]\n[Black "${black ? "Ich" : "Knurr"}"]\n[Result "${result}"]\n${start}\n${text} ${result}`;
    }).join("\n\n");
  }

  $("areas").addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (!button) return;
    location.hash = `welt-${button.dataset.world}`;
  });

  // Fortschritt sichern und auf einem anderen Gerät laden
  function showCopy(title, info, text, canLoad) {
    $("backup-title").textContent = title;
    $("backup-info").textContent = info;
    $("backup-text").value = text;
    $("backup-load").hidden = !canLoad;
    $("backup").showModal();
  }
  $("save-progress").addEventListener("click", () => showCopy("Fortschritt sichern", "Kopiere diesen Text und heb ihn auf, zum Beispiel in deinen Notizen. Auf einem anderen Gerät fügst du ihn hier ein.", Progress.backup(), true));
  $("copy-games").addEventListener("click", () => showCopy("Partien kopieren", "Das ist PGN. Jedes Schachprogramm kann diese Partien öffnen, zum Beispiel die Analyse bei Lichess.", allAsPgn(), false));
  $("backup-copy").addEventListener("click", async () => {
    $("backup-text").select();
    let copied = false;
    try { await navigator.clipboard.writeText($("backup-text").value); copied = true; } catch { copied = document.execCommand("copy"); }
    $("backup-info").textContent = copied ? "Kopiert! Jetzt kannst du den Text woanders einfügen." : "Halte den Text gedrückt und wähle „Kopieren“.";
  });
  $("backup-load").addEventListener("click", async () => {
    const found = Progress.readBackup($("backup-text").value);
    if (!found) { $("backup-info").textContent = "Das ist keine gültige Sicherung. Hast du den ganzen Text eingefügt?"; return; }
    if (await Stage.ask({ title: "Sicherung laden?", text: `Dein Fortschritt hier (Stärke ${Progress.rating().elo}) wird durch die Sicherung (Stärke ${found.elo}) ersetzt.`, yes: "Ersetzen", no: "Behalten" })) found.load();
  });
  // Das Lerntagebuch: einschalten, ansehen, kopieren oder als Datei sichern
  const EMBEDDED = window.self !== window.top; // in der Claude-App sind Downloads gesperrt, dort geht nur Kopieren
  function showJournal() {
    const since = Journal.since();
    const count = Journal.count();
    $("journal-info").textContent = since ? `Die App schreibt automatisch mit, was du spielst und übst. Seit ${since.slice(0, 10).split("-").reverse().join(".")} sind es ${count} ${count === 1 ? "Eintrag" : "Einträge"}. Alles bleibt auf diesem Gerät, bis du es selbst kopierst.`
      : "Die App schreibt automatisch mit, was du spielst und übst. Nach deiner ersten Aufgabe steht hier etwas. Alles bleibt auf diesem Gerät, bis du es selbst kopierst.";
    $("journal-on").textContent = Journal.measuring() ? "Messpartien ausschalten" : "Messpartien einschalten";
    $("journal-copy").hidden = $("journal-text").hidden = !Journal.since();
    $("journal-file").hidden = !Journal.since() || EMBEDDED;
    $("journal-text").value = Journal.since() ? Journal.text() : "";
    $("journal-row").querySelector("em").textContent = count || "";
  }
  $("journal-row").addEventListener("click", () => { showJournal(); $("journal").showModal(); });
  $("journal-on").addEventListener("click", () => { Journal.setMeasuring(!Journal.measuring()); showJournal(); });
  $("journal-copy").addEventListener("click", async () => {
    $("journal-text").select();
    let copied = false;
    try { await navigator.clipboard.writeText($("journal-text").value); copied = true; } catch { copied = document.execCommand("copy"); }
    $("journal-info").textContent = copied ? "Kopiert! Füg den Text jetzt im Chat mit Claude ein." : "Halte den Text gedrückt und wähle „Kopieren“.";
  });
  $("journal-file").addEventListener("click", () => {
    const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([Journal.text()], { type: "text/plain" })), download: `schach-tagebuch-${new Date().toLocaleDateString("sv")}.txt` });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  });
  window.addEventListener("hashchange", () => { if ($("journal").open) $("journal").close(); if ($("backup").open) $("backup").close(); });

  // ---------- Reise ----------
  // Ein gemalter Weg pro Welt, zum Wischen. Jedes Level ist eine Station darauf.
  let page = 0;           // welche Welt
  let chosen = null;      // ausgewähltes Level
  let played = null;      // zuletzt geöffnetes Level und seine Kronen davor
  const shownNext = {};   // pro Welt: Station, auf der die Figur zuletzt stand. Von dort läuft sie los.
  const nextStation = (world) => world.levels.findIndex((l) => !crowns(l));
  const inner = (svg) => svg.replace(/^<svg[^>]*>|<\/svg>$/g, "");
  const count = (levels) => `${sum(levels)}/${levels.length * 3}`;

  function drawStop(world, level, i) {
    const [x, y] = Scenes[WORLDS.indexOf(world)].path[i];
    const won = crowns(level);
    const isNext = level === (world.levels.find((l) => !crowns(l)));
    const isHome = i === world.levels.length - 1 && world.levels.every(crowns); // alles geschafft: Die Figur bleibt am Ziel
    const medals = Array.from({ length: won }, (_, c) => `<g class="medal" style="--n:${c}"><g transform="translate(${x - won * 7.500 + c * 15} ${y + 17}) scale(.15)">${inner(Pieces.crown(true))}</g></g>`).join("");
    const [piece, shade] = Icons.whoIs(world);
    // Der Springer schaut dorthin, wo es weitergeht.
    const ahead = Scenes[WORLDS.indexOf(world)].path[i + 1]?.[0] > x;
    const guide = `<g class="walker" data-piece="${piece}" data-color="${shade}"><ellipse class="ground" cx="${x}" cy="${y - 21}" rx="17" ry="5"/><g class="pose" ${piece === "n" && ahead ? `transform="translate(${2 * x}) scale(-1 1)"` : ""}><g class="gesture"><svg class="me face day" x="${x - 27}" y="${y - 73}" width="54" height="54" viewBox="4 4 92 92">${Faces.walker([piece, shade])}</svg></g></g></g>`;
    const isFresh = played?.level === level && won > played.before; // gerade geschafft: leuchtet einmal grün
    const tick = isFresh ? `<g class="tick"><circle cx="${x + 17}" cy="${y - 17}" r="10"/><path d="M${x + 12.500} ${y - 17}l3.200 3.200 6-6.400"/></g>` : "";
    return `<g class="stop ${isNext ? "next" : ""} ${isHome ? "home" : ""} ${isFresh ? "fresh" : ""}" role="button" tabindex="0" data-level="${level.id}" aria-label="${i + 1}: ${level.name}, ${won} von 3 Kronen" aria-pressed="${level === chosen}">
      <ellipse cx="${x}" cy="${y + 13}" rx="26" ry="15" fill="url(#m-shadow)"/><circle class="ring" cx="${x}" cy="${y}" r="27"/><circle class="disc" cx="${x}" cy="${y}" r="21"/>
      <text x="${x}" y="${y + 6.500}">${i + 1}</text>${medals}${tick}${isNext || isHome ? guide : ""}</g>`;
  }

  function drawPages() {
    onward = null;
    const mode = Theme.mode();
    $("pages").innerHTML = WORLDS.map((world, w) => `<div class="page" style="background:${Scenes[w].ground(mode)}" ${w === page ? "" : "inert"}>
      <svg class="back" viewBox="0 0 390 770" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${Scenes[w].draw(mode).back}</svg>
      <svg viewBox="0 0 390 770" preserveAspectRatio="xMidYMax slice">${Scenes[w].draw(mode).front}<path class="trace" d="${Scenes[w].route}" stroke-dasharray="0 9999"/>${world.levels.map((level, i) => drawStop(world, level, i)).join("")}<path class="route" d="${Scenes[w].route}" fill="none"/></svg></div>`).join("");
    played = null;
    showPlace();
    scrollToPage(page, "instant");
    showStop();
    if (Stage.feastOf(WORLDS[page].id)) feast();
    else walkOn();
  }
  // Ist seit dem letzten Besuch etwas dazugekommen, läuft die Figur den Weg bis zur neuen Station.
  function walkOn() {
    const world = WORLDS[page];
    const [from, to] = [shownNext[world.id], nextStation(world)];
    shownNext[world.id] = to;
    if (from === undefined || from < 0 || to <= from || !Effects.on()) return;
    const sheet = $("pages").children[page];
    const stop = sheet.querySelector(".stop.next");
    stop.classList.add("coming");
    const seen = () => onPath() && stop.isConnected;
    const walker = stop.querySelector(".walker");
    const { piece, color } = walker.dataset;
    const trace = sheet.querySelector(".trace");
    trace.style.stroke = `url(#k-${color})`;
    Effects.walk({
      route: sheet.querySelector(".route"), trace, walker, piece, pose: walker.querySelector(".pose"), shadow: walker.querySelector(".ground"),
      from: Scenes[page].path[from], to: Scenes[page].path[to],
      onStep() { if (seen()) Sound.play("step"); },
      onArrive() {
        stop.classList.remove("coming");
        stop.classList.add("reached");
        if (!seen()) return;
        Sound.play("move", piece);
        Effects.ripple(stop, Scenes[page].path[to], "#fff");
        greet(walker);
        Effects.cascade([$("sheet-name"), $("sheet-crowns")], 0);
      },
    });
  }
  // ---------- Ein ganzer Ort ist geschafft ----------
  // Der Weg wird von unten nach oben golden, die Figur jubelt, über dem Wahrzeichen steigt ein Feuerwerk auf.
  // Alles läuft nebenher: Wer weiterwischt oder etwas antippt, wartet nicht.
  let onward = null; // Nummer des nächsten offenen Orts, solange er auf der Karte unten angeboten wird
  function feast() {
    const world = WORLDS[page];
    const open = WORLDS.findIndex((w, i) => i > page && !w.levels.every(crowns));
    const next = open >= 0 ? open : WORLDS.findIndex((w) => !w.levels.every(crowns));
    onward = next >= 0 ? next : null;
    shownNext[world.id] = -1;
    showPlace();
    if (!Effects.on()) { Sound.play("rank"); return; }
    const sheet = $("pages").children[page], here = page;
    const seen = () => onPath() && page === here && sheet.isConnected;
    const trace = sheet.querySelector(".trace"), route = sheet.querySelector(".route");
    const { path, top } = Scenes[page];
    const total = Effects.along(route, path.at(-1)), whole = route.getTotalLength();
    const waiting = path.map((p, i) => ({ at: Effects.along(route, p), stop: sheet.querySelectorAll(".stop")[i], p }));
    trace.classList.add("gold");
    Effects.grow(1900, (u) => {
      if (!seen()) { trace.remove(); return false; }
      trace.setAttribute("stroke-dasharray", `0 0 ${Math.max(0.01, total * u)} ${whole}`);
      while (waiting.length && waiting[0].at <= total * u + 1) {
        const { stop, p } = waiting.shift();
        stop.classList.add("reached");
        Effects.ripple(stop, p, "#ffc53d");
        Sound.play("step");
      }
      return true;
    }, 500);
    setTimeout(() => {
      if (!seen()) return;
      Sound.play("rank");
      greet(sheet.querySelector(".stop.home .walker"));
      const box = $("sparks").getBoundingClientRect(), art = sheet.querySelector(".route").getScreenCTM();
      const [x, y] = [top[0] * art.a + art.e - box.x, top[1] * art.d + art.f - box.y];
      const free = $("story").getClientRects().length ? $("story").getBoundingClientRect().bottom - box.y + 26 : 90; // nicht hinter der Karte
      Effects.fireworks($("sparks"), [[0, 0], [-95, 34], [60, 26], [-40, -8], [95, 60], [-120, 76], [0, 14]].map(([dx, dy]) => [Math.min(box.width - 46, Math.max(46, x + dx)), Math.max(free, y + dy)]));
      Effects.cascade([$("story")], 0);
    }, 2150);
    setTimeout(() => { if (seen()) greet(sheet.querySelector(".stop.home .walker")); }, 4000);
  }
  $("sheet-go").addEventListener("click", (e) => {
    if (onward === null) return;
    e.preventDefault();
    turn(onward);
  });
  // Die Figur freut sich kurz: bei der Ankunft und wenn man sie antippt
  function greet(walker, amount = 1) {
    const { piece, color } = walker.dataset;
    const me = walker.querySelector(".me");
    Effects.gesture(walker.querySelector(".gesture"), piece, amount);
    me.innerHTML = Faces.walker([piece, color], "freut");
    setTimeout(() => { if (me.isConnected) me.innerHTML = Faces.walker([piece, color]); }, 1500);
  }
  // Zwischendurch rührt sie sich ein wenig, damit der Weg lebt.
  setInterval(() => {
    const walker = onPath() && !document.hidden && $("pages").children[page]?.querySelector(":is(.stop.next:not(.coming), .stop.home) .walker");
    if (walker) Effects.gesture(walker.querySelector(".gesture"), walker.dataset.piece, 0.45);
  }, 5200);
  // Quer gehalten ist der Weg höher als der Bildschirm: zur gewählten Station rollen.
  function showStop() {
    const sheet = $("pages").children[page];
    if (sheet.scrollHeight <= sheet.clientHeight + 1) return;
    const stop = sheet.querySelector(`[data-level="${chosen.id}"] .disc`).getBoundingClientRect();
    sheet.scrollTop += stop.top - sheet.getBoundingClientRect().top - sheet.clientHeight * 0.4;
  }
  // Alles, was über der Landschaft schwebt
  function showPlace() {
    const world = WORLDS[page];
    const finished = world.levels.every(crowns);
    $("place").querySelector("h1").textContent = Scenes[page].place;
    $("place").querySelector("p").textContent = `${world.title} · ${count(world.levels)}`;
    $("story").innerHTML = `${Icons.person(Icons.whoIs(world), finished ? "freut" : "ruhig")}<span>${finished ? world.ending : world.story}</span>`;
    $("dots").innerHTML = WORLDS.map((w, i) => `<button data-page="${i}" aria-label="${Scenes[i].place}" ${i === page ? 'aria-current="true"' : ""}></button>`).join("");
    if (onward !== null) {
      $("sheet-name").textContent = `Als Nächstes: ${Scenes[onward].place}`;
      $("sheet-crowns").innerHTML = "";
      $("sheet-go").textContent = "Weiter";
      $("sheet-go").href = `#welt-${WORLDS[onward].id}`;
      return;
    }
    $("sheet-name").textContent = chosen.name;
    $("sheet-crowns").innerHTML = Pieces.crowns(crowns(chosen));
    $("sheet-go").textContent = Progress.lessonAt(chosen.id) ? "Weiter" : crowns(chosen) ? "Noch mal" : "Los!";
    $("sheet-go").href = `#${chosen.id}`;
  }

  const firstOpen = (world) => world.levels.find((level) => !crowns(level)) || world.levels[0];
  // Stellt den Weg auf ein Level ein. Ist es geschafft, geht es mit dem nächsten offenen weiter.
  function focusOn(world) {
    page = WORLDS.indexOf(world);
    if (!world.levels.includes(chosen) || crowns(chosen)) chosen = firstOpen(world);
  }
  function scrollToPage(to, behavior) {
    const target = $("pages").children[to];
    if (target) $("pages").scrollTo({ left: target.offsetLeft, behavior });
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const turn = (to) => scrollToPage(to, reduced.matches ? "instant" : "smooth");
  const onPath = () => !$("home-screen").hidden && !$("reise").hidden;

  // Beim Wischen wechseln Titel und Geschichte, sobald die neue Welt überwiegt.
  $("pages").addEventListener("scroll", () => {
    if (!onPath() || !$("pages").clientWidth) return;
    const now = Math.round($("pages").scrollLeft / $("pages").clientWidth);
    if (now === page || !WORLDS[now]) return;
    onward = null;
    Effects.stopFireworks($("sparks"));
    $("pages").children[page].inert = true;
    $("pages").children[now].inert = false;
    focusOn(WORLDS[now]);
    markStop();
    showStop();
    showPlace();
    history.replaceState(null, "", `#welt-${WORLDS[now].id}`);
  });
  function markStop() {
    for (const stop of $("pages").querySelectorAll(".stop")) stop.setAttribute("aria-pressed", stop.dataset.level === chosen.id);
  }
  function pick(e) {
    const stop = e.target.closest(".stop");
    if (!stop) return;
    const walker = e.target.closest(".walker");
    if (walker) { greet(walker); Sound.play("step"); }
    chosen = allLevels.find((level) => level.id === stop.dataset.level);
    onward = null;
    markStop();
    showPlace();
  }
  $("pages").addEventListener("click", pick);
  $("pages").addEventListener("keydown", (e) => {
    if ((e.key !== "Enter" && e.key !== " ") || !e.target.closest(".stop")) return;
    e.preventDefault();
    pick(e);
    $("sheet-go").focus();
  });
  $("dots").addEventListener("click", (e) => { if (e.target.dataset.page) turn(Number(e.target.dataset.page)); });
  window.addEventListener("keydown", (e) => {
    if (!onPath() || $("settings").open) return;
    if (e.key === "ArrowLeft") turn(page - 1);
    if (e.key === "ArrowRight") turn(page + 1);
  });
  window.addEventListener("resize", () => { if (onPath()) scrollToPage(page, "instant"); });
  Theme.onChange(() => { if (onPath()) drawPages(); });

  // ---------- Übersicht der Welten ----------
  // Die Grundlagen stehen für sich und zeigen ihre Level als Liste. Sie öffnen sich nacheinander.
  const isOpen = (level) => { const i = BASICS.levels.indexOf(level); return i === 0 || crowns(level) > 0 || crowns(BASICS.levels[i - 1]) > 0; };
  const worldRow = (world, place) => row({
    picture: Icons.tile(...world.tile), name: world.title, text: `${place}${world.levels.length} Level`, href: world === BASICS ? "#turm" : `#welt-${world.id}`,
    right: sum(world.levels) ? count(world.levels) : "Neu",
  });
  function showWorlds() {
    $("total").innerHTML = `${Icons.fill("crown")}${sum(allLevels)}`;
    $("total").setAttribute("aria-label", `${sum(allLevels)} von ${allLevels.length * 3} Kronen`);
    $("worlds").innerHTML = WORLDS.map((world, i) => worldRow(world, `${Scenes[i].place} · `)).join("");
    $("newbie").innerHTML = worldRow(BASICS, "");
  }
  function showBasics() {
    const { levels, tile, title, about } = BASICS;
    const next = levels.find((level) => !crowns(level));
    $("world-total").innerHTML = `${Icons.fill("crown")}${count(levels)}`;
    $("world-head").innerHTML = `${Icons.tile(...tile)}<h1>${title}</h1><p>${about}</p>`;
    $("levels").innerHTML = levels.map((level, i) => row({
      picture: `<i class="number">${i + 1}</i>`, name: level.name, href: isOpen(level) ? `#${level.id}` : "",
      kind: level === next ? "now" : !isOpen(level) ? "closed" : "", label: `${i + 1}: ${level.name}, ${crowns(level)} von 3 Kronen`,
      right: !isOpen(level) ? Icons.fill("lock") : crowns(level) ? Pieces.crowns(crowns(level)) : "",
    })).join("");
  }

  // ---------- Spielen ----------
  const LIKE = { locker: "leichter als du", passend: "genau wie du", fordernd: "stärker als du", frei: "selbst eingestellt" };
  const POWERS = FREE_GAME.play.starts;
  // Nach zwei gleichen Ergebnissen gegen "Passend" macht Knurr einen Vorschlag.
  function advice(power) {
    const [a, b] = Progress.games().filter((g) => g.free && !g.measure).slice(-2);
    if (power !== "passend" || !b || !a.title.startsWith("Passend") || !b.title.startsWith("Passend") || a.result !== b.result) return "";
    return { won: "Zweimal gewonnen! Trau dich mal an „Fordernd“.", lost: "Lust auf eine Runde „Locker“, um Neues zu probieren?" }[a.result] || "";
  }
  // Umschalter mit gleitender Markierung
  function press(box, value) {
    const buttons = [...box.querySelectorAll("button")];
    if (!box.querySelector(".thumb")) box.insertAdjacentHTML("afterbegin", '<i class="thumb"></i>');
    box.style.setProperty("--count", buttons.length);
    box.style.setProperty("--at", buttons.findIndex((b) => b.dataset.value === value));
    for (const button of buttons) button.setAttribute("aria-pressed", button.dataset.value === value);
  }
  const powerIndex = () => Math.max(0, POWERS.findIndex((start) => start.level === Stage.choice().power));
  $("side").children[0].innerHTML = `${Pieces.chess("w", "p")}Weiß`;
  $("side").children[1].innerHTML = `${Pieces.chess("b", "p")}Schwarz`;
  $("side").children[2].innerHTML = `<span class="split">${Pieces.chess("w", "p")}${Pieces.chess("b", "p")}</span>Zufall`;
  $("strength").innerHTML = ["locker", "passend", "fordernd", "frei"].map((id) => `<button data-value="${id}">${POWERS.find((start) => start.level === id).name}</button>`).join("");
  Object.assign($("elo-slider"), { min: Engine.LOWEST, max: Engine.HIGHEST, step: 50 });

  // Kleine Verlaufslinie der eigenen Stärke
  function sparkline(values) {
    if (values.length < 2) return "";
    const low = Math.min(...values), high = Math.max(...values, low + 40);
    const points = values.map((v, i) => `${(i / (values.length - 1)) * 92 + 4},${26 - ((v - low) / (high - low)) * 20}`);
    const [x, y] = points.at(-1).split(",");
    return `<svg class="spark" viewBox="0 0 100 32" aria-hidden="true"><polyline points="${points.join(" ")}"/><circle cx="${x}" cy="${y}" r="3.5"/></svg>`;
  }

  function showPlay() {
    const { side, power, elo: wanted } = Stage.choice();
    const { elo } = Progress.profile();
    // Bei Zufall steht Knurr schräg geteilt da: Er kann beide Farben bekommen.
    const mood = { locker: "ruht", passend: "ruhig", fordernd: "sauer", frei: "denkt" }[power];
    if ($("knurr").children.length !== (side === "?" ? 2 : 1)) $("knurr").innerHTML = side === "?" ? "<span></span><span></span>" : "<span></span>";
    (side === "?" ? ["w", "b"] : [side === "b" ? "w" : "b"]).forEach((color, i) => Faces.show($("knurr").children[i], ["knurr", color], mood));
    $("knurr").classList.toggle("split", side === "?");
    $("says").innerHTML = `<b>Gegen Knurr</b><small>${advice(power) || `Stärke ${Engine.eloFor(power, elo, wanted)}, ${LIKE[power]}`}</small>`;
    $("elo-choice").hidden = power !== "frei";
    $("elo-slider").value = wanted;
    press($("strength"), power);
    press($("side"), side);
    const mission = Progress.mission();
    $("goal").innerHTML = `${mission.done ? Icons.line("check") : Icons.fill("flag")}<span>${mission.done ? "Auftrag für heute geschafft" : `Auftrag: ${mission.text}`}</span>`;
    // Läuft noch eine Partie, steht sie ganz oben, und "Neue Partie" ist nur noch der zweite Knopf.
    const current = Progress.running();
    $("resume-game").hidden = !current;
    if (current) {
      Faces.show($("resume-face"), ["knurr", current.id === FREE_GAME_BLACK.id ? "w" : "b"], "denkt");
      $("resume-text").textContent = `Zug ${current.moves + 1} gegen Knurr`;
    }
    $("start-game").textContent = current ? "Neue Partie starten" : "Partie starten";
    $("start-game").classList.toggle("second", Boolean(current));
    const duel = Duel.running();
    const last = Progress.lastGame();
    $("play-info").innerHTML = row({ picture: Icons.tile("orange", "two"), name: "Zu zweit an einem Handy", text: duel ? `Eure Partie läuft, Zug ${duel}` : "Ohne Knurr und ohne Wertung", href: "#zu-zweit" })
      + (last?.line ? row({ picture: Icons.tile("indigo", "again"), name: "Letzte Partie ansehen", text: `${{ won: "Gewonnen", lost: "Verloren", draw: "Unentschieden" }[last.result]} in ${last.moves} Zügen`, href: "#rueckblick" }) : "");
  }
  $("resume-game").addEventListener("click", (e) => {
    e.preventDefault();
    const { id, chosen: index } = Progress.running();
    if (LIKE[POWERS[index]?.level]) Stage.choose({ power: POWERS[index].level });
    location.hash = id;
  });
  $("side").addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (button) { Stage.choose({ side: button.dataset.value }); showPlay(); }
  });
  $("strength").addEventListener("click", (e) => {
    const button = e.target.closest("button");
    if (button) { Stage.choose({ power: button.dataset.value }); showPlay(); }
  });
  $("elo-slider").addEventListener("input", (e) => { Stage.choose({ elo: Number(e.target.value) }); showPlay(); });
  $("start-game").addEventListener("click", async () => {
    const current = Progress.running();
    if (current && !(await PlayGame.giveUp(current.id === FREE_GAME.id ? FREE_GAME : FREE_GAME_BLACK, current))) return;
    const { side } = Stage.choice();
    const black = side === "b" || (side === "?" && Math.random() < 0.5);
    location.hash = black ? "partie-schwarz" : "partie";
  });
  // Die Messpartie: eine laufende geht weiter, sonst sind Weiß und Schwarz abwechselnd dran.
  function measureGame() {
    const running = Progress.running("messen");
    const black = running ? running.id === MEASURE_GAME_BLACK.id : Progress.measured() % 2 === 1;
    PlayGame.open({ home: "heute", guide: [black ? "w" : "b", "k", true] }, black ? MEASURE_GAME_BLACK : MEASURE_GAME);
  }
  const freeGame = (level, color) => {
    const running = Progress.running(); // eine laufende Partie behält ihre Stärke
    PlayGame.open({ home: "spielen", guide: [color, "k", true] }, level, running?.id === level.id ? running.chosen : powerIndex());
  };

  // ---------- Wechsel zwischen den Ansichten ----------
  async function openLevel(world, level) {
    played = { level, before: crowns(level) };
    shownNext[world.id] ??= nextStation(world);
    chosen = level;
    page = WORLDS.indexOf(world);
    const again = Progress.levelDue(level); // Auffrischen: gleich allein, ohne Zeigen und Üben
    // Wer das Thema vermutlich schon kann, darf es mit drei Aufgaben beweisen.
    if (!crowns(level) && Progress.knows(level) && Progress.firstTime(`beweis-${level.id}`)) { // pro Level nur einmal fragen
      PuzzleGame.open(world, level);
      const now = Stage.sameRound();
      const sure = await Stage.ask({ title: "Kennst du das schon?", text: `Löse die drei schwersten Aufgaben aus „${level.name}“ auf Anhieb, und das Level ist geschafft.`, yes: "Lieber von vorn", no: "Beweisen" });
      if (!now() || location.hash !== `#${level.id}`) return;
      if (!sure) PuzzleGame.open(world, Progress.proof(level), "alone");
      return;
    }
    const at = Progress.lessonAt(level.id); // angefangen: dort weitermachen
    if (level.card && !at && !again) Worth.open();
    if (level.recipe) Lesson.open(world, level, again ? 2 : at?.round);
    else if (level.play) PlayGame.open(world, level);
    else PuzzleGame.open(world, level, again ? "alone" : at?.round, at);
  }

  function openBasic(level) {
    if (level.map) RookWorld.openLevel(level);
    else if (level.fields) FieldGame.open(level);
    else if (level.play) PlayGame.open(BASICS, level);
    else { const at = Progress.lessonAt(level.id); if (level.card && !at) Worth.open(); PuzzleGame.open(BASICS, level, at?.round, at); }
  }

  function route() {
    const wanted = location.hash.slice(1);
    const level = allLevels.find((l) => l.id === wanted);
    const basic = BASICS.levels.find((l) => l.id === wanted.replace(/^level-/, "turm-")); // level-1: alte Adresse
    if (Progress.isNew() && !wanted) { Intro.open(); Install.greet(); return; }
    const special = { einstufung: Intro.test, "zu-zweit": Duel.open, messen: measureGame, runde: Progress.openDaily, rueckblick: () => Review.open(), "ab-hier": Review.openReplay, partie: () => freeGame(FREE_GAME, "b"), "partie-schwarz": () => freeGame(FREE_GAME_BLACK, "w") }[wanted];
    const oldGame = wanted.match(/^rueckblick-(\d+)$/)?.[1];
    const view = level || (basic && isOpen(basic)) || special || oldGame ? "level-screen" : "home-screen";
    for (const id of ["home-screen", "level-screen", "intro-screen"]) $(id).hidden = id !== view;
    document.body.className = view;

    if (view === "level-screen" && basic) openBasic(basic);
    else if (special) special();
    else if (oldGame) Review.open(oldGame);
    else if (level) openLevel(worldOf(level), level);
    else {
      Stage.close();
      const world = WORLDS.find((w) => `welt-${w.id}` === wanted);
      if (world) focusOn(world);
      showArea(world ? "reise" : wanted === "turm" ? "welt" : [...AREAS, ...PROFILE, "welten"].includes(wanted) ? wanted : "heute");
    }
    window.scrollTo(0, 0);
    Intro.explain(view === "home-screen" ? document.querySelector("#home-screen > section:not([hidden])").id : wanted.startsWith("partie") ? "partie" : level?.show ? "level" : "");
  }

  function showArea(wanted) {
    const area = PROFILE.includes(wanted) ? "profil" : wanted;
    for (const id of [...AREAS, "welten", "welt"]) $(id).hidden = id !== area;
    $(area).scrollTop = 0;
    for (const link of document.querySelectorAll("nav a")) {
      if (link.hash === `#${area.startsWith("welt") ? "reise" : area}`) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    // Für die Animation: Wo liegt der Reiter, und aus welcher Richtung kommt man?
    const tab = AREAS.indexOf(area.startsWith("welt") ? "reise" : area);
    const screen = $("home-screen");
    screen.style.setProperty("--from", Math.sign(tab - (screen.style.getPropertyValue("--tab") || tab)));
    screen.style.setProperty("--tab", tab);
    if (area === "heute") showToday();
    if (area === "profil") {
      showJournal();
      for (const part of PROFILE) $(`tab-${part}`).hidden = part !== wanted;
      for (const tab of $("profile-tabs").children) tab.setAttribute("aria-current", tab.hash === `#${wanted}` ? "true" : "false");
      showProfile();
      showPatterns();
      showGames();
      catchUp();
    }
    if (area === "spielen") showPlay();
    if (area === "welten") showWorlds();
    if (area === "welt") showBasics();
    if (area === "reise") {
      if (!chosen) focusOn(worldOf(nextLevel() || allLevels[0]));
      drawPages();
    }
  }

  // iPhones beachten die Angabe im Kopf der Seite nicht immer, darum hier noch einmal: kein Zoomen
  document.addEventListener("gesturestart", (e) => e.preventDefault());
  document.addEventListener("touchmove", (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });

  Journal.recover();
  window.addEventListener("hashchange", route);
  route();

  // Macht die App offline nutzbar, sobald sie auf einer echten Webseite liegt.
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
}
