import { performances } from "./performance.js"
import { games } from "./games/games.js"
import { stretchText } from "./stretch.js"
import { timeline } from "./timeline.js"
import { slingshot } from "./slingshot.js"
import { sliderFeedback } from "./slider.js"

const get = (id) => document.getElementById(id)
const slider = get("mode")
const intro = get("intro")
const { stretch, aim, center } = stretchText(intro.firstElementChild)
const cues = [...intro.querySelectorAll(".cue")]
const ids = cues.map((cue) => cue.getAttribute("aria-controls"))
const storageKey = "yap:reading-v2"
history.scrollRestoration = "manual"
const navigation = performance.getEntriesByType("navigation")[0]?.type
const fromNote =
  document.referrer.startsWith(location.origin + "/") && new URL(document.referrer).pathname !== "/"
const state = { step: 0, inserts: [], y: 0 }
if (navigation === "back_forward" || (navigation !== "reload" && fromNote)) {
  try {
    Object.assign(state, JSON.parse(sessionStorage.getItem(storageKey)))
  } catch {}
}
const calendar = get("calendar") && timeline(get("calendar"), state.calendar)

// Add a stop at the point where each word was opened. The original prose
// stays put on click. Travelling back then undoes the reveals in reverse.
function readingStops() {
  const steps = []
  let open = []
  for (let level = 0; level <= 100; level += 5) {
    if (level < 100) steps.push({ level, open })
    for (const insert of state.inserts) {
      if (insert.level !== level || !ids.includes(insert.id)) continue
      open = [...open, insert.id]
      steps.push({ level, open })
    }
  }
  steps.push({ level: 100, open: ids })
  return steps
}
let stops = readingStops()
const last = () => stops.length - 1
const full = () => state.step === last()
function reflect() {
  const percent = (100 * state.step) / last()
  slider.value = String(percent)
  slider.style.setProperty("--travel", percent + "%")
  slider.setAttribute(
    "aria-valuetext",
    state.step === 0
      ? "Less"
      : full()
        ? "More"
        : `${Math.min(99, Math.max(1, Math.round(percent)))}% detail`,
  )
  get("playing").hidden = !full() || !get("playing").textContent
}

function select(step, instant = false) {
  const wasFull = full()
  state.step = Math.max(0, Math.min(last(), step))
  const index = Math.floor(state.step)
  const from = stops[index],
    to = stops[index + 1] || from
  const fraction = state.step - index
  const level = from.level + (to.level - from.level) * fraction
  const { open } = fraction >= 0.5 && index + 1 < last() ? to : from
  reflect()
  stretch(level, instant, () => {
    const entering = []
    for (const [i, button] of cues.entries()) {
      const id = ids[i],
        part = get(id)
      const show = open.includes(id) && !button.closest(".thought[hidden]")
      if (show && part.hidden) entering.push(part)
      button.setAttribute("aria-expanded", show)
      if (part.matches(".aside-text")) {
        aim(part, Number(show), instant || wasFull || full() || !state.step)
      } else part.hidden = !show
    }
    calendar?.showAll(full())
    return entering
  })
  if (!state.step && !instant) scrollTo(0, 0)
}

intro.addEventListener("click", (event) => {
  const cue = event.target.closest(".cue")
  if (!cue) return
  const before = intro.getBoundingClientRect().top
  const id = cue.getAttribute("aria-controls")
  const opened = get(id)
  const current = stops[Math.round(state.step)]
  const open = !current.open.includes(id)
  const keep = (key) => key !== id && !opened.contains(get(key))
  // A fold at More keeps the rest of the long letter visible.
  if (full()) state.inserts = ids.filter(keep).map((id) => ({ id, level: 100 }))
  else {
    state.inserts = state.inserts.filter((item) => current.open.includes(item.id) && keep(item.id))
    if (open) state.inserts.push({ id, level: current.level })
  }
  const all = current.level === 100 && state.inserts.length === ids.length
  if (all) state.inserts = []
  stops = readingStops()
  state.step = all ? last() : Math.min(19, current.level / 5) + state.inserts.length
  if (current.level === 100 && !all && !state.inserts.length) {
    select(state.step)
    return
  }
  reflect()
  calendar?.showAll(full())
  if (!open) {
    for (const nested of opened.querySelectorAll(".cue")) {
      nested.setAttribute("aria-expanded", false)
      aim(get(nested.getAttribute("aria-controls")), 0, true)
    }
  }

  cue.setAttribute("aria-expanded", open)
  if (opened.matches(".aside-text")) {
    aim(opened, Number(open))
    return
  }
  opened.hidden = !open
  const bottom =
    innerHeight - parseFloat(getComputedStyle(document.documentElement).scrollPaddingBottom)
  const rect = cue.getBoundingClientRect()
  if (rect.top < 20 || rect.bottom > bottom) cue.scrollIntoView({ block: "nearest" })
  if (!opened.hidden) {
    const room = cue.getBoundingClientRect().top - 32
    const overflow = opened.getBoundingClientRect().bottom - bottom
    if (overflow > 0 && room > 0) scrollBy(0, Math.min(room, overflow))
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches && opened.matches(".tangent")) {
      opened.animate(
        [
          { opacity: 0, transform: "translateY(.55em)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 420, easing: "ease-out" },
      )
    }
  }
  center(before)
})

// Keep the stop map stable during a drag, even when it crosses an insertion.
slider.oninput = () => select((slider.valueAsNumber * last()) / 100)
function settle(step) {
  if (Math.round(step) <= 0) {
    state.inserts = []
    stops = readingStops()
  }
  select(Math.round(step))
}
slider.onchange = () => settle(state.step)
slider.onkeydown = (event) => {
  const step = Math.round(state.step)
  const targets = {
    ArrowUp: step + 1,
    ArrowRight: step + 1,
    ArrowLeft: step - 1,
    ArrowDown: step - 1,
    Home: 0,
    End: last(),
    PageDown: step - 4,
    PageUp: step + 4,
  }
  if (!Object.hasOwn(targets, event.key)) return
  event.preventDefault()
  settle(targets[event.key])
}
slider.previousElementSibling.onclick = () => settle(0)
slider.nextElementSibling.onclick = () => settle(last())
select(state.step, true)
sliderFeedback(slider)

scrollTo(0, state.y)
if (state.y) {
  const initial = scrollY
  document.fonts.ready.then(() => {
    if (scrollY === initial) scrollTo(0, state.y)
  })
}
addEventListener("pagehide", () => {
  try {
    sessionStorage.setItem(
      storageKey,
      JSON.stringify({
        ...state,
        step: Math.round(state.step),
        calendar: calendar?.snapshot(),
        y: scrollY,
      }),
    )
  } catch {}
})

async function playing() {
  const info = get("playing")
  try {
    const response = await fetch("/api/nowplaying")
    const track = await response.json()
    info.textContent = track.title
      ? [track.isPlaying ? "Now playing" : "Last played", track.title + " by " + track.artist].join(
          " / ",
        )
      : ""
  } catch {
    info.textContent = ""
  }
  info.hidden = !info.textContent || !full()
}
playing()
setInterval(() => {
  if (!document.hidden && full()) playing()
}, 60000)

const busy = games(slingshot())
performances(slider, busy)
