// Copies the app pages into a folder with a manifest (version + a fingerprint for
// every file). The build publishes it to the app-pages branch, where the app looks for updates.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
const [, , out = "pages", version = "0"] = process.argv;
// Android plugins these pages need. Add one here when the pages start using a new
// plugin, so older APKs ask for a new APK instead of updating.
const needs = ["Filesystem", "WebView", "App"];
fs.rmSync(out, { recursive: true, force: true });
const files = {};
const walk = (dir, rel = "") => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const from = path.join(dir, e.name), name = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) { walk(from, name); continue; }
    const data = fs.readFileSync(from);
    fs.mkdirSync(path.dirname(path.join(out, name)), { recursive: true });
    fs.writeFileSync(path.join(out, name), data);
    files[name] = crypto.createHash("sha256").update(data).digest("hex");
  }
};
walk("www");
fs.writeFileSync(path.join(out, "manifest.json"), JSON.stringify({ version: +version, needs, files }, null, 2) + "\n");
console.log(`Pages version ${version}: ${Object.keys(files).length} files`);
