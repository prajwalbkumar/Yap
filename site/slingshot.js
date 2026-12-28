import { tumble } from "./tumble.js"

const reduced = matchMedia("(prefers-reduced-motion: reduce)")
const center = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 })

// Measure the painted words, keeping list entries intact as little blocks.
export function fragments(main) {
  const pieces = []
  const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  for (let text = walker.nextNode(); text; text = walker.nextNode()) {
    const parent = text.parentElement
    if (!parent.getClientRects().length || parent.closest("li,.ruler")) continue
    const style = getComputedStyle(parent)
    for (const match of text.data.matchAll(/\S+/g)) {
      range.setStart(text, match.index)
      range.setEnd(text, match.index + match[0].length)
      const rect = range.getBoundingClientRect()
      if (!rect.width || rect.bottom <= 0 || rect.top >= innerHeight) continue
      const el = document.createElement("span")
      el.textContent = match[0]
      Object.assign(el.style, {
        fontFamily: style.fontFamily,
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        fontVariationSettings: style.fontVariationSettings,
        letterSpacing: style.letterSpacing,
        color: style.color,
        textDecoration: style.textDecoration,
        whiteSpace: "nowrap",
        lineHeight: rect.height + "px",
      })
      pieces.push({ el, rect })
    }
  }
  for (const item of main.querySelectorAll("li,.ruler")) {
    const rect = item.getBoundingClientRect()
    if (!rect.width || rect.bottom <= 0 || rect.top >= innerHeight) continue
    const el = document.createElement("div")
    el.className = item.parentElement.className
    const clone = item.cloneNode(true)
    el.append(clone)
    for (const node of el.querySelectorAll("[id]")) node.removeAttribute("id")
    if (item.matches(".ruler")) {
      el.className = ""
      clone.firstElementChild.style.transform = `translateX(-${item.scrollLeft}px)`
    }
    pieces.push({ el, rect })
  }
  return pieces
}

export function rig(launch) {
  const face = launch.querySelector("img")
  const band = launch.querySelector(".elastic")
  const pouch = launch.querySelector(".pouch")
  const aim = launch.querySelector(".aim")
  aim.replaceChildren()
  const dots = Array.from({ length: 9 }, (_, i) => {
    const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle")
    dot.setAttribute("r", 3 - i * 0.18)
    dot.setAttribute("opacity", 0.9 - i * 0.08)
    aim.append(dot)
    return dot
  })
  // SVG units. The sticker starts between the prongs with no extension.
  const restPoint = { x: 50, y: -14 }
  const seatDepth = 42
  const fall = (t) => 750 * t * t
  const scale = () => launch.getBoundingClientRect().width / 100
  function setPull({ x, y }, unit) {
    band.setAttribute("d", `M11 -14 L${x - 14} ${y} M89 -14 L${x + 14} ${y}`)
    pouch.style.display = ""
    pouch.setAttribute("transform", `translate(${x} ${y + seatDepth})`)
    face.style.transform = `translate(${(x - restPoint.x) * unit}px,${(y - restPoint.y) * unit}px)`
  }

  // The same spring velocity drives the dots and the shot. Only a tap
  // or keyboard activation gets a preset target.
  function trajectory(pull, unit, target) {
    const origin = center(face.getBoundingClientRect())
    if (pull === restPoint) {
      const duration = 0.5
      return {
        origin,
        vx: (target.x - origin.x) / duration,
        vy: (target.y - origin.y - fall(duration)) / duration,
      }
    }
    const spring = Math.max(24, innerWidth / 40)
    return {
      origin,
      vx: (restPoint.x - pull.x) * unit * spring,
      vy: (restPoint.y - pull.y) * unit * spring,
    }
  }

  function guide(pull, unit) {
    const { vx, vy } = trajectory(pull, unit, { x: innerWidth / 2, y: innerHeight / 2 })
    const step = Math.min(0.04, 25 / Math.hypot(vx, vy))
    aim.style.display = ""
    for (const [i, dot] of dots.entries()) {
      const t = (i + 2.5) * step
      dot.setAttribute("cx", pull.x + (vx * t) / unit)
      dot.setAttribute("cy", pull.y + (vy * t + fall(t)) / unit)
    }
  }
  return {
    face,
    band,
    pouch,
    aim,
    dots,
    seatDepth,
    restPoint,
    scale,
    setPull,
    trajectory,
    fall,
    guide,
  }
}

export function slingshot() {
  const main = document.querySelector("main")
  const launch = document.querySelector("#launch")
  const { face, band, pouch, aim, seatDepth, restPoint, scale, setPull, trajectory, fall, guide } =
    rig(launch)
  const dock = document.querySelector("#dock")
  let drag,
    frame,
    active = false
  function rest() {
    aim.style.display = "none"
    setPull(restPoint, scale())
  }
  rest()
  function reset() {
    cancelAnimationFrame(frame)
    active = false
    drag = null
    rest()
  }

  function fire(pull = restPoint) {
    if (active || dock.hidden) return
    aim.style.display = "none"
    const pieces = fragments(main)
    if (!pieces.length) return rest()
    active = true
    function impact(point) {
      active = false
      tumble(pieces, point, { face, onRestore: rest })
    }
    const target =
      pull === restPoint
        ? center(pieces[Math.floor(pieces.length / 2)].rect)
        : { x: innerWidth / 2, y: innerHeight / 2 }
    if (reduced.matches) {
      impact(target)
      return
    }
    const unit = scale()
    const radius = face.offsetWidth * 0.32
    const { origin, vx, vy } = trajectory(pull, unit, target)
    band.setAttribute("d", "M11 -14 H89")
    pouch.style.display = "none"
    const start = performance.now()
    let t = 0
    function fly(now) {
      // Small substeps prevent a quick throw passing through a line of type.
      do {
        t += 1 / 240
        const x = origin.x + vx * t,
          y = origin.y + vy * t + fall(t)
        face.style.transform = `translate(${x - origin.x + (pull.x - restPoint.x) * unit}px,${y - origin.y + (pull.y - restPoint.y) * unit}px) rotate(${t * 6}rad)`
        const hit = pieces.some(
          ({ rect: r }) =>
            x >= r.left - radius &&
            x <= r.right + radius &&
            y >= r.top - radius &&
            y <= r.bottom + radius,
        )
        if (hit || reduced.matches) {
          impact({ x, y })
          return
        }
        if (x < -25 || x > innerWidth + 25 || y > innerHeight + 80 || t > 3) {
          reset()
          return
        }
      } while (t < (now - start) / 1000)
      frame = requestAnimationFrame(fly)
    }
    fly(start)
  }
  launch.onpointerdown = (e) => {
    if (active || drag || e.button !== 0) return
    launch.setPointerCapture(e.pointerId)
    const unit = scale()
    const bounds = launch.getBoundingClientRect()
    drag = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      unit,
      // The sticker has transparent sides. Keep the portrait and the seat in view.
      left: 32 - bounds.left / unit,
      top: -66 + 47 - bounds.top / unit,
      right: (innerWidth - bounds.left - 4) / unit - 32,
      bottom: (innerHeight - bounds.top - 4) / unit - 66 - seatDepth - 8,
    }
  }
  launch.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    if (!drag.pull && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) return
    const x = restPoint.x + (e.clientX - drag.x) / drag.unit
    const y = restPoint.y + (e.clientY - drag.y) / drag.unit
    drag.pull = {
      x: Math.max(drag.left, Math.min(drag.right, x)),
      y: Math.max(drag.top, Math.min(drag.bottom, y)),
    }
    setPull(drag.pull, drag.unit)
    guide(drag.pull, drag.unit)
  }
  launch.onpointerup = (e) => {
    if (drag?.id !== e.pointerId) return
    const { pull } = drag
    drag = null
    fire(pull)
  }
  launch.onlostpointercapture = (event) => {
    if (drag?.id === event.pointerId) reset()
  }
  launch.onpointercancel = () => {
    if (drag) reset()
  }
  launch.onclick = (e) => {
    if (!e.detail) fire()
  }
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && (active || drag)) reset()
  })
  addEventListener("resize", () => {
    if (active || drag) reset()
    else rest()
  })
  return () => active || !!drag || dock.hidden
}
