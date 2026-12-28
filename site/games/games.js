import { fragments } from "../slingshot.js"
import { tumble } from "../tumble.js"
import { darts } from "./darts.js"
import hoopsMarkup from "./hoops.html"
import dartsMarkup from "./darts.html"
import "./hoops.css"
import "./darts.css"

export function games(slingBusy) {
  const desktop = matchMedia(
    "(min-width:960px) and (min-height:570px) and (hover:hover) and (pointer:fine)",
  )
  if (desktop.matches) return desktopGames(slingBusy, desktop)

  // Leave the mobile reading page alone, including visits via game links.
  let busy = slingBusy
  desktop.addEventListener("change", () => {
    busy = desktopGames(slingBusy, desktop)
  }, { once: true })
  return () => busy()
}

function desktopGames(slingBusy, desktop) {
  // Keep the reading cues first in the keyboard order.
  document.body.insertAdjacentHTML("beforeend", dartsMarkup + hoopsMarkup)
  const root = document.getElementById("yap-dunk")
  const el = (name) => root.querySelector("." + name)
  const court = el("yc"),
    sticker = el("sticker"),
    arc = el("arc"),
    prompt = el("prompt"),
    feedback = el("feedback"),
    replay = el("replay")
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const layouts = [
    [865, 332, 113, 302],
    [828, 259, 134, 234],
    [136, 319, 884, 350],
    [166, 247, 864, 280],
    [854, 297, 112, 207],
  ]
  const clamp = (n, a, b) => Math.max(a, Math.min(n, b))
  const move = (node, x, y) => {
    node.style.left = x + "px"
    node.style.top = y + "px"
  }
  let hoop = 0.65,
    sling = 0.75,
    angle = 0,
    faceX = 0,
    faceY = 0
  const showFace = (x, y, deg = 0) => {
    faceX = x
    faceY = y
    angle = deg
    sticker.style.transform =
      "translate(" + x + "px," + y + "px) rotate(" + deg + "deg) scale(" + sling + ")"
  }
  let results = [],
    best = 0,
    phase = "ready",
    drag = null,
    dx = 0,
    dy = 0,
    sx,
    sy,
    hx,
    hy,
    side,
    frame,
    delay,
    scale = 1
  const points = () => results.filter(Boolean).length
  const warning = el("warning")
  const paragraph = document.querySelector("#intro")
  const slider = document.querySelector("#mode")
  const readingControls = slider.parentElement
  replay.classList.add("dock-action")
  readingControls.after(replay)
  function updateDock() {
    const showReplay = enabled && phase === "end"
    replay.hidden = !showReplay
    readingControls.hidden = showReplay || (playingDarts && dartGame.needsDock())
  }
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !replay.hidden) {
      replay.hidden = true
      readingControls.hidden = false
      slider.focus({ preventScroll: true })
    }
  })
  let bounds = [],
    page,
    blocked,
    pieces = [],
    pile,
    enabled = false,
    wake
  const fromHash = () =>
    location.hash === "#darts" ? "darts" : location.hash === "#hoops" ? "hoops" : "yap"
  let mode = fromHash()
  let playingDarts = false
  const picker = document.getElementById("game-picker")
  const dartGame = darts(updateDock)
  function atStart() {
    return (
      slider.valueAsNumber === 0 &&
      !paragraph.hasAttribute("data-changing") &&
      !paragraph.querySelector(
        '[aria-expanded="true"],[data-detail]:not([hidden]),.aside-text:not([hidden]),.tangent:not([hidden])',
      )
    )
  }
  function collapsed() {
    return mode === "hoops" && desktop.matches && atStart()
  }
  function choose(next) {
    if (slingBusy() || phase === "drag" || phase === "flying" || !atStart()) return
    mode = next
    if (mode !== "yap" || fromHash() !== "yap") {
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search + (mode === "yap" ? "" : "#" + mode),
      )
    }
    updateCourt(true)
  }
  window.addEventListener("hashchange", () => {
    choose(fromHash())
  })
  for (const button of picker.querySelectorAll("button")) {
    button.onclick = () => choose(button.value)
  }
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && playingDarts && !event.defaultPrevented) {
      choose("yap")
      picker.querySelector('[value="yap"]').focus({ preventScroll: true })
    }
  })
  function updateCourt(immediate = false) {
    clearTimeout(wake)
    document.documentElement.classList.toggle("game-layout", mode !== "yap" && desktop.matches)
    const visible = desktop.matches && atStart()
    picker.hidden = !visible
    for (const button of picker.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", button.value === mode)
    }
    const active = visible && mode === "darts"
    if (playingDarts !== active) {
      playingDarts = active
      document.documentElement.classList.toggle("dart-mode", active)
      dartGame.show(active)
    }
    if (!collapsed()) {
      if (enabled) {
        enabled = false
        root.inert = true
        root.classList.remove("playable")
        updateDock()
        if (!pile && (phase === "drag" || phase === "flying" || dx || dy)) setup()
      }
      return
    }
    if (enabled) return
    const reveal = () => {
      if (!collapsed()) return
      enabled = true
      root.inert = false
      root.classList.add("playable")
      updateDock()
      measure()
    }
    if (immediate || reduced.matches) reveal()
    else wake = setTimeout(reveal, 380)
  }
  function shatter(x, y, rotation) {
    phase = "broken"
    sticker.disabled = true
    const box = court.getBoundingClientRect()
    pile = true
    tumble(
      pieces,
      { x: box.left + x * scale, y: box.top + y * scale, angle: (rotation * Math.PI) / 180 },
      {
        face: sticker.querySelector("img"),
        size: 92 * scale * sling,
        onRestore() {
          pile = false
          setup()
          if (enabled) (phase === "end" ? replay : sticker).focus({ preventScroll: true })
        },
      },
    )
  }
  function measure() {
    if (pile || !collapsed()) return
    const origin = court.getBoundingClientRect()
    if (!origin.width) return
    const k = 1000 / origin.width
    function rect(r) {
      return {
        l: (r.left - origin.left) * k,
        r: (r.right - origin.left) * k,
        t: (r.top - origin.top) * k,
        b: (r.bottom - origin.top) * k,
      }
    }
    page = rect(paragraph.getBoundingClientRect())
    pieces = fragments(paragraph)
    bounds = pieces.map((piece) => rect(piece.rect))
  }
  // Follow the sticker's outline in its own coordinates, excluding the clear
  // corners and side padding of the square PNG. Rotate it with the visible face.
  const outline = [
    [-29, -20],
    [-27, -32],
    [-19, -41],
    [-8, -46],
    [7, -46],
    [20, -40],
    [28, -27],
    [29, 11],
    [26, 25],
    [17, 39],
    [7, 45],
    [-7, 45],
    [-20, 37],
    [-27, 25],
    [-29, 6],
  ]
  function contact(x, y, angle) {
    if (!page || x < page.l - 47 || x > page.r + 47 || y < page.t - 47 || y > page.b + 47) return
    const c = sling * Math.cos((angle * Math.PI) / 180),
      s = sling * Math.sin((angle * Math.PI) / 180)
    const polygon = outline.map(([a, b]) => [x + a * c - b * s, y + a * s + b * c])
    const xs = polygon.map((p) => p[0]),
      ys = polygon.map((p) => p[1])
    const l = Math.min(...xs),
      r = Math.max(...xs),
      top = Math.min(...ys),
      bottom = Math.max(...ys)
    return bounds.find((box) => {
      if (r < box.l || l > box.r || top > box.b || bottom < box.t) return false
      for (let i = 0; i < polygon.length; i++) {
        const [ax, ay] = polygon[i],
          [bx, by] = polygon[(i + 1) % polygon.length]
        const ex = bx - ax,
          ey = by - ay
        if (ex * ((ex > 0 ? box.b : box.t) - ay) - ey * ((ey > 0 ? box.l : box.r) - ax) < 0)
          return false
      }
      return true
    })
  }
  function save() {
    const data = { results: [...results], best }
    try {
      sessionStorage.setItem("yap:hoops:v1", JSON.stringify(data))
    } catch {}
  }
  function load(data) {
    if (
      !Array.isArray(data?.results) ||
      data.results.length > 5 ||
      !data.results.every((x) => typeof x === "boolean") ||
      !Number.isInteger(data.best) ||
      data.best < 0 ||
      data.best > 5
    )
      return
    if (phase === "flying" || phase === "drag") return
    results = [...data.results]
    best = Math.max(points(), data.best)
    setup()
  }
  function digits(value) {
    const segments = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg"]
    const bars = [
      "M2 0H18L15 3H5Z",
      "M20 1V15L18 17L16 15V5Z",
      "M20 33V19L18 17L16 19V29Z",
      "M2 34H18L15 31H5Z",
      "M0 33V19L2 17L4 19V29Z",
      "M0 1V15L2 17L4 15V5Z",
      "M2 17L5 15H15L18 17L15 19H5Z",
    ]
    return [...String(value).padStart(2, "0")]
      .map(
        (n) =>
          '<svg aria-hidden="true" width="19" height="32" viewBox="0 0 20 34" fill="currentColor">' +
          bars
            .map(
              (path, i) =>
                '<path d="' +
                path +
                '" opacity="' +
                (segments[n].includes("abcdefg"[i]) ? 1 : 0.09) +
                '"/>',
            )
            .join("") +
          "</svg>",
      )
      .join("")
  }
  function score() {
    const fields = root.querySelectorAll(".score b")
    for (const [i, value] of [points(), best].entries()) {
      fields[i].innerHTML = digits(value) + '<span class="announce">' + value + "</span>"
    }
    el("marks").replaceChildren(
      ...Array.from({ length: 5 }, (_, i) => {
        const mark = document.createElement("i")
        mark.className = i >= results.length ? "" : results[i] ? "hit" : "miss"
        return mark
      }),
    )
  }
  function net(stretch = 0, sway = 0) {
    let d = "",
      bindings = ""
    function knot(i, j) {
      const u = i / 6 - 1,
        f = j / 6
      return [
        u * (55 - 17 * Math.sin(f * 2.16)) + sway * f,
        4 + f * (80 + stretch) + (1 - u * u) * (10 - 6 * f),
      ]
    }
    for (let j = 0; j < 6; j++) {
      for (let i = 0; i <= 12; i++) {
        if ((i + j) % 2) continue
        if (i > 0) d += "M" + knot(i, j) + "L" + knot(i - 1, j + 1)
        if (i < 12) d += "M" + knot(i, j) + "L" + knot(i + 1, j + 1)
        if (j === 1) bindings += "M" + knot(i, j) + "l0 2"
      }
    }
    for (let i = 0; i < 12; i += 2)
      d += "M" + knot(i, 6) + "Q" + knot(i + 1, 6).map((v, j) => v + j * 12) + " " + knot(i + 2, 6)
    el("knots").setAttribute("d", bindings)
    el("cord").setAttribute("d", d)
    el("weave").setAttribute("d", d)
  }
  function band(x, y) {
    x /= sling
    y /= sling
    el("elastic").setAttribute(
      "d",
      "M11 -14 L" + (36 + x) + " " + (y - 14) + " M89 -14 L" + (64 + x) + " " + (y - 14),
    )
    el("pouch").setAttribute("transform", "translate(" + (50 + x) + " " + (28 + y) + ")")
  }
  function positionLabels() {
    move(prompt, sx - 90, sy - 46 * sling - 68)
    move(feedback, hx, hy + 92 * hoop + 12)
    move(warning, sx, sy - 50 * sling - 35)
  }
  function setup() {
    clearTimeout(delay)
    cancelAnimationFrame(frame)
    const end = results.length === 5
    ;[sx, sy, hx, hy] = layouts[Math.min(4, results.length)]
    side = Math.sign(sx - hx)
    phase = end ? "end" : "ready"
    dx = dy = 0
    drag = null
    blocked = null
    warning.hidden = true
    for (const name of ["front", "hoop"]) move(el(name), hx, hy)
    for (const name of ["fork", "strap"]) move(el(name), sx, sy)
    sticker.style.opacity = "1"
    sticker.style.pointerEvents = end ? "none" : ""
    sticker.disabled = end
    el("strap").style.display = ""
    prompt.style.display = results.length ? "none" : ""
    positionLabels()
    feedback.textContent = ""
    updateDock()
    arc.replaceChildren()
    band(0, 0)
    net()
    score()
    showFace(sx, sy)
    el("game-status").textContent = end
      ? "Round complete. Play again or press Escape to return to the reading slider."
      : "Shot " +
        (results.length + 1) +
        " of 5. Pull down and " +
        (side > 0 ? "right." : "left.") +
        " Clear the words to score."
  }
  function aim() {
    prompt.style.display = "none"
    dx = clamp(dx, side > 0 ? 812 - sx : 48 - sx, side > 0 ? 952 - sx : 188 - sx)
    const a = 169 / 4100
    const limit = (1 + Math.sqrt(1 + 4 * a * (sy - 49))) / (2 * a)
    dy = clamp(dy, -75, limit)
    band(dx, dy)
    showFace(sx + dx, sy + dy)
    const vx = -dx * 9.5,
      vy = -dy * 13
    let dots = ""
    warning.hidden = true
    for (let i = 1; i < 558; i++) {
      const t = i / 360
      const x = sx + dx + vx * t,
        y = sy + dy + vy * t + 1025 * t * t
      if (y > 610 || x < 0 || x > 1000) break
      if (contact(x, y, -side * 330 * t)) {
        dots +=
          '<path transform="translate(' +
          x +
          " " +
          y +
          ')" d="M-6 -6L6 6 M6 -6L-6 6" fill="none" stroke="#db0000" stroke-width="3" stroke-linecap="round"/>'
        warning.hidden = false
        break
      }
      if (i >= 32 && (i - 32) % 12 === 0)
        dots +=
          '<circle cx="' +
          x +
          '" cy="' +
          y +
          '" r="' +
          (3.2 - t * 1.1) +
          '" fill="#db0000" opacity="' +
          (0.86 - 0.32 * t) +
          '"/>'
      if (y >= hy && vy + 2050 * t > 0 && Math.abs(x - hx) < 62 * hoop) break
    }
    arc.innerHTML = dots
  }
  function shoot() {
    if (phase === "flying" || phase === "end") return
    if (Math.hypot(dx, dy) < 8) {
      setup()
      return
    }
    phase = "flying"
    drag = null
    arc.replaceChildren()
    band(0, 0)
    warning.hidden = true
    measure()
    el("strap").style.display = "none"
    sticker.style.pointerEvents = "none"
    el("elastic").setAttribute("d", "M11 -14 H89")
    let x = sx + dx,
      y = sy + dy,
      vx = -dx * 9.5,
      vy = -dy * 13,
      t = 0,
      hit = -1,
      bank = false,
      rim = false
    const dt = 1 / 360,
      start = performance.now()
    function advance() {
      const oldY = y,
        oldX = x
      t += dt
      x += vx * dt
      y += vy * dt + 1025 * dt * dt
      vy += 2050 * dt
      if (hit >= 0) {
        x += (hx - x) * 0.085
        return
      }
      blocked = contact(x, y, -side * 330 * t)
      if (blocked) return
      const radius = 23 * sling,
        rimRadius = 58 * hoop
      const board = hx - side * (61 * hoop - radius)
      if (
        (oldX - board) * side >= 0 &&
        (x - board) * side < 0 &&
        y > hy - 127 * hoop &&
        y < hy - 10 * hoop
      ) {
        vx = -vx * 0.39
        x = board
        vy *= 0.73
        bank = true
      }
      if (oldY <= hy && y > hy && vy > 0 && Math.abs(x - hx) < rimRadius - radius + 2) {
        hit = t
        vx = 0
        vy = 150
        return
      }
      for (const edge of [hx - rimRadius, hx + rimRadius]) {
        const rx = x - edge,
          ry = y - hy,
          r = Math.hypot(rx, ry)
        if (r >= radius || r < 0.01) continue
        const nx = rx / r,
          ny = ry / r,
          dot = vx * nx + vy * ny
        if (dot >= 0) continue
        x = edge + nx * radius
        y = hy + ny * radius
        vx = (vx - 1.55 * dot * nx) * 0.73
        vy = (vy - 1.55 * dot * ny) * 0.73
        rim = true
      }
    }
    function tick(now) {
      const goal = reduced.matches ? 2.6 : Math.min(2.6, (now - start) / 1000)
      while (!blocked && t < goal && y < 669 && x > -60 && x < 1060) advance()
      const age = t - hit
      if (hit >= 0) {
        net(
          37 * Math.sin(10 * age) * Math.exp(-3 * age),
          -side * 18 * Math.sin(14 * age) * Math.exp(-5 * age),
        )
        showFace(x, y, side * 14 * Math.exp(-age * 10))
      } else showFace(x, y, -side * 330 * t)
      if (!blocked && t < 2.6 && x > -60 && x < 1060 && y < 669) {
        frame = requestAnimationFrame(tick)
        return
      }
      const made = hit >= 0
      results.push(made)
      best = Math.max(best, points())
      score()
      const msg = blocked
        ? "Hit the text!"
        : made
          ? bank
            ? "Banked!"
            : rim
              ? "In!"
              : "Swish!"
          : rim
            ? "Off the rim."
            : "Missed."
      feedback.textContent = msg
      sticker.style.opacity = "0"
      net()
      el("game-status").textContent = msg
      save()
      if (blocked) {
        shatter(x, y, -side * 330 * t)
        return
      }
      delay = setTimeout(
        () => {
          setup()
          if (phase === "end") replay.focus({ preventScroll: true })
          else if (!reduced.matches)
            for (const node of [el("hoop"), el("front"), el("fork"), sticker, el("strap")])
              node.animate(
                [
                  { opacity: 0, translate: "0 9px" },
                  { opacity: 1, translate: "0 0" },
                ],
                { duration: 250 },
              )
        },
        made ? 850 : 640,
      )
    }
    frame = requestAnimationFrame(tick)
  }
  sticker.addEventListener("pointerdown", (e) => {
    if (
      !enabled ||
      !collapsed() ||
      phase !== "ready" ||
      !e.isPrimary ||
      e.button !== 0 ||
      e.pointerType === "touch"
    )
      return
    measure()
    sticker.setPointerCapture(e.pointerId)
    phase = "drag"
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, a: dx, b: dy }
  })
  function pull(e) {
    if (drag?.id !== e.pointerId) return
    dx = drag.a + (e.clientX - drag.x) / scale
    dy = drag.b + (e.clientY - drag.y) / scale
    aim()
  }
  sticker.addEventListener("pointermove", pull)
  sticker.addEventListener("pointerup", (e) => {
    if (e.pointerId === drag?.id) {
      pull(e)
      shoot()
    }
  })
  sticker.addEventListener("lostpointercapture", (e) => {
    if (e.pointerId === drag?.id) setup()
  })
  sticker.addEventListener("keydown", (e) => {
    if (!enabled || !collapsed() || pile) return
    if (e.key === "Escape" && phase !== "flying") {
      setup()
      return
    }
    if (phase !== "ready") return
    if (["Enter", " "].includes(e.key)) {
      e.preventDefault()
      shoot()
      return
    }
    const dir = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[
      e.key
    ]
    if (!dir) return
    e.preventDefault()
    if (!dx && !dy) {
      dx = side * 60
      dy = 76
    }
    const step = e.shiftKey ? 1 : 4
    dx += dir[0] * step
    dy += dir[1] * step
    aim()
  })
  replay.onclick = () => {
    results = []
    setup()
    save()
    sticker.focus({ preventScroll: true })
  }
  function resize() {
    if (!root.clientWidth) return
    scale = Math.min(root.clientWidth / 1000, 1.36, Math.max(0.95, innerHeight / 610))
    hoop = clamp(0.82 / scale, 0.6, 0.82)
    sling = clamp(0.96 / scale, 0.7, 0.9)
    root.style.setProperty("--hoop", hoop)
    root.style.setProperty("--sling", sling)
    document.documentElement.style.setProperty("--game-unit", scale + "px")
    court.style.transform = "scale(" + scale + ")"
    positionLabels()
    showFace(faceX, faceY, angle)
    updateCourt()
    measure()
    if (phase === "drag" || (phase === "ready" && (dx || dy))) aim()
  }
  new ResizeObserver(resize).observe(root)
  window.addEventListener("resize", resize)
  desktop.addEventListener("change", resize)
  const changes = new MutationObserver(() => updateCourt())
  changes.observe(slider, { attributes: true, attributeFilter: ["aria-valuetext"] })
  changes.observe(paragraph, {
    subtree: true,
    attributes: true,
    attributeFilter: ["data-changing", "aria-expanded", "hidden"],
  })
  document.fonts.ready.then(measure)
  setup()
  resize()
  try {
    load(JSON.parse(sessionStorage.getItem("yap:hoops:v1")))
  } catch {}
  updateCourt(true)
  return () => slingBusy() || playingDarts || enabled
}
