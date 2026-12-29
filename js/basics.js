// Die Grundlagen für alle, die bei null anfangen: erst jede Figur auf einem kleinen Brett
// (levels.js), dann die Regeln auf dem großen, zum Schluss eine sanfte erste Partie.
const RULE_LEVELS = [
  {
    id: "felder", fields: true, // field-game.js
    name: "Felder haben Namen",
    lesson: "Erst der Buchstabe, dann die Zahl: e4 ist Spalte e, Reihe 4. So sagt dir die App, wohin eine Figur geht.",
  },
  {
    id: "regeln-1",
    name: "Schach!",
    text: "Schach heißt: Dein König wird angegriffen. Du musst ihn sofort retten. Dafür gibt es drei Wege.",
    question: "Dein König steht im Schach! Wie rettest du ihn?",
    lesson: "Schach? Drei Fragen: Kann ich schlagen? Kann ich etwas dazwischenstellen? Wohin kann der König laufen?",
    show: [
      { fen: "4r1k1/5ppp/8/8/8/8/3P1PPP/4K3 w - - 0 1", best: ["Kd1"], ok: ["Kf1"], aims: [["e1"]], why: "Weg 1: Weglaufen. Der Turm sieht die ganze e-Linie, also geht der König zur Seite." },
      { fen: "6k1/5ppp/8/8/8/4R3/5PPP/r5K1 w - - 0 1", best: ["Re1"], aims: [["g1"]], why: "Weg 2: Dazwischenstellen. Dein Turm versperrt Knurrs Turm den Weg." },
      { fen: "6k1/5ppp/8/8/8/1B6/5PPP/3r2K1 w - - 0 1", best: ["Bxd1"], aims: [["g1"]], why: "Weg 3: Schlagen. Dein Läufer nimmt den Angreifer einfach weg. Das ist oft am besten!" },
    ],
    ask: [
      { fen: "6k1/5ppp/8/8/4q3/3P4/5PPP/4K3 w - - 0 1", best: ["dxe4"], ok: ["Kd1", "Kd2", "Kf1"], ask: "Knurrs Dame gibt Schach! Was tust du?", tip: "Bauern schlagen schräg. Wer steht neben der Dame?", why: "Dein Bauer schlägt die Dame. Schach vorbei, und Knurrs beste Figur ist weg!" },
      { fen: "6k1/5ppp/8/8/8/5n2/5P1P/6K1 w - - 0 1", best: ["Kg2"], ok: ["Kf1", "Kh1"], ask: "Der Springer gibt Schach. Wohin mit dem König?", tip: "Einem Springer kann man nichts in den Weg stellen: Er springt drüber.", why: "Auf g2 ist dein König sicher und greift sogar selbst den Springer an." },
      { fen: "3r2k1/5ppp/8/8/8/2B5/5PPP/3K4 w - - 0 1", best: ["Bd2"], ok: ["Kc1", "Kc2", "Ke1", "Ke2"], ask: "Rette deinen König vor dem Turm!", tip: "Kann dein Läufer sich dazwischenstellen, ohne geschlagen zu werden?", why: "Der Läufer stellt sich dazwischen, und der König beschützt ihn." },
    ],
    alone: [
      { fen: "4k3/8/8/8/1b6/8/1PP2PPP/4K3 w - - 0 1", best: ["c3"], ok: ["Kd1", "Ke2", "Kf1"], tip: "Auch ein Bauer kann sich dazwischenstellen.", why: "Der kleine Bauer versperrt den Weg und greift den Läufer gleich an." },
      { fen: "4k3/8/8/8/8/2n5/1P3PPP/3K4 w - - 0 1", best: ["bxc3"], ok: ["Kc1", "Kc2", "Kd2", "Ke1"], tip: "Kann jemand den Springer schlagen?", why: "Dein Bauer schlägt den Angreifer. Gefahr vorbei!" },
      { fen: "3rk3/8/8/8/8/4B3/5PPP/3K4 w - - 0 1", best: ["Ke2"], ok: ["Bd2", "Ke1", "Kc2", "Kc1"], tip: "Laufen oder dazwischenstellen, beides geht. Nur nicht dort, wo es Knurr etwas schenkt.", why: "Der König verlässt die d-Linie und beschützt dabei den Läufer." },
    ],
  },
  {
    id: "regeln-2",
    name: "Was ist mehr wert?",
    card: true,
    text: "Nicht jede Figur ist gleich stark: Bauer 1, Springer und Läufer 3, Turm 5, Dame 9.",
    question: "Du kannst zwei Figuren schlagen. Welche bringt mehr?",
    meh: "Das geht auch. Aber eine andere Figur ist mehr wert, oder sie steht ohne Schutz da.",
    lesson: "Bauer 1, Springer und Läufer 3, Turm 5, Dame 9. Und schau immer, ob jemand zurückschlägt.",
    show: [
      { fen: "6k1/5ppp/8/1r6/4q3/2N4P/5PP1/6K1 w - - 0 1", best: ["Nxe4"], aims: [["e4", "b5"]], why: "Dein Springer könnte den Turm (5) oder die Dame (9) schlagen. Die Dame ist fast doppelt so viel wert!" },
    ],
    ask: [
      { fen: "6k1/5ppp/8/2b1r3/3P4/8/5PPP/6K1 w - - 0 1", best: ["dxe5"], ask: "Läufer oder Turm?", tip: "Der Läufer zählt 3. Und der Turm?", why: "Der Turm zählt 5, der Läufer nur 3." },
      { fen: "6k1/5pp1/7p/n3R2q/8/8/5PPP/6K1 w - - 0 1", best: ["Rxh5"], ask: "Dein Turm hat die Wahl. Was schlägt er?", tip: "Eine der beiden zählt 9.", why: "Die Dame zählt 9, der Springer 3." },
      { fen: "6k1/5ppp/3p4/2b5/7n/2R3B1/5PPP/6K1 w - - 0 1", best: ["Bxh4"], ask: "Beide zählen 3. Aber nur eine ist wirklich umsonst!", tip: "Schau, ob ein Bauer von Knurr zurückschlagen würde.", why: "Den Läufer beschützt ein Bauer, dein Turm wäre dann weg. Der Springer steht ganz allein." },
    ],
    alone: [
      { fen: "6k1/5p1p/6p1/3n1q2/4P3/8/5PPP/6K1 w - - 0 1", best: ["exf5"], tip: "Zähl die Punkte.", why: "Die Dame für einen Bauern! Mehr geht nicht." },
      { fen: "6k1/5ppp/8/1q1r4/2P5/8/5PPP/6K1 w - - 0 1", best: ["cxb5"], tip: "Turm 5, Dame 9.", why: "Die Dame zählt mehr als der Turm." },
      { fen: "6k1/5ppp/4p3/3b4/8/1n1N4/P4PPP/3R2K1 w - - 0 1", best: ["axb3"], tip: "Den Läufer auf d5 beschützt ein Bauer.", why: "Dein Bauer holt den Springer, und keiner schlägt zurück, ohne dafür zu bezahlen." },
    ],
  },
  {
    id: "regeln-3",
    name: "Schachmatt",
    text: "Matt heißt: Der König ist angegriffen und kann sich nicht mehr retten. Damit hast du gewonnen!",
    question: "Ein Zug, und Knurr ist matt. Findest du ihn?",
    lesson: "Matt = Schach, und keiner der drei Wege hilft: nicht laufen, nicht dazwischenstellen, nicht schlagen.",
    show: [
      { fen: "6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1", line: ["Rd8#"], why: "Der Turm gibt Schach. Knurrs König will weg, aber seine eigenen Bauern stehen im Weg. Matt!" },
    ],
    ask: [
      { fen: "k7/8/1K6/8/8/8/8/7R w - - 0 1", line: ["Rh8#"], tip: "Dein König bewacht schon a7 und b7. Es fehlt nur noch das Schach.", why: "Dein König nimmt Knurr die Felder weg, der Turm gibt Schach. Zusammen seid ihr stark!" },
      { fen: "6k1/8/6K1/8/8/8/3Q4/8 w - - 0 1", line: ["Qd8#"], tip: "Knurr klebt an der oberen Reihe. Wie kommt deine Dame dorthin?", why: "Oben gibt die Dame Schach, unten wartet dein König." },
      { fen: "3k4/7R/8/8/8/8/8/K5R1 w - - 0 1", line: ["Rg8#"], tip: "Ein Turm versperrt schon die siebte Reihe.", why: "Ein Turm versperrt die Reihe, der andere gibt Schach. Diesen Trick brauchst du noch oft!" },
    ],
    alone: [
      { fen: "4k3/R7/4K3/8/8/8/8/8 w - - 0 1", line: ["Ra8#"], tip: "Dein König steht schon genau gegenüber." },
      { fen: "7k/8/5QK1/8/8/8/8/8 w - - 0 1", line: ["Qg7#"], tip: "Geh mit der Dame ganz nah heran. Dein König beschützt sie." },
      { fen: "2k5/8/2K5/8/8/8/8/5R2 w - - 0 1", line: ["Rf8#"], tip: "Obere Reihe!" },
    ],
  },
  {
    id: "regeln-4",
    name: "Die Rochade",
    text: "Einmal pro Partie dürfen König und Turm zusammen ziehen. Der König geht zwei Felder zum Turm, der Turm springt drüber.",
    question: "Bring deinen König in Sicherheit!",
    meh: "Das geht, aber hier willst du rochieren: Zieh den König zwei Felder zur Seite.",
    lesson: "Rochade: König zwei Felder zum Turm. Nur wenn beide noch nie gezogen haben, nichts dazwischensteht und kein Schach im Spiel ist.",
    show: [
      { fen: "4k3/pppppppp/8/8/8/8/PPPPPPPP/4K2R w K - 0 1", best: ["O-O"], aims: [["g1"]], why: "Der König geht zwei Felder nach rechts, der Turm stellt sich daneben. Ein Zug, zwei Figuren!" },
    ],
    ask: [
      { fen: "4k3/pppppppp/8/8/8/8/PPPPPPPP/R3K3 w Q - 0 1", best: ["O-O-O"], ask: "Das geht auch zur anderen Seite!", tip: "Zieh den König zwei Felder zum Turm.", why: "Das ist die lange Rochade." },
      { fen: "4k3/ppp2ppp/b7/8/8/8/PPP2PPP/R3K2R w KQ - 0 1", best: ["O-O-O"], ask: "Eine Seite ist verboten. Welche geht?", tip: "Der Läufer bewacht f1. Über ein bewachtes Feld darf der König nicht gehen.", why: "Rechts müsste der König über f1 laufen, und das sieht der Läufer. Links ist alles frei." },
    ],
    alone: [
      { fen: "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4", best: ["O-O"], tip: "Springer und Läufer sind schon draußen. Der Weg ist frei.", why: "So sieht es in echten Partien aus. Nach vier Zügen steht dein König sicher." },
      { fen: "2kr3r/ppp2ppp/8/8/1b6/8/PPP2PPP/R3K2R w KQ - 0 1", best: ["c3"], ok: ["Ke2", "Kf1"], ask: "Rochieren? Schau genau hin!", meh: "Du stehst im Schach. Rette erst deinen König!", tip: "Der Läufer gibt Schach. Im Schach darfst du nicht rochieren.", why: "Im Schach ist die Rochade verboten. Der Bauer versperrt den Weg und greift den Läufer an." },
    ],
  },
  {
    id: "regeln-5",
    name: "Bauern-Geheimnisse",
    text: "Kommt ein Bauer ganz oben an, darf er sich verwandeln, fast immer in eine Dame. Und er kennt noch einen Trick.",
    question: "Was kann dein Bauer hier?",
    meh: "Heute geht es um den Bauern. Was kann er hier Besonderes?",
    lesson: "Oben wird der Bauer zur Dame. Und zieht ein Bauer zwei Felder an deinem vorbei, darfst du ihn sofort im Vorbeigehen schlagen.",
    show: [
      { fen: "8/4P1k1/8/8/8/8/8/4K3 w - - 0 1", best: ["e8=Q"], why: "Der Bauer ist oben und wird zur Dame. Aus 1 Punkt werden 9!" },
      { fen: "4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1", best: ["exd6"], last: ["d7", "d5"], why: "Knurrs Bauer ist gerade zwei Felder gezogen, an deinem vorbei. Du schlägst ihn trotzdem, als wäre er nur ein Feld gegangen." },
    ],
    ask: [
      { fen: "8/P6k/8/8/8/8/8/K7 w - - 0 1", best: ["a8=Q"], ok: ["a8=R"], ask: "Nur noch ein Schritt!", tip: "Zieh den Bauern nach oben und such dir die Dame aus.", why: "Eine neue Dame!" },
      { fen: "4k3/8/8/6Pp/8/8/8/4K3 w - h6 0 1", best: ["gxh6"], last: ["h7", "h5"], ask: "Knurrs Bauer wollte sich gerade vorbeischleichen.", tip: "Schlag schräg auf das Feld, das er übersprungen hat.", why: "Im Vorbeigehen geschlagen! Das geht nur sofort, einen Zug später nicht mehr." },
    ],
    alone: [
      { fen: "3r2k1/2P2ppp/8/8/8/8/5PPP/6K1 w - - 0 1", best: ["cxd8=Q#"], ok: ["cxd8=R#"], ask: "Geradeaus oder schräg?", tip: "Dein Bauer kann beim Verwandeln auch schlagen.", why: "Geschlagen, verwandelt und matt, alles in einem Zug!" },
      { fen: "4k3/pp3ppp/8/1Pp5/8/8/5PPP/4K3 w - c6 0 1", best: ["bxc6"], last: ["c7", "c5"], tip: "Der Bauer kam gerade von c7.", why: "Genau, im Vorbeigehen. Viele Spieler kennen diese Regel gar nicht!" },
    ],
  },
  {
    id: "regeln-6",
    name: "Deine erste Partie",
    lesson: "Du kannst Schach spielen! Ab jetzt wird jede Partie ein bisschen besser.",
    play: { level: "sanft", starts: [{ name: "", fen: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", text: "Alles ist aufgebaut! Fang mit einem Bauern in der Mitte an. Hol dir ruhig Tipps, so viele du willst." }] },
  },
];

// Reihenfolge zum Lernen: erst die geraden Figuren, dann die kniffligen, dann die Regeln
const BASICS = (() => {
  const all = [...LEVELS, ...RULE_LEVELS];
  const order = ["turm-1", "turm-2", "figur-b", "figur-q", "turm-3", "figur-n", "figur-p", "figur-k", "turm-4", "felder", "regeln-1", "regeln-2", "regeln-3", "turm-5", "turm-6", "regeln-4", "regeln-5", "regeln-6"];
  return {
    id: "regeln", home: "turm", title: "Grundlagen", about: "Alle Figuren und Regeln, Schritt für Schritt.",
    guide: ["w", "r"], who: "Rumpel", tile: ["gray", "rook"], basics: true,
    levels: order.map((id) => all.find((level) => level.id === id)),
  };
})();

if (typeof module !== "undefined") module.exports = { BASICS, RULE_LEVELS };
