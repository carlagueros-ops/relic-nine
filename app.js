/* The parts only the phone app needs. In a normal browser this does nothing but report that the game started. */
(function () {
  const cap = window.Capacitor, native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const App = native && cap.Plugins && cap.Plugins.App;
  // The updater goes back to the last version that worked if this never becomes true.
  const t = setInterval(() => { const g = window.__game; if (g && g.G && g.mode) { window.appReady = true; clearInterval(t); } }, 100);
  if (!native) return;
  // Phone's Back button: pause while playing, back out of menus, leave from the title screen
  if (App) App.addListener("backButton", () => {
    const g = window.__game; if (!g) return;
    if (g.pad && g.pad.on && performance.now() - g.pad.at < 400) return; // a controller button, not the phone's Back
    if (g.mode === "play") return g.pause();
    if (g.mode === "title") return App.exitApp();
    if (g.mode === "map" || g.mode === "pause") return g.resume();
    const b = [...document.querySelectorAll("#modal:not([hidden]) button")].filter(b => /^(Back|Not now|Not yet|Leave|Leave it here|Resume|Close)$/.test(b.textContent.trim())).pop();
    if (b) b.click();
  });
  // No sound from a game you cannot see
  document.addEventListener("visibilitychange", () => { const g = window.__game; if (g) g.sound(!document.hidden); });
})();
