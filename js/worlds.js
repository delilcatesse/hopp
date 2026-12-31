// Alle Welten für Spieler, die die Regeln schon kennen.
// Neue Welten, Level und Aufgaben werden nur hier eingetragen.
//
// Ein Level hat eine von drei Arten:
//   Aufgaben:  show / ask / alone = Aufgaben für Zeigen, Üben und Allein
//   recipe:    ein Matt-Rezept aus recipes.js, mit je einer Startstellung pro Runde
//   play:      eine Partie gegen Knurr
// Die id eines Levels nie ändern: Daran hängen die gespeicherten Kronen.
//
// Eine Aufgabe: fen = Stellung (Weiß ist am Zug). line = Zugfolge [Weiß, Schwarz, Weiß ...].
//   best = richtige erste Züge, ok = Züge, die auch gelten (ohne line reicht best).
//   Ohne line und best zählt jedes Matt.
//   last = Knurrs letzter Zug [von, nach], wird auf dem Brett eingefärbt (nur, wenn er feststeht).
//   goal (beim Level) = Frage für „Allein“, wenn die Aufgabe keine eigene ask hat. Sie verrät nichts.
//   ask = Frage, tip = erster Denkanstoß, why = Erklärung. says / asks = dasselbe pro Zug.
//   aims = Felder, die pro Zug umrandet werden. zone = lila Felder.
//   threat = Feld der Figur, die in Gefahr ist (null: nichts droht). Danach wird zuerst gefragt.
//     by = der Zug, mit dem Knurr droht, last = sein letzter Zug (null: unbekannt).
//   traps = verlockende Fehler: { Zug: { reply, text } }
//
// Level für Schwarz werden normal aus Sicht von Schwarz geschrieben und mit asBlack(...)
// umschlossen (siehe mirror.js).
const { asBlack: blackLevel } = typeof asBlack !== "undefined" ? { asBlack } : require("./mirror.js");
const { Chess: ChessRules } = typeof Chess !== "undefined" ? { Chess } : require("./lib/chess.js");
const POOLS = typeof PUZZLES !== "undefined" ? { ...PUZZLES, ...PLANS, blick: THREATS, easy: EASY } : { ...require("./puzzles.js").PUZZLES, ...require("./plans.js").PLANS, blick: require("./threats.js").THREATS, easy: require("./easy.js").EASY };

// Klar gewonnene Stellungen aus Testpartien, die verschenkt wurden
const WINNING = typeof WINS !== "undefined" ? WINS : require("./wins.js").WINS;

// Welcher Trick steckt in welchem Vorrat? (early und more wissen es pro Aufgabe selbst.)
const MOTIF_OF = { mate1: "mate", mate2: "mate2", attack: "mate2", hanging: "hanging", fork: "fork", pin: "pin", skewer: "skewer", discovered: "discovered", defend: "defend", trade: "trade", improve: "improve", file: "file", outpost: "outpost", lever: "lever" };

// Holt Aufgaben aus echten Partien (puzzles.js), von Nummer "from" bis vor "to".
// Mit ownSide = true spielt man die Seite, die auch in der echten Partie dran war.
const pool = (name, from, to, ownSide = false) => POOLS[name].slice(from, to).map((p) => ({
  side: ownSide ? p.side : "w", key: p.id, topic: p.kind || name, rating: p.rating, fen: p.fen, line: p.line,
  motif: p.threat !== undefined ? undefined : p.kind || MOTIF_OF[name],
  ...(p.threat !== undefined ? { threat: p.threat, by: p.by, last: p.last } : {}),
  ...(p.best ? { best: p.best, ok: p.ok } : {}), // ruhige Züge: oft sind mehrere gut
}));

// Aufgaben zum Gefahrensehen: "piece" (eine Figur), "mate" (der König) oder "none" (nichts droht)
const threats = (kind, from, to) => pool("blick", 0, 999).filter((t) => kindOfThreat(t) === kind).slice(from, to);
const kindOfThreat = (t) => (t.threat === null ? "none" : new ChessRules(t.fen).get(t.threat).type === "k" ? "mate" : "piece");

const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const ITALIAN = {
  fen: START,
  line: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3", "d6", "O-O"],
  aims: [[], ["e5"], ["f7"], [], [], []],
  says: [
    "Bauer nach e4: Er besetzt das Zentrum und macht Dame und Läufer den Weg frei.",
    "Springer nach f3: Er kommt ins Spiel und greift gleich den Bauern auf e5 an.",
    "Läufer nach c4: Er zielt auf f7. Dort passt nur Knurrs König auf.",
    "Bauer nach c3: Er bereitet d4 vor, damit du das Zentrum ganz bekommst.",
    "Bauer nach d3: Er schützt e4 und lässt deinen zweiten Läufer heraus.",
    "Rochade! Dein König ist sicher, und dein Turm kommt ins Spiel. Das ist Italienisch!",
  ],
};

const LONDON = {
  fen: START,
  line: ["d4", "d5", "Bf4", "Nf6", "e3", "e6", "Nf3", "Bd6", "Bg3", "O-O", "Bd3", "c5", "c3"],
  aims: [[], [], ["d4"], ["e5"], ["d6", "g3"], ["h7"], ["d4"]],
  says: [
    "Bauer nach d4: Auch er besetzt die Mitte, und deine Dame beschützt ihn von Anfang an.",
    "Läufer nach f4: Er kommt raus, bevor deine Bauern ihn einsperren. Das ist die Idee von London!",
    "Bauer nach e3: Er macht d4 fest und lässt den anderen Läufer heraus.",
    "Springer nach f3: Er kommt ins Spiel und passt auf e5 auf.",
    "Läufer nach g3: Knurr will tauschen, aber du weichst ruhig aus. Tauscht er dort, schlägt dein h-Bauer zurück.",
    "Läufer nach d3: Er zielt bis nach h7, direkt neben Knurrs König.",
    "Bauer nach c3: Die Mauer steht! d4 ist jetzt doppelt beschützt.",
  ],
};
const SCOTCH = {
  fen: START,
  line: ["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Nf6", "Nc3", "Bb4", "Nxc6", "bxc6", "Bd3", "O-O", "O-O"],
  aims: [[], ["e5"], ["e5"], [], ["e4"], ["c6"], ["e4"], []],
  says: [
    "Bauer nach e4: Er besetzt die Mitte. So fängt es immer an.",
    "Springer nach f3: Er kommt raus und greift e5 an.",
    "Bauer nach d4: Das ist Schottisch! Du öffnest sofort die Mitte, damit deine Figuren freie Bahn haben.",
    "Springer schlägt auf d4: Er steht mitten auf dem Brett und sieht acht Felder.",
    "Springer nach c3: Er beschützt e4, denn Knurrs Springer greift dort an.",
    "Springer schlägt auf c6: Dein Springer c3 ist gefesselt und hilft e4 nicht mehr. Der Tausch gibt dir die Zeit dafür.",
    "Läufer nach d3: Jetzt ist e4 beschützt, und der Weg für die Rochade ist frei.",
    "Rochade! Alle Linien sind offen. Dein Läufer und deine Dame zielen bald auf Knurrs König.",
  ],
};
const AFTER_E4 = "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";
const AFTER_D4 = "rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1";
const BLACK_E4 = {
  fen: AFTER_E4,
  line: ["e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3", "d6", "O-O", "O-O"],
  aims: [[], ["e5"], ["f2"], ["e4"], ["e5"], []],
  says: [
    "Bauer nach e5: Du hältst in der Mitte dagegen und lässt Dame und Läufer heraus.",
    "Springer nach c6: Er beschützt e5, denn Knurrs Springer greift dort an.",
    "Läufer nach c5: Er kommt raus und zielt auf f2, Knurrs schwachen Punkt.",
    "Springer nach f6: Er kommt ins Spiel und greift gleich e4 an.",
    "Bauer nach d6: Er macht e5 fest und lässt deinen zweiten Läufer heraus.",
    "Rochade! Dein König ist sicher, und du stehst genauso gut wie Knurr.",
  ],
};
const BLACK_D4 = {
  fen: AFTER_D4,
  line: ["d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Be7", "e3", "O-O", "Nf3", "Nbd7"],
  aims: [[], ["d5"], ["d5"], ["f6", "g5"], [], ["f6"]],
  says: [
    "Bauer nach d5: Du nimmst dir die Mitte, genau gegenüber von Knurrs Bauern.",
    "Bauer nach e6: Er beschützt d5. Schlägt Knurr dort, schlägst du zurück.",
    "Springer nach f6: Er kommt ins Spiel und hilft, d5 zu beschützen.",
    "Läufer nach e7: Er stellt sich vor die Dame. Jetzt ist dein Springer nicht mehr gefesselt.",
    "Rochade! Dein König steht sicher hinter der Mauer.",
    "Springer nach d7: Er beschützt seinen Kollegen auf f6. Alle spielen mit!",
  ],
};

const WORLDS = [
  {
    id: "wert",
    title: "Nichts verschenken",
    about: "Sieh, was bedroht ist und was es umsonst gibt.",
    guide: ["w", "p"],
    who: "Paul",
    story: "Knurr klaut alles, was unbewacht herumsteht. Paul zeigt dir, wie du aufpasst.",
    ending: "Hier klaut Knurr nichts mehr. Seine Spur führt in den Wald!",
    tile: ["green", "home"],
    levels: [
      {
        id: "wert-1",
        name: "Umsonst!",
        goal: "Etwas steht ungeschützt da. Was holst du dir?",
        text: "Ich bin Paul und passe auf. Schau, welche Figur keiner beschützt!",
        question: "Welche Figur von Knurr hat keinen Beschützer?",
        meh: "Das geht, aber hier liegt etwas umsonst herum.",
        lesson: "Schau vor jedem Zug: Welche Figur vom Gegner steht ohne Schutz da?",
        show: pool("hanging", 0, 2),
        ask: [
          { fen: "rnb1kbnr/pppp1ppp/8/4p3/4P2q/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", best: ["Nxh4"],
            ask: "Was ist hier umsonst?", tip: "Knurrs Dame ist weit nach vorn gelaufen. Wer sieht sie?",
            why: "Die Dame ist 9 wert, der Bauer auf e5 nur 1. Erst das Wertvollste ansehen!" },
          { fen: "r2qkb1r/ppp2ppp/2np1n2/4p3/2B1P1b1/2N2N1P/PPPP1PP1/R1BQK2R w KQkq - 1 6", best: ["hxg4"],
            ask: "Knurrs Läufer nervt. Was tun?", tip: "Der kleinste Angreifer reicht manchmal.",
            why: "Dein Bauer (1) holt den Läufer (3). Schlägt der Springer zurück, hast du trotzdem gewonnen." },
          { fen: "r4rk1/pppn1ppp/3p4/2b1p3/2B1P1b1/2NP4/PPP2PPP/R1BQ1RK1 w - - 0 9", best: ["Qxg4"],
            ask: "Der Läufer greift deine Dame an!", tip: "Angriff geht in beide Richtungen.",
            why: "Wer dich angreift, steht oft selbst ungeschützt. Prüf das, bevor du wegläufst." },
          { fen: "2r3k1/3q1ppp/p3b3/1p2n3/8/1P2QN1P/P4PP1/4R1K1 w - - 0 25", best: ["Qxe5", "Nxe5"],
            ask: "Springer oder Läufer? Nur eine Figur ist ungeschützt.", tip: "Wer passt auf den Läufer auf? Und wer auf den Springer?",
            why: "Den Läufer decken Dame und Bauer, den Springer deckt keiner." },
        ],
        alone: pool("hanging", 3, 8),
      },
      {
        id: "wert-2",
        name: "Alarm!",
        goal: "Knurr hat etwas vor. Wie verhinderst du es?",
        text: "Knurr greift an! Frag dich immer zuerst: Was will er schlagen?",
        meh: "Schau noch mal: Was will Knurr als Nächstes schlagen?",
        lesson: "Frag dich nach jedem Zug des Gegners: Was droht er mir?",
        show: [
          { fen: "r1bqkbnr/2pp1ppp/p1n5/1p2p3/B3P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 5", best: ["Bb3"], aims: [["b5", "a4"]],
            why: "Der kleine Bauer auf b5 will deinen Läufer schlagen. Der Läufer geht nach b3: Dort ist er sicher und zielt sogar auf f7." },
        ],
        ask: [
          { fen: "rnbqkb1r/pppp1ppp/5n2/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR w KQkq - 2 3", best: ["Qxe5+"], ok: ["Qf3", "Qe2", "Qh4", "Qg5", "Qd1"],
            ask: "Der Springer greift etwas an. Was?", tip: "Deine Dame muss weg. Kann sie dabei etwas mitnehmen?",
            why: "Die Dame ist gerettet. Am besten nimmt sie dabei gleich den Bauern auf e5 mit." },
          { fen: "r1bqkbnr/ppp2ppp/2n5/4p3/3pP3/2N2N2/PPP2PPP/R1BQKB1R w KQkq - 0 5", best: ["Nd5", "Nb1", "Ne2"], ok: ["Nb5", "Na4"],
            ask: "Ein kleiner Bauer macht Ärger.", tip: "Bauern schlagen schräg. Wen trifft er?",
            why: "Der Springer (3) ist mehr wert als der Bauer (1). Da hilft auch kein Schutz, er muss weg." },
          { fen: "rnb1k1nr/pppp1ppp/5q2/2b1p3/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - 4 4", best: ["Nf3", "Qf3"], ok: ["Qe2", "f4", "Nh3"],
            ask: "Diesmal geht es um deinen König!", tip: "Dame und Läufer zielen auf dasselbe Feld neben deinem König.",
            why: "Auf f2 drohte Matt! Das Feld deckt am Anfang nur der König. Du hast es rechtzeitig verhindert." },
          { fen: "r1bqkbnr/ppp2ppp/3p4/4p3/2BnP3/5N2/PPPPQPPP/RNB1K2R w KQkq - 0 5", best: ["Nxd4"], ok: ["Qd3", "Qd1"],
            ask: "Der Springer bedroht zwei Dinge auf einmal.", tip: "Weglaufen ist nicht die einzige Rettung.",
            why: "Drei Rettungen gibt es immer zu prüfen: weglaufen, beschützen oder den Angreifer schlagen." },
        ],
        alone: pool("defend", 0, 5),
      },
      {
        id: "wert-4",
        name: "Was droht hier?",
        text: "In einer Partie sagt dir keiner, dass etwas droht. Lern, es selbst zu sehen. Manchmal droht auch nichts!",
        meh: "Damit ist die Gefahr noch nicht gebannt, oder es geht besser.",
        lesson: "Nach jedem Zug von Knurr: Was greift er an? Ist es beschützt? Erst danach denkst du an deinen Plan.",
        show: threats("piece", 0, 2).concat(threats("none", 0, 1), threats("mate", 0, 1)),
        ask: [...threats("piece", 2, 4), ...threats("none", 1, 2), ...threats("mate", 1, 3), ...threats("piece", 4, 5)],
        alone: [...threats("none", 2, 3), ...threats("piece", 5, 7), ...threats("none", 3, 4), ...threats("mate", 3, 5), ...threats("piece", 7, 8)],
      },
      {
        id: "wert-5",
        name: "Lohnt sich das?",
        text: "Manchmal gibst du eine Figur her und gewinnst trotzdem. Schau, wie das geht!",
        question: "Welcher Tausch bringt dir mehr, als er kostet?",
        meh: "Rechne noch mal: Woanders bekommst du mehr, als du gibst.",
        lesson: "Bauer 1, Springer und Läufer 3, Turm 5, Dame 9. Gib weniger, als du bekommst. Nur Matt ist jeden Preis wert!",
        card: true,  // zeigt zu Beginn die Übersicht der Werte (worth.js)
        count: true, // zeigt nach dem Zug die Rechnung unter dem Brett
        show: [
          { fen: "r5k1/5ppp/4p3/3r4/8/2N5/P4PPP/R5K1 w - - 0 1", best: ["Nxd5"], aims: [["d5"]],
            why: "Dein Springer (3) schlägt den Turm (5). Der Bauer schlägt zwar zurück, aber du hast 2 mehr bekommen, als du gibst." },
          { fen: "3r2k1/5ppp/8/8/8/8/4QPPP/4R1K1 w - - 0 1", line: ["Qe8+", "Rxe8", "Rxe8#"],
            says: ["Der König ist unbezahlbar! Für ein Matt darfst du alles hergeben, sogar die Dame (9).", "Der Turm schlägt zurück, und Knurr ist matt. Dafür hat sich die Dame gelohnt!"] },
        ],
        ask: [
          { fen: "5rk1/5ppp/4p3/3n4/1B6/7P/5PP1/3R2K1 w - - 0 1", best: ["Bxf8"],
            ask: "Zwei Tausche sind möglich. Welcher lohnt sich?", tip: "Läufer (3) gegen Turm (5), oder Turm (5) gegen Springer (3)?",
            why: "Läufer (3) für Turm (5): 2 gewonnen. Turm für Springer wäre genau falsch herum." },
          { fen: "6k1/p2r1pp1/2p1b2p/4N3/8/8/P4PPP/1R4K1 w - - 0 1", best: ["Nxd7"],
            ask: "Ein Bauer umsonst, oder ein Turm, der beschützt ist?", tip: "Der Bauer bringt 1. Und Turm (5) minus Springer (3)?",
            why: "Turm (5) minus Springer (3) macht 2. Der Bauer hätte nur 1 gebracht. Umsonst ist nicht immer mehr!" },
          { fen: "r5k1/5pp1/3p3p/4q3/1p6/1P4NP/5PP1/3RR1K1 w - - 0 1", best: ["Rxe5"],
            ask: "Darf dein Turm sich für etwas Größeres hergeben?", tip: "Turm 5, Dame 9.",
            why: "Turm (5) für Dame (9): 4 gewonnen, auch wenn der Bauer zurückschlägt." },
        ],
        alone: [
          { fen: "5nk1/3r1pp1/6bp/4N3/8/8/P4PPP/R5K1 w - - 0 1", best: ["Nxd7"],
            ask: "Läufer oder Turm? Beide sind beschützt.", tip: "Dein Springer ist danach weg. Wofür lohnt sich das?",
            why: "Springer (3) für Turm (5) bringt 2. Springer für Läufer wäre nur 3 gegen 3." },
          { fen: "6k1/1p3pp1/4p2p/3n4/p2R4/4P3/5PPP/2B3K1 w - - 0 1", best: ["Rxa4"],
            ask: "Springer oder Bauer? Schau, wer beschützt ist.", tip: "Turm (5) für Springer (3): Lohnt sich das?",
            why: "Der kleine Bauer ist wirklich umsonst. Turm (5) für Springer (3) hätte dich 2 gekostet." },
          { fen: "6k1/r4ppp/5q2/8/3B4/8/1P3PPP/3R2K1 w - - 0 1", best: ["Bxf6"],
            ask: "Den Turm gibt es umsonst, die Dame ist beschützt. Was bringt mehr?", tip: "Turm: 5. Dame minus Läufer: 9 minus 3.",
            why: "Dame (9) minus Läufer (3) macht 6. Der Turm umsonst wären nur 5 gewesen." },
          { fen: "1r1r2k1/5ppp/8/8/8/8/1Q3PPP/1R4K1 w - - 0 1", line: ["Qxb8", "Rxb8", "Rxb8#"],
            ask: "Hier darf es richtig teuer werden!", tip: "Was passiert, wenn der Turm deine Dame zurückschlägt?",
            why: "Dame (9) für Turm (5)? Normal nie! Aber wenn der andere Turm zurückschlägt, ist die Grundreihe leer." },
        ],
      },
      {
        id: "wert-3",
        name: "Guter Tausch?",
        goal: "Welcher Tausch lohnt sich für dich?",
        count: true,
        text: "Jetzt wird zurückgeschlagen. Zähl nach, wer am Ende mehr hat!",
        meh: "Hier lohnt sich ein Tausch. Zähl Angreifer und Beschützer!",
        lesson: "Vor dem Schlagen zählen: Was gebe ich, was bekomme ich, und wer schlägt zuletzt?",
        show: [
          { fen: "r5k1/ppp2pp1/5n1p/3p4/8/2N4P/PPP2PP1/3R2K1 w - - 0 20", line: ["Nxd5", "Nxd5", "Rxd5"], aims: [["d5", "f6"], ["d5"]],
            says: ["Zwei Figuren von dir greifen d5 an, nur eine beschützt ihn. Zwei gegen eins: Der Springer darf schlagen!",
              "Knurr schlägt zurück, aber du schlägst zuletzt. Springer gegen Springer, und du hast einen Bauern mehr."] },
        ],
        ask: [
          { fen: "r4rk1/pbp2pp1/5n1p/2B5/8/2N4P/PPP2PP1/R4RK1 w - - 0 16", best: ["Bxf8"],
            ask: "Welcher Tausch lohnt sich?", tip: "Bauer 1, Springer und Läufer 3, Turm 5, Dame 9.",
            why: "Turm (5) gegen Läufer (3): Auch wenn der König zurückschlägt, hast du gewonnen." },
          { fen: "r5k1/ppp2pp1/2n4p/4p3/8/5N1P/PPP2PP1/4R1K1 w - - 0 20", best: ["Nxe5"],
            ask: "Kannst du den Bauern holen?", tip: "Wie viele greifen e5 an? Wie viele beschützen es?",
            why: "Zwei Angreifer, ein Beschützer: Du schlägst zuletzt und hast einen Bauern mehr." },
          { fen: "r4rk1/ppq2ppp/2n1p3/3n4/2P5/5N1P/PP1Q1PP1/R4RK1 w - - 0 16", best: ["cxd5"],
            ask: "Zwei Figuren können den Springer schlagen. Welche soll es tun?", tip: "Stell dir vor, Knurr schlägt zurück. Was verlierst du dann?",
            why: "Schlag mit dem Billigsten zuerst! Die Dame wäre sofort weg gewesen." },
          { fen: "3r2k1/p3npp1/2p4p/1p1p4/8/P3B2P/1P3PP1/3R2K1 w - - 0 20", best: ["Bxa7"],
            ask: "Ein Bauer ist gratis, einer ist eine Falle.", tip: "Zähl die Beschützer von d5. Und jetzt die von a7.",
            why: "Der Bauer auf d5 hat drei Beschützer, der auf a7 keinen." },
        ],
        alone: pool("trade", 0, 5),
      },
    ],
  },
  {
    id: "taktik",
    title: "Taktik",
    about: "Kleine Tricks, die Figuren gewinnen.",
    guide: ["w", "n"],
    who: "Hopp",
    story: "Der Weg zur Burg führt durch den Wald. Hopp kennt hier die besten Tricks.",
    ending: "Du kennst alle Tricks. Zwischen den Bäumen siehst du schon die Burg!",
    tile: ["orange", "spark"],
    levels: [
      {
        id: "taktik-1",
        name: "Die Gabel",
        goal: "Finde die Gabel!",
        text: "Ich bin Hopp! Mein Lieblingstrick: zwei Figuren auf einmal angreifen.",
        lesson: "Such Felder, von denen aus eine Figur zwei Ziele trifft. Mit Schach ist die Gabel am stärksten.",
        show: pool("fork", 0, 2), ask: pool("fork", 2, 7), alone: pool("fork", 8, 13),
      },
      {
        id: "taktik-2",
        name: "Fesselung und Spieß",
        goal: "Zwei Figuren stehen auf einer Linie. Wie nutzt du das?",
        text: "Stehen zwei Figuren hintereinander, wird es spannend. Turm, Läufer und Dame lieben das!",
        lesson: "Zwei Figuren auf einer Linie? Steht die wertvolle hinten, ist es eine Fesselung. Steht sie vorn, ist es ein Spieß.",
        show: [...pool("pin", 1, 2), ...pool("skewer", 0, 1)],
        ask: [...pool("skewer", 1, 3), ...pool("pin", 2, 4), ...pool("skewer", 4, 5), ...pool("pin", 5, 6)],
        alone: [...pool("pin", 6, 8), ...pool("skewer", 6, 9)],
      },
      {
        id: "taktik-3",
        name: "Der Abzug",
        goal: "Finde den Abzug: Welche Figur macht den Weg frei?",
        text: "Eine Figur springt zur Seite, und dahinter schießt eine andere los. Überraschung!",
        lesson: "Steht eine eigene Figur im Weg? Zieh sie mit Schwung weg, am besten mit Schach.",
        show: pool("discovered", 0, 2), ask: pool("discovered", 3, 7), alone: pool("discovered", 7, 11),
      },
      {
        id: "taktik-4",
        name: "Welcher Trick?",
        goal: "Hier steckt ein Trick drin. Welcher ist es?",
        text: "In echten Partien sagt dir keiner, welcher Trick geht. Mal hast du Weiß, mal Schwarz!",
        lesson: "Prüf jedes Mal: Welche Schachs, welche Schläge und welche Angriffe habe ich?",
        alone: [...pool("fork", 14, 16, true), ...pool("skewer", 9, 10, true), ...pool("hanging", 9, 10, true), ...pool("discovered", 11, 12, true), ...pool("pin", 9, 10, true), ...pool("fork", 17, 18, true), ...pool("mate1", 14, 15, true)],
      },
    ],
  },
  {
    id: "matt",
    title: "Schachmatt",
    about: "Bring Partien wirklich zu Ende.",
    guide: ["w", "q"],
    who: "Mona",
    story: "Knurr hat sich verschanzt. Mona weiß, wie man einen König in die Enge treibt.",
    ending: "Die Burg ist erobert! Aber Knurr ist mit einem Boot geflohen.",
    tile: ["red", "king"],
    levels: [
      {
        id: "matt-4",
        name: "Zwei Türme: die Treppe",
        recipe: "rooks",
        steps: ["Wand bauen", "Stufe hoch", "Ausweichen", "Matt"],
        starts: ["8/8/8/4k3/8/8/R5R1/7K w - - 0 1", "8/8/8/8/4k3/8/R6R/7K w - - 0 1", "8/8/8/5k2/8/6R1/8/1R5K w - - 0 1"],
        text: [
          "Ein Turm baut eine Wand, der andere gibt Schach, Stufe für Stufe. Lila ist Knurrs Käfig.",
          "", // Beim Üben stellt das Spiel selbst die Fragen.
          "Treib Knurr allein bis an den Rand! Wand bauen, Schach geben, und weit weg, wenn er einen Turm angreift.",
        ],
        lesson: "Die Treppe: Ein Turm versperrt die Reihe, der andere gibt Schach. Kommt der König zu nah, zieh den Turm weit zur Seite.",
      },
      {
        id: "matt-3",
        name: "König und Dame",
        recipe: "queen",
        steps: ["Einsperren", "Nachmachen", "König holen", "Matt"],
        starts: ["8/8/8/5k2/8/2Q5/8/4K3 w - - 0 1", "8/8/8/8/2k5/8/3Q4/6K1 w - - 0 1", "8/8/8/2k5/8/8/8/3Q3K w - - 0 1"],
        text: [
          "Einsperren, nachmachen, König holen, matt. Schau zu, wie der lila Käfig schrumpft!",
          "", // Beim Üben stellt das Spiel selbst die Fragen.
          "Jetzt allein! Dame einen Springersprung entfernt hinstellen, dann jeden Zug von Knurr nachmachen.",
        ],
        lesson: "Einsperren, nachmachen, bei zwei Feldern stoppen, König holen, matt. Das klappt immer!",
      },
      {
        id: "matt-5",
        name: "König und Turm",
        recipe: "rook",
        steps: ["Käfig verkleinern", "König holen", "Turm versetzen", "Matt"],
        starts: ["8/8/3k4/1R6/8/8/8/3K4 w - - 0 1", "8/2R5/4k3/8/8/8/8/7K w - - 0 1", "8/8/5R2/2k5/8/8/8/6K1 w - - 0 1"],
        text: [
          "Das schwerste der drei Grund-Matts: Der Turm macht den Käfig enger, dein König rückt nach.",
          "", // Beim Üben stellt das Spiel selbst die Fragen.
          "Jetzt allein! Geht der Käfig kleiner? Dann der Turm. Sonst rückt der König nach.",
        ],
        lesson: "Turm macht den Käfig enger, König rückt nach. Steht der König gegenüber, gibt der Turm am Rand matt.",
      },
      {
        id: "matt-1",
        name: "Der Matt-Blick",
        goal: "Setz Knurr in einem Zug matt!",
        text: "Ich bin Mona. Matt heißt: angegriffen, und kein lila Feld mehr frei!",
        question: "Lila sind Knurrs freie Felder. Setz ihn in einem Zug matt!",
        lesson: "Frag bei jedem Schach: Welche Felder hat der König noch? Bei null ist es matt.",
        show: pool("mate1", 0, 2),
        ask: [
          { fen: "6k1/5ppp/8/n7/8/2P5/5PPP/3R2K1 w - - 0 1", ask: "Knurr hat sich selbst eingemauert.",
            tip: "Seine eigenen Bauern nehmen ihm alle Felder. Welche Reihe ist offen?",
            why: "Das Grundreihenmatt! Darum macht man seinem König gern ein Luftloch." },
          { fen: "3r2k1/5p1p/5PpQ/8/8/2q5/5PPP/6K1 w - - 0 1", ask: "Dein Bauer auf f6 ist ein toller Helfer.",
            tip: "Die Dame darf direkt neben den König, wenn sie jemand beschützt.",
            why: "Dame plus Helfer: Der König darf eine beschützte Dame nicht schlagen." },
          { fen: "r4rk1/pppq1ppp/2n5/7Q/8/3B4/PPP2PPP/6K1 w - - 0 1", ask: "Dame und Läufer zielen auf dasselbe Feld.",
            tip: "Wer soll zuerst schlagen? Nur mit einer von beiden ist es matt.",
            why: "Die Dame schlägt, der Läufer beschützt sie. Andersherum wäre Knurr entkommen." },
          { fen: "q5rk/p5pp/8/6N1/8/8/5PPP/6K1 w - - 0 1", ask: "Knurr hat überhaupt kein freies Feld.",
            tip: "Wer kann über alle hinwegspringen?",
            why: "Das erstickte Matt! Knurr ist von seinen eigenen Leuten eingesperrt." },
          { fen: "7k/1R6/5N2/6p1/8/r7/5PPP/6K1 w - - 0 1", ask: "Beeil dich, Knurr droht dir selbst mit Matt!",
            tip: "Der Springer bewacht zwei Felder neben Knurr. Welches kann der Turm nutzen?",
            why: "Turm und Springer sind ein starkes Team: Einer greift an, der andere beschützt." },
        ],
        alone: pool("mate1", 5, 12),
      },
      {
        id: "matt-2",
        name: "Matt oder Patt?",
        goal: "Setz Knurr matt, aber pass auf: kein Patt!",
        text: "Vorsicht! Kann Knurr nicht mehr ziehen, ist aber nicht angegriffen, wird es nur unentschieden.",
        meh: "Damit wird es schwer. Es gibt einen klareren Weg.",
        lesson: "Kein Schach? Dann prüf vor dem Loslassen: Hat der Gegner noch irgendeinen Zug?",
        show: [
          { fen: "7k/8/5K2/8/8/8/6Q1/8 w - - 0 1", best: ["Qg7#"], aims: [["g7", "h8"]],
            why: "Dame nach g6 wäre Patt: Knurr hat kein Feld, steht aber nicht im Schach. Dame nach g7 greift ihn an, und dein König beschützt sie. Matt!" },
        ],
        ask: [
          { fen: "k7/8/1K6/8/8/8/2Q5/8 w - - 0 1", ask: "Setz matt, aber nicht patt!",
            tip: "Es muss Schach sein. Von welchem Feld aus trifft die Dame Knurr?",
            why: "Dame nach c7 wäre Patt gewesen: Knurr ohne Feld, aber nicht im Schach." },
          { fen: "8/5P1k/5K2/8/8/8/8/8 w - - 0 1", best: ["f8=R"], ok: ["Ke7", "Ke6"],
            ask: "Dein Bauer kommt an. Was soll er werden?", tip: "Welche Felder hat Knurr noch, wenn du eine Dame nimmst?",
            why: "Eine Dame auf f8 wäre sofort Patt. Der Turm lässt Knurr ein Feld, und danach ist er matt." },
          { fen: "k7/P7/2K5/8/8/8/8/6R1 w - - 0 1", best: ["Kc7"], ok: ["Rg5", "Rd1", "Rg4", "Rg3", "Rg6", "Rg2", "Rh1", "Re1", "Rf1", "Rc1", "Rb1", "Rg8+", "Kb5", "Kc5", "Kd5", "Kd6", "Kd7"],
            ask: "Lass Knurr noch einen Zug, dann schnappt die Falle zu.", tip: "Knurr darf deinen Bauern ruhig schlagen.",
            why: "Am schnellsten geht es mit dem König nach c7: Knurr muss den Bauern nehmen, dann gibt der Turm auf der a-Linie matt." },
          { fen: "4k3/4P3/3K4/8/8/7R/8/8 w - - 0 1", best: ["Re3"], ok: ["Rh8+", "Rg3", "Rc3", "Rb3", "Ra3", "Rh4", "Rh1", "Rh5", "Rh2", "Rd3", "Rh6"],
            ask: "Gleich drei Pattfallen! Gewinn trotzdem.", tip: "Wohin kann Knurr jetzt noch? Lass ihm das Feld f7.",
            why: "Knurr hat noch einen Zug, und du gewinnst mit dem Bauern. Patt vermieden!" },
        ],
        alone: [
          { fen: "k7/8/K7/8/Q7/P7/8/8 w - - 0 1", line: ["Qe8#"], motif: "mate" },
          { fen: "8/8/1Q6/8/4N3/8/5K2/7k w - - 0 1", line: ["Qh6#"], motif: "mate" },
          { fen: "8/5Q2/8/8/8/8/3p4/1K1k4 w - - 0 1", line: ["Qf1#"], motif: "mate" },
          { fen: "7k/7P/7K/2R5/8/8/8/8 w - - 0 1", line: ["Rc8#"], motif: "mate" },
          { fen: "k7/8/1K6/4BR2/8/8/8/8 w - - 0 1", line: ["Rf8#"], motif: "mate" },
        ],
      },
      {
        id: "matt-6",
        name: "Matt in zwei Zügen",
        goal: "Matt in zwei Zügen: Womit fängst du an?",
        text: "Erst ein Schach, das Knurr zwingt, dann das Matt. Schau zuerst, wohin er noch kann!",
        lesson: "Such zuerst Schachs, auf die der Gegner nur eine Antwort hat. Dann kannst du sicher weiterrechnen.",
        show: pool("mate2", 0, 2), ask: pool("mate2", 2, 6), alone: pool("mate2", 7, 12),
      },
      {
        id: "matt-7",
        name: "Mach den Sack zu",
        text: "Du bist weit vorn. Jetzt gewinn die Partie auch wirklich!",
        lesson: "Mit Vorsprung gilt: Figuren tauschen, nichts verschenken, dann den König in den Käfig.",
        play: {
          level: "mittel",
          starts: [
            { name: "Dame", fen: "r3k3/ppp2ppp/8/8/8/8/PPP2PPP/3QK3 w - - 0 1", text: "Dame gegen Turm! Hol dir erst Bauern und den Turm, dann kommt das Matt." },
            { name: "Dame+Turm", fen: "3k4/8/4n3/8/8/8/8/Q3K2R w - - 0 1", text: "Dame und Turm bauen zusammen eine Treppe, wie zwei Türme. Pass auf den Springer auf!" },
            { name: "Turm", fen: "2r2k2/pp3ppp/8/8/8/8/PP3PPP/2RR2K1 w - - 0 1", text: "Du hast einen Turm mehr. Tausch die anderen Türme, dann wird es leicht." },
            { name: "Aus Partien", pick: WINNING, text: "Hier stand ein Anfänger klar auf Gewinn und hat nicht gewonnen. Mach du es besser!" },
          ],
        },
      },
    ],
  },
  {
    id: "start",
    title: "Eröffnung",
    about: "Gute erste Züge mit Weiß und Schwarz.",
    guide: ["w", "b"],
    who: "Bibi",
    story: "Knurr ist übers Meer geflohen. Mit Bibi lernst du, wie man gut startet.",
    ending: "Leinen los! Drüben im Mühlental wurde Knurr gesehen.",
    tile: ["blue", "compass"],
    levels: [
      {
        id: "start-1",
        name: "Goldene Regeln",
        text: "Ich bin Bibi. Merk dir drei Dinge: Zentrum besetzen, Figuren raus, König in Sicherheit!",
        meh: "Das ist erlaubt, passt aber nicht zu den Regeln: Zentrum, Figuren raus, König in Sicherheit.",
        lesson: "Zentrum, Figuren raus, Rochade. Und jede Figur am Anfang möglichst nur einmal ziehen.",
        show: [
          { fen: START, line: ["e4", "a5", "d4", "h5", "Nf3", "a4", "Bc4", "g6", "O-O"], aims: [["e4"], ["d4", "e4"], [], [], []],
            says: ["Regel eins: das Zentrum. Der Bauer auf e4 macht auch Dame und Läufer den Weg frei.",
              "Knurr spielt am Rand. Du nimmst dir die ganze Mitte!",
              "Regel zwei: Figuren raus. Der Springer kommt nach f3, Richtung Mitte.",
              "Der Läufer folgt. Er sieht von c4 aus weit über das Brett.",
              "Regel drei: König in Sicherheit. Fünf Züge, und du bist bereit. Knurr hat nur Bauern bewegt."] },
        ],
        ask: [
          { fen: "rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2", last: ["c7", "c6"], best: ["d4"], ok: ["Nf3", "Nc3", "c4", "d3"], ask: "Knurr zieht nur einen kleinen Bauern. Was sagt Regel eins?", tip: "Ein Bauer steht schon in der Mitte. Kann ein zweiter daneben?",
            why: "Lässt Knurr dir die Mitte, dann nimm sie dir! Deine Figuren haben jetzt viel Platz." },
          { fen: "rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2", last: ["e7", "e5"], best: ["Nf3"], ok: ["Nc3", "Bc4"], ask: "Figur raus, und am besten gleich etwas angreifen!", tip: "Welcher Springer kann den Bauern auf e5 bedrohen?",
            why: "Der Springer auf f3 entwickelt sich und greift gleichzeitig e5 an. Zwei Dinge mit einem Zug!" },
          { fen: "rnb1kbnr/pppp1ppp/8/4p1q1/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - 2 3", last: ["d8", "g5"], best: ["Nf3", "d4"], ask: "Knurr holt früh die Dame raus. Nutz das!", tip: "Entwickle dich so, dass die Dame weglaufen muss.",
            why: "Die Dame muss fliehen, und du hast schon die nächste Figur im Spiel. Darum holt man sie nicht so früh." },
          { fen: "r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 5", last: ["f8", "c5"], best: ["O-O"], ok: ["c3"], ask: "Springer und Läufer sind draußen. Was ist jetzt dran?", tip: "Regel drei! Dein König steht noch in der Mitte.",
            why: "Der König steht jetzt hinter seinen Bauern, und der Turm kommt in die Mitte." },
          { fen: "r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 0 7", last: ["d7", "d6"], best: ["Nbd2", "Bg5"], ok: ["Be3", "Na3", "Re1", "h3", "Bb3"], ask: "Wer schläft noch auf der Grundreihe?", tip: "Dein Damenspringer und ein Läufer haben noch nicht mitgespielt.",
            why: "Hol alle ins Spiel, bevor du angreifst. Mit dem ganzen Team ist es leichter." },
        ],
        alone: [
          { fen: "rnb1kbnr/ppp1pppp/8/3q4/8/8/PPPP1PPP/RNBQKBNR w KQkq - 0 3", last: ["d8", "d5"], ask: "Ihr habt Bauern getauscht, Knurr mit der Dame. Was sagen die goldenen Regeln?", best: ["Nc3"], ok: ["Nf3", "d4"], tip: "Knurrs Dame steht früh in der Mitte. Kann eine neue Figur sie angreifen?",
            why: "Figur raus mit Tempo: Knurr muss die Dame wegziehen, und du entwickelst schon die nächste." },
          { fen: "rnbqkb1r/pppppppp/5n2/8/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 1 2", last: ["g8", "f6"], ask: "Dein erster Bauer steht in der Mitte. Wie geht es nach den goldenen Regeln weiter?", best: ["Nf3", "c4"], ok: ["e3", "g3", "Bf4", "Bg5", "Nc3"], tip: "Zentrum oder Figur raus, beides passt. Aber e4 wäre gerade bedroht.",
            why: "Mehr Mitte oder eine Figur raus: Beides folgt den goldenen Regeln." },
          { fen: "rnbqkb1r/ppp2ppp/3p1n2/4N3/4P3/8/PPPP1PPP/RNBQKB1R w KQkq - 0 4", last: ["d7", "d6"], ask: "Du hast auf e5 einen Bauern geholt, und Knurr antwortet. Was ist jetzt am wichtigsten?", best: ["Nf3", "Nd3", "Nc4"], tip: "Knurr greift etwas an. Bring es erst in Sicherheit!",
            why: "Einen Bauern mehr und nichts verloren. Regeln sind gut, aber bedrohte Figuren gehen vor!" },
          { fen: "r1bqkbnr/2pp1pp1/p1n4p/1p2p3/4P3/1B3N2/PPPP1PPP/RNBQK2R w KQkq - 0 6", last: ["h7", "h6"], ask: "Schau auf deine Figuren und deinen König: Was fehlt noch?", best: ["O-O", "d4"], ok: ["a4", "c3", "Nc3", "d3"], tip: "Knurr hat Zeit mit Bauern am Rand verloren. Welche goldene Regel ist bei dir noch offen?",
            why: "Du bist weiter entwickelt als Knurr. Jetzt schnell den König sichern und die Mitte öffnen." },
        ],
      },
      {
        id: "start-2",
        name: "Italienisch",
        text: "Die Italienische Partie: Zentrum, Springer, Läufer auf f7 zielen, Rochade.",
        meh: "Das geht auch, ist aber nicht Italienisch. Denk an den Plan: Was fehlt noch?",
        lesson: "e4, Springer f3, Läufer c4, dann c3, d3 und Rochade. Wichtig ist, dass du weißt, warum!",
        show: [ITALIAN],
        ask: [{ ...ITALIAN, key: "italienisch",
          asks: ["Besetz das Zentrum, sodass Dame und Läufer frei werden!", "Figur raus und dabei e5 angreifen. Wer kann das?",
            "Knurrs schwächster Punkt ist f7. Welche Figur kann darauf zielen?", "Du willst später d4 spielen. Welcher Bauer hilft dabei?",
            "Dein Bauer auf e4 ist bedroht, und dein zweiter Läufer will raus. Ein Zug hilft bei beidem!", "Alles ist bereit. Und dein König?"],
          tips: ["Der Königsbauer darf gleich zwei Felder laufen.", "Der Springer, der Richtung Mitte springt.", "Er zieht schräg und steht neben deinem König.",
            "Ein Bauer, der d4 beschützen kann.", "Ein Bauer, der e4 beschützt und c1 freimacht.", "König und Turm ziehen zusammen."] }],
        alone: [{ key: "italienisch-2", fen: START, line: ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "d3", "Bc5", "c3", "d6", "O-O"], says: ITALIAN.says.map((_, i) => ITALIAN.says[[0, 1, 2, 4, 3, 5][i]]),
          asks: ["Spiel Italienisch. Los geht's!", "", "", "Knurr greift e4 an! Beschütze ihn ruhig und einfach.", "", ""] }],
      },
      {
        id: "start-3",
        name: "Knurr weicht ab",
        goal: "Knurr hat nicht aufgepasst. Wie nutzt du das aus?",
        text: "Knurr spielt nicht immer brav mit. Mit deinen Ideen findest du trotzdem gute Züge!",
        meh: "Spielbar, aber hier gibt es etwas Besseres. Was hat Knurr gerade falsch gemacht?",
        lesson: "Macht der Gegner etwas Komisches, frag: Was droht er? Und was hat er vergessen?",
        show: [
          { fen: "rnbqkbnr/pppp2pp/5p2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3", last: ["f7", "f6"], line: ["Nxe5", "fxe5", "Qh5+", "g6", "Qxe5+"], aims: [["e5"], ["e8", "e5"], ["e8", "h8"]],
            says: ["Knurr schützt e5 mit dem f-Bauern und öffnet dabei seinen König. Der Springer schlägt trotzdem!",
              "Jetzt kommt die Dame mit Schach. Der König steht offen, genau deshalb war f6 schlecht.",
              "Gabel! König und Turm sind gleichzeitig angegriffen. Der Turm auf h8 fällt."] },
        ],
        ask: [
          { fen: "r1bqkbnr/pppp1ppp/8/4p3/2BnP3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4", last: ["c6", "d4"], best: ["Nxd4"], ok: ["c3", "O-O", "d3", "Nc3"], ask: "Der Bauer auf e5 sieht gratis aus. Ist er das wirklich?", tip: "Knurrs Springer steht mitten auf dem Brett. Kannst du ihn einfach tauschen?",
            why: "Richtig! Auf e5 lauerte eine Falle: Dame nach g5 hätte zwei Dinge auf einmal angegriffen.",
            traps: { Nxe5: { reply: "Qg5", text: "Das war die Falle! Die Dame greift deinen Springer und g2 gleichzeitig an." } } },
          { fen: "rnbqkbnr/ppp2ppp/3p4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3", last: ["d7", "d6"], best: ["d4"], ok: ["Bc4", "Nc3"], ask: "Knurr spielt sehr vorsichtig. Nimm dir das Zentrum!", tip: "Ein zweiter Bauer kann in die Mitte.",
            why: "Spielt der Gegner langsam, nimm dir mehr Platz in der Mitte." },
          { fen: "r1bqkb1r/ppp2ppp/2n5/3np1N1/2B5/8/PPPP1PPP/RNBQK2R w KQkq - 0 6", last: ["f6", "d5"], best: ["Nxf7"], ok: ["d4"], ask: "Springer und Läufer zielen auf f7. Trau dich!", tip: "Wer beschützt f7? Nur der König. Zieh ihn heraus!",
            why: "Der König muss mitten aufs Brett, und Dame und Läufer jagen ihn. Darum ist f7 so wichtig." },
        ],
        alone: [...pool("early", 3, 4), ...pool("early", 5, 6), ...pool("early", 8, 10), ...pool("early", 12, 13)],
      },
      {
        id: "start-4",
        name: "Italienisch spielen",
        text: "Jetzt wird gespielt! Du startest aus deiner Eröffnung.",
        lesson: "Eröffnung geschafft heißt: alle Figuren draußen, König sicher. Dann such nach Tricks!",
        play: {
          starts: [
            { name: "Leicht", level: "leicht", fen: "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4", text: "Italienisch steht auf dem Brett. Rot sind deine Figuren in Gefahr. Entwickle dich fertig!" },
            { name: "Mittel", level: "mittel", fen: "r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4", text: "Knurr macht jetzt weniger Fehler. Denk an die goldenen Regeln!" },
          ],
        },
      },
      {
        id: "start-10",
        name: "Knurr spielt kein e5",
        text: "Viele antworten auf e4 ganz anders. Du brauchst nur eine Idee: der zweite Bauer in die Mitte!",
        meh: "Das geht auch, aber denk an die Idee: erst der zweite Bauer in die Mitte, dann die Figuren.",
        lesson: "Egal was kommt: Spiel bald d4. Dann Springer, Läufer, Rochade. Du musst keine Namen auswendig lernen!",
        show: [
          { fen: "rnbqkbnr/pppp1ppp/4p3/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2", last: ["e7", "e6"], line: ["d4", "d5", "exd5", "exd5", "Nf3", "Nf6", "Bd3", "Bd6", "O-O"], aims: [["d4", "e4"], ["d5"], ["e5"], ["h7"], []],
            says: ["Knurr spielt nur einen kleinen Schritt. Also nimmst du dir die ganze Mitte: d4!",
              "Knurr greift e4 an. Der einfachste Weg: tauschen. Dann ist die Spannung weg.",
              "Jetzt wie immer: Springer raus, Richtung Mitte.",
              "Der Läufer kommt nach d3 und schaut bis nach h7.",
              "Rochade, fertig! Ganz ohne auswendig zu lernen."] },
          { fen: "rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2", last: ["c7", "c5"], line: ["Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3"], aims: [["d4"], ["c5"], [], ["e4"]],
            says: ["Sizilianisch! Der Bauer auf c5 bewacht d4. Darum hilft zuerst der Springer.",
              "Jetzt kommt d4 trotzdem. Knurr darf ruhig tauschen.",
              "Dein Springer schlägt zurück und steht stark in der Mitte.",
              "Knurr greift e4 an. Der zweite Springer beschützt ihn und kommt dabei raus."] },
        ],
        ask: [
          { fen: "rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2", last: ["d7", "d5"], line: ["exd5", "Qxd5", "Nc3", "Qa5", "d4"], aims: [["d5"], ["d5"], []],
            asks: ["Knurr greift deinen Bauern sofort an. Was machst du mit ihm?", "Knurrs Dame steht früh in der Mitte. Entwickle dich mit Tempo!", "Die Dame ist weg. Und deine Idee?"],
            tips: ["Er kann schlagen, bevor er geschlagen wird.", "Welcher Springer kann die Dame angreifen?", "Der zweite Bauer in die Mitte!"],
            says: ["Einfach nehmen! Schlägt Knurr zurück, steht seine Dame zu früh draußen.", "Die Dame muss weg, und du hast schon eine Figur mehr im Spiel.", "Die Mitte gehört dir, und beide Läufer haben freie Bahn."] },
          { fen: "rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3", last: ["d7", "d5"], line: ["exd5", "cxd5", "Bd3"], aims: [["d5"], ["h7"]],
            asks: ["d4 steht schon. Knurr greift e4 an, diesmal mit Hilfe von c6. Was ist am einfachsten?", "Jetzt eine Figur raus. Welche hilft dir auch bei der Rochade?"],
            tips: ["Wie bei der Vorführung: Spannung wegnehmen.", "Dein Königsläufer. Such ihm ein Feld mit weiter Sicht!"],
            says: ["Getauscht, und die Mitte ist ruhig. Du hast nichts zu befürchten.", "Von d3 aus sieht er bis h7, und bei dir ist f1 frei für die Rochade."] },
          { fen: "r1bqkbnr/pp1ppppp/2n5/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3", last: ["b8", "c6"], line: ["d4", "cxd4", "Nxd4"], aims: [["c5"], ["d4"]],
            asks: ["Wieder c5, aber mit einem Springer dahinter. Dein Springer ist bereit. Und jetzt?", "Knurr hat geschlagen. Hol dir den Bauern zurück!"],
            tips: ["Es ist immer dieselbe Idee: der zweite Bauer in die Mitte.", "Dein Springer auf f3 sieht d4."],
            says: ["Auch hier klappt die Idee. Der Springer auf f3 passt auf d4 auf.", "Dein Springer steht in der Mitte, und deine Läufer haben offene Wege."] },
        ],
        alone: [
          { fen: "rnbqkbnr/ppp1pppp/3p4/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2", last: ["d7", "d6"], line: ["d4", "Nf6", "Nc3", "g6", "Nf3"],
            asks: ["Knurr spielt ganz vorsichtig. Was machst du?", "Knurr greift etwas an. Beschütze es mit einer neuen Figur!", "Und der nächste, bitte!"],
            tips: ["Die Idee dieses Levels!", "e4 ist bedroht. Welcher Springer hilft?", "Ein Springer schläft noch."],
            says: ["Zwei Bauern in der Mitte, und Knurr hat noch gar nichts.", "e4 ist beschützt, und eine Figur ist draußen.", "Beide Springer spielen mit. Danach kommen Läufer und Rochade."] },
          { fen: "rnbqkb1r/pppppppp/5n2/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 1 2", last: ["g8", "f6"], line: ["e5", "Nd5", "d4"],
            asks: ["Knurr greift e4 mit dem Springer an. Dreh den Spieß um!", "Der Springer ist geflohen. Und jetzt?"],
            tips: ["Dein Bauer kann weiterlaufen und dabei den Springer angreifen.", "Der Bauer auf e5 braucht einen Freund."],
            says: ["Jetzt muss Knurrs Springer laufen, und du gewinnst Platz.", "Der zweite Bauer beschützt e5 und nimmt sich die Mitte."] },
          { fen: "rnbqkbnr/pp1p1ppp/4p3/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3", last: ["e7", "e6"], line: ["d4", "cxd4", "Nxd4"],
            asks: ["Und noch einmal c5, jetzt mit e6. Was ist dein Plan?", ""],
            tips: ["Dein Springer steht schon bereit.", "Wer kann auf d4 zurückschlagen?"],
            says: ["Der Plan bleibt immer gleich. Gut gemerkt!", "Du stehst frei und bist schneller entwickelt als Knurr."] },
          { fen: "r1bqkbnr/pp2pppp/2n5/3p4/3P4/3B4/PPP2PPP/RNBQK1NR w KQkq - 2 5", last: ["b8", "c6"], ask: "Knurr holt den nächsten Springer heraus. Worauf musst du jetzt aufpassen?", best: ["c3"], ok: ["Ne2", "Be3", "Nf3"], tip: "Knurrs neuer Springer greift etwas an. Welche Figur oder welcher Bauer hilft?",
            why: "d4 war bedroht. Jetzt ist er beschützt, und deine Mitte steht fest." },
        ],
      },
      {
        id: "start-11",
        name: "Schottisch",
        text: "Du magst Angriffe? Mit Schottisch öffnest du die Mitte schon im dritten Zug!",
        meh: "Das geht auch, aber hier gibt es etwas Besseres. Was greift Knurr gerade an?",
        lesson: "e4, Springer f3, dann sofort d4! Offene Linien helfen dem, der schneller entwickelt ist. Also Figuren raus!",
        show: [SCOTCH],
        ask: [
          { ...SCOTCH, key: "schottisch",
            asks: ["Wie immer: Besetz die Mitte!", "Figur raus und dabei e5 angreifen!", "Jetzt anders als bei Italienisch: Öffne die Mitte!", "Hol dir den Bauern zurück!", "Knurr greift e4 an. Beschütze ihn mit einer neuen Figur!",
              "Dein Springer c3 ist gefesselt, e4 ist wieder in Gefahr. Ein Tausch verschafft dir Zeit!", "Jetzt e4 beschützen und die Rochade vorbereiten!", "Alles ist bereit. Und dein König?"],
            tips: ["Der Königsbauer.", "Der Springer neben dem König.", "Ein zweiter Bauer will in die Mitte und trifft dort auf e5.", "Dein Springer sieht d4.", "Der andere Springer sieht e4.",
              "Dein Springer auf d4 kann etwas schlagen.", "Dein Läufer kann e4 von hinten beschützen.", "König und Turm ziehen zusammen."] },
          { fen: "r1bqkbnr/pppp1ppp/8/8/3nP3/8/PPP2PPP/RNBQKB1R w KQkq - 0 5", last: ["c6", "d4"], best: ["Qxd4"], ask: "Knurr hat gleich die Springer getauscht. Darf deine Dame schon in die Mitte?", tip: "Welcher Springer könnte sie noch verjagen? Der von c6 ist weg!",
            why: "Hier ist die frühe Dame gut: Der Springer, der sie jagen könnte, ist getauscht." },
          { fen: "r1b1kbnr/pppp1ppp/2n5/8/3NP2q/8/PPP2PPP/RNBQKB1R w KQkq - 1 5", last: ["d8", "h4"], best: ["Nc3"], ok: ["Nb5"], ask: "Knurrs Dame greift früh e4 an. Beschütze ihn und komm dabei raus!", tip: "Eine frühe Dame wird später gejagt. Jetzt reicht eine ruhige neue Figur.",
            why: "e4 ist sicher, und bald drohst du Springer nach b5 oder d5. Die Dame steht dort nicht gut." },
        ],
        alone: [
          { key: "schottisch-2", fen: START, line: ["e4", "e5", "Nf3", "Nc6", "d4", "exd4", "Nxd4", "Bc5", "Be3", "Qf6", "c3", "Nge7", "Bc4", "O-O", "O-O"],
            says: [SCOTCH.says[0], SCOTCH.says[1], SCOTCH.says[2], SCOTCH.says[3], "Läufer nach e3: Er beschützt den Springer und kommt dabei raus.", "Bauer nach c3: Jetzt steht d4 felsenfest, auch gegen Dame und Läufer.",
              "Läufer nach c4: Er zielt auf f7 und macht die Rochade frei.", "Rochade! Alles ist beschützt, und dein f-Bauer kann bald angreifen."],
            asks: ["Spiel Schottisch. Los geht's!", "", "", "", "Knurr greift deinen Springer an. Welche neue Figur beschützt ihn?", "Jetzt greifen Dame, Läufer und Springer d4 an. Noch ein Beschützer!", "Der Springer steht fest. Hol den letzten Läufer!", ""] },
          { fen: "r1bqkb1r/pppp1ppp/2n5/8/3Nn3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6", last: ["f6", "e4"], ask: "Knurr hat sich deinen Bauern geholt. War das klug?", best: ["Nxe4"], tip: "Beschützt jemand Knurrs Springer auf e4?",
            why: "Knurr hat sich verrechnet: e4 war beschützt. Ein ganzer Springer für einen Bauern!" },
        ],
      },
      {
        id: "start-9",
        name: "London mit d4",
        text: "Mal etwas anderes: d4, Läufer f4 und eine Mauer aus e3 und c3. Ruhig und stabil.",
        meh: "Das geht auch, gehört aber nicht zum London-Plan: d4, Läufer f4, e3, Figuren raus.",
        lesson: "London: d4, Läufer f4, e3, Springer f3, Läufer d3, c3. Der Läufer kommt raus, bevor e3 ihn einsperrt!",
        show: [LONDON],
        ask: [{ ...LONDON, key: "london",
          asks: ["Diesmal nicht e4. Welcher Bauer besetzt sonst die Mitte?", "Welche Figur muss raus, bevor du die Bauernmauer baust?", "Mach d4 fest und lass den anderen Läufer heraus!",
            "Noch eine Figur raus, Richtung Mitte!", "Knurr will deinen Läufer tauschen. Wohin mit ihm?", "Welche Figur kann jetzt auf Knurrs Königsflügel zielen?", "Knurr greift d4 an. Welcher Bauer hilft?"],
          tips: ["Der Bauer vor der Dame.", "Der Läufer neben der Dame.", "Ein kleiner Schritt mit dem Königsbauern.", "Der Springer neben dem König.",
            "Zieh ihn zurück, so bleibt er auf derselben Diagonale.", "Dein zweiter Läufer sieht von dort bis h7.", "Ein Bauer, der d4 beschützen kann."] }],
        alone: [{ key: "london-2", fen: START, line: ["d4", "Nf6", "Bf4", "e6", "e3", "d5", "Nf3", "Be7", "Bd3", "O-O", "O-O"],
          says: [LONDON.says[0], LONDON.says[1], LONDON.says[2], LONDON.says[3], LONDON.says[5], "Rochade! Alle stehen gut, und dein König ist sicher."],
          asks: ["Spiel London. Los geht's!", "", "", "", "", "Knurr ist fertig entwickelt. Und dein König?"] }],
      },
      blackLevel({
        id: "start-5",
        name: "Schwarz gegen e4",
        text: "Jetzt hast du Schwarz, und Knurr fängt an. Halte in der Mitte dagegen!",
        meh: "Das geht auch, passt aber nicht zum Plan: Mitte halten, Figuren raus, Rochade.",
        lesson: "Gegen e4: e5, Springer c6, Läufer c5, Springer f6, d6 und Rochade. Fast wie Italienisch, nur gespiegelt!",
        show: [{ ...BLACK_E4 }],
        ask: [{ ...BLACK_E4, key: "schwarz-e4",
          asks: ["Knurr steht mit e4 in der Mitte. Wie hältst du dagegen?", "Dein Bauer auf e5 ist bedroht. Wer beschützt ihn und kommt dabei raus?",
            "Knurrs schwacher Punkt ist f2. Welche Figur kann darauf zielen?", "Noch eine Figur raus, und zwar mit Angriff auf e4!",
            "Mach e5 richtig fest und deinem zweiten Läufer den Weg frei!", "Alles ist bereit. Und dein König?"],
          tips: ["Stell deinen Bauern direkt vor seinen.", "Ein Springer, der Richtung Mitte springt.", "Er zieht schräg und steht neben deinem König.",
            "Dein zweiter Springer sieht von dort e4.", "Ein kleiner Bauernzug neben e5.", "König und Turm ziehen zusammen."] }],
        alone: [{ key: "schwarz-e4-2", fen: AFTER_E4, line: ["e5", "Nf3", "Nc6", "Bc4", "Nf6", "d3", "Bc5", "c3", "d6", "O-O", "O-O"],
          says: [0, 1, 3, 2, 4, 5].map((i) => BLACK_E4.says[i]),
          asks: ["Knurr spielt e4. Was antwortest du?", "", "Spring raus und greif dabei e4 an!", "", "", ""] }],
      }),
      blackLevel({
        id: "start-6",
        name: "Schnelle Angriffe",
        text: "Viele Gegner wollen schnell mattsetzen. Mit ruhigen Zügen lachst du darüber!",
        meh: "Vorsicht, damit ist die Gefahr noch nicht gebannt. Worauf zielt Knurr?",
        lesson: "Kommt die Dame früh, frag: Welches Feld greift sie an? Decken, und dann mit Tempo Figuren entwickeln.",
        show: [
          { fen: "rnbqkbnr/pppp1ppp/8/4p2Q/4P3/8/PPPP1PPP/RNB1KBNR b KQkq - 1 2", last: ["d1", "h5"], line: ["Nc6", "Bc4", "g6", "Qf3", "Nf6"], aims: [["e5", "f7"], ["f7", "h5"], ["f7", "f3"]],
            says: ["Die Dame zielt auf e5 und f7. Den Bauern f7 beschützt dein König, e5 noch keiner. Also hilft der Springer!",
              "Jetzt zielt auch der Läufer auf f7: zwei gegen einen, das wäre Schäfermatt! Der Bauer auf g6 jagt die Dame weg.",
              "Sie droht noch mal auf f7. Der Springer stellt sich dazwischen, und du bist weiter entwickelt als Knurr."] },
        ],
        ask: [
          { fen: "rnbqk1nr/pppp1ppp/8/2b1p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3", last: ["d1", "h5"], best: ["Qe7"], ok: ["Qf6"], ask: "Diesmal sind f7 und e5 gleichzeitig bedroht. Ein Zug rettet beide!", tip: "Welche Figur kann sich so hinstellen, dass sie f7 und e5 sieht?",
            why: "Die Dame beschützt f7 und e5 auf einmal. Danach jagst du Knurrs Dame in Ruhe weg.",
            traps: { g6: { reply: "Qxe5+", text: "f7 ist gerettet, aber jetzt fällt e5, und zwar mit Schach. Dahinter ist auch dein Turm auf h8 dran!" } } },
          { fen: "r1bqkbnr/pp1ppppp/2n5/2p5/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 3 3", last: ["d1", "f3"], best: ["Nf6", "e6", "Ne5"], ok: ["Nh6"], ask: "Eine andere Eröffnung, derselbe Trick. Worauf zielt Knurr?", tip: "Du kannst dem Läufer oder der Dame die Sicht auf f7 versperren.",
            why: "f7 ist sicher! Merk dir das Bild: Dame und Läufer schauen auf dasselbe Feld neben deinem König." },
          { fen: "r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4", last: ["f3", "g5"], best: ["d5"], ask: "Springer und Läufer greifen f7 an. Der König allein reicht nicht!", tip: "Kannst du dem Läufer mit einem Bauern die Sicht auf f7 versperren?",
            why: "Der Bauer auf d5 stellt sich dem Läufer in den Weg und greift ihn sogar an." },
          { fen: "r1bqkb1r/ppp2ppp/2n2n2/3Pp1N1/2B5/8/PPPP1PPP/RNBQK2R b KQkq - 0 5", last: ["e4", "d5"], best: ["Na5", "b5", "Nd4"], ask: "Knurr hat auf d5 geschlagen. Einfach zurückschlagen?", tip: "Schlägst du mit dem Springer, wird f7 wieder schwach. Greif lieber den Läufer an!",
            why: "Gut aufgepasst! Der Läufer ist Knurrs wichtigster Angreifer, und du störst ihn.",
            traps: { Nxd5: { reply: "Nxf7", text: "Da ist es passiert: Der Springer opfert sich auf f7, und dein König muss mitten aufs Brett." } } },
        ],
        alone: [
          { fen: "r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 3 3", last: ["d1", "f3"], ask: "Knurrs Dame kommt früh heraus. Was hat sie vor, und was tust du dagegen?", best: ["Nf6", "Qf6"], ok: ["Qe7", "Nh6"], tip: "Folge den Linien von Dame und Läufer. Wo treffen sie sich?",
            why: "Wieder war f7 das Ziel, und du hast es rechtzeitig gesehen." },
          { fen: "r1bqk1nr/pppp1Bpp/2n5/2b1p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 0 4", last: ["c4", "f7"], ask: "Knurrs Läufer schlägt mitten in deine Stellung. Was tust du?", best: ["Kxf7"], tip: "Knurr gibt Schach. Beschützt jemand seinen Läufer?",
            why: "Der Läufer war einfach geschenkt! Nicht jeder wilde Angriff ist gut, also rechne nach und greif zu." },
          { fen: "rnbqkb1r/ppp2ppp/4pn2/1N1p4/3P1B2/8/PPP1PPPP/R2QKBNR b KQkq - 3 4", last: ["c3", "b5"], ask: "Eine andere Eröffnung: Was hat Knurrs Springer vor?", best: ["Na6", "Bb4+", "Bd6"], tip: "Diesmal ist es nicht f7. Wohin zielen Springer und Läufer gemeinsam?",
            why: "Knurr wollte auf c7 schlagen und dort König und Turm gabeln. Das hast du verhindert." },
          { fen: "rnbqk1nr/ppppppbp/6p1/8/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 3 3", last: ["d1", "f3"], ask: "Wieder zielen Dame und Läufer zusammen. Wie hältst du diesmal dagegen?", best: ["e6"], ok: ["Nh6"], tip: "Der Springer auf f6 hilft hier nicht, denn e5 würde ihn vertreiben. Versperr lieber dem Läufer den Weg!",
            why: "Der Bauer auf e6 macht die Tür für den Läufer zu. Jetzt kannst du dich in Ruhe entwickeln." },
        ],
      }),
      blackLevel({
        id: "start-7",
        name: "Schwarz gegen d4",
        text: "Fängt Knurr mit d4 an, bauen wir eine feste Mauer: d5 und e6.",
        meh: "Das geht auch, passt aber nicht zum Plan: d5 festhalten, Figuren raus, Rochade.",
        lesson: "Gegen d4: d5, e6, Springer f6, Läufer e7 und Rochade. Fest wie eine Burg.",
        show: [{ ...BLACK_D4 }],
        ask: [{ ...BLACK_D4, key: "schwarz-d4",
          asks: ["Knurr steht mit d4 in der Mitte. Wie hältst du dagegen?", "Knurr greift d5 an. Welcher Bauer macht ihn fest?", "Eine Figur raus, die d5 auch beschützt!",
            "Dein Springer ist gefesselt, dahinter steht die Dame. Wer stellt sich dazwischen?", "Alles ist bereit. Und dein König?", "Ein Springer schläft noch. Er kann seinem Kollegen auf f6 helfen!"],
          tips: ["Stell deinen Bauern direkt vor seinen.", "Ein kleiner Schritt, dann kann er auf d5 zurückschlagen.", "Der Springer auf der Königsseite.",
            "Ein ruhiger Läuferzug, nur ein Feld.", "König und Turm ziehen zusammen.", "Er springt auf ein Feld direkt vor deiner Dame."] }],
        alone: [{ key: "schwarz-d4-2", fen: AFTER_D4, line: ["d5", "Nf3", "Nf6", "Bf4", "e6", "e3", "Be7", "Bd3", "O-O"],
          says: [BLACK_D4.says[0], "Springer nach f6: Er kommt ins Spiel und passt auf e4 auf.", "Bauer nach e6: Er beschützt d5 und macht den Läufer frei.", "Läufer nach e7: Er macht den Weg für die Rochade frei.", BLACK_D4.says[4]],
          asks: ["Knurr spielt d4. Was antwortest du?", "Knurr greift noch nichts an. Hol deinen Königsspringer!", "Mach die Mauer fest!", "", ""] }],
      }),
      blackLevel({
        id: "start-8",
        name: "Mit Schwarz spielen",
        text: "",
        lesson: "Mit Schwarz erst sicher stehen, dann zuschlagen: Mitte halten, Figuren raus, Rochade.",
        play: {
          level: "leicht",
          starts: [
            { name: "Gegen e4", fen: START, books: [["e4", "Nf3", "Bc4"], ["e4", "Bc4", "Qh5"], ["e4", "Nf3", "d4"]], text: "Du hast Schwarz. Denk an e5 und deine Figuren!" },
            { name: "Gegen d4", fen: START, books: [["d4", "c4", "Nc3"], ["d4", "Nf3", "Bf4"]], text: "Du hast Schwarz. Bau deine Mauer mit d5 und e6!" },
          ],
        },
      }),
    ],
  },
  {
    id: "mitte",
    title: "Mittelspiel",
    about: "Was tun, wenn gerade kein Trick geht?",
    guide: ["w", "r"],
    who: "Toni",
    story: "Knurrs Spur verliert sich. Toni macht mit dir einen Plan.",
    ending: "Der Plan steht. Knurr sitzt oben auf dem Nachtberg!",
    tile: ["teal", "grid"],
    levels: [
      {
        id: "mitte-1",
        name: "Die faulste Figur",
        goal: "Kein Trick in Sicht. Welche Figur braucht ein besseres Feld?",
        text: "Ich bin Toni. Kein Trick da? Dann such die Figur, die am wenigsten tut!",
        meh: "Spielbar, aber eine andere Figur hat Hilfe nötiger. Wer sieht am wenigsten?",
        lesson: "Kein Trick? Frag: Welche Figur sieht am wenigsten? Gib ihr ein besseres Feld.",
        show: pool("improve", 0, 2), ask: pool("improve", 2, 6), alone: pool("improve", 6, 10),
      },
      {
        id: "mitte-2",
        name: "Offene Linien",
        goal: "Wo gehört dein Turm hin?",
        text: "Türme wie ich brauchen freie Bahn. Such Linien, auf denen kein eigener Bauer steht!",
        meh: "Das geht, aber ein Turm könnte gerade mehr. Wo hat er freie Bahn?",
        lesson: "Türme gehören auf offene Linien. Das beste Ziel ist die siebte Reihe.",
        show: pool("file", 0, 2), ask: pool("file", 2, 6), alone: pool("file", 6, 10),
      },
      {
        id: "mitte-3",
        name: "Der Vorposten",
        goal: "Wo findet dein Springer einen Vorposten?",
        text: "Ein Springer mitten in Knurrs Hälfte, den kein Bauer vertreiben kann: ein Traum!",
        meh: "Nicht schlecht, aber dein Springer hätte ein Traumfeld. Siehst du es?",
        lesson: "Vorposten: von einem Bauern beschützt, von keinem Bauern angreifbar. Da gehört ein Springer hin!",
        show: pool("outpost", 0, 1), ask: pool("outpost", 1, 5), alone: pool("outpost", 5, 9),
      },
      {
        id: "mitte-4",
        name: "Der Bauernhebel",
        goal: "Mit welchem Bauern greifst du Knurrs Kette an?",
        text: "Alles zugestellt? Ein Bauer kann die Stellung aufbrechen. Das nennt man Hebel.",
        meh: "Möglich, aber damit bleibt alles zu. Welcher Bauer kann Knurrs Kette angreifen?",
        lesson: "Sind die Linien zu, such einen Bauernzug, der Knurrs Bauern angreift. Danach haben deine Figuren Platz.",
        show: pool("lever", 0, 2), ask: pool("lever", 2, 6), alone: pool("lever", 6, 10),
      },
      {
        id: "plan-3",
        name: "Angriff auf den König",
        goal: "Greif Knurrs König an: Matt in zwei Zügen!",
        text: "Willst du angreifen, hol Dame und Helfer zum gegnerischen König!",
        question: "Mehrere Figuren zielen auf Knurr. Welcher Zug reißt seine Mauer ein?",
        lesson: "Greif mit mindestens zwei Figuren an, und prüf jedes Schach und jeden Schlag beim König.",
        show: pool("attack", 0, 2), ask: pool("attack", 2, 6), alone: pool("attack", 7, 12),
      },
      {
        id: "mitte-5",
        name: "Mittelspiel spielen",
        text: "Jetzt mit Plan! Keine Eile.",
        lesson: "Frag bei jedem Zug: Droht Knurr etwas? Habe ich einen Trick? Und sonst: Wer ist meine faulste Figur?",
        play: {
          level: "leicht",
          starts: [
            { name: "Ruhig", fen: "r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP1N1PPP/R1BQ1RK1 w - - 0 8", text: "Die Eröffnung ist vorbei. Such deine faulste Figur und eine offene Linie!" },
            { name: "Offen", fen: "r2q1rk1/ppp1bppp/2n1bn2/8/8/2NB1N2/PPP2PPP/R1BQ1RK1 w - - 0 10", text: "Viele freie Linien! Hol deine Türme ins Spiel, bevor Knurr es tut." },
          ],
        },
      },
    ],
  },
  {
    id: "plan",
    title: "Endspiel",
    about: "Bauern verwandeln und mit dem König kämpfen.",
    guide: ["w", "k"],
    who: "König Karl",
    story: "Auf dem Gipfel wartet Knurr. König Karl bringt seinen letzten Bauern mit.",
    ending: "Geschafft! Vom Gipfel siehst du den ganzen Weg, den du gegangen bist.",
    tile: ["indigo", "trophy"],
    levels: [
      {
        id: "plan-1",
        name: "Der Bauer rennt",
        goal: "Dein Bauer will eine Dame werden. Wie schafft er es?",
        text: "Ich bin König Karl. Ein Bauer, der durchkommt, wird eine Dame. Das entscheidet Partien!",
        question: "Ein Bauer will Dame werden. Wie hilfst du ihm?",
        tip: "Kann der Bauer sofort laufen? Oder musst du erst einen Bewacher ablenken?",
        lesson: "Das Quadrat: Kommt der König nicht in das Quadrat vor dem Bauern, rennt der Bauer durch.",
        show: [
          { fen: "8/8/8/P7/8/6k1/8/7K w - - 0 1", line: ["a6", "Kf4", "a7", "Ke5", "a8=Q"], zones: [["a8", "b8", "c8", "d8", "a7", "b7", "c7", "d7", "a6", "b6", "c6", "d6", "a5", "b5", "c5", "d5"], ["a8", "b8", "c8", "a7", "b7", "c7", "a6", "b6", "c6"], ["a8", "b8", "a7", "b7"]],
            says: ["Zeichne ein Quadrat vom Bauern bis zum Rand. Knurr kommt nicht rechtzeitig hinein, also lauf los!",
              "Das Quadrat wird kleiner, und Knurr ist immer noch draußen.", "Geschafft: eine neue Dame! Das Rechnen mit dem Quadrat spart dir das Zählen."] },
          ...pool("promotion", 1, 2),
        ],
        ask: pool("promotion", 2, 6), alone: pool("promotion", 6, 11),
      },
      {
        id: "plan-2",
        name: "Der König geht voran",
        goal: "Die Damen sind weg. Wie kommst du jetzt weiter?",
        text: "Im Endspiel darf ich endlich mitspielen! Da ist der König eine starke Figur.",
        question: "Nur noch Könige und Bauern. Wer ist schneller?",
        tip: "Zähl die Züge: Wie viele braucht dein Bauer, wie viele braucht Knurr?",
        lesson: "Sind die Damen weg, geht dein König nach vorn und macht dem Bauern den Weg frei.",
        show: [
          { fen: "4k3/8/4K3/4P3/8/8/8/8 w - - 0 1", line: ["Kd6", "Kd8", "e6", "Ke8", "e7", "Kf7", "Kd7", "Kg7", "e8=Q"], aims: [["d6", "e7"], ["e7"], ["e8"], ["e8"], []],
            says: ["Der König geht vor dem Bauern her, nicht dahinter! Von d6 aus bewacht er schon e7.",
              "Der Bauer rückt nach. Dein König beschützt ihn.",
              "Noch ein Schritt. Knurr muss zur Seite, denn andere Felder hat er nicht.",
              "Dein König nimmt das Feld d7 und bewacht e8, wo der Bauer hinwill.",
              "Eine neue Dame! Ohne deinen König vorn hätte Knurr den Weg versperrt."] },
        ],
        ask: pool("pawns", 0, 4), alone: pool("pawns", 5, 9),
      },
      {
        id: "plan-4",
        name: "Endspiel spielen",
        text: "Verwandle deinen Vorteil in einen Sieg!",
        lesson: "König nach vorn, Freibauern laufen lassen, dann mit der neuen Dame mattsetzen.",
        play: {
          level: "mittel",
          starts: [
            { name: "Bauern", fen: "4k3/pp3p2/8/8/8/8/PPP2PPP/4K3 w - - 0 1", text: "Du hast zwei Bauern mehr. König nach vorn, und dann schick einen Bauern los!" },
            { name: "Läufer", fen: "4k3/ppp2ppp/8/8/8/8/PPP2PPP/2B1K3 w - - 0 1", text: "Du hast einen Läufer mehr. Hol damit Bauern, dann läuft deiner durch." },
          ],
        },
      },
    ],
  },
];

// Knurr zum Üben: eine ganze Partie, frei wählbar schwer.
const FREE_GAME = {
  free: true,
  id: "partie",
  name: "Partie gegen Knurr",
  text: "Eine ganze Partie!",
  lesson: "Nach jeder Partie: Such den einen Zug, den du heute anders machen würdest.",
  play: {
    // Die ersten vier sind alte feste Stufen. Sie bleiben nur, damit angefangene Partien weitergehen. Neue hinten anfügen!
    starts: [
      { name: "Leicht", level: "leicht", fen: START, text: "Rot sind deine Figuren in Gefahr. Denk an Zentrum, Figuren raus, Rochade!" },
      { name: "Mittel", level: "mittel", fen: START, text: "Knurr passt jetzt besser auf. Prüf vor jedem Zug: Was droht er?" },
      { name: "Schwer", level: "schwer", fen: START, text: "Knurr übersieht fast nichts mehr. Lass keine Figur ungeschützt!" },
      { name: "Profi", level: "profi", fen: START, text: "Jetzt gibt Knurr alles. Viel Glück!" },
      { name: "Passend", level: "passend", fen: START, text: "Knurr ist heute ungefähr so stark wie du. Wer passt besser auf?" },
      { name: "Locker", level: "locker", fen: START, text: "Knurr macht es dir leichter. Rot sind deine Figuren in Gefahr." },
      { name: "Fordernd", level: "fordernd", fen: START, text: "Knurr ist stärker als du. Verlieren ist normal, gewinnen zählt extra!" },
      { name: "Frei", level: "frei", fen: START, text: "Du hast die Stärke selbst gewählt. Viel Glück!" },
    ],
  },
};

// Dieselbe Partie mit Schwarz: Knurr fängt an, mal mit e4, mal mit d4.
const FREE_GAME_BLACK = blackLevel({
  ...FREE_GAME,
  id: "partie-schwarz",
  play: { starts: FREE_GAME.play.starts.map((start) => ({ ...start, books: [["e4"], ["d4"], ["e4", "Nf3"]] })) },
});

// Messpartien fürs Lerntagebuch: ohne Hilfe, immer gegen denselben Knurr, abwechselnd Weiß und Schwarz.
const MEASURE_ELO = 650;
const MEASURE_GAME = {
  ...FREE_GAME,
  measure: true,
  id: "messen",
  name: "Messpartie",
  play: { starts: [{ name: "Messpartie", level: "messen", fen: START, text: "Diesmal ohne Tipps und ohne Zurücknehmen. Spiel einfach so gut, wie du kannst!" }] },
};
const MEASURE_GAME_BLACK = blackLevel({
  ...MEASURE_GAME,
  id: "messen-schwarz",
  play: { starts: MEASURE_GAME.play.starts.map((start) => ({ ...start, books: [["e4"], ["d4"], ["e4", "Nf3"]] })) },
});

// Das nächste Level derselben Welt, oder undefined am Ende.
const levelAfter = (world, level) => world.levels[world.levels.indexOf(level) + 1];

if (typeof module !== "undefined") module.exports = { WORLDS, FREE_GAME, FREE_GAME_BLACK, MEASURE_GAME, MEASURE_GAME_BLACK, MEASURE_ELO, POOLS, pool };
