// Stops the build if a script has a syntax error or the page points at a missing file.
import fs from "node:fs";
import vm from "node:vm";
let failed = false;
const fail = m => { failed = true; console.error(m); };
const compile = (code, name) => { try { new vm.Script(code, { filename: name }); } catch (e) { fail(`Syntax error in ${name}: ${e.message}`); } };
for (const f of fs.readdirSync("www")) if (f.endsWith(".js")) compile(fs.readFileSync(`www/${f}`, "utf8"), f);
const html = fs.readFileSync("www/index.html", "utf8");
[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m, i) => compile(m[1], `index.html script ${i + 1}`));
for (const m of html.matchAll(/(?:src|href)="([^"#:]+)"/g)) if (!fs.existsSync(`www/${m[1]}`)) fail(`index.html needs ${m[1]}, which is missing`);
if (/https?:\/\/(?!www\.w3\.org)/.test(html)) fail("index.html loads something from the internet; the game must work offline");
if (failed) process.exit(1);
console.log("Game files look fine.");
