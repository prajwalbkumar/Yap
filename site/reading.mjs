import { createHash } from "node:crypto"
import { readFile } from "node:fs/promises"
import { toHtml } from "hast-util-to-html"
import { toString } from "hast-util-to-string"
import { escape } from "./templates.mjs"

// Use the exact section IDs that Quartz emits. The prose revision ignores
// unrelated note properties, filenames and timestamps.
function sections(note) {
  const parts = [{ id: "intro", children: [] }]
  for (const element of note.tree.children) {
    if (element.tagName === "h2")
      parts.push({ id: element.properties.id, heading: element, children: [] })
    else parts.at(-1).children.push(element)
  }
  return parts.filter((p) => p.heading || p.children.some((el) => toString(el).trim()))
}

const text = (value) => typeof value === "string" && value.trim().length > 0

async function versions(note, parts, queue) {
  const source = parts.map((p) => ({
    id: p.id,
    heading: p.heading ? toString(p.heading) : "",
    blocks: p.children.map((node) => toString(node).trim()).filter(Boolean),
  }))
  const revision = createHash("sha256")
    .update(JSON.stringify([note.title, source]))
    .digest("hex")
  const path = `summaries/${note.slug}.json`
  let data
  try {
    data = JSON.parse(await readFile(path, "utf8"))
  } catch (error) {
    if (error.code !== "ENOENT") throw error
  }
  if (data?.revision !== revision) {
    if (data || !note.summaries) queue.push({ path, revision, title: note.title, source })
    return
  }
  if (!text(data.brief)) throw Error("Missing TL;DR in " + path)
  for (const { id } of parts) {
    const s = data.sections?.[id]
    if (
      !text(s?.gist) ||
      !text(s.summary) ||
      !Array.isArray(s.paragraphs) ||
      !s.paragraphs.length ||
      !s.paragraphs.every(text)
    ) {
      throw Error(`Missing reading levels in ${path} for ${id}`)
    }
  }
  return data
}

export async function passages(note, queue) {
  const parts = sections(note)
  const data = await versions(note, parts, queue)
  // Preserve support for hand-authored summaries in older Obsidian notes.
  if (!data && !note.summaries) return note.html
  for (const id in note.summaries) {
    if (!parts.some((part) => part.id === id))
      throw Error("Unknown summary in " + note.source + ": " + id)
  }
  const body = parts
    .map(({ id, heading, children }) => {
      const section = data?.sections[id]
      const summary = section?.summary || note.summaries?.[id]
      const content = toHtml({ type: "root", children })
      return `<div class="passage">${heading ? toHtml(heading) : ""}
    ${section ? `<p class="gist" hidden>${escape(section.gist)}</p>` : ""}
    ${summary ? `<p class="summary" hidden>${escape(summary)}</p>` : ""}
    ${section ? `<div class="condensed" hidden>${section.paragraphs.map((p) => `<p>${escape(p)}</p>`).join("")}</div>` : ""}
    <div class="full">${content}</div></div>`
    })
    .join("")
  const headings = parts.filter((p) => p.heading)
  const outline = headings.length
    ? `<ul>${headings.map(({ id, heading }) => `<li><a href="#${escape(id)}">${escape(toString(heading))}</a></li>`).join("")}</ul>`
    : ""
  const takeaway = data?.brief || note.brief
  const brief = takeaway ? `<div id="brief" hidden><p>${escape(takeaway)}</p>${outline}</div>` : ""
  const max = data ? 4 : brief ? 2 : 1
  const shortLabel = brief ? "TL;DR" : "Summary"
  return `<div class="modes reading-bar" role="group" aria-label="Reading detail" hidden>
    <button type="button" title="${shortLabel}">
      <span class="sr-only">${shortLabel}</span>
      <svg aria-hidden="true" width="20" height="6" fill="currentColor"><circle cx="10" cy="3" r="2.5"/></svg>
    </button>
    <input id="reading" type="range" min="0" max="${max}" value="${max}" step="0.01" autocomplete="off" aria-orientation="vertical" aria-label="Post detail" aria-controls="${brief ? "brief " : ""}passages" aria-valuetext="Full post">
    <button type="button" title="Full post">
      <span class="sr-only">Full post</span>
      <svg aria-hidden="true" width="20" height="6" fill="currentColor">
        <circle cx="3" cy="3" r="2.5"/><circle cx="10" cy="3" r="2.5"/><circle cx="17" cy="3" r="2.5"/>
      </svg>
    </button>
  </div>
  ${brief}
  <div id="passages">${body}</div>`
}
