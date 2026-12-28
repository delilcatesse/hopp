// Alle Symbole der Oberfläche, selbst gezeichnet auf einer Fläche von 24 x 24.
// FILLED sind gefüllt (Leiste und bunte Kacheln), LINES bestehen aus Strichen (Knöpfe).
const Icons = (() => {
  const FILLED = {
    two: '<circle cx="8.300" cy="8" r="3.600"/><path d="M1.500 19.500c0-4 3-6.300 6.800-6.300s6.800 2.300 6.800 6.300z"/><path d="M14.200 11.300a3.600 3.600 0 1 0-.6-6.700 5.600 5.600 0 0 1 .6 6.700zM17 19.500h5.500c0-3.800-2.600-6.100-6.300-6.300a8 8 0 0 1 .8 6.300z"/>',
    puzzle: '<path d="M4 8.500h4.300a2.300 2.300 0 1 1 4.400 0H17v4.300a2.300 2.300 0 1 1 0 4.400V21H4z"/>',
    rook: '<path d="M6 3h3v2.500h1.700V3h2.600v2.500H15V3h3v5.500l-2 1.700v5.300l2 2.500H6l2-2.500v-5.300L6 8.500zM5 19h14v2.500H5z"/>',
    again: '<path d="M12 4a8 8 0 1 1-7.700 5.800" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round"/><path d="M2.500 5.500l1.300 5.700 5.300-2.300z"/><path d="M12 8v4.500l3 1.800" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round"/>',
    flag: '<path d="M5 2.500h2.200v19H5zM7.200 4c4-1.800 7.200 1.800 12 .2v9.300c-4.800 1.600-8-2-12-.2z"/>',
    bulb: '<path d="M12 2.500a6.700 6.700 0 0 0-4 12c.8.700 1 1.300 1 2.500h6c0-1.200.2-1.800 1-2.500a6.700 6.700 0 0 0-4-12zM9.300 18.300h5.400v1.300a2.700 2.700 0 0 1-5.400 0z"/>',
    sound: '<path d="M3 9h3.500L12 4.500v15L6.500 15H3z"/><path d="M15 9q2.400 3 0 6M18 6.500q5 5.500 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    dots: '<circle cx="6" cy="6" r="2.700"/><circle cx="18" cy="6" r="2.700"/><circle cx="6" cy="18" r="2.700"/><circle cx="18" cy="18" r="2.700"/><circle cx="12" cy="12" r="3.400"/>',
    arrow: '<path d="M4 13.700v-3.400h8.500V5.500L20.500 12l-8 6.500v-4.800z"/>',
    letters: '<path d="M3 17L7.300 6h2.500L14 17h-2.600l-.8-2.300H6.400L5.600 17zM7.100 12.600h2.800L8.500 8.500z"/><path d="M18.700 17V9l-2.500 1.500V8L19 6h2v11z"/>',
    shield: '<path d="M12 2.500l8 2.800v6c0 5-3.300 8.500-8 10.200-4.700-1.700-8-5.200-8-10.200v-6z"/>',
    ask: '<path d="M12 2.800a9.200 9.200 0 1 0 0 18.400 9.200 9.200 0 0 0 0-18.400zm0 14.900a1.300 1.300 0 1 1 0-2.600 1.300 1.300 0 0 1 0 2.600zm1.200-4.300h-2.300c0-2.700 2.300-2.700 2.300-4.300 0-.8-.5-1.200-1.300-1.200s-1.400.5-1.400 1.500H8.200c0-2.200 1.500-3.700 3.800-3.700 2.200 0 3.700 1.200 3.700 3.200 0 2.500-2.500 2.600-2.500 4.500z" fill-rule="evenodd"/>',
    bolt: '<path d="M13.500 2L5 13.500h5.500L9.500 22 19 10h-6z"/>',
    trophy: '<path d="M7 3h10v2h3.500c0 4-1.500 6.500-4.200 7-.8 1.500-1.800 2.300-3.100 2.700V18H16v2.500H8V18h2.800v-3.300C9.500 14.300 8.500 13.500 7.700 12 5 11.500 3.500 9 3.500 5H7z"/>',
    home: '<path d="M12 3l9.500 8h-2.700v9.500h-5V14h-3.600v6.500h-5V11H2.500z"/>',
    spark: '<path d="M12 2l2.300 7.700L22 12l-7.700 2.300L12 22l-2.300-7.700L2 12l7.700-2.300z"/>',
    crown: '<path d="M3 7l5 4 4-7 4 7 5-4-1.800 11H4.800zM5 19.500h14V22H5z"/>',
    compass: '<path fill-rule="evenodd" d="M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zm5 4.500l-3.200 6.800L7 17l3.200-6.800z"/>',
    grid: '<path d="M3 3h8v8H3zM13 13h8v8h-8z"/><path d="M13 3h8v8h-8zM3 13h8v8H3z" opacity=".45"/>',
    king: '<path d="M10.900 2h2.200v2h2v2.100h-2V8h-2.200V6.100h-2V4h2zM12 10c1.300-1.700 6.300-1.700 6.300 1.700 0 2-1.500 3.300-2.300 5.300H8c-.8-2-2.300-3.300-2.300-5.300C5.700 8.300 10.700 8.300 12 10zM6.500 18.500h11V22h-11z"/>',
    person: '<circle cx="12" cy="7.800" r="4.600"/><path d="M3.500 21c.3-5 3.700-7.200 8.500-7.200s8.200 2.200 8.500 7.200z"/>',
    book: '<path fill-rule="evenodd" d="M6.500 2.500H19v15.500H7a1.500 1.500 0 0 0 0 1.800h12v1.700H6.500A3 3 0 0 1 4 18.500v-13a3 3 0 0 1 2.500-3zM8.500 6.500v2h7v-2z"/>',
    tap: '<path d="M9 3.200a1.700 1.700 0 0 1 3.400 0V10l4.600 1.100c1.300.3 2 1.300 1.800 2.600l-.8 5.300c-.2 1.500-1.300 2.500-2.800 2.500h-3.400c-1 0-1.900-.5-2.500-1.300L5 14.800c-.6-.9-.4-1.900.4-2.400.7-.5 1.600-.4 2.300.2L9 13.700z"/>',
    lock: '<path fill-rule="evenodd" d="M7 10V7.500a5 5 0 0 1 10 0V10h1.500v11h-13V10zm2.200 0h5.600V7.500a2.800 2.800 0 0 0-5.600 0z"/>',
    chart: '<path d="M3 13h4.500v8H3zM9.800 8h4.500v13H9.800zM16.500 3H21v18h-4.500z"/>',
    half: '<path fill-rule="evenodd" d="M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zm0 2.300v14.400a7.200 7.200 0 0 1 0-14.400z"/>',
    buzz: '<rect x="8" y="3" width="8" height="18" rx="2"/><path d="M4.500 8v8M19.500 8v8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  };
  const LINES = {
    list: '<path d="M9 6.500h11M9 12h11M9 17.500h11M4.500 6.500h.01M4.500 12h.01M4.500 17.500h.01"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    chev: '<path d="M9 5l7 7-7 7"/>',
    share: '<path d="M12 15V3.500M8 7l4-3.800L16 7M7.500 10.500H6v10h12v-10h-1.500"/>',
    info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11.200v5M12 7.800h.01"/>',
    check: '<path d="M5.500 12.500l4.200 4.200L18.500 8"/>',
    undo: '<path d="M8.500 5L4 9.500 8.500 14M4.500 9.500H14a5.500 5.500 0 0 1 0 11H9"/>',
    redo: '<path d="M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3.500v4.200h-4.200"/>',
    gear: '<path d="M10.300 3h3.400l.6 2.500 1.900 1.100 2.500-.7 1.700 2.900-1.800 1.800v2.200l1.800 1.800-1.700 2.900-2.500-.7-1.900 1.100-.6 2.500h-3.400l-.6-2.500-1.900-1.100-2.500.7-1.700-2.900 1.800-1.800v-2.200L3.600 8.800l1.700-2.900 2.500.7 1.900-1.100z"/><circle cx="12" cy="11.900" r="2.900"/>',
  };
  const fill = (name) => `<svg class="fill" viewBox="0 0 24 24" aria-hidden="true">${FILLED[name]}</svg>`;
  const line = (name) => `<svg class="line" viewBox="0 0 24 24" aria-hidden="true">${LINES[name]}</svg>`;
  const chev = line("chev").replace("line", "line chev");

  // Bunte Kachel wie in den Einstellungen am Handy. inside: Name eines Symbols oder fertiges SVG.
  // Farben (css/style.css): gray, blue, green, orange, red, purple, teal, indigo, black
  // Knurr und die Begleiter sind keine Symbole, sie haben ein Gesicht (faces.js).
  const person = (who, mood) => `<span class="tile face-tile">${Faces.face(who, mood)}</span>`;
  const tile = (color, inside) => (color === "knurr" ? person(["knurr", "b"], inside) : `<span class="tile ${color}">${FILLED[inside] ? fill(inside) : inside}</span>`);

  // Wer spricht gerade? Eine Welt hat tile: [Farbe, Symbol], ihr Begleiter steht als Figur darauf.
  // Liefert [Figur, Farbe] oder null, wenn dort nur ein Symbol steht (zum Beispiel die Tagesrunde).
  const whoIs = ({ guide: [color, piece, isKnurr], tile: [shade] = [], levels = [] }) => (isKnurr ? ["knurr", color] : levels.length > 1 ? [piece, shade] : null);
  function speaker(world) {
    const who = whoIs(world);
    return who ? person(who) : tile(...world.tile);
  }

  // Feste Symbole im HTML: <i data-icon="gear"></i> oder data-fill="rook"
  for (const place of document.querySelectorAll("[data-icon]")) place.outerHTML = line(place.dataset.icon);
  for (const place of document.querySelectorAll("[data-fill]")) place.outerHTML = fill(place.dataset.fill);

  return { fill, line, chev, tile, person, whoIs, speaker };
})();
