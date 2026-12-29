// Alle besonderen Bewegungen: Figuren heben ab und setzen auf, Splitter, Kronen, Konfetti.
// Wer am Gerät "Bewegung reduzieren" eingestellt hat, sieht nichts davon (dann liefert on() false).
const Effects = (() => {
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const on = () => !calm.matches;
  const animate = (element, frames, options) => (on() && element?.animate ? element.animate(frames, options) : null);
  const BOUNCE = "cubic-bezier(.2, 1.5, .4, 1)";

  // Wie lange gleitet eine Figur? Weite Wege dauern länger, aber nicht viel. fields = Entfernung in Feldern
  const glide = (fields) => (on() ? Math.min(330, 170 + fields * 28) * (Settings.on("fast") ? 0.6 : 1) : 0);

  // Abheben, gleiten, einrasten. Springer hüpfen höher, denn sie dürfen über andere hinweg.
  function fly(body, time, { dropped, jumps }) {
    const total = time + 170;
    const lands = time / total;
    const up = jumps ? "translateY(-16%) scale(1.16)" : "translateY(-5%) scale(1.09)";
    animate(body, [
      { transform: dropped ? "translateY(-6%) scale(1.2)" : "none", easing: "ease-out" },
      ...(dropped ? [] : [{ transform: up, offset: lands * 0.45, easing: "ease-in" }]),
      { transform: "scale(1.05, .92)", offset: lands, easing: "ease-out" },
      { transform: "scale(.985, 1.03)", offset: lands + (1 - lands) * 0.5 },
      { transform: "none" },
    ], { duration: total });
  }

  // Geschlagen: Erst wenn der Angreifer da ist, kippt die Figur in Zugrichtung vom Feld.
  function topple(body, delay, [x, y]) {
    animate(body, [
      { transform: "none", opacity: 1 },
      { transform: `translate(${x * 34}%, ${y * 34 - 10}%) rotate(${x < 0 ? -28 : 28}deg) scale(.92)`, opacity: 0.9, offset: 0.4 },
      { transform: `translate(${x * 60}%, ${y * 60 + 6}%) rotate(${x < 0 ? -62 : 62}deg) scale(.6)`, opacity: 0 },
    ], { duration: 300, delay, easing: "ease-out", fill: "both" });
  }
  const vanish = (body) => animate(body, [{ transform: "none", opacity: 1 }, { transform: "scale(.7)", opacity: 0 }], { duration: 160, fill: "both" });
  const appear = (body, delay) => animate(body, [{ transform: "translateY(-14%) scale(.86)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 210, delay, easing: "ease-out", fill: "backwards" });

  // Ein paar Späne in der Farbe der geschlagenen Figur. place = Mitte in Prozent des Bretts
  function burst(board, [left, top], colors, delay, size) {
    if (!on()) return;
    const box = document.createElement("div");
    box.className = "burst";
    box.style.cssText = `left:${left}%;top:${top}%`;
    const width = board.clientWidth;
    for (let i = 0; i < 9; i++) {
      const chip = document.createElement("i");
      const angle = (i / 9) * Math.PI * 2 + Math.random() * 0.6;
      const far = width * size * (0.6 + Math.random() * 0.6);
      const [x, y] = [Math.cos(angle) * far, Math.sin(angle) * far * 0.8];
      const thick = width * (0.008 + Math.random() * 0.009);
      chip.style.cssText = `width:${thick * 1.7}px;height:${thick}px;background:${colors[i % colors.length]}`;
      box.append(chip);
      const turn = Math.random() * 360;
      animate(chip, [
        { transform: `rotate(${turn}deg) scale(1)`, opacity: 1 },
        { transform: `translate(${x * 0.85}px, ${y * 0.85 - far * 0.25}px) rotate(${turn + 140}deg) scale(1)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${x}px, ${y + far * 0.2}px) rotate(${turn + 260}deg) scale(.3)`, opacity: 0 },
      ], { duration: 420 + Math.random() * 160, delay, easing: "cubic-bezier(.1, .7, .4, 1)" });
    }
    board.append(box);
    setTimeout(() => box.remove(), delay + 650);
  }

  // Matt: Eine Welle läuft vom König über das Brett.
  function wave(board, [left, top], delay) {
    if (!on()) return;
    const ring = document.createElement("div");
    ring.className = "wave";
    ring.style.cssText = `left:${left}%;top:${top}%`;
    board.append(ring);
    animate(ring, [{ transform: "translate(-50%, -50%) scale(.1)", opacity: 0.95 }, { transform: "translate(-50%, -50%) scale(1)", opacity: 0 }], { duration: 800, delay, easing: "cubic-bezier(.15, .7, .3, 1)" });
    setTimeout(() => ring.remove(), delay + 850);
  }

  // Eine Krone fliegt an ihren Platz.
  function crown(element, delay) {
    animate(element, [
      { transform: "translateY(-46px) scale(2.7) rotate(-16deg)", opacity: 0, easing: "cubic-bezier(.5, 0, .9, .6)" },
      { transform: "scale(.82, .74)", opacity: 1, offset: 0.55, easing: "ease-out" },
      { transform: "scale(1.16)", offset: 0.76 },
      { transform: "none", opacity: 1 },
    ], { duration: 420, delay, fill: "backwards" });
  }
  const CROWN_LANDS = 230; // so lange nach dem Start sitzt sie

  // Konfetti: ein Schwung nach oben, der flatternd herunterfällt. x, y = Startpunkt im Fenster
  const COLORS = ["#2f8dff", "#ffc53d", "#30b454", "#a56bff", "#ff7a59"];
  function confetti(canvas, x, y, amount) {
    if (!on()) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    const [width, height] = [canvas.clientWidth, canvas.clientHeight];
    canvas.width = width * scale;
    canvas.height = height * scale;
    const pen = canvas.getContext("2d");
    const bits = Array.from({ length: amount }, (_, i) => {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.3;
      const speed = 330 + Math.random() * 520;
      return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, w: 5 + Math.random() * 5, h: 8 + Math.random() * 6, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 12, sway: Math.random() * 6, color: COLORS[i % COLORS.length] };
    });
    const run = (canvas.run = {}); // ein neues Konfetti beendet das alte
    let before = performance.now();
    const end = before + 2300;
    requestAnimationFrame(function frame(now) {
      if (canvas.run !== run || !canvas.isConnected) return;
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      pen.clearRect(0, 0, width, height);
      if (now > end || canvas.closest("[hidden]")) return;
      const step = Math.min(0.04, Math.max(0, (now - before) / 1000));
      before = now;
      pen.globalAlpha = Math.min(1, (end - now) / 700);
      for (const b of bits) {
        b.vx *= 1 - 1.9 * step;
        b.vy += (720 - b.vy * 2.4) * step;
        b.x += (b.vx + Math.sin(now / 260 + b.sway) * 26) * step;
        b.y += b.vy * step;
        b.turn += b.spin * step;
        pen.save();
        pen.translate(b.x, b.y);
        pen.rotate(b.turn);
        pen.scale(1, Math.cos(now / 170 + b.sway)); // dreht sich wie ein Blatt Papier
        pen.fillStyle = b.color;
        pen.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        pen.restore();
      }
      requestAnimationFrame(frame);
    });
  }

  // Die Figur hüpft von einer Station zur nächsten (Siegerfenster). shift = Weg in Pixeln
  function hop(element, shift, delay) {
    animate(element, [
      { transform: `translateX(${-shift}px) scale(1.08, .88)`, easing: "cubic-bezier(.2, .7, .5, 1)" },
      { transform: `translate(${-shift / 2}px, -20px) scale(.96, 1.06)`, offset: 0.46, easing: "cubic-bezier(.5, 0, .8, .4)" },
      { transform: "scale(1.1, .86)", offset: 0.82, easing: "ease-out" },
      { transform: "none" },
    ], { duration: 520, delay, fill: "backwards" });
  }
  const HOP_LANDS = 425;

  // ---------- Auf der Reise ----------
  // Jeder läuft, wie seine Figur zieht. stride = Schrittweite, time = Dauer eines Schritts,
  // move(u, side) = Haltung im Schritt (u von 0 bis 1, side wechselt zwischen 1 und -1):
  //   go = Anteil des Wegs, up = Höhe, tilt = Neigung, tall = Streckung (1 = normal), aside = seitlich
  const { sin, PI } = Math;
  const smooth = (u) => u * u * (3 - 2 * u);
  // Ein Hüpfer: in der Luft gestreckt, beim Aufsetzen kurz gestaucht
  const jump = (u, { air, high, stretch, squash }) => {
    if (u >= air) return { go: 1, up: 0, tall: 1 - squash * sin(((u - air) / (1 - air)) * PI) };
    const v = u / air;
    return { go: smooth(v) * 0.4 + v * 0.6, up: 4 * high * v * (1 - v), tall: 1 + stretch * sin(v * PI), v };
  };
  const GAITS = {
    p: { stride: 27, time: 270, move: (u, side) => ({ ...jump(u, { air: 0.7, high: 10, stretch: 0.07, squash: 0.17 }), tilt: side * 4 * sin(u * PI) }) }, // trippelt eifrig
    n: { stride: 66, time: 600, turns: true, move(u, side, way) { const j = jump(u, { air: 0.76, high: 30, stretch: 0.05, squash: 0.2 }); return { ...j, tilt: j.v === undefined ? 0 : way * (j.v - 0.5) * 34 }; } }, // springt in Sätzen
    b: { stride: 58, time: 540, move: (u, side) => ({ go: u, up: 2, tilt: side * 13 * sin(u * PI), aside: side * 8 * sin(u * PI), tall: 1 }) }, // schwingt schräg von Seite zu Seite
    r: { stride: 74, time: 640, move(u, side, way) { const v = Math.min(1, u / 0.72), after = u > 0.72 ? (u - 0.72) / 0.28 : 0; return { go: 1 - (1 - v) ** 3 * (1 + 0.4 * v), up: 0, tilt: way * (-9 * sin(v * PI) * (1 - v) + 7 * sin(after * PI) * (1 - after)), tall: 1 - 0.1 * sin(after * PI) }; } }, // gleitet geradeaus und bremst wuchtig
    q: { stride: 90, time: 720, move: (u, side) => ({ go: u, up: 3 + 2 * sin(u * PI * 2), tilt: side * 5 * sin(u * PI), tall: 1 }) }, // schwebt
    k: { stride: 36, time: 520, move: (u, side) => ({ ...jump(u, { air: 0.5, high: 7, stretch: 0.03, squash: 0.08 }), tilt: side * 7 * sin(Math.min(1, u / 0.5) * PI) }) }, // schreitet, ein Feld nach dem anderen
  };
  const EASE = "cubic-bezier(.3, 0, .2, 1)";
  // Eine kleine Geste, passend zur Figur: bei der Ankunft groß, zwischendurch klein.
  const GESTURES = {
    p: (a) => [["none"], [`translateY(${-13 * a}%) scale(.96, 1.06)`, 0.2], ["scale(1.1, .88)", 0.4], [`translateY(${-20 * a}%) scale(.95, 1.07)`, 0.62], ["scale(1.08, .9)", 0.84], ["none"]],
    n: (a) => [["none"], ["scale(1.05, .92)", 0.15], [`translateY(${-9 * a}%) rotate(${-20 * a}deg)`, 0.42], [`translateY(${-7 * a}%) rotate(${-15 * a}deg)`, 0.6], ["scale(1.07, .9)", 0.82], ["none"]],
    b: (a) => [["none"], [`rotate(${17 * a}deg) translateY(4%)`, 0.35], [`rotate(${17 * a}deg) translateY(4%)`, 0.52], [`rotate(${-4 * a}deg)`, 0.8], ["none"]],
    r: (a) => [["none"], [`translateY(${-15 * a}%) scale(.97, 1.04)`, 0.32], ["scale(1.13, .84)", 0.5], ["scale(.97, 1.04)", 0.7], ["none"]],
    q: (a) => (a < 0.6 ? [["none"], ["rotate(-6deg)", 0.3], ["rotate(6deg)", 0.68], ["none"]] : [["none"], ["translateY(-9%) scaleX(-1)", 0.36], ["translateY(-9%) scaleX(1)", 0.66], ["scale(1.05, .95)", 0.85], ["none"]]),
    k: (a) => [["none"], [`translateY(${3 * a}%) scale(1.05, .9)`, 0.3], [`translateY(${-4 * a}%) scale(.97, 1.07)`, 0.6], ["none"]],
  };
  const gesture = (pose, piece, amount = 1) => animate(pose, GESTURES[piece](amount).map(([transform, offset]) => ({ transform, easing: EASE, ...(offset ? { offset } : {}) })), { duration: 620 + 240 * amount });

  // Ein Ring breitet sich aus, wie bei „Wo ist?“. layer = Gruppe, in die er gezeichnet wird
  function ripple(layer, [x, y], color) {
    for (const delay of [0, 170]) {
      const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      for (const [name, value] of Object.entries({ cx: x, cy: y, r: 22, fill: "none", stroke: color, "stroke-width": 3, class: "ripple" })) ring.setAttribute(name, value);
      layer.prepend(ring);
      const run = animate(ring, [{ transform: "scale(1)", opacity: 0.9 }, { transform: "scale(2.5)", opacity: 0 }], { duration: 900, delay, easing: "cubic-bezier(.1, .6, .3, 1)", fill: "both" });
      if (run) run.onfinish = () => ring.remove(); else ring.remove();
    }
  }

  // Läuft den gemalten Weg entlang. from, to = Punkte darauf. Hinter der Figur leuchtet der Weg auf.
  // walker trägt den Ort, pose (darin) die Haltung, shadow bleibt am Boden.
  // Wo auf dem gemalten Weg liegt dieser Punkt? Liefert die Länge vom Anfang bis dorthin.
  function along(route, [x, y]) {
    const length = route.getTotalLength();
    let best = [Infinity, 0];
    for (let at = 0; at <= length; at += length / 400) {
      const p = route.getPointAtLength(at);
      const far = Math.hypot(p.x - x, p.y - y);
      if (far < best[0]) best = [far, at];
    }
    return best[1];
  }
  function walk({ route, trace, walker, pose, shadow, piece, from, to, onStep, onArrive }) {
    const { stride, time, move, turns } = GAITS[piece];
    const length = route.getTotalLength();
    const [start, end] = [along(route, from), along(route, to)];
    const steps = Math.max(2, Math.round(Math.abs(end - start) / stride));
    const total = Math.min(steps * time, 3400);
    const foot = [to[0], to[1] - 22]; // hier steht die Figur, wenn sie angekommen ist
    const put = (part) => {
      const step = Math.min(steps - 1, Math.floor(part * steps));
      const u = part * steps - step;
      const here = route.getPointAtLength(start + (end - start) * Math.min(1, (step + 0.5) / steps));
      const way = route.getPointAtLength(start + (end - start) * Math.min(1, (step + 0.5) / steps) + 4).x >= here.x ? 1 : -1; // nach rechts oder links
      const { go, up, tilt = 0, tall = 1, aside = 0 } = move(u, step % 2 ? -1 : 1, way);
      const at = start + (end - start) * ((step + go) / steps);
      const p = route.getPointAtLength(at);
      // Von der Station herunter auf den Weg und am Ende wieder hinauf
      const down = 19 * smooth(Math.min(1, part * 7, (1 - part) * 7));
      walker.setAttribute("transform", `translate(${p.x - to[0] + aside} ${p.y - to[1] + down})`);
      pose.setAttribute("transform", `translate(${foot[0]} ${foot[1] - up}) rotate(${tilt}) scale(${(2 - tall) * (turns && way > 0 ? -1 : 1)} ${tall}) translate(${-foot[0]} ${-foot[1]})`);
      shadow.setAttribute("transform", `translate(${foot[0]} ${foot[1]}) scale(${1 - Math.min(0.45, up / 60)}) translate(${-foot[0]} ${-foot[1]})`);
      trace.setAttribute("stroke-dasharray", `0 ${start} ${Math.max(0.01, at - start)} ${length}`);
    };
    put(0);
    let begin = null, done = 0;
    requestAnimationFrame(function frame(now) {
      if (!walker.isConnected) return;
      begin ??= now + 800; // erst die geschaffte Station leuchten lassen
      const part = Math.min(1, Math.max(0, (now - begin) / total));
      put(part);
      if (Math.floor(part * steps) > done) { done = Math.floor(part * steps); if (part < 1) onStep(); }
      if (part < 1) { requestAnimationFrame(frame); return; }
      animate(trace, [{ opacity: 1 }, { opacity: 0 }], { duration: 900, easing: "ease-out", fill: "forwards" });
      onArrive();
    });
  }

  // ---------- Hochzählen und füllen ----------
  // Ruft put(0 bis 1) bei jedem Bild auf, am Anfang schnell und zum Ende sanft. Hört auf, wenn put false liefert.
  function grow(time, put, delay = 0) {
    if (!on()) { put(1); return; }
    let begin = null;
    requestAnimationFrame(function frame(now) {
      begin ??= now + delay;
      const u = Math.min(1, Math.max(0, (now - begin) / time));
      if (put(1 - (1 - u) ** 3) !== false && u < 1) requestAnimationFrame(frame);
    });
  }

  // ---------- Ein ganzer Ort ist geschafft ----------
  // Feuerwerk: Raketen steigen auf und platzen. places = Punkte auf der Leinwand
  function fireworks(canvas, places) {
    if (!on()) return;
    const scale = Math.min(devicePixelRatio || 1, 2);
    const [width, height] = [canvas.clientWidth, canvas.clientHeight];
    canvas.width = width * scale;
    canvas.height = height * scale;
    const pen = canvas.getContext("2d");
    pen.lineCap = "round";
    const RISE = 520, LIFE = 1250;
    const rockets = places.map(([x, y], i) => ({
      x, y, from: y + 190, starts: i * 330 + (i % 2) * 90, color: COLORS[i % COLORS.length],
      sparks: Array.from({ length: 26 }, (_, n) => { const angle = (n / 26) * PI * 2 + Math.random() * 0.2; return [Math.cos(angle), sin(angle), (n % 2 ? 78 : 48) + Math.random() * 18]; }),
    }));
    const end = rockets.at(-1).starts + RISE + LIFE;
    const run = (canvas.run = {});
    let begin = null;
    requestAnimationFrame(function frame(now) {
      if (canvas.run !== run || !canvas.isConnected) return;
      begin ??= now;
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      pen.clearRect(0, 0, width, height);
      const time = now - begin;
      if (time > end || canvas.closest("[hidden]")) return;
      for (const { x, y, from, starts, color, sparks } of rockets) {
        const t = time - starts;
        if (t < 0 || t > RISE + LIFE) continue;
        pen.strokeStyle = color;
        if (t < RISE) { // die Rakete mit kurzem Schweif
          const u = 1 - (1 - t / RISE) ** 2, high = from + (y - from) * u;
          pen.globalAlpha = 0.8;
          pen.lineWidth = 3;
          pen.beginPath(); pen.moveTo(x, high + 16 * (1 - u) + 3); pen.lineTo(x, high); pen.stroke();
          continue;
        }
        const u = (t - RISE) / LIFE, out = 1 - (1 - u) ** 3, tail = 1 - (1 - Math.max(0, u - 0.1)) ** 3;
        pen.globalAlpha = Math.min(1, (1 - u) * 1.8);
        pen.lineWidth = 4 * (1 - u * 0.6);
        for (const [dx, dy, far] of sparks) {
          pen.strokeStyle = far > 70 ? color : "#ffc53d";
          pen.beginPath();
          pen.moveTo(x + dx * far * tail, y + dy * far * tail + 34 * Math.max(0, u - 0.1) ** 2);
          pen.lineTo(x + dx * far * out, y + dy * far * out + 34 * u * u);
          pen.stroke();
        }
      }
      requestAnimationFrame(frame);
    });
  }
  const stopFireworks = (canvas) => { canvas.run = null; canvas.width = 0; };

  // ---------- Am Brett ----------
  const offer = (body) => animate(body, [{ transform: "none" }, { transform: "translateY(-6%) scale(1.1)" }, { transform: "none" }], { duration: 620, delay: 450, iterations: 2, easing: "ease-in-out" });
  // Schach: Der König zuckt kurz zusammen, sobald der Angreifer steht.
  const flinch = (body, delay) => animate(body, [
    { transform: "none" }, { transform: "scale(1.07, .88)", offset: 0.16 }, { transform: "translateX(-7%) rotate(-7deg)", offset: 0.36 },
    { transform: "translateX(6%) rotate(6deg)", offset: 0.56 }, { transform: "translateX(-3%) rotate(-3deg)", offset: 0.76 }, { transform: "none" },
  ], { duration: 460, delay, easing: "ease-out" });
  // Neuer Rang: Die alte Figur dreht sich weg, die neue springt heraus.
  function morph(old, fresh) {
    animate(old, [{ transform: "none", opacity: 1 }, { transform: "translateY(-10%) scale(1.08, 1.04)", opacity: 1, offset: 0.4 }, { transform: "scaleX(0) scaleY(1.12)", opacity: 1 }], { duration: 380, easing: "ease-in", fill: "forwards" });
    animate(fresh, [{ transform: "scaleX(0) scaleY(1.12)" }, { transform: "scale(1.22)", offset: 0.4 }, { transform: "scale(.94, 1.03)", offset: 0.7 }, { transform: "none" }], { duration: 620, delay: 380, easing: "ease-out", fill: "backwards" });
  }

  // ---------- Level geschafft ----------
  // Die Figuren auf dem Brett hüpfen der Reihe nach, wie eine Welle. Liefert die Dauer.
  function cheer(pieces, [x, y]) {
    if (!on()) return 0;
    let longest = 0;
    for (const piece of pieces) {
      const body = piece.firstElementChild;
      if (!body || piece.classList.contains("hurt")) continue;
      const box = piece.getBoundingClientRect();
      const delay = (Math.hypot(box.x - x, box.y - y) / box.width) * 38;
      longest = Math.max(longest, delay);
      animate(body, [{ transform: "none", easing: "ease-out" }, { transform: "translateY(-15%) scale(1.04, 1.05)", offset: 0.4, easing: "ease-in" }, { transform: "scale(1.04, .95)", offset: 0.76 }, { transform: "none" }], { duration: 340, delay });
    }
    return pieces.length ? longest + 300 : 0;
  }
  // Der Inhalt eines Fensters kommt nacheinander herein.
  const cascade = (elements, first) => elements.forEach((element, i) => animate(element, [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: first + i * 55, easing: "cubic-bezier(.2, .8, .2, 1)", fill: "backwards" }));

  return { on, animate, BOUNCE, glide, fly, topple, vanish, appear, burst, wave, crown, CROWN_LANDS, confetti, grow, along, fireworks, stopFireworks, flinch, offer, morph, hop, HOP_LANDS, walk, gesture, ripple, cheer, cascade };
})();
