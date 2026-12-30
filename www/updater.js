/* Self-update, the same way Bulk Mania does it.
   Each time the app opens it looks on GitHub for a newer version of these pages,
   downloads it, checks every file against its fingerprint, then switches to it.
   A version that fails to start is rolled back and skipped. Runs only in the Android app. */
(function () {
  const FEED = "https://raw.githubusercontent.com/carlagueros-ops/relic-nine/app-pages/";
  const APK_PAGE = "https://github.com/carlagueros-ops/relic-nine/releases/tag/latest";
  const DIR = "DATA";
  const cap = window.Capacitor, P = (cap && cap.Plugins) || {};
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform() && P.Filesystem && P.WebView);
  const V = +window.APP_VERSION || 0;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const del = k => { try { localStorage.removeItem(k); } catch (e) {} };
  const read = (k, d) => { try { const v = JSON.parse(get(k)); return v == null ? d : v; } catch (e) { return d; } };
  const bad = () => read("upd:bad", []);
  const markBad = v => { const b = bad(); if (!b.includes(v)) { b.push(v); set("upd:bad", JSON.stringify(b.slice(-20))); } };
  let busy = false;

  /* Small message bar at the bottom, with an optional button */
  function toast(text, label, fn, ms) {
    let t = document.getElementById("upd");
    if (!t) { t = document.createElement("div"); t.id = "upd"; t.setAttribute("role", "status"); document.body.append(t); }
    t.textContent = "";
    const s = document.createElement("span"); s.textContent = text; t.append(s);
    if (label) { const b = document.createElement("button"); b.type = "button"; b.textContent = label; b.onclick = () => { t.hidden = true; fn(); }; t.append(b); }
    t.hidden = false;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { t.hidden = true; }, ms || 4000);
  }
  document.addEventListener("click", e => { if (e.target.closest("#startB,#contB")) { const t = document.getElementById("upd"); if (t) t.hidden = true; } });
  function status(note) {
    const e = document.getElementById("verText");
    if (!e) return;
    const at = +get("upd:checked");
    e.textContent = "App version " + (V || "preview") + "." + (note ? " " + note : at ? " Checked for updates " + new Date(at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) + "." : "");
    const b = document.getElementById("verCheck");
    if (b) { b.hidden = !native; b.onclick = () => check(true); }
  }
  window.appToast = toast;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function waitReady(ms) {
    for (let t = 0; t < ms; t += 200) { if (window.appReady) return true; await sleep(200); }
    return !!window.appReady;
  }
  async function exists(dir) {
    try { await P.Filesystem.stat({ path: dir, directory: DIR }); return true; } catch (e) { return false; }
  }
  async function sha256(buf) {
    const h = await crypto.subtle.digest("SHA-256", buf);
    return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, "0")).join("");
  }
  function b64(buf) {
    const a = new Uint8Array(buf); let s = "";
    for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000));
    return btoa(s);
  }
  /* Delete downloaded versions that are no longer needed */
  async function cleanup() {
    try {
      const keep = new Set([String(V)]);
      const ready = read("upd:ready", null); if (ready) keep.add(String(ready.v));
      const { files } = await P.Filesystem.readdir({ path: "www", directory: DIR });
      for (const f of files || []) {
        const name = typeof f === "string" ? f : f.name;
        if (!keep.has(name)) await P.Filesystem.rmdir({ path: "www/" + name, directory: DIR, recursive: true }).catch(() => {});
      }
    } catch (e) {}
  }
  /* Switch to a downloaded version. The page reloads into it. */
  async function apply(r) {
    if (!(await exists(r.dir))) { del("upd:ready"); return; }
    set("upd:pending", String(r.v));
    await P.WebView.setServerBasePath({ path: r.path });
  }
  /* Only offered on the title screen, so it can never cut into a run */
  function offer(r) {
    clearInterval(offer.timer);
    const show = () => { if (!window.__game || window.__game.mode !== "title") return; clearInterval(offer.timer); toast("App update ready", "Use it now", () => apply(r), 60000); };
    offer.timer = setInterval(show, 500); show();
  }
  /* Go back to the last version that worked */
  async function rollback() {
    markBad(V); del("upd:pending");
    const good = read("upd:good", null);
    if (good && good.dir && good.v !== V && await exists(good.dir)) await P.WebView.setServerBasePath({ path: good.path });
    else await P.WebView.setServerAssetPath({ path: "public" });
  }
  async function check(manual) {
    if (!native || busy) return;
    busy = true;
    if (manual) status("Checking for updates…");
    try {
      const res = await fetch(FEED + "manifest.json?t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) throw new Error("feed " + res.status);
      const m = await res.json();
      set("upd:checked", String(Date.now()));
      const v = +m.version || 0;
      if (v <= V || bad().includes(v)) { if (manual) toast("You have the newest version."); return; }
      const missing = (m.needs || []).filter(n => !(cap.isPluginAvailable ? cap.isPluginAvailable(n) : P[n]));
      if (missing.length) {
        if (manual || get("upd:apkNote") !== String(v)) { set("upd:apkNote", String(v)); toast("The newest version needs a new APK.", "Get it", () => { location.href = APK_PAGE; }, 15000); }
        return;
      }
      const files = m.files || {};
      if (!files["index.html"]) throw new Error("no index.html");
      const ready = read("upd:ready", null);
      if (ready && ready.v === v && await exists(ready.dir)) { offer(ready); return; }
      const dir = "www/" + v;
      for (const [name, sum] of Object.entries(files)) {
        if (!/^[\w-]+(\.[\w-]+)*(\/[\w-]+(\.[\w-]+)*)*$/.test(name)) throw new Error("bad file name " + name);
        const r = await fetch(FEED + name + "?v=" + v, { cache: "no-store" });
        if (!r.ok) throw new Error("download " + name);
        const buf = await r.arrayBuffer();
        if (await sha256(buf) !== sum) throw new Error("fingerprint " + name);
        await P.Filesystem.writeFile({ path: dir + "/" + name, data: b64(buf), directory: DIR, recursive: true });
      }
      const { uri } = await P.Filesystem.getUri({ path: dir, directory: DIR });
      const r = { v, dir, path: decodeURIComponent(uri.replace(/^file:\/\//, "")) };
      set("upd:ready", JSON.stringify(r));
      offer(r);
    } catch (e) {
      if (manual) toast("Couldn’t check for updates. Try again later.");
    } finally {
      busy = false;
      status();
    }
  }
  async function boot() {
    status();
    if (!native) return;
    const pending = +get("upd:pending") || 0;
    if (pending && pending !== V) {
      /* We switched to that version, but it didn't stay running: skip it from now on */
      markBad(pending); del("upd:pending"); del("upd:ready");
    }
    if (!(await waitReady(10000))) {
      if (pending && pending === V) await rollback();
      return;
    }
    /* This version started fine: keep it as the one to open next time */
    const { path } = await P.WebView.getServerBasePath().catch(() => ({ path: "" }));
    const downloaded = !!path && path.charAt(0) === "/";
    if (pending && pending === V) {
      await P.WebView.persistServerBasePath().catch(() => {});
      del("upd:pending");
      toast("Updated to version " + V + ".");
    }
    set("upd:good", JSON.stringify(downloaded ? { v: V, dir: "www/" + V, path } : { v: V }));
    const ready = read("upd:ready", null);
    if (ready && ready.v > V && !bad().includes(ready.v)) { await apply(ready); return; }
    if (ready) del("upd:ready");
    cleanup();
    setTimeout(check, 2500);
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && Date.now() - (+get("upd:checked") || 0) > 36e5) check();
    });
  }
  boot();
})();
