// Hell oder Dunkel. Läuft als Erstes, damit beim Start nichts aufblitzt.
// "auto" richtet sich nach dem Gerät, "light" und "dark" sind fest gewählt (Einstellungen).
const Theme = (() => {
  const root = document.documentElement;
  const system = matchMedia("(prefers-color-scheme: dark)");
  let choice = "auto";
  try { choice = JSON.parse(localStorage.getItem("schach-abenteuer-einstellungen"))?.look || "auto"; } catch { /* noch nichts gewählt */ }

  const listeners = [];
  function apply() {
    const before = root.dataset.mode;
    // Eine Seite, die die App einbettet, kann ihr Aussehen mit data-theme vorgeben.
    const device = root.dataset.theme || (system.matches ? "dark" : "light");
    root.dataset.mode = choice === "auto" ? device : choice;
    document.querySelector('meta[name="theme-color"]').content = root.dataset.mode === "dark" ? "#263547" : "#f0f4f9";
    if (before && before !== root.dataset.mode) for (const listener of listeners) listener();
  }
  system.addEventListener("change", apply);
  new MutationObserver(apply).observe(root, { attributeFilter: ["data-theme"] });
  apply();
  return { mode: () => root.dataset.mode, set(next) { choice = next; apply(); }, onChange: (listener) => listeners.push(listener) };
})();
