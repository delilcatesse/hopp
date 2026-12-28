// Das Lerntagebuch: schreibt immer mit, was gespielt und geübt wurde. Alles bleibt auf dem Gerät,
// bis man den Text selbst kopiert. Lesen und auswerten: node tools/read-journal.js tagebuch.txt
// Jede Zeile ist ein Eintrag, die Felder sind mit " | " getrennt:
//   A = Aufgabe, P = Partie, L = Level geschafft, R = Rückblick
const Journal = (() => {
  const KEY = "schach-abenteuer-tagebuch";
  const LIMIT = 4000; // Zeilen
  // on = will Messpartien (zwei pro Woche ohne Hilfe). Geschrieben wird unabhängig davon.
  let data = { on: false, since: null, start: null, lines: [] };
  try { data = { ...data, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* noch keins */ }
  function store() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* Speicher voll oder nicht erlaubt */ }
  }

  const two = (n) => String(n).padStart(2, "0");
  const stamp = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
  function add(kind, ...fields) {
    if (!data.since) { data.since = stamp(); data.start = state(); }
    data.lines.push([kind, stamp(), ...fields].join(" | "));
    data.lines = data.lines.slice(-LIMIT);
    store();
  }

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
    "A = Aufgabe: Zeit | Modus | Thema | Kennung | Schwierigkeit | Fehlversuche | Tippstufe | Sekunden",
    "P = Partie: Zeit | Modus | Gegner | Farbe | Ergebnis | Stärke | Tipps | Zurückgenommen | Sicher-Fragen | Auftrag | Züge | Sekunden pro Zug",
    "L = Level: Zeit | Level | Kronen      R = Rückblick: Zeit | Partie vom | grobe Fehler",
    "",
    ...data.lines,
  ].join("\n");

  return { add, setMeasuring, text, stopwatch, measuring: () => data.on, since: () => data.since, count: () => data.lines.length };
})();
