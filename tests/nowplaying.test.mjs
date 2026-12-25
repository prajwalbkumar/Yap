import test from "node:test"
import assert from "node:assert/strict"

test("Now Playing uses server credentials and falls back to the last track", async (t) => {
  const keys = ["SPOTIFY_CLIENT_ID", "SPOTIFY_CLIENT_SECRET", "SPOTIFY_REFRESH_TOKEN"]
  const original = { ...process.env }
  t.after(() => {
    for (const key of keys) {
      if (original[key] === undefined) delete process.env[key]
      else process.env[key] = original[key]
    }
  })
  const replies = []
  t.mock.method(globalThis, "fetch", async () => {
    const response = replies.shift()
    if (!response) throw new Error("No response")
    return response
  })
  const res = {
    setHeader() {},
    status(code) {
      this.code = code
      return this
    },
    json(data) {
      return data
    },
  }
  for (const key of keys) delete process.env[key]
  const { default: disabled } = await import("../api/nowplaying.js?disabled")
  assert.equal((await disabled({}, res)).title, null)
  assert.equal(fetch.mock.callCount(), 0)

  for (const key of keys) process.env[key] = "fixture"
  const { default: playing } = await import("../api/nowplaying.js?configured")
  const token = () => Response.json({ access_token: "local-test" })
  const track = { name: "Title", artists: [{ name: "One" }, { name: "Two" }] }
  replies.push(token(), Response.json({ item: track, is_playing: true }))
  const current = await playing({}, res)
  assert.equal(current.isPlaying, true)
  assert.equal(current.artist, "One, Two")
  assert.equal(current.title, "Title")
  assert.equal(res.code, 200)
  assert.equal(fetch.mock.calls[1].arguments[1].headers.Authorization, "Bearer local-test")

  replies.push(token(), new Response(null, { status: 204 }), Response.json({ items: [{ track }] }))
  const recent = await playing({}, res)
  assert.equal(recent.isPlaying, false)
  assert.equal(recent.title, "Title")
  assert.equal((await playing({}, res)).title, null)
  assert.equal(res.code, 500)
})
