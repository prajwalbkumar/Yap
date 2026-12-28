import { rig, fragments } from "./slingshot.js"
import { stretchText } from "./stretch.js"

const reduced = matchMedia("(prefers-reduced-motion: reduce)")
const root = document.documentElement
const clamp = (n) => Math.min(1, Math.max(0, n))
function ease(n) {
  const x = clamp(n)
  return x * x * (3 - 2 * x)
}
const at = (node, x, y) => (node.style.transform = `translate(${x}px, ${y}px)`)
function place(node, original) {
  const r = original.getBoundingClientRect()
  Object.assign(node.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px" })
}

// The words in the original promise keep one baseline. Only the two
// asides take up more space as they open, so the line stays centered.
function greeting(stage) {
  const sheet = document.createElement("div")
  sheet.className = "home"
  sheet.innerHTML = `<div class="salute"><span>I’ll </span><span class="addition">try to </span><span>keep it </span><span class="addition">relatively </span><span>short.</span></div>`
  const line = sheet.firstElementChild
  for (const part of line.children) {
    const letters = [...part.textContent].map((char) => {
      const letter = document.createElement("i")
      letter.textContent = char
      return letter
    })
    part.replaceChildren(...letters)
  }
  stage.append(sheet)

  // Fit the longest reading once, before any of the shorter ones appear.
  const width = line.getBoundingClientRect().width
  const style = getComputedStyle(sheet)
  const available =
    sheet.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
  if (width > available) {
    line.style.fontSize = (parseFloat(getComputedStyle(line).fontSize) * available) / width + "px"
  }
  const [tryTo, relatively] = [...line.querySelectorAll(".addition")].map((part) => ({
    part,
    width: part.getBoundingClientRect().width,
  }))
  const stop = line.lastElementChild.lastElementChild.getBoundingClientRect()
  const target = { x: stop.left + stop.width / 2, y: stop.top + stop.height / 2 }
  const letters = [...line.querySelectorAll("i")].map((letter) => {
    const r = letter.getBoundingClientRect()
    const dx = r.left + r.width / 2 - target.x
    const dy = r.top + r.height / 2 - target.y
    return { letter, dx, delay: Math.hypot(dx, dy) * 0.38 }
  })

  function bloom(part, progress) {
    const chars = part.children
    for (let i = 0; i < chars.length; i++) {
      chars[i].style.opacity = ease((progress - (0.65 * i) / chars.length) / 0.35)
    }
  }
  function insert({ part, width }, progress) {
    // Give the next letter breathing room before fading it in.
    part.style.width = progress >= 1 ? "" : width * ease(progress / 0.9) + "px"
    bloom(part, (progress - 0.3) / 0.7)
  }

  const impact = 2800
  return {
    impact,
    target,
    draw(time) {
      if (time < impact) {
        line.style.opacity = ease(time / 200)
        insert(tryTo, (time - 620) / 520)
        insert(relatively, (time - 1520) / 650)
        return
      }
      // Release the clipping edges before the letters leave the sentence.
      line.classList.add("scattered")
      letters.forEach(({ letter, dx, delay }, i) => {
        const t = Math.max(0, time - impact - delay) / 1000
        const x = (dx * 0.85 + Math.sin(i * 7) * 145) * t
        const y = (1100 * t - 200 - 180 * Math.cos(i * 4)) * t
        letter.style.transform = `translate(${x}px,${y}px) rotate(${Math.sin(i * 5) * t * 5}rad)`
        letter.style.opacity = 1 - ease((t - 0.16) / 0.45)
      })
    },
  }
}

// Only the opening paragraph gets a slider rehearsal. Mid-article, the
// boomerang plays against the words already visible in the reader's viewport.
function paragraph(stage, slider) {
  const sheet = document.createElement("div")
  sheet.className = "home"
  const prose = document.createElement("div")
  prose.className = "prose"
  const copy = document.querySelector(".opening").cloneNode(true)
  for (const el of copy.querySelectorAll(".tangent,.aside-text,:scope > [hidden]")) el.remove()
  for (const cue of copy.querySelectorAll(".cue")) cue.removeAttribute("aria-controls")
  prose.append(copy)
  sheet.append(prose)
  const track = document.createElement("div")
  track.className = "modes sample-track"
  const thumb = slider.cloneNode()
  thumb.removeAttribute("id")
  track.append(thumb)
  place(track, slider)
  stage.append(sheet, track)
  const { sample } = stretchText(copy)
  return {
    prose,
    draw(time) {
      const level = 30 * ease(time / 1600)
      thumb.value = level
      thumb.style.setProperty("--travel", level + "%")
      sample(level)
    },
  }
}

// Use the real fork, pouch, elastic and gravity. Position is a function
// of time so the return trip follows the outgoing arc exactly.
function flight(stage, target, entry) {
  const source = document.querySelector("#launch .sling")
  const sling = source.cloneNode(true)
  place(sling, source)
  stage.append(sling)
  const { face, band, pouch, aim, dots, restPoint, scale, setPull, fall } = rig(sling)
  const unit = scale()
  const r = face.getBoundingClientRect()
  // On phones the full stop can be closer to the edge than half a sticker.
  const hitX = entry ? Math.min(target.x, innerWidth - r.width * 0.58) : target.x
  const dx = hitX - r.left - r.width / 2
  const dy = target.y - r.top - r.height / 2
  const reach = Math.min(unit * 22, (innerWidth - r.right + r.width * 0.15) * 0.75)
  const pullX = -Math.sign(dx) * Math.min(reach, Math.abs(dx) * 0.09)
  const pullY = 30 * unit
  // Keep the face below the words until impact, even on short phone screens.
  const arcHeight = entry ? Math.min(fall(0.46), Math.abs(dy) * 0.45) : fall(0.46)
  const arc = (t) => ({
    x: pullX + (dx - pullX) * t,
    y: pullY + (dy - pullY) * t - arcHeight * t * (1 - t),
  })
  return (ms) => {
    const tension = ease((ms + 1040) / 500)
    aim.style.display = ms < -460 && tension > 0 ? "" : "none"
    if (ms < -460) {
      setPull(
        { x: restPoint.x + (pullX * tension) / unit, y: restPoint.y + (pullY * tension) / unit },
        unit,
      )
      aim.style.opacity = tension
      dots.forEach((dot, i) => {
        const pos = arc(0.16 + i * 0.072)
        dot.setAttribute("cx", restPoint.x + pos.x / unit)
        dot.setAttribute("cy", restPoint.y + pos.y / unit)
      })
      return
    }
    band.setAttribute("d", "M11 -14 H89")
    pouch.style.display = "none"
    const progress = 1 + ms / 460
    const pos = arc(Math.min(1, progress))
    const t = Math.max(0, ms) / 1000
    const x = pos.x + t * (dx * 0.28 + 80)
    const y = pos.y - t * 250 + fall(t)
    face.style.transform = `translate(${x}px,${y}px) rotate(${-progress * 320}deg)`
    if (entry && ms > 0) {
      // Rebound from the word and settle back into the pouch.
      const back = clamp(ms / 720)
      const lift = 4 * back * (1 - back)
      const x = dx * (1 - back) ** 2 + (dx * 0.32 + (dx > 0 ? 0 : 45)) * lift
      const y = dy * (1 - back) - lift * Math.min(130, innerHeight * 0.16)
      face.style.transform = `translate(${x}px,${y}px) rotate(${-320 - 400 * back}deg)`
      if (back > 0.98) setPull(restPoint, unit)
    }
  }
}

function burst(stage, prose, target) {
  const pieces = fragments(prose)
  const debris = document.createElement("div")
  debris.className = "debris"
  stage.append(debris)
  for (const [i, { el, rect }] of pieces.entries()) {
    el.classList.add("piece")
    Object.assign(el.style, { width: rect.width + "px", height: rect.height + "px" })
    debris.append(el)
    const dx = rect.left + rect.width / 2 - target.x
    const dy = rect.top + rect.height / 2 - target.y
    pieces[i].delay = Math.hypot(dx, dy) * 0.35
  }
  return (ms) => {
    pieces.forEach(({ el, rect, delay }, i) => {
      const t = Math.max(0, ms - delay) / 1000
      const x = rect.left + (rect.left - target.x + 80 * Math.sin(i * 7)) * t * 0.55
      const y = rect.top + t * (900 * t - 105 - 160 * Math.sin(i * 3.5))
      el.style.transform = `translate(${x}px,${y}px) rotate(${t * Math.cos(i * 5) * 1.9}rad)`
      el.style.opacity = ease(ms / 90)
    })
  }
}

export function performances(slider, busy) {
  const column = document.querySelector(".home .column")
  const launch = document.querySelector("#launch")
  const dock = document.querySelector(".bottom")
  let timer,
    current,
    down = false
  function arm() {
    clearTimeout(timer)
    if (document.hidden || reduced.matches || down) return
    timer = setTimeout(() => {
      if (busy() || current || !getSelection().isCollapsed) return arm()
      play(false)
    }, 60000)
  }

  function play(entry) {
    const stage = document.createElement("div")
    stage.className = "performance"
    stage.dataset.scene = entry ? "entry" : "idle"
    stage.inert = true
    stage.setAttribute("aria-hidden", "true")
    document.body.append(stage)
    const intro = entry ? greeting(stage) : null
    const preview =
      !entry &&
      !slider.valueAsNumber &&
      !scrollY &&
      column.clientHeight < innerHeight * 0.5 &&
      paragraph(stage, slider)
    const prose = preview ? preview.prose : column
    const target = intro
      ? intro.target
      : {
          x: innerWidth / 2,
          y: Math.min(innerHeight * 0.45, launch.getBoundingClientRect().top - 40),
        }
    const fly = flight(stage, target, entry)
    const impact = intro?.impact ?? 2400
    const peak = impact + 650
    let frame,
      start,
      scatter,
      rewind,
      time = 0
    if (!entry) root.classList.add("rehearsing")
    if (preview) root.classList.add("sampling")

    function finish(fade = 0) {
      cancelAnimationFrame(frame)
      const nodes = [stage, column, ...(entry ? [dock] : [launch]), ...(preview ? [slider] : [])]
      const opacity = fade && nodes.map((el) => getComputedStyle(el).opacity)
      root.classList.remove("arriving", "rehearsing", "sampling")
      column.style.opacity = dock.style.opacity = launch.style.opacity = ""
      current = null
      if (fade) {
        nodes.forEach((el, i) => {
          const a = el.animate([{ opacity: opacity[i] }, { opacity: i ? 1 : 0 }], {
            duration: fade,
            easing: "ease-in-out",
          })
          if (!i) a.onfinish = () => stage.remove()
        })
      } else stage.remove()
      arm()
    }

    current = (input) => {
      if (!input || reduced.matches) return finish()
      if (entry) return finish(320)
      // Let movement unwind the boomerang. Deliberate clicks and scrolling
      // hand control to the live page even during the rewind.
      if (input === "pointermove") {
        rewind ??= {
          from: time,
          start: performance.now(),
          duration: Math.min(1480, 500 + time * 0.36),
        }
      } else finish(480)
    }
    function tick(now) {
      start ??= now
      const elapsed = now - start
      if (rewind) {
        const progress = (now - rewind.start) / rewind.duration
        if (progress >= 1) return finish()
        time = rewind.from * (1 - ease(progress))
      } else {
        time = entry ? elapsed : peak - Math.abs(elapsed - peak)
        if (elapsed >= (entry ? impact + 910 : 2 * peak)) return finish()
      }
      if (intro) {
        intro.draw(time)
        column.style.opacity = dock.style.opacity = ease((time - impact - 235) / 600)
        launch.style.opacity = 0
      }
      if (preview) preview.draw(time)
      fly(time - impact)
      if (!entry) {
        const ms = time - impact
        if (ms >= 0 && !scatter) scatter = burst(stage, prose, target)
        if (scatter) {
          prose.style.opacity = 1 - ease(ms / 90)
          scatter(ms)
        }
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }

  // A touch can synthesize a click on the newly revealed paragraph.
  // Consume only the gesture that skipped the entrance.
  let skipping = false
  addEventListener(
    "click",
    (event) => {
      if (!skipping || !event.detail) return
      skipping = false
      event.preventDefault()
      event.stopImmediatePropagation()
    },
    true,
  )

  let width = innerWidth
  let height = innerHeight
  function activity(event) {
    // Mobile Chrome reports a resize when it first applies the viewport meta tag.
    if (event.type === "resize") {
      if (width === innerWidth && height === innerHeight) return
      width = innerWidth
      height = innerHeight
    }
    if (event.type === "pointerdown") {
      skipping = root.classList.contains("arriving")
      down = true
    }
    if (["pointerup", "pointercancel", "blur"].includes(event.type)) down = false
    if (root.classList.contains("arriving") && event.type === "pointermove") return
    current?.(event.type)
    arm()
  }
  for (const event of [
    "pointermove",
    "pointerdown",
    "pointerup",
    "pointercancel",
    "keydown",
    "wheel",
    "scroll",
    "focusin",
    "blur",
    "resize",
  ]) {
    addEventListener(event, activity, { capture: true, passive: true })
  }
  function pause() {
    current?.()
    down = false
    clearTimeout(timer)
  }
  addEventListener("pagehide", pause)
  addEventListener("pageshow", arm)
  document.addEventListener("visibilitychange", () => (document.hidden ? pause() : arm()))
  reduced.addEventListener("change", () => (reduced.matches ? pause() : arm()))
  if (root.classList.contains("arriving") && !reduced.matches) {
    try {
      sessionStorage.setItem("yap:entry", "1")
    } catch {}
    // Measure the final typeface, including both insertions, before setting
    // the widths and the point the sticker must hit. Input still skips entry
    // while the font is in transit, and a stalled font can't hide the page.
    const skip = () => {
      clearTimeout(timeout)
      root.classList.remove("arriving")
      current = null
      arm()
    }
    current = skip
    const timeout = setTimeout(skip, 1500)
    document.fonts.load('450 46px "Inter"').then(
      () => {
        if (current !== skip) return
        clearTimeout(timeout)
        if (root.classList.contains("arriving") && !reduced.matches) play(true)
        else skip()
      },
      () => {
        if (current === skip) skip()
      },
    )
  } else arm()
}
