// Axial start, end, and half-width in the dart SVG. Test the suction cup,
// grip, shaft and flights separately so the thin shaft can clear a word.
const sections = [
  [0, 12, 9],
  [12, 66, 7],
  [66, 88, 3],
  [88, 101, 11],
  [101, 128, 19],
]

export function obstacles(pieces) {
  return pieces.map(({ rect }) => ({
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
    w: rect.width / 2,
    h: rect.height / 2,
  }))
}

// Project the rotated dart section and word onto both sets of axes.
function contact({ x, y, angle, scale }, words) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const ac = Math.abs(c),
    as = Math.abs(s)
  for (const word of words) {
    if (
      Math.abs(x - word.x) > word.w + scale * (128 * ac + 19 * as) ||
      Math.abs(y - word.y) > word.h + scale * (128 * as + 19 * ac)
    )
      continue
    for (const [start, end, radius] of sections) {
      const offset = (scale * (start + end)) / 2
      const w = (scale * (end - start)) / 2,
        h = scale * radius
      const dx = x + offset * c - word.x,
        dy = y + offset * s - word.y
      if (
        Math.abs(dx) > word.w + w * ac + h * as ||
        Math.abs(dy) > word.h + w * as + h * ac ||
        Math.abs(dx * c + dy * s) > w + word.w * ac + word.h * as ||
        Math.abs(dy * c - dx * s) > h + word.w * as + word.h * ac
      )
        continue
      return {
        x: word.x + Math.max(-word.w, Math.min(word.w, dx)),
        y: word.y + Math.max(-word.h, Math.min(word.h, dy)),
        angle,
      }
    }
  }
}

// A zero lift gives a straight throw. Word positions only determine when
// the throw stops. Both the preview and the animation use this exact path.
export function trace(origin, end, lift, words) {
  const dx = end.x - origin.x,
    dy = end.y - origin.y
  const height = Math.min(lift * 1.52, (origin.y + end.y) / 2 - 66)
  function pose(t) {
    return {
      x: origin.x + dx * t,
      y: origin.y + dy * t - 4 * height * t * (1 - t),
      angle: Math.atan2(4 * height * (1 - 2 * t) - dy, -dx),
      scale: origin.scale + (end.scale - origin.scale) * t,
    }
  }
  // Sweep even between rendered frames, including reduced-motion throws.
  const steps = Math.ceil(Math.hypot(dx, Math.abs(dy) + 4 * Math.abs(height)) / 2)
  for (let i = 0; i <= steps; i++) {
    const impact = contact(pose(i / steps), words)
    if (impact) return { pose, impact, stop: i / steps }
  }
  return { pose, stop: 1 }
}
