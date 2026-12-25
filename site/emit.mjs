import { writeFile } from "node:fs/promises"
import { passages } from "./reading.mjs"
import { write } from "../node_modules/@jackyzha0/quartz/quartz/plugins/emitters/helpers"
import { visit } from "unist-util-visit"
import { toHtml } from "hast-util-to-html"
import { story } from "./story.mjs"
import { homepage, page, escape } from "./templates.mjs"

const date = (value) =>
  `<time datetime="${value}">${new Date(value).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" })}</time>`
const link = (note) => `<a href="/${note.slug}">${escape(note.title)}</a>`
const list = (items) =>
  `<ul class="listing">${items.map((item) => `<li>${item}</li>`).join("")}</ul>`
function section(title, body) {
  return body
    ? `<section id="overview-${title.toLowerCase()}"><h2>${title}</h2>${body}</section>`
    : ""
}

function collections(notes, copy) {
  const ofType = (type) => notes.filter((note) => note.type === type)
  const posts = ofType("writing").sort((a, b) => b.date.localeCompare(a.date))
  const allSamples = posts.every((n) => n.sample)
  const projects = ofType("project")
  const roles = ofType("work")
  const cv = [...roles, ...ofType("cv")]
  const events = ofType("event").sort((a, b) => String(a.date).localeCompare(b.date))
  const row = (note) =>
    `${escape(note.title)} <small>${escape(note.period || "")}</small>${note.html}`
  const cvGroups = [...new Set(cv.map((n) => n.group))]
    .map(
      (group) => `<h3>${escape(group)}</h3>${list(cv.filter((n) => n.group === group).map(row))}`,
    )
    .join("")
  const historyList = `<ol class="events">${events.map((e) => `<li data-scale="${e.scale}"><time datetime="${e.date}">${e.date}</time> <div>${escape(e.title)}${e.say ? `<p>${escape(e.say)}</p>` : ""}</div></li>`).join("")}</ol>`
  const sections = {
    work: section("Work", roles.length && list(roles.map(row))),
    projects: section(
      "Projects",
      projects.length &&
        list(
          projects.map(
            (n) => `${link(n)} <small>${escape(n.status)}</small><p>${escape(n.description)}</p>`,
          ),
        ),
    ),
    cv: section(
      "CV",
      cv.length &&
        `<p>Prajwal B Kumar, Dubai. <a href="mailto:${escape(copy.contact)}">${escape(copy.contact)}</a></p>` +
          cvGroups,
    ),
    timeline: section("Timeline", events.length && historyList),
    writing: section(
      "Writing",
      posts.length &&
        list(
          posts.map(
            (n) =>
              `${link(n)} ${date(n.date)}${n.ai ? " <small>AI sample</small>" : n.sample && !allSamples ? " <small>AI preview</small>" : ""}`,
          ),
        ) +
          (allSamples
            ? '<p class="aside">Preview samples from The Irregular, generated with AI.</p>'
            : ""),
    ),
  }
  // Keep the heading scannable and let each note tell its own story.
  function entries(items) {
    return list(
      items.map((n) => {
        const title = n.slug ? link(n) : escape(n.title)
        const meta =
          n.type === "writing"
            ? date(n.date)
            : `<small>${escape(n.period || n.status || String(n.date ?? "").slice(0, 4))}</small>`
        const line = escape(n.say || n.description || "").replace(
          /\{(title|date|link)\}/g,
          (_, key) => (key === "link" ? link(n) : key === "date" ? date(n.date) : escape(n.title)),
        )
        const preview = n.ai ? "AI sample. " : n.sample && !allSamples ? "AI preview. " : ""
        return `${title} ${meta}${line || preview ? `<p>${preview}${line}</p>` : n.type === "work" ? n.html : ""}`
      }),
    )
  }
  const slots = {
    projects: entries(projects),
    work: entries(roles),
    cv: cvGroups,
    years: entries(events.filter((e) => e.scale === "year")),
    dates: `<div id="date-slot"><div id="calendar"><div id="scale"></div>${historyList}</div></div>`,
    writing:
      (allSamples ? '<p class="aside">AI samples from my old site.</p>' : "") + entries(posts),
    email: `<a href="mailto:${escape(copy.contact)}">${escape(copy.contact)}</a>`,
  }
  return { prose: story(copy, slots, sections), sections }
}

async function detail(n, pages, queue) {
  const related = pages
    .filter(
      (p) =>
        p !== n && p.type !== n.type && !p.sample && p.tags?.some((tag) => n.tags?.includes(tag)),
    )
    .slice(0, 2)
  return page(
    n.title,
    `<main class="detail"><article class="column">
    <h1>${escape(n.title)}</h1><div class="meta">${date(n.date)}${n.archive ? " / " + escape(n.archive) : ""}${n.ai ? " / AI sample" : n.sample ? " / AI-generated preview sample" : ""}</div>
    ${n.type === "writing" || n.summaries ? await passages(n, queue) : n.html}
    ${related.length ? `<aside><h2>Related ${n.type === "writing" ? "projects" : "writing"}</h2>${list(related.map(link))}</aside>` : ""}
  </article></main>`,
  )
}

export async function* emit(ctx, content) {
  const includeSamples =
    process.env.YAP_SAMPLES === "true" ||
    (process.env.YAP_SAMPLES !== "false" && process.env.VERCEL_ENV !== "production")
  const notes = content
    .map(([tree, { data }]) => ({ ...data.frontmatter, tree, source: data.slug }))
    .filter((n) => !n.sample || includeSamples)
    .sort((a, b) => (a.order ?? 100) - (b.order ?? 100))
  for (const n of notes) {
    if (!["home", "work", "cv", "project", "writing", "event"].includes(n.type))
      throw Error("Unknown type in " + n.source)
    if (n.type === "event") {
      n.date = String(n.date)
      if (
        !["year", "month", "day"].includes(n.scale) ||
        !/^\d{4}(-\d\d){0,2}$/.test(n.date) ||
        new Date(n.date).toISOString().slice(0, n.date.length) !== n.date
      )
        throw Error("Invalid timeline event in " + n.source)
    }
  }
  const copy = notes.find((n) => n.type === "home")
  if (!copy) throw Error("Missing home note")
  const pages = notes.filter((n) => ["project", "writing"].includes(n.type))
  const routes = new Map([["index", "/"]])
  for (const n of pages) {
    if (
      !/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/.test(n.slug || "") ||
      [...routes.values()].includes("/" + n.slug) ||
      n.slug === "index"
    )
      throw Error("Missing, invalid or duplicate slug in " + n.source)
    if (!/^\d{4}-\d\d-\d\d$/.test(n.date) || new Date(n.date).toISOString().slice(0, 10) !== n.date)
      throw Error("Expected YYYY-MM-DD in " + n.source)
    routes.set(n.source, "/" + n.slug)
  }
  for (const n of notes) {
    // Quartz resolves source paths. Replace them only after all public slugs are known.
    visit(n.tree, "element", (node) => {
      node.children = node.children.filter((child) => child.properties?.role !== "anchor")
      const props = node.properties
      if (!props["data-slug"]) return
      const target = routes.get(props["data-slug"])
      if (!target) throw Error(`${n.source}: unresolved note ${props.href}`)
      props.href = target + new URL(props.href, "https://yap.local/").hash
      delete props["data-slug"]
    })
    n.html = toHtml(n.tree)
    if (n.type === "writing" && /<(img|video|iframe|audio)\b/i.test(n.html))
      throw Error("Writing must be text-only: " + n.source)
  }
  yield await write({
    ctx,
    slug: "index",
    ext: ".html",
    content: homepage(copy, collections(notes, copy)),
  })
  const queue = []
  for (const n of pages)
    yield await write({ ctx, slug: n.slug, ext: ".html", content: await detail(n, pages, queue) })
  if (process.env.YAP_SUMMARY_QUEUE === "true") {
    await writeFile(".cache/summary-queue.json", JSON.stringify(queue, null, 2) + "\n")
    console.log(
      `${queue.length} posts need reading levels. See .cache/summary-queue.json and summaries/README.md.`,
    )
  }
}
