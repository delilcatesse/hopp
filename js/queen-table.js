// Kennt für jede Stellung "König und Dame gegen König" den schnellsten Weg zum Matt,
// und genauso für "König und Turm gegen König".
// Gerechnet wird rückwärts: vom Matt aus zu allen Stellungen, die dorthin führen.
// Felder sind nummeriert: 0 = a8 (oben links), 63 = h1 (unten rechts).
function createMateTable(directions) {
  const LINES = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const NEVER = 255;
  const at = (k, q, b) => (k << 12) | (q << 6) | b;
  const step = (s, [dx, dy]) => {
    const x = (s & 7) + dx;
    const y = (s >> 3) + dy;
    return x < 0 || y < 0 || x > 7 || y > 7 ? -1 : y * 8 + x;
  };
  const NEAR = Array.from({ length: 64 }, (_, s) => LINES.map((d) => step(s, d)).filter((t) => t >= 0));
  const RAYS = Array.from({ length: 64 }, (_, s) => LINES.slice(0, directions).map((d) => {
    const ray = [];
    for (let t = step(s, d); t >= 0; t = step(t, d)) ray.push(t);
    return ray;
  }));

  // Wohin sieht die Dame, wenn nur ein Feld (der eigene König) im Weg steht?
  function queenSees(q, blocker) {
    const seen = [];
    for (const ray of RAYS[q]) for (const t of ray) {
      if (t === blocker) break;
      seen.push(t);
    }
    return seen;
  }

  let table = null; // [Züge bis Matt, wenn Weiß zieht; wenn Schwarz zieht]

  function build() {
    if (table) return table;
    const white = new Uint8Array(1 << 18).fill(NEVER);
    const black = new Uint8Array(1 << 18).fill(NEVER);
    const waysOut = new Uint8Array(1 << 18);
    const checked = new Uint8Array(1 << 18);
    let mates = [];

    for (let k = 0; k < 64; k++) for (let q = 0; q < 64; q++) {
      if (k === q) continue;
      const attacked = new Uint8Array(64);
      for (const t of queenSees(q, k)) attacked[t] = 1;
      const protectedQueen = NEAR[k].includes(q);
      for (let b = 0; b < 64; b++) {
        if (b === k || b === q || NEAR[k].includes(b)) continue;
        const key = at(k, q, b);
        checked[key] = attacked[b];
        let ways = 0;
        for (const t of NEAR[b]) {
          if (t === k || NEAR[k].includes(t)) continue;
          if (t === q) { if (!protectedQueen) ways = 100; } // Dame weg: kein Matt mehr möglich
          else if (!attacked[t]) ways++;
        }
        waysOut[key] = ways;
        if (ways === 0 && attacked[b]) { black[key] = 0; mates.push(key); }
      }
    }

    for (let distance = 1; mates.length; distance++) {
      const next = [];
      for (const key of mates) {
        const k = key >> 12, q = (key >> 6) & 63, b = key & 63;
        const sources = NEAR[k].filter((s) => s !== q && s !== b && !NEAR[s].includes(b)).map((s) => at(s, q, b));
        for (const ray of RAYS[q]) for (const s of ray) {
          if (s === k || s === b) break;
          sources.push(at(k, s, b));
        }
        for (const from of sources) {
          if (checked[from] || white[from] !== NEVER) continue;
          white[from] = distance;
          const fk = from >> 12, fq = (from >> 6) & 63;
          for (const s of NEAR[b]) {
            if (s === fk || s === fq || NEAR[fk].includes(s)) continue;
            const before = at(fk, fq, s);
            if (--waysOut[before] === 0) { black[before] = distance; next.push(before); }
          }
        }
      }
      mates = next;
    }
    table = { white, black };
    return table;
  }

  // Züge bis zum Matt. Infinity heißt: so ist kein Matt mehr zu erzwingen.
  const read = (list, k, q, b) => (list[at(k, q, b)] === NEVER ? Infinity : list[at(k, q, b)]);
  const whiteToMove = (k, q, b) => read(build().white, k, q, b);
  const blackToMove = (k, q, b) => read(build().black, k, q, b);

  return { whiteToMove, blackToMove };
}

// Die ersten vier Richtungen sind gerade (Turm), alle acht zusammen ergeben die Dame.
const QueenTable = createMateTable(8);
const RookTable = createMateTable(4);

if (typeof module !== "undefined") module.exports = { QueenTable, RookTable };
