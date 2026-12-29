// Was sind die Figuren wert? Eine Übersicht zum Nachschlagen und die Rechnung unter dem Brett.
const Worth = (() => {
  const VALUE = Judge.VALUE;
  const NAME = { p: "Bauer", n: "Springer", b: "Läufer", r: "Turm", q: "Dame", k: "König" };
  const sum = (list) => list.reduce((all, type) => all + VALUE[type], 0);
  const byValue = (list) => [...list].sort((a, b) => VALUE[b] - VALUE[a]);

  // ---------- Übersicht ----------
  // Jeder Wert steht als Reihe von Bauern da, so sieht man ihn auf einen Blick.
  function open() {
    $("worth-list").innerHTML = ["p", "n", "b", "r", "q", "k"].map((type) => `<li>${Pieces.chess("w", type)}<span><b>${NAME[type]}</b><span class="pawns" aria-hidden="true">${type === "k" ? "" : Pieces.shape("p").repeat(VALUE[type])}</span></span><strong>${type === "k" ? "unbezahlbar" : VALUE[type]}</strong></li>`).join("");
    if (!$("worth").open) $("worth").showModal();
  }
  for (const id of ["worth-open", "ledger"]) $(id).addEventListener("click", open);
  window.addEventListener("hashchange", () => { if ($("worth").open) $("worth").close(); });

  // ---------- Rechnung ----------
  // Wer schlägt auf diesem Feld noch weiter, solange es sich lohnt? Der Kleinste zuerst.
  // Liefert, was der Reihe nach fällt, beginnend mit der Seite am Zug.
  function swaps(chess, square) {
    const move = chess.moves({ verbose: true }).filter((m) => m.captured && m.to === square).sort((a, b) => VALUE[a.piece] - VALUE[b.piece])[0];
    if (!move) return { gain: 0, falls: [] };
    chess.move(move);
    const rest = swaps(chess, square);
    chess.undo();
    const gain = VALUE[move.captured] - rest.gain;
    return gain > 0 ? { gain, falls: [move.captured, ...rest.falls] } : { gain: 0, falls: [] };
  }
  // moves = gespielte Züge, chess = Stellung danach. Der Spieler ist immer Weiß.
  function count(moves, chess) {
    const give = [], get = [];
    for (const m of moves) if (m.captured) (m.color === "w" ? get : give).push(m.captured);
    const mate = chess.isCheckmate();
    if (!mate && moves.length && moves.at(-1).captured) swaps(chess, moves.at(-1).to).falls.forEach((type, i) => (i % 2 ? get : give).push(type));
    return { give: byValue(give), get: byValue(get), mate, total: sum(get) - sum(give) };
  }

  const pieces = (list) => list.map((type) => `<i>${Pieces.shape(type)}</i>`).join("");
  function show(left, right, end, label) {
    $("ledger").hidden = false;
    $("ledger").setAttribute("aria-label", label);
    $("ledger").innerHTML = `<span><small>${left[0]}</small>${left[1]}</span><span><small>${right[0]}</small>${right[1]}</span>${end}`;
  }
  const hide = () => { $("ledger").hidden = true; };
  const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "±0");
  const words = (list) => list.map((type) => NAME[type]).join(", ") || "nichts";

  // In den Aufgaben: Was kostet der Zug, was bringt er?
  function bill(moves, chess) {
    const { give, get, mate, total } = count(moves, chess);
    if (!give.length && !get.length) { hide(); return; }
    const side = (list) => (list.length ? `${pieces(list)}<b>${sum(list)}</b>` : "<b>nichts</b>");
    show(["Du gibst", side(give)], ["Du bekommst", side(get)], `<em class="${mate || total > 0 ? "up" : total < 0 ? "down" : ""}">${mate ? "Matt!" : signed(total)}</em>`,
      `Du gibst ${words(give)}, du bekommst ${words(get)}. ${mate ? "Matt!" : `Macht ${signed(total)}.`} Tippen zeigt alle Werte.`);
  }
  // In den Partien: Was wurde schon geschlagen, und wer hat mehr auf dem Brett?
  function prey(chess) {
    const fallen = (color) => byValue(chess.history({ verbose: true }).filter((m) => m.color === color && m.captured).map((m) => m.captured));
    const [mine, his] = [fallen("w"), fallen("b")];
    if (!mine.length && !his.length) { hide(); return; }
    const total = chess.board().flat().reduce((all, p) => all + (p ? VALUE[p.type] * (p.color === "w" ? 1 : -1) : 0), 0);
    show(["Du hast", pieces(mine) || "–"], ["Knurr hat", pieces(his) || "–"], `<em class="${total > 0 ? "up" : total < 0 ? "down" : ""}">${signed(total)}</em>`,
      `Du hast geschlagen: ${words(mine)}. Knurr: ${words(his)}. Vorsprung ${signed(total)}. Tippen zeigt alle Werte.`);
  }

  return { open, count, bill, prey, hide };
})();
