// Klar gewonnene Stellungen aus Testpartien auf Anfängerniveau, die NICHT oder nicht in 80 Zügen gewonnen wurden.
// Erzeugt von tools/strength/wins.js, geprüft mit Stockfish, bitte nicht von Hand ändern.
const WINS = [
  {"side":"w","fen":"8/8/8/5p2/3P4/5k2/8/5K2 w - - 0 1"},
  {"side":"b","fen":"8/8/8/8/2K5/7Q/5kp1/8 w - - 0 1"},
  {"side":"b","fen":"3Q4/7p/8/4kPp1/8/8/5K2/8 w - - 0 1"},
  {"side":"b","fen":"8/3R4/8/6K1/8/1p6/1Pk4P/Q2b4 w - - 0 1"},
  {"side":"w","fen":"8/1ppk4/5R2/2B1P1P1/5P2/2P3q1/PKP5/8 w - - 0 1"},
  {"side":"w","fen":"3k3r/5ppp/8/2p5/5PB1/4PN2/1P1N2PP/7K w - - 0 1"},
  {"side":"b","fen":"6k1/2b5/1p6/p2pp3/1P4b1/N2p2P1/P4K1P/2R3NR w - - 0 1"},
  {"side":"w","fen":"5rk1/8/1p1qp1p1/1Q3p1p/4PN2/1P4P1/5P1P/4KB1R w K - 0 1"},
  {"side":"w","fen":"4rk2/ppp4p/4B1p1/1b3P2/3R4/5N2/1PP2P1P/4K2R w K - 0 1"},
  {"side":"b","fen":"7b/2q2k2/3p1p1B/4p3/1P2P3/P1N2P1b/2Q2P2/R4RK1 w - - 0 1"},
  {"side":"w","fen":"4k3/1Q5r/2ppb3/4p1Bp/2P1P3/3P1N2/1P3PPP/6K1 w - - 0 1"},
  {"side":"w","fen":"r7/pp3pk1/n1p5/3p2BR/3P2b1/NPP2R2/P4K1P/4r3 w - - 0 1"},
  {"side":"b","fen":"4k2r/p1pp2pp/1p3n2/8/5B2/PQN2q2/P4P1P/R4RK1 w k - 0 1"},
  {"side":"b","fen":"rq5k/pp5p/2p5/3Bp1p1/8/2PQ1PPb/4K2P/R1B3R1 w - - 0 1"},
  {"side":"w","fen":"r3k2r/pp2n1pp/4p3/2n3B1/8/8/PPP2PPP/RN2Q1K1 w kq - 0 1"},
  {"side":"w","fen":"5b1r/p3k3/3p1p2/2qBpb1p/2P5/Pr2BN2/RP2QPPP/5RK1 w - - 0 1"},
  {"side":"b","fen":"rn3b1r/pp3kpp/2p5/7q/5P2/N5Pb/PPPP4/R1BQ2RK w - - 0 1"},
  {"side":"b","fen":"r1b1k2r/ppp3pp/2n2p2/3p4/R2B4/4P3/1P3PPP/1N2KBNR w Kkq - 0 1"},
  {"side":"b","fen":"r1b1k2r/ppp3pp/1b3n2/3Bp3/1P6/6P1/P2P1P1P/R1BQK1NR w KQkq - 0 1"},
  {"side":"w","fen":"r1bqkbr1/1pp1np1p/p3p1p1/1N1pQ1B1/3PP3/5NP1/nP3PBP/1R3RK1 w q - 0 1"},
];

if (typeof module !== "undefined") module.exports = { WINS };
