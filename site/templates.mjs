export function escape(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

export function sliderButton(label, sign) {
  return `<button type="button" title="${escape(label)}">
    <span class="sr-only">${escape(label)}</span>
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round">
      <path d="M3 8h10${sign === "+" ? "M8 3v10" : ""}"/>
    </svg>
  </button>`
}

const sticker = `<img width="48" height="48" src="/assets/slingshot-sticker.png" alt="" draggable="false">`
const sling = `<span class="sling" aria-hidden="true">
  <svg width="100" height="156" viewBox="0 -66 100 156" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g class="aim" fill="currentColor"></g>
    <g stroke="#482718" stroke-width="1.8">
      <path fill="#dea65f" d="M5-27Q10-30 16-27C17 4 29 20 50 31C71 20 83 4 84-27Q90-30 95-27C94 8 80 24 60 39Q55 43 55 51L56 86Q50 89 44 86L45 51Q45 43 40 39C20 24 6 8 5-27Z"/>
      <path stroke="#98532b" stroke-width="2" d="M14-11Q19 17 48 32M92-8Q86 20 61 36Q53 40 53 48L54 84"/>
      <path stroke="#ffdb99" stroke-width="2" d="M9-8Q14 18 40 36M48 45L47 82M85-8Q81 12 67 22"/>
      <path stroke="#ae6c33" stroke-width="1" d="M48 53L49 64M52 71L52 83M19 8L24 16"/>
      <path fill="#ffdb99" stroke-width="1.3" d="M5-27Q10-31 16-27Q11-24 5-27ZM84-27Q90-31 95-27Q90-24 84-27Z"/>
    </g>
    <path class="elastic" stroke="#321d18" stroke-width="4" d="M11 -14H89"/>
    <g fill="#69331c" stroke="#331b12" stroke-width="1.6">
      <path d="M4-21L17-22L18-9L5-8ZM83-22L96-21L95-8L82-9Z"/>
      <path stroke="#a8592b" d="M7-18L14-19M8-12L15-13M86-19L93-18M85-13L92-12"/>
    </g>
  </svg>
  ${sticker}
  <svg class="strap" width="100" height="156" viewBox="0 -66 100 156" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g class="pouch" transform="translate(50 28)">
      <path fill="#864123" stroke="#41251b" stroke-width="1.5" d="M-17 -3 Q0 6 17 -3 L15 3 Q0 12 -15 3Z"/>
      <path stroke="#ffcf88" stroke-width=".9" stroke-dasharray="1 2" d="M-12 2 Q0 9 12 2"/>
      <path stroke="#613019" stroke-width="1" d="M-14 -2 Q0 7 14 -2"/>
    </g>
  </svg>
</span>`
const hint = `<span class="hint" id="buzz-cut">This was me when I thought a buzz cut would look cool on me…</span>`
const dock = `<div class="bottom">
  <div id="dock" role="group" aria-label="Homepage controls">
    <button id="launch" aria-label="Launch sticker" aria-describedby="buzz-cut" aria-description="Drag to aim or press Enter to launch">${sling}${hint}</button>
    <div class="modes">
      ${sliderButton("Less", "-")}
      <input id="mode" aria-label="Amount of detail" aria-valuetext="Less" type="range" min="0" max="100" step="0.01" value="0" autocomplete="off">
      ${sliderButton("More", "+")}
    </div>
  </div>
  <button id="restore-text" class="dock-action" type="button" aria-keyshortcuts="Escape" hidden>
    <svg aria-hidden="true" width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
      <path d="M3 4v5h5M3 9a7 7 0 1 1 1 5"/>
    </svg>
    Restore text <kbd aria-hidden="true">Esc</kbd>
  </button>
</div>`

export function page(title, body, home = false) {
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${escape(title)}. Work, projects and writing by Prajwal B Kumar.">
<title>${escape(title)} | ${home ? "Prajwal B Kumar" : "Yap"}</title>
<link rel="icon" href="/assets/slingshot-sticker.png">
<link rel="preload" href="/type/normal.woff2" as="font" type="font/woff2" crossorigin>
${
  home
    ? `<script>
try {
  if (performance.getEntriesByType("navigation")[0]?.type === "navigate" &&
      !location.hash && !document.referrer.startsWith(location.origin + "/") &&
      !sessionStorage.getItem("yap:entry") && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("arriving")
    setTimeout(() => {
      if (!document.querySelector(".performance")) document.documentElement.classList.remove("arriving")
    }, 5000)
  }
} catch {}
</script>`
    : ""
}
<link rel="stylesheet" href="/style.css">
${home ? '<link rel="stylesheet" href="/home.css">' : ""}
<noscript><style>.bottom,#intro{display:none}</style></noscript>
<script type="module" src="/${home ? "home" : "article"}.js"></script>
</head><body>${body}${home ? dock : `<a class="back" href="/">${sticker}Back to Yap</a>`}</body></html>`
}

export function cue(label, id, inverted) {
  return `<button class="cue${inverted ? " inverted" : ""}" aria-controls="${id}" aria-expanded="false">${label}<svg class="thread" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><path d="M1 1 Q48 5 99 1" vector-effect="non-scaling-stroke"/></svg></button>`
}

export function homepage(copy, { prose, sections }) {
  return page(
    copy.title,
    `<main class="home" aria-label="Yap"><div class="column">
    <div id="intro" class="prose">${prose}</div>
    <noscript><div id="overview">
      <p class="prose">${escape(copy.overview)}</p>
      ${Object.values(sections).join("")}
    </div></noscript>
    <p class="aside" id="playing" hidden></p>
  </div></main>`,
    true,
  )
}
