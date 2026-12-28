// Der Einstufungstest: wenige Stellungen, ein Zug pro Stellung, danach eine Schätzung der Stärke.
// ODDS sagt für jede Aufgabe, wie viele von 100 Spielern mit 400, 500 ... 1400 Elo den Zug finden.
// Gemessen mit einem Modell, das Menschen nachahmt. Erzeugt von tools/strength/placement.js,
// die Liste bitte nicht von Hand ändern.
const Placement = (() => {
  const QUESTIONS = 10;
  const ELOS = [400, 500, 600, 700, 800, 900, 1000, 1200, 1400];
  const ODDS = {
    "07ME7": [32, 38, 48, 59, 71, 82, 90, 96, 97],
    "02nXf": [32, 45, 62, 77, 85, 90, 92, 94, 94],
    "00qIK": [29, 42, 53, 62, 71, 78, 83, 91, 94],
    "09Yot": [45, 59, 73, 83, 88, 92, 94, 97, 97],
    "04bIW": [18, 24, 30, 36, 42, 48, 54, 67, 79],
    "05KB9": [43, 57, 70, 80, 86, 89, 90, 92, 92],
    "04QwV": [51, 58, 66, 73, 80, 86, 90, 95, 97],
    "08jHb": [25, 38, 51, 59, 65, 69, 72, 78, 84],
    "02bmv": [58, 68, 80, 87, 90, 92, 93, 95, 96],
    "03Vfo": [45, 41, 37, 36, 39, 46, 55, 72, 85],
    "03Vq2": [15, 33, 55, 73, 83, 89, 93, 97, 97],
    "05lsU": [14, 31, 53, 67, 75, 80, 84, 90, 94],
    "054Pk": [25, 33, 42, 55, 66, 74, 80, 91, 96],
    "05hfp": [25, 30, 36, 46, 58, 68, 76, 87, 92],
    "02Zr8": [40, 50, 61, 73, 81, 87, 90, 94, 96],
    "05z6j": [40, 51, 62, 71, 79, 84, 88, 92, 95],
    "05Cre": [20, 25, 34, 43, 53, 61, 66, 74, 77],
    "012uA": [40, 55, 68, 77, 83, 87, 89, 91, 92],
    "02lt5": [40, 47, 53, 60, 66, 72, 78, 86, 91],
    "04dnJ": [18, 23, 28, 33, 37, 43, 49, 62, 74],
    "02bRz": [10, 18, 31, 47, 60, 69, 75, 82, 88],
    "07gVt": [27, 34, 48, 62, 74, 81, 85, 90, 93],
    "01pTi": [20, 30, 43, 56, 67, 75, 80, 86, 90],
    "048Mr": [25, 36, 52, 65, 74, 80, 84, 89, 93],
    "08bY9": [22, 32, 46, 59, 69, 76, 80, 86, 89],
    "00Evs": [10, 14, 21, 28, 38, 48, 56, 69, 77],
    "095vB": [30, 38, 47, 56, 68, 77, 84, 91, 94],
    "00IYH": [35, 36, 39, 46, 55, 66, 75, 90, 96],
    "04J3X": [36, 46, 56, 66, 76, 84, 89, 93, 97],
    "03lLj": [7, 10, 16, 23, 32, 41, 48, 61, 69],
    "04H0e": [34, 44, 56, 67, 76, 83, 88, 94, 97],
    "04vvO": [23, 26, 32, 39, 47, 57, 65, 78, 85],
    "06kCf": [40, 42, 43, 45, 51, 59, 67, 82, 91],
    "013JE": [60, 69, 78, 86, 91, 94, 95, 97, 97],
    "04VpU": [51, 54, 56, 61, 67, 74, 81, 89, 93],
    "0724U": [60, 70, 78, 83, 87, 90, 93, 95, 97],
    "07dOO": [66, 74, 82, 88, 92, 94, 95, 97, 97],
    "00iyx": [35, 42, 50, 58, 66, 71, 74, 76, 76],
    "03RpL": [38, 45, 56, 65, 71, 73, 74, 75, 76],
    "02X7P": [48, 53, 57, 61, 63, 66, 68, 74, 78],
    "03av1": [33, 42, 56, 69, 77, 83, 87, 93, 95],
    "08GS6": [22, 31, 38, 47, 57, 64, 68, 74, 77],
    "006OI": [46, 49, 54, 62, 69, 75, 79, 84, 87],
    "03Nmh": [15, 20, 26, 32, 38, 43, 48, 55, 58],
    "049u9": [29, 33, 36, 42, 49, 56, 61, 68, 71],
    "025y9": [46, 52, 57, 63, 70, 75, 79, 84, 86],
    "04VZT": [24, 24, 25, 29, 34, 40, 46, 54, 60],
    "0100g": [37, 42, 47, 53, 59, 63, 67, 73, 77],
    "0695y": [49, 52, 54, 58, 64, 70, 75, 81, 84],
    "00KMV": [36, 47, 53, 59, 63, 67, 70, 75, 76],
    "06grE": [24, 31, 39, 48, 59, 68, 76, 87, 94],
    "072Q8": [11, 20, 36, 50, 60, 66, 68, 69, 68],
    "08C5a": [34, 43, 53, 63, 72, 80, 85, 90, 93],
    "04Hrx": [15, 22, 33, 44, 53, 60, 65, 73, 79],
    "06g7J": [34, 43, 54, 65, 74, 80, 85, 90, 93],
    "02Mt2": [46, 62, 75, 84, 90, 93, 95, 97, 97],
    "05kni": [20, 26, 33, 40, 49, 57, 63, 71, 76],
    "03VTq": [30, 39, 47, 56, 64, 70, 74, 80, 85],
    "07BVD": [36, 41, 45, 51, 58, 64, 71, 81, 87],
    "07Wua": [32, 37, 44, 52, 60, 68, 73, 79, 81],
    "07AwJ": [5, 6, 9, 14, 22, 33, 44, 62, 75],
    "00WnZ": [15, 24, 35, 47, 58, 67, 74, 84, 88],
    "030ui": [16, 25, 38, 49, 60, 68, 74, 82, 86],
    "020Bj": [24, 27, 34, 45, 57, 67, 74, 83, 88],
    "02jBf": [14, 21, 28, 34, 42, 52, 62, 75, 82],
    "050MU": [15, 28, 40, 51, 59, 66, 71, 77, 80],
    "08JhJ": [28, 30, 33, 40, 51, 62, 71, 82, 86],
    "02YTz": [5, 7, 12, 16, 21, 29, 37, 51, 60],
    "01TwJ": [18, 22, 27, 32, 40, 50, 59, 71, 78],
    "07Wgq": [28, 33, 37, 42, 50, 59, 68, 81, 88],
    "02Nzh": [7, 9, 12, 18, 26, 38, 50, 72, 85],
    "03aA1": [32, 39, 51, 62, 73, 83, 89, 95, 97],
    "05SPu": [15, 19, 24, 30, 37, 47, 58, 77, 88],
    "02JtO": [11, 25, 39, 49, 58, 65, 70, 77, 81],
    "050vQ": [19, 25, 33, 42, 52, 60, 67, 77, 83],
    "03cXe": [6, 6, 6, 7, 9, 14, 21, 40, 61],
    "097H4": [7, 7, 8, 11, 15, 20, 27, 43, 63],
    "06ZCX": [37, 42, 47, 55, 64, 73, 79, 87, 91],
    "017c1": [47, 55, 65, 74, 80, 84, 88, 91, 94],
    "08ETF": [42, 53, 62, 67, 71, 75, 78, 84, 89],
  };
  const GRID = Array.from({ length: 23 }, (_, i) => 350 + i * 50); // mögliche Stärken von 350 bis 1450

  // Wie wahrscheinlich löst jemand mit dieser Stärke die Aufgabe? (zwischen den Messungen gemittelt)
  function odds(key, elo) {
    const row = ODDS[key];
    if (elo <= ELOS[0]) return row[0] / 100;
    if (elo >= ELOS.at(-1)) return row.at(-1) / 100;
    const i = ELOS.findIndex((e) => e >= elo);
    const share = (elo - ELOS[i - 1]) / (ELOS[i] - ELOS[i - 1]);
    return (row[i - 1] + (row[i] - row[i - 1]) * share) / 100;
  }
  const chaos = (p) => -(p * Math.log(p) + (1 - p) * Math.log(1 - p));

  // from = Selbsteinschätzung. Für jede mögliche Stärke wird mitgerechnet, wie gut sie zu den Antworten passt.
  function start(from) {
    let weights = GRID.map((elo) => Math.exp(-((elo - from) ** 2) / (2 * 300 ** 2)));
    const used = [];
    const total = () => weights.reduce((a, b) => a + b);
    // Die nächste Frage: eine, deren Antwort viel verrät. Unter den fünf besten die leichteste oder zweitleichteste.
    function next() {
      const sum = total();
      const ranked = Object.keys(ODDS).filter((key) => !used.includes(key)).map((key) => {
        const chances = GRID.map((elo) => odds(key, elo));
        const mean = chances.reduce((a, p, i) => a + (p * weights[i]) / sum, 0);
        return { key, mean, worth: chaos(mean) - chances.reduce((a, p, i) => a + (chaos(p) * weights[i]) / sum, 0) };
      }).sort((a, b) => b.worth - a.worth).slice(0, 5).sort((a, b) => b.mean - a.mean);
      used.push(ranked[Math.floor(Math.random() * 2)].key);
      return used.at(-1);
    }
    function answer(solved) {
      weights = weights.map((w, i) => w * (solved ? odds(used.at(-1), GRID[i]) : 1 - odds(used.at(-1), GRID[i])));
    }
    const elo = () => Math.round(weights.reduce((a, w, i) => a + w * GRID[i], 0) / total() / 10) * 10;
    return { next, answer, elo, count: () => used.length };
  }
  return { QUESTIONS, start, odds, keys: () => Object.keys(ODDS) };
})();
