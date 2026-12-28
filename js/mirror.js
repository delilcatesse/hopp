// Spielen mit Schwarz: Innen hat der Spieler IMMER Weiß und steht unten. Spielt er
// Schwarz, wird die Stellung gespiegelt (Farben getauscht, Reihe 1 wird Reihe 8).
// Erst bei der Anzeige dreht stage.js Farben, Brett und Feldnamen wieder zurück.

// Spiegelt alle Feldnamen und Züge in einem Text: "Springer nach f6" <-> "Springer nach f3"
const mirrorText = (text) => text.replace(/([a-hRNBQ])([1-8])/g, (_, file, rank) => file + (9 - rank));

function mirrorFen(fen) {
  const swap = (text) => [...text].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join("");
  const [board, turn, castling, passant, ...rest] = fen.split(" ");
  return [
    board.split("/").reverse().map(swap).join("/"),
    turn === "w" ? "b" : "w",
    castling === "-" ? "-" : [...swap(castling)].sort().join(""),
    passant === "-" ? "-" : mirrorText(passant),
    ...rest,
  ].join(" ");
}

// Macht aus einem Level, das aus Sicht von Schwarz geschrieben ist, ein gespiegeltes.
function asBlack(part, name = "") {
  if (typeof part === "string") return name === "fen" ? mirrorFen(part) : ["id", "key", "name"].includes(name) ? part : mirrorText(part);
  if (Array.isArray(part)) return part.map((p) => asBlack(p, name));
  if (part && typeof part === "object") {
    const result = Object.fromEntries(Object.entries(part).map(([key, value]) => [mirrorText(key), asBlack(value, key)]));
    return name === "" ? { ...result, side: "b" } : result;
  }
  return part;
}

if (typeof module !== "undefined") module.exports = { mirrorText, mirrorFen, asBlack };
