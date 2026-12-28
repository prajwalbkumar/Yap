import { fragments } from "../site/slingshot.js"
import { tumble } from "../site/tumble.js"
import { obstacles, trace } from "./dart-flight.js"

const get = (id) => document.getElementById(id)
const key = "yap:darts:v1"
const starts = [
  [-103, 118],
  [124, 75],
  [-60, 149],
  [93, 134],
  [-142, 61],
]
const sectors = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
function buildBoard() {
  function point(radius, angle) {
    const a = (Math.PI * angle) / 180
    return [Math.sin(a) * radius, -Math.cos(a) * radius]
  }
  function wedge(r, R, mid, fill) {
    const l = mid - 9,
      h = mid + 9
    return (
      '<path fill="' +
      fill +
      '" d="M' +
      point(R, l) +
      "A" +
      R +
      " " +
      R +
      " 0 0 1 " +
      point(R, h) +
      "L" +
      point(r, h) +
      "A" +
      r +
      " " +
      r +
      " 0 0 0 " +
      point(r, l) +
      'Z"/>'
    )
  }
  get("sectors").innerHTML = sectors
    .map((n, i) => {
      const mid = i * 18,
        band = i % 2 ? "#087c65" : "#e0331f"
      const [x, y] = point(221, mid)
      return (
        wedge(82, 202, mid, i % 2 ? "#ffebc4" : "#272421") +
        wedge(117, 133, mid, band) +
        wedge(186, 202, mid, band) +
        '<path d="M' +
        point(85, mid - 9) +
        "L" +
        point(202, mid - 9) +
        '" stroke="#ccbaa0" stroke-width="2"/>' +
        '<text x="' +
        x +
        '" y="' +
        y +
        '" dy=".35em" fill="#fff7e8" font-size="24" font-weight="570" text-anchor="middle">' +
        n +
        "</text>"
      )
    })
    .join("")
}
// The outer white edge of the sticker, in board coordinates. The empty
// margins of the square image and the surrounding bull don't score.
const outline = [
  [-49, -19],
  [-47, -49],
  [-39, -61],
  [-25, -72],
  [-10, -78],
  [16, -78],
  [32, -71],
  [44, -56],
  [50, -37],
  [49, 27],
  [43, 48],
  [31, 64],
  [14, 76],
  [-5, 78],
  [-22, 72],
  [-36, 60],
  [-44, 43],
]
function hit(point) {
  if (!point) return false
  const { x, y } = point
  return outline.every(([a, b], i) => {
    const [c, d] = outline[(i + 1) % outline.length]
    return (c - a) * (y - b) >= (d - b) * (x - a)
  })
}
function readRound() {
  try {
    const data = JSON.parse(sessionStorage.getItem(key))
    if (
      Number.isInteger(data?.best) &&
      data.best >= 0 &&
      data.best <= 5 &&
      Array.isArray(data.shots) &&
      data.shots.length <= 5 &&
      data.shots.every(
        (p) =>
          p === null ||
          (Number.isFinite(p.x) && Number.isFinite(p.y) && Math.hypot(p.x, p.y) < 230),
      )
    )
      return data
  } catch {}
  return { shots: [], best: 0 }
}
export function darts(desktop, updateDock) {
  buildBoard()
  const game = get("dart-game"),
    target = get("target"),
    note = get("dart-note"),
    button = get("dart-trigger")
  const sight = get("sight"),
    projectile = get("in-flight"),
    guide = get("dart-path"),
    warning = get("dart-block"),
    impacts = get("impacts")
  const reduced = matchMedia("(prefers-reduced-motion:reduce)")
  get("dock").append(button)
  button.hidden = true
  const { shots, best: prior } = readRound()
  let best = prior,
    drag,
    aim,
    reticle,
    frame,
    timer,
    phase = "idle",
    origin,
    field,
    lift = 0,
    lateral = 0
  const ended = () => shots.length === starts.length
  const visible = (node, on) => (node.style.display = on ? "" : "none")
  const transform = (node, x, y, angle = 0, k = 1) =>
    node.setAttribute(
      "transform",
      "translate(" + x + " " + y + ") rotate(" + angle + ") scale(" + k + ")",
    )
  const count = () => shots.filter(hit).length
  function save() {
    best = Math.max(best, count())
    try {
      sessionStorage.setItem(key, JSON.stringify({ best, shots }))
    } catch {}
  }
  function paintScore() {
    get("hits").textContent = count()
    get("best-hits").textContent = best
    const left = starts.length - shots.length
    get("throws").setAttribute("aria-label", left + " dart" + (left === 1 ? "" : "s") + " left")
    get("throws").innerHTML = starts
      .map((_, i) => {
        const icon =
          i >= shots.length
            ? '<path d="M3 21 9 15M7 16l2 1 8-9-1-1ZM15 8V4L20 0v4h4l-4 5h-4" fill="currentColor" stroke="currentColor" stroke-width="1.5"/>'
            : hit(shots[i])
              ? '<circle cx="12" cy="12" r="10" fill="#db0000"/><path d="m7 12 3 3 7-7" stroke="white" stroke-width="2.5" fill="none"/>'
              : '<path d="m6 6 12 12M6 18 18 6" stroke="#a59c95" stroke-width="3"/>'
        return '<svg viewBox="0 0 24 24" aria-hidden="true">' + icon + "</svg>"
      })
      .join("")
  }
  function positionDart() {
    if (game.hidden || phase !== "idle") return
    const r = target.getBoundingClientRect(),
      n = note.getBoundingClientRect(),
      unit = 500 / r.width
    if (desktop.matches) {
      const box = button.getBoundingClientRect()
      const length = Math.min(126, innerWidth * 0.112)
      origin = {
        x: (box.left + box.width / 2 - length * 0.47 - r.left - r.width / 2) * unit,
        y: (box.top + box.height / 2 - length * 0.15 - r.top - r.height / 2) * unit,
        k: (length * unit) / 128,
        angle: 17,
        unit,
        cx: r.left + r.width / 2,
        cy: r.top + r.height / 2,
      }
      transform(projectile, origin.x, origin.y, origin.angle, origin.k)
      return
    }
    const space = parseFloat(getComputedStyle(note).paddingLeft)
    origin = {
      x: (n.left + space - 14 - r.left - r.width / 2) * unit,
      y: (n.top + n.height * 0.27 - r.top - r.height / 2) * unit,
      k: (space * unit) / 166,
      angle: 162,
    }
    transform(projectile, origin.x, origin.y, 162, origin.k)
  }
  function reset() {
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    drag = null
    field = null
    lift = lateral = 0
    guide.removeAttribute("d")
    visible(warning, false)
    game.classList.remove("aiming", "throwing")
    phase = ended() ? "end" : "idle"
    button.classList.toggle("again", ended())
    updateDock()
    button.textContent = ended() ? "Play again" : "Drag to aim · Release to throw"
    get("dart-instructions").textContent = desktop.matches
      ? "Drag up to lift the dart and sideways to aim. A red cross means the dart will hit text. Release to throw, or use the arrow keys and Enter."
      : "Aim at the sticker using a drag or the arrow keys. Release or press Enter to throw. Five throws per round."
    note.classList.toggle("result", ended())
    note.textContent = ended()
      ? count() === 5
        ? "Perfect round!"
        : "Round complete"
      : desktop.matches
        ? "Drag up to aim"
        : "Aim for my face!"
    visible(sight, !ended())
    visible(projectile, !ended())
    if (!ended()) {
      const [dx, y] = starts[shots.length]
      const x = desktop.matches ? -dx : dx
      aim = { x, y: desktop.matches ? 148 : y }
      pointAt(aim.x, aim.y)
      positionDart()
    }
    paintScore()
  }
  function pointAt(x, y) {
    const limit = Math.max(1, Math.hypot(x, y) / 216)
    reticle = { x: x / limit, y: y / limit }
    transform(sight, reticle.x, reticle.y)
  }
  function angleAt(p, i) {
    // Turn outer misses along the rim to keep the flight on a narrow screen.
    if (Math.hypot(p.x, p.y) > 107) {
      const radial = (Math.atan2(p.y, p.x) * 180) / Math.PI
      return radial + (p.x > 0 ? 102 : -102)
    }
    return (p.x < 0 ? 180 : 0) + (p.y < 0 ? -1 : 1) * (p.x < 0 ? -1 : 1) * [36, 24, 48, 31, 42][i]
  }
  function addImpact(p, i) {
    const mount = document.createElementNS("http://www.w3.org/2000/svg", "g")
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use")
    use.setAttribute("href", "#dart")
    transform(mount, p.x, p.y, angleAt(p, i), 0.91)
    mount.append(use)
    for (const old of impacts.children) old.style.opacity = ".32"
    impacts.append(mount)
    return use
  }
  function land(p) {
    game.classList.remove("throwing")
    phase = "landed"
    visible(projectile, false)
    const dart = addImpact(p, shots.length)
    shots.push(p)
    save()
    paintScore()
    note.classList.add("result")
    note.textContent = hit(p) ? "Bullseye!" : "Missed!"
    if (!reduced.matches) {
      dart.animate(
        [
          { rotate: "-9deg" },
          { rotate: "6deg" },
          { rotate: "-3deg" },
          { rotate: "1deg" },
          { rotate: "0deg" },
        ],
        { duration: 350 },
      )
      get(hit(p) ? "face-target" : "board").animate(
        [
          { translate: "0 0" },
          { translate: "3px -4px" },
          { translate: "-2px 1px" },
          { translate: "0 0" },
        ],
        { duration: 240 },
      )
    }
    timer = setTimeout(reset, ended() ? 620 : 800)
  }
  function measureWords() {
    const pieces = fragments(get("intro"))
    field = { pieces, words: obstacles(pieces) }
  }
  function aimDesktop() {
    // Upward motion controls both the initial direction and the landing
    // height. Each throw begins at a different angle.
    const rise = [149, 161, 154, 172, 147][shots.length] * Math.min(1, innerHeight / 760)
    aim = { x: -starts[shots.length][0] + lateral * origin.unit, y: 148 * (1 - lift / rise) }
  }
  function route() {
    const { cx, cy, x, y, unit, k } = origin
    const clamp = (n, m) => Math.max(-m, Math.min(m, n))
    return trace(
      {
        x: cx + x / unit + clamp(lateral, 30),
        y: cy + y / unit - clamp(lift * 0.55, 82),
        scale: k / unit,
      },
      {
        x: cx + reticle.x / unit,
        y: cy + reticle.y / unit,
        scale: 0.91 / unit,
      },
      lift,
      field.words,
    )
  }
  function renderDart({ x, y, angle, scale }) {
    const { cx, cy, unit } = origin
    transform(projectile, (x - cx) * unit, (y - cy) * unit, (angle * 180) / Math.PI, scale * unit)
  }
  function preview() {
    const { pose, impact, stop } = route()
    const { cx, cy, unit } = origin
    const start = pose(0),
      mid = pose(stop / 2),
      end = pose(stop)
    renderDart(start)
    // The quadratic control point for just the visible part of the path.
    const controlY = 2 * mid.y - (start.y + end.y) / 2
    const coords = (x, y) => [(x - cx) * unit, (y - cy) * unit].join(" ")
    guide.setAttribute(
      "d",
      "M" + coords(start.x, start.y) + " Q" + coords(mid.x, controlY) + " " + coords(end.x, end.y),
    )
    visible(warning, !!impact)
    if (impact) transform(warning, (impact.x - cx) * unit, (impact.y - cy) * unit, 0, unit)
    const hint = impact ? "Aim higher" : phase === "keys" ? "Enter to throw" : "Release to throw"
    if (note.textContent !== hint) note.textContent = hint
  }
  function breakText(impact, pose) {
    game.classList.remove("throwing")
    phase = "broken"
    visible(projectile, false)
    // A spent dart that never reached the board has no landing coordinates.
    shots.push(null)
    save()
    paintScore()
    note.textContent = "Hit the text!"
    const el = document.createElementNS("http://www.w3.org/2000/svg", "svg")
    el.setAttribute("viewBox", "0 -20 128 40")
    el.append(projectile.firstElementChild.cloneNode(true))
    const width = 128 * pose.scale
    tumble(field.pieces, impact, {
      prop: {
        el,
        width,
        height: 40 * pose.scale,
        x: pose.x + (width / 2) * Math.cos(pose.angle),
        y: pose.y + (width / 2) * Math.sin(pose.angle),
      },
      onRestore: reset,
    })
  }
  function desktopFlight(p) {
    measureWords()
    const { pose, impact, stop } = route()
    const start = performance.now()
    function advance(now) {
      const t = reduced.matches ? stop : Math.min(stop, Math.max(0, (now - start) / 680))
      if (t < stop) {
        renderDart(pose(t))
        frame = requestAnimationFrame(advance)
      } else if (impact) breakText(impact, pose(stop))
      else land(p)
    }
    advance(start)
  }
  function fire() {
    drag = null
    game.classList.replace("aiming", "throwing")
    phase = "flight"
    visible(sight, false)
    note.classList.add("result")
    note.textContent = ""
    button.textContent = "Throwing…"
    const p = reticle
    guide.removeAttribute("d")
    visible(warning, false)
    if (desktop.matches) return desktopFlight(p)
    if (reduced.matches) return land(p)
    const start = performance.now(),
      turn = ((angleAt(p, shots.length) - 162 + 540) % 360) - 180
    function advance(now) {
      const t = Math.min(1, Math.max(0, (now - start) / 320)),
        u = 1 - (1 - t) ** 1.6
      transform(
        projectile,
        origin.x + (p.x - origin.x) * u,
        origin.y + (p.y - origin.y) * u - 60 * Math.sin(t * Math.PI),
        162 + turn * u,
        origin.k + (0.91 - origin.k) * u,
      )
      if (t === 1) land(p)
      else frame = requestAnimationFrame(advance)
    }
    frame = requestAnimationFrame(advance)
  }
  function track(now, release = false) {
    if (!drag) return
    const t = (now - drag.start) / 1000
    const drift = reduced.matches ? 0 : (14 + shots.length * 7) * Math.min(1, t * 2)
    pointAt(aim.x + drift * Math.sin(4.8 * t), aim.y + drift * 0.82 * Math.sin(6.1 * t))
    if (desktop.matches && !release) preview()
    if (!release) frame = requestAnimationFrame(track)
  }
  function down(e) {
    if (!e.isPrimary || e.button !== 0 || game.hidden || !["idle", "keys"].includes(phase)) return
    phase = "aim"
    e.currentTarget.setPointerCapture(e.pointerId)
    drag = {
      id: e.pointerId,
      lift,
      lateral,
      x: e.clientX,
      y: e.clientY,
      ox: aim.x,
      oy: aim.y,
      start: performance.now(),
      unit: 500 / Math.min(360, target.getBoundingClientRect().width),
    }
    game.classList.add("aiming")
    if (desktop.matches) measureWords()
    button.textContent = "Release to throw"
    track(drag.start)
  }
  function move(e) {
    if (drag?.id !== e.pointerId) return
    if (desktop.matches) {
      lateral = drag.lateral + e.clientX - drag.x
      lift = drag.lift + drag.y - e.clientY
      aimDesktop()
      return
    }
    aim = {
      x: drag.ox + (e.clientX - drag.x) * drag.unit,
      y: drag.oy + (e.clientY - drag.y) * drag.unit,
    }
  }
  for (const pad of [game, button]) {
    pad.addEventListener("pointerdown", down)
    pad.addEventListener("pointermove", move)
    pad.addEventListener("pointerup", (e) => {
      if (drag?.id !== e.pointerId) return
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 4) {
        reset()
        return
      }
      move(e)
      cancelAnimationFrame(frame)
      track(performance.now(), true)
      fire()
    })
    const cancel = (e) => {
      if (drag?.id === e.pointerId) reset()
    }
    pad.addEventListener("pointercancel", cancel)
    pad.addEventListener("lostpointercapture", cancel)
  }
  button.onclick = (e) => {
    if (phase === "end") {
      shots.length = 0
      impacts.replaceChildren()
      save()
      reset()
    } else if (e.detail === 0 && phase === "keys") fire()
    else if (phase === "idle" && !desktop.matches) note.textContent = "Drag to aim"
  }
  window.addEventListener("keydown", (e) => {
    if (game.hidden) return
    if (desktop.matches && e.target.closest?.(".modes")) return
    if (e.key === "Escape" && (phase === "aim" || phase === "keys")) {
      e.preventDefault()
      reset()
      return
    }
    if (phase !== "idle" && phase !== "keys") return
    const dir = { ArrowUp: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowDown: [0, 1] }[
      e.key
    ]
    if (!dir) return
    e.preventDefault()
    phase = "keys"
    button.focus({ preventScroll: true })
    button.textContent = "Enter to throw"
    const step = e.shiftKey ? 3 : 12
    if (desktop.matches) {
      if (!field) measureWords()
      game.classList.add("aiming")
      lateral += (dir[0] * step) / origin.unit
      lift -= dir[1] * step
      aimDesktop()
      pointAt(aim.x, aim.y)
      preview()
      return
    }
    pointAt(reticle.x + step * dir[0], reticle.y + step * dir[1])
    aim = reticle
  })
  window.addEventListener("blur", () => {
    if (drag) reset()
  })
  function resize() {
    if (game.hidden) return
    if (drag || phase === "flight" || phase === "keys") reset()
    else positionDart()
  }
  new ResizeObserver(resize).observe(game)
  new ResizeObserver(positionDart).observe(target)
  shots.forEach((p, i) => {
    if (p) addImpact(p, i)
  })
  return {
    needsDock: () => !desktop.matches || phase === "end",
    show(active) {
      button.hidden = game.hidden = !active
      reset()
    },
  }
}
