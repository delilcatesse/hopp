// Alle Klänge. Figuren klingen nach echtem Holz (js/wood.js), Erfolge nach einem Marimba-Klang,
// der im Browser entsteht und dazu passt. Es werden keine Dateien geladen.
const Sound = (() => {
  let audio = null;
  let out = null;       // hier läuft alles zusammen
  const wood = {};      // fertig ausgepackte Aufnahmen
  const lastTaken = {}; // damit nie zweimal dieselbe Aufnahme hintereinander kommt

  function start() {
    if (!audio) {
      audio = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: "interactive" });
      // Fängt nur Spitzen ab, wenn vieles zugleich klingt. Die Voreinstellung drückt den knackigen Anschlag weg.
      out = new DynamicsCompressorNode(audio, { threshold: -5, knee: 3, ratio: 14, attack: 0.001, release: 0.06 });
      out.connect(audio.destination);
      for (const kind of ["light", "medium", "heavy"]) wood[kind] = WOOD[kind].map(unpack);
    }
    if (audio.state !== "running") audio.resume();
  }
  function unpack(text) {
    const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
    const buffer = audio.createBuffer(1, bytes.length, WOOD.rate);
    const data = buffer.getChannelData(0);
    bytes.forEach((byte, i) => { const y = (byte - 128) / 127; data[i] = (Math.sign(y) * (256 ** Math.abs(y) - 1)) / 255; });
    return buffer;
  }
  // iPhones erlauben Töne erst nach einer Berührung. So ist beim ersten Zug schon alles bereit.
  const wake = () => { if (Settings.on("sound")) try { start(); } catch { /* ohne Ton */ } };
  for (const event of ["pointerup", "keydown"]) window.addEventListener(event, wake, { capture: true, passive: true });

  function knock(kind, at, volume, pitch = 1) {
    let n = Math.floor(Math.random() * wood[kind].length);
    if (n === lastTaken[kind]) n = (n + 1) % wood[kind].length;
    lastTaken[kind] = n;
    const source = audio.createBufferSource();
    const gain = audio.createGain();
    source.buffer = wood[kind][n];
    source.playbackRate.value = pitch * (0.97 + Math.random() * 0.06);
    gain.gain.value = volume * (0.9 + Math.random() * 0.15);
    source.connect(gain).connect(out);
    source.start(at);
  }

  // Ein Klangstab: Grundton, dazu der typische helle Oberton zwei Oktaven höher und ein weicher Anschlag
  function bar(pitch, at, volume = 0.2, length = 0.55) {
    for (const [times, part, share] of [[1, 1, 1], [3.93, 0.22, 0.28], [9.2, 0.07, 0.1]]) {
      const tone = audio.createOscillator();
      const gain = audio.createGain();
      tone.frequency.value = pitch * times;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.linearRampToValueAtTime(volume * part, at + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length * share);
      tone.connect(gain).connect(out);
      tone.start(at);
      tone.stop(at + length * share + 0.02);
    }
  }
  const tune = (at, ...notes) => { for (const [pitch, delay, volume, length] of notes) bar(pitch, at + delay, volume, length); };

  // Leichte Figuren klingen heller, schwere tiefer.
  const WEIGHT = { p: 1.14, n: 1.04, b: 1.02, r: 0.93, q: 0.9, k: 0.86 };
  const CROWNS = [[523], [659], [784, 1047]]; // C, E, G: zusammen ein Dreiklang

  const PLAY = {
    move: (at, piece) => knock("light", at, 0.75, WEIGHT[piece]),
    hit: (at, piece) => { knock("medium", at, 0.85, WEIGHT[piece]); knock("light", at + 0.045, 0.35, 1.25); },
    castle: (at) => { knock("light", at, 0.75, 0.88); knock("light", at + 0.11, 0.65, 0.96); },
    back: (at) => knock("light", at, 0.32, 0.82),
    check: (at) => tune(at + 0.03, [392, 0, 0.16, 0.3], [523, 0.09, 0.16, 0.35]),
    mate: (at) => { knock("heavy", at, 1, 0.95); knock("medium", at + 0.36, 0.6, 0.85); knock("light", at + 0.47, 0.3, 0.8); tune(at + 0.05, [262, 0, 0.13, 0.9], [392, 0.06, 0.12, 0.9], [523, 0.12, 0.12, 1]); },
    star: (at) => tune(at + 0.07, [784, 0, 0.18, 0.35], [1175, 0.08, 0.18, 0.5]),
    oops: (at) => tune(at + 0.1, [294, 0, 0.15, 0.4], [247, 0.15, 0.15, 0.6]),
    no: (at) => { knock("light", at, 0.4, 0.62); knock("light", at + 0.08, 0.28, 0.58); },
    step: (at) => knock("light", at, 0.3, 1.3),
    crown: (at, n) => { knock("light", at, 0.4, 1.2); for (const pitch of CROWNS[n]) bar(pitch, at, 0.19, 0.8); },
    rank: (at) => tune(at, [523, 0, 0.16], [659, 0.1, 0.16], [784, 0.2, 0.16], [1047, 0.32, 0.2, 1.1], [1319, 0.32, 0.1, 1.1]),
  };
  // Vibration in Millisekunden: an, Pause, an ... (iPhones erlauben das Webseiten nicht)
  const SHAKES = { move: 12, castle: 12, hit: 28, star: 20, oops: [35, 50, 35], no: 18, mate: [40, 60, 90], crown: 15, step: 6 };

  // Alles klingt erst, wenn die Figur auf dem Brett aufsetzt. detail = Figur oder Nummer der Krone
  function play(name, detail) {
    const delay = Stage.landing();
    if (Settings.on("vibration") && SHAKES[name]) setTimeout(() => navigator.vibrate?.(SHAKES[name]), delay);
    if (!Settings.on("sound")) return;
    try {
      start();
      PLAY[name](audio.currentTime + 0.005 + delay / 1000, detail);
    } catch { /* Ohne Ton läuft das Spiel einfach weiter. */ }
  }

  return { play };
})();
