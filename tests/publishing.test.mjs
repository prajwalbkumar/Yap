import { tmpdir } from "node:os"
import { test } from "node:test"
import assert from "node:assert/strict"
import { mkdtemp, rm, cp, readFile, writeFile, access } from "node:fs/promises"
import { Mutex } from "async-mutex"
import quartz from "../.cache/quartz.mjs"

test("public URLs survive edits, drafts and AI samples stay out of production", async (t) => {
  const root = await mkdtemp(tmpdir() + "/yap-notes-")
  t.after(() => rm(root, { recursive: true, force: true }))
  const directory = root + "/content",
    output = root + "/public"
  await cp("content", directory, { recursive: true, filter: (path) => !path.includes("/.") })
  const build = () => quartz({ directory, output, concurrency: 1 }, new Mutex(), () => {})
  process.env.VERCEL_ENV = "production"
  delete process.env.YAP_SAMPLES
  const note = directory + "/writing/Test.md"
  const source = `---
title: Stable title
type: writing
slug: writing/stable
date: 2026-10-04
tags: [architecture]
---
## The opening

See [[Reloader#Matching files|the reloader]] and [the dashboard](projects/Dashboard.md).
`
  await writeFile(note, source)
  await writeFile(
    directory + "/writing/Secret.md",
    source
      .replace("type: writing", "type: writing\ndraft: true")
      .replace("writing/stable", "writing/draft"),
  )
  await writeFile(
    directory + "/writing/Sample.md",
    source
      .replace("type: writing", "type: writing\nsample: true")
      .replace("writing/stable", "writing/sample"),
  )
  await build()
  const html = () => readFile(output + "/writing/stable.html", "utf8")
  assert.match(await html(), /href="\/projects\/link-reloader#matching-files"/)
  assert.match(await html(), /href="\/projects\/bim-health"/)
  assert.match(await html(), /id="the-opening"/)
  await assert.rejects(access(output + "/writing/draft.html"))
  await assert.rejects(access(output + "/writing/sample.html"))
  await access(output + "/writing/build-fast.html")
  assert.match(
    await readFile(output + "/writing/a-note-on-markdown.html", "utf8"),
    /href="\/writing\/streets"/,
  )
  await writeFile(note, source.replace("Stable title", "Changed title") + "\nEdited body.")
  await build()
  assert.match(await html(), /Changed title/)
  assert.match(await html(), /Edited body/)
  assert.match(
    await readFile(output + "/index.html", "utf8"),
    /href="\/writing\/stable">Changed title/,
  )
})
