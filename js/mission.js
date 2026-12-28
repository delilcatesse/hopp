// Der Tagesauftrag: ein Ziel für die nächste Partie gegen Knurr. So wird aus dem Geübten
// etwas, das man im Spiel wirklich anwendet. Ein Auftrag prüft sich selbst an der Zugfolge.
const Mission = (() => {
  const { VALUE } = Motifs;
  const material = (chess) => chess.board().flat().reduce((sum, p) => sum + (p && p.type !== "k" ? VALUE[p.type] * (p.color === "w" ? 1 : -1) : 0), 0);

  // check bekommt { own, turns, result } und sagt "done", "failed" oder "open".
  //   own = eigene Züge, turns = Stellungen, in denen man dran war, result = "won" | "lost" | "draw" | null
  const ALL = [
    {
      id: "sicher", short: "nichts verschenken", text: "Verlier 15 Züge lang keine Figur umsonst", why: "Frag dich vor jedem Zug: Was droht Knurr?",
      check({ turns, result }) {
        for (let i = 1; i < turns.length; i++) {
          const before = Math.min(turns[i - 1].raw, turns[i - 1].possible);
          if (turns[i].possible <= before - 2) return "failed";
        }
        return result === "lost" ? "failed" : turns.length > 15 || result === "won" ? "done" : "open";
      },
    },
    {
      id: "rochade", short: "Rochade bis Zug 10", text: "Rochiere spätestens in Zug 10", why: "Danach steht dein König sicher, und dein Turm spielt mit.",
      check({ own, result }) {
        if (own.slice(0, 10).some((m) => m.san.startsWith("O-O"))) return "done";
        return own.length >= 10 || result ? "failed" : "open";
      },
    },
    {
      id: "raus", short: "alle Figuren raus", text: "Hol bis Zug 12 alle Springer und Läufer raus", why: "Mit dem ganzen Team greift es sich leichter an.",
      check({ own, turns, result }) {
        const home = { b1: "n", g1: "n", c1: "b", f1: "b" };
        const isOut = ({ chess }) => Object.entries(home).every(([square, type]) => { const p = chess.get(square); return !(p && p.color === "w" && p.type === type); });
        if (turns.slice(0, 13).some(isOut)) return "done";
        return own.length >= 12 || result ? "failed" : "open";
      },
    },
    {
      id: "jagd", short: "3 Punkte Vorsprung", text: "Hol dir 3 Punkte Vorsprung, zum Beispiel eine Figur", why: "Schau vor jedem Zug: Was steht bei Knurr ungeschützt?",
      check({ turns, result }) {
        if (turns.some((t) => t.raw >= 3)) return "done";
        return result ? "failed" : "open";
      },
    },
    {
      id: "matt", short: "Knurr mattsetzen", text: "Setz Knurr matt, ohne dass es Patt wird", why: "Prüf vor jedem Zug: Hat Knurr danach noch ein Feld?",
      check: ({ result }) => (result === "won" ? "done" : result ? "failed" : "open"),
    },
  ];
  // Welcher Auftrag hilft gegen welchen Fehler aus dem Rückblick?
  const AGAINST = { loose: "sicher", danger: "sicher", missed: "jagd", mate: "matt", stalemate: "matt", plan: "raus" };

  // Material, wenn man den besten Schlagabtausch noch spielt. Gemerkt, weil sonst nach
  // jedem Zug die ganze Partie neu gerechnet würde.
  const known = new Map();
  function possible(chess) {
    const fen = chess.fen();
    if (!known.has(fen)) known.set(fen, material(chess) + Judge.bestCapture(chess).gain);
    return known.get(fen);
  }

  const get = (id) => ALL.find((m) => m.id === id);

  // Sucht den Auftrag für heute aus: gegen den letzten eigenen Fehler, sonst der Reihe nach.
  // Der von gestern kommt nicht gleich noch einmal, wenn er geschafft wurde.
  function pick(day, mistakes, last) {
    const wanted = mistakes.map((kind) => AGAINST[kind]).find((id) => id && !(last?.done && last.id === id));
    if (wanted) return wanted;
    const before = last ? ALL.findIndex((m) => m.id === last.id) : day;
    return ALL[(before + 1) % ALL.length].id;
  }

  // Spielt die Partie nach und prüft den Auftrag.
  function check(id, fen, line) {
    const chess = new Chess(fen);
    const own = [];
    const turns = [];
    const look = () => { if (chess.turn() === "w") { const now = new Chess(chess.fen()); turns.push({ raw: material(now), get possible() { return possible(now); }, chess: now }); } };
    look();
    for (const san of line) {
      const mine = chess.turn() === "w";
      const move = chess.move(san);
      if (mine) own.push(move);
      look();
    }
    const result = !chess.isGameOver() ? null : !chess.isCheckmate() ? "draw" : chess.turn() === "b" ? "won" : "lost";
    return get(id).check({ own, turns, result });
  }

  return { ALL, get, pick, check };
})();

if (typeof module !== "undefined") module.exports = Mission;
