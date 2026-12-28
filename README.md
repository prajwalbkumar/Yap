# Yap
A personal website born out of pure frustration with all the AI-generated garbage cluttering the internet. Yap is my little corner of the web, built around some good old design principles, where you get to see (or rather, hear) me yap. Just text, type and whatever's going on in my head.

## Run Yap

Use Node 22 and npm 10. From the repository root, run `npm ci` once and `npm run dev` to serve [the local site](http://127.0.0.1:4173/). Save a note, wait for Quartz to finish, then refresh the browser. Set `PORT` to change the local port. Restart after editing build configuration or the server function.

`npm run build` emits the site in `public/`. The repository pins Quartz 4.5.2 by commit. `scripts/build.mjs` bundles Quartz’s build entry with [Yap’s configuration](quartz.config.mjs). Quartz handles frontmatter, Obsidian Markdown, GitHub Markdown, wikilinks, draft filtering and file emission. [The Yap emitter](site/emit.mjs) maps resolved note paths to public slugs and creates the homepage and individual pages. Yap supplies the templates, locally hosted Inter font, CSS and JavaScript.

With the local server running, run `npm test` in another terminal. The tests use Chrome. Set `CHROME_PATH` to your executable outside macOS or `YAP_URL` to another local preview URL ending in a slash.

## Write in Obsidian

Open [content](content/) as a vault. Keep private notes outside the repository. Use one Markdown file per item. Set `draft: true` to omit a note from the site. Drafts still exist in Git if committed.

| Type | What it controls |
| --- | --- |
| `home` | [index.md](content/index.md) supplies the paragraph, extra prose, contact and no-script introduction. |
| `work` | A role appears in Work and under its `group` in CV. Set `period` for dates. Write the role description in the body. |
| `cv` | An education, qualification or tools entry appears only in CV, grouped by `group`. |
| `project` | A project has a short `description`, a `status` such as `Set aside`, and a full page for its body. |
| `writing` | A text-only post appears in Writing, newest first. Short and long pieces share the same format. |
| `event` | Each timeline item uses `title` as its label, `date` as its position and `scale` as its first visible level. |

Use a lower `order` to put an item earlier in Work, Projects or its CV group. Use `tags` for topics such as `teaching`, `architecture`, `computational-design` and `ai-engineering`. Shared tags suggest up to two related projects on posts or posts on projects. Link a role directly to a project in its Markdown body, as in [Dar](content/cv/Dar.md).

### Edit Less and More

Write one continuous story in [index.md](content/index.md), above the first level-two heading. Blank lines separate thoughts. Yap joins the opening thoughts into a paragraph and gives them their own lines as the story grows.

```md
I was going to finish this over the [weekend](#weekend).{30| Last weekend.}

{60} I have a fairly generous definition of *the weekend*.

{0} Anyway, where was I?

## Weekend

{inline} (I didn’t say which weekend)
```

- Put an optional phrase in `{30| Last weekend.}`. Include the leading space or punctuation it needs. Keep each addition in plain text.
- Start a passage with `{60}` to include it from prose level 60 through More. The number applies to following paragraphs until the next number. Use `{0}` to return to the shared text. Use multiples of five from 0 to 100. These levels describe the prose. Each manual opening also adds a slider stop, so the percentage on the slider can change. Check each level for missing setups or callbacks.
- Use `*italics*` for emphasis and a line containing `---` with blank lines on either side for a longer pause.
- Link a word once to a heading in this note. Work, projects, CV, timeline and writing open immediately after their linked words. Other block tangents follow the whole thought. To slip an aside directly after a word instead, start its single paragraph with `{inline}`. Include the spacing and punctuation that should appear between the word and the rest of the sentence. An aside can contain another linked word, like `while` and `lift` in this note. Keep `#work`, `#projects`, `#cv`, `#timeline` and `#writing` in the shared text. Empty collections leave the word unmarked. Wikilinks to other notes open separate pages.

Give `{projects}`, `{writing}`, `{work}` and `{cv}` their own paragraphs. Work, projects and writing use `say` for a first-person line under the title. It can include `{title}`, `{date}` or `{link}`. Keep concise descriptions for the CV and JavaScript-free page. Put `{dates}` once under `## Timeline` for the ruler and its entries. Use `{email}` for the contact link.

Drag the slider inside the red pill and release to settle on a phrase. Each word you open moves the thumb forward. Go left to retrace those openings or right to continue. Arrow keys travel one stop. Tap **−** (Less) or press Home to return to the first paragraph. Tap **+** (More) or press End to reveal everything, including every nested aside and timeline event. Returning from a note keeps your place in this tab. Reloading starts fresh.

Click **while** to try an inline story, then **lift** for the tangent inside it. Click again during a reveal to reverse it. Reduced motion shows the final text immediately. Top-level words and their underlines turn from grey to red while open. Each nested level reverses those colours, so **lift** starts red and turns grey when opened. The text it reveals returns to red. Each further expansion alternates the prose colour as well. The face rests between the forks at bottom right on desktop and above the slider on phones. Drag the face away from your target and release. A tap or Enter aims automatically.

If the sticker knocks the text down, **Restore text** replaces the bottom slider. Click or tap it to put the words back, or press Escape to restore them immediately. Your open passages, reading level, timeline selection and scroll position stay in place.

### Play on the homepage

On desktop at Less, use the selector above the paragraph to switch between **Yap**, **Hoops** and **Darts**. Yap is the default reading view. Phones and touch tablets keep the reading slider and original slingshot without a game selector. Opening a passage or increasing the slider hides the games until you return to Less. Each game keeps its own five-shot round and best score in the current tab.

- [Hoops](http://127.0.0.1:4173/#hoops) appears on a desktop with a mouse and at least 960 × 570 pixels of space. Pull the sticker down and away from the hoop, then release. The backboard tracks your dunks.
- [Darts](http://127.0.0.1:4173/#darts) uses the same desktop requirements as Hoops. Drag the dart up to clear the words and sideways to aim at the sticker. Release to throw.

You can also aim with the arrow keys and press Enter to shoot. A red cross on the desktop trajectory marks a word that will break. Hitting the text costs one attempt. Restore the words to continue, then use **Play again** in the bottom dock after your last shot.

The [style tokens](site/tokens.css) use [Utrecht](https://utrecht.jp/) red for the opening text and grey for the extra detail. Small grey text uses a darker shade for contrast. The sheet, dotted margins and floating slider follow [Minimum Studio](https://www.minimum.studio/). The same type size and measure hold through every level so the words make room for each other.

### Entry and idle motion

On the first direct visit in a new tab, “I’ll keep it short.” grows into “I’ll try to keep it relatively short.” The sticker hits the period after “short” and scatters the letters. Tap or press a key to skip it. Reload, Back and reduced motion skip the greeting. To preview it again, open the local URL in a fresh tab.

After 60 seconds without input, the sticker takes one trip out and back on the homepage. At Less, when there’s room, the paragraph first stretches with a copy of the slider. Move the pointer to rewind or use the controls directly. The demo leaves the live reading position, open sections and timeline alone. Both sequences respect reduced motion. Their timing and the greeting live in [performance.js](site/performance.js).

### Add a post

Create a file under `content/writing/`. Use a unique lowercase `slug` with hyphens and optional path segments. Keep it unchanged when editing the title. The date is the publication date.

```md
---
type: writing
title: A note on linked models
slug: writing/linked-models
date: 2026-12-25
tags: [computational-design]
---

See [[Reloader|the link reloader]].

## Matching

The [dashboard](projects/Dashboard.md) reports missing links.
See [[Reloader#Matching files|how the filenames are matched]].
```

Use the note filename in wikilinks. Choose unique filenames or include the vault path. For ordinary Markdown links use a unique filename or a path from the vault root. The build flags unresolved notes. Check the heading text after renaming a heading.

### Let an agent shorten a post

Write the full post in Obsidian. After you save, ask your coding agent to **refresh the reading levels using [summaries/README.md](summaries/README.md)**. Review its changes under `summaries/writing/` alongside the full post. Keep both files in Git.

`npm run summaries` builds the local site and lists new or changed posts in `.cache/summary-queue.json`. The command runs locally and makes no AI calls. Until the agent catches up, a changed post opens with the full text and no slider. The same full text works without JavaScript.

Posts open at **Full**. Move the right-hand slider up to read shorter paragraphs, then one summary per section, then just the key points. Tap **−** at the top for **TL;DR**, a takeaway and an outline. Select a heading to return to that part of the post. Drag down, use the wheel over the slider or press the arrow keys to expand again. Tap **+** to restore the full post. The type stays the same size throughout.

### Add a timeline event

Create a note in `content/timeline/` with `type: event`, a `title`, a `date` like `2026-02` and `scale: month`. Use `year`, `month` or `day`. Year-only dates are valid. Add a short anecdote in `say`. Keep the birth note as the earliest event. Click timeline to open the ruler. Select an event date to center it, then zoom or use arrow keys to move through time. The date and scale survive a trip to an entry.

## Archive and local production check

The CV, timeline, projects, Spotify proxy and 25 dated posts came from [The Irregular](https://github.com/prajwalbkumar/The-Irregular/tree/82a6103). Project dates mark the Yap import. Posts retain their original dates. The `archive` field gives the source, and `ai: true` labels the four previously identified AI samples. All 25 are included in the local production build. The archive adds first-person introductions, Obsidian links and reading summaries. The illustration example in *A Note on Markdown* uses text to keep the archive text-only.

Run `VERCEL_ENV=production npm run build` locally. This omits preview-only notes marked `sample: true` by default. Use `YAP_SAMPLES=false` to omit them in any environment. For a future deployment, [vercel.json](vercel.json) sets the build command, output directory and clean URLs. Use the Other preset at the repository root. Include the source, lockfile, notes and sticker in Git. Leave generated output and credentials out. Check a direct route such as `/projects/link-reloader` alongside the homepage.

For Now Playing, put `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET` and `SPOTIFY_REFRESH_TOKEN` in the ignored `.env.local` file or export them in the shell before starting the development server. Use server environment variables on Vercel. Never put them in a note. More displays the current or most recent track when available and hides the line otherwise.
