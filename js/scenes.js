// Landschaften für die Reise, in der Reihenfolge der Welten. Jede ist 390 breit, der Himmel beginnt bei -80.
// path = Stationen auf dem Weg von unten nach oben, genau eine pro Level (siehe worlds.js).
// Der Stil ist der von den Gesichtern: glatte Formen mit Verlauf, feine Lichtkante, durchscheinendes Echo.
// Jeder Ort hat einen eigenen Farbton und ein Wahrzeichen, dazu höchstens zwei, drei kleine Bewegungen
// (Klassen "s-…", siehe home.css). Zu sehen ist vor allem y 150 bis 600, der Rest liegt unter der Bedienung.
const Scenes = (() => {
  const parts = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mix = (a, b, share) => { const to = parts(b); return `#${parts(a).map((v, i) => Math.round(v + (to[i] - v) * share).toString(16).padStart(2, "0")).join("")}`; };
  const many = (list, draw) => list.map((p) => draw(...p)).join("");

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

  // ---------- Baukasten ----------
  // C = Farben eines Orts bei Tag oder Nacht. far/near: Boden hinten und vorn, leaf: Bäume hinten und vorn
  // (je [oben, unten]), wall/roof: Gebäude, pop: kleine Tupfer, lit: Fenster.
  function kit(C, prefix) {
    const defs = [];
    const add = (tag, extra, list) => {
      const id = `${prefix}${defs.length}`;
      defs.push(`<${tag} id="${id}" ${extra}>${list.map(([color, opacity], i) => `<stop offset="${i / (list.length - 1)}" stop-color="${color}" stop-opacity="${opacity}"/>`).join("")}</${tag}>`);
      return `url(#${id})`;
    };
    const known = {};
    const down = (a, b, oa = 1, ob = 1) => known[[a, b, oa, ob]] ||= add("linearGradient", 'x1="0" y1="0" x2="0" y2="1"', [[a, oa], [b, ob]]);
    const across = (a, b, oa = 1, ob = 1) => known[["q", a, b, oa, ob]] ||= add("linearGradient", 'x1="0" y1="0" x2="1" y2="0"', [[a, oa], [b, ob]]);
    const halo = (color, o) => known[["h", color, o]] ||= add("radialGradient", "", [[color, o], [color, o * 0.3], [color, 0]]);
    const night = C.night;
    const edge = down("#ffffff", "#ffffff", night ? 0.34 : 0.85, night ? 0.03 : 0.1);
    const leaf = (t) => [mix(C.leaf[0][0], C.leaf[1][0], t), mix(C.leaf[0][1], C.leaf[1][1], t)];

    const shape = (d, a, b) => `<path d="${d}" fill="${down(a, b)}"/><path d="${d}" fill="none" stroke="${edge}" stroke-width="1.4"/>`;
    const echo = (d, color, x, y, o = 0.3) => `<path d="${d}" fill="${color}" opacity="${o}" transform="translate(${x} ${y})"/>`;
    const shade = (x, y, w) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${w * 0.2}" fill="${halo(C.shade, night ? 0.6 : 0.4)}"/>`;
    const glow = (x, y, r, color, o) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${halo(color, o)}"/>`;
    const box = (x, y, w, h, r) => `M${x} ${y + r}a${r} ${r} 0 0 1 ${r} ${-r}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - r}h${-w}z`; // oben rund, unten gerade

    const stars = night ? many([[30, 164], [74, 184], [118, 156], [162, 190], [205, 162], [238, 184], [330, 212], [366, 172], [52, 214], [196, 206], [288, 160]], (x, y) => `<circle class="s-star" style="--d:${(x % 7) * 0.6}s" cx="${x}" cy="${y}" r="${1 + (x % 3) * 0.35}" fill="#ffffff"/>`) : "";
    const sky = () => `<rect x="-20" y="-80" width="430" height="560" fill="${down(C.sky[0], C.sky[1])}"/>${stars}`;
    const sun = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 2.5}" fill="#ffffff" opacity="${night ? 0.04 : 0.28}"/><circle cx="${x}" cy="${y}" r="${r * 1.7}" fill="#ffffff" opacity="${night ? 0.06 : 0.36}"/><circle cx="${x}" cy="${y}" r="${r}" fill="${down(...C.sun)}"/>`;
    const cloud = (x, y, s, o = 0.9) => `<g class="s-cloud" style="--d:${-x % 9}s"><path transform="translate(${x} ${y}) scale(${s})" opacity="${night ? o * 0.16 : o}" d="M14 40a14 14 0 0 1 2-28 22 22 0 0 1 42-4 17 17 0 0 1 27 12 10.500 10.500 0 0 1 3 20z" fill="${down("#ffffff", "#ffffff", 1, 0.4)}"/></g>`;
    // Hügel. t: 0 = ganz hinten, 1 = ganz vorn
    const hill = (d, t, from = C.far, to = C.near) => `<path d="${d}V860H-20z" fill="${down(mix(from, to, t), mix(from, to, Math.min(1, t + 0.3)))}"/><path d="${d}" fill="none" stroke="#ffffff" stroke-opacity="${night ? 0.14 : 0.6}" stroke-width="1.4"/>`;

    // Tanne aus drei weichen Etagen, jede mit eigener Lichtkante
    const tier = (x, y, w, h) => `M${x - w * 0.07} ${y - h + 4}q${w * 0.07} ${-6} ${w * 0.14} 0l${w * 0.4} ${h * 0.78}q${w * 0.07} ${h * 0.2} ${-w * 0.14} ${h * 0.2}h${-w * 0.66}q${-w * 0.21} 0 ${-w * 0.14} ${-h * 0.2}z`;
    const pine = (x, y, h, t) => {
      const [a, b] = leaf(t), w = h * 0.56;
      const row = [[y - h * 0.08, w, h * 0.46], [y - h * 0.31, w * 0.8, h * 0.42], [y - h * 0.55, w * 0.58, h * 0.4]];
      return `${shade(x + 3, y, w * 0.62)}<rect x="${x - w * 0.07}" y="${y - h * 0.12}" width="${w * 0.14}" height="${h * 0.12}" rx="${w * 0.04}" fill="${mix(b, C.shade, 0.45)}"/>${many(row, (ty, tw, th) => shape(tier(x, ty, tw, th), a, b))}`;
    };
    // Laubbaum: eine Kugel mit Licht von links oben und kurzem Stamm
    const tree = (x, y, h, t, pair = leaf(t)) => {
      const r = h * 0.34, cy = y - h + r;
      return `${shade(x + 3, y, r * 1.1)}<rect x="${x - h * 0.035}" y="${cy}" width="${h * 0.07}" height="${y - cy}" rx="${h * 0.03}" fill="${mix(pair[1], C.shade, 0.45)}"/>
        <circle cx="${x + r * 0.34}" cy="${cy + r * 0.12}" r="${r}" fill="${pair[0]}" opacity=".35"/><circle cx="${x}" cy="${cy}" r="${r}" fill="${down(...pair)}" stroke="${edge}" stroke-width="1.4"/><circle cx="${x - r * 0.24}" cy="${cy - r * 0.26}" r="${r * 0.52}" fill="#ffffff" opacity="${night ? 0.07 : 0.2}"/>`;
    };
    const bush = (x, y, w, t) => `${shade(x, y, w * 0.6)}${shape(`M${x - w / 2} ${y}a${w * 0.2} ${w * 0.2} 0 0 1 ${w * 0.16} ${-w * 0.3}a${w * 0.24} ${w * 0.24} 0 0 1 ${w * 0.44} ${-w * 0.04}a${w * 0.2} ${w * 0.2} 0 0 1 ${w * 0.4} ${w * 0.34}z`, ...leaf(t))}`;
    // Fenster und Türen: tags ruhig, nachts warm erleuchtet
    const pane = (x, y, w, h) => `${night ? glow(x + w / 2, y + h / 2, w * 2.2, "#ffc45e", 0.5) : ""}<path d="${box(x, y, w, h, w / 2)}" fill="${C.lit}"/>`;
    // Haus: glatte Wand, rundes Satteldach, Tür und Fenster. x = Mitte
    const house = (x, y, s, roof = C.roof) => {
      const wall = box(-24, -38, 48, 38, 4), top = "M-32-36q-4-5 1-9l25-23q6-5 12 0l25 23q5 4 1 9-2 3-6 3h-52q-4 0-6-3z";
      return `${shade(x + 3, y, 40 * s)}<g transform="translate(${x} ${y}) scale(${s})">${echo(wall, C.wall[1], 7, 0, 0.5)}${echo(top, roof[1], 7, 0, 0.3)}${shape(wall, ...C.wall)}${shape(top, ...roof)}<path d="${box(-5, -19, 11, 19, 5)}" fill="${mix(C.wall[1], C.shade, 0.5)}"/>${pane(-19, -26, 8, 11)}${pane(12, -26, 8, 11)}</g>`;
    };
    // Wimpel, der leicht im Wind weht
    const flag = (x, y, s = 1) => `<path d="M${x} ${y}v${-30 * s}" stroke="${mix(C.wall[1], C.shade, 0.4)}" stroke-width="2.4" stroke-linecap="round"/><g class="s-flag"><path d="M${x} ${y - 30 * s}h${18 * s}q4 0 2 3l${-4 * s} ${4 * s} ${4 * s} ${4 * s}q2 3-2 3h${-18 * s}z" fill="${down(...C.pop)}"/></g>`;
    const rock = (x, y, w, t = 0.8) => { const a = mix(C.far, C.near, t * 0.55), b = mix(C.near, C.shade, 0.3 * t); return `${shade(x + 2, y, w * 0.7)}${shape(`M${x - w / 2} ${y}q${-w * 0.06} ${-w * 0.2} ${w * 0.1} ${-w * 0.36}q${w * 0.2} ${-w * 0.28} ${w * 0.5} ${-w * 0.16}q${w * 0.3} ${w * 0.1} ${w * 0.4} ${w * 0.52}z`, a, b)}`; };
    const firefly = (x, y, i) => (night ? `<g class="s-fly" style="--d:${i * -1.3}s">${glow(x, y, 10, "#f6ff9a", 0.9)}<circle cx="${x}" cy="${y}" r="1.600" fill="#fffff0"/></g>` : "");
    const birds = (x, y) => (night ? "" : `<g class="s-cloud" style="--d:-4s"><path d="M${x} ${y}q5-6 9 0 4-6 9 0M${x + 26} ${y + 9}q4-5 7 0 3-5 7 0" fill="none" stroke="${C.near}" stroke-width="1.800" stroke-linecap="round" opacity=".7"/></g>`);
    const road = (points) => {
      const d = route(points);
      const line = (color, width, extra = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
      return line(C.shade, 25, `opacity="${night ? 0.35 : 0.14}" transform="translate(0 5)"`) + line(C.road[1], 21) + line(C.road[0], 21, 'transform="translate(0 -1.6)"');
    };
    return { C, night, defs, down, across, halo, leaf, edge, shape, echo, shade, glow, box, sky, sun, cloud, hill, pine, tree, bush, pane, house, flag, rock, firefly, birds, road };
  }

  // Alles vor dem Schnitt liegt hinten (Himmel, Horizont) und bewegt sich beim Wischen etwas langsamer.
  const CUT = "<!--vorn-->";

  // ---------- Das Dorf: Kirchturm auf der Wiese ----------
  const village = (k, road) => {
    const { C } = k;
    const flower = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${k.night ? C.wall[0] : "#ffffff"}">${many([[0, -4.5], [4.3, -1.4], [2.6, 3.6], [-2.6, 3.6], [-4.3, -1.4]], (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="3.300"/>`)}<circle r="2.800" fill="${k.down(...C.pop)}"/></g>`;
    const tower = k.box(-15, -86, 30, 86, 3), spire = "M-20-82q-3-4 0-8l16-44q4-8 8 0l16 44q3 4 0 8-2 2-5 2h-30q-3 0-5-2z";
    return `${k.sky()}${k.sun(326, 186, 20)}${k.cloud(20, 168, 0.8)}${k.cloud(150, 150, 0.5, 0.7)}${k.birds(104, 214)}
      ${k.hill("M-20 270q70-46 150-20t130-16 150-8", 0)}${many([[20, 266, 34], [150, 254, 30], [366, 238, 34]], (x, y, h) => k.tree(x, y, h, 0.1))}${CUT}
      ${k.hill("M-20 316q110-46 210-24t220-30", 0.26)}
      ${k.house(190, 296, 0.66, C.roof2)}
      ${k.shade(262, 294, 34)}<g transform="translate(260 294)">${k.echo(tower, C.wall[1], 7, 0, 0.5)}${k.echo(spire, C.roof[1], 7, 0, 0.3)}${k.shape(tower, ...C.wall)}${k.shape(spire, ...C.roof)}<circle cy="-62" r="8.500" fill="#ffffff" stroke="${mix(C.wall[1], C.shade, 0.35)}" stroke-width="1.800"/><path d="M0-67v5l4 2" fill="none" stroke="${C.shade}" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/>${k.pane(-4, -38, 8, 13)}</g>
      ${k.house(320, 292, 0.84)}${k.house(56, 330, 0.95)}
      ${k.hill("M-20 408q120-62 240-34t190-30", 0.5)}${k.tree(52, 420, 74, 0.5)}${k.tree(346, 394, 84, 0.5)}${k.tree(318, 402, 52, 0.4)}
      ${k.hill("M-20 520q120-58 230-32t200-22", 0.76)}${road}
      ${k.tree(346, 578, 108, 0.95)}${market(k, 50, 520)}${many([[60, 562, 1], [78, 574, 0.8], [44, 578, 0.7], [312, 484, 0.8], [322, 442, 0.8], [336, 448, 0.6]], flower)}`;
  };
  // Marktstand mit gestreiftem Dach
  const market = (k, x, y) => {
    const { C } = k;
    return `${k.shade(x + 2, y, 44)}<g transform="translate(${x} ${y})"><path d="M-27-22v-28M27-22v-28" stroke="${mix(C.wall[1], C.shade, 0.35)}" stroke-width="3.500" stroke-linecap="round"/>${k.shape(k.box(-32, -24, 64, 24, 5), ...C.wall)}
      ${many([[-20, 0], [-7, 1], [7, 0], [20, 1]], (cx, i) => `<circle cx="${cx}" cy="-27" r="6" fill="${k.down(...(i ? C.pop : C.roof))}"/>`)}
      ${many([[-38, 0], [-22.800, 1], [-7.600, 0], [7.600, 1], [22.800, 0]], (sx, i) => `<path d="M${sx}-64h15.200v14a7.600 7.600 0 0 1-15.200 0z" fill="${i ? k.down(...C.wall) : k.down(...C.roof)}"/>`)}<path d="M-38-62q0-8 8-8h60q8 0 8 8v3h-76z" fill="${k.down(C.roof[0], C.roof[0])}"/></g>`;
  };

  // ---------- Der Wald: hohe Tannen, Pilze, nachts Glühwürmchen ----------
  const mushroom = (k, x, y, s) => `${k.shade(x, y, 17 * s)}<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5-10h10l1 9q-6 3-12 0z" fill="${k.down(...k.C.wall)}"/>${k.shape("M-17-9q-2-19 17-20 19 1 17 20 0 3-4 3h-26q-4 0-4-3z", ...k.C.pop)}<circle cx="-6" cy="-17" r="3" fill="#ffffff" opacity=".9"/><circle cx="6" cy="-20" r="2.200" fill="#ffffff" opacity=".9"/><circle cx="8" cy="-12" r="1.700" fill="#ffffff" opacity=".9"/></g>`;
  const forest = (k, road) => `${k.sky()}${k.sun(204, 186, 24)}${k.cloud(30, 156, 0.6, 0.8)}${k.cloud(270, 172, 0.55, 0.7)}
    ${k.hill("M-20 268q86-46 176-16t130-14 124 4", 0)}${many([[28, 262, 74], [66, 256, 92], [104, 252, 66], [262, 254, 62], [300, 252, 88], [340, 254, 74], [374, 256, 96]], (x, y, h) => k.pine(x, y, h, 0.08))}${CUT}
    ${k.hill("M-20 330q104-46 206-14t224-20", 0.24)}${k.pine(44, 346, 124, 0.32)}${k.pine(84, 340, 84, 0.26)}${k.pine(348, 340, 118, 0.32)}
    ${k.hill("M-20 420q120-42 226-6t204-24", 0.48)}${k.pine(336, 452, 128, 0.6)}
    ${k.hill("M-20 524q130-42 250-2t180-20", 0.74)}${road}
    ${k.pine(50, 580, 186, 0.95)}${k.pine(352, 602, 150, 0.95)}${mushroom(k, 176, 540, 1)}${mushroom(k, 204, 550, 0.66)}${mushroom(k, 306, 430, 0.6)}
    ${many([[118, 360], [226, 312], [300, 400], [182, 470], [92, 500], [250, 566]], (x, y) => k.firefly(x, y, x % 5))}`;

  // ---------- Knurrs Burg: Türme mit Zinnen auf dem Hügel ----------
  const castle = (k, road) => {
    const { C } = k;
    // Turm mit drei runden Zinnen, x = Mitte
    const tower = (x, y, w, h, pair) => {
      const n = w / 5, d = `M${x - w / 2} ${y}v${-h}q0-3 3-3h${n - 6}q3 0 3 3v${n * 0.7}h${n}v${-n * 0.7}q0-3 3-3h${n - 6 > 0 ? n - 6 : 0}q3 0 3 3v${n * 0.7}h${n}v${-n * 0.7}q0-3 3-3h${n - 6 > 0 ? n - 6 : 0}q3 0 3 3v${h}z`;
      return k.echo(d, pair[1], 6, 0, 0.35) + k.shape(d, ...pair);
    };
    const back = [mix(C.wall[0], C.near, 0.3), mix(C.wall[1], C.near, 0.4)];
    const torch = (x, y) => `${k.shade(x, y, 12)}<path d="M${x} ${y}v-26" stroke="${mix(C.near, C.shade, 0.5)}" stroke-width="4.500" stroke-linecap="round"/>${k.glow(x, y - 36, 34, "#ffb35a", k.night ? 0.75 : 0.35)}<g class="s-flame"><path d="M${x} ${y - 25}q-10-7 0-24 10 17 0 24z" fill="${k.down("#ffd27a", "#ff8a3c")}"/><path d="M${x} ${y - 26}q-4-4 0-12 4 8 0 12z" fill="#fff6d0"/></g>`;
    return `${k.sky()}${k.sun(330, 182, 18)}${k.cloud(14, 176, 0.8)}${k.cloud(300, 226, 0.6, 0.7)}${k.birds(70, 226)}
      ${k.hill("M-20 292l52-40q12-9 24 0l30 24 34-32q10-9 22 0l60 40 70-44q12-8 24 0l30 22 26-20q10-7 20 0l38 30", 0)}${CUT}
      ${k.hill("M-20 330q90-6 122-26t100-12q70-8 104 14t104 16", 0.2)}
      ${tower(204, 296, 56, 112, back)}${k.flag(204, 184, 0.9)}${k.pane(199, 202, 10, 17)}
      ${tower(126, 300, 44, 92, C.wall)}${tower(282, 300, 44, 92, C.wall)}${k.flag(126, 204, 0.8)}${k.flag(282, 204, 0.8)}${k.pane(122, 236, 8, 14)}${k.pane(278, 236, 8, 14)}
      ${tower(204, 304, 112, 70, [C.wall[0], mix(C.wall[1], C.near, 0.15)])}${k.pane(164, 268, 7, 12)}${k.pane(237, 268, 7, 12)}
      <path d="${k.box(184, 254, 40, 50, 20)}" fill="${k.down(mix(C.near, C.shade, 0.35), mix(C.near, C.shade, 0.7))}"/>
      ${k.hill("M-20 344q120-52 230-40t200 14", 0.34)}${k.tree(58, 332, 40, 0.2)}${k.tree(352, 334, 46, 0.2)}
      ${k.hill("M-20 438q140-50 260-14t170-10", 0.56)}
      ${k.hill("M-20 536q130-34 240-8t190-12", 0.8)}${road}
      ${torch(46, 404)}${torch(346, 392)}${k.rock(338, 580, 62, 0.9)}${k.rock(52, 484, 44, 0.7)}${k.bush(262, 594, 62, 0.9)}`;
  };

  // ---------- Der Hafen: Leuchtturm, Segelboot, Strand ----------
  const harbour = (k, road) => {
    const { C } = k;
    const light = "M-13 0l5-86q0-3 3-3h10q3 0 3 3l5 86z";
    const wave = (d, i) => `<path class="s-wave" style="--d:${i * -1.1}s" d="${d}" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="${k.night ? 0.25 : 0.7}"/>`;
    const palm = (x, y, s) => {
      const leafy = k.leaf(0.8);
      return `${k.shade(x, y, 30 * s)}<g transform="translate(${x} ${y}) scale(${s})"><path d="M-6 0q-6-52 7-98l7 2q-8 46-2 96z" fill="${k.down(...C.trunk)}"/>${many([[-150, 0.95], [-28, 0.95], [-195, 0.85], [14, 0.85], [-90, 0.7]], (angle, length) => `<g transform="translate(4 -97) rotate(${angle}) scale(${length})"><path d="M0 0q26-19 60 5-32 0-60-5z" fill="${k.down(...leafy)}" stroke="${k.edge}" stroke-width="1"/></g>`)}<circle cx="0" cy="-92" r="4.500" fill="${k.down(...C.pop)}"/><circle cx="8" cy="-91" r="4.500" fill="${k.down(...C.pop)}"/></g>`;
    };
    return `${k.sky()}${k.sun(76, 206, 22)}${k.cloud(150, 158, 0.75)}${k.cloud(6, 160, 0.5, 0.7)}${k.birds(196, 214)}
      <rect x="-20" y="250" width="430" height="200" fill="${k.down(...C.sea)}"/><path d="M-20 250h430" stroke="#ffffff" stroke-opacity="${k.night ? 0.2 : 0.7}" stroke-width="1.4"/>
      <path d="M58 252h36l14 84H44z" fill="${k.down("#ffffff", "#ffffff", k.night ? 0.22 : 0.6, 0)}"/>
      ${wave("M24 280q7-5 14 0t14 0", 0)}${wave("M118 272q7-5 14 0t14 0", 1)}${wave("M232 288q7-5 14 0t14 0", 2)}${wave("M116 318q7-5 14 0t14 0", 3)}${wave("M22 322q7-5 14 0t14 0", 4)}
      ${CUT}<g class="s-boat"><g transform="translate(184 306)">${k.shape("M3-10v-54q0-4 4-1 25 24 24 51 0 4-4 4z", "#ffffff", mix("#ffffff", C.sea[1], 0.35))}${k.shape("M-4-10v-42q0-4-4 0-15 16-19 38-1 4 3 4z", ...C.pop)}${k.shape("M-34-5q-1-3 3-3h66q4 0 3 3-5 16-17 16h-38q-12 0-17-16z", ...C.wall)}</g></g>
      ${k.hill("M250 306q28-44 78-50t90-4", 0.15)}
      ${k.night ? `<g transform="translate(150 282)"><ellipse class="s-glint" rx="46" ry="9" fill="${k.halo("#fff3b8", 0.75)}"/></g>
      <g transform="translate(328 163)"><g class="s-beam"><path d="M0-3L-300-46v92L0 3z" fill="${k.across("#fff6c8", "#fff6c8", 0, 0.62)}"/><path d="M0-1.500L-300-17v34L0 1.500z" fill="${k.across("#fff6c8", "#fff6c8", 0, 0.6)}"/></g></g>` : ""}
      ${k.shade(330, 266, 26)}<g transform="translate(328 266)">${k.echo(light, C.wall[1], 5, 0, 0.5)}${k.shape(light, ...C.wall)}<path d="M-10.600-46h21.200l1.200 20h-23.600z" fill="${k.down(...C.roof)}"/><path d="M-8.400-80h16.800l1 17h-18.800z" fill="${k.down(...C.roof)}"/><rect x="-12" y="-94" width="24" height="7" rx="3" fill="${k.down(...C.roof)}"/>${k.night ? k.glow(0, -104, 36, "#ffd98a", 0.9) : ""}<rect x="-7" y="-112" width="14" height="19" rx="3" fill="${C.lit}"/>${k.shape("M-12-110q0-13 12-15 12 2 12 15 0 2-2 2h-20q-2 0-2-2z", ...C.roof)}</g>
      ${k.night ? `<g transform="translate(328 163)"><g class="s-flare"><circle r="46" fill="${k.halo("#fff3b8", 0.95)}"/><circle r="9" fill="#fffdf0"/></g></g>` : ""}
      ${k.hill("M-20 352q130-28 226-16t204-58", 0.24)}<path d="M-20 352q130-28 226-16t204-58" fill="none" stroke="#ffffff" stroke-width="6" opacity="${k.night ? 0.16 : 0.75}"/>
      ${k.hill("M-20 412q140-34 240-10t190-44", 0.42)}${k.hill("M-20 508q130-42 250-14t180-26", 0.7)}${road}
      ${palm(356, 590, 1.05)}${palm(34, 494, 0.72)}
      ${many([[214, 594, 0], [140, 500, 20], [340, 404, -10]], (x, y, a) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(.9)" d="M0-9q1.500 0 2.400 5l5.600.4q2 1.600-2.600 4.600l1.400 5.400q-1.400 2-6.800-1.800-5.400 3.800-6.800 1.800L-5.400 1Q-10-2-8-3.600l5.600-.4Q-1.500-9 0-9z" fill="${k.down(...C.pop)}"/>`)}`;
  };

  // ---------- Das Mühlental: Windmühle über goldenen Feldern ----------
  const valley = (k, road) => {
    const { C } = k;
    const mill = "M-22 0l7-78q0-4 4-4h22q4 0 4 4l7 78z";
    const blade = (angle) => `<g transform="rotate(${angle})"><path d="M0 0v-56" stroke="${mix(C.wall[1], C.shade, 0.3)}" stroke-width="3" stroke-linecap="round"/>${k.shape("M2-54q0-3 3-3h8q3 0 3 3v36q0 3-3 3h-8q-3 0-3-3z", ...C.wall)}</g>`;
    const furrow = (d) => `<path d="${d}" fill="none" stroke="${C.near}" stroke-width="2.400" stroke-linecap="round" opacity="${k.night ? 0.5 : 0.35}"/>`;
    const bale = (x, y, s) => `${k.shade(x + 4, y, 24 * s)}<g transform="translate(${x} ${y}) scale(${s})">${k.shape("M-4-30h26q14 0 14 15t-14 15h-26z", ...C.hay)}<circle cx="-4" cy="-15" r="15" fill="${k.down(C.hay[0], mix(C.hay[0], C.hay[1], 0.6))}" stroke="${k.edge}" stroke-width="1.4"/><path d="M-4-15m-3 0a3 3 0 1 1 3 3 6 6 0 1 1 6-6 9 9 0 1 1-9-6" fill="none" stroke="${C.hay[1]}" stroke-width="1.800" stroke-linecap="round"/></g>`;
    return `${k.sky()}${k.sun(76, 194, 24)}${k.cloud(130, 156, 0.7)}${k.cloud(14, 168, 0.45, 0.7)}${k.birds(158, 212)}
      ${k.hill("M-20 270q70-46 150-20t130-22 150-2", 0)}${many([[26, 262, 32], [150, 254, 28], [172, 254, 38]], (x, y, h) => k.tree(x, y, h, 0.05))}${CUT}
      ${k.hill("M-20 314q100-60 210-34t220-30", 0.24)}${furrow("M22 312q64-34 146-18")}${furrow("M10 330q80-34 170-14")}${furrow("M26 348q84-26 150-12")}
      ${k.shade(312, 268, 36)}<g transform="translate(310 268)">${k.echo(mill, C.wall[1], 7, 0, 0.45)}${k.shape(mill, ...C.wall)}${k.shape("M-19-78q-2-22 19-26 21 4 19 26 0 2-3 2h-32q-3 0-3-2z", ...C.roof)}<path d="${k.box(-6, -20, 12, 20, 6)}" fill="${mix(C.wall[1], C.shade, 0.5)}"/>${k.pane(-4, -54, 8, 12)}<g transform="translate(0 -84)"><g class="s-mill">${many([[20], [110], [200], [290]], blade)}</g><circle r="5" fill="${k.down(...C.roof)}"/></g></g>
      ${k.tree(362, 278, 50, 0.3)}${k.hill("M-20 376q120-52 230-28t200-30", 0.44)}${k.tree(46, 390, 78, 0.45)}${k.tree(80, 384, 48, 0.4, C.leaf2)}
      <path d="M410 384q-84 2-122 32t-122 22T-20 466v42q116-2 200-34t112-26 118-26z" fill="${k.down(...C.sea)}"/><path d="M410 384q-84 2-122 32t-122 22T-20 466" fill="none" stroke="#ffffff" stroke-width="3" opacity="${k.night ? 0.2 : 0.8}"/>
      ${many([["M44 486q7-5 14 0t14 0", 0], ["M330 408q7-5 14 0t14 0", 1], ["M196 456q7-5 14 0t14 0", 2]], (d, i) => `<path class="s-wave" style="--d:${i * -1.4}s" d="${d}" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="${k.night ? 0.3 : 0.8}"/>`)}
      ${k.hill("M-20 542q120-46 240-20t190-22", 0.74)}${road}
      ${k.tree(350, 580, 104, 0.95, C.leaf2)}${bale(170, 582, 1)}${bale(44, 446, 0.6)}${bale(208, 366, 0.5)}`;
  };

  // ---------- Der Nachtberg: Gipfel mit Schnee, Zelt am Lagerfeuer ----------
  const mountain = (k, road) => {
    const { C } = k;
    const peak = "M10 560L190 216q14-24 28 0L396 560z";
    const ribbon = (d, color, o) => `<path class="s-cloud" d="${d}" fill="${k.down(color, color, 0, o)}"/>`;
    return `${k.sky()}${k.night ? ribbon("M-20 150q90 40 200-6t230 14v66q-120-26-220 4T-20 226z", "#6ff0c8", 0.34) + ribbon("M-20 196q100 30 190-8t240 12v44q-130-20-220 8t-210 0z", "#a58bff", 0.3) : ""}
      <path d="M322 160a24 24 0 1 0 22 33 20 20 0 0 1-22-33z" fill="${k.down(...C.sun)}"/>${k.night ? k.glow(322, 184, 60, "#fff4d6", 0.28) : `<circle cx="324" cy="184" r="46" fill="#ffffff" opacity=".3"/>`}${k.cloud(20, 170, 0.75)}${k.cloud(268, 248, 0.6, 0.7)}
      ${k.hill("M-20 420L62 296q10-14 20 0l34 44 36-54q10-14 20 0l240 150", 0.06)}${k.hill("M210 440l98-146q10-14 20 0l28 38 22-28q8-10 16 0l26 34", 0.12)}${CUT}
      ${k.shape(peak, mix(C.far, C.near, 0.3), mix(C.far, C.near, 0.72))}<path d="M204 204q8 0 14 12l178 344H250l-28-120 24-88-26-46z" fill="${C.shade}" opacity="${k.night ? 0.26 : 0.13}"/>
      ${k.shape("M190 216q14-24 28 0l36 70q-10 8-20 0-8-8-16 2-8 12-17 0-7-9-15 0-10 10-20 0-6-5-13-2z", "#ffffff", k.night ? "#b9c2f2" : "#e4e9fb")}${k.flag(204, 208, 1)}
      ${k.hill("M-20 492q130-56 240-26t190-24", 0.52)}${k.pine(40, 492, 84, 0.45)}${k.pine(76, 484, 58, 0.35)}${k.pine(346, 474, 92, 0.45)}${k.pine(314, 474, 54, 0.35)}
      ${k.hill("M-20 562q120-36 240-12t190-16", 0.8)}${road}${k.pine(364, 604, 128, 0.95)}
      ${k.shade(290, 586, 40)}<g transform="translate(290 586)">${k.night ? k.glow(0, -14, 56, "#ffb35a", 0.45) : ""}${k.shape("M-36-4L-5-44q5-7 10 0L36-4q3 4-2 4h-68q-5 0-2-4z", ...C.roof)}<path d="M-13 0L0-29 13 0z" fill="${k.night ? "#ffd98a" : mix(C.roof[1], C.shade, 0.55)}"/></g>
      ${k.glow(226, 576, 44, "#ffb35a", k.night ? 0.8 : 0.35)}<path d="M215 588l22-6M215 582l22 6" stroke="${C.trunk}" stroke-width="5" stroke-linecap="round"/><g class="s-flame"><path d="M226 584q-13-9 0-30 13 21 0 30z" fill="${k.down("#ffc861", "#ff7a3c")}"/><path d="M226 583q-6-5 0-15 6 10 0 15z" fill="#fff1b8"/></g>`;
  };

  // ---------- Farben: [Tag, Nacht] ----------
  const TOP = ["#f0f4f9", "#263547"]; // wie --shine, damit der Streifen hinter der Uhr passt
  const SUN = [["#fffdf4", "#ffe7a8"], ["#fbfdff", "#d5e0f5"]];
  const WALL = [["#ffffff", "#e6e9f1"], ["#a9b6cc", "#64728c"]];
  const LIT = ["#8ea3bd", "#ffd98a"];
  const RED = [["#ff9180", "#dc4f45"], ["#d06a62", "#86353a"]];
  const day = (sky, rest) => ({ night: false, sky: [TOP[0], sky], sun: SUN[0], wall: WALL[0], lit: LIT[0], roof: RED[0], road: ["#ffffff", "#e9edf3"], ...rest });
  const dark = (sky, rest) => ({ night: true, sky: [TOP[1], sky], sun: SUN[1], wall: WALL[1], lit: LIT[1], roof: RED[1], ...rest });

  const list = [
    { id: "wert", top: [260, 176], place: "Das Dorf", draw: village, path: [[248, 550], [122, 500], [262, 446], [130, 388], [238, 322]],
      light: day("#e2f2e6", { far: "#e0f1c4", near: "#6fb763", leaf: [["#cde9a6", "#a3d183"], ["#8fd070", "#3f9a55"]], roof2: ["#8fb4e6", "#4f7cc4"], pop: ["#ffd76a", "#f0a92e"], shade: "#1f4a2c" }),
      dark: dark("#2c5247", { far: "#305443", near: "#0f2419", leaf: [["#4d8060", "#335c47"], ["#36704a", "#143a26"]], roof2: ["#6a8abb", "#34507f"], pop: ["#f2c862", "#c48a2a"], shade: "#030a06", road: ["#8db59a", "#5f8a70"] }) },
    { id: "taktik", top: [204, 186], place: "Der Wald", draw: forest, path: [[265, 530], [125, 440], [262, 350], [150, 280]],
      light: day("#d6ece7", { far: "#cde7de", near: "#3f9380", leaf: [["#b5dccf", "#8cc4b3"], ["#4fae95", "#1d6b5d"]], pop: ["#ffab5c", "#ec7422"], shade: "#0c3b35" }),
      dark: dark("#24504f", { far: "#24504c", near: "#091e1f", leaf: [["#3d7a70", "#285953"], ["#25645a", "#0b2c2b"]], pop: ["#ffab5c", "#cf6220"], shade: "#010808", road: ["#7db3a8", "#4f8379"] }) },
    { id: "matt", top: [204, 180], place: "Knurrs Burg", draw: castle, path: [[110, 548], [225, 512], [300, 446], [205, 412], [100, 376], [160, 334], [202, 296]],
      light: day("#f1e2f1", { far: "#ecd9ee", near: "#a26bb2", leaf: [["#dcbfe2", "#c49bd0"], ["#b27cc4", "#744291"]], wall: ["#fffaff", "#d9c6e6"], pop: ["#ff8579", "#dd4038"], shade: "#3d1a4d" }),
      dark: dark("#4a3560", { far: "#483560", near: "#1a1029", leaf: [["#6a4d86", "#4c3566"], ["#573b73", "#26163a"]], wall: ["#8f7cb0", "#53427a"], pop: ["#ff7a70", "#c23a36"], shade: "#07030d", road: ["#ab93c9", "#7c659c"] }) },
    { id: "start", top: [328, 176], place: "Der Hafen", draw: harbour, path: [[85, 556], [180, 554], [274, 534], [318, 468], [234, 446], [150, 452], [74, 418], [112, 360], [188, 362], [262, 342], [318, 294]],
      light: day("#d8eef8", { far: "#fcf4e2", near: "#e3cba0", sea: ["#a9e0f0", "#46a8d2"], leaf: [["#9edba8", "#5cb585"], ["#62c492", "#23805f"]], trunk: ["#c99a6c", "#94643f"], pop: ["#ffb14c", "#ea7f2a"], shade: "#5a3d16" }),
      dark: dark("#23566f", { far: "#4c5560", near: "#1b212b", sea: ["#2f7391", "#12384f"], leaf: [["#3f7d6a", "#28564c"], ["#2f6a5a", "#0f322c"]], trunk: ["#6f5a4c", "#3f3230"], pop: ["#f0a552", "#b86322"], shade: "#03060a", road: ["#a3adb8", "#727d8a"] }) },
    { id: "mitte", top: [310, 184], place: "Das Mühlental", draw: valley, path: [[105, 552], [245, 516], [285, 436], [150, 396], [110, 328], [230, 292]],
      light: day("#faf1d8", { far: "#fbeec3", near: "#d9ab48", sea: ["#b9e6ee", "#62b7d0"], leaf: [["#f6d987", "#e3b65a"], ["#f2c258", "#c08726"]], leaf2: ["#f0a878", "#c8643c"], hay: ["#ffe9a6", "#dba63c"], pop: ["#ff9180", "#dc4f45"], shade: "#5a3a0a" }),
      dark: dark("#4a4a48", { far: "#5e5437", near: "#201c14", sea: ["#3f7a8c", "#1c4251"], leaf: [["#85703f", "#5f4e2d"], ["#7a6030", "#382912"]], leaf2: ["#8f5638", "#4d2a1c"], hay: ["#a98c4c", "#66502a"], pop: ["#d06a62", "#86353a"], shade: "#080502", road: ["#bfae8a", "#8c7d5e"] }) },
    { id: "plan", top: [204, 196], place: "Der Nachtberg", draw: mountain, path: [[110, 530], [262, 428], [205, 296]],
      light: day("#dfe4fa", { far: "#d8def9", near: "#6673cc", leaf: [["#aeb9ee", "#8592da"], ["#7583d6", "#3d489c"]], sun: ["#ffffff", "#ffe9ae"], pop: ["#ff8579", "#dd4038"], trunk: "#5a4a52", shade: "#1a2058" }),
      dark: dark("#323a72", { far: "#3f4682", near: "#111331", leaf: [["#4d5897", "#353d73"], ["#3a4482", "#171b40"]], sun: ["#fffdf2", "#ecdcb0"], pop: ["#ff7a70", "#c23a36"], trunk: "#4a3a3c", shade: "#02030c", road: ["#a0a9dc", "#6d77b0"] }) },
  ];

  // Fertiges Bild mit eigenen Farbverläufen, damit Tag und Nacht nebeneinander stehen können
  function paint(scene, mode) {
    const k = kit(scene[mode], `${mode}-${scene.id}-`);
    const art = scene.draw(k, k.road(scene.path));
    const [back, front] = art.split(CUT);
    return { back: `<g class="scene">${back}</g>`, front: `<defs>${k.defs.join("")}</defs><g class="scene">${front}</g>` };
  }
  const done = {};
  // top = Spitze des Wahrzeichens, dort steigt das Feuerwerk auf
  return list.map((scene) => ({
    id: scene.id, place: scene.place, path: scene.path, top: scene.top, route: route(scene.path),
    draw: (mode) => done[scene.id + mode] ||= paint(scene, mode), // { back, front }
    ground: (mode) => scene[mode].near,
  }));
})();

if (typeof module !== "undefined") module.exports = Scenes;
