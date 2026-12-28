// Landschaften für die Reise, in der Reihenfolge der Welten. Jede ist 390 breit, der Himmel beginnt bei -80.
// path = Stationen auf dem Weg von unten nach oben, genau eine pro Level (siehe worlds.js).
// Gemalt sind sie bunt, gezeigt werden sie in einem einzigen Ton, passend zur App: tone() übersetzt
// jede Farbe in ihre Helligkeit zwischen zwei Blaugrau. Nachts bleiben nur die Lichter farbig.
const Scenes = (() => {
  // ---------- Farbverläufe ----------
  // Alle Verläufe stehen gesammelt in DEFS, einmal pro Seite.
  const defs = [];
  const stops = (list) => list.map((color, i) => {
    const [c, opacity = 1] = Array.isArray(color) ? color : [color];
    return `<stop offset="${i / (list.length - 1)}" stop-color="${c}" stop-opacity="${opacity}"/>`;
  }).join("");
  let count = 0;
  const add = (tag, extra, colors) => { const id = `s${count++}`; defs.push(`<${tag} id="${id}" ${extra}>${stops(colors)}</${tag}>`); return `url(#${id})`; };
  const down = (...colors) => add("linearGradient", 'x1="0" y1="0" x2="0" y2="1"', colors);
  const across = (...colors) => add("linearGradient", 'x1="0" y1="0" x2="1" y2="0"', colors);
  const slant = (...colors) => add("linearGradient", 'x1="0" y1="0" x2="1" y2="1"', colors);
  const round = (...colors) => add("radialGradient", 'cx=".36" cy=".3" r=".8"', colors);
  const halo = (color, strength = 0.9) => add("radialGradient", "", [[color, strength], [color, strength * 0.3], [color, 0]]);

  // ---------- Bausteine ----------
  const many = (list, draw) => list.map((p) => draw(...p)).join("");
  const STARS = `<g class="stars" fill="#fefefe">${[[30, 60], [74, 120], [118, 48], [162, 98], [205, 30], [238, 128], [284, 62], [330, 104], [366, 44], [52, 178], [196, 160], [352, 170]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${1 + (i % 3) * 0.35}"/>`).join("")}</g>`;
  const sky = (...colors) => `<rect x="-20" y="-80" width="430" height="720" fill="${down(...colors)}"/>${STARS}`;
  const glow = (x, y, r, color, strength) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${halo(color, strength)}"/>`;
  const land = (d, ...colors) => `<path d="${d}V640H0z" fill="${down(...colors)}"/>`;
  const mist = (y, h, color, strength = 0.5) => `<rect x="-20" y="${y}" width="430" height="${h}" fill="${down([color, 0], [color, strength], [color, 0])}"/>`;
  const contact = (x, y, w) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * 0.2}" fill="#1a0f2e" opacity=".22"/>`;

  const cloudFill = down("#ffffff", ["#ffffff", 0.35]);
  const cloud = (x, y, s = 1, opacity = 0.85) => `<g transform="translate(${x} ${y}) scale(${s})" opacity="${opacity}" fill="${cloudFill}"><rect x="0" y="18" width="104" height="18" rx="9"/><rect x="22" y="5" width="58" height="26" rx="13"/><rect x="44" y="-6" width="30" height="30" rx="15"/></g>`;

  // Nadelbaum: helle linke, dunkle rechte Seite
  const pine = (light, dark) => {
    const l = down(light, dark);
    return (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${contact(4, 0, 26)}<path d="M-3-14h6v14h-6z" fill="#3d2a2a"/>
      <path d="M0-122q9 26 22 40l-9 0q9 17 20 28l-10 0q8 18 18 38-20 8-41 8t-41-8q10-20 18-38l-10 0q11-11 20-28l-9 0q13-14 22-40z" fill="${l}"/>
      <path d="M0-122q9 26 22 40l-9 0q9 17 20 28l-10 0q8 18 18 38-20 8-41 8 8-50 0-106z" fill="#08172b" opacity=".2"/></g>`;
  };
  // Laubbaum aus weichen Kugeln
  const tree = (light, mid, dark) => {
    const ball = round(light, mid, dark);
    return (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${contact(6, 0, 28)}<path d="M-3-34h6l2 34h-10z" fill="#5a3d33"/>
      <circle cx="16" cy="-46" r="20" fill="${ball}"/><circle cx="-15" cy="-48" r="21" fill="${ball}"/><circle cx="1" cy="-66" r="24" fill="${ball}"/></g>`;
  };
  // Haus mit Vorder- und Seitenwand
  const house = (wall, side, roof, roofSide) => {
    const w = down(wall, side), r = slant(roof, roofSide);
    return (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${contact(38, 1, 50)}
      <path d="M0 0v-34l20-24 20 24V0z" fill="${w}"/><path d="M40 0v-34l36-5V-4z" fill="${side}"/><path d="M40 0v-34l36-5V-4z" fill="#2b1040" opacity=".22"/>
      <path d="M20-62l-25 30 5 3 20-24z" fill="${roofSide}"/><path d="M20-62l37-5 27 31-40 6z" fill="${r}"/>
      <rect x="14" y="-20" width="12" height="20" rx="6" fill="#4a2b3a"/><rect x="50" y="-25" width="9" height="11" rx="2" fill="#ffe3a0"/><rect x="63" y="-26" width="8" height="11" rx="2" fill="#ffe3a0"/></g>`;
  };
  const flag = (x, y, color) => `<path d="M${x} ${y}v-32" stroke="#4a3760" stroke-width="2"/><path d="M${x} ${y - 32}q9-4 15 0t13-1l-3 7 3 7q-7 4-13 1t-15 0z" fill="${color}"/>`;
  const birds = (x, y, color = "#2b1b4d") => `<path d="M${x} ${y}q5-6 9 0 4-6 9 0M${x + 26} ${y + 9}q4-5 7 0 3-5 7 0" fill="none" stroke="${color}" stroke-width="1.800" stroke-linecap="round" opacity=".55"/>`;

  // Weicher Weg durch alle Stationen, mit Schatten und heller Kante
  // Die Linie durch alle Stationen. Auf ihr läuft auch die Figur (effects.js, walk).
  function route(points) {
    const all = [[points[0][0] - 120, 800], ...points];
    let d = `M${all[0].join(" ")}`;
    for (let i = 0; i < all.length - 1; i++) {
      const before = all[Math.max(i - 1, 0)], from = all[i], to = all[i + 1], after = all[Math.min(i + 2, all.length - 1)];
      d += `C${from[0] + (to[0] - before[0]) * 0.2} ${from[1] + (to[1] - before[1]) * 0.2} ${to[0] - (after[0] - from[0]) * 0.2} ${to[1] - (after[1] - from[1]) * 0.2} ${to.join(" ")}`;
    }
    return d;
  }
  function road(points, light, dark) {
    const d = route(points);
    const line = (color, width, extra = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
    return line("#1a0f2e", 25, 'opacity=".2" transform="translate(3 5)"') + line(dark, 20) + line(light, 15.500, 'transform="translate(-1 -1)"');
  }

  // ---------- Dorf am Morgen ----------
  const leafy = tree("#d3f0a4", "#6db86a", "#2f7a55");
  const cottage = house("#fff3dc", "#e9c9a4", "#f0795f", "#b8433f");
  const slate = house("#fdf0e4", "#d9bfae", "#7f8fd0", "#4d5596");
  const village = `${sky("#8fd0e6", "#ffe9c2", "#ffd08a", "#ffd08a")}${glow(300, 168, 190, "#fff3c4", 0.95)}<circle cx="300" cy="168" r="26" fill="#fffbe6"/>
    ${cloud(20, 122, 0.9, 0.7)}${cloud(150, 96, 0.55, 0.5)}${birds(120, 176)}
    <path d="M0 262q50-44 96-26t92-22 98 20 104-26v200H0z" fill="${down("#b9cfd0", "#cfe3c0")}"/>
    ${land("M0 312Q80 246 196 278T390 236", "#b8dd9c", "#79bd78")}${mist(250, 90, "#fff1cf", 0.55)}
    ${slate(186, 292, 0.72)}
    <g>${contact(262, 288, 26)}<path d="M244 288v-78h26v78z" fill="${down("#fff6e2", "#ecd2ab")}"/><path d="M270 288v-78l12 5v69z" fill="#b99a86"/><path d="M240 212l17-48 13 46z" fill="#e2705a"/><path d="M257 164l29 50-16-3z" fill="#a33d3f"/><circle cx="257" cy="230" r="8" fill="#fffdf4"/><path d="M257 225v5h4" fill="none" stroke="#5a3d55" stroke-width="1.800" stroke-linecap="round"/></g>
    ${cottage(292, 286, 0.78)}${cottage(26, 326, 0.86)}
    ${land("M0 392Q110 322 226 362T390 330", "#8fcf83", "#4a9d6a")}${leafy(68, 402, 0.95)}${leafy(342, 372, 1.05)}
    ${land("M0 500Q110 440 220 480T390 452", "#5cb277", "#256b55")}`;
  const villageFront = `${leafy(352, 560, 1.35)}<g transform="translate(24 520)">${contact(40, 1, 44)}<path d="M4 0h66v-22H4z" fill="${down("#c98a58", "#8a5338")}"/><path d="M9-22v-30M65-22v-30" stroke="#6d4636" stroke-width="3"/>
    <path d="M-4-48L10-70h54l14 22q-9 9-20 0-9 9-21 0-9 9-20 0-10 9-21 0z" fill="${down("#fff8ea", "#ead7c0")}"/><path d="M10-70h11l-4 26q-9 6-21-4zM32-70h11l-6 24q-1 4-2 0zM54-70h10l14 22q-7 7-14 3z" fill="#e8674f"/>
    ${many([[17, "#e8674f"], [30, "#f5bd45"], [43, "#8fcf83"], [56, "#e8674f"]], (x, c) => `<circle cx="${x}" cy="-25" r="6" fill="${c}"/><circle cx="${x - 2}" cy="-27" r="1.800" fill="#fff" opacity=".7"/>`)}</g>`;

  // ---------- Wald mit Lichtstrahlen ----------
  const p1 = pine("#a5dcc0", "#6fbfa2"), p2 = pine("#5fb59a", "#2f8874"), p3 = pine("#2f8f7c", "#125a52"), p4 = pine("#1c6b62", "#073a3a");
  const beam = add("linearGradient", 'x1="0" y1="0" x2="0" y2="1"', [["#fdffd9", 0.5], ["#fdffd9", 0]]);
  const forest = `${sky("#2f8f84", "#8fd6b4", "#d9f2c4", "#8fd6b4")}${glow(196, 190, 200, "#fbffd8", 0.95)}
    ${many([[34, 292, 0.95], [92, 276, 0.8], [146, 268, 0.66], [252, 268, 0.68], [304, 278, 0.82], [360, 292, 0.98]], p1)}${mist(200, 130, "#e6f8d0", 0.6)}
    ${land("M0 306Q100 276 200 300T390 288", "#6fc0a0", "#2f8874")}
    ${many([[8, 352, 1.25], [62, 338, 1], [332, 340, 1.05], [386, 358, 1.3]], p2)}
    <path d="M168 60L60 560h100zM204 50l-14 520h100zM236 64l120 440h50z" fill="${beam}"/>
    ${land("M0 392Q110 350 210 378T390 362", "#3a9680", "#176458")}${mist(330, 90, "#c8f0cf", 0.32)}
    ${many([[20, 462, 1.45], [366, 456, 1.4]], p3)}
    ${land("M0 500Q120 454 220 486T390 462", "#1f7467", "#083b3b")}`;
  const mushroom = (x, y, s, a, b) => `<g transform="translate(${x} ${y}) scale(${s})">${contact(1, 1, 12)}<path d="M-5 0q2-8 1-14h8q-1 6 1 14z" fill="${down("#fff6e6", "#d9c3b0")}"/><path d="M-19-12q3-20 19-20t19 20q-19 6-38 0z" fill="${round(a, b, "#7a2434")}"/><circle cx="-7" cy="-21" r="2.600" fill="#fff" opacity=".85"/><circle cx="5" cy="-25" r="2" fill="#fff" opacity=".85"/><circle cx="9" cy="-16" r="2.300" fill="#fff" opacity=".7"/></g>`;
  const forestFront = `${p4(10, 628, 1.9)}${p4(384, 632, 1.8)}${mushroom(140, 566, 1.1, "#ff9d86", "#d9483f")}${mushroom(320, 474, 0.75, "#ffd98a", "#d98a35")}
    ${many([[92, 520, 9], [300, 400, 8], [182, 470, 7], [250, 566, 9], [118, 360, 6], [226, 312, 6]], (x, y, r) => glow(x, y, r, "#f8ff9e", 1) + `<circle cx="${x}" cy="${y}" r="1.500" fill="#fffff0"/>`)}`;

  // ---------- Knurrs Burg im Abendrot ----------
  const wallA = across("#cdb6f0", "#8d74c4"), wallB = across("#e5d6fb", "#a78fd8"), shade = down(["#2a1556", 0.05], ["#2a1556", 0.45]);
  const tower = (x, y, w, h, fill) => { const n = w / 7; return `<path d="M${x} ${y}v${-h}h${n * 1.5}v${n}h${n}v${-n}h${n * 2}v${n}h${n}v${-n}h${n * 1.5}v${h}z" fill="${fill}"/><path d="M${x + w * 0.62} ${y}v${-h + n}h${w * 0.38}v${h - n}z" fill="#2a1556" opacity=".2"/><rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${shade}"/>`; };
  const lamp = (x, y, w = 8, h = 13) => `${glow(x + w / 2, y + h / 2, 20, "#ffca6b", 0.6)}<path d="M${x} ${y + h}v${-h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0v${h - w / 2}z" fill="#ffe08a"/>`;
  const castle = `${sky("#3b2470", "#7a3f98", "#e56f8d", "#ffb27a")}${glow(78, 262, 210, "#ffd9a0", 0.85)}<circle cx="316" cy="132" r="17" fill="#fff4dc" opacity=".9"/>${glow(316, 132, 52, "#fff4dc", 0.45)}
    ${cloud(16, 178, 1.1, 0.3)}${cloud(268, 196, 0.9, 0.28)}${birds(92, 158, "#3b2470")}
    <path d="M0 312l48-54 30 26 44-50 50 62 60-44 40 34 46-58 72 72v90H0z" fill="${down("#a45aa6", "#7a4aa8")}"/>${mist(250, 90, "#ffb08a", 0.5)}
    <path d="M70 330q40-44 80-46h110q44 4 76 44v40H70z" fill="${down("#6b4aa0", "#4b2f86")}"/>
    ${tower(104, 300, 46, 92, wallA)}${tower(254, 300, 46, 92, wallA)}${tower(148, 304, 108, 74, wallB)}${tower(176, 300, 52, 142, wallB)}
    ${lamp(122, 236)}${lamp(273, 236)}${lamp(196, 184, 11, 18)}${lamp(160, 262, 7, 11)}${lamp(237, 262, 7, 11)}
    <path d="M184 304v-24a18 18 0 0 1 36 0v24z" fill="#2a1556"/><path d="M184 304v-24a18 18 0 0 1 36 0" fill="none" stroke="#e5d6fb" stroke-width="2.500" opacity=".6"/>
    ${flag(202, 158, "#ff7a63")}${flag(127, 208, "#f5bd45")}${flag(277, 208, "#f5bd45")}
    ${land("M0 336Q110 276 214 304T390 322", "#6d4bb0", "#4a2f8c")}${land("M0 430Q130 378 246 416T390 404", "#573a9c", "#36206f")}${land("M0 528Q120 494 226 520T390 506", "#432a82", "#23124f")}`;
  const torch = (x, y) => `${glow(x, y - 34, 40, "#ffb04a", 0.6)}<path d="M${x - 2} ${y}v-28h4V${y}z" fill="#2a1845"/><path d="M${x} ${y - 24}q-9-7 0-22 9 15 0 22z" fill="#ffc861"/><path d="M${x} ${y - 25}q-4-4 0-11 4 7 0 11z" fill="#fff6d0"/>`;
  const boulder = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${contact(2, 0, 30)}<path d="M-28 0l6-20 18-12 22 6 12 26z" fill="${slant("#9b86cf", "#3f2a78")}"/><path d="M-4-32l22 6 12 26H8z" fill="#1c0f42" opacity=".3"/></g>`;
  const castleFront = `${torch(52, 330)}${torch(350, 392)}${boulder(346, 566, 1)}${boulder(38, 478, 0.75)}`;

  // ---------- Hafen am Meer ----------
  const cliff = slant("#f5dcae", "#c08a5a");
  const harbour = `${sky("#5fb9de", "#b5e4ee", "#ffeccb", "#ffe2b0")}${glow(98, 236, 170, "#fff6d2", 0.95)}<circle cx="98" cy="214" r="22" fill="#fffbe8"/>${cloud(176, 122, 1, 0.8)}${cloud(24, 128, 0.6, 0.55)}${birds(210, 206, "#2c5f80")}
    <rect x="-20" y="256" width="430" height="170" fill="${down("#8fd4e4", "#2f8fbe", "#1c6b9c")}"/><path d="M62 256h72l-18 90H80z" fill="${down(["#fffbe0", 0.8], ["#fffbe0", 0])}"/>
    <g stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".55"><path d="M20 292h30M150 280h42M200 306h26M40 322h20M172 330h34M120 300h14"/></g>
    <g transform="translate(176 300)"><path d="M-34 0h74l-13 18h-48z" fill="${down("#d9704f", "#8f3a34")}"/><path d="M2-2v-74" stroke="#5a3a35" stroke-width="2.500"/><path d="M6-72q36 24 30 62H6z" fill="${across("#fffdf4", "#e0cfb4")}"/><path d="M-3-62q-24 24-24 52h24z" fill="${across("#ff9c80", "#d9584a")}"/><path d="M-26 22h60" stroke="#fff" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/></g>
    <path d="M410 250q-70-6-112 26t-66 62h180z" fill="${cliff}"/>
    <g>${contact(334, 272, 26)}<path d="M314 272l7-108h26l7 108z" fill="${across("#fffdf6", "#cdbba8")}"/><path d="M319.500 190h29l1.600 26h-32.200zM316 240h36l2 28h-40z" fill="${across("#ff8a70", "#a8383c")}"/><rect x="319" y="140" width="30" height="24" rx="3" fill="#ffe7a0"/><path d="M314 142l20-22 20 22z" fill="${across("#8c8fd6", "#4b4a94")}"/><rect x="315" y="161" width="38" height="5" rx="2" fill="#5a5386"/>${glow(334, 152, 48, "#fff1b0", 0.9)}</g>
    <path d="M320 146L120 96v74z" fill="${add("linearGradient", 'x1="1" y1="0" x2="0" y2="0"', [["#fff6c8", 0.6], ["#fff6c8", 0]])}"/>
    <path d="M0 356Q120 330 206 338T390 262V640H0z" fill="${down("#fff3d2", "#f3cf90")}"/><path d="M0 356Q120 330 206 338T390 262v12Q290 330 206 350T0 370z" fill="#fff" opacity=".7"/>
    ${land("M0 494Q130 446 240 480T390 446", "#f6d08c", "#c98a50")}`;
  const palmLeaf = across("#7fce86", "#1f7a5a");
  const harbourFront = `<g transform="translate(350 620)"><path d="M-6 0q-8-54 6-96l6 2Q-2-50 6 0z" fill="${across("#c48a5c", "#7a4a35")}"/><g fill="${palmLeaf}"><path d="M2-94q-34-26-60 6 32-10 60-6z"/><path d="M2-94q-40-4-46 28 18-26 46-28z"/><path d="M2-94q-14-40-48-34 30 8 48 34z"/><path d="M2-94q14-38 46-28-30 4-46 28z"/><path d="M2-94q36-14 54 16-28-16-54-16z"/><path d="M2-94q26 6 26 36-10-24-26-36z"/></g><circle cx="0" cy="-90" r="4" fill="#7a4a35"/><circle cx="7" cy="-89" r="4" fill="#93603f"/></g>
    <g transform="translate(18 492)">${contact(20, 1, 26)}<path d="M0 0v-26h26V0z" fill="${down("#d9a06c", "#a86c42")}"/><path d="M26 0v-26l12-5V-6z" fill="#7a4a35"/><path d="M0-26l12-5h26l-12 5z" fill="#f0c08a"/><path d="M0-13h26M13-26V0" stroke="#7a4a35" stroke-width="1.500" opacity=".6"/></g>`;

  // ---------- Mühlental im Herbst ----------
  const amber = tree("#ffe08f", "#f0a03c", "#b05a1e"), rust = tree("#ffb487", "#d9633a", "#8a2f26");
  const water = add("linearGradient", 'x1="0" y1="1" x2="1" y2="0"', ["#2f86ad", "#8fdcea", "#4fb0cc"]);
  const blade = `<path d="M-2 0l-3-60h10L2 0z" fill="#fffaf0"/><path d="M2-8h9v-50H4z" fill="#e8d3b5" opacity=".9"/>`;
  const valley = `${sky("#f7a072", "#ffd19a", "#ffecc8", "#ffd19a")}${glow(88, 196, 190, "#fff8dc", 0.95)}<circle cx="88" cy="184" r="25" fill="#fffdf0"/>${cloud(196, 112, 0.85, 0.6)}${cloud(8, 112, 0.5, 0.45)}${birds(168, 192, "#8a3d2a")}
    <path d="M0 268q60-46 128-18t120-28 142 14v160H0z" fill="${down("#e6a88f", "#eebf8f")}"/>${mist(220, 90, "#fff0cf", 0.6)}
    ${land("M0 304Q80 240 188 274T390 244", "#f6bf6c", "#e08f42")}
    <g opacity=".25" stroke="#9c4a1c" stroke-width="2" fill="none"><path d="M20 306q70-36 150-14M10 322q80-36 180-10M40 338q90-26 170-6"/></g>
    ${rust(40, 306, 0.72)}${amber(354, 280, 0.72)}
    <g>${contact(306, 268, 32)}<path d="M284 268l9-86h26l9 86z" fill="${across("#fffaf0", "#cfae90")}"/><path d="M288 184q18-34 36 0z" fill="${across("#e2705a", "#8f2f35")}"/><path d="M300 268v-16a6 6 0 0 1 12 0v16z" fill="#5a3340"/><rect x="302" y="214" width="8" height="11" rx="3" fill="#ffe3a0"/><g transform="translate(306 190) rotate(22)">${blade}<g transform="rotate(90)">${blade}</g><g transform="rotate(180)">${blade}</g><g transform="rotate(270)">${blade}</g></g><circle cx="306" cy="190" r="5" fill="#7a3a35"/></g>
    ${land("M0 366Q110 314 210 346T390 316", "#f0a04c", "#c9652f")}
    <path d="M410 372q-84 4-122 34t-122 22T-20 462v44q116-2 200-34t112-26 118-26z" fill="${water}"/><path d="M410 372q-84 4-122 34t-122 22T-20 462v6q110-24 188-32t124-24 118-32z" fill="#fff" opacity=".45"/>
    <g stroke="#fff" stroke-width="1.800" stroke-linecap="round" opacity=".6"><path d="M36 484h26M70 476h14M326 400h28M250 438h20"/></g>
    ${land("M0 532Q110 488 214 514T390 492", "#d9753a", "#8f3a26")}${rust(24, 448, 1)}`;
  const valleyFront = `${amber(362, 556, 1.25)}<g transform="translate(300 590)">${contact(12, 1, 20)}<path d="M-6 0v-20q0-9 18-9t18 9V0z" fill="${across("#ffe08f", "#c98a35")}"/><path d="M-6-12h36" stroke="#a8691a" stroke-width="2.500" opacity=".7"/></g>`;

  // ---------- Nachtberg mit Polarlicht ----------
  const np = pine("#4f7fa8", "#23456e"), np2 = pine("#2c5680", "#102a4c");
  const aurora = (c) => down([c, 0], [c, 0], [c, 0.42], [c, 0]);
  const night = `${sky("#0f0f38", "#28246a", "#4a4a9c", "#5a5fae")}<path d="M-20 120q80 40 160 0t160 10 120-30v120q-60 20-130 0t-160 10-150-10z" fill="${aurora("#6ff0c8")}"/><path d="M-20 96q90 30 190-10t240 10v80q-120-10-220 20T-20 180z" fill="${aurora("#a58bff")}"/>
    ${many([[40, 90, 1.6], [92, 142, 1.2], [140, 82, 1.9], [206, 118, 1.2], [246, 76, 1.6], [364, 196, 1.5], [22, 190, 1.2], [356, 92, 1.4], [176, 176, 1.1], [270, 196, 1.2], [118, 206, 1]], (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>`)}
    ${glow(312, 142, 84, "#fff4d6", 0.55)}<circle cx="312" cy="142" r="25" fill="${round("#fffdf2", "#fff1cf", "#d9c49a")}"/><circle cx="304" cy="136" r="4" fill="#d9c49a" opacity=".5"/><circle cx="318" cy="150" r="5.500" fill="#d9c49a" opacity=".4"/>
    <path d="M-20 430L62 286l44 48 46-66 80 162zM230 430l84-150 40 52 56-60v158z" fill="${down("#5f62b4", "#3c3a86")}"/>${mist(330, 100, "#8f9fe6", 0.35)}
    <path d="M10 540L204 206 392 540z" fill="${down("#8f93dc", "#4a4798")}"/><path d="M204 206l188 334H240l-26-120 22-88-24-42z" fill="${down("#4a4798", "#2a2768")}"/>
    <path d="M204 206l-46 79 20-9 14 18 14-20 6 16z" fill="#fbfaff"/><path d="M204 206l46 82-18-6-16 14-10-6z" fill="#b4b8ee"/><path d="M130 334l-22 38 20-6 12 10zM260 306l20 34-16-4z" fill="#dfe2ff" opacity=".45"/>
    ${flag(204, 208, "#ff7a63")}
    ${land("M0 480Q110 420 216 452T390 430", "#4b489c", "#2c2a72")}${mist(400, 90, "#7f8fe0", 0.25)}${land("M0 558Q120 520 224 546T390 526", "#35327f", "#15143f")}`;
  const nightFront = `${np(26, 502, 0.85)}${np(66, 494, 0.6)}${np(356, 486, 0.95)}${np2(376, 618, 1.5)}
    <g transform="translate(262 572)">${glow(22, -16, 60, "#ffb35a", 0.5)}${contact(26, 1, 40)}<path d="M-8 0L26-44 60 0z" fill="${across("#ffb07c", "#d9573f")}"/><path d="M26-44L60 0H36z" fill="#7a2636" opacity=".55"/><path d="M15 0L26-26 36 0z" fill="#ffd98a"/></g>
    <g transform="translate(224 572)">${glow(0, -12, 46, "#ffb35a", 0.85)}<path d="M-11 0L11-5M-11-5L11 0" stroke="#5a3a35" stroke-width="4" stroke-linecap="round"/><path d="M0-3q-11-9 0-26 11 17 0 26z" fill="#ff9a4a"/><path d="M0-4q-5-5 0-14 5 9 0 14z" fill="#fff1b8"/></g>`;

  const list = [
    { id: "wert", ground: "#256b55", place: "Das Dorf", path: [[120, 520], [262, 462], [138, 392], [238, 322]], art: village, front: villageFront, road: ["#fff6de", "#cfa878"] },
    { id: "taktik", dusk: 0.85, ground: "#083b3b", place: "Der Wald", path: [[265, 530], [125, 440], [262, 350], [150, 280]], art: forest, front: forestFront, road: ["#ecd9a8", "#8f7a4f"] },
    { id: "matt", dusk: 0.45, ground: "#23124f", place: "Knurrs Burg", path: [[110, 548], [225, 512], [300, 446], [205, 412], [100, 376], [160, 334], [202, 296]], art: castle, front: castleFront, road: ["#e8dbff", "#8a70c4"] },
    { id: "start", ground: "#c98a50", place: "Der Hafen", path: [[85, 556], [180, 554], [274, 534], [318, 468], [234, 446], [150, 452], [74, 418], [112, 360], [188, 362], [262, 342], [318, 294]], art: harbour, front: harbourFront, road: ["#fffaf0", "#c49a62"] },
    { id: "mitte", ground: "#8f3a26", place: "Das Mühlental", path: [[105, 552], [245, 516], [285, 436], [150, 396], [110, 328], [230, 292]], art: valley, front: valleyFront, road: ["#fff6de", "#c98f58"] },
    { id: "plan", dusk: 0.3, ground: "#15143f", place: "Der Nachtberg", path: [[110, 530], [262, 428], [205, 296]], art: night, front: nightFront, road: ["#dfe4ff", "#7a80c8"] },
  ];

  // ---------- Umfärben ----------
  const LIGHTS = new Set(["#fefefe", "#ffe3a0", "#ffe08a", "#ffe7a0", "#ffca6b", "#ffb04a", "#ffc861", "#fff6d0", "#ffb35a", "#ff9a4a", "#fff1b8", "#ffd98a", "#f8ff9e", "#fffff0", "#fff6c8"]);
  const MOONS = new Set(["#fffbe6", "#fffbe8", "#fffdf0", "#fff4dc", "#fffdf2", "#fff4d6"]); // die Sonne wird zum Mond
  const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const TONES = { light: ["#5d7c9c", "#f6f9fc"], dark: ["#101a28", "#7f9cbd"] }; // [dunkelste, hellste Farbe]
  // dusk: 1 = helle Landschaft nachts ganz abdunkeln, kleiner = sie ist schon dunkel gemalt
  function tone(text, mode, dusk = 1) {
    const [low, high] = TONES[mode].map(parts);
    return text.replace(/#[0-9a-f]{6}\b|#fff\b/g, (hex) => {
      if (mode === "dark" && LIGHTS.has(hex)) return hex;
      if (mode === "dark" && MOONS.has(hex)) return "#eef3ff";
      const [r, g, b] = parts(hex.length === 4 ? "#ffffff" : hex);
      const bright = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
      const share = Math.min(1, mode === "dark" ? 1.25 * (bright * (1 - dusk) + (bright * 0.42 + 0.07) * dusk) : bright * 0.97 + 0.05);
      return `#${low.map((v, i) => Math.round(v + (high[i] - v) * share).toString(16).padStart(2, "0")).join("")}`;
    });
  }

  // Fertiges Bild mit eigenen Farbverläufen, damit Tag und Nacht nebeneinander stehen können
  function paint(scene, mode) {
    const prefix = `${mode}-${scene.id}-`;
    const ground = `<rect x="-20" y="638" width="430" height="200" fill="${scene.ground}"/>`;
    const art = scene.art + ground + road(scene.path, ...scene.road) + scene.front;
    const used = new Set([...art.matchAll(/url\(#(s\d+)\)/g)].map(([, id]) => id));
    const own = defs.filter((d) => used.has(d.match(/id="(s\d+)"/)[1])).join("").replace(/id="(s\d+)"/g, `id="${prefix}$1"`);
    return tone(`<defs>${own}</defs>${art}`, mode, scene.dusk).replace(/url\(#(s\d+)\)/g, `url(#${prefix}$1)`);
  }
  const done = {};
  return list.map(({ id, place, ground, path, ...rest }) => ({
    id, place, path, route: route(path),
    draw: (mode) => done[id + mode] ||= paint({ id, ground, path, ...rest }, mode),
    ground: (mode) => tone(ground, mode, rest.dusk),
  }));
})();

if (typeof module !== "undefined") module.exports = Scenes;
