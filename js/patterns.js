// Findet Muster in den eigenen Partien: Welche Fehler passieren oft, wann, und was hilft dagegen?
// Bekommt ausgewertete Partien (summary aus review.js) und behauptet nur, was die Zahlen hergeben.
const Patterns = (() => {
  const ENOUGH = 3;   // ab so vielen ausgewerteten Partien gibt es Muster
  const RECENT = 20;  // nur die letzten zählen, denn man wird ja besser
  // Zum Vergleich: grobe Fehler pro Partie bei nachgeahmten Spielern (tools/strength/README.md)
  const TYPICAL = [{ elo: 600, mistakes: 3.5 }, { elo: 900, mistakes: 2.9 }];

  const KINDS = {
    loose: { name: "Figur ungeschützt", text: "Meist steht eine deiner Figuren ungeschützt.", to: "wert-4", help: "Was droht hier?" },
    danger: { name: "Gefahr übersehen", text: "Meist übersiehst du eine Drohung gegen deinen König oder zwei Figuren.", to: "start-6", help: "Schnelle Angriffe" },
    missed: { name: "Gewinn übersehen", text: "Meist lässt du etwas liegen, das du gewinnen könntest.", to: "wert-1", help: "Umsonst!" },
    mate: { name: "Matt übersehen", text: "Meist übersiehst du dein eigenes Matt.", to: "matt-1", help: "Der Matt-Blick" },
    stalemate: { name: "Patt", text: "Meist wird es Patt.", to: "matt-2", help: "Matt oder Patt?" },
    plan: { name: "Kein guter Plan", text: "Meist fehlt dir in ruhigen Stellungen ein guter Plan.", to: "mitte-1", help: "Die faulste Figur" },
  };
  const PHASES = { start: "Eröffnung", middle: "Mittelspiel", end: "Endspiel" };
  const WHERE = { start: "in der Eröffnung", middle: "im Mittelspiel", end: "im Endspiel" };
  const PIECES = { p: "Bauern", n: "Springer", b: "Läufer", r: "Türme", q: "die Dame" };

  const number = (x) => x.toFixed(1).replace(".", ",");
  function count(list) {
    const found = {};
    for (const key of list) if (key) found[key] = (found[key] || 0) + 1;
    return Object.entries(found).sort((a, b) => b[1] - a[1]);
  }
  const rate = (games) => games.reduce((sum, g) => sum + g.summary.mistakes.length, 0) / games.length;

  // Ergebnis: { missing } oder { games, cards: [{ title, text, bars, to, help }] }
  function find(all) {
    const games = all.filter((g) => g.summary && !g.summary.broken && g.moves >= 5).slice(-RECENT);
    if (games.length < ENOUGH) return { missing: ENOUGH - games.length, cards: [] };
    const mistakes = games.flatMap((g) => g.summary.mistakes);
    const cards = [];

    // Wie viele Fehler, und werden es weniger?
    const half = Math.min(5, Math.floor(games.length / 2));
    const now = rate(games.slice(-half)), before = rate(games.slice(-2 * half, -half));
    const trend = games.length >= 6 && Math.abs(now - before) >= 0.5 ? ` Zuletzt ${now < before ? "weniger" : "mehr"}: ${number(before)} → ${number(now)}.` : "";
    cards.push({ title: `${number(rate(games))} grobe Fehler pro Partie`, text: `Typisch sind ${TYPICAL.map((t) => `${number(t.mistakes)} mit ${t.elo} Elo`).join(" und ")}.${trend}` });

    if (mistakes.length >= 4) {
      const kinds = count(mistakes.map((m) => m.kind));
      const [kind, times] = kinds[0];
      const clear = times > (kinds[1]?.[1] || 0);
      const lost = kind === "loose" && count(mistakes.map((m) => m.piece))[0];
      cards.push({
        title: "Deine häufigsten Fehler",
        text: clear ? KINDS[kind].text + (lost && lost[1] >= 3 ? ` Am öftesten trifft es ${PIECES[lost[0]]}.` : "") : "Noch sticht kein Fehler klar heraus.",
        bars: kinds.slice(0, 3).map(([k, n]) => ({ name: KINDS[k].name, count: n, share: n / mistakes.length })),
        ...(clear ? { to: KINDS[kind].to, help: KINDS[kind].help } : {}),
      });
      const phases = Object.keys(PHASES).map((id) => ({ id, name: PHASES[id], count: mistakes.filter((m) => m.phase === id).length }));
      const most = [...phases].sort((a, b) => b.count - a.count);
      cards.push({
        title: "Wann sie passieren",
        text: most[0].count > most[1].count ? `Am häufigsten ${WHERE[most[0].id]}. Nimm dir dort mehr Zeit.` : "Ziemlich gleich verteilt.",
        bars: phases.map((p) => ({ ...p, share: p.count / mistakes.length })),
      });
    }

    const free = games.filter((g) => g.free);
    const leads = free.filter((g) => g.summary.lead);
    const wasted = leads.filter((g) => g.result !== "won");
    if (leads.length >= 2) {
      cards.push({
        title: "Gewonnene Partien gewinnen",
        text: `In ${leads.length} Partien standest du klar auf Gewinn, ${wasted.length === 0 ? "und du hast alle gewonnen. Stark!" : `${leads.length - wasted.length} davon hast du gewonnen.`}`,
        ...(wasted.length ? { to: "matt-7", help: "Mach den Sack zu" } : {}),
      });
    }

    const points = (side) => { const list = free.filter((g) => g.side === side); return { n: list.length, share: list.reduce((s, g) => s + { won: 1, draw: 0.5, lost: 0 }[g.result], 0) / list.length }; };
    const [white, black] = [points("w"), points("b")];
    if (white.n >= 3 && black.n >= 3 && Math.abs(white.share - black.share) >= 0.25) {
      const weak = white.share < black.share;
      cards.push({ title: "Weiß oder Schwarz?", text: `Mit ${weak ? "Schwarz" : "Weiß"} holst du mehr Punkte (${Math.round(Math.max(white.share, black.share) * 100)} % statt ${Math.round(Math.min(white.share, black.share) * 100)} %).`, ...(weak ? { to: "start-2", help: "Italienisch" } : { to: "start-5", help: "Schwarz gegen e4" }) });
    }
    return { games: games.length, cards };
  }

  return { find };
})();

if (typeof module !== "undefined") module.exports = Patterns;
