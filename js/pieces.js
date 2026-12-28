// Zeichnungen aller Figuren als SVG, auf einer Fläche von 100 x 100.
// Klare Formen mit weichem Verlauf von oben nach unten. Die Farbverläufe stehen einmal
// in DEFS und werden beim Laden unsichtbar in die Seite gesetzt.
const Pieces = (() => {
  // Material: Körper [oben, unten], beleuchtete Seite, Sockel und Ringe, dann Umriss, Details
  // und wie stark Licht und Kanten sind. Tiefe entsteht durch Schichten, nicht durch dicke Linien.
  const MATERIALS = {
    ivory: { body: ["#dfe4eb", "#b4bcc9"], light: ["#ffffff", "#eef1f5"], band: ["#ffffff", "#dbe0e8"], edge: "#3a414d", inner: "#3c4350", glow: 0.95, rim: 0.9 },
    night: { body: ["#4b4f59", "#17181c"], light: ["#8a8f9c", "#3f434d"], band: ["#6c717d", "#2b2d34"], edge: "#0b0c0f", inner: "#d9dde4", glow: 0.6, rim: 0.28 },
    blue: { body: ["#3f8cf0", "#1554b8"], light: ["#8cc4ff", "#3d86ee"], band: ["#a5d1ff", "#3b80e4"], edge: "#0c3270", inner: "#0c3f8c", glow: 0.9, rim: 0.6 },
    amber: { body: ["#ef9430", "#c4600e"], light: ["#ffd58c", "#f6a040"], band: ["#ffdfa6", "#f09a3a"], edge: "#733800", inner: "#8a4300", glow: 0.9, rim: 0.6 },
  };
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    ${Object.entries(MATERIALS).flatMap(([name, { body, light, band }]) => [["", body], ["-light", light], ["-band", band]].map(([part, [top, bottom]]) => `<linearGradient id="m-${name}${part}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>`)).join("")}
    <linearGradient id="m-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".5" stop-color="#f5bd45"/><stop offset="1" stop-color="#b8741a"/></linearGradient>
    <linearGradient id="m-stone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c3cad3"/><stop offset="1" stop-color="#76818e"/></linearGradient>
    <radialGradient id="m-shadow"><stop offset="0" stop-color="#0b1420" stop-opacity=".5"/><stop offset="1" stop-color="#0b1420" stop-opacity="0"/></radialGradient>
  </defs></svg>`;

  const svg = (body, extra = "") => `<svg viewBox="9 3 82 91" aria-hidden="true" ${extra}>${body}</svg>`;
  // Gedrechselte Form: nur die rechte Hälfte wird beschrieben, von oben nach unten.
  // Punkt: [Abstand zur Mitte, Höhe] oder mit Kurve [cx, cy, x, y].
  function lathe(points) {
    let path = `M${50 + points[0][0]} ${points[0][1]}`;
    for (const p of points.slice(1)) path += p.length === 2 ? `L${50 + p[0]} ${p[1]}` : `Q${50 + p[0]} ${p[1]} ${50 + p[2]} ${p[3]}`;
    const end = points.at(-1).slice(-2);
    path += `L${50 - end[0]} ${end[1]}`;
    for (let i = points.length - 1; i > 0; i--) {
      const [x, y] = points[i - 1].slice(-2);
      path += points[i].length === 2 ? `L${50 - x} ${y}` : `Q${50 - points[i][0]} ${points[i][1]} ${50 - x} ${y}`;
    }
    return `${path}z`;
  }
  const BASE = [[22, 77], [24, 77, 24, 80], [24, 82], [29, 83, 29, 87], [29, 91, 25, 91]];
  const collar = (y, w) => lathe([[w - 3, y - 3], [w, y - 3, w, y], [w, y + 3, w - 3, y + 3]]);

  const horse = "M34 77c-1-13 9-19 12-29-5 1-9 4-13 7-4 3-9 2-11-2-1-3 0-6 2-9l12-17c1-5 2-9 5-13 3 2 5 4 6 7 17 1 29 15 29 34 0 9-2 16-3 22z";
  // Umrisse je Figur: Teile von hinten nach vorn. "ball" sind Kugeln [x, y, Radius].
  const SHAPES = {
    p: { body: [lathe([[7, 50], [8, 66, 18, 77]]), collar(50, 14)], balls: [[50, 34, 13.5]], face: 35 },
    r: { body: [lathe([[13, 42], [12, 64, 19, 77]]), "M29 19h9v7h7v-7h10v7h7v-7h9v17q0 7-6 9H35q-6-2-6-9z"], balls: [], face: 58 },
    n: { body: [horse], balls: [], face: 36 },
    b: { body: [lathe([[7, 54], [8, 68, 18, 77]]), lathe([[1, 17], [17, 31, 14, 43], [12, 51, 7, 53]]), collar(55, 14)], balls: [[50, 15, 4.5]], face: 42 },
    q: { body: [lathe([[8, 48], [8, 66, 19, 77]]), "M27 21l9 11 5-14 9 13 9-13 5 14 9-11-8 25q-15 5-30 0z", collar(49, 16)], balls: [[27, 20, 3.4], [41, 16.500, 3.4], [59, 16.500, 3.4], [73, 20, 3.4], [50, 28, 3]], face: 40 },
    k: { body: ["M46.500 6h7v7h7v7h-7v9h-7v-9h-7v-7h7z", lathe([[8, 49], [8, 66, 19, 77]]), "M30 32q3-8 12-7 5 1 8 5 3-4 8-5 9-1 12 7 1 6-5 15H35q-6-9-5-15z", collar(50, 16)], balls: [], face: 38 },
  };
  // Nur die Umrisse, zum Beispiel als weißes Zeichen auf einer Kachel
  const outline = (type) => [lathe(BASE), ...SHAPES[type].body].map((d) => `<path d="${d}"/>`).join("")
    + SHAPES[type].balls.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("");
  const shape = (type) => `<svg class="fill" viewBox="9 3 82 91" aria-hidden="true">${outline(type)}</svg>`;

  // Das Licht kommt von links: Die helle Schicht ist dieselbe Form, etwas verschoben und zugeschnitten.
  const CLIPS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.keys(SHAPES).map((type) => `<clipPath id="m-clip-${type}">${outline(type)}</clipPath>`).join("")}</defs></svg>`;
  if (typeof document !== "undefined" && document.body) document.body.insertAdjacentHTML("afterbegin", DEFS + CLIPS);

  function draw(type, material, extra = "") {
    const { edge, inner, glow, rim } = MATERIALS[material];
    const paths = [lathe(BASE), ...SHAPES[type].body].map((d) => `<path d="${d}"/>`);
    const bands = [paths[0], ...(type === "r" || type === "n" ? [] : [paths.at(-1)])]; // Sockel und Ring
    const body = paths.filter((p) => !bands.includes(p)).join("") + SHAPES[type].balls.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join("");
    return `<g class="body" fill="none" stroke="${edge}" stroke-linejoin="round">${outline(type)}</g>
      <g fill="url(#m-${material})">${body}</g>
      <g clip-path="url(#m-clip-${type})"><g transform="translate(-5 0)" fill="url(#m-${material}-light)" opacity="${glow}">${body}</g></g>
      <g fill="url(#m-${material}-band)" stroke="#fff" stroke-opacity="${rim}" stroke-width=".9">${bands.join("")}</g>
      ${type === "b" ? `<path d="M57.500 26l-8 11.500" stroke="${inner}" stroke-width="3.200" stroke-linecap="round"/>` : ""}
      ${type === "n" ? `<circle cx="43.500" cy="34" r="2.700" fill="${inner}"/>` : ""}
      ${extra}`;
  }

  // Augen gibt es nur in der Turm-Welt für Neulinge. mood: "calm", "sly" (Gegner) oder "sleep"
  function eyes(type, material, mood) {
    const y = SHAPES[type].face;
    const color = material === "ivory" || material === "amber" ? "#2b2d31" : "#ffffff";
    const spots = [44, 56];
    if (mood === "sleep") return spots.map((x) => `<path d="M${x - 3.500} ${y}q3.500 3 7 0" fill="none" stroke="${color}" stroke-width="2.200" stroke-linecap="round"/>`).join("");
    if (mood === "sly") return [`M40.500 ${y - 4}l7 3v2a3.500 3.500 0 0 1-7 0z`, `M52.500 ${y - 1}l7-3v5a3.500 3.500 0 0 1-7 0z`].map((d) => `<path d="${d}" fill="${color}"/>`).join("");
    return spots.map((x) => `<rect x="${x - 2.200}" y="${y - 4.500}" width="4.400" height="8.500" rx="2.200" fill="${color}"/>`).join("");
  }

  const material = (color) => (color === "w" ? "ivory" : "night");
  const chess = (color, type) => svg(draw(type, material(color)));

  // ---------- Turm-Welt ----------
  const star = () => svg(`<ellipse cx="50" cy="86" rx="20" ry="4" fill="url(#m-shadow)"/>
    <path d="M50 18l9.500 20 22 3-16 15.500 4 22L50 68l-19.500 10.500 4-22-16-15.500 22-3z" fill="url(#m-gold)" stroke="#9a5c10" stroke-width="1.500" stroke-linejoin="round"/>
    `);
  const rock = () => svg(`
    <path d="M14 86l5-28 19-25 25 3 20 24 5 26z" fill="url(#m-stone)"/>
    <path d="M38 33l-6 25 16 28h14l7-30-6-20z" fill="#fff" opacity=".16"/><path d="M63 36l20 24 5 26H62l7-30z" fill="#1b2430" opacity=".32"/><path d="M19 58l13 0 16 28H14z" fill="#1b2430" opacity=".14"/>`);
  const snore = '<path class="snore" d="M70 24h8l-8 9h8M82 11h6l-6 7h6" fill="none" stroke="#4d5866" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>';

  const CROWN = "M14 76l-5-44 21 16 20-29 20 29 21-16-5 44z";
  const crown = (filled) => svg(filled
    ? `<path d="${CROWN}" fill="url(#m-gold)" stroke="#a8691a" stroke-width="2.500" stroke-linejoin="round"/><path d="M16 66h68" stroke="#fff" stroke-opacity=".6" stroke-width="4"/>`
    : `<path d="${CROWN}" fill="currentColor" opacity=".16"/>`, `class="crown${filled ? " filled" : ""}"`);

  const face = (type, material, mood, extra = "") => svg(draw(type, material, eyes(type, material, mood) + extra));
  return {
    chess, shape, star, rock, crown,
    // Eigene Figur in den Grundlagen, die zweite in Orange. Der Springer hat schon ein Auge.
    hero: (type, i) => () => (type === "n" ? svg(draw("n", "blue")) : face(type, ["blue", "amber"][i], "calm")),
    guard: () => face("r", "night", "sly"),
    king: () => face("k", "night", "sly"),
    pawn: () => face("p", "ivory", "sleep", snore),
    crowns: (count) => [1, 2, 3].map((n) => crown(n <= count)).join(""),
  };
})();
