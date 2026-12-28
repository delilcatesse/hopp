// Die Gesichter: Knurr und die Begleiter. Bei jedem ist die Figur selbst das Gesicht. Gebaut wie
// iOS-Icons: wenige gefüllte Formen in Schichten, feine Lichtkante, keine Linien. Alle kennen
// dieselben sechs Stimmungen und blinzeln ab und zu.
// who = [Figur, Farbe]: ["knurr", "b"] (dunkle Kachel), ["knurr", "w"] (hell), ["n", "orange"], ...
const Faces = (() => {
  const round = (n) => Math.round(n * 100) / 100;
  // Vieleck mit runden Ecken: [x, y, Radius]
  function poly(points) {
    return `${points.map(([x, y, r], i) => {
      const toward = ([px, py]) => { const length = Math.hypot(px - x, py - y), part = Math.min(r, length / 2) / length; return `${round(x + (px - x) * part)} ${round(y + (py - y) * part)}`; };
      return `${i ? "L" : "M"}${toward(points[(i + points.length - 1) % points.length])}Q${round(x)} ${round(y)} ${toward(points[(i + 1) % points.length])}`;
    }).join("")}z`;
  }
  // Die Kachel mit den weichen Ecken von iOS (Superellipse)
  const TILE = `M${Array.from({ length: 90 }, (_, i) => {
    const a = (i * 4 * Math.PI) / 180;
    return [Math.cos(a), Math.sin(a)].map((v) => round(50 + 49.5 * Math.sign(v) * Math.abs(v) ** 0.4)).join(" ");
  }).join("L")}z`;
  const circle = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`;
  const bar = (y, w, h) => `M${50 - w / 2 + h / 2} ${y - h / 2}h${w - h}a${h / 2} ${h / 2} 0 0 1 0 ${h}h${h - w}a${h / 2} ${h / 2} 0 0 1 0 ${-h}z`;
  const cross = (y, a, b) => poly([[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]].map(([px, py]) => [50 + px, y + py, Math.abs(px) === Math.abs(py) ? 1.5 : 2.6]));

  // Umrisse. eyes: [Mitte x, Mitte y, Größe], bei one gibt es nur ein Auge (von der Seite gesehen).
  const crown = (wide, down) => poly([[25, 80, 8], [17, 34 + down, 8], [35.5, 48 + down * 0.35, 7], [50, 25 + down, 8], [64.5, 48 + down * 0.35, 7], [83, 34 + down, 8], [75, 80, 8]].map(([x, y, r]) => [50 + (x - 50) * wide, y, r]));
  const FIGURES = {
    knurr: { front: crown(0.93, 6), back: crown(1.03, -8), eyes: [50, 64, 1] },
    p: { front: circle(50, 43, 22) + poly([[36, 58, 6], [64, 58, 6], [77, 83, 8], [23, 83, 8]]), eyes: [50, 44, 0.9] },
    r: { front: poly([[21, 25, 5], [36, 25, 4], [36, 35, 2], [43, 35, 2], [43, 25, 4], [57, 25, 4], [57, 35, 2], [64, 35, 2], [64, 25, 4], [79, 25, 5], [77, 47, 8], [71, 54, 7], [76, 83, 7], [24, 83, 7], [29, 54, 7], [23, 47, 8]]), eyes: [50, 60, 1] },
    n: { front: "M31 82c-2-15 9-22 14-33-7 2-11 5-16 9-5 4-11 2-13-3-2-4 0-8 2-11l15-20c2-6 3-10 7-15 4 3 6 5 7 9 22 1 35 19 35 42 0 10-2 16-4 22q-1 3-5 3H36q-4 0-5-3z", eyes: [49, 39, 0.92], one: true },
    b: { front: circle(50, 17, 5.5) + "M50 19c17 13 25 24 25 36 0 14-11 22-25 22s-25-8-25-22c0-12 8-23 25-36z" + bar(80, 48, 9), eyes: [50, 56, 0.92], slit: true },
    q: { front: [[14, 37], [31, 26], [50, 21], [69, 26], [86, 37]].map(([x, y]) => circle(x, y, 5.8)).join("") + poly([[29, 83, 8], [13, 35, 2], [31, 47, 5], [30, 24, 2], [42, 43, 5], [50, 18, 2], [58, 43, 5], [70, 24, 2], [69, 47, 5], [87, 35, 2], [71, 83, 8]]), eyes: [50, 66, 0.95] },
    k: { front: cross(20, 4.4, 11) + poly([[30, 77, 6], [15, 45, 16], [33, 32, 14], [50, 43, 6], [67, 32, 14], [85, 45, 16], [70, 77, 6]]) + bar(82, 50, 9), eyes: [50, 59, 0.98] },
  };
  // Die durchscheinende Schicht dahinter ist dieselbe Form, etwas größer und höher.
  const BEHIND = 'transform="translate(50 80) scale(1.09) translate(-50 -84)"';

  // Verläufe: [Name, oben, unten, Deckkraft oben, unten]
  const FILLS = [
    ["night", "#5b5f69", "#1d1e23"], ["night-back", "#fff", "#fff", 0.4, 0.18], ["night-front", "#fff", "#ccd2dc"],
    ["day", "#fff", "#e3e7ee"], ["day-back", "#3f424b", "#3f424b", 0.45, 0.25], ["day-front", "#5b5f69", "#202227"],
    ["gray", "#a3a8b2", "#6d727d"], ["blue", "#56a8ff", "#1b6ae0"], ["green", "#4fcb68", "#1f9640"], ["orange", "#ffb14c", "#ea7414"],
    ["red", "#ff7a70", "#d9362f"], ["teal", "#52c8e2", "#1a87ad"], ["indigo", "#8683ff", "#4a46cc"], ["purple", "#b687ff", "#7a3bd8"],
    ["edge", "#fff", "#fff", 0.75, 0.12], ["frame", "#fff", "#fff", 0.55, 0.18], ["frame-day", "#fff", "#8a93a3", 1, 0.45],
  ];
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    ${FILLS.map(([name, top, bottom, a = 1, b = 1]) => `<linearGradient id="k-${name}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}" stop-opacity="${a}"/><stop offset="1" stop-color="${bottom}" stop-opacity="${b}"/></linearGradient>`).join("")}
    <filter id="k-soft" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="1.6" stdDeviation="2.2" flood-color="#000" flood-opacity=".32"/></filter></defs></svg>`;
  if (typeof document !== "undefined" && document.body) document.body.insertAdjacentHTML("afterbegin", DEFS);

  // ---------- Augen ----------
  const Y = 64, APART = 11.5, W = 9, H = 16;
  const pill = (x, y, w, h) => `M${x - w / 2} ${y - h / 2 + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h - w}a${w / 2} ${w / 2} 0 0 1 ${-w} 0z`;
  // Ein Auge, oben schräg vom Lid abgeschnitten. inner, outer = Höhe des Lids innen und außen
  function cut(x, side, w, inner, outer, y = Y) {
    const [left, right] = side < 0 ? [outer, inner] : [inner, outer];
    const low = y + H / 2 - w / 2;
    return `M${x - w / 2} ${y - H / 2 + H * left}L${x + w / 2} ${y - H / 2 + H * right}V${low}a${w / 2} ${w / 2} 0 0 1 ${-w} 0z`;
  }
  const curve = (x, bend) => `<path class="k-line" d="M${x - 5.8} ${Y + (bend > 0 ? -1 : 2)}q5.8 ${bend} 11.6 0"/>`;
  const EYES = {
    ruhig: (x, side) => `<path d="${cut(x, side, W, 0.4, 0.28)}"/>`,
    offen: (x) => `<path d="${pill(x, Y - 0.5, W, H)}"/>`, // so schauen die Begleiter: freundlich. Grimmig ist nur Knurr.
    denkt: (x, side) => (side < 0 ? `<path d="${cut(x + 3.6, side, W, 0.5, 0.5, Y - 2)}"/>` : `<path d="${pill(x + 3.6, Y - 2.6, W, H)}"/>`),
    sauer: (x, side) => `<path d="${cut(x, side, W * 1.25, 0.62, 0.02)}"/>`,
    staunt: (x) => `<path d="${pill(x, Y - 1.5, W * 1.35, H * 1.3)}"/><circle class="k-glint" cx="${x + 1.7}" cy="${Y - 5.4}" r="2.3"/>`,
    freut: (x) => curve(x, -8),
    ruht: (x) => curve(x, 6.8),
  };
  // Haltung der ganzen Krone
  const POSE = { denkt: "rotate(-5 50 78)", sauer: "translate(50 78) scale(1.05 .93) translate(-50 -78)", staunt: "translate(50 78) scale(.97 1.06) translate(-50 -78)", freut: "rotate(4 50 78)", ruht: "rotate(-10 50 78)" };

  function face([figure, color], mood = "ruhig") {
    const { front, back, eyes: [x, y, size], one, slit } = FIGURES[figure];
    const look = figure !== "knurr" ? color : color === "w" ? "day" : "night";
    const ink = look === "day" ? "day" : "night"; // Töne der Figur
    const shape = (d, fill, extra = "") => `<g ${extra}><path d="${d}" fill="none" stroke="url(#k-edge)" stroke-width="1.8"/><path d="${d}" fill="url(#k-${fill})"/></g>`;
    return `<svg class="face ${ink}" data-who="${figure}-${color}" data-mood="${mood}" viewBox="0 0 100 100" aria-hidden="true">
      <path d="${TILE}" fill="url(#k-${look})"/><path d="${TILE}" fill="none" stroke="url(#k-frame${look === "day" ? "-day" : ""})" stroke-width="1"/>
      <g class="k-body"><g transform="${figure === "knurr" ? "" : "translate(50 54) scale(.87) translate(-50 -51)"} ${POSE[mood] || ""}">
        <g ${mood === "staunt" ? 'transform="translate(0 -4)"' : ""}><path d="${back || front}" fill="url(#k-${ink}-back)" ${back ? "" : BEHIND}/></g>
        ${shape(front, `${ink}-front`, 'filter="url(#k-soft)"')}
        ${slit ? `<path d="M61 28l5 6-9 10-5-5z" fill="url(#k-${look})"/>` : ""}
        <g class="k-eyes"><g transform="translate(${x} ${y}) scale(${size}) translate(-50 ${-Y})">${(one ? [0.0001] : [-1, 1]).map((side) => EYES[figure !== "knurr" && mood === "ruhig" ? "offen" : mood](50 + side * APART, side)).join("")}</g></g></g></g></svg>`;
  }

  // Dieselbe Figur ohne Kachel, in der Farbe des Begleiters. So läuft er über die Reise.
  function walker([figure, color], mood = "ruhig") {
    const { front, eyes: [x, y, size], one, slit } = FIGURES[figure];
    return `<path d="${front}" fill="#fff" stroke="#fff" stroke-width="7" stroke-linejoin="round" filter="url(#k-soft)"/><path d="${front}" fill="url(#k-${color})"/>
      ${slit ? '<path d="M61 28l5 6-9 10-5-5z" fill="#fff"/>' : ""}
      <g class="k-eyes"><g transform="translate(${x} ${y}) scale(${size}) translate(-50 ${-Y})">${(one ? [0.0001] : [-1, 1]).map((side) => EYES[mood === "ruhig" ? "offen" : mood](50 + side * APART, side)).join("")}</g></g>`;
  }

  // Der Ring um eine Kachel, in drei Teilen (Siegerfenster)
  const ring = () => `<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><path d="${TILE}" pathLength="3"/><path class="ring-fill" d="${TILE}" pathLength="3"/></svg>`;

  // Zeigt eine Stimmung in einem Kasten. Wechselt sie, federt die Krone einmal nach.
  function show(box, who, mood = "ruhig") {
    const old = box.querySelector("svg.face");
    if (old?.dataset.mood === mood && old.dataset.who === who.join("-")) return;
    box.innerHTML = face(who, mood);
    if (!old) return;
    const [squeeze, stretch] = mood === "staunt" ? ["scale(.92, 1.14) translateY(-4%)", "scale(1.03, .96)"] : ["scale(1.08, .88)", "scale(.98, 1.04)"];
    Effects.animate(box.querySelector(".k-body"), [{ transform: squeeze }, { transform: stretch, offset: 0.5 }, { transform: "none" }], { duration: 340, easing: "ease-out" });
  }

  // Alle paar Sekunden blinzeln sie, manchmal schauen sie kurz aufs Brett.
  function live() {
    setTimeout(() => {
      const seen = [...document.querySelectorAll("svg.face")].filter((k) => k.getClientRects().length && !["freut", "ruht"].includes(k.dataset.mood));
      const peeks = Math.random() < 0.3;
      for (const k of seen) {
        const eyes = k.querySelector(".k-eyes");
        if (peeks && k.dataset.mood === "ruhig") Effects.animate(eyes, [{ transform: "none" }, { transform: "translateY(5px)", offset: 0.15 }, { transform: "translateY(5px)", offset: 0.8 }, { transform: "none" }], { duration: 1300, easing: "ease-in-out" });
        else Effects.animate(eyes, [{ transform: "none" }, { transform: "scaleY(.08)", offset: 0.45 }, { transform: "none" }], { duration: 190 });
      }
      live();
    }, 2600 + Math.random() * 3400);
  }
  if (typeof document !== "undefined") live();

  return { face, walker, ring, show };
})();
