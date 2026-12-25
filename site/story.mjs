import { toHtml } from "hast-util-to-html"
import { cue, escape } from "./templates.mjs"

// A level at the start of a paragraph carries forward until the next one.
// Inline additions and whole passages use the same scale.
function detail(level) {
  if (level > 100 || level % 5) throw Error("Use steps of 5 from 0 to 100 for home detail")
  return +level ? ` data-detail="${level}" hidden` : ""
}

export function story(home, slots, sections) {
  const parts = new Map([["intro", []]])
  let current = parts.get("intro")
  for (const node of home.tree.children) {
    if (node.type === "text" && !node.value.trim()) continue
    if (node.tagName === "h2") {
      current = []
      parts.set(node.properties.id, current)
    } else if (["p", "hr"].includes(node.tagName)) {
      current.push(node)
    } else throw Error("Use paragraphs, thematic breaks and H2 headings in the home note")
  }

  const used = new Set(["intro"])
  function reading(root, inline = false, inverted = false) {
    let level = 0
    function paragraph(node) {
      if (node.tagName === "hr") return `<hr class="pause"${detail(level)}>`
      const after = []
      let wrapper = "p"
      let attached = ""
      const sentence = node.children
        .map((child, index) => {
          if (child.type === "text") {
            let text = child.value.slice(attached.length)
            attached = ""
            if (inline && index === 0) text = text.replace(/^\{inline\}/, "")
            if (index === 0 && root === "intro") {
              text = text.replace(/^\{(\d+)\}\s*/, (_, n) => {
                level = Number(n)
                return ""
              })
            }
            return escape(text)
              .replace(/\{(\d+)\|([^{}]+)\}/g, (_, n, words) => `<span${detail(n)}>${words}</span>`)
              .replace(/\{(\w+)\}/g, (_, name) => {
                if (!Object.hasOwn(slots, name)) throw Error("Unknown home insertion: " + name)
                return slots[name]
              })
          }
          const href = child.properties?.href
          if (child.tagName !== "a" || !href?.startsWith("#")) return toHtml(child)
          const id = href.slice(1)
          const label = child.children.map((n) => toHtml(n)).join("")
          if (Object.hasOwn(sections, id) && !sections[id]) return label
          if (!parts.has(id) || used.has(id)) throw Error("Missing or repeated home heading: " + id)
          used.add(id)
          const trigger = cue(label, id, inverted)
          const tone = inverted ? " primary" : ""
          const collection = Object.hasOwn(sections, id)
          const part = parts.get(id)
          if (part[0]?.children?.[0]?.value?.startsWith("{inline}")) {
            if (collection || part.length !== 1)
              throw Error("Use one paragraph for inline aside: " + id)
            return (
              trigger +
              `<span id="${id}" class="aside-text${tone}" hidden>${reading(id, true, !inverted)}</span>`
            )
          }
          const heading = collection
            ? `<h2>${id === "cv" ? "CV" : id[0].toUpperCase() + id.slice(1)}</h2>`
            : ""
          const body = `<div id="${id}" class="tangent${tone}${collection ? " collection" : ""}" hidden>${heading}${reading(id, false, !inverted)}</div>`
          if (collection) {
            // A block may interrupt a div, but HTML would auto-close a p.
            // Keep punctuation on the cue and resume the sentence below the list.
            wrapper = "div"
            const next = node.children[index + 1]
            if (next?.type === "text") attached = next.value.match(/^[,.!?]+/)?.[0] ?? ""
            return trigger + attached + body
          }
          after.push(body)
          return trigger
        })
        .join("")
      if (inline || !sentence || Object.values(slots).includes(sentence)) return sentence
      return (
        `<${wrapper} class="thought"${detail(level)}>${sentence} </${wrapper}>` + after.join("")
      )
    }
    return parts.get(root).map(paragraph).join("")
  }
  const prose = reading("intro")
  for (const id in sections) {
    if (sections[id] && !used.has(id)) throw Error("Missing homepage cue: " + id)
  }
  return `<div class="opening">${prose}</div>`
}
