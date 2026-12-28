# Yap website requirements

Status — local build and review. The latest interaction decisions below supersede the initial mockups.

## Purpose

Yap is Prajwal B Kumar’s personal site. The [README](README.md) sets the direction with “Just text, type and whatever’s going on in my head.”

1. **Give readers a sense of Prajwal’s personality.** Let his own voice carry the humor and playfulness of the site, from the opening lines to the details readers discover as they explore.
2. **Show the breadth of his interests and work.** Make room for teaching, computational design, architecture, and AI engineering. As Yap grows, it should also serve as a digital CV that readers can scan for his experience, education, and qualifications.
3. **Give his writing and projects a home.** Make short notes, long-form blog posts, and project work easy to find and revisit. Include selected ideas and projects Prajwal started and set aside, with context in his own words.

## First release

| Visitor goal | Requirement |
| --- | --- |
| Understand where I am and whose site this is | The homepage opens with a few lines in Prajwal’s voice that introduce the full range of content on the landing page. |
| Find the CV | A marked word or phrase in the opening text reveals the CV in one action, as soon as it is published. |
| Read everything | More opens all the prose and sections. Less returns to the short paragraph. |
| Find something to read | The writing cue in the opening prose reveals published entries newest first, with a linked title and publication date for each entry. |
| Explore Prajwal’s life | Readers can reveal a timeline and move from major milestones to individual dates. |
| Read and share an entry | Each entry has a stable URL and opens to its title, publication date, and full text. Long-form posts also offer a condensed reading scale. Readers can return to the homepage from any entry. |

Yap’s published writing is text-only. The homepage doubles as the archive. Each entry can be a short thought or a longer piece. Its body supports paragraphs, headings, links, lists, quotes, and emphasis.

## Homepage opening

Make the introduction the first thing readers see. Use the opening prose to give readers a sense of Prajwal and a way into every published section on the landing page. [Anya Danilova’s homepage](https://anyadanilova.com/)

- Set the default introduction as one left-aligned paragraph on white. Keep Prajwal’s name in the same type as the surrounding text. Use a medium weight for interactive text. Underline top-level expandable words in grey, then turn both word and underline red while open. Reverse the closed and open colours at each successive depth. The newly revealed prose follows the same pattern, alternating grey, red, grey and so on.
- Give each published section a marked word or phrase in the collapsed introduction. A visitor looking for the CV, projects, or writing can act on the relevant phrase immediately.
- Let inline expansions make room between words on the same baseline. Place structured sections immediately after the marked word and any attached punctuation. Resume the sentence below the section. Other block tangents can follow their complete thought. Keep one column and left edge.
- On arrival, center the paragraph’s column horizontally and vertically in the viewport.
- As stretch text changes the block’s height, hold its vertical midpoint so it grows equally upward and downward while it fits. If it outgrows the available height, let the section grow in the page flow and leave room below the last line for the dock.
- Start with all passages collapsed. Give expandable words and phrases a subtle, consistent cue distinct from regular links. Put the cue on the words themselves so readers can discover it while reading.

## Entry and idle motion

- On a first direct visit, begin with “I’ll keep it short.” in red. Make room for “try to” and then “relatively” in grey. Launch the face into the final period, scatter the letters and return the face to the fork. Let the reader skip the entrance and keep reloads and returns immediate.
- After a minute of inactivity, play a reversible demonstration against the visible words. Ease back to the exact reading state on pointer movement. Let touch, scrolling or keyboard input take control. Skip automatic animation with reduced motion or in a hidden tab.

## Homepage dock

Keep one [Minimum Studio](https://www.minimum.studio/)-inspired red pill near the bottom center. Inside it, use a white minus on the left, a thin horizontal slider and a white plus on the right. Keep the slingshot at bottom right on desktop. At 640px and below, center it above the wider slider. Keep both reachable on phones, in landscape and with enlarged type.

- **Less** is the initial, leftmost stop. It resets the page to the short introduction.
- Clicking an expandable word adds a stop where it opened. Moving left retraces the reveals. Moving right continues the story.
- **More** is the rightmost stop. Reveal the full text, every section, nested tangents and all timeline entries.
- Preserve the reader’s place on return from an entry. Reload always starts at Less. Support touch, pointer and keyboard input and announce the amount of detail to assistive technology.

## Stretch text

Let readers expand a specific phrase or use the dock slider to add detail to the opening prose as a whole. The prose expands and contracts in place, keeping the surrounding sentences in view. [Interface Lineage’s StretchText reference](https://interfacelineage.com/stretchtext)

- **Telescopic.** Activating a marked word or phrase reveals more about that specific subject right where it appears. A revealed passage can contain another expandable word or phrase, so readers can open it in successive steps. Readers can explore separate subjects independently and activate an open phrase again to fold it back.
- Between Less and More, introduce complete thoughts and let phrases fade in as the existing words make room. Keep letters aligned throughout, including when the reader reverses direction. Respect reduced motion.
- Support pointer, touch, and keyboard activation for marked phrases. Give them visible keyboard focus and expose their expanded state to assistive technology.

## Sections revealed from the prose

As Yap grows, let the homepage alternate between passages in Prajwal’s voice and structured sections that readers discover through those passages. Use clear headings, linked titles, and short descriptions as the reference for how these sections read. [Eugene Yan’s homepage](https://eugeneyan.com/)

- A structured section opens immediately after its marked word. Everything that follows that word in the sentence comes after the section.
- **Work** reveals companies, roles, and other professional experience, such as teaching. Include dates or short descriptions where relevant.
- **Projects** reveals a list or simple text cards with project names, brief descriptions, and links where available. Indicate when a project was set aside, and include Prajwal’s account of it when available.
- **Writing** reveals the writing archive in the flow of the opening prose. Readers can open any listed post directly.
- Readers can open and close each section independently. If two words in one passage open sections, render them in the order their words appear.

## Digital CV

Group experience, teaching, education and qualifications in the digital CV. Open the full section from the collapsed introduction in one action. Link relevant roles to projects and writing.

## Sticker slingshot

Give readers a playful way to make Yap’s text and sections fall under gravity. Use the loose, movable typography as the visual reference. [René Coignard’s homepage](https://renecoignard.com/)

- Seat [Prajwal’s sticker](assets/slingshot-sticker.png) in the slingshot with zero initial pull. Keep the bands behind the face. Use the buzz cut aside as the hint.
- Start the launch gesture on the sticker. Pull back to aim and release to launch in the opposite direction. Support pointer and touch dragging, plus a keyboard launch with a preset aim.
- When the sticker hits homepage content, start the collapse at the point of impact. Let text fragments and section blocks tumble, collide, and settle in a pile at the bottom of the viewport. The effect extends across the displayed homepage content at every slider stop.
- Whenever a collision breaks the text, replace the bottom slider with **Restore text** on desktop and mobile. Activating it or pressing Escape returns the reader to the same passages, open sections, slider stop, timeline date and scale, scroll position and focus. Reload returns to the original paragraph. With reduced motion, skip the flight, fall and return animations.
- In the dunk game, keep the score on the backboard. At the end of a round, show only **Play again** in the slider’s place. If the final shot breaks the text, show **Restore text** first, then **Play again**. Keep the recorded result when restoring.
- Start in Yap. Offer Hoops and Darts only on desktop when the paragraph is fully collapsed. On mobile, keep the reading slider and resting sticker with no game picker, including on direct game links. Hide the game controls during the greeting and expanded reading. Pause idle motion during gameplay.
- In Darts, place the target left of the paragraph and the draggable dart to its right. Let players control lift, show the flight path and break text on contact. Only hits on the face sticker score.
- Keep separate five-attempt rounds and best scores per tab. A throw that hits text counts as a miss. Preserve both rounds when switching games or restoring text.

## Project and blog pages

Give each detail page its own readable layout. Its only persistent site navigation is a bottom-left **Back to Yap** link, shown as the face sticker and link text only. Clicking, tapping, or activating that link with the keyboard opens the homepage. Place any article-specific reading controls within the article layout.

## Semantic zoom

Let readers change the amount of detail shown at a readable type size. Use the time ruler and paragraph-summary examples as references for the two interactions. [Interface Lineage’s Semantic Zoom reference](https://interfacelineage.com/semantic-zoom)

### Life timeline

- Open the ruler directly from the timeline word. Span birth to the present. Preserve the selected date and scale on return from a note.
- Show year markers and selected life milestones at the broadest scale, such as starting a job, moving to Dubai, or deciding what to pursue next. Mark milestones on the scale at their dates.
- Reveal month and then day markers as the reader zooms in. Show more authored events at each scale, with room for personal details such as birthdays Prajwal wants to recognize at the finest scale.
- Let readers scroll to an earlier or later period at any scale. Keep the selected date, or the date at the center of the view, in view when changing scale. Provide labeled zoom controls usable by touch, pointer, and keyboard.

### Long-form posts

- Use the same reading-scale control across long-form posts. Open an article at full detail and let readers zoom out as they move through the vertically scrolling page.
- At a coarser scale, replace a full paragraph or passage with a shorter reading written by an AI agent in the same position in the article. Keep the type readable while fitting more of the article on screen. Zooming back in restores the full passage. Display full text for any passage without a summary.
- Keep the reader anchored to the same passage when changing scale. Center the reading column with equal margins on both sides. Place a thin vertical slider directly in the right margin with a red minus above, a red plus below and a red thumb. Both sliders briefly show the current level during use and keep accessible labels and 44-pixel touch targets. From top to bottom, offer TL;DR, key points, section summaries, shorter paragraphs and Full. TL;DR shows the takeaway and links back to the full sections. Support touch, pointer, and keyboard activation alongside ordinary vertical scrolling.

## Publishing

- Author and link notes in Obsidian. Use a designated content folder in the Yap repository as the source for published Markdown and edit that content directly in Obsidian. Document how to preview a change and publish it through Git. [Obsidian Properties](https://obsidian.md/help/Editing%2Band%2Bformatting/Properties)
- Each entry lives in its own Markdown file in the repository and has a title, a URL slug, a publication date, and a Markdown body. Use an explicit slug so edits to the title can keep the same URL.
- Use Quartz to resolve Obsidian wikilinks and ordinary Markdown links between published notes. Link targets resolve to Yap’s public URLs, including heading anchors where specified. [Quartz wikilinks](https://quartz.jzhao.xyz/features/wikilinks)
- Document how Prajwal edits the homepage’s opening text, nested expansions, and additional prose shown at the More stop. The prose should read coherently at every slider stop and when readers open subjects independently.
- Document how Prajwal edits Work, Projects, and CV entries in the repository and connects each section to a word or phrase in the homepage prose.
- Document how Prajwal adds timeline events with a date, label, and the broadest scale at which they appear. Prajwal writes the full post in Markdown. Document how an AI agent creates shorter readings in separate files and refreshes them after the post changes.
- Use all 25 published blog posts from The Irregular for the local launch archive. Preserve dates and identify the known AI samples. Keep private drafts out.

### Content taxonomy

- Define Yap’s taxonomy in Obsidian note properties (YAML frontmatter). Start from the planned homepage sections, Writing, Work, Projects, CV, and Timeline. Use content type to identify what a note is, and topic tags to connect notes across interests such as teaching, computational design, architecture, and AI engineering. The exact field names, permitted values, and section rules are open for design.
- Populate section lists from these properties wherever they open. Sort writing newest first.
- Keep one source note per item so it can appear in multiple relevant views. For example, link a project from a CV entry and list it under Projects using the same source note.

### Static build and hosting

- Use Quartz as the static generator for the homepage and posts. Reuse its Markdown processing, link resolution, and build pipeline. Render the homepage, posts, archive, navigation, and other public pages using Yap’s own templates, components, CSS, and browser interactions. This includes Yap’s own site index and section layouts. [Quartz](https://github.com/jackyzha0/quartz), [Quartz component customization](https://quartz.jzhao.xyz/advanced/creating-components)
- Prepare a reproducible static build and Vercel configuration with clean URLs. Verify locally. Publishing and Git pushes are outside this pass.

## Visual direction

Take inspiration from [Utrecht](https://utrecht.jp/) for its white background, red typography, thin rules, and generous whitespace.

- Use Utrecht red (`#DB0000`) for the main text on white. Use grey for additional prose and closed cues, darkening the grey for smaller type. Follow Minimum Studio’s thin dotted edges and floating control.
- Show Writing at its cue. Use a plain list of linked titles, dates and brief first-person descriptions. Give each entry a single reading column.

## Reading experience

- Use typography, spacing, and a comfortable line length to establish hierarchy. Give links a visible treatment within the text.
- Keep the same reading order across phone and desktop widths. Body copy wraps within the viewport when the reader narrows the window or zooms in.
- Use semantic headings, sufficient text contrast, and a visible keyboard focus indicator for links.
- The homepage and entry pages have distinct browser titles. A shared link opens the entry directly.

## Acceptance checks

- Check one opening paragraph, a single slider and the separate resting sticker on desktop and mobile. Verify that the words after Writing move below its archive.
- Open Work, while and lift. Retrace them with the slider. Check both endpoints on a phone and with the keyboard. Verify that returning from an entry preserves the reading position and reloading resets it.
- Check that the opening block sits at the center of the first screen. Expand it using a marked phrase and the More stop, and verify that its top and bottom move by equal amounts while it fits. At larger sizes, scroll through the full introduction and check that the dock leaves the text readable.
- Open a marked phrase, then open another phrase inside it. Check that each step reveals relevant text in place and that a separate subject stays collapsed. Fold the first phrase back and verify keyboard focus stays on its control.
- When Work and Projects are available, reach their marked words through the opening prose. Open them in reverse order and verify that each reveals its own section after the passage, both sections appear in prose order, and the next passage follows them. Close each section independently.
- Open the CV in one action from Less, including on a landscape phone. Find experience, teaching, education and qualifications there.
- Launch the sticker. Verify the impact starts the collapse and the pieces settle. Try **Restore text** and Escape after separate impacts. Check that the reading state, timeline, focus and scroll position survive both. Repeat with touch and reduced motion.
- Open a project detail page and a blog post directly. In each case, activate the bottom-left sticker link and verify that it opens the homepage.
- Reveal the timeline and verify that the initial scale spans birth to the present with major milestones. Scroll to a period, zoom through month and day scales, and verify that finer dates and events appear around the same date. Zoom back out and verify that the overview returns.
- Scroll to a passage in a long-form post and zoom out. Verify that its summary appears in place at a readable size and that zooming back in restores the full passage without losing the reading position. Check that ordinary scrolling moves through the post at either scale.
- Check that the homepage and entry pages use the same white background, red accents, and spacing. Verify that link and body text have sufficient contrast.
- Author two linked sample entries in Obsidian and build with Quartz. Verify that a wikilink, a Markdown link, and a link to a heading resolve correctly in Yap’s own post template.
- Verify that published notes populate their collections, drafts stay out and links work in the JavaScript-free page.
- Edit an entry’s title and body in its Markdown file, then open its original URL directly and verify that the edits appear.
- Run the production build from a clean local copy. Check the homepage, all clean entry routes and links to headings.
- Navigate both pages with the keyboard and check that the focus indicator remains visible. Zoom in and check that body copy remains readable.
