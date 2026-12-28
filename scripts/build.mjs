import { build } from "esbuild"
import { cp, readFile, writeFile } from "node:fs/promises"
import { resolve } from "node:path"
import { Mutex } from "async-mutex"

// Bundle Quartz's own build entry, substituting Yap's config for the
// bundled example. No default Quartz styles or client scripts are shipped.
await build({
  entryPoints: ["node_modules/@jackyzha0/quartz/quartz/build.ts"],
  outfile: ".cache/quartz.mjs",
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
  loader: { ".scss": "empty" },
  plugins: [
    {
      name: "yap",
      setup(b) {
        b.onResolve({ filter: /quartz\.config$/ }, () => ({ path: resolve("quartz.config.mjs") }))
        b.onLoad({ filter: /\.inline\.(ts|js)$/ }, () => ({ contents: "", loader: "text" }))
      },
    },
  ],
})
const { default: quartz } = await import("../.cache/quartz.mjs")
if (process.argv.includes("--summaries")) process.env.YAP_SUMMARY_QUEUE = "true"
await quartz(
  { directory: "content", output: "public", concurrency: 1, verbose: false },
  new Mutex(),
  () => {},
)
await cp("assets/slingshot-sticker.png", "public/assets/slingshot-sticker.png")
const css = (file) => readFile("site/" + file + ".css", "utf8")
const styles = (await css("style"))
  .replace('@import url("./tokens.css");', await css("tokens"))
  .replace('@import url("./base.css");', await css("base"))
await writeFile("public/style.css", styles)
await build({
  entryPoints: ["site/home.js", "site/article.js"],
  loader: { ".html": "text" },
  outdir: "public",
  bundle: true,
  format: "esm",
  splitting: true,
  minify: true,
  target: "es2022",
})
const family = "node_modules/@fontsource-variable/inter"
for (const variant of ["normal", "italic"]) {
  await cp(
    `${family}/files/inter-latin-standard-${variant}.woff2`,
    `public/type/${variant}.woff2`,
  )
}
await cp(family + "/LICENSE", "public/type/LICENSE.txt")
