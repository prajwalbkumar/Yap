import { createServer } from "node:http"
import { readFile, watch } from "node:fs/promises"
import { resolve, extname } from "node:path"
import { execFileSync } from "node:child_process"
import { loadEnvFile } from "node:process"

try {
  loadEnvFile(".env.local")
} catch (error) {
  if (error.code !== "ENOENT") throw error
}
const { default: nowplaying } = await import("../api/nowplaying.js")

function rebuild() {
  execFileSync(process.execPath, ["scripts/build.mjs"], { stdio: "inherit" })
}
rebuild()
const types = {
  ".woff2": "font/woff2",
  ".html": "text/html; charset=utf-8",
  ".png": "image/png",
  ".js": "text/javascript",
  ".css": "text/css",
}
const port = Number(process.env.PORT || 4173)
createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname)
    if (path === "/api/nowplaying") {
      res.status = (code) => {
        res.statusCode = code
        return res
      }
      res.json = (data) => {
        res.setHeader("Content-Type", "application/json")
        res.end(JSON.stringify(data))
      }
      return await nowplaying(req, res)
    }
    const file = resolve(
      "public",
      "." + (path === "/" ? "/index" : path) + (extname(path) ? "" : ".html"),
    )
    if (!file.startsWith(resolve("public") + "/")) throw Error()
    const data = await readFile(file)
    res.writeHead(200, {
      "Content-Type": types[extname(file)] || "application/octet-stream",
      "Cache-Control": "no-store",
    })
    res.end(data)
  } catch {
    res.writeHead(404)
    res.end("Page not found")
  }
}).listen(port, "127.0.0.1", () => console.log("Yap at http://127.0.0.1:" + port))
let timer
async function listen(path) {
  for await (const change of watch(path, { recursive: true })) {
    if (
      !/\.(md|html|css|js|mjs|png|json)$/.test(change.filename) ||
      change.filename.includes(".obsidian")
    )
      continue
    clearTimeout(timer)
    timer = setTimeout(() => {
      try {
        rebuild()
      } catch {
        console.error("Fix the error above and save to rebuild.")
      }
    }, 180)
  }
}
for (const path of ["content", "site", "assets", "summaries"]) listen(path)
