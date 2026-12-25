import { sliderFeedback } from "./slider.js"

const control = document.getElementById("reading")
if (control) setupZoom(control)

function setupZoom(slider) {
  const bar = slider.parentElement
  const article = bar.closest("article")
  const brief = document.getElementById("brief")
  const body = document.getElementById("passages")
  const passages = [...body.querySelectorAll(".passage")]
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const max = Number(slider.max)
  const levels =
    max === 4
      ? ["brief", "gist", "summary", "condensed", "full"]
      : brief
        ? ["brief", "summary", "full"]
        : ["summary", "full"]
  const labels = {
    brief: "TL;DR",
    gist: "Key points",
    summary: "Summary",
    condensed: "Paragraph summaries",
    full: "Full post",
  }
  const variants = passages.map((p) => [
    ...p.querySelectorAll(":scope > :is(.gist,.summary,.condensed,.full)"),
  ])
  let level = max
  let place
  let motion = []

  function remember() {
    // A round trip through the outline should return to the same line. Once
    // the reader scrolls, use the passage at their new reading position.
    if (!place || Math.abs(scrollY - place.y) > 1) {
      const anchor = passages.findLast((p) => p.getBoundingClientRect().top <= innerHeight * 0.25)
      place = { anchor, offset: anchor?.getBoundingClientRect().top, positions: new Map() }
    }
    place.positions.set(level, scrollY)
  }

  function restore(next) {
    const { anchor, offset, positions } = place
    let y = positions.get(next)
    if (y === undefined) {
      y = 0
      if (anchor && !body.hidden) {
        const top = anchor.getBoundingClientRect().top + scrollY
        y = Math.max(0, top - Math.max(24, offset))
      }
    }
    article.style.removeProperty("--reading-space")
    const available = document.documentElement.scrollHeight - innerHeight
    if (y > available) article.style.setProperty("--reading-space", Math.ceil(y - available) + "px")
    scrollTo(0, y)
    place.y = scrollY
  }

  function setLevel(value) {
    slider.value = value
    slider.style.setProperty("--travel", (100 * value) / max + "%")
    // A little slack keeps a resting finger from alternating between two readings.
    const next = Math.abs(value - level) < 0.55 ? level : Math.round(value)
    const name = levels[next]
    slider.setAttribute("aria-valuetext", labels[name])
    if (next === level) return
    motion.forEach((a) => a.cancel())
    motion = []
    remember()
    const before = passages.map((p) => p.getBoundingClientRect().top)
    const fromBrief = brief && !brief.hidden
    if (brief) brief.hidden = name !== "brief"
    body.hidden = name === "brief"
    const active = variants.map((group) => {
      const selected = group.find((node) => node.classList.contains(name)) ?? group.at(-1)
      for (const node of group) node.hidden = node !== selected
      return selected
    })
    restore(next)
    level = next
    if (reduced.matches) return

    // The text keeps its natural size. Only visible passages move, and
    // a new gesture cancels the preceding transition.
    function reveal(node, delta = 0) {
      motion.push(
        node.animate(
          [
            { opacity: 0.36, transform: `translateY(${delta}px)` },
            { opacity: 1, transform: "none" },
          ],
          { duration: 370, easing: "cubic-bezier(.25,.65,.25,1)" },
        ),
      )
    }
    if (body.hidden) reveal(brief)
    else
      passages.forEach((p, i) => {
        const box = p.getBoundingClientRect()
        if (box.bottom < 0 || box.top > innerHeight) return
        const delta = before[i] - box.top
        // Keep the heading and baseline still when the reader is anchored here.
        if (!fromBrief && Math.abs(delta) < 1) reveal(active[i])
        else reveal(p, fromBrief ? 0 : Math.max(-14, Math.min(14, delta)))
      })
  }

  // The thumb follows the finger continuously and settles on an authored level.
  slider.oninput = () => setLevel(slider.valueAsNumber)
  slider.onchange = () => setLevel(level)
  const step = (delta) => setLevel(Math.min(max, Math.max(0, level + delta)))
  slider.onkeydown = (event) => {
    const keys = {
      ArrowUp: -1,
      ArrowRight: 1,
      PageUp: -1,
      ArrowDown: 1,
      ArrowLeft: -1,
      PageDown: 1,
      Home: -max,
      End: max,
    }
    if (!Object.hasOwn(keys, event.key)) return
    event.preventDefault()
    step(keys[event.key])
  }
  let lastWheel = -Infinity
  bar.addEventListener(
    "wheel",
    (event) => {
      if (!event.deltaY || event.ctrlKey || event.metaKey) return
      const delta = Math.sign(event.deltaY)
      if (level + delta < 0 || level + delta > max) return
      event.preventDefault()
      if (event.timeStamp - lastWheel < 220) return
      lastWheel = event.timeStamp
      step(delta)
    },
    { passive: false },
  )
  slider.previousElementSibling.onclick = () => setLevel(0)
  slider.nextElementSibling.onclick = () => setLevel(max)
  window.addEventListener("resize", () => {
    place = null
  })

  // Reveal the heading before the browser follows an outline link. This
  // also handles a second click on a fragment already in the address bar.
  brief?.addEventListener("click", (event) => {
    if (event.target.closest("a") && !event.metaKey && !event.ctrlKey && !event.shiftKey)
      setLevel(max)
  })
  window.addEventListener("hashchange", () => {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)))
    if (target?.closest("[hidden]")) {
      setLevel(max)
      target.scrollIntoView()
    }
  })
  setLevel(max)
  sliderFeedback(slider)
  bar.hidden = false
}
