import Matter from "matter-js"
const { Engine, Bodies, Body, Composite } = Matter
const reduced = matchMedia("(prefers-reduced-motion: reduce)")
const center = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 })

const transform = ({ x, y }, angle) =>
  `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${angle}rad)`

// Only the copies fall. Keep the original controls, open passages and ruler
// mounted so putting the page back never has to replay a reading gesture.
export function tumble(pieces, impact, { face, size, prop, onRestore }) {
  const main = document.querySelector("main")
  const dock = document.getElementById("dock")
  const restore = document.getElementById("restore-text")
  const focus = document.activeElement
  const scroll = { left: scrollX, top: scrollY, behavior: "instant" }
  const layer = document.createElement("div")
  layer.className = "stage"
  layer.inert = true
  layer.setAttribute("aria-hidden", "true")
  document.body.append(layer)
  const w = innerWidth,
    h = innerHeight
  const engine = Engine.create({ enableSleeping: true })
  const wall = (x, y, w, h) => Bodies.rectangle(x, y, w, h, { isStatic: true })
  Composite.add(engine.world, [
    wall(w / 2, h + 35, w + 200, 70),
    wall(-40, 0, 80, 4 * h),
    wall(w + 40, 0, 80, 4 * h),
  ])
  for (const piece of pieces) {
    const { el, rect } = piece
    const { x, y } = center(rect)
    const distance = Math.hypot(x - impact.x, y - impact.y)
    piece.delay = distance / 1.5
    piece.body = Bodies.rectangle(x, y, Math.min(rect.width, w - 8), rect.height, {
      restitution: 0.22,
      friction: 0.6,
    })
    el.style.width = rect.width + "px"
    el.style.height = rect.height + "px"
    el.classList.add("piece")
    layer.append(el)
  }
  // An elongated projectile can supply its own centre and rectangular body.
  const sprite = prop?.el ?? face.cloneNode()
  const width = prop?.width ?? size ?? face.offsetWidth
  const height = prop?.height ?? width
  sprite.style.width = width + "px"
  sprite.style.height = height + "px"
  sprite.style.transform = ""
  sprite.classList.add("piece")
  layer.append(sprite)
  const body = prop
    ? Bodies.rectangle(prop.x, prop.y, width, height, { restitution: 0.35 })
    : Bodies.circle(impact.x, impact.y, width * 0.4, { restitution: 0.45 })
  Body.setAngle(body, impact.angle ?? 0)
  Composite.add(engine.world, body)
  Body.setVelocity(body, { x: prop ? -3 : 2, y: -4 })
  if (prop) Body.setAngularVelocity(body, -0.11)
  main.inert = true
  document.documentElement.classList.add("tumbled")
  dock.hidden = true
  restore.hidden = false
  restore.focus({ preventScroll: true })
  // Leave a little space around the pill as the words settle.
  const button = restore.getBoundingClientRect()
  const { x, y } = center(button)
  Composite.add(
    engine.world,
    Bodies.rectangle(x, y, button.width + 12, button.height + 12, {
      isStatic: true,
      chamfer: { radius: button.height / 2 },
    }),
  )
  let frame,
    elapsed = 0
  const step = 1000 / 60
  function advance() {
    for (const p of pieces) {
      if (p.released || elapsed < p.delay) continue
      p.released = true
      const dx = p.body.position.x - impact.x
      Body.setVelocity(p.body, {
        x: Math.sign(dx) * (1 + Math.random() * 3),
        y: -Math.random() * 4,
      })
      Body.setAngularVelocity(p.body, (Math.random() - 0.5) * (p.rect.width > 240 ? 0.015 : 0.16))
      Composite.add(engine.world, p.body)
    }
    Engine.update(engine, step)
    elapsed += step
  }
  const start = performance.now()
  function tick(now) {
    const target = reduced.matches ? 6000 : Math.min(6000, now - start)
    while (elapsed < target) advance()
    for (const { el, body } of pieces) el.style.transform = transform(body.position, body.angle)
    sprite.style.transform = transform(body.position, body.angle)
    if (elapsed < 6000) frame = requestAnimationFrame(tick)
  }
  tick(start)

  const listeners = new AbortController()
  const { signal } = listeners
  function finish() {
    if (signal.aborted) return
    listeners.abort()
    cancelAnimationFrame(frame)
    Engine.clear(engine)
    layer.remove()
    restore.hidden = true
    document.documentElement.classList.remove("tumbled")
    main.inert = false
    dock.hidden = false
    onRestore()
    scrollTo(scroll)
    focus?.focus({ preventScroll: true })
  }
  async function reassemble() {
    if (restore.hidden) return
    if (reduced.matches) return finish()
    restore.hidden = true
    cancelAnimationFrame(frame)
    sprite.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 170, fill: "forwards" })
    const animations = pieces.map(({ el, rect, body, delay }) => {
      const angle = Math.atan2(Math.sin(body.angle), Math.cos(body.angle))
      return el.animate(
        [{ transform: transform(body.position, angle) }, { transform: transform(center(rect), 0) }],
        {
          duration: 480,
          delay: Math.min(delay / 2, 210),
          easing: "cubic-bezier(.23,.78,.22,1)",
          fill: "both",
        },
      ).finished
    })
    await Promise.allSettled(animations)
    finish()
  }
  restore.addEventListener("click", reassemble, { signal })
  addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") finish()
    },
    { signal },
  )
  addEventListener("resize", finish, { signal })
  addEventListener("pagehide", finish, { signal })
}
