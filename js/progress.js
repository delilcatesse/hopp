// Merkt sich, welche Aufgaben schwerfallen, und stellt daraus die Tagesrunde zusammen.
const Progress = (() => {
  const KEY = "schach-abenteuer-lernen";
  const SIZE = 6; // Aufgaben pro Tagesrunde
  // Schweres kommt in wachsenden Abständen wieder. Erst wer es viermal konnte, ist damit fertig.
  const GAPS = [1, 3, 7, 21];
  // weak: { Aufgabe: { day: ab wann sie wiederkommt, box: wie oft sie schon geklappt hat } }
  // topics: { Thema: Fehlerpunkte }, seen: { Aufgabe: Tag, an dem sie zuletzt gelöst wurde }
  // areas: { Bereich: { skill, count, first } } für den Lernstand, mission: der Auftrag von heute
  // stats: gewonnene Partien und gelöste Aufgaben fürs Profil
  // levels: { Level: { day, box } } wann es aufgefrischt wird, learned: { day, kind } zuletzt gelernt
  // mateGap: Hat man zuletzt eine gewonnene Partie nicht gewonnen? Dann ist Mattsetzen als Nächstes dran.
  // start: wie gut man Schach beim ersten Öffnen kannte (siehe intro.js), tips: schon gesehene Erklärungen
  // days: Tage, an denen gespielt wurde. replay: Stellung für "Noch mal ab hier".
  // running: angefangene Partien, { free: die freie, [Level]: die in diesem Level }.
  // round: die angefangene Tagesrunde { day, keys, state, before }.
  // rating: eigene Spielstärke aus Partien gegen Knurr, auf derselben Skala wie Engine.LEVELS.
  // skill: geschätztes Können (wie die Einstufung der Aufgaben). own: Aufgaben aus eigenen Fehlern.
  let data = { weak: {}, topics: {}, daily: "", days: [], replay: null, skill: 600, own: [], running: {}, round: null, rating: { elo: 500, games: 0, history: [] }, seen: {}, areas: {}, mission: null, stats: { won: 0, solved: 0 }, levels: {}, learned: null, mateGap: false, start: null, tips: [] };
  try { data = { ...data, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* noch nichts gelernt */ }
  for (const [key, value] of Object.entries(data.weak)) {
    if (typeof value === "number") data.weak[key] = { day: value, box: 0 }; // alte Form
    else if (!value) delete data.weak[key]; // beschädigt
  }
  if (data.current) data.running[data.current.id.startsWith("partie") ? "free" : data.current.id] = data.current; // alte Form
  delete data.current;
  // Früher galt die Lichess-Wertung, die für dieselbe Aufgabe rund 250 Punkte höher liegt als die gemessene.
  if (data.scale !== 2) {
    if (data.stats.solved) {
      data.skill = Math.max(400, data.skill - 250);
      for (const area of Object.values(data.areas)) { area.skill = Math.max(300, area.skill - 250); if (area.first !== null) area.first = Math.max(300, area.first - 250); }
    }
    data.scale = 2;
  }

  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* nicht erlaubt */ } };

  // Alle Partien liegen in einem eigenen Fach, die neueste hinten:
  // { date, result, moves, title, side, free, fen, line, summary (Auswertung), review, lead, highlight }
  const GAMES = "schach-abenteuer-partien";
  let games = [];
  try { games = JSON.parse(localStorage.getItem(GAMES)) || []; } catch { /* noch keine */ }
  if (!games.length && data.lastGame?.line) games.push({ ...data.lastGame, free: data.lastGame.fen?.startsWith("rnbqkbnr/pppppppp/8/8/8/8") }); // alte Form
  function storeGames() {
    for (;;) {
      try { localStorage.setItem(GAMES, JSON.stringify(games)); return; } catch {
        if (games.length < 100) return; // Speichern ist hier nicht erlaubt
        games = games.slice(50); // Speicher voll: die ältesten müssen weichen
      }
    }
  }
  if (data.lastGame) { delete data.lastGame; storeGames(); store(); }
  const lastGame = () => games.at(-1) || null;
  const findGame = (date) => games.find((g) => g.date === Number(date)) || null;

  const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

  // Merkt sich, dass heute gespielt wurde (für die Wochenanzeige).
  function played() {
    if (data.days.includes(today())) return;
    data.days = [...data.days.filter((day) => day > today() - 7), today()];
    store();
  }
  // Montag bis Sonntag: an welchen Tagen dieser Woche wurde gespielt?
  function week() {
    const monday = today() - ((new Date().getDay() + 6) % 7);
    return Array.from({ length: 7 }, (_, i) => ({ done: data.days.includes(monday + i), isToday: monday + i === today() }));
  }
  function gameOver(result, slot) {
    if (result.result === "won" && slot !== "ab-hier") data.stats.won++;
    if (slot !== "ab-hier") { games.push({ ...result, free: slot === "free" || slot === "messen" }); storeGames(); }
    delete data.running[slot];
    store();
    played(); // auch eine verlorene Partie ist ein Spieltag
  }
  // Elo-Rechnung nach einer Partie. result: "won", "lost" oder "draw".
  // Am Anfang bewegt sich die Zahl schnell, später ruhiger.
  function rate(result, opponent) {
    const { elo, games, history } = data.rating;
    const expected = 1 / (1 + 10 ** ((opponent - elo) / 400));
    const factor = games < 5 ? 90 : games < 15 ? 45 : 28;
    const points = { won: 1, draw: 0.5, lost: 0 }[result];
    const after = Math.round(Math.max(200, Math.min(2000, elo + factor * (points - expected))));
    const bestBefore = best();
    data.rating = { ...data.rating, elo: after, games: games + 1, history: [...history, after].slice(-20) };
    data.rating.best = Math.max(bestBefore, after);
    const rank = rankAt(data.rating.best);
    const reached = rank !== rankAt(bestBefore) ? rank : null;
    store();
    return { before: elo, after, reached };
  }

  // asks = so oft pro Partie fragt Knurr vor groben Fehlern nach (doubt.js)
  // Die Ränge im Profil. Jeder sagt, was er bedeutet, damit nichts heimlich passiert.
  // Es zählt die beste Stärke bisher: Einen Rang verliert man nie wieder.
  const RANKS = [
    { elo: 0, piece: "p", name: "Bauer", asks: 3, means: "" },
    { elo: 650, piece: "n", name: "Springer", asks: 2, means: "„Passend“ warnt dich dann nicht mehr, und Knurr fragt nur noch 2-mal „Sicher?“." },
    { elo: Engine.LEVELS.mittel.elo, piece: "b", name: "Läufer", asks: 1, means: "Knurr fragt dann nur noch einmal „Sicher?“." },
    { elo: Engine.LEVELS.schwer.elo, piece: "r", name: "Turm", asks: 0, means: "Knurr fragt dann nicht mehr „Sicher?“, du passt selbst auf." },
    { elo: 1200, piece: "q", name: "Dame", asks: 0, means: "Ab hier bist du richtig stark." },
    { elo: 1500, piece: "k", name: "König", asks: 0, means: "Der höchste Rang." },
  ];
  const best = () => data.rating.best || Math.max(data.rating.elo, ...data.rating.history);
  const rankAt = (elo) => RANKS.filter((r) => r.elo <= elo).at(-1);

  // Alles für das Profil. share = wie weit der Weg zum nächsten Rang schon ist (0 bis 1)
  function profile() {
    const { elo, games, history } = data.rating;
    const rank = rankAt(best());
    const next = RANKS[RANKS.indexOf(rank) + 1] || null;
    const from = rank.elo || 400;
    return { elo, games, history: [data.rating.start || 500, ...history], rank, next, share: next ? Math.max(0.04, (elo - from) / (next.elo - from)) : 1, won: data.stats.won, solved: data.stats.solved };
  }
  // Warnt die App noch, wenn eine Figur in Gefahr ist? Nur beim ersten Rang.
  const asks = () => rankAt(best()).asks;
  const warns = () => rankAt(best()) === RANKS[0];

  // Jede Partie hat ihren eigenen Platz, damit ein Level nicht die freie Partie überschreibt.
  function keepGame(slot, game) {
    if (game) data.running[slot] = game;
    else delete data.running[slot];
    store();
  }
  // Merkt sich, ab welcher Stellung einer Partie noch mal gespielt wird.
  function setReplay(replay) { data.replay = replay; delete data.running["ab-hier"]; store(); }
  const running = (slot = "free") => data.running[slot] || null;

  // Fehler aus eigenen Partien werden zu Aufgaben und kommen ab morgen in die Tagesrunde.
  function addOwn(tasks, game) {
    const fresh = tasks.filter((t) => !data.own.some((o) => o.key === t.key));
    const all = [...fresh, ...data.own];
    data.own = all.slice(0, 15);
    for (const task of all.slice(15)) delete data.weak[task.key];
    for (const task of fresh) data.weak[task.key] = { day: today() + 1, box: 0 };
    trim();
    game.review = tasks.map((t) => t.key);
    storeGames();
    store();
  }

  // Die Bereiche im Lernstand und welche Themen dazugehören
  const AREAS = {
    gefahr: { name: "Gefahren sehen", topics: ["blick", "defend", "wert"], world: "wert" },
    beute: { name: "Figuren gewinnen", topics: ["hanging", "trade"], world: "wert" },
    trick: { name: "Tricks finden", topics: ["fork", "pin", "skewer", "discovered", "taktik"], world: "taktik" },
    matt: { name: "Mattsetzen", topics: ["mate", "mate1", "mate2", "attack", "matt"], world: "matt" },
    start: { name: "Eröffnung", topics: ["start", "early"], world: "start" },
    plan: { name: "Pläne machen", topics: ["improve", "file", "outpost", "lever", "mitte"], world: "mitte" },
    ende: { name: "Endspiel", topics: ["plan", "pawns", "promotion"], world: "plan" },
    eigen: { name: "Eigene Fehler", topics: ["eigen"], world: null },
  };
  const ENOUGH = 5; // ab so vielen Aufgaben ist der Lernstand aussagekräftig

  // Eigene Einstufung pro Bereich. first merkt sich den ersten verlässlichen Stand zum Vergleich.
  function noteArea(topic, right, odds) {
    const id = Object.keys(AREAS).find((name) => AREAS[name].topics.includes(topic));
    if (!id) return;
    const area = data.areas[id] || { skill: 700, count: 0, first: null };
    const expected = odds(area.skill);
    area.skill = Math.max(300, Math.min(1800, area.skill + (area.count < 10 ? 60 : 32) * ((right ? 1 : 0) - expected)));
    area.count++;
    if (area.count === ENOUGH) area.first = area.skill;
    data.areas[id] = area;
  }
  const areas = () => Object.entries(AREAS).map(([id, { name, world }]) => {
    const { skill = 0, count = 0, first = null } = data.areas[id] || {};
    return { id, name, world, count, missing: Math.max(0, ENOUGH - count), skill: Math.round(skill), change: first === null ? 0 : Math.round(skill - first) };
  });

  // Der Auftrag für heute, passend zu den Fehlern der letzten Partie
  function mission() {
    if (data.mission?.day !== today()) {
      const kinds = data.own.filter((t) => lastGame()?.review?.includes(t.key)).map((t) => t.kind);
      data.mission = { day: today(), id: Mission.pick(today(), kinds, data.mission), done: false };
      store();
    }
    return { ...Mission.get(data.mission.id), done: data.mission.done };
  }
  function missionDone() { mission(); data.mission.done = true; store(); played(); }

  // Gemessene Schwierigkeit einer Aufgabe. Eigene Fehler sind nicht gemessen.
  // RATINGS: so viele von 100 lösen sie mit 400, 700, 1000 und 1300 Elo. Dazwischen wird gemittelt, außerhalb verlängert.
  const MEASURED = [400, 700, 1000, 1300];
  const limit = (p) => Math.max(0.03, Math.min(0.97, p));
  function chance(key, other, elo) {
    const row = RATINGS[key];
    if (!row) return limit(1 / (1 + 10 ** (((key.includes("/") ? 700 : other ?? 700) - elo) / 400)));
    const i = elo < 700 ? 0 : elo < 1000 ? 1 : 2;
    return limit((row[i] + ((row[i + 1] - row[i]) * (elo - MEASURED[i])) / 300) / 100);
  }
  // Als eine Zahl: die Elo, bei der es jeder Zweite schafft
  function ratingOf(key, other) {
    if (!RATINGS[key]) return key.includes("/") ? 700 : other ?? 700;
    for (let elo = 300; elo < 1700; elo += 10) if (chance(key, other, elo) >= 0.5) return elo;
    return 1700;
  }

  // Mehr als so viele schwere Aufgaben kann die Tagesrunde nicht rechtzeitig wiederholen.
  const WAITING = 18;
  // Wird es zu viel, fällt weg, was am weitesten über dem Können liegt. Eigene Fehler bleiben am längsten.
  function trim() {
    const own = new Set(data.own.map((t) => t.key));
    const order = (key) => (own.has(key) ? -5000 : 0) + ratingOf(key) - data.weak[key].box * 300;
    const keys = Object.keys(data.weak).sort((a, b) => order(a) - order(b));
    for (const key of keys.slice(WAITING)) delete data.weak[key];
  }

  // Nach jeder Aufgabe: misses = Fehlversuche. Schweres kommt morgen wieder, danach immer seltener.
  // repeat = false: beim Üben im Level gehören Fehler dazu und kommen nicht extra wieder.
  function note(key, topic, misses, other, repeat = true) {
    const odds = (elo) => chance(key, other, elo);
    // Wie bei echten Einstufungen: Schweres lösen bringt mehr, Leichtes verfehlen kostet mehr.
    const expected = odds(data.skill);
    const known = data.weak[key];
    // Eine Wiederholung sagt wenig über das Können, darum zählen nur frische Aufgaben.
    if (!known && !(key in data.seen)) data.skill = Math.max(400, Math.min(1800, data.skill + 44 * ((misses === 0 ? 1 : 0) - expected)));
    if (misses > 0 && !known && (!repeat || odds(data.skill) < TOO_HARD)) { /* noch viel zu schwer: oder nur geübt: kommt später als neue Aufgabe wieder */ }
    else if (misses > 0) data.weak[key] = { day: today() + GAPS[0], box: 0 };
    else if (known && known.day <= today()) { // nur eine fällige Wiederholung zählt
      if (known.box + 1 >= GAPS.length) delete data.weak[key];
      else data.weak[key] = { day: today() + GAPS[known.box + 1], box: known.box + 1 };
    }
    trim();
    data.seen[key] = today();
    data.stats.solved++;
    noteArea(topic, misses === 0, odds);
    data.topics[topic] = Math.max(0, Math.min(10, (data.topics[topic] || 0) + (misses > 0 ? 2 : -1)));
    store();
    played();
  }

  // Alle Aufgaben, die in der Tagesrunde vorkommen können
  function everything() {
    const list = data.own.map((task) => ({ ...task, ask: `Aus deiner Partie, ${task.ask}` }));
    list.push(...Object.keys(POOLS).flatMap((name) => pool(name, 0, Infinity, true)));
    for (const world of WORLDS) for (const level of world.levels) for (const round of ["ask", "alone"]) {
      (level[round] || []).forEach((task, i) => {
        if (!task.topic) list.push({ ...task, side: level.side, key: task.key || `${level.id}/${round}/${i}`, topic: world.id });
      });
    }
    return list.filter((t) => !t.line || t.line.length < 6).map((t) => ({ ...t, rating: ratingOf(t.key, t.rating) })); // ganze Eröffnungen sind zu lang
  }

  // Neue Aufgaben liegen etwas unter dem eigenen Können: Etwa drei von vier sollen auf Anhieb klappen.
  // So bleibt Neues hängen, und die Wiederholungen stauen sich nicht.
  const GOAL = 0.77;
  const TOO_HARD = 0.35; // so selten klappt sie: noch nicht wiederholen
  const oddsOf = (t) => chance(t.key, t.rating, data.skill);
  const distance = (t) => Math.abs(oddsOf(t) - GOAL) + Math.random() * 0.12;

  const isDue = (key) => data.weak[key]?.day <= today();
  const shuffle = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

  // Erst Aufgaben, die schwerfielen, dann zwei zum Gefahrensehen und eine zum Mattsetzen, dann neue. Schwache Themen
  // kommen öfter dran. Am Ende wird gemischt: Man soll nicht vorher wissen, was gefragt ist.
  function dailyTasks() {
    const list = everything();
    const due = list.filter((t) => isDue(t.key)).sort((a, b) => data.weak[a.key].day - data.weak[b.key].day);
    due.splice(due.length > 6 ? 4 : 3); // die halbe Runde, bei vielen offenen eine mehr
    const chosen = [...due];
    const topics = {};
    for (const t of due) topics[t.topic] = (topics[t.topic] || 0) + 1;
    // Schon gelöste Aufgaben erst wieder nach einem Monat, damit man denkt statt sich zu erinnern
    const isNew = (t) => !data.weak[t.key] && !(data.seen[t.key] > today() - 30);
    const looks = list.filter((t) => t.topic === "blick" && isNew(t)).map((t) => [distance(t), t]).sort((a, b) => a[0] - b[0]).map(([, t]) => t);
    // In jeder dritten Runde droht einmal gar nichts, sonst verrät die Frage schon die Antwort.
    const calm = Math.random() < 0.35 && looks.find((t) => t.threat === null);
    if (calm) looks.splice(1, 0, ...looks.splice(looks.indexOf(calm), 1));
    chosen.push(...looks.slice(0, Math.max(0, 2 - (topics.blick || 0))));
    topics.blick = 2;
    // Und einmal mattsetzen: Anfänger verschenken viele gewonnene Partien (siehe tools/strength).
    const MATES = AREAS.matt.topics;
    if (chosen.length < SIZE && !chosen.some((t) => MATES.includes(t.topic))) {
      const mate = list.filter((t) => MATES.includes(t.topic) && isNew(t)).map((t) => [distance(t), t]).sort((a, b) => a[0] - b[0])[0]?.[1];
      if (mate) { chosen.push(mate); topics[mate.topic] = 1; }
    }
    while (chosen.length < SIZE) {
      const free = list.filter((t) => !chosen.includes(t) && (topics[t.topic] || 0) < 2 && !data.weak[t.key]);
      const rest = free.some(isNew) ? free.filter(isNew) : free;
      // Themen, in denen gerade alles zu schwer ist, warten noch
      const fitting = rest.filter((t) => oddsOf(t) >= 0.6);
      const names = [...new Set((fitting.length ? fitting : rest).map((t) => t.topic))];
      const tickets = names.flatMap((name) => Array(1 + (data.topics[name] || 0)).fill(name));
      const topic = tickets[Math.floor(Math.random() * tickets.length)];
      const options = rest.filter((t) => t.topic === topic).map((t) => [distance(t), t]).sort((a, b) => a[0] - b[0]);
      chosen.push(options[0][1]);
      topics[topic] = (topics[topic] || 0) + 1;
    }
    return shuffle(chosen);
  }

  // ---------- Der Schritt „Lernen“ ----------
  // Matt-Rezepte, ganze Eröffnungen und Partie-Level passen nicht in die Tagesrunde. Damit sie nicht
  // vergessen werden, kommen sie als Auffrischung wieder, in wachsenden Abständen.
  const REFRESH = [3, 10, 30, 90];
  const needsRefresh = (level) => Boolean(level.recipe || level.play || (level.alone || []).some((t) => t.line?.length >= 6));
  const levelDue = (level) => needsRefresh(level) && Stage.crownsOf(level.id) > 0 && (data.levels[level.id]?.day ?? 0) <= today();
  // Was ist heute dran? { level, kind: "new" | "refresh" } oder null. Neues und Altes wechseln sich ab.
  function lesson() {
    // Wer bei null anfängt, macht zuerst die Grundlagen.
    const basic = data.start === "neu" && BASICS.levels.find((level) => !Stage.crownsOf(level.id));
    if (basic) return { level: basic, kind: "new", basic: true };
    const all = WORLDS.flatMap((w) => w.levels);
    const fresh = all.find((level) => !Stage.crownsOf(level.id));
    const mates = data.mateGap && all.find((level) => level.recipe && !Stage.crownsOf(level.id));
    if (mates) return { level: mates, kind: "new" };
    const due = all.filter(levelDue).sort((a, b) => (data.levels[a.id]?.day ?? 0) - (data.levels[b.id]?.day ?? 0))[0];
    if (due && !(fresh && data.learned?.kind === "refresh")) return { level: due, kind: "refresh" };
    return fresh ? { level: fresh, kind: "new" } : null;
  }
  function noteMateGap() { data.mateGap = true; store(); }
  // Kann man das Thema vermutlich schon? Dann genügt ein Beweis mit den drei schwersten Aufgaben.
  const provable = (level) => (level.alone || []).filter((t) => !t.line || t.line.length < 6).map((t, i) => ({ ...t, key: t.key || `${level.id}/alone/${i}` }));
  function knows(level) {
    const list = provable(level);
    return list.length >= 3 && !needsRefresh(level) && list.reduce((sum, t) => sum + chance(t.key, t.rating, data.skill), 0) / list.length >= 0.7;
  }
  function proof(level) {
    const alone = provable(level).sort((a, b) => ratingOf(b.key, b.rating) - ratingOf(a.key, a.rating)).slice(0, 3).reverse();
    return { ...level, text: "", show: undefined, ask: undefined, alone, whole: level };
  }
  const learnedToday = () => data.learned?.day === today();
  // Nach jedem geschafften Level. known = hatte es vorher schon Kronen?
  function levelDone(id, crowns, known) {
    if (!known && BASICS.levels.some((l) => l.id === id)) { data.learned = { day: today(), kind: "new" }; store(); return; }
    const level = WORLDS.flatMap((w) => w.levels).find((l) => l.id === id);
    if (!level) return;
    if (level.recipe) data.mateGap = false;
    const due = known && levelDue(level);
    if (needsRefresh(level) && (due || !data.levels[id])) {
      const box = crowns === 1 ? 0 : due ? Math.min(REFRESH.length - 1, (data.levels[id]?.box ?? -1) + 1) : 0;
      data.levels[id] = { day: today() + (crowns === 1 ? 1 : REFRESH[box]), box };
    }
    if (!known || due) data.learned = { day: today(), kind: known ? "refresh" : "new" };
    store();
  }

  // ---------- Der Anfang ----------
  // Hat hier schon jemand gespielt? Dann braucht es keine Begrüßung.
  const isNew = () => !data.start && !data.days.length && !games.length && !data.rating.games && !Object.keys(Stage.allCrowns()).length;
  // kind: "neu", "regeln", "manchmal" oder "oft". elo: Ergebnis der Einstufung oder der Selbsteinschätzung
  function begin(kind, elo) {
    data.start = kind;
    if (!data.rating.games && !data.stats.solved) {
      data.rating = { elo, games: 0, history: [], start: elo };
      data.skill = elo;
    }
    store();
  }
  const start = () => data.start;
  // Jede Erklärung kommt nur einmal, und nur für Leute, die neu dazugekommen sind.
  function firstTime(tip) {
    if (!data.start || data.tips.includes(tip)) return false;
    data.tips.push(tip);
    store();
    return true;
  }
  function restartIntro() { data.tips = []; store(); }

  // ---------- Angefangene Lektionen ----------
  // Merkt sich Runde und Aufgabe, damit man später dort weitermacht. Nach einer Woche beginnt sie wieder vorn.
  const FRESH_DAYS = 7;
  function keepLesson(id, state) {
    data.lessons = Object.fromEntries(Object.entries(data.lessons || {}).filter(([key, l]) => key !== id && today() - l.day < FRESH_DAYS));
    if (state) data.lessons[id] = { ...state, day: today() };
    store();
  }
  // Liefert { round, index, … } oder null, wenn man ohnehin ganz am Anfang wäre
  function lessonAt(id) {
    const at = data.lessons?.[id];
    if (!at || today() - at.day >= FRESH_DAYS) return null;
    return at.index || (at.round !== 0 && at.round !== "show") ? at : null;
  }

  // ---------- Messpartien ----------
  // Zwei pro Woche ohne Hilfe gegen immer denselben Knurr, damit man Fortschritt wirklich vergleichen kann.
  const MEASURES = 2;
  const measured = () => games.filter((g) => g.measure);
  function measureLeft() {
    const monday = new Date();
    monday.setHours(0, 0, 0, 0);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    return Math.max(0, MEASURES - measured().filter((g) => g.date >= monday.getTime()).length);
  }

  // Eine angefangene Runde geht am selben Tag dort weiter, wo man aufgehört hat.
  function startedRound() {
    if (data.round?.day !== today()) return null;
    const all = everything();
    const tasks = data.round.keys.map((key) => all.find((t) => t.key === key));
    return tasks.every(Boolean) ? { ...data.round, tasks } : null;
  }
  // So viele Aufgaben der heutigen Runde sind schon geschafft
  const roundDone = () => (data.round?.day === today() ? data.round.state?.index || 0 : 0);

  function openDaily() {
    const started = startedRound();
    const tasks = started?.tasks || dailyTasks();
    const before = started?.before || areas().map(({ skill, count }) => ({ skill, count }));
    if (!started) { data.round = { day: today(), keys: tasks.map((t) => t.key), state: null, before }; store(); }
    // Was hat diese Runde im Lernstand bewegt?
    const moved = () => areas().map((a, i) => ({ name: a.name, by: a.skill - (before[i].count ? before[i].skill : 700) }))
      .filter((a) => Math.abs(a.by) >= 5).sort((a, b) => b.by - a.by).slice(0, 3).map((a) => ({ text: `${a.name} ${a.by > 0 ? "+" : "−"}${Math.abs(a.by)}`, kind: a.by > 0 ? "up" : "down" }));
    const level = {
      id: "runde", name: "Tagesrunde", text: "",
      alone: tasks,
      resume: data.round.state,
      onStep(state) { data.round.state = state; store(); },
      get chips() { return moved(); },
      lesson: "Was schwer war, kommt morgen wieder.",
      onFinish() { data.daily = String(today()); data.round = null; store(); },
    };
    PuzzleGame.open({ id: "runde", home: "heute", guide: ["w", "k"], who: "Tagesrunde", tile: ["orange", "puzzle"], levels: [level] }, level);
  }

  // Sicherung: der ganze Fortschritt als Text, zum Mitnehmen auf ein anderes Gerät
  const SAVES = [KEY, "schach-abenteuer", GAMES, "schach-abenteuer-tagebuch"];
  function backup() {
    const all = Object.fromEntries(SAVES.map((key) => [key, localStorage.getItem(key)]));
    return `SCHACH1.${btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(all))))}`;
  }
  // Prüft den Text, bevor etwas überschrieben wird. Liefert eine Funktion zum Laden oder null.
  function readBackup(text) {
    try {
      const [mark, code] = text.trim().split(".");
      if (mark !== "SCHACH1") return null;
      const all = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(code), (c) => c.charCodeAt(0))));
      const saved = SAVES.filter((key) => typeof all[key] === "string" && JSON.parse(all[key]) && typeof JSON.parse(all[key]) === "object");
      if (!saved.includes(KEY)) return null;
      const { rating } = JSON.parse(all[KEY]);
      return { elo: Number(rating?.elo) || 500, load() { for (const key of saved) localStorage.setItem(key, all[key]); location.reload(); } };
    } catch { return null; }
  }

  return { keepLesson, lessonAt, chance, noteMateGap, knows, proof, isNew, begin, start, firstTime, restartIntro, everything, lesson, learnedToday, levelDone, levelDue, measureLeft, measured: () => measured().length, MEASURES, ratingOf, backup, readBackup, note, areas, profile, warns, asks, mission, missionDone, rate, rating: () => data.rating, played, week, gameOver, keepGame, setReplay, running, roundDone, addOwn, own: () => data.own, skill: () => data.skill, lastGame, findGame, games: () => games, storeGames, replay: () => data.replay, openDaily, dailyTasks, doneToday: () => data.daily === String(today()), isToday: (date) => Math.floor((date - new Date(date).getTimezoneOffset() * 60000) / 86400000) === today(), weakCount: () => Object.keys(data.weak).filter(isDue).length };
})();
