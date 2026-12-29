import { test, after } from "node:test"
import assert from "node:assert/strict"
import { mkdir } from "node:fs/promises"
import puppeteer from "puppeteer-core"

const browser = await puppeteer.launch({
  executablePath:
    process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless: true,
})
after(() => browser.close())
const root = process.env.YAP_URL || "http://127.0.0.1:4173/"
const errors = []
await mkdir(".cache/screens", { recursive: true })
async function open(width = 1280, path = "", touch = false) {
  const p = await browser.newPage()
  p.setDefaultTimeout(3500)
  p.on("pageerror", (err) => errors.push(err.message))
  await p.setViewport({ width, height: 800, hasTouch: touch, isMobile: touch })
  // Exercise the reading view. First visits have their own motion tests.
  await p.evaluateOnNewDocument(() => sessionStorage.setItem("yap:entry", "1"))
  await p.goto(root + path)
  await p.evaluate(() => document.fonts.ready)
  return p
}
const settle = async (p) => {
  await p.waitForFunction(
    () =>
      !document.querySelector("[data-stretching]") &&
      !document.querySelector("#intro[data-changing]"),
  )
  await p.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))),
  )
}
const shot = async (p, name) => {
  await settle(p)
  return p.screenshot({ path: ".cache/screens/" + name + ".png" })
}
const key = (p, k) => p.keyboard.press(k)
const cue = (id) => 'button[aria-controls="' + id + '"]'
const visible = (p, id) => p.$eval(id, (el) => !!el.getClientRects().length)
const bounds = (p, sel) => p.$eval(sel, (el) => el.getBoundingClientRect().toJSON())
async function checkSlider(p, labels) {
  const buttons = await p.$$eval(".modes button", (nodes) =>
    nodes.map((node) => ({
      label: node.textContent.trim(),
      icon: node.querySelector("svg path").getAttribute("d"),
      target: node.offsetWidth >= 44 && node.offsetHeight >= 44,
    })),
  )
  assert.deepEqual(
    buttons.map((button) => button.label),
    labels,
  )
  assert.deepEqual(
    buttons.map((button) => button.icon),
    ["M3 8h10", "M3 8h10M8 3v10"],
  )
  assert.ok(buttons.every((button) => button.target))
}
const centered = async (p) => {
  const { top, bottom } = await bounds(p, ".column")
  // Short screens reserve the stacked mobile controls before centering.
  const space = await p.$eval(".home", (el) =>
    parseFloat(getComputedStyle(el, "::after").minHeight),
  )
  const expected = Math.min((800 + bottom - top) / 2, 800 - space)
  assert.ok(Math.abs(bottom - expected) < 2, [top, bottom].join(","))
}
async function nav(p, selector) {
  await Promise.all([p.waitForNavigation(), p.click(selector)])
}

test("desktop and narrow layouts, midpoint, order, focus and touch", async () => {
  for (const w of [1280, 375, 320]) {
    const p = await open(w, "", w < 500)
    const act = async (selector) => {
      await settle(p)
      // Scroll the target out from under fixed navigation before tapping.
      if (
        w < 500 &&
        selector.startsWith("button") &&
        (await bounds(p, selector)).bottom > (await bounds(p, "#launch")).top
      )
        await p.$eval(selector, (el) => el.scrollIntoView({ block: "center" }))
      return w < 500 ? p.tap(selector) : p.click(selector)
    }
    await centered(p)
    assert.equal(await p.$("#overview"), null)
    assert.equal(await p.$$eval("#intro .tangent:not([hidden])", (els) => els.length), 0)
    await shot(p, "intro-" + w)
    await act(cue("writing"))
    assert.equal(await visible(p, "#writing"), true)
    assert.ok(
      await p.$eval(
        "#intro",
        (el) =>
          el.innerText.includes("when to commit") &&
          el.innerText.indexOf("when to commit") < el.innerText.indexOf("Anyway") &&
          el.querySelector("#writing h2").innerText === "Writing" &&
          el.querySelectorAll("#writing li").length === 25,
      ),
    )
    assert.ok(
      await p.$eval(
        "#writing",
        (el) =>
          el.getBoundingClientRect().left === el.closest(".opening").getBoundingClientRect().left &&
          el.clientWidth === el.closest(".opening").clientWidth,
      ),
    )
    assert.equal(await p.$$eval("#writing a", (els) => els.length), 25)
    await shot(p, "writing-" + w)
    await act(cue("writing"))
    await act(cue("work"))
    assert.ok(await visible(p, "#work h2"))
    await shot(p, "work-" + w)
    await act(cue("day"))
    await shot(p, "digression-" + w)
    await act(cue("work"))
    await act(cue("weekend"))
    await act(cue("friday"))
    await settle(p)
    assert.ok(await visible(p, "#friday"))
    await act(cue("weekend"))
    await settle(p)
    assert.equal(await visible(p, "#friday"), false)
    await act(".modes button:last-child")
    await settle(p)
    assert.ok(await visible(p, "#flight"))
    await p.focus("#mode")
    await key(p, "ArrowLeft")
    await act(cue("dubai"))
    await act(cue("flight"))
    assert.ok(await visible(p, "#flight"))
    await act(cue("dubai"))
    assert.equal(await visible(p, "#flight"), false)
    assert.equal(await visible(p, ".more"), true)
    if ((await bounds(p, ".column")).height <= 576) await centered(p)
    await act(cue("projects"))
    await shot(p, "projects-" + w)
    await act(cue("work"))
    assert.ok(
      await p.$eval(
        "#intro",
        (el) => el.innerText.indexOf("Dar in Dubai") < el.innerText.indexOf("little pyRevit tool"),
      ),
    )
    await act(cue("day"))
    await act(cue("bim"))
    assert.equal(await visible(p, "#day a"), true)
    assert.equal(await visible(p, "#bim"), true)
    assert.equal(await visible(p, "#cv"), false)
    await p.focus(cue("day"))
    await key(p, "Space")
    assert.equal(await visible(p, "#day"), false)
    assert.ok(await visible(p, "#bim"))
    assert.equal(
      await p.evaluate(() => document.activeElement.getAttribute("aria-controls")),
      "day",
    )
    await act(cue("work"))
    assert.equal(await visible(p, "#projects"), true)
    await act(cue("projects"))
    await act(".modes button:first-child")
    await act(cue("cv"))
    assert.ok(
      await p.$eval("#cv", (el) =>
        [
          "Dar",
          "Novatr",
          "Lovely Professional University",
          "Rhinoceros",
          "@prajwalbkumar.com",
        ].every((text) => el.innerText.includes(text)),
      ),
    )
    await shot(p, "cv-" + w)
    assert.equal(await p.$$eval("#cv h3", (els) => els.length), 5)
    assert.equal(await p.$$eval("#intro .collection", (els) => els.length), 5)
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w)
    await p.evaluate(() => scrollTo(0, document.body.scrollHeight))
    assert.ok((await bounds(p, "#cv")).bottom < (await bounds(p, "#dock")).top)
    await p.close()
  }
})

test("Writing interrupts its sentence at the cue and rejoins at Less and More", async () => {
  for (const width of [1280, 375]) {
    const p = await open(width)
    await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
    for (const level of ["Home", "End"]) {
      await p.focus("#mode")
      await key(p, level)
      if (level === "End") {
        assert.ok(await visible(p, "#writing"))
        await p.$eval(cue("writing"), (el) => el.scrollIntoView({ block: "center" }))
        await p.click(cue("writing"))
      }
      const read = () => p.$eval("#intro", (el) => el.innerText.replace(/\s+/g, " "))
      const initial = await read()
      await p.$eval(cue("writing"), (el) => el.scrollIntoView({ block: "center" }))
      await p.click(cue("writing"))
      const text = await read()
      assert.match(text, /I’ve started writing Writing Build Fast, Commit Slow/)
      assert.ok(text.indexOf("some of this down.") > text.indexOf("The City That Forgot"))
      assert.equal(text.includes("some of this down. Mostly so I can remember"), level === "End")
      const layout = await p.$eval("#writing", (el) => {
        const r = document.createRange()
        r.selectNodeContents(el.nextSibling)
        return { resumes: r.getBoundingClientRect().top, ends: el.getBoundingClientRect().bottom }
      })
      assert.ok(layout.resumes > layout.ends)
      assert.ok(
        await p.$$eval("a,button,.modes button,.ruler span", (els) =>
          els.every((el) => Number(getComputedStyle(el).fontWeight) === 550),
        ),
      )
      await p.$eval(cue("writing"), (el) => window.scrollBy(0, el.getBoundingClientRect().top - 20))
      await shot(p, "insert-" + level + "-" + width)
      await p.click(cue("writing"))
      assert.equal(await read(), initial)
    }
    await p.close()
  }
})

test("keyboard navigation, return to Projects, dates and real linked notes", async () => {
  const p = await open()
  await key(p, "Tab")
  assert.equal(await p.evaluate(() => document.activeElement.matches(".cue:focus-visible")), true)
  await p.focus("#mode")
  await key(p, "ArrowLeft")
  assert.equal(await p.$eval("#mode", (el) => el.getAttribute("aria-valuetext")), "Less")
  await p.click(cue("writing"))
  await settle(p)
  const dates = await p.$$eval("#writing time", (els) => els.map((el) => el.dateTime))
  assert.deepEqual(dates, [...dates].sort().reverse())
  await p.click(cue("projects"))
  await settle(p)
  await nav(p, '#projects a[href="/projects/bim-health"]')
  await shot(p, "project-detail")
  assert.deepEqual(
    await p.$$eval("article > p a", (els) => els.map((el) => el.getAttribute("href"))),
    ["/projects/link-reloader", "/projects/link-reloader#matching-files"],
  )
  await nav(p, 'article a[href*="#"]')
  await p.waitForSelector("#matching-files:target")
  // Wait until the URL fragment has scrolled into place before moving focus.
  await p.evaluate(async () => {
    await document.fonts.ready
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
  await p.focus(".back")
  assert.ok(await p.$(".back:focus"))
  await Promise.all([p.waitForNavigation(), key(p, "Enter")])
  assert.equal(await visible(p, "#projects"), true)
  await p.focus("#mode")
  await key(p, "End")
  assert.equal(await visible(p, ".more"), true)
  await p.close()
})

test("timeline zoom preserves the selected event and supports keyboard panning", async () => {
  const p = await open(375)
  await p.click(cue("timeline"))
  await settle(p)
  await p.$eval("#scale", (el) => el.scrollIntoView({ block: "center" }))
  assert.equal(await p.$$eval(".events li:not([hidden])", (els) => els.length), 5)
  await p.waitForSelector(".ruler .current")
  await p.click("#scale button:nth-child(2)")
  await p.$eval('button[aria-label="Go to Feb 2026"]', (el) =>
    el.scrollIntoView({ block: "center" }),
  )
  await p.click('button[aria-label="Go to Feb 2026"]')
  await p.click("#scale button:nth-child(3)")
  assert.equal(await p.$eval(".current", (el) => el.textContent), "1 Feb 2026")
  await p.focus(".ruler")
  await key(p, "ArrowRight")
  assert.equal(await p.$eval(".current", (el) => el.textContent), "2 Feb 2026")
  await shot(p, "timeline")
  await p.click("#scale button:first-child")
  assert.equal(await p.$eval(".current", (el) => el.textContent), "2026")
  await p.focus(".ruler")
  await key(p, "Home")
  assert.equal(await p.$eval(".current", (el) => el.textContent), "1999")
  await p.close()
})

test("semantic zoom keeps a passage in place and restores a deep reading position", async () => {
  const p = await open(375, "writing/build-fast")
  const section = "#the-slow-hunch"
  const position = async () => (await bounds(p, section)).top
  const amount = () => p.$eval("#reading", (slider) => slider.getAttribute("aria-valuetext"))
  assert.equal(await amount(), "Full post")
  const top = await bounds(p, ".reading-bar button:first-child")
  const track = await bounds(p, "#reading")
  const bottom = await bounds(p, ".reading-bar button:last-child")
  assert.ok(top.bottom <= track.top + 1 && track.bottom <= bottom.top + 1)
  await checkSlider(p, ["TL;DR", "Full post"])
  await shot(p, "post")
  await p.$eval(section, (el) => el.scrollIntoView())
  const before = await position()
  await p.click("#reading")
  assert.equal(await amount(), "Summary")
  assert.equal(await p.$eval(".reading-bar", (bar) => bar.dataset.level), "Summary")
  assert.ok(await visible(p, ".summary"))
  await shot(p, "summary")
  assert.ok(Math.abs((await position()) - before) < 2)
  await key(p, "ArrowUp")
  assert.equal(await amount(), "Key points")
  assert.ok(await visible(p, ".gist"))
  await key(p, "ArrowUp")
  assert.equal(await amount(), "TL;DR")
  assert.ok(await visible(p, "#brief"))
  assert.equal(await visible(p, ".full"), false)
  await key(p, "ArrowDown")
  assert.equal(await amount(), "Key points")
  await key(p, "ArrowDown")
  assert.equal(await amount(), "Summary")
  await key(p, "ArrowDown")
  assert.equal(await amount(), "Paragraph summaries")
  assert.ok(await visible(p, ".condensed p"))
  await key(p, "End")
  await settle(p)
  assert.ok(await visible(p, ".full"))
  assert.ok(Math.abs((await position()) - before) < 2)
  await p.click(".reading-bar button:first-child")
  await settle(p)
  await p.click('#brief [href="#the-slow-hunch"]')
  await settle(p)
  assert.equal(await amount(), "Full post")
  assert.ok(Math.abs((await position()) - before) < 20)
  await p.close()
})

test("dragging and scrolling upwards shorten the post", async () => {
  const p = await open(1280, "writing/build-fast")
  const amount = () => p.$eval("#reading", (el) => el.getAttribute("aria-valuetext"))
  const rail = await bounds(p, "#reading")
  const x = rail.x + rail.width / 2
  await p.mouse.move(x, rail.bottom - 6)
  await p.mouse.down()
  await p.mouse.move(x, rail.top + 6, { steps: 8 })
  await p.mouse.up()
  assert.equal(await amount(), "TL;DR")
  await p.mouse.wheel({ deltaY: 60 })
  await p.waitForFunction(() => document.querySelector("#reading").value === "1")
  await settle(p)
  await p.mouse.wheel({ deltaY: -60 })
  await p.waitForFunction(() => document.querySelector("#reading").value === "0")
  assert.ok(await visible(p, "#brief"))
  await p.close()
})

test("short posts zoom by touch with a fixed type size and retain full text without scripts", async () => {
  const p = await open(320, "writing/streets", true)
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
  const track = await bounds(p, "#reading")
  const size = (selector) => p.$eval(selector, (el) => getComputedStyle(el).fontSize)
  const full = await size(".full p")
  const column = await bounds(p, ".full")
  assert.ok(track.left > column.right)
  assert.ok(Math.abs(column.left - (320 - column.right)) < 1)
  await p.touchscreen.tap(track.left + track.width / 2, track.top + track.height / 2)
  assert.ok(await visible(p, ".summary"))
  assert.equal(await size(".summary"), full)
  await p.tap(".reading-bar button:first-child")
  assert.ok(await visible(p, "#brief"))
  assert.equal(await size("#brief p"), full)
  await p.tap(".reading-bar button:last-child")
  assert.ok(await visible(p, ".full"))
  assert.equal(await p.evaluate(() => document.getAnimations().length), 0)
  await p.setJavaScriptEnabled(false)
  await p.reload()
  assert.ok(await visible(p, ".full"))
  assert.equal(await visible(p, ".reading-bar"), false)
  await p.close()
})

test("the face rests centred in the fork and open words change colour with their underline", async () => {
  for (const width of [320, 375, 1280]) {
    const p = await open(width)
    await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
    const launcher = await bounds(p, "#launch")
    const pill = await bounds(p, ".modes")
    const face = await bounds(p, "#launch img")
    if (width <= 640) {
      assert.ok(launcher.bottom < pill.top)
      assert.ok(Math.abs(launcher.left + launcher.right - width) < 1)
      assert.ok((await bounds(p, "#mode")).width > 150)
    } else assert.ok(width - launcher.right < 60 && launcher.left > pill.right)
    assert.ok(pill.left >= 0 && face.width >= 74)
    assert.ok(launcher.width <= (width <= 640 ? 96 : 116))
    assert.ok(Math.abs(face.width - launcher.width * 0.94) < 1)
    const unit = launcher.width / 100
    const faceCenter = face.left + face.width / 2
    assert.ok(Math.abs(faceCenter - launcher.left - 50 * unit) < 1)
    assert.ok(Math.abs(face.top + face.height / 2 - launcher.top - 52 * unit) < 1)
    assert.ok(faceCenter + face.width / 3 < width)
    assert.ok(
      await p.$eval("#launch", (el) => {
        const band = el.querySelector(".elastic")
        const face = el.querySelector("img")
        return Boolean(band.compareDocumentPosition(face) & Node.DOCUMENT_POSITION_FOLLOWING)
      }),
    )
    if (width > 600) assert.ok(Math.abs(pill.left + pill.right - width) < 1)
    await p.focus("#launch")
    assert.match(await p.$eval(".hint", (el) => el.innerText), /buzz cut/)
    await shot(p, "face-" + width)
    const word = cue("while")
    const colors = (selector = word) =>
      p.$eval(selector, (el) => [
        getComputedStyle(el).color,
        getComputedStyle(el.querySelector("svg")).stroke,
      ])
    const grey = width < 960 ? "rgb(112, 112, 112)" : "rgb(128, 128, 128)"
    const red = "rgb(219, 0, 0)"
    await p.hover(word)
    assert.deepEqual(await colors(), [grey, grey])
    await p.click(word)
    assert.deepEqual(await colors(), [red, red])
    const lift = cue("lift")
    await p.hover(lift)
    assert.deepEqual(await colors(lift), [red, red])
    await shot(p, "selected-" + width)
    await p.$eval(lift, (el) => el.click())
    assert.deepEqual(await colors(lift), [grey, grey])
    assert.equal(await p.$eval("#while", (el) => getComputedStyle(el).color), grey)
    assert.equal(await p.$eval("#lift", (el) => getComputedStyle(el).color), red)
    assert.deepEqual(await colors(), [red, red])
    await p.$eval(lift, (el) => el.click())
    assert.deepEqual(await colors(lift), [red, red])
    await p.click(word)
    assert.deepEqual(await colors(), [grey, grey])
    await p.close()
  }
})

const readingState = (p) =>
  p.evaluate(() => ({
    text: document.querySelector("#intro").innerText,
    open: [...document.querySelectorAll("#intro [aria-expanded=true]")].map((cue) =>
      cue.getAttribute("aria-controls"),
    ),
    detail: document.querySelector("#mode").value,
    scroll: [scrollX, scrollY],
    scale: document.querySelector("#scale [aria-pressed=true]").textContent,
    date: document.querySelector(".ruler").getAttribute("aria-valuetext"),
    offset: document.querySelector(".ruler").scrollLeft,
  }))

test("Restore text and Escape recover the original reading state after impact", async () => {
  for (const mode of ["pointer", "touch", "keyboard", "reduced"]) {
    const p = await open(mode === "touch" ? 375 : 1280, "", mode === "touch")
    if (mode === "reduced") {
      await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
      await p.click(".modes button:last-child")
      await p.evaluate(() => scrollTo(0, 600))
    } else if (mode === "keyboard") await p.click(cue("projects"))
    await settle(p)
    const before = await readingState(p)
    const slider = await bounds(p, "#dock .modes")
    assert.equal(await visible(p, "#restore-text"), false)
    const b = await bounds(p, "#launch img"),
      x = b.left + b.width / 2,
      top = b.top + b.height / 2
    if (mode === "touch") {
      await p.touchscreen.touchStart(x, top)
      await p.touchscreen.touchMove(x + 20, top + 44)
      await p.touchscreen.touchEnd()
    } else if (mode === "pointer") {
      await p.mouse.move(x, top)
      await p.mouse.down()
      await p.mouse.move(x + 48, top + 31, { steps: 5 })
      assert.ok(await visible(p, "#launch .aim circle"))
      await shot(p, "aim")
      await p.mouse.up()
    } else {
      await p.focus("#launch")
      await key(p, "Enter")
    }
    await p.waitForSelector(".stage")
    if (mode === "pointer") await new Promise((resolve) => setTimeout(resolve, 2500))
    if (mode === "reduced" || mode === "pointer") {
      await shot(p, "settled-" + mode)
      assert.ok(
        await p.$$eval(".piece", (els) =>
          els.some((el) => el.getBoundingClientRect().bottom > innerHeight - 24),
        ),
      )
    }
    assert.ok(await visible(p, "#restore-text"))
    assert.equal(await visible(p, "#dock .modes"), false)
    assert.deepEqual(await bounds(p, "#restore-text"), slider)
    assert.equal(await p.evaluate(() => document.activeElement.id), "restore-text")
    if (mode === "keyboard") await key(p, "Escape")
    else if (mode === "touch") await p.tap("#restore-text")
    else await p.click("#restore-text")
    await p.waitForSelector(".stage", { hidden: true })
    assert.equal(await visible(p, "#restore-text"), false)
    assert.deepEqual(await readingState(p), before)
    assert.equal(await visible(p, "#dock"), true)
    const reset = await bounds(p, "#launch img")
    assert.ok(Math.abs(reset.x - b.x) < 1 && Math.abs(reset.y - b.y) < 1)
    if (mode === "keyboard") assert.ok(await visible(p, "#projects"))
    await p.close()
  }
})

test("repeated collapses keep nested asides, timeline selection, focus and manual slider stops", async () => {
  const p = await open()
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
  for (const id of ["while", "lift", "timeline"]) await p.click(cue(id))
  await p.click("#scale button:last-child")
  await p.focus(".ruler")
  await key(p, "Home")
  await key(p, "ArrowRight")
  await settle(p)
  const before = await readingState(p)
  assert.equal(before.date, "4 Oct 1999")
  for (let i = 0; i < 2; i++) {
    await p.$eval("#launch", (button) => button.click())
    await p.waitForSelector("#restore-text", { visible: true })
    await key(p, "Enter")
    assert.deepEqual(await readingState(p), before)
    assert.equal(await p.evaluate(() => document.activeElement.className), "ruler")
    assert.equal(await p.$(".stage"), null)
  }
  await p.focus("#mode")
  await key(p, "ArrowLeft")
  assert.equal(await visible(p, "#timeline"), false)
  assert.ok(await visible(p, "#lift"))
  await p.close()
})

test("native range takes touch, Markdown stays readable with JavaScript off", async () => {
  const p = await open(375, "", true)
  await checkSlider(p, ["Less", "More"])
  const b = await bounds(p, "#mode")
  await p.touchscreen.touchStart(b.x + b.width / 2, b.y + 22)
  await p.touchscreen.touchMove(b.x + 8, b.y + 22)
  await p.touchscreen.touchEnd()
  assert.equal(await p.$eval("#mode", (el) => el.value), "0")
  await p.touchscreen.tap(b.x + b.width - 3, b.y + 22)
  assert.equal(await p.$eval("#mode", (el) => el.getAttribute("aria-valuetext")), "More")
  assert.equal(await p.$eval(".modes", (bar) => bar.dataset.level), "More")
  await p.setJavaScriptEnabled(false)
  await p.reload()
  assert.ok(await visible(p, "#overview-projects a"))
  await p.goto(root + "writing/build-fast")
  assert.ok(await visible(p, ".full"))
  await p.close()
})

test("More reads as a long document and remembers a place in it", async () => {
  for (const width of [1280, 375, 320]) {
    const p = await open(width)
    await p.click(".modes button:last-child")
    await settle(p)
    await p.evaluate(() => document.fonts.ready)
    const fullyExpanded = () =>
      p.$$eval("#intro .cue", (cues) =>
        cues.every(
          (button) =>
            button.getAttribute("aria-expanded") === "true" &&
            document.getElementById(button.getAttribute("aria-controls")).getClientRects().length >
              0,
        ),
      )
    assert.ok(await fullyExpanded())
    const layout = await p.$eval(".more", (el) => ({
      paragraphs: el.querySelectorAll(":scope > p").length,
      words: el.innerText.trim().split(/\s+/).length,
      width: el.clientWidth,
      height: el.clientHeight,
      page: document.documentElement.scrollWidth,
      top: el.getBoundingClientRect().top,
    }))
    assert.ok(
      layout.words > 1500 &&
        layout.paragraphs > 45 &&
        layout.height > 5000 &&
        layout.width <= 660 &&
        layout.page === width,
    )
    assert.ok(layout.top >= 48 && layout.top < 140)
    await shot(p, "letter-" + width)
    await p.$eval(".more .pause", (el) => el.scrollIntoView())
    await shot(p, "planes-" + width)
    const y = await p.evaluate(() => scrollY)
    await p.focus("#mode")
    await key(p, "ArrowLeft")
    await settle(p)
    assert.equal(await p.$("#intro [aria-expanded=true]"), null)
    await key(p, "ArrowRight")
    await settle(p)
    assert.ok(Math.abs((await p.evaluate(() => scrollY)) - y) <= 3)
    assert.ok(await fullyExpanded())
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
    await p.$eval("#cv", (el) => el.scrollIntoView({ block: "start" }))
    await shot(p, "letter-cv-" + width)
    await p.evaluate(() => scrollTo(0, document.body.scrollHeight))
    assert.ok((await bounds(p, ".more")).bottom < (await bounds(p, "#dock")).top)
    await shot(p, "ending-" + width)
    await p.close()
  }
})

test("the last stop restores manual selections on the way back", async () => {
  const p = await open()
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
  await p.click(cue("while"))
  await p.focus("#mode")
  await key(p, "End")
  assert.ok(await visible(p, "#lift"))
  assert.ok(await visible(p, "#calendar"))
  assert.equal(await p.$$eval(".events li:not([hidden])", (items) => items.length), 10)
  await p.$eval("#writing a", (el) => el.scrollIntoView({ block: "center" }))
  await nav(p, "#writing a")
  await nav(p, ".back")
  assert.equal(await p.$("#intro [aria-expanded=false]"), null)
  await p.focus("#mode")
  await key(p, "ArrowLeft")
  assert.deepEqual(
    await p.$$eval("#intro [aria-expanded=true]", (els) =>
      els.map((el) => el.getAttribute("aria-controls")),
    ),
    ["while"],
  )
  assert.equal(await visible(p, "#lift"), false)
  await p.close()
})

test("the same sentences gain and lose phrases on a live drag", async () => {
  const p = await open()
  const work = await p.$(cue("work"))
  const b = await bounds(p, "#mode")
  const x = b.left + 8
  const move = (i) => p.mouse.move(x + ((b.width - 16) * i) / 20, b.y + 22)
  const text = () =>
    p.$eval("#intro", (el) => el.innerText.replace(/\s+/g, " ").replace(/ ([.,])/g, "$1"))
  const readings = [await text()]
  await p.focus("#mode")
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
  await move(0)
  await p.mouse.down()
  for (let i = 1; i <= 20; i++) {
    await move(i)
    const copy = await text()
    assert.ok(copy.length > readings[i - 1].length, "grows at " + i)
    assert.ok(copy.startsWith("Hi, I’m Prajwal B Kumar."))
    assert.ok(copy.includes("you probably just wanted my CV."))
    assert.equal(copy.includes("What kind of buildings?"), i >= 9)
    assert.equal(copy.includes("How many doors did you draw?"), i >= 12)
    assert.equal(copy.includes("I’m outside."), i >= 14)
    assert.doesNotMatch(copy, /[{}|]/)
    if (i === 7) {
      await new Promise((resolve) => setTimeout(resolve, 300))
      await p.screenshot({ path: ".cache/screens/slider-detail.png" })
    }
    readings.push(copy)
  }
  assert.ok(await work.evaluate((el) => el.isConnected))
  for (let i = 19; i >= 0; i--) {
    await move(i)
    assert.equal(await text(), readings[i])
  }
  await move(6)
  await p.mouse.up()
  assert.equal(await text(), readings[6])
  await settle(p)
  await p.click(cue("work"))
  await settle(p)
  await p.focus("#mode")
  await p.keyboard.down("Shift")
  await key(p, "ArrowRight")
  await p.keyboard.up("Shift")
  assert.equal(await p.$eval("#mode", (el) => el.value), "38.1")
  assert.ok(await visible(p, "#work"))
  await settle(p)
  await p.click(cue("day"))
  await settle(p)
  await nav(p, "#day a")
  await nav(p, ".back")
  assert.ok(await visible(p, "#day"))
  assert.equal(await p.$eval("#mode", (el) => el.value), "40.91")
  await p.close()
})

test("pulling the slider back midway down More keeps the surviving passage in view", async () => {
  const p = await open()
  await p.click(".modes button:last-child")
  await settle(p)
  const anchor = cue("timeline")
  await p.$eval(anchor, (el) => scrollBy(0, el.getBoundingClientRect().top - innerHeight / 4))
  const initial = await bounds(p, anchor)
  const b = await bounds(p, "#mode")
  await p.mouse.move(b.right - 8, b.y + 22)
  await p.mouse.down()
  await p.mouse.move(b.left + b.width * 0.76, b.y + 22)
  await p.mouse.up()
  await settle(p)
  const current = await bounds(p, anchor)
  assert.ok(Math.abs(current.top - initial.top) < 3, [initial.top, current.top].join(","))
  assert.ok(await p.$eval("#mode", (el) => el.valueAsNumber < 85))
  await p.close()
})

test("reloading clears the long text, open sections, scroll and slingshot", async () => {
  const p = await open(375, "", true)
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
  const initial = await p.$eval("#intro", (el) => el.innerText)
  const reload = async () => {
    await p.reload()
    await p.evaluate(() => document.fonts.ready)
    assert.equal(await p.$eval("#intro", (el) => el.innerText), initial)
    assert.equal(await p.$eval("#mode", (el) => el.value), "0")
    assert.equal(
      await p.$("#intro [aria-expanded=true], .stage, #restore-text:not([hidden])"),
      null,
    )
    assert.equal(await p.evaluate(() => scrollY), 0)
  }
  const b = await bounds(p, "#mode")
  await p.touchscreen.touchStart(b.x + b.width / 2, b.y + 22)
  await p.touchscreen.touchMove(b.x + b.width * 0.71, b.y + 22)
  await p.touchscreen.touchEnd()
  assert.ok(await p.$eval("#mode", (el) => el.valueAsNumber > 5 && el.valueAsNumber < 100))
  assert.equal(await p.evaluate(() => document.getAnimations().length), 0)
  await reload()
  await p.tap(".modes button:last-child")
  await p.tap(cue("work"))
  await p.evaluate(() => scrollTo(0, 1360))
  await reload()
  await p.tap(".modes button:last-child")
  await p.evaluate(() => scrollTo(0, 540))
  await p.tap("#launch img")
  await p.waitForSelector(".stage")
  await reload()
  await p.close()
})

test("Less makes real space in the line before the incoming words are visible", async () => {
  const p = await open()
  const track = await bounds(p, "#mode")
  const move = async (dx) => {
    await p.mouse.move(track.left + 8 + (dx * (track.width - 16)) / 200, track.top + 22)
    await p.waitForFunction(() => !document.querySelector("#intro[data-changing]"))
    return (await bounds(p, cue("work"))).left
  }
  const start = await move(0)
  await p.mouse.down()
  const first = await move(2)
  const middle = await move(5)
  assert.ok(first > start && middle > first + 10)
  assert.equal(await p.$eval('[data-detail="5"] .gap', (el) => getComputedStyle(el).opacity), "0")
  await p.screenshot({ path: ".cache/screens/before-ink.png" })
  assert.ok(Math.abs((await move(2)) - first) < 1)
  await move(10)
  await p.mouse.up()
  await settle(p)
  const end = (await bounds(p, cue("work"))).left
  assert.ok(end > middle)
  assert.equal(await p.$eval("#mode", (el) => el.value), "5")
  await p.close()
})

test("an aside blooms in sequence and reverses before the last word", async () => {
  const p = await open()
  const initial = await p.$eval("#intro", (el) => el.innerText)
  await p.click(cue("while"))
  await p.waitForFunction(() => {
    const words = document.querySelectorAll("#while .gap")
    return (
      words.length &&
      Number(getComputedStyle(words[0]).opacity) > 0.4 &&
      Number(getComputedStyle(words[0]).opacity) < 0.95 &&
      getComputedStyle(words[words.length - 1]).opacity === "0"
    )
  })
  await key(p, "Enter")
  await settle(p)
  assert.equal(await p.$eval("#intro", (el) => el.innerText), initial)
  await p.close()
})

test("stretching an aside preserves baselines and never wraps a word backwards", async () => {
  for (const width of [375, 1280]) {
    const p = await open(width)
    for (const direction of [1, -1]) {
      const frames = await p.evaluate(async () => {
        const intro = document.querySelector("#intro")
        const words = [...intro.querySelectorAll(".cue")].filter((el) => el.getClientRects().length)
        const sample = () => {
          // Clipping overflow on an inline-block raises its baseline in WebKit.
          const word = intro.querySelector("#while[data-stretching] .gap")
          if (word && getComputedStyle(word).overflow !== "visible") {
            throw new Error("Stretch text needs the same baseline as the surrounding line")
          }
          const { top, height } = intro.getBoundingClientRect()
          return [height, ...words.map((word) => word.getBoundingClientRect().top - top)]
        }
        const frames = [sample()]
        intro.querySelector('[aria-controls="while"]').click()
        do {
          await new Promise(requestAnimationFrame)
          frames.push(sample())
        } while (intro.hasAttribute("data-changing"))
        return frames
      })
      assert.ok((frames.at(-1)[0] - frames[0][0]) * direction > 24)
      for (let i = 1; i < frames.length; i++) {
        frames[i].forEach((y, index) => {
          const delta = (y - frames[i - 1][index]) * direction
          assert.ok(
            Math.abs(delta) < 0.1 || delta > 24,
            `${width}px frame ${i}, item ${index} moved ${delta}px`,
          )
        })
      }
    }
    await p.close()
  }
})

test("inline stories open inside sentences, nest and close independently", async () => {
  for (const w of [1280, 375]) {
    const p = await open(w)
    const read = () =>
      p.$eval("#intro", (el) => el.innerText.replace(/\s+/g, " ").replace(/ ([.,])/g, "$1"))
    const initial = await read()
    const toggle = async (id) => {
      await p.$eval(cue(id), (el) => el.scrollIntoView({ block: "center" }))
      await p.focus(cue(id))
      await key(p, "Enter")
      await settle(p)
    }
    await toggle("while")
    assert.match(await read(), /while\. Okay, say you text me/)
    assert.equal(await p.$eval("#while", (el) => el.parentNode.tagName), "P")
    assert.equal(await p.$("#intro .collection:not([hidden])"), null)
    await toggle("lift")
    assert.match(await read(), /lift\. So I send you a voice note/)
    assert.match(await read(), /Yes, it fit\. I’ll get into/)
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), w)
    await shot(p, "yapping-" + w)
    await toggle("while")
    assert.equal(await read(), initial)
    await toggle("while")
    assert.equal(await visible(p, "#lift"), false)
    await toggle("while")
    await toggle("write")
    assert.match(await read(), /changing a 4 to a 5/)
    await toggle("write")
    assert.equal(await read(), initial)
    await p.close()
  }
})

test("no runtime errors", () => assert.deepEqual(errors, []))

test("manual openings add slider stops, Less retraces them and More opens every item", async () => {
  const p = await open()
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
  const value = () => p.$eval("#mode", (el) => el.valueAsNumber)
  const initial = await p.$eval("#intro", (el) => el.innerText)
  const click = async (id) => p.$eval(cue(id), (el) => el.click())
  await click("work")
  const one = await value()
  assert.ok(one > 0 && one < 100)
  await click("while")
  const two = await value()
  assert.ok(two > one)
  await click("lift")
  assert.ok((await value()) > two)
  await p.focus("#mode")
  await key(p, "ArrowLeft")
  assert.equal(await visible(p, "#lift"), false)
  assert.equal(await visible(p, "#while"), true)
  await key(p, "ArrowLeft")
  assert.equal(await visible(p, "#while"), false)
  assert.equal(await visible(p, "#work"), true)
  await key(p, "End")
  assert.equal(await value(), 100)
  assert.equal(await p.$("#intro .cue[aria-expanded=false], .events li[hidden]"), null)
  await click("work")
  assert.ok((await value()) < 100)
  assert.equal(await visible(p, "#projects"), true)
  await p.click(".modes button:first-child")
  assert.equal(await value(), 0)
  assert.equal(await p.$eval("#intro", (el) => el.innerText), initial)
  assert.equal(await p.evaluate(() => scrollY), 0)
  await p.$eval("#mode", (el) => {
    el.value = "99"
    el.dispatchEvent(new Event("input"))
  })
  assert.notEqual(await p.$eval("#mode", (el) => el.getAttribute("aria-valuetext")), "More")
  await p.close()
})

test("the enlarged dock, landscape CV and final article link keep their hit areas", async () => {
  const p = await open(640)
  await p.setViewport({ width: 640, height: 360 })
  assert.ok(
    await p.$eval(cue("cv"), (el) => {
      const r = el.getBoundingClientRect()
      return (
        el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) &&
        r.bottom <= innerHeight - parseFloat(getComputedStyle(document.body, "::after").height) + 1
      )
    }),
  )
  await p.click(cue("cv"))
  assert.ok(await visible(p, "#cv"))
  await p.setViewport({ width: 320, height: 568 })
  await p.reload()
  await p.addStyleTag({ content: "html{font-size:200%}" })
  assert.ok((await bounds(p, "#mode")).width >= 100)
  assert.ok((await bounds(p, "#launch")).bottom < (await bounds(p, ".modes")).top)
  await p.setViewport({ width: 1024, height: 768 })
  await p.goto(root + "writing/build-fast")
  await p.evaluate(async () => {
    await document.fonts.ready
    scrollTo(0, document.body.scrollHeight)
  })
  assert.ok(
    await p.$eval(
      "article aside a",
      (el) =>
        el.getBoundingClientRect().bottom <
        innerHeight - parseFloat(getComputedStyle(document.body, "::after").height),
    ),
  )
  assert.ok(await visible(p, ".back img"))
  assert.equal(await p.$(".back svg"), null)
  await p.close()
})

test("timeline day and ruler level survive a trip to a post", async () => {
  const p = await open(375)
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
  await p.click(".modes button:last-child")
  await p.$eval("#scale button:last-child", (b) => b.click())
  await p.focus(".ruler")
  await key(p, "Home")
  const selected = () => p.$eval(".ruler", (r) => r.getAttribute("aria-valuetext"))
  assert.equal(await selected(), "3 Oct 1999")
  await p.$eval("#writing a", (el) => el.scrollIntoView({ block: "center" }))
  await nav(p, "#writing a")
  await nav(p, ".back")
  assert.equal(await selected(), "3 Oct 1999")
  await p.close()
})

test("Yap, Hoops and Darts keep the same paragraph and line breaks", async (t) => {
  const p = await open()
  t.after(() => p.close())
  const layout = () =>
    p.$eval("#intro", (intro) => {
      const { fontSize, lineHeight } = getComputedStyle(intro)
      const range = document.createRange()
      range.selectNodeContents(intro)
      const box = ({ x, y, width, height }) => [x, y, width, height]
      return {
        fontSize,
        lineHeight,
        sheet: box(intro.closest("main").getBoundingClientRect()),
        paragraph: box(intro.getBoundingClientRect()),
        lines: [...range.getClientRects()].map(box),
      }
    })
  for (const [width, height] of [
    [960, 570],
    [1280, 720],
    [1440, 900],
  ]) {
    await p.setViewport({ width, height })
    await settle(p)
    const yap = await layout()
    for (const mode of ["hoops", "darts", "yap"]) {
      await p.click('#game-picker button[value="' + mode + '"]')
      assert.deepEqual(await layout(), yap, mode + " at " + width + "px")
      if (mode === "yap") continue
      const [left, , span] = yap.paragraph
      const target = await bounds(p, mode === "hoops" ? "#yap-dunk .hoop" : "#target")
      const launcher = await bounds(p, mode === "hoops" ? "#yap-dunk .sticker" : "#dart-trigger")
      assert.ok(target.right < left && launcher.left > left + span)
    }
  }
})

test("homepage games share text restoration and keep their own scores", async (t) => {
  const p = await open()
  t.after(() => p.close())
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
  const choose = (mode) => p.click('#game-picker button[value="' + mode + '"]')
  const drag = async (selector, dx, dy) => {
    const r = await bounds(p, selector)
    const x = r.x + r.width / 2,
      y = r.y + r.height / 2
    await p.mouse.move(x, y)
    await p.mouse.down()
    await p.mouse.move(x + dx, y + dy, { steps: 6 })
    await p.mouse.up()
  }
  assert.equal(await p.$eval("#game-picker [aria-pressed=true]", (el) => el.value), "yap")
  await choose("hoops")
  await p.waitForSelector("#yap-dunk.playable")
  const scale = (await bounds(p, "#yap-dunk .yc")).width / 1000
  await drag("#yap-dunk .sticker", 79 * scale, 107 * scale)
  await p.waitForSelector("#yap-dunk .marks .hit")
  await p.waitForFunction(() =>
    document.querySelector(".game-status").textContent.startsWith("Shot 2"),
  )
  await choose("darts")
  const before = await readingState(p)
  await drag("#dart-trigger", -30, -25)
  await p.waitForSelector("#restore-text", { visible: true })
  assert.equal(await visible(p, "#game-picker"), false)
  await p.click("#restore-text")
  assert.deepEqual(await readingState(p), before)
  assert.equal(await p.$eval("#throws", (el) => el.getAttribute("aria-label")), "4 darts left")
  assert.equal(await p.$eval("#hits", (el) => el.textContent), "0")
  await drag("#dart-trigger", 58, -161)
  await p.waitForFunction(() => document.querySelector("#hits").textContent === "1")
  await p.click(cue("while"))
  assert.equal(await visible(p, "#dart-game"), false)
  await p.click(".modes button:first-child")
  await p.waitForSelector("#game-picker", { visible: true })
  await choose("hoops")
  assert.equal(await p.$$eval("#yap-dunk .marks .hit", (a) => a.length), 1)
  await choose("darts")
  assert.equal(await p.$eval("#hits", (el) => el.textContent), "1")
  await choose("yap")
  assert.equal(await p.$eval("#launch", (el) => getComputedStyle(el).visibility), "visible")
})

test("phones and touch tablets stay in the reading view even on direct game links", async (t) => {
  const p = await open(375, "", true)
  t.after(() => p.close())
  for (const [width, height, hash] of [
    [375, 800, ""],
    [1024, 768, "#hoops"],
    [667, 375, "#darts"],
    [320, 568, "#darts"],
  ]) {
    await p.setViewport({ width, height, hasTouch: true, isMobile: true })
    await p.goto(root + hash)
    await p.evaluate(() => document.fonts.ready)
    assert.equal(await p.$("#game-picker, #dart-game, #yap-dunk"), null)
    assert.equal(await visible(p, "#mode"), true)
    assert.equal(await p.$eval("#launch", (el) => getComputedStyle(el).visibility), "visible")
  }
  assert.ok((await bounds(p, "#intro")).bottom < (await bounds(p, "#launch")).top)
  await p.tap(cue("cv"))
  assert.ok(await visible(p, "#cv"))
})

test("desktop games appear and disappear as the window crosses the desktop breakpoint", async (t) => {
  const p = await open(800, "#darts")
  t.after(() => p.close())
  assert.equal(await p.$("#game-picker"), null)
  for (const mode of ["darts", "hoops"]) {
    await p.setViewport({ width: 1280, height: 800 })
    await p.waitForSelector("#game-picker", { visible: true })
    if (mode === "hoops") await p.click("#game-picker [value=hoops]")
    await p.waitForSelector(mode === "darts" ? "#dart-trigger" : "#yap-dunk.playable")
    await p.setViewport({ width: 800, height: 600 })
    await p.waitForSelector("#game-picker", { hidden: true })
    assert.equal(await visible(p, "#dart-trigger"), false)
    assert.equal(await p.$("#yap-dunk.playable, .dart-mode"), null)
    assert.equal(await visible(p, "#mode"), true)
  }
})
