import { test } from "node:test"
import assert from "node:assert/strict"
import { obstacles, trace } from "../site/games/dart-flight.js"

const origin = { x: 1050, y: 340, scale: 1 }
const target = { x: 160, y: 360, scale: 0.43 }
const word = (left, top, width, height) => ({ rect: { left, top, width, height } })

test("a low throw stops on the first word, independent of reading order", () => {
  const words = obstacles([word(400, 330, 40, 32), word(750, 330, 55, 32)])
  const blocked = trace(origin, target, 0, words)
  const clear = trace(origin, target, 0, [])
  assert.equal(blocked.impact.x, 805)
  assert.ok(blocked.stop < 1)
  assert.deepEqual(blocked.pose(blocked.stop), clear.pose(blocked.stop))
  assert.equal(clear.pose(0.5).y, 350)
})

test("player lift clears a word without changing the landing point", () => {
  const words = obstacles([word(600, 330, 40, 40)])
  const shot = trace(origin, target, 140, words)
  assert.equal(shot.stop, 1)
  assert.equal(shot.impact, undefined)
  assert.equal(shot.pose(1).x, target.x)
  assert.equal(shot.pose(1).y, target.y)
})

test("a narrow obstacle can clip a fin even when the tip clears it", () => {
  const start = { ...origin, y: 360 }
  const end = { ...target, scale: 1 }
  const shot = trace(start, end, 0, obstacles([word(630, 375, 1, 3)]))
  assert.ok(shot.impact)
  assert.ok(shot.pose(shot.stop).x < 540)
  assert.equal(trace(start, end, 0, obstacles([word(630, 381, 1, 3)])).impact, undefined)
})
