import { test } from "node:test"
import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { passages } from "../site/reading.mjs"

test("missing or outdated agent summaries queue the current prose and leave the post readable", async () => {
  const node = { type: "text", value: "I took the long way home." }
  const html = "<p>I took the long way home.</p>"
  const note = {
    title: "A different post",
    tree: { children: [{ type: "element", tagName: "p", children: [node] }] },
    html,
  }
  for (const slug of ["writing/new-test-post", "writing/streets"]) {
    const queue = []
    assert.equal(await passages({ ...note, slug }, queue), html)
    assert.equal(queue.length, 1)
    assert.equal(queue[0].path, `summaries/${slug}.json`)
    assert.deepEqual(queue[0].source[0].blocks, [node.value])
    assert.match(queue[0].revision, /^[0-9a-f]{64}$/)
  }
})

test("the shorter readings preserve a paragraph for each part of the walk", async () => {
  const page = await readFile("public/writing/streets.html", "utf8")
  const paragraphs = (name) =>
    [...page.matchAll(new RegExp(`<div class="${name}"[^>]*>([\\s\\S]*?)</div>`, "g"))][0][1].match(
      /<p>/g,
    ).length
  assert.equal(paragraphs("condensed"), 4)
  assert.equal(paragraphs("full"), 4)
})
