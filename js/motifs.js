// Erkennt, welcher Trick in einem Zug steckt, und erklärt ihn in einem Satz.
// Rückgabe: { kind, aims: [Felder der Ziele], text } oder null.
const Motifs = (() => {
  const VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
  const WHO = { p: "der Bauer", n: "der Springer", b: "der Läufer", r: "der Turm", q: "die Dame", k: "der König" };
  const WHOM = { p: "den Bauern", n: "den Springer", b: "den Läufer", r: "den Turm", q: "die Dame", k: "den König" };
  const MINE = { p: "Dein Bauer", n: "Dein Springer", b: "Dein Läufer", r: "Dein Turm", q: "Deine Dame", k: "Dein König" };
  const big = (text) => text[0].toUpperCase() + text.slice(1);
  const it = (type) => (type === "q" ? "sie" : "er");

  const DIAGONAL = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const STRAIGHT = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const lines = { b: DIAGONAL, r: STRAIGHT, q: [...DIAGONAL, ...STRAIGHT] };
  const shift = (name, dx, dy) => {
    const x = name.charCodeAt(0) - 97 + dx;
    const y = Number(name[1]) + dy;
    return x < 0 || x > 7 || y < 1 || y > 8 ? null : "abcdefgh"[x] + y;
  };
  const allSquares = Array.from({ length: 64 }, (_, i) => "abcdefgh"[i % 8] + (8 - (i >> 3)));

  // Felder, die die Figur auf "from" angreift.
  function reach(chess, from) {
    const color = chess.get(from).color;
    return allSquares.filter((s) => chess.attackers(s, color).includes(from));
  }
  const isGuarded = (chess, square) => chess.attackers(square, chess.get(square).color).length > 0;
  const isEnemy = (chess, square) => chess.get(square)?.color === "b";

  // Die ersten zwei schwarzen Figuren hintereinander auf einer Linie.
  function pairsOnLines(chess, from) {
    const { type } = chess.get(from);
    const pairs = [];
    for (const [dx, dy] of lines[type] || []) {
      const hit = [];
      for (let s = shift(from, dx, dy); s && hit.length < 2; s = shift(s, dx, dy)) {
        if (!chess.get(s)) continue;
        if (!isEnemy(chess, s)) break;
        hit.push(s);
      }
      if (hit.length === 2) pairs.push(hit);
    }
    return pairs;
  }

  // Eigene Figuren, die Knurr mit Gewinn schlagen könnte
  function inDanger(chess) {
    const list = [];
    for (const p of chess.board().flat()) {
      if (!p || p.color !== "w" || p.type === "k") continue;
      const attackers = chess.attackers(p.square, "b");
      if (!attackers.length) continue;
      const cheapest = Math.min(...attackers.map((s) => VALUE[chess.get(s).type]));
      const guarded = chess.attackers(p.square, "w").length > 0;
      if (!guarded || cheapest < VALUE[p.type]) list.push(p.square);
    }
    return list;
  }

  // Was könnte Knurr tun, wenn du jetzt aussetzen würdest? Liefert seinen Mattzug oder null.
  function mateThreat(chess) {
    if (chess.turn() === "w" && chess.inCheck()) return null;
    const [placement, , ...rest] = chess.fen().split(" ");
    rest[1] = "-";
    try {
      const passed = new (chess.constructor)([placement, "b", ...rest].join(" "));
      return passed.moves({ verbose: true }).find((m) => m.san.endsWith("#")) || null;
    } catch { return null; }
  }

  // Freibauer: Kein gegnerischer Bauer kann ihn aufhalten oder schlagen.
  function isPassed(chess, square) {
    const x = square.charCodeAt(0) - 97;
    return !allSquares.some((s) => {
      const p = chess.get(s);
      return p?.type === "p" && p.color === "b" && Math.abs(s.charCodeAt(0) - 97 - x) <= 1 && Number(s[1]) > Number(square[1]);
    });
  }

  // Beschreibt einen ruhigen Zug mit dem, was er wirklich tut.
  function plain(before, after, move) {
    const me = MINE[move.piece];
    const targets = reach(after, move.to).filter((s) => isEnemy(after, s) && after.get(s).type !== "k" && (VALUE[after.get(s).type] > VALUE[move.piece] || !isGuarded(after, s)));
    if (targets.length) return { text: `${me} geht nach ${move.to} und greift ${WHOM[after.get(targets[0]).type]} auf ${targets[0]} an.`, aims: [targets[0]] };
    const pieces = allSquares.filter((s) => after.get(s) && !"kp".includes(after.get(s).type)).length;
    if (move.piece === "p") {
      const left = 8 - Number(move.to[1]);
      if (isPassed(after, move.to) && pieces <= 6) return { text: `Dein Bauer auf ${move.to} ist ein Freibauer: Kein anderer Bauer hält ihn auf. Noch ${left} ${left === 1 ? "Feld" : "Felder"} bis zur Dame!`, aims: [] };
      if (pieces >= 10 && "cdef".includes(move.to[0])) return { text: `Bauer nach ${move.to}: Er kämpft um die Mitte und macht Platz für deine Figuren.`, aims: [] };
      return { text: `Bauer nach ${move.to}: ein ruhiger Schritt nach vorn.`, aims: [], vague: true };
    }
    if (move.piece === "k") return { text: Number(move.to[1]) > Number(move.from[1]) ? `König nach ${move.to}: Im Endspiel gehört der König nach vorn zu den Bauern.` : `König nach ${move.to}: Dort steht er richtig, um Knurr aufzuhalten.`, aims: [], vague: true };
    const growth = reach(after, move.to).length - reach(before, move.from).length;
    if (move.from[1] === "1" && "nb".includes(move.piece)) return { text: `${me} schläft noch auf der Grundreihe. Hol ${it(move.piece) === "sie" ? "sie" : "ihn"} nach ${move.to} ins Spiel!`, aims: [] };
    if (growth > 0) return { text: `${me} sieht auf ${move.to} ${growth} Felder mehr als vorher.`, aims: [], vague: true };
    return { text: `${me} geht nach ${move.to}: Von dort aus hilft ${it(move.piece)} den anderen.`, aims: [], vague: true };
  }

  const find = {
    // Eine Figur schlagen, die niemand beschützt
    hanging(before, after, move) {
      if (!move.captured || move.captured === "p") return null;
      if (after.moves({ verbose: true }).some((m) => m.to === move.to)) return null;
      return { aims: [move.to], text: `${big(WHO[move.captured])} auf ${move.to} hat keinen Beschützer. ${MINE[move.piece]} nimmt ${move.captured === "q" ? "sie" : "ihn"} umsonst.` };
    },

    // Zwei Ziele auf einmal
    fork(before, after, move) {
      const piece = after.get(move.to);
      const aims = reach(after, move.to).filter((s) => {
        if (!isEnemy(after, s)) return false;
        const { type } = after.get(s);
        return VALUE[type] > VALUE[piece.type] || (type !== "p" && !isGuarded(after, s));
      });
      if (aims.length < 2) return null;
      const names = aims.map((s) => WHOM[after.get(s).type]);
      const list = names.length === 2 && names[0] === names[1] ? `zwei ${{ r: "Türme", n: "Springer", b: "Läufer" }[after.get(aims[0]).type]}` : `${names.slice(0, -1).join(", ")} und ${names.at(-1)}`;
      return { aims, text: `Gabel! ${MINE[piece.type]} greift ${list} gleichzeitig an. Alles retten kann Knurr nicht.` };
    },

    // Die vordere Figur darf nicht weg, weil dahinter etwas Wertvolleres steht
    pin(before, after, move) {
      for (const [front, behind] of pairsOnLines(after, move.to)) {
        const a = after.get(front).type;
        const b = after.get(behind).type;
        if (a === "p" || VALUE[b] <= VALUE[a]) continue;
        const why = b === "k" ? `Dahinter steht Knurrs König, also darf ${it(a)} nicht weg.` : `Geht ${it(a)} weg, fällt ${WHO[b]} dahinter.`;
        return { aims: [front, behind], text: `Fesselung! ${big(WHO[a])} auf ${front} steckt fest. ${why}` };
      }
      return null;
    },

    // Die vordere, wertvollere Figur muss weg, dann fällt die dahinter
    skewer(before, after, move) {
      for (const [front, behind] of pairsOnLines(after, move.to)) {
        const a = after.get(front).type;
        const b = after.get(behind).type;
        if (b === "p" || VALUE[a] <= VALUE[b]) continue;
        return { aims: [front, behind], text: `Spieß! ${big(WHO[a])} muss weg, und dahinter steht ${WHO[b]}.` };
      }
      return null;
    },

    // Eine Figur geht weg und macht einer anderen den Weg frei
    discovered(before, after, move) {
      for (const from of allSquares) {
        const piece = after.get(from);
        if (from === move.to || piece?.color !== "w" || !lines[piece.type] || !before.get(from)) continue;
        const old = reach(before, from);
        const aim = reach(after, from).find((s) => isEnemy(after, s) && !old.includes(s) && after.get(s).type !== "p");
        if (aim) return { aims: [aim], helper: from, text: `Abzug! ${MINE[move.piece]} geht weg und macht den Weg frei. Jetzt greift ${{ q: "deine Dame", r: "dein Turm", b: "dein Läufer" }[piece.type]} ${WHOM[after.get(aim).type]} an.` };
      }
      return null;
    },

    // Eine Drohung abwehren: Matt verhindern oder eine bedrohte Figur retten
    defend(before, after, move) {
      const threat = mateThreat(before);
      const name = { p: "Bauer", n: "Springer", b: "Läufer", r: "Turm", q: "Dame", k: "König" };
      if (threat && !after.isCheckmate()) return { aims: [threat.to], text: `Knurr drohte Matt mit ${name[threat.piece]} nach ${threat.to}! ${MINE[move.piece]} nach ${move.to} verhindert das.` };
      const saved = inDanger(before).filter((s) => VALUE[before.get(s).type] >= 3).find((s) => (s === move.from ? !inDanger(after).includes(move.to) : after.get(s) && !inDanger(after).includes(s)));
      if (!saved || inDanger(after).some((s) => VALUE[after.get(s).type] >= 3)) return null;
      const { type } = before.get(saved);
      const how = saved === move.from ? `Auf ${move.to} ist ${it(type)} sicher.` : `${MINE[move.piece]} nach ${move.to} rettet ${type === "q" ? "sie" : "ihn"}.`;
      return { aims: [saved], text: `Knurr wollte ${{ p: "deinen Bauern", n: "deinen Springer", b: "deinen Läufer", r: "deinen Turm", q: "deine Dame" }[type]} auf ${saved} schlagen. ${how}` };
    },

    // Günstig tauschen: mit dem Billigeren das Wertvollere schlagen
    trade(before, after, move) {
      if (!move.captured || VALUE[move.captured] <= VALUE[move.piece] || move.piece === "k") return null;
      if (!after.moves({ verbose: true }).some((m) => m.to === move.to)) return null; // ungeschützt ist "hanging"
      return { aims: [move.to], text: `${MINE[move.piece]} (${VALUE[move.piece]}) nimmt ${WHOM[move.captured]} (${VALUE[move.captured]}). Auch wenn Knurr zurückschlägt, hast du mehr gewonnen als verloren.` };
    },

    // ---------- Ruhige Züge mit einer Idee (Mittelspiel) ----------
    // Turm auf eine offene Linie oder auf die siebte Reihe
    file(before, after, move) {
      if (move.piece !== "r" || move.captured || after.inCheck()) return null;
      const pawns = (chess, letter, color) => allSquares.filter((s) => s[0] === letter && chess.get(s)?.type === "p" && chess.get(s).color === color).length;
      if (move.to[1] === "7" && move.from[1] !== "7") return { aims: [], zone: allSquares.filter((s) => s[1] === "7"), text: `Turm nach ${move.to}: Auf der siebten Reihe greift er Bauern an und engt Knurrs König ein.` };
      if (move.to[0] === move.from[0] || pawns(after, move.to[0], "w") || !pawns(before, move.from[0], "w")) return null;
      const open = !pawns(after, move.to[0], "b");
      return { aims: [], zone: allSquares.filter((s) => s[0] === move.to[0]), text: `Turm nach ${move.to}: Die ${move.to[0]}-Linie ist ${open ? "offen" : "halb offen"}. Hier sieht er weit und kann eindringen.` };
    },

    // Springer auf ein Feld, von dem ihn kein Bauer vertreiben kann
    outpost(before, after, move) {
      const rank = Number(move.to[1]);
      if (move.piece !== "n" || move.captured || after.inCheck() || rank < 4 || rank > 6 || !"cdef".includes(move.to[0])) return null;
      const guards = after.attackers(move.to, "w").filter((s) => after.get(s).type === "p");
      const x = move.to.charCodeAt(0);
      const chaser = allSquares.some((s) => after.get(s)?.type === "p" && after.get(s).color === "b" && Math.abs(s.charCodeAt(0) - x) === 1 && Number(s[1]) > rank);
      if (!guards.length || chaser) return null;
      return { aims: guards, text: `Ein Vorposten! Auf ${move.to} beschützt ihn dein Bauer, und kein Bauer von Knurr kann den Springer je vertreiben.` };
    },

    // Bauernhebel: ein Bauer greift Knurrs Bauernkette an
    lever(before, after, move) {
      if (move.piece !== "p" || move.captured || !"cdef".includes(move.to[0])) return null;
      const aims = reach(after, move.to).filter((s) => after.get(s)?.type === "p" && isEnemy(after, s));
      if (!aims.length || Number(move.to[1]) < 4) return null;
      return { aims, text: `Der Hebel! Dein Bauer greift ${aims.length > 1 ? "zwei Bauern" : `den Bauern auf ${aims[0]}`} an und öffnet Linien für deine Figuren.` };
    },

    // Eine Figur, die wenig sieht, auf ein deutlich besseres Feld stellen
    improve(before, after, move) {
      if (!"nb".includes(move.piece) || move.captured || after.inCheck()) return null;
      const was = reach(before, move.from).length;
      const now = reach(after, move.to).length;
      if (now - was < 3 || was > 5) return null;
      return { aims: [], zone: reach(after, move.to), text: `${MINE[move.piece]} sah auf ${move.from} nur ${was} Felder. Auf ${move.to} sind es ${now}. Jetzt spielt er mit!` };
    },

    mate(before, after, move) {
      if (!after.isCheckmate()) return null;
      const king = allSquares.find((s) => after.get(s)?.type === "k" && isEnemy(after, s));
      const helpers = after.attackers(move.to, "w");
      const helper = helpers.length ? ` ${big(WHO[after.get(helpers[0]).type])} auf ${helpers[0]} hilft dabei.` : "";
      return { aims: [king], text: `Schachmatt! ${MINE[after.get(move.to).type]} greift an, und Knurr hat kein Feld mehr.${helper}` };
    },
  };

  const analyse = (kind, before, after, move) => {
    const found = find[kind]?.(before, after, move);
    return found ? { kind, ...found } : null;
  };

  return { analyse, plain, inDanger, mateThreat, reach, WHO, WHOM, MINE, VALUE };
})();

if (typeof module !== "undefined") module.exports = Motifs;
