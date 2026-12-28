// Run from the repo root after npm run build. Serve the output with a static server.
import fs from "node:fs"
import path from "node:path"
import { buildSync } from "esbuild"
const out = path.resolve(process.argv[2] || ".cache/games")
const read = (file) => fs.readFileSync(file, "utf8")
fs.mkdirSync(out, { recursive: true })
const home = read("site/home.js")
  .split("async function playing()")[0]
  .replace('pathname !== "/"', 'pathname !== "/dunk-me.html"')
  .replace("yap:reading-v2", "yap:preview:reading-v2")
const links = (html) =>
  html
    .replace(/href="\/(writing|projects)\/([a-z0-9-]+)(#.*?)?"/g, 'href="/$1/$2.html$3"')
    .replaceAll('href="/"', 'href="/dunk-me.html"')
const body = read("public/index.html").split("<body>")[1].split("</body>")[0]
for (const dir of ["assets", "type"])
  fs.cpSync("public/" + dir, out + "/" + dir, { recursive: true })
for (const file of fs
  .readdirSync("public")
  .filter((x) => x === "article.js" || x.startsWith("chunk-") || x === "style.css"))
  fs.copyFileSync("public/" + file, out + "/" + file)
for (const dir of ["writing", "projects"]) {
  fs.mkdirSync(out + "/" + dir, { recursive: true })
  for (const file of fs.readdirSync("public/" + dir).filter((x) => x.endsWith(".html"))) {
    const target = dir + "/" + file
    fs.writeFileSync(out + "/" + target, links(read("public/" + target)))
  }
}
// Keep the reading controls and slingshot, but leave out the intro and idle demo.
const app = buildSync({
  stdin: {
    contents: home + '\nimport { games } from "../prototype/games.js"\ngames(slingshot())',
    resolveDir: path.resolve("site"),
    loader: "js",
  },
  bundle: true,
  write: false,
  format: "iife",
  target: "es2022",
  minify: true,
}).outputFiles[0].text
const page =
  '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Yap | Hoops &amp; Darts</title><link rel="icon" href="/assets/slingshot-sticker.png"><link rel="stylesheet" href="/style.css"><style>' +
  read("prototype/hoops.css") +
  read("prototype/darts.css") +
  "</style></head><body>" +
  read("prototype/darts.html") +
  links(body) +
  read("prototype/hoops.html") +
  "<script>" +
  app +
  "</script></body></html>"
fs.writeFileSync(out + "/dunk-me.html", page)
