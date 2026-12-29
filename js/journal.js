// Das Lerntagebuch: schreibt immer mit, was gespielt und geübt wurde. Alles bleibt auf dem Gerät,
// bis man den Text selbst kopiert. Lesen und auswerten: node tools/read-journal.js tagebuch.txt
// Jede Zeile ist ein Eintrag, die Felder sind mit " | " getrennt:
//   A = Aufgabe, P = Partie, L = Level geschafft, R = Rückblick, X = mittendrin verlassen,
//   E = Einstufung, S = Rahmen (Version, Gerät, Einstellungen, nur wenn sich etwas geändert hat)
const Journal = (() => {
  const KEY = "schach-abenteuer-tagebuch";
  const LIMIT = 4000; // Zeilen
  const VERSION = "2026-12-29 6a7f3a2"; // setzt tools/make-public.sh ein
  // on = will Messpartien (zwei pro Woche ohne Hilfe). Geschrieben wird unabhängig davon.
  let data = { on: false, since: null, start: null, lines: [], frame: "", open: null };
  try { data = { ...data, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* noch keins */ }
  function store() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* Speicher voll oder nicht erlaubt */ }
  }

  const two = (n) => String(n).padStart(2, "0");
  const stamp = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
  function add(kind, ...fields) {
    if (!data.since) { data.since = stamp(); data.start = state(); }
    const now = frame();
    if (now !== data.frame) { data.frame = now; data.lines.push(`S | ${stamp()} | ${now}`); }
    data.lines.push([kind, stamp(), ...fields].filter((f) => f !== "").join(" | "));
    data.lines = data.lines.slice(-LIMIT);
    store();
  }

  // Womit wird gespielt? Erklärt, warum sich Werte vielleicht plötzlich ändern.
  const frame = () => {
    const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    const device = `${/iPhone|iPad|Android/.exec(navigator.userAgent)?.[0] || "Computer"} ${innerWidth < innerHeight ? `${innerWidth}x${innerHeight}` : "quer"} ${installed ? "App" : "Browser"}`;
    return [VERSION.startsWith("{") ? "Entwurf" : `Version $2026-12-29 6a7f3a2`, device, `An: ${Settings.listed().join(" ") || "-"}`].join(" | ");
  };

  // ---------- Mittendrin verlassen ----------
  // Stage meldet, welches Level offen ist und wie weit man ist. Wer weggeht, ohne fertig zu sein, bekommt
  // einen Eintrag. Der Stand liegt gespeichert bereit, falls die ganze App geschlossen wird.
  const SILENT = /^(zu-zweit|rueckblick|$)/; // Duelle und Rückblicke gehen hier niemanden etwas an
  function enter(id) {
    if (data.open?.id === id) return; // nur eine andere Runde desselben Levels
    leave();
    if (!SILENT.test(id)) data.open = { id, at: "", touched: false, since: Date.now(), last: Date.now() };
  }
  function at(text) {
    if (!data.open || !text) return;
    data.open.at = text.split(" · ")[0];
    data.open.last = Date.now();
    if (data.open.touched) store();
  }
  function touch() {
    if (!data.open) return;
    const first = !data.open.touched;
    data.open.touched = true;
    data.open.last = Date.now();
    if (first) store(); // sofort sichern, die App kann jederzeit geschlossen werden
  }
  function done() { if (data.open) { data.open = null; store(); } }
  function leave(closed = false) {
    const { open } = data;
    data.open = null;
    if (open?.touched) add("X", open.id, open.at, `${Math.min(3600, Math.round((open.last - open.since) / 1000))} s`, closed ? "App geschlossen" : "");
  }
  const recover = () => leave(true); // beim Start: Was war beim letzten Mal noch offen?

  // Wie lange wurde nachgedacht? Zählt nur, solange die App zu sehen ist, höchstens 10 Minuten.
  function stopwatch() {
    let total = 0;
    let since = document.hidden ? null : Date.now();
    const flip = () => {
      if (since !== null) total += Date.now() - since;
      since = document.hidden ? null : Date.now();
    };
    document.addEventListener("visibilitychange", flip);
    return () => { // liest ab und beendet
      flip();
      document.removeEventListener("visibilitychange", flip);
      return Math.min(600, Math.round(total / 1000));
    };
  }

  // Der Stand aller Werte, für den Anfang und das Ende des Tagebuchs
  const state = () => {
    const { elo, games } = Progress.rating();
    return `Stärke ${elo} nach ${games} Partien, Aufgaben-Können ${Math.round(Progress.skill())}, Kronen ${Object.entries(Stage.allCrowns()).reduce((sum, [id, n]) => sum + (/-\d+$/.test(id) ? n : 0), 0)}, `
      + Progress.areas().filter((a) => a.count).map((a) => `${a.name} ${a.skill} (${a.count})`).join(", ");
  };
  function setMeasuring(on) {
    data.on = on;
    store();
  }

  const text = () => [
    "SCHACH-TAGEBUCH 1",
    `Seit: ${data.since} | Kopiert: ${stamp()}`,
    `Anfang: ${data.start}`,
    `Jetzt: ${state()}`,
    "A = Aufgabe: Zeit | Modus | Thema | Kennung | Schwierigkeit | Fehlversuche | Tippstufe | Sekunden | falsche Versuche",
    "P = Partie: Zeit | Modus | Gegner | Farbe | Ergebnis | Stärke | Tipps | Zurückgenommen | Sicher-Fragen | Auftrag | Züge | Sekunden pro Zug | geführt ab Zug",
    "L = Level: Zeit | Level | Kronen      R = Rückblick: Zeit | Partie vom | grobe Fehler",
    "X = mittendrin verlassen: Zeit | Level | Stand | Sekunden      E = Einstufung      S = Version, Gerät, Einstellungen",
    "",
    ...data.lines,
  ].join("\n");

  return { add, enter, at, touch, done, leave, recover, setMeasuring, text, stopwatch, measuring: () => data.on, since: () => data.since, count: () => data.lines.length };
})();
