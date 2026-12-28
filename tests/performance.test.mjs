import { test, after } from "node:test"
import assert from "node:assert/strict"
import puppeteer from "puppeteer-core"

const browser = await puppeteer.launch({
  executablePath:
    process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
})
after(() => browser.close())
const url = process.env.YAP_URL || "http://127.0.0.1:4173/"
async function open(t, { seen = false, reduce = false, width = 1280 } = {}) {
  const page = await browser.newPage()
  t.after(() => page.close())
  await page.setViewport({ width, height: 800, hasTouch: width < 600, isMobile: width < 600 })
  if (reduce) await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
  // Control only the one-minute timeout. Leave animation frames, navigation
  // and the page's real event listeners running at normal speed.
  await page.evaluateOnNewDocument((seen) => {
    if (seen) sessionStorage.setItem("yap:entry", "1")
    const schedule = window.setTimeout
    const clear = window.clearTimeout
    window.setTimeout = (fn, ms, ...args) => {
      if (ms !== 60000) return schedule(fn, ms, ...args)
      window.idle = fn
      return -1
    }
    window.clearTimeout = (id) => {
      if (id === -1) window.idle = null
      else clear(id)
    }
  }, seen)
  await page.goto(url)
  await page.evaluate(() => document.fonts.ready)
  return page
}
const done = (page) => page.waitForSelector(".performance", { hidden: true, timeout: 8500 })
const idle = (page) => page.evaluate(() => window.idle())
const snapshot = (page) =>
  page.evaluate(() => ({
    text: document.querySelector("#intro").innerText,
    cues: [...document.querySelectorAll("#intro [aria-expanded=true]")].map((el) =>
      el.getAttribute("aria-controls"),
    ),
    amount: document.querySelector("#mode").value,
    scroll: scrollY,
    focus: document.activeElement.id,
    date: document.querySelector(".ruler").getAttribute("aria-valuetext"),
  }))

test("the promise grows in place, scatters at the period and skips on reload", async (t) => {
  const p = await open(t, { width: 375 })
  const stages = await p.evaluate(async () => {
    const line = document.querySelector(".salute")
    const readings = new Set()
    const baselines = new Set()
    while (line.isConnected) {
      await new Promise(requestAnimationFrame)
      if (!line.isConnected || line.classList.contains("scattered")) break
      const parts = [...line.children]
      const opacity = parts.map((part) => Number(getComputedStyle(part.lastElementChild).opacity))
      if (opacity.some((value) => value > 0 && value < 1)) continue
      readings.add(
        parts
          .filter((_, i) => opacity[i])
          .map((part) => part.textContent.trim())
          .join(" "),
      )
      for (const letter of line.querySelectorAll("i")) {
        baselines.add(Math.round(letter.getBoundingClientRect().top))
      }
    }
    return { readings: [...readings], baselines: [...baselines] }
  })
  assert.deepEqual(stages.readings, [
    "I’ll keep it short.",
    "I’ll try to keep it short.",
    "I’ll try to keep it relatively short.",
  ])
  assert.equal(stages.baselines.length, 1)
  assert.ok(await p.$eval(".salute i", (el) => el.style.transform.includes("rotate")))
  await done(p)
  assert.equal((await snapshot(p)).amount, "0")
  await p.reload()
  assert.equal(await p.$(".performance"), null)
})

test("idle motion finishes a complete boomerang without changing the paragraph", async (t) => {
  const p = await open(t, { seen: true })
  const before = await snapshot(p)
  await idle(p)
  await p.waitForFunction(() => document.querySelector(".sample-track input")?.valueAsNumber > 15)
  await p.waitForSelector(".performance .piece")
  await done(p)
  assert.deepEqual(await snapshot(p), before)
})

test("moving the mouse rewinds a burst to the reader's open sections, focus and scroll", async (t) => {
  const p = await open(t, { seen: true })
  await p.click(".modes button:last-child")
  await p.$eval("#mode", (el) => el.focus({ preventScroll: true }))
  await p.evaluate(() => scrollTo(0, 920))
  await p.waitForFunction(
    () => !document.getAnimations().length && !document.querySelector("[data-changing]"),
  )
  const before = await snapshot(p)
  await idle(p)
  await p.waitForSelector(".performance .piece")
  await p.mouse.move(42, 42)
  assert.ok(await p.$(".performance"))
  await done(p)
  assert.deepEqual(await snapshot(p), before)
  assert.equal(await p.$(".tumbled"), null)
})

test("touch skips the greeting without opening the word underneath, and keys interrupt idle", async (t) => {
  const p = await open(t, { width: 375 })
  const r = await p.$eval('[aria-controls="work"]', (el) => el.getBoundingClientRect().toJSON())
  await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2)
  await done(p)
  assert.deepEqual((await snapshot(p)).cues, [])
  await p.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2)
  assert.deepEqual((await snapshot(p)).cues, ["work"])
  await p.tap(".modes button:first-child")
  await p.focus("#mode")
  await idle(p)
  await p.keyboard.press("ArrowRight")
  await done(p)
  assert.equal((await snapshot(p)).amount, "5")
  await idle(p)
  await p.touchscreen.tap(10, 10)
  await done(p)
  assert.equal((await snapshot(p)).amount, "5")
})

test("reduced motion skips both performances", async (t) => {
  const p = await open(t, { reduce: true })
  assert.equal(await p.$(".performance"), null)
  assert.equal(await p.evaluate(() => !!window.idle), false)
})

test("the full loading sentence fits the sheet at phone and desktop widths", async (t) => {
  for (const width of [320, 1280]) {
    const p = await open(t, { width })
    await p.waitForFunction(
      () =>
        [...document.querySelectorAll(".salute .addition")].filter(
          (el) => parseFloat(getComputedStyle(el.lastElementChild).opacity) === 1,
        ).length === 2,
    )
    const metrics = await p.evaluate(() => {
      const line = document.querySelector(".salute")
      const r = line.getBoundingClientRect()
      const sheet = line.parentElement.getBoundingClientRect()
      return {
        ready: document.fonts.check('450 46px "Inter"'),
        sizes: [
          ...new Set(
            Array.from(line.querySelectorAll("i"), (el) =>
              parseFloat(getComputedStyle(el).fontSize),
            ),
          ),
        ],
        inset: Math.min(r.left - sheet.left, sheet.right - r.right),
        offset: Math.abs(r.left + r.width / 2 - innerWidth / 2),
      }
    })
    assert.ok(metrics.ready)
    assert.equal(metrics.sizes.length, 1)
    assert.ok(metrics.sizes[0] >= (width === 320 ? 18 : 42))
    assert.ok(metrics.inset >= 15 && metrics.offset < 1, JSON.stringify(metrics))
    await p.keyboard.press("Escape")
  }
})
