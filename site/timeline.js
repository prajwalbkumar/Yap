const day = 86400000
const scales = ["year", "month", "day"]
const asNumber = (date, level) =>
  [
    date.getUTCFullYear(),
    date.getUTCFullYear() * 12 + date.getUTCMonth(),
    Math.floor(date.getTime() / day),
  ][level]
const dateAt = (n, level) =>
  new Date([Date.UTC(n, 0), Date.UTC(Math.floor(n / 12), n % 12), n * day][level])
const format = (level) =>
  new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: level > 0 ? "short" : undefined,
    day: level > 1 ? "numeric" : undefined,
    timeZone: "UTC",
  })

export function timeline(root, saved) {
  const rows = Array.from(root.querySelectorAll("li"))
  if (!rows.length) return
  const start = new Date(rows[0].querySelector("time").dateTime)
  const end = new Date()
  const clamp = (d) => new Date(Math.max(+start, Math.min(+end, +d)))
  let all = false,
    level = 0,
    selected = saved ? clamp(new Date(saved.date)) : end,
    first,
    last,
    width = 108,
    painted = -1
  const panel = root.querySelector("#scale")
  panel.innerHTML = `<div role="group" aria-label="Timeline scale">
    <button>Years</button><button>Months</button><button>Days</button>
    </div><div class="ruler" tabindex="0" role="slider" aria-label="Selected date"><div></div></div>`
  const controls = [...panel.querySelectorAll("button")]
  const ruler = panel.querySelector(".ruler"),
    strip = ruler.firstElementChild
  const events = rows.map((row) => {
    const time = row.querySelector("time")
    const date = new Date(time.dateTime)
    const button = document.createElement("button")
    button.textContent = format(time.dateTime.split("-").length - 1).format(date)
    button.setAttribute("aria-label", "Go to " + button.textContent)
    button.onclick = () => {
      selected = date
      place()
    }
    time.replaceWith(button)
    return { row, date, level: scales.indexOf(row.dataset.scale) }
  })
  // The scrollbar spans every date. Only the labels around the viewport need DOM nodes.
  function paint() {
    const number = asNumber(selected, level)
    ruler.setAttribute("aria-valuenow", number)
    ruler.setAttribute("aria-valuetext", format(level).format(selected))
    if (painted === number) return
    painted = number
    const label = format(level)
    const radius = Math.ceil(ruler.clientWidth / width / 2) + 1
    strip.replaceChildren()
    for (let i = Math.max(first, number - radius); i <= Math.min(last, number + radius); i++) {
      const tick = document.createElement("span")
      tick.textContent = label.format(dateAt(i, level))
      tick.style.transform = `translateX(${(i - first) * width}px)`
      tick.classList.toggle("current", i === number)
      tick.classList.toggle(
        "marked",
        events.some((e) => (all || e.level <= level) && asNumber(e.date, level) === i),
      )
      tick.onclick = () => {
        selected = clamp(dateAt(i, level))
        place()
      }
      strip.append(tick)
    }
  }
  function place() {
    width = Math.max(108, parseFloat(getComputedStyle(ruler).fontSize) * 8)
    strip.style.width = `${(last - first) * width + ruler.clientWidth}px`
    strip.style.setProperty("--tick", width + "px")
    strip.style.setProperty("--offset", (ruler.clientWidth - width) / 2 + "px")
    ruler.scrollLeft = (asNumber(selected, level) - first) * width
    painted = -1
    paint()
  }
  function zoom(next) {
    level = next
    first = asNumber(start, level)
    last = asNumber(end, level)
    ruler.setAttribute("aria-valuemin", first)
    ruler.setAttribute("aria-valuemax", last)
    controls.forEach((btn, i) => btn.setAttribute("aria-pressed", level === i))
    events.forEach((e) => (e.row.hidden = !all && e.level > level))
    place()
  }
  controls.forEach((btn, i) => (btn.onclick = () => zoom(i)))
  ruler.onscroll = () => {
    if (!ruler.clientWidth) return
    const n = first + Math.round(ruler.scrollLeft / width)
    if (n === asNumber(selected, level)) return
    selected = clamp(dateAt(n, level))
    paint()
  }
  ruler.onkeydown = (event) => {
    const n = asNumber(selected, level)
    const steps = {
      ArrowRight: n + 1,
      ArrowLeft: n - 1,
      Home: first,
      End: last,
      PageUp: n - 5,
      PageDown: n + 5,
    }
    if (!Object.hasOwn(steps, event.key)) return
    event.preventDefault()
    selected = clamp(dateAt(steps[event.key], level))
    place()
  }
  zoom(saved?.level ?? 0)
  new ResizeObserver(() => {
    if (ruler.clientWidth) place()
  }).observe(ruler)
  return {
    snapshot: () => ({ level, date: selected.toISOString() }),
    showAll(value) {
      if (value === all) return
      all = value
      zoom(level)
    },
  }
}
