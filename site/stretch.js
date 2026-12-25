const reduced = matchMedia("(prefers-reduced-motion: reduce)")
const clamp = (x) => Math.min(1, Math.max(0, x))
function smooth(x) {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}

// While a phrase is in flight, allocate a real fraction of each word's
// width in the line. The glyphs themselves always stay at reading size.
// Keep the same word boundaries at rest. Switching back to a plain text
// node changes kerning and can send the last word of a line back up.
function splitWords(part) {
  const nodes = []
  for (const node of [...part.childNodes]) {
    if (node.classList?.contains("aside-text")) {
      nodes.push(node)
      continue
    }
    const tokens = node.nodeType === Node.TEXT_NODE ? node.data.match(/\s+|\S+/g) || [] : [node]
    for (const token of tokens) {
      const box = document.createElement("span")
      nodes.push(box)
      if (typeof token === "string" && /^\s+$/.test(token)) {
        box.className = "space"
        box.textContent = token
      } else {
        box.className = "gap"
        const ink = document.createElement("span")
        ink.append(token)
        box.append(ink)
      }
    }
  }
  part.replaceChildren(...nodes)
  // In a longer aside, let the first few words arrive while the next
  // few are opening up. This keeps the gap to roughly one phrase.
  const groups = []
  const groupSize = part.matches(".aside-text") ? 1 : 5
  let count = 0
  for (const box of nodes) {
    if (box.classList.contains("aside-text")) continue
    const index = Math.floor(count / groupSize)
    groups[index] ??= []
    groups[index].push(box)
    if (box.className === "gap") count++
  }
  return groups
}

const layouts = new WeakMap()
function prepare(part) {
  if (!layouts.has(part)) layouts.set(part, splitWords(part))
  const groups = layouts.get(part)
  part.hidden = false
  const gaps = groups.flat().filter((box) => box.className === "gap")
  const sizes = gaps.map((box) => box.firstChild.getBoundingClientRect().width)
  gaps.forEach((box, i) => box.style.setProperty("--extent", sizes[i] + "px"))
  part.dataset.stretching = ""
  return groups
}

export function stretchText(letter) {
  const column = letter.parentElement
  const phrases = [...letter.querySelectorAll("span[data-detail]")]
  const blocks = [...letter.querySelectorAll(":scope > [data-detail]")]
  const passages = [...letter.querySelectorAll(":scope > .thought")]
  // Keep the stop after “while.” in place. The second stop should arrive
  // with “lift.” instead of racing ahead of the rest of that sentence.
  for (const aside of letter.querySelectorAll(".aside-text")) {
    const next = aside.nextSibling
    if (!aside.firstChild?.data?.startsWith(". ") || !next?.data?.startsWith(".")) continue
    aside.firstChild.deleteData(0, 1)
    aside.before(".")
    next.deleteData(0, 1)
    aside.append(".")
  }
  const active = new Map()
  let centerMotion,
    frame,
    lastTime,
    level = 0
  function center(before) {
    if (reduced.matches || scrollY > 0 || before === column.getBoundingClientRect().top) return
    centerMotion?.cancel()
    const delta = before - column.getBoundingClientRect().top
    centerMotion = column.animate(
      [{ transform: `translateY(${delta}px)` }, { transform: "none" }],
      { duration: 360, easing: "cubic-bezier(.22,.7,.25,1)" },
    )
  }

  // Preserve the nearest surviving thought when reading below the fold.
  function anchor(next) {
    if (!scrollY) return
    let point
    for (const p of passages) {
      if (p.hidden || +p.dataset.detail > next) continue
      const r = p.getBoundingClientRect()
      if (r.bottom < 0) continue
      if (r.top > innerHeight * 0.35 && point) break
      point = { p, top: r.top }
    }
    return point
  }

  function draw(part, value, done) {
    if (done && (value === 0 || value === 1)) {
      if (value === 1 && !layouts.has(part)) layouts.set(part, splitWords(part))
      delete part.dataset.stretching
      part.hidden = value === 0
      active.delete(part)
      return
    }
    const state = active.get(part)
    state.groups ??= prepare(part)
    const groups = state.groups
    // The slider reserves space before the ink appears. A clicked aside
    // blooms word by word, with overlapping fades through the last syllable.
    const lead = state.aside ? 0.59 : Math.min(0.7, (groups.length - 1) * 0.18)
    groups.forEach((boxes, index) => {
      const start = (lead * index) / Math.max(1, groups.length - 1)
      const local = (value - start) / (1 - lead)
      const room = smooth(local / (state.aside ? 0.39 : 0.64))
      const ink = state.aside ? smooth((local - 0.34) / 0.66) : smooth((local - 0.53) / 0.47)
      for (const box of boxes) {
        box.style.setProperty("--room", room)
        if (box.className === "gap") box.style.setProperty("--ink", ink)
      }
    })
  }

  function tick(time) {
    frame = 0
    const before = column.getBoundingClientRect().top
    const point = anchor(level)
    const dt = Math.min(48, time - lastTime || 16)
    lastTime = time
    for (const [part, state] of active) {
      if (state.value === state.target) {
        if (state.value === 0 || state.value === 1) draw(part, state.value, true)
        continue
      }
      const direction = Math.sign(state.target - state.value)
      const speed = state.aside && direction < 0 ? 1.6 : 1
      const step = (Math.max(0, dt) * speed) / state.duration
      const done = reduced.matches || Math.abs(state.target - state.value) <= step
      state.value = done ? state.target : state.value + direction * step
      draw(part, state.value, done)
      if (!done && !frame) frame = requestAnimationFrame(tick)
    }
    if (point) scrollBy(0, point.p.getBoundingClientRect().top - point.top)
    else center(before)
    if (!frame) delete column.dataset.changing
  }

  function aim(part, target, instant = false) {
    const value = part.hidden ? 0 : 1
    const old = active.get(part)
    if (!old && value === target) return
    if (instant || reduced.matches || part.parentElement.closest("[hidden]")) {
      draw(part, Math.round(target), true)
      return
    }
    const state = old ?? {
      value,
      aside: part.matches(".aside-text"),
      duration: part.hasAttribute("data-detail")
        ? 260
        : Math.min(2400, 800 + part.textContent.length * 8),
    }
    state.target = target
    active.set(part, state)
    if (!frame) {
      column.dataset.changing = ""
      lastTime = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }

  function stretch(next, instant, syncCues) {
    const before = column.getBoundingClientRect().top
    const point = anchor(next)
    const stop = Math.round(next / 5) * 5
    const entering = []
    for (const part of blocks) {
      const hidden = +part.dataset.detail > stop
      if (hidden === part.hidden) continue
      part.hidden = hidden
      if (!hidden && !instant && !reduced.matches) entering.push(part)
    }
    // Measure the whole change, including any sections above the reading position.
    const opened = syncCues()
    if (!instant && !reduced.matches) entering.push(...opened)
    letter.classList.toggle("paragraphs", stop >= 40)
    letter.classList.toggle("more", stop >= 55)
    for (const part of entering.filter((el) => el.getBoundingClientRect().top < innerHeight)) {
      part.animate(
        [
          { opacity: 0, transform: "translateY(.35em)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 430, easing: "ease-out" },
      )
    }
    for (const part of phrases) {
      const progress = clamp(1 + (next - Number(part.dataset.detail)) / 5)
      aim(part, progress, instant)
    }
    level = next
    if (point) scrollBy(0, point.p.getBoundingClientRect().top - point.top)
    else if (!instant) center(before)
  }
  // Scrub the same word geometry on a disposable copy without starting a
  // second animation loop, changing scroll position or writing reading state.
  function sample(next) {
    for (const part of phrases) {
      const value = clamp(1 + (next - Number(part.dataset.detail)) / 5)
      if (!active.has(part)) {
        if (!value && part.hidden) continue
        if (value === 1 && !part.hidden) continue
        active.set(part, { aside: false })
      }
      draw(part, value, true)
    }
  }
  return { stretch, aim, center, sample }
}
