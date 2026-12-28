// Auf den Home-Bildschirm legen, und was mit dem Spielstand passiert.
// Nur im normalen Browser: in der Claude-App, als lokale Datei oder wenn die App schon installiert ist, bleibt alles weg.
const Install = (() => {
  const KEY = "schach-abenteuer-hinweis";
  const standalone = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const possible = () => location.protocol.startsWith("http") && window.self === window.top && !standalone();
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const touch = matchMedia("(pointer: coarse)").matches;
  let ready = null; // Chrome und Edge melden sich, wenn sie selbst installieren können

  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ready = e; });

  const step = (n, text) => `<li><i class="number">${n}</i><span>${text}</span></li>`;
  function show() {
    const steps = apple ? [`Tippe auf „Teilen“ ${Icons.line("share")}. Siehst du es nicht, steckt es hinter den drei Punkten.`, "Wähle „Zum Home-Bildschirm“.", "Öffne die App ab jetzt über das neue Symbol."]
      : ["Öffne das Menü des Browsers.", "Wähle „App installieren“ oder „Zum Startbildschirm“.", "Öffne die App ab jetzt über das neue Symbol."];
    $("install-steps").innerHTML = ready ? "" : steps.map((text, i) => step(i + 1, text)).join("");
    $("install-steps").hidden = Boolean(ready);
    $("install-go").hidden = !ready;
    $("install-close").textContent = Progress.isNew() ? "Lieber hier im Browser spielen" : "Schließen";
    $("install-more").textContent = Progress.isNew() ? "So bleibt dein Fortschritt sicher gespeichert, und die App geht auch ohne Internet. Mach das am besten gleich."
      : apple ? "So bleibt dein Fortschritt sicher gespeichert. Achtung: Die App dort beginnt mit einem leeren Stand. Kopiere vorher deinen Fortschritt im Profil unter „Fortschritt sichern oder laden“."
        : "So bleibt dein Fortschritt sicher gespeichert, und die App geht auch ohne Internet.";
    $("install").showModal();
  }
  $("install-go").addEventListener("click", async () => {
    const asking = ready;
    ready = null; // geht nur einmal
    asking.prompt();
    await asking.userChoice;
  });

  // Beim allerersten Besuch auf dem Handy, bevor jemand etwas spielt, das dann woanders fehlt
  function greet() {
    if (!possible() || !touch || !Progress.isNew()) return;
    try { if (localStorage.getItem(KEY)) return; localStorage.setItem(KEY, "1"); } catch { return; }
    show();
  }

  function rows() {
    $("install-row").parentElement.hidden = !possible();
    $("about-host").hidden = !location.hostname.endsWith("github.io");
  }
  $("install-row").addEventListener("click", show);
  $("about-row").addEventListener("click", () => $("about").showModal());
  window.addEventListener("hashchange", () => { for (const id of ["install", "about"]) if ($(id).open) $(id).close(); });
  rows();
  // Bittet den Browser, den Spielstand nicht von selbst zu löschen, wenn der Platz knapp wird
  if (possible() || standalone()) navigator.storage?.persist?.().catch(() => {});

  return { greet };
})();
