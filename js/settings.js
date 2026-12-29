// Einstellungen fürs Spielgefühl. Sie bleiben auf diesem Gerät und wirken sofort.
// Neue Schalter werden nur in GROUPS eingetragen. Was nur die Anzeige betrifft, regelt
// das CSS über die Klasse "no-<id>" bzw. "is-<id>" am <html>-Element.
const Settings = (() => {
  const KEY = "schach-abenteuer-einstellungen";
  // Hat man am iPhone eine große Schrift eingestellt? Dann passt sich die App von selbst an.
  function bigSystemFont() {
    const probe = Object.assign(document.createElement("i"), { style: "font: -apple-system-body; position: absolute" });
    document.body.append(probe);
    const size = parseFloat(getComputedStyle(probe).fontSize);
    probe.remove();
    return CSS.supports("font", "-apple-system-body") && size >= 20;
  }

  // tile: [Farbe, Symbol] aus js/icons.js. Die Schalter stehen in Gruppen untereinander.
  const GROUPS = [
    [
      { id: "sound", name: "Töne", tile: ["red", "sound"], on: true },
      { id: "vibration", name: "Vibration", tile: ["purple", "buzz"], on: false, hidden: !navigator.vibrate },
      { id: "fast", name: "Schnelles Tempo", tile: ["gray", "bolt"], on: false },
    ],
    [
      { id: "dots", name: "Mögliche Züge", tile: ["blue", "dots"], on: true },
      { id: "last", name: "Letzter Zug", tile: ["orange", "arrow"], on: true },
      { id: "names", name: "Feldnamen", tile: ["gray", "letters"], on: true },
    ],
    [
      { id: "danger", name: "Gefahren-Hilfe", text: "Auf „Locker“ und „Passend“", tile: ["green", "shield"], on: true },
      { id: "doubt", name: "„Sicher?“ fragen", text: "Vor groben Fehlern", tile: ["indigo", "ask"], on: true },
    ],
    [
      { id: "big", name: "Große Schrift", tile: ["teal", "letters"], on: bigSystemFont() },
      { id: "confirm", name: "Züge bestätigen", text: "Schützt vor Vertippen", tile: ["green", "tap"], on: false },
    ],
  ];
  const SWITCHES = GROUPS.flat();
  const LOOKS = [{ id: "auto", name: "Automatisch" }, { id: "light", name: "Hell" }, { id: "dark", name: "Dunkel" }];
  const BOARDS = [{ id: "blue", name: "Blau" }, { id: "wood", name: "Holz" }, { id: "green", name: "Grün" }];

  let values = { board: "blue", look: "auto", ...Object.fromEntries(SWITCHES.map((s) => [s.id, s.on])) };
  try {
    const old = JSON.parse(localStorage.getItem("schach-abenteuer")); // früher stand dort nur der Ton
    if (old?.sound === false) values.sound = false;
    values = { ...values, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch { /* noch nichts eingestellt */ }

  const root = document.documentElement;
  function apply() {
    for (const { id } of SWITCHES) {
      root.classList.toggle(`no-${id}`, !values[id]);
      root.classList.toggle(`is-${id}`, values[id]);
    }
    root.dataset.board = values.board;
    Theme.set(values.look);
  }
  const listeners = [];
  function set(id, value) {
    values[id] = value;
    try { localStorage.setItem(KEY, JSON.stringify(values)); } catch { /* Speichern nicht erlaubt */ }
    apply();
    for (const listener of listeners) listener(id);
  }

  function open() {
    document.getElementById("settings-list").innerHTML = GROUPS.map((group) => `<ul class="group">${group.filter((s) => !s.hidden).map(({ id, name, text, tile }) =>
      `<li><label>${Icons.tile(...tile)}<span><b>${name}</b>${text ? `<small>${text}</small>` : ""}</span><input type="checkbox" role="switch" data-id="${id}" ${values[id] ? "checked" : ""}></label></li>`).join("")}</ul>`).join("");
    document.getElementById("settings-look").innerHTML = LOOKS.map(({ id, name }) =>
      `<button type="button" data-set="look" data-value="${id}" aria-pressed="${values.look === id}">${name}</button>`).join("");
    document.getElementById("settings-board").innerHTML = BOARDS.map(({ id, name }) =>
      `<button type="button" data-set="board" data-value="${id}" data-board="${id}" aria-pressed="${values.board === id}"><i aria-hidden="true"></i>${name}<span>${Icons.line("check")}</span></button>`).join("");
    document.getElementById("settings").showModal();
  }

  const box = document.getElementById("settings");
  box.addEventListener("change", (e) => { if (e.target.dataset.id) set(e.target.dataset.id, e.target.checked); });
  box.addEventListener("click", (e) => {
    if (e.target === box) box.close(); // daneben getippt
    const choice = e.target.closest("button[data-set]");
    if (!choice) return;
    set(choice.dataset.set, choice.dataset.value);
    for (const button of choice.parentElement.children) button.setAttribute("aria-pressed", button === choice);
  });
  window.addEventListener("hashchange", () => { if (box.open) box.close(); });
  for (const button of document.querySelectorAll(".open-settings")) button.addEventListener("click", open);
  apply();

  return { listed: () => [...SWITCHES.filter((s) => values[s.id]).map((s) => s.id), values.look, values.board], on: (id) => values[id], onChange: (listener) => listeners.push(listener) };
})();
